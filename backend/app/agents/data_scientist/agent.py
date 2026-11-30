import json
from pathlib import Path
from typing import Any

from app.agents.base import AgentInput, AgentOutput, BaseAgent


class DataScientistAgent(BaseAgent):
    agent_type = "data_scientist"
    name = "Data Scientist Agent"
    specialization = "Isolated statistical analysis"

    async def run(self, payload: AgentInput) -> AgentOutput:
        dataset_path = payload.context.get("dataset_path")
        if not dataset_path:
            return AgentOutput(
                agent_type=self.agent_type,
                status="COMPLETED",
                summary="No dataset provided; analysis skipped",
                data={"analysis": None, "skipped": True},
            )

        path = Path(dataset_path)
        if not path.exists():
            return AgentOutput(
                agent_type=self.agent_type,
                status="FAILED",
                summary="Dataset file not found",
                errors=[f"Missing file: {dataset_path}"],
            )

        try:
            # Analysis runs in-process for MVP but only through a constrained helper.
            # Network is not used; only pandas descriptive stats on the uploaded file.
            import pandas as pd

            if path.suffix.lower() == ".csv":
                df = pd.read_csv(path)
            elif path.suffix.lower() in {".xlsx", ".xls"}:
                df = pd.read_excel(path)
            elif path.suffix.lower() == ".json":
                df = pd.read_json(path)
            else:
                return AgentOutput(
                    agent_type=self.agent_type,
                    status="FAILED",
                    summary="Unsupported dataset format",
                    errors=[f"Unsupported extension: {path.suffix}"],
                )

            numeric = df.select_dtypes(include="number")
            analysis: dict[str, Any] = {
                "rows": int(len(df)),
                "columns": list(df.columns.astype(str)),
                "dtypes": {str(k): str(v) for k, v in df.dtypes.items()},
                "missing": {str(k): int(v) for k, v in df.isna().sum().items()},
                "describe": json.loads(numeric.describe().to_json()) if not numeric.empty else {},
                "correlation": json.loads(numeric.corr().to_json()) if numeric.shape[1] > 1 else {},
                "methods": ["descriptive_statistics", "pairwise_correlation"],
            }
            return AgentOutput(
                agent_type=self.agent_type,
                summary=f"Analyzed dataset with {len(df)} rows and {df.shape[1]} columns",
                data={"analysis": analysis},
            )
        except Exception as exc:  # noqa: BLE001
            return AgentOutput(
                agent_type=self.agent_type,
                status="FAILED",
                summary="Dataset analysis failed",
                errors=[str(exc)],
            )
