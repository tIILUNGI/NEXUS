"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { ApiError, resetPassword } from "@/lib/api";
import { useI18n } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";
  const { t } = useI18n();

  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!token.trim()) {
      setError(t.auth.resetTokenRequired);
      return;
    }
    if (password.length < 8) {
      setError(t.auth.passwordMin);
      return;
    }
    if (password !== confirm) {
      setError(t.auth.passwordMismatch);
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword(token.trim(), password);
      setMessage(res.message || t.auth.passwordUpdated);
      setTimeout(() => router.replace("/sign-in"), 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : t.auth.unableReset);
    } finally {
      setLoading(false);
    }
  }

  const fieldClass =
    "h-12 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-cyan";

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
        {t.auth.resetTitle}
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {t.auth.resetTitle}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">{t.auth.resetBody}</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        {!tokenFromUrl ? (
          <div className="space-y-2">
            <Label htmlFor="token" className="text-white/70">
              {t.auth.resetToken}
            </Label>
            <Input
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={t.auth.resetTokenPlaceholder}
              className={fieldClass}
              required
            />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="password" className="text-white/70">
            {t.auth.newPassword}
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.newPasswordPlaceholder}
            className={fieldClass}
            required
            minLength={8}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm" className="text-white/70">
            {t.auth.confirmPassword}
          </Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={fieldClass}
            required
            minLength={8}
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
          {loading ? t.auth.updating : t.auth.updatePassword}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-white/45">
        <Link href="/sign-in" className="font-medium text-cyan hover:underline">
          {t.auth.backToSignIn}
        </Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {t.auth.resetTitle}
          </h1>
          <p className="mt-3 text-sm text-white/50">{t.common.loading}</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
