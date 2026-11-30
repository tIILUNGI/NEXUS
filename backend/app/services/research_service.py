from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.agents.base import AgentInput
from app.agents.orchestrator.planner import build_research_plan
from app.agents.registry import get_agent
from app.models.research import (
    AgentExecution,
    Approval,
    AuditLog,
    Claim,
    Evidence,
    Hypothesis,
    Report,
    ResearchPlan,
    ResearchProject,
    ResearchTask,
    Source,
)
from app.models.user import User
from app.schemas.research import ResearchCreate, ResearchUpdate
from app.services.event_bus import event_bus


class ResearchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_project(self, user: User, payload: ResearchCreate) -> ResearchProject:
        title = payload.title or payload.research_question.strip()[:120]
        project = ResearchProject(
            owner_id=user.id,
            title=title,
            research_question=payload.research_question.strip(),
            domain=payload.domain,
            objectives=payload.objectives,
            desired_output=payload.desired_output,
            scope=payload.scope,
            status="DRAFT",
            current_stage="question",
            progress=5,
        )
        self.db.add(project)
        await self.db.flush()
        await self._audit(user.id, project.id, "research.created", {"title": title})
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def list_projects(self, user: User) -> list[ResearchProject]:
        result = await self.db.execute(
            select(ResearchProject)
            .where(ResearchProject.owner_id == user.id)
            .order_by(ResearchProject.updated_at.desc())
        )
        return list(result.scalars().all())

    async def get_project(self, user: User, project_id: UUID) -> ResearchProject | None:
        result = await self.db.execute(
            select(ResearchProject)
            .where(ResearchProject.id == project_id, ResearchProject.owner_id == user.id)
            .options(
                selectinload(ResearchProject.plans),
                selectinload(ResearchProject.tasks),
                selectinload(ResearchProject.executions),
                selectinload(ResearchProject.sources),
                selectinload(ResearchProject.claims),
                selectinload(ResearchProject.evidence_items).selectinload(Evidence.source),
                selectinload(ResearchProject.hypotheses),
                selectinload(ResearchProject.approvals),
                selectinload(ResearchProject.reports),
            )
        )
        return result.scalar_one_or_none()

    async def generate_plan(self, user: User, project_id: UUID) -> ResearchProject:
        project = await self.get_project(user, project_id)
        if project is None:
            raise ValueError("Research project not found")

        project.status = "PLANNING"
        project.current_stage = "planning"
        project.progress = 15
        await self.db.commit()
        await event_bus.publish(project.id, {"type": "research.plan.creating", "research_id": str(project.id)})

        plan_data = await build_research_plan(
            research_question=project.research_question,
            domain=project.domain,
            objectives=project.objectives or [],
        )

        plan = ResearchPlan(
            project_id=project.id,
            version=len(project.plans) + 1,
            summary=plan_data["summary"],
            steps=plan_data["steps"],
            status="AWAITING_APPROVAL",
        )
        self.db.add(plan)

        # Replace previous pending tasks
        for task in list(project.tasks):
            await self.db.delete(task)

        for index, step in enumerate(plan_data["steps"]):
            task = ResearchTask(
                project_id=project.id,
                name=step["name"],
                description=step["description"],
                agent_type=step["agent_type"],
                status="PENDING",
                depends_on=step.get("depends_on") or [],
                expected_output=step.get("expected_output"),
                order_index=index,
            )
            self.db.add(task)

        approval = Approval(
            project_id=project.id,
            operation="approve_research_plan",
            status="PENDING",
            requested_payload={"plan_summary": plan_data["summary"], "steps": plan_data["steps"]},
        )
        self.db.add(approval)

        project.status = "AWAITING_APPROVAL"
        project.current_stage = "approval"
        project.progress = 20
        await self._audit(user.id, project.id, "research.plan.created", {"version": plan.version})
        await self.db.commit()

        await event_bus.publish(
            project.id,
            {"type": "research.plan.created", "research_id": str(project.id), "plan_id": str(plan.id)},
        )
        await event_bus.publish(
            project.id,
            {"type": "research.approval.required", "research_id": str(project.id), "operation": approval.operation},
        )
        return await self.get_project(user, project_id)  # type: ignore[return-value]

    async def decide_approval(
        self, user: User, approval_id: UUID, decision: str, reason: str | None = None
    ) -> Approval:
        result = await self.db.execute(select(Approval).where(Approval.id == approval_id))
        approval = result.scalar_one_or_none()
        if approval is None:
            raise ValueError("Approval not found")

        project = await self.get_project(user, approval.project_id)
        if project is None:
            raise ValueError("Research project not found")

        approval.decided_by = user.id
        approval.decided_at = datetime.now(timezone.utc)
        approval.decision_reason = reason

        if decision == "approve":
            approval.status = "APPROVED"
            for plan in project.plans:
                if plan.status == "AWAITING_APPROVAL":
                    plan.status = "APPROVED"
            project.status = "READY"
            project.current_stage = "approved"
            project.progress = 25
        elif decision == "reject":
            approval.status = "REJECTED"
            project.status = "DRAFT"
            project.current_stage = "question"
        else:
            approval.status = "CHANGES_REQUESTED"
            project.status = "DRAFT"
            project.current_stage = "planning"

        await self._audit(
            user.id,
            project.id,
            "research.approval.decided",
            {"approval_id": str(approval.id), "decision": decision, "reason": reason},
        )
        await self.db.commit()
        await event_bus.publish(
            project.id,
            {
                "type": "research.approval.decided",
                "research_id": str(project.id),
                "decision": decision,
            },
        )
        return approval

    async def _get_project_row(self, user: User, project_id: UUID) -> ResearchProject | None:
        result = await self.db.execute(
            select(ResearchProject).where(
                ResearchProject.id == project_id,
                ResearchProject.owner_id == user.id,
            )
        )
        return result.scalar_one_or_none()

    async def start_execution(self, user: User, project_id: UUID) -> ResearchProject:
        project = await self.get_project(user, project_id)
        if project is None:
            raise ValueError("Research project not found")

        approved = any(p.status == "APPROVED" for p in project.plans) or project.status in {"READY", "PAUSED"}
        if not approved and project.status != "PAUSED":
            raise ValueError("Research plan must be approved before execution")

        project.status = "RUNNING"
        project.current_stage = "discovery"
        project.progress = 30
        project.error_message = None
        await self.db.commit()
        await event_bus.publish(project.id, {"type": "research.started", "research_id": str(project.id)})

        # Return a detached row without lazy relationships (avoids MissingGreenlet on response).
        row = await self._get_project_row(user, project_id)
        assert row is not None
        return row

    async def pause(self, user: User, project_id: UUID) -> ResearchProject:
        project = await self._get_project_row(user, project_id)
        if project is None:
            raise ValueError("Research project not found")
        project.status = "PAUSED"
        await self.db.commit()
        await self.db.refresh(project)
        await event_bus.publish(project.id, {"type": "research.paused", "research_id": str(project.id)})
        return project

    async def update_project(
        self, user: User, project_id: UUID, payload: ResearchUpdate
    ) -> ResearchProject:
        project = await self._get_project_row(user, project_id)
        if project is None:
            raise ValueError("Research project not found")

        changes = payload.model_dump(exclude_unset=True)
        allowed = ("research_question", "title", "domain", "objectives", "desired_output", "scope")
        for field in allowed:
            if field in changes:
                setattr(project, field, changes[field])

        if not project.title or not project.title.strip():
            project.title = project.research_question.strip()[:120]

        project.updated_at = datetime.now(timezone.utc)
        await self._audit(user.id, project.id, "research.updated", {"fields": sorted(changes)})
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def delete_project(self, user: User, project_id: UUID) -> None:
        project = await self._get_project_row(user, project_id)
        if project is None:
            raise ValueError("Research project not found")

        # Delete children explicitly (dependency order) so no async lazy-load is
        # triggered by the ORM cascade, which would raise MissingGreenlet.
        for model in (
            Evidence,
            Claim,
            Source,
            Hypothesis,
            Report,
            Approval,
            AgentExecution,
            ResearchTask,
            ResearchPlan,
        ):
            await self.db.execute(
                delete(model)
                .where(model.project_id == project_id)
                .execution_options(synchronize_session=False)
            )

        # Keep audit history but detach it from the project being removed.
        await self.db.execute(
            update(AuditLog)
            .where(AuditLog.project_id == project_id)
            .values(project_id=None)
            .execution_options(synchronize_session=False)
        )
        await self.db.execute(
            delete(ResearchProject)
            .where(ResearchProject.id == project_id)
            .execution_options(synchronize_session=False)
        )
        await self.db.commit()

    async def run_pipeline(self, project_id: UUID, owner_id: UUID) -> None:
        """Execute the approved agent pipeline and persist results."""
        result = await self.db.execute(
            select(ResearchProject)
            .where(ResearchProject.id == project_id, ResearchProject.owner_id == owner_id)
            .options(selectinload(ResearchProject.tasks))
        )
        project = result.scalar_one_or_none()
        if project is None:
            return

        context: dict[str, Any] = {
            "domain": project.domain,
            "objectives": project.objectives or [],
            "sources": [],
            "evidence": [],
            "hypotheses": [],
            "review": {},
            "analysis": None,
        }

        tasks = sorted(project.tasks, key=lambda t: t.order_index)
        total = max(len(tasks), 1)

        try:
            for index, task in enumerate(tasks):
                refreshed = await self.db.get(ResearchProject, project_id)
                if refreshed and refreshed.status == "PAUSED":
                    await event_bus.publish(project_id, {"type": "research.paused", "research_id": str(project_id)})
                    return
                if refreshed and refreshed.status == "CANCELLED":
                    return

                task.status = "RUNNING"
                execution = AgentExecution(
                    project_id=project_id,
                    task_id=task.id,
                    agent_type=task.agent_type,
                    status="RUNNING",
                    progress=0,
                    message=f"Starting {task.name}",
                    input_payload={"research_question": project.research_question},
                    started_at=datetime.now(timezone.utc),
                )
                self.db.add(execution)
                await self.db.commit()
                await self.db.refresh(execution)

                await event_bus.publish(
                    project_id,
                    {
                        "type": "agent.started",
                        "research_id": str(project_id),
                        "agent_type": task.agent_type,
                        "task": task.name,
                    },
                )

                agent = get_agent(task.agent_type)
                output = await agent.run(
                    AgentInput(
                        research_id=project_id,
                        research_question=project.research_question,
                        context=context,
                    )
                )

                if output.status == "FAILED":
                    task.status = "FAILED"
                    execution.status = "FAILED"
                    execution.error_message = "; ".join(output.errors) or output.summary
                    execution.finished_at = datetime.now(timezone.utc)
                    project.status = "FAILED"
                    project.error_message = execution.error_message
                    await self.db.commit()
                    await event_bus.publish(
                        project_id,
                        {
                            "type": "agent.failed",
                            "research_id": str(project_id),
                            "agent_type": task.agent_type,
                            "error": execution.error_message,
                        },
                    )
                    await event_bus.publish(
                        project_id,
                        {"type": "research.failed", "research_id": str(project_id), "error": execution.error_message},
                    )
                    return

                await self._persist_agent_output(project_id, task.agent_type, output.data, context)
                task.status = "COMPLETED"
                task.result = {"summary": output.summary, "data_keys": list(output.data.keys())}
                execution.status = "COMPLETED"
                execution.progress = 100
                execution.message = output.summary
                execution.output_payload = {"summary": output.summary}
                execution.finished_at = datetime.now(timezone.utc)
                project.progress = 30 + int(((index + 1) / total) * 65)
                project.current_stage = task.agent_type
                await self.db.commit()

                await event_bus.publish(
                    project_id,
                    {
                        "type": "agent.task.completed",
                        "research_id": str(project_id),
                        "agent_type": task.agent_type,
                        "summary": output.summary,
                    },
                )

            project.status = "COMPLETED"
            project.current_stage = "report"
            project.progress = 100
            await self.db.commit()
            await event_bus.publish(
                project_id,
                {"type": "research.completed", "research_id": str(project_id)},
            )
        except Exception as exc:  # noqa: BLE001
            project.status = "FAILED"
            project.error_message = str(exc)
            await self.db.commit()
            await event_bus.publish(
                project_id,
                {"type": "research.failed", "research_id": str(project_id), "error": str(exc)},
            )

    async def _persist_agent_output(
        self, project_id: UUID, agent_type: str, data: dict[str, Any], context: dict[str, Any]
    ) -> None:
        if agent_type == "research":
            sources = data.get("sources") or []
            persisted = []
            for src in sources:
                entity = Source(
                    project_id=project_id,
                    title=src.get("title") or "Untitled",
                    authors=src.get("authors") or [],
                    year=src.get("year"),
                    doi=src.get("doi"),
                    url=src.get("url"),
                    venue=src.get("venue"),
                    abstract=src.get("abstract"),
                    provider=src.get("provider") or "openalex",
                    external_id=src.get("external_id"),
                    raw_metadata=src.get("raw_metadata"),
                )
                self.db.add(entity)
                await self.db.flush()
                persisted.append(
                    {
                        "id": str(entity.id),
                        "title": entity.title,
                        "authors": entity.authors,
                        "year": entity.year,
                        "doi": entity.doi,
                        "url": entity.url,
                        "venue": entity.venue,
                        "abstract": entity.abstract,
                        "provider": entity.provider,
                    }
                )
            context["sources"] = persisted

        elif agent_type == "evidence":
            sources = context.get("sources") or []
            evidence_out = []
            for item in data.get("evidence") or []:
                claim = Claim(project_id=project_id, statement=item.get("claim_statement") or item.get("excerpt") or "")
                self.db.add(claim)
                await self.db.flush()
                source_id = None
                idx = item.get("source_index")
                if isinstance(idx, int) and 0 <= idx < len(sources):
                    source_id = UUID(sources[idx]["id"])
                evidence = Evidence(
                    project_id=project_id,
                    claim_id=claim.id,
                    source_id=source_id,
                    excerpt=item.get("excerpt") or claim.statement,
                    location=item.get("location"),
                    verification_status=item.get("verification_status") or "PENDING_VERIFICATION",
                    notes=item.get("notes"),
                )
                self.db.add(evidence)
                await self.db.flush()
                evidence_out.append(
                    {
                        "id": str(evidence.id),
                        "claim_id": str(claim.id),
                        "source_id": str(source_id) if source_id else None,
                        "excerpt": evidence.excerpt,
                        "verification_status": evidence.verification_status,
                    }
                )
            context["evidence"] = evidence_out

        elif agent_type == "hypothesis":
            hyps = []
            for item in data.get("hypotheses") or []:
                hyp = Hypothesis(
                    project_id=project_id,
                    description=item.get("description") or "",
                    rationale=item.get("rationale"),
                    supporting_evidence_ids=item.get("supporting_evidence_ids") or [],
                    contradicting_evidence_ids=item.get("contradicting_evidence_ids") or [],
                    variables=item.get("variables") or [],
                    validation_method=item.get("validation_method"),
                    status=item.get("status") or "PROPOSED",
                )
                self.db.add(hyp)
                await self.db.flush()
                hyps.append(
                    {
                        "id": str(hyp.id),
                        "description": hyp.description,
                        "rationale": hyp.rationale,
                        "status": hyp.status,
                        "variables": hyp.variables,
                        "validation_method": hyp.validation_method,
                    }
                )
            context["hypotheses"] = hyps

        elif agent_type == "critical_review":
            context["review"] = data.get("review") or {}

        elif agent_type == "data_scientist":
            context["analysis"] = data.get("analysis")

        elif agent_type == "synthesis":
            report_content = data.get("report") or {}
            report = Report(
                project_id=project_id,
                version=1,
                title="Research Report",
                content=report_content,
            )
            self.db.add(report)

        await self.db.flush()

    async def _audit(
        self, user_id: UUID | None, project_id: UUID | None, action: str, details: dict[str, Any] | None = None
    ) -> None:
        self.db.add(AuditLog(user_id=user_id, project_id=project_id, action=action, details=details))
