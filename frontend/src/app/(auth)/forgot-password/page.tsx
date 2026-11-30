"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ApiError, forgotPassword } from "@/lib/api";
import { useI18n } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim()) {
      setError(t.auth.emailOnlyRequired);
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email.trim());
      setMessage(res.message || t.auth.resetSent);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : t.auth.unableSendReset);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
        {t.auth.forgotTitle}
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {t.auth.forgotTitle}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">{t.auth.forgotBody}</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-white/70">
            {t.auth.email}
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@institution.edu"
            className="h-12 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-cyan"
            required
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        {message ? (
          <p className="rounded-xl border border-cyan/30 bg-cyan/10 px-3 py-2 text-sm text-cyan">
            {message}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="glow"
          size="lg"
          className="w-full rounded-full"
          disabled={loading}
        >
          {loading ? t.auth.sending : t.auth.sendReset}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-white/45">
        {t.auth.remembered}{" "}
        <Link href="/sign-in" className="font-medium text-cyan hover:underline">
          {t.auth.backToSignIn}
        </Link>
      </p>
    </div>
  );
}
