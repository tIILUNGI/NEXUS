from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class AgentInput(BaseModel):
    research_id: UUID
    research_question: str
    context: dict[str, Any] = Field(default_factory=dict)


class AgentOutput(BaseModel):
    agent_type: str
    status: str = "COMPLETED"
    summary: str
    data: dict[str, Any] = Field(default_factory=dict)
    errors: list[str] = Field(default_factory=list)


class BaseAgent(ABC):
    agent_type: str
    name: str
    specialization: str

    @abstractmethod
    async def run(self, payload: AgentInput) -> AgentOutput:
        raise NotImplementedError
