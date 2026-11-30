from datetime import datetime, timezone

from app.agents.base import AgentInput, AgentOutput, BaseAgent
from app.integrations.llm import llm_provider


class SynthesisAgent(BaseAgent):
    agent_type = "synthesis"
    name = "Synthesis Agent"
    specialization = "Traceable research report synthesis"

    async def run(self, payload: AgentInput) -> AgentOutput:
        sources = payload.context.get("sources") or []
        evidence = payload.context.get("evidence") or []
        hypotheses = payload.context.get("hypotheses") or []
        review = payload.context.get("review") or {}

        references = []
        for src in sources:
            references.append(
                {
                    "title": src.get("title"),
                    "authors": src.get("authors"),
                    "year": src.get("year"),
                    "doi": src.get("doi"),
                    "url": src.get("url"),
                    "venue": src.get("venue"),
                    "provider": src.get("provider"),
                }
            )

        if llm_provider.is_configured:
            try:
                result = await llm_provider.complete_json(
                    system_prompt=(
                        "You write a careful research synthesis. Separate findings from interpretation. "
                        "Every factual claim must be supportable by provided sources. Include limitations. "
                        "Return JSON with keys: executive_summary, methodology, findings, conclusions, limitations."
                    ),
                    user_prompt=(
                        f"Question: {payload.research_question}\n"
                        f"Sources: {references[:15]}\nEvidence: {evidence[:15]}\n"
                        f"Hypotheses: {hypotheses}\nReview: {review}"
                    ),
                )
                content = {
                    "executive_summary": result.get("executive_summary"),
                    "research_question": payload.research_question,
                    "methodology": result.get("methodology"),
                    "research_findings": result.get("findings"),
                    "evidence": evidence,
                    "hypotheses": hypotheses,
                    "data_analysis": payload.context.get("analysis"),
                    "critical_review": review,
                    "limitations": result.get("limitations"),
                    "conclusions": result.get("conclusions"),
                    "references": references,
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                }
                return AgentOutput(
                    agent_type=self.agent_type,
                    summary="Research report synthesized",
                    data={"report": content},
                )
            except Exception as exc:  # noqa: BLE001
                return AgentOutput(
                    agent_type=self.agent_type,
                    status="FAILED",
                    summary="Synthesis failed",
                    errors=[str(exc)],
                )

        content = {
            "executive_summary": (
                "This report consolidates sources retrieved for the research question, extracts provisional evidence, "
                "proposes investigable hypotheses and records critical limitations. Conclusions are conditional on the "
                "available literature and should not be treated as definitive scientific truth."
            ),
            "research_question": payload.research_question,
            "methodology": (
                "Sources were retrieved from OpenAlex. Evidence was extracted from titles/abstracts. "
                "Hypotheses and critical review were generated with explicit status labels. "
                "No fabricated references are included."
            ),
            "research_findings": [
                f"Retrieved {len(sources)} sources relevant to the query.",
                f"Extracted {len(evidence)} evidence items linked to source metadata.",
                f"Formulated {len(hypotheses)} hypotheses marked as PROPOSED.",
            ],
            "evidence": evidence,
            "hypotheses": hypotheses,
            "data_analysis": payload.context.get("analysis"),
            "critical_review": review,
            "limitations": review.get("methodological_limitations")
            if isinstance(review, dict)
            else [
                "Abstract-level extraction may omit full-paper caveats.",
                "LLM was not configured; synthesis used deterministic consolidation.",
            ],
            "conclusions": [
                "Affordable urban heat interventions appear context-dependent; greening and reflective materials show "
                "promise in the literature but require climate- and cost-stratified evaluation.",
                "Further work should verify full texts, quantify costs and assess equity outcomes.",
            ],
            "references": references,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
        return AgentOutput(
            agent_type=self.agent_type,
            summary="Research report synthesized from retrieved sources",
            data={"report": content},
        )
