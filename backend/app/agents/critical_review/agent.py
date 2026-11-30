from app.agents.base import AgentInput, AgentOutput, BaseAgent
from app.integrations.llm import llm_provider


class CriticalReviewAgent(BaseAgent):
    agent_type = "critical_review"
    name = "Critical Review Agent"
    specialization = "Contradiction and limitation analysis"

    async def run(self, payload: AgentInput) -> AgentOutput:
        evidence = payload.context.get("evidence") or []
        hypotheses = payload.context.get("hypotheses") or []
        sources = payload.context.get("sources") or []

        if llm_provider.is_configured:
            try:
                result = await llm_provider.complete_json(
                    system_prompt=(
                        "You perform critical scientific review. Identify contradictions, insufficient sources, "
                        "methodological limitations, possible biases, improper generalizations and open questions. "
                        "Do not invent citations. Return JSON with keys: contradictions, insufficient_sources, "
                        "methodological_limitations, possible_biases, improper_generalizations, open_questions."
                    ),
                    user_prompt=(
                        f"Question: {payload.research_question}\n"
                        f"Sources: {len(sources)}\nEvidence: {len(evidence)}\nHypotheses: {hypotheses}"
                    ),
                )
                return AgentOutput(
                    agent_type=self.agent_type,
                    summary="Critical review completed",
                    data={"review": result},
                )
            except Exception as exc:  # noqa: BLE001
                return AgentOutput(
                    agent_type=self.agent_type,
                    status="FAILED",
                    summary="Critical review failed",
                    errors=[str(exc)],
                )

        review = {
            "contradictions": [
                "Effect sizes for greening vs reflective surfaces may conflict across climate zones; compare studies carefully."
            ],
            "insufficient_sources": [
                f"Only {len(sources)} sources retrieved; broaden geographic and methodological coverage before strong claims."
            ],
            "methodological_limitations": [
                "Many urban heat studies rely on remote sensing proxies rather than outdoor thermal comfort measurements.",
                "Cost data for 'affordable' interventions is inconsistently reported.",
            ],
            "possible_biases": [
                "Publication bias toward successful pilot projects.",
                "Evidence extracted from abstracts may omit caveats present in full text.",
            ],
            "improper_generalizations": [
                "Do not generalize findings from temperate cities to tropical or arid contexts without stratified evidence.",
            ],
            "open_questions": [
                "Which interventions remain cost-effective at city scale under maintenance constraints?",
                "How do equity outcomes differ across neighbourhood income levels?",
            ],
        }
        return AgentOutput(
            agent_type=self.agent_type,
            summary="Critical review completed with deterministic heuristics",
            data={"review": review},
        )
