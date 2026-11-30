from app.agents.base import AgentInput, AgentOutput, BaseAgent
from app.integrations.openalex import openalex_client


class ResearchAgent(BaseAgent):
    agent_type = "research"
    name = "Research Agent"
    specialization = "Scientific literature discovery"

    async def run(self, payload: AgentInput) -> AgentOutput:
        query = payload.research_question
        domain = payload.context.get("domain")
        if domain:
            query = f"{query} {domain}"

        try:
            works = await openalex_client.search_works(query, per_page=12)
        except Exception as exc:  # noqa: BLE001
            return AgentOutput(
                agent_type=self.agent_type,
                status="FAILED",
                summary="Failed to query scientific sources",
                errors=[str(exc)],
            )

        return AgentOutput(
            agent_type=self.agent_type,
            summary=f"Retrieved {len(works)} sources from OpenAlex",
            data={"sources": works, "provider": "openalex", "query": query},
        )
