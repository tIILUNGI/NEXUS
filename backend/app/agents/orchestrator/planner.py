from typing import Any

from app.integrations.llm import LLMNotConfiguredError, llm_provider


DEFAULT_PLAN_STEPS = [
    {
        "name": "Discover scientific sources",
        "description": "Search OpenAlex and related catalogues for peer-reviewed literature relevant to the research question.",
        "agent_type": "research",
        "depends_on": [],
        "expected_output": "Curated list of sources with metadata and URLs",
    },
    {
        "name": "Extract evidence",
        "description": "Extract verifiable claims and excerpts linked to original sources.",
        "agent_type": "evidence",
        "depends_on": ["Discover scientific sources"],
        "expected_output": "Evidence records with verification status",
    },
    {
        "name": "Formulate hypotheses",
        "description": "Identify gaps and propose testable hypotheses grounded in collected evidence.",
        "agent_type": "hypothesis",
        "depends_on": ["Extract evidence"],
        "expected_output": "Structured hypotheses with supporting and contradicting evidence",
    },
    {
        "name": "Critical review",
        "description": "Identify contradictions, limitations, biases and unanswered questions.",
        "agent_type": "critical_review",
        "depends_on": ["Formulate hypotheses"],
        "expected_output": "Critical review findings",
    },
    {
        "name": "Synthesize report",
        "description": "Produce a structured research report with traceable references.",
        "agent_type": "synthesis",
        "depends_on": ["Critical review"],
        "expected_output": "Versioned research report",
    },
]


async def build_research_plan(
    research_question: str,
    domain: str | None = None,
    objectives: list[str] | None = None,
) -> dict[str, Any]:
    objectives = objectives or []

    if llm_provider.is_configured:
        try:
            result = await llm_provider.complete_json(
                system_prompt=(
                    "You are the NEXUS Research Orchestrator. Build a rigorous, stepwise research plan "
                    "for specialized AI agents. Use only these agent_type values: research, evidence, "
                    "hypothesis, data_scientist, critical_review, synthesis. Return JSON with keys: "
                    "summary (string), steps (array of {name, description, agent_type, depends_on, expected_output})."
                ),
                user_prompt=(
                    f"Research question: {research_question}\n"
                    f"Domain: {domain or 'unspecified'}\n"
                    f"Objectives: {objectives or ['Derive from the question']}"
                ),
                schema_hint='{"summary":"...","steps":[{"name":"...","description":"...","agent_type":"research","depends_on":[],"expected_output":"..."}]}',
            )
            steps = result.get("steps") or DEFAULT_PLAN_STEPS
            return {
                "summary": result.get("summary")
                or f"Structured investigation plan for: {research_question[:160]}",
                "steps": steps,
                "generated_by": "llm",
            }
        except (LLMNotConfiguredError, Exception):
            pass

    domain_note = f" in the domain of {domain}" if domain else ""
    obj_note = f" Objectives: {'; '.join(objectives)}." if objectives else ""
    return {
        "summary": (
            f"Investigation plan{domain_note} for the question: {research_question[:200]}."
            f"{obj_note} Agents will discover sources, extract evidence, propose hypotheses, "
            "review critically and synthesize a traceable report."
        ),
        "steps": DEFAULT_PLAN_STEPS,
        "generated_by": "template",
        "note": (
            "Plan generated with the deterministic template because LLM_API_KEY is not configured "
            "or the LLM call failed. Configure LLM credentials for adaptive planning."
        ),
    }
