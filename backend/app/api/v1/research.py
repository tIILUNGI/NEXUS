import asyncio
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from app.agents.registry import list_agents
from app.core.database import AsyncSessionLocal, get_db
from app.core.deps import get_current_user
from app.models.research import Approval
from app.models.user import User
from app.reports.pdf import build_report_pdf
from app.reports.pptx import build_report_pptx
from app.reports.xlsx import build_report_xlsx
from app.schemas.research import (
    ApprovalDecision,
    ApprovalResponse,
    ResearchCreate,
    ResearchDetailResponse,
    ResearchResponse,
    ResearchUpdate,
    SystemStatusResponse,
)
from app.core.config import get_settings
from app.services.event_bus import event_bus
from app.services.research_service import ResearchService

router = APIRouter(tags=["research"])


def _to_detail(project) -> ResearchDetailResponse:
    return ResearchDetailResponse(
        id=project.id,
        title=project.title,
        research_question=project.research_question,
        domain=project.domain,
        objectives=project.objectives,
        desired_output=project.desired_output,
        scope=project.scope,
        status=project.status,
        current_stage=project.current_stage,
        progress=project.progress,
        error_message=project.error_message,
        created_at=project.created_at,
        updated_at=project.updated_at,
        plans=project.plans,
        tasks=project.tasks,
        executions=project.executions,
        sources=project.sources,
        evidence=project.evidence_items,
        hypotheses=project.hypotheses,
        approvals=project.approvals,
        reports=project.reports,
    )


@router.get("/system/status", response_model=SystemStatusResponse)
async def system_status() -> SystemStatusResponse:
    settings = get_settings()
    return SystemStatusResponse(
        app=settings.app_name,
        environment=settings.app_env,
        llm_configured=settings.llm_configured,
        email_configured=settings.email_enabled and bool(settings.smtp_host),
    )


@router.get("/agents")
async def agents_catalog(_: User = Depends(get_current_user)) -> list[dict[str, str]]:
    return list_agents()


@router.post("/research", response_model=ResearchResponse, status_code=status.HTTP_201_CREATED)
async def create_research(
    payload: ResearchCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchResponse:
    service = ResearchService(db)
    project = await service.create_project(user, payload)
    return ResearchResponse.model_validate(project)


@router.get("/research", response_model=list[ResearchResponse])
async def list_research(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ResearchResponse]:
    service = ResearchService(db)
    projects = await service.list_projects(user)
    return [ResearchResponse.model_validate(p) for p in projects]


@router.get("/research/{research_id}", response_model=ResearchDetailResponse)
async def get_research(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchDetailResponse:
    service = ResearchService(db)
    project = await service.get_project(user, research_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Research not found")
    return _to_detail(project)


@router.patch("/research/{research_id}", response_model=ResearchResponse)
async def update_research(
    research_id: UUID,
    payload: ResearchUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchResponse:
    service = ResearchService(db)
    try:
        project = await service.update_project(user, research_id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return ResearchResponse.model_validate(project)


@router.delete("/research/{research_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_research(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    service = ResearchService(db)
    try:
        await service.delete_project(user, research_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/research/{research_id}/plan", response_model=ResearchDetailResponse)
async def generate_plan(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchDetailResponse:
    service = ResearchService(db)
    try:
        project = await service.generate_plan(user, research_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return _to_detail(project)


@router.post("/research/{research_id}/start", response_model=ResearchResponse)
async def start_research(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchResponse:
    service = ResearchService(db)
    try:
        project = await service.start_execution(user, research_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    async def _runner() -> None:
        async with AsyncSessionLocal() as session:
            runner = ResearchService(session)
            await runner.run_pipeline(research_id, user.id)

    asyncio.create_task(_runner())
    return ResearchResponse.model_validate(project)


@router.post("/research/{research_id}/pause", response_model=ResearchResponse)
async def pause_research(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResearchResponse:
    service = ResearchService(db)
    try:
        project = await service.pause(user, research_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return ResearchResponse.model_validate(project)


@router.get("/approvals", response_model=list[ApprovalResponse])
async def list_approvals(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ApprovalResponse]:
    service = ResearchService(db)
    projects = await service.list_projects(user)
    ids = [p.id for p in projects]
    if not ids:
        return []
    result = await db.execute(select(Approval).where(Approval.project_id.in_(ids), Approval.status == "PENDING"))
    return [ApprovalResponse.model_validate(a) for a in result.scalars().all()]


@router.post("/approvals/{approval_id}/decision", response_model=ApprovalResponse)
async def decide_approval(
    approval_id: UUID,
    payload: ApprovalDecision,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ApprovalResponse:
    service = ResearchService(db)
    try:
        approval = await service.decide_approval(user, approval_id, payload.decision, payload.reason)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return ApprovalResponse.model_validate(approval)


@router.get("/research/{research_id}/events")
async def research_events(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ResearchService(db)
    project = await service.get_project(user, research_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Research not found")

    queue = await event_bus.subscribe(research_id)

    async def event_generator():
        try:
            yield {"event": "connected", "data": {"research_id": str(research_id)}}
            while True:
                event = await queue.get()
                yield {"event": event.get("type", "message"), "data": event}
        finally:
            await event_bus.unsubscribe(research_id, queue)

    return EventSourceResponse(event_generator())


@router.get("/research/{research_id}/report/pdf")
async def export_report_pdf(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ResearchService(db)
    project = await service.get_project(user, research_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Research not found")
    if not project.reports:
        raise HTTPException(status_code=404, detail="No report available yet")

    pdf_bytes = build_report_pdf(project.title, project.reports[-1].content)
    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="nexus-report-{research_id}.pdf"'},
    )

@router.get("/research/{research_id}/report/pptx")
async def export_report_pptx(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ResearchService(db)
    project = await service.get_project(user, research_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Research not found")
    if not project.reports:
        raise HTTPException(status_code=404, detail="No report available yet")

    pptx_bytes = build_report_pptx(project.title, project.reports[-1].content)
    return StreamingResponse(
        iter([pptx_bytes]),
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        headers={"Content-Disposition": f'attachment; filename="nexus-report-{research_id}.pptx"'},
    )


@router.get("/research/{research_id}/report/xlsx")
async def export_report_xlsx(
    research_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ResearchService(db)
    project = await service.get_project(user, research_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Research not found")
    if not project.reports:
        raise HTTPException(status_code=404, detail="No report available yet")

    xlsx_bytes = build_report_xlsx(project.title, project.reports[-1].content)
    return StreamingResponse(
        iter([xlsx_bytes]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="nexus-report-{research_id}.xlsx"'},
    )
