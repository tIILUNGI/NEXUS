"use client";

import { useI18n } from "@/i18n/provider";
import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/utils";

const VARIANT_MAP: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "destructive" | "navy" | "outline"
> = {
  DRAFT: "secondary",
  PLANNING: "default",
  AWAITING_APPROVAL: "warning",
  RUNNING: "default",
  PAUSED: "warning",
  COMPLETED: "success",
  FAILED: "destructive",
  READY: "default",
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "destructive",
  REQUEST_CHANGES: "warning",
  CHANGES_REQUESTED: "warning",
  QUEUED: "secondary",
  IN_PROGRESS: "default",
  DONE: "success",
  VERIFIED: "success",
  UNVERIFIED: "secondary",
  PENDING_VERIFICATION: "warning",
  SUPPORTED: "success",
  REFUTED: "destructive",
  OPEN: "default",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const key = status.toUpperCase();
  const variant = VARIANT_MAP[key] || "outline";
  const label = t.status[key] ?? statusLabel(status);
  return <Badge variant={variant}>{label}</Badge>;
}
