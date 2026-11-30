"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, FileText, Lightbulb, Target } from "lucide-react";
import { ApiError, createResearch, generatePlan } from "@/lib/api";
import { useI18n } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function NewResearchPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [question, setQuestion] = useState("");
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState("");
  const [objectives, setObjectives] = useState("");
  const [desiredOutput, setDesiredOutput] = useState("");
  const [scope, setScope] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const researchQuestion = question.trim();
    if (researchQuestion.length < 10) {
      setError(t.newResearch.questionTooShort);
      return;
    }

    setLoading(true);
    try {
      const objectivesList = objectives
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);

      const project = await createResearch({
        research_question: researchQuestion,
        title: title.trim() || undefined,
        domain: domain.trim() || undefined,
        objectives: objectivesList.length ? objectivesList : undefined,
        desired_output: desiredOutput.trim() || undefined,
        scope: scope.trim() || undefined,
      });

      try {
        await generatePlan(project.id);
      } catch {
        // Plan generation may fail if LLM is not configured; still open workspace.
      }

      router.push(`/research/${project.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : t.newResearch.createError);
      setLoading(false);
    }
  }

  const tips = [
    { icon: Target, text: t.newResearch.domainPlaceholder },
    { icon: Compass, text: t.newResearch.scopePlaceholder },
    { icon: FileText, text: t.newResearch.desiredOutputPlaceholder },
  ];

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_55%,#155eef_140%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,212,255,0.2),transparent_35%)]" />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
            <Lightbulb className="h-3.5 w-3.5" />
            {t.sidebar.newInvestigation}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            {t.newResearch.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {t.newResearch.subtitle}
          </p>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="border-[#d7e0ef] shadow-sm">
          <CardHeader className="border-b border-[#e4e7ec] pb-5">
            <CardTitle className="text-xl text-[#101828]">{t.newResearch.question}</CardTitle>
            <CardDescription>{t.newResearch.subtitle}</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="question" className="text-[#344054]">
                  {t.newResearch.question}
                </Label>
                <Textarea
                  id="question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={t.newResearch.questionPlaceholder}
                  className="min-h-[140px] resize-y border-[#d7e0ef] bg-white text-base"
                  required
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-[#344054]">{t.newResearch.titleField}</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t.newResearch.titlePlaceholder}
                    className="h-11 border-[#d7e0ef] bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain" className="text-[#344054]">{t.newResearch.domain}</Label>
                  <Input
                    id="domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder={t.newResearch.domainPlaceholder}
                    className="h-11 border-[#d7e0ef] bg-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="objectives" className="text-[#344054]">{t.newResearch.objectives}</Label>
                <Textarea
                  id="objectives"
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder={t.newResearch.objectivesPlaceholder}
                  className="min-h-[120px] border-[#d7e0ef] bg-white"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="desired_output" className="text-[#344054]">{t.newResearch.desiredOutput}</Label>
                  <Input
                    id="desired_output"
                    value={desiredOutput}
                    onChange={(e) => setDesiredOutput(e.target.value)}
                    placeholder={t.newResearch.desiredOutputPlaceholder}
                    className="h-11 border-[#d7e0ef] bg-white"
                  />
                </div>
                <div className="space-y-2 md:row-span-1">
                  <Label htmlFor="scope" className="text-[#344054]">{t.newResearch.scope}</Label>
                  <Textarea
                    id="scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    placeholder={t.newResearch.scopePlaceholder}
                    className="min-h-[44px] border-[#d7e0ef] bg-white"
                  />
                </div>
              </div>

              {error ? (
                <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-col gap-3 border-t border-[#e4e7ec] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#667085]">{t.newResearch.subtitle}</p>
                <Button type="submit" variant="glow" className="rounded-xl px-6" disabled={loading}>
                  {loading ? t.newResearch.submitting : t.newResearch.submit}
                  {!loading ? <ArrowRight className="h-4 w-4" /> : null}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-[#d7e0ef] shadow-sm">
            <CardHeader>
              <CardTitle className="text-base text-[#101828]">NEXUS</CardTitle>
              <CardDescription>{t.topbar.tagline}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {tips.map((tip) => {
                const Icon = tip.icon;
                return (
                  <div key={tip.text} className="flex gap-3 rounded-xl border border-[#e4e7ec] bg-[#f8fafc] p-3">
                    <div className="mt-0.5 rounded-lg bg-[#eff6ff] p-1.5 text-[#155eef]">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-xs leading-relaxed text-[#475467]">{tip.text}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
