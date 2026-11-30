from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class ResearchCreate(BaseModel):
    research_question: str = Field(min_length=10, max_length=5000)
    title: str | None = Field(default=None, max_length=300)
    domain: str | None = Field(default=None, max_length=120)
    objectives: list[str] = Field(default_factory=list)
    desired_output: str | None = None
    scope: str | None = None


class ResearchUpdate(BaseModel):
    research_question: str | None = Field(default=None, min_length=10, max_length=5000)
    title: str | None = None
    domain: str | None = None
    objectives: list[str] | None = None
    desired_output: str | None = None
    scope: str | None = None
    status: str | None = None


class PlanStep(BaseModel):
    name: str
    description: str
    agent_type: str
    depends_on: list[str] = Field(default_factory=list)
    expected_output: str | None = None


class ResearchPlanResponse(BaseModel):
    id: UUID
    project_id: UUID
    version: int
    summary: str
    steps: list[dict[str, Any]]
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ResearchTaskResponse(BaseModel):
    id: UUID
    project_id: UUID
    name: str
    description: str
    agent_type: str
    status: str
    depends_on: list[Any] | None
    expected_output: str | None
    result: dict[str, Any] | None
    order_index: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AgentExecutionResponse(BaseModel):
    id: UUID
    project_id: UUID
    task_id: UUID | None
    agent_type: str
    status: str
    progress: int
    message: str | None
    output_payload: dict[str, Any] | None
    error_message: str | None
    started_at: datetime | None
    finished_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SourceResponse(BaseModel):
    id: UUID
    title: str
    authors: list[Any] | None
    year: int | None
    doi: str | None
    url: str | None
    venue: str | None
    abstract: str | None
    provider: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EvidenceResponse(BaseModel):
    id: UUID
    claim_id: UUID | None
    source_id: UUID | None
    excerpt: str
    location: str | None
    verification_status: str
    notes: str | None
    created_at: datetime
    source: SourceResponse | None = None

    model_config = {"from_attributes": True}


class HypothesisResponse(BaseModel):
    id: UUID
    description: str
    rationale: str | None
    supporting_evidence_ids: list[Any] | None
    contradicting_evidence_ids: list[Any] | None
    variables: list[Any] | None
    validation_method: str | None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ApprovalResponse(BaseModel):
    id: UUID
    project_id: UUID
    operation: str
    status: str
    requested_payload: dict[str, Any] | None
    decision_reason: str | None
    decided_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApprovalDecision(BaseModel):
    decision: str = Field(pattern="^(approve|reject|request_changes)$")
    reason: str | None = None


class ReportResponse(BaseModel):
    id: UUID
    project_id: UUID
    version: int
    title: str
    content: dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}


class ResearchResponse(BaseModel):
    id: UUID
    title: str
    research_question: str
    domain: str | None
    objectives: list[Any] | None
    desired_output: str | None
    scope: str | None
    status: str
    current_stage: str
    progress: int
    error_message: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResearchDetailResponse(ResearchResponse):
    plans: list[ResearchPlanResponse] = Field(default_factory=list)
    tasks: list[ResearchTaskResponse] = Field(default_factory=list)
    executions: list[AgentExecutionResponse] = Field(default_factory=list)
    sources: list[SourceResponse] = Field(default_factory=list)
    evidence: list[EvidenceResponse] = Field(default_factory=list)
    hypotheses: list[HypothesisResponse] = Field(default_factory=list)
    approvals: list[ApprovalResponse] = Field(default_factory=list)
    reports: list[ReportResponse] = Field(default_factory=list)


class SystemStatusResponse(BaseModel):
    app: str
    environment: str
    llm_configured: bool
    email_configured: bool
    database: str = "configured"
