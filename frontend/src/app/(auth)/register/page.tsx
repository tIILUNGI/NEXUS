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

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { t } = useI18n();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setError(t.auth.allRequired);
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
      await register(email.trim(), fullName.trim(), password);
      router.replace("/overview");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : t.auth.unableCreate);
    } finally {
      setLoading(false);
    }
  }

  const fieldClass =
    "h-12 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30 focus-visible:ring-cyan";

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">{t.auth.createAccess}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">{t.auth.joinTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">{t.auth.joinBody}</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName" className="text-white/70">
            {t.auth.fullName}
          </Label>
          <Input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={fieldClass}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-white/70">
            {t.auth.email}
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldClass}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password" className="text-white/70">
            {t.auth.password}
          </Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldClass}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm" className="text-white/70">
            {t.auth.confirmPassword}
          </Label>
          <Input
            id="confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={fieldClass}
            required
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="glow" size="lg" className="w-full rounded-full" disabled={loading}>
          {loading ? t.auth.creating : t.common.createAccount}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-white/45">
        {t.auth.alreadyHave}{" "}
        <Link href="/sign-in" className="font-medium text-cyan hover:underline">
          {t.common.signIn}
        </Link>
      </p>
    </div>
  );
}
