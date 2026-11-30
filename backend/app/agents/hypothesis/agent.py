from app.agents.base import AgentInput, AgentOutput, BaseAgent
from app.integrations.llm import llm_provider


class HypothesisAgent(BaseAgent):
    agent_type = "hypothesis"
    name = "Hypothesis Agent"
    specialization = "Investigable hypothesis generation"

    async def run(self, payload: AgentInput) -> AgentOutput:
        evidence = payload.context.get("evidence") or []
        sources = payload.context.get("sources") or []

        if llm_provider.is_configured:
            try:
                result = await llm_provider.complete_json(
                    system_prompt=(
                        "You formulate investigable hypotheses, never absolute truths. "
                        "Each hypothesis must include description, rationale, variables, "
                        "validation_method and status=PROPOSED. Return JSON {hypotheses:[...]}."
                    ),
                    user_prompt=(
                        f"Question: {payload.research_question}\n"
                        f"Evidence count: {len(evidence)}\n"
                        f"Sources count: {len(sources)}\n"
                        f"Evidence sample: {evidence[:6]}"
                    ),
                )
                hypotheses = result.get("hypotheses") or []
                for hyp in hypotheses:
                    hyp["status"] = "PROPOSED"
                return AgentOutput(
                    agent_type=self.agent_type,
                    summary=f"Proposed {len(hypotheses)} investigable hypotheses",
                    data={"hypotheses": hypotheses},
                )
            except Exception as exc:  # noqa: BLE001
                return AgentOutput(
                    agent_type=self.agent_type,
                    status="FAILED",
                    summary="Hypothesis generation failed",
                    errors=[str(exc)],
                )

        hypotheses = [
            {
                "description": (
                    "Affordable urban greening interventions reduce local surface temperatures "
                    "under dense built-environment conditions."
                ),
                "rationale": "Derived from literature patterns around vegetation and cool materials; requires verification against collected sources.",
                "variables": ["intervention_type", "urban_density", "temperature_delta", "cost"],
                "validation_method": "Compare reported effect sizes across studies controlling for climate zone and scale.",
                "status": "PROPOSED",
                "supporting_evidence_ids": [],
                "contradicting_evidence_ids": [],
            },
            {
                "description": (
                    "Reflective pavements are most effective in dry climates with high solar irradiance "
                    "and lower vegetation cover."
                ),
                "rationale": "Conditional effectiveness is expected; do not treat as established fact.",
                "variables": ["albedo", "climate_zone", "vegetation_cover"],
                "validation_method": "Stratify evidence by climate and surface type.",
                "status": "PROPOSED",
                "supporting_evidence_ids": [],
                "contradicting_evidence_ids": [],
            },
        ]
        return AgentOutput(
            agent_type=self.agent_type,
            summary=f"Proposed {len(hypotheses)} provisional hypotheses (template; configure LLM for adaptive generation)",
            data={"hypotheses": hypotheses},
        )
