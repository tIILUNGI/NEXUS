"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PlusCircle, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/i18n/provider";
import { ApiError, deleteResearch, listResearch, type Research } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function ResearchListPage() {
  const { t, format, locale } = useI18n();
  const [items, setItems] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await listResearch();
        if (!cancelled) setItems(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.detail : t.research.loadError);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [t.research.loadError]);

  const statuses = useMemo(
    () => Array.from(new Set(items.map((item) => item.status.toUpperCase()))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "ALL" && item.status.toUpperCase() !== statusFilter) return false;
      if (!needle) return true;
      return [item.title, item.research_question, item.domain]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [items, query, statusFilter]);

  async function onDelete(item: Research) {
    if (!window.confirm(t.research.deleteConfirm)) return;
    setDeleting(item.id);
    try {
      await deleteResearch(item.id);
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      toast.success(t.research.deleted);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.research.deleteError);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-navy">{t.research.title}</h1>
          <p className="mt-1 text-sm text-muted">{t.research.subtitle}</p>
        </div>
        <Button asChild>
          <Link href="/research/new">
            <PlusCircle className="h-4 w-4" />
            {t.research.newInvestigation}
          </Link>
        </Button>
      </div>

      {!loading && items.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.research.searchPlaceholder}
              className="h-11 pl-9"
              aria-label={t.common.search}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label={t.research.statusFilter}
            className="h-11 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">{t.research.allStatuses}</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {t.status[status] ?? status}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted sm:ml-2">
            {format(t.research.count, { count: filtered.length })}
          </span>
        </div>
      ) : null}

      {error ? (
        <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted">{t.research.loading}</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t.research.emptyTitle}
          description={t.research.emptyDescription}
          action={
            <Button asChild>
              <Link href="/research/new">{t.research.startResearch}</Link>
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t.common.noResults}
          description={t.research.noResults}
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
            >
              {t.common.removeFilters}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item.id} className="transition-colors hover:bg-background/60">
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <Link href={`/research/${item.id}`} className="block min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        {item.title}
                      </h2>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">
                      {item.research_question}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {format(t.research.updated, { date: formatDate(item.updated_at, locale) })}
                      {item.domain ? ` · ${item.domain}` : ""}
                    </p>
                  </Link>
                  <div className="w-full space-y-3 lg:w-64">
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-muted">
                        <span>{t.research.progress}</span>
                        <span>{item.progress}%</span>
                      </div>
                      <Progress value={item.progress} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/research/${item.id}`}>{t.common.openWorkspace}</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void onDelete(item)}
                        disabled={deleting === item.id}
                        aria-label={t.research.deleteTitle}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deleting === item.id ? t.common.deleting : t.common.delete}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
