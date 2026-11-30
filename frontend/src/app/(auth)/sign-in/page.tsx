"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignInPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError(t.auth.emailRequired);
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/overview");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : t.auth.unableSignIn);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">{t.auth.welcomeBack}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">{t.auth.signInTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">{t.auth.signInBody}</p>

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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-white/70">
              {t.auth.password}
            </Label>
            <Link href="/forgot-password" className="text-xs font-medium text-cyan hover:underline">
              {t.auth.forgotPassword}
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-cyan"
            required
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="glow" size="lg" className="w-full rounded-full" disabled={loading}>
          {loading ? t.auth.signingIn : t.common.signIn}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-white/45">
        {t.auth.newToNexus}{" "}
        <Link href="/register" className="font-medium text-cyan hover:underline">
          {t.common.createAccount}
        </Link>
      </p>
    </div>
  );
}
