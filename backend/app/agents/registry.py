from app.agents.base import BaseAgent
from app.agents.critical_review.agent import CriticalReviewAgent
from app.agents.data_scientist.agent import DataScientistAgent
from app.agents.evidence.agent import EvidenceAgent
from app.agents.hypothesis.agent import HypothesisAgent
from app.agents.research.agent import ResearchAgent
from app.agents.synthesis.agent import SynthesisAgent

AGENT_REGISTRY: dict[str, BaseAgent] = {
    "research": ResearchAgent(),
    "evidence": EvidenceAgent(),
    "hypothesis": HypothesisAgent(),
    "data_scientist": DataScientistAgent(),
    "critical_review": CriticalReviewAgent(),
    "synthesis": SynthesisAgent(),
}


def get_agent(agent_type: str) -> BaseAgent:
    agent = AGENT_REGISTRY.get(agent_type)
    if agent is None:
        raise KeyError(f"Unknown agent type: {agent_type}")
    return agent


def list_agents() -> list[dict[str, str]]:
    return [
        {
            "agent_type": agent.agent_type,
            "name": agent.name,
            "specialization": agent.specialization,
        }
        for agent in AGENT_REGISTRY.values()
    ]
