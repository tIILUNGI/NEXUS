"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/provider";
import { ApiError, systemStatus, updateProfile, type SystemStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

function ConfigFlag({ label, ok }: { label: string; ok: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between rounded-md border border-border px-4 py-3">
      <span className="text-sm text-foreground">{label}</span>
      <span
        className={
          ok
            ? "text-xs font-medium text-success"
            : "text-xs font-medium text-warning"
        }
      >
        {ok ? t.settings.configured : t.settings.notConfigured}
      </span>
    </div>
  );
}

export default function SettingsPage() {
  const { t, locale } = useI18n();
  const { user, refreshUser } = useAuth();
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.full_name) setFullName(user.full_name);
  }, [user?.full_name]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await systemStatus();
        if (!cancelled) setStatus(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.detail : t.settings.statusError);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [t.settings.statusError]);

  async function onSaveProfile(event: FormEvent) {
    event.preventDefault();
    if (!fullName.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfile({ full_name: fullName.trim() });
      await refreshUser();
      toast.success(t.settings.profileSaved);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.settings.profileError);
    } finally {
      setSavingProfile(false);
    }
  }

  async function onChangePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError(t.settings.currentPasswordRequired);
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError(t.settings.passwordMin);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.settings.passwordMismatch);
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t.settings.passwordSaved);
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.detail : t.settings.passwordError);
    } finally {
      setSavingPassword(false);
    }
  }

  const initials = (user?.full_name || "N")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_50%,#155eef_130%)] p-7 text-white shadow-[0_20px_50px_rgba(7,20,38,0.16)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,212,255,0.22),transparent_35%)]" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-lg font-semibold text-white ring-1 ring-white/15 backdrop-blur">
              {initials}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan">{t.settings.profile}</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {user?.full_name || t.settings.title}
              </h1>
              <p className="mt-1 text-sm text-white/65">{user?.email}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/75 backdrop-blur">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">{t.settings.memberSince}</p>
            <p className="mt-1 font-medium text-white">{formatDate(user?.created_at, locale)}</p>
          </div>
        </div>
      </section>

      <div>
        <h2 className="text-xl font-semibold tracking-tight text-navy">{t.settings.title}</h2>
        <p className="mt-1 max-w-4xl text-sm text-muted">{t.settings.subtitle}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.settings.account}</CardTitle>
              <CardDescription>{t.settings.accountBody}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-border py-2">
                <span className="text-muted">{t.settings.name}</span>
                <span className="font-medium text-foreground">{user?.full_name || "—"}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-border py-2">
                <span className="text-muted">{t.settings.email}</span>
                <span className="font-medium text-foreground">{user?.email || "—"}</span>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <span className="text-muted">{t.settings.memberSince}</span>
                <span className="font-medium text-foreground">
                  {formatDate(user?.created_at, locale)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.profile}</CardTitle>
              <CardDescription>{t.settings.profileBody}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSaveProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="settings-name">{t.settings.name}</Label>
                  <Input
                    id="settings-name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? t.common.saving : t.settings.saveProfile}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.language}</CardTitle>
              <CardDescription>{t.settings.languageBody}</CardDescription>
            </CardHeader>
            <CardContent>
              <LanguageSwitcher variant="light" />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.settings.password}</CardTitle>
              <CardDescription>{t.settings.passwordBody}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">{t.settings.currentPassword}</Label>
                  <Input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">{t.settings.newPassword}</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">{t.settings.confirmPassword}</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </div>
                {passwordError ? (
                  <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                    {passwordError}
                  </p>
                ) : null}
                <Button type="submit" disabled={savingPassword}>
                  {savingPassword ? t.common.saving : t.settings.updatePassword}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.systemStatus}</CardTitle>
              <CardDescription>{t.settings.systemStatusBody}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <p className="text-sm text-muted">{t.settings.loading}</p>
              ) : error ? (
                <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : status ? (
                <>
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-md border border-border px-4 py-3">
                      <p className="text-xs text-muted">{t.settings.application}</p>
                      <p className="mt-1 font-medium">{status.app}</p>
                    </div>
                    <div className="rounded-md border border-border px-4 py-3">
                      <p className="text-xs text-muted">{t.settings.environment}</p>
                      <p className="mt-1 font-medium">{status.environment}</p>
                    </div>
                    {status.database ? (
                      <div className="rounded-md border border-border px-4 py-3 sm:col-span-2">
                        <p className="text-xs text-muted">{t.settings.database}</p>
                        <p className="mt-1 font-medium">{status.database}</p>
                      </div>
                    ) : null}
                  </div>
                  <ConfigFlag label={t.settings.llm} ok={status.llm_configured} />
                  <ConfigFlag label={t.settings.emailFlag} ok={status.email_configured} />
                </>
              ) : (
                <p className="text-sm text-muted">{t.settings.noStatus}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
