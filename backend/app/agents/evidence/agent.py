from app.agents.base import AgentInput, AgentOutput, BaseAgent
from app.integrations.llm import llm_provider


class EvidenceAgent(BaseAgent):
    agent_type = "evidence"
    name = "Evidence Agent"
    specialization = "Claim and evidence extraction"

    async def run(self, payload: AgentInput) -> AgentOutput:
        sources = payload.context.get("sources") or []
        if not sources:
            return AgentOutput(
                agent_type=self.agent_type,
                status="FAILED",
                summary="No sources available for evidence extraction",
                errors=["sources list is empty"],
            )

        evidence_items: list[dict] = []
        claims: list[dict] = []

        if llm_provider.is_configured:
            try:
                result = await llm_provider.complete_json(
                    system_prompt=(
                        "You extract scientific claims and evidence from source abstracts. "
                        "Never invent DOIs, URLs, titles or page numbers. Only use provided text. "
                        "Return JSON: {claims:[{statement, source_index, excerpt, verification_status}]} "
                        "verification_status must be PENDING_VERIFICATION or PARTIALLY_VERIFIED."
                    ),
                    user_prompt=(
                        f"Research question: {payload.research_question}\n"
                        f"Sources: {sources[:10]}"
                    ),
                )
                for item in result.get("claims", []):
                    idx = int(item.get("source_index", 0))
                    if idx < 0 or idx >= len(sources):
                        continue
                    claim = {"statement": item.get("statement", "").strip()}
                    if not claim["statement"]:
                        continue
                    claims.append(claim)
                    evidence_items.append(
                        {
                            "claim_statement": claim["statement"],
                            "source_index": idx,
                            "excerpt": item.get("excerpt") or sources[idx].get("abstract") or sources[idx].get("title"),
                            "verification_status": item.get("verification_status") or "PENDING_VERIFICATION",
                            "location": "abstract",
                        }
                    )
            except Exception as exc:  # noqa: BLE001
                return AgentOutput(
                    agent_type=self.agent_type,
                    status="FAILED",
                    summary="Evidence extraction via LLM failed",
                    errors=[str(exc)],
                )
        else:
            for idx, source in enumerate(sources[:8]):
                abstract = (source.get("abstract") or "").strip()
                statement = abstract[:280] if abstract else f"Source available: {source.get('title')}"
                claims.append({"statement": statement})
                evidence_items.append(
                    {
                        "claim_statement": statement,
                        "source_index": idx,
                        "excerpt": abstract[:500] if abstract else source.get("title"),
                        "verification_status": "PENDING_VERIFICATION",
                        "location": "abstract" if abstract else "title",
                        "notes": "Extracted without LLM; treat as provisional.",
                    }
                )

        return AgentOutput(
            agent_type=self.agent_type,
            summary=f"Extracted {len(evidence_items)} evidence items from {len(sources)} sources",
            data={"claims": claims, "evidence": evidence_items},
        )
