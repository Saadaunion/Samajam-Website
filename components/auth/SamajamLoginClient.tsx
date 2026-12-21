"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { INITIAL_STUDENTS } from "@/lib/students-mock-data";
import { createClient } from "@/lib/supabase/client";

const SHOWCASE_TEAM_META: Record<string, { label: string; dotClass: string }> = {
  "team-haritha": { label: "Haritha", dotClass: "bg-emerald-500" },
  "team-neela": { label: "Neela", dotClass: "bg-sky-500" },
  "team-surya": { label: "Surya", dotClass: "bg-amber-500" },
  "team-aruna": { label: "Aruna", dotClass: "bg-rose-500" },
};

function SamajamMarkSvg({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M12 12l8-4.5M12 12v9.5M12 12L4 7.5"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GoogleLogoSvg({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AdnoLogoSvg({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="4.5" width="19" height="15" rx="3.5" fill="#234B84" />
      <rect x="4" y="6" width="16" height="12" rx="2.2" fill="#0EA5E9" fillOpacity="0.22" />
      <circle cx="8.5" cy="10.5" r="2" fill="#FFFFFF" />
      <path
        d="M5.5 15.8c.55-1.5 1.7-2.25 3-2.25s2.45.75 3 2.25"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.5 9.5h5M13.5 12.5h4M13.5 15.5h3"
        stroke="#7DD3FC"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SamajamLoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idInputId = useId();
  const pwInputId = useId();
  const pwWarnId = useId();
  const adnoInputId = useId();
  const errorId = useId();

  const idInputRef = useRef<HTMLInputElement>(null);
  const pwInputRef = useRef<HTMLInputElement>(null);
  const adnoInputRef = useRef<HTMLInputElement>(null);

  const [authMode, setAuthMode] = useState<"credentials" | "adno">(
    "credentials"
  );
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const authErrorParam = searchParams.get("error");
  const initialError =
    authErrorParam === "unauthorized_admin"
      ? "Access denied. This Google account is not listed in ADMIN_EMAILS."
      : authErrorParam === "unauthorized_account"
        ? "Access denied. This Google account is not registered as a Samajam Admin or Team Leader."
        : authErrorParam === "auth_callback_failed"
          ? "Google sign-in could not be completed. Please try again."
          : null;

  const [adnoCode, setAdnoCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<
    null | "credentials" | "google" | "adno"
  >(null);

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!identifier.trim()) {
      setErrorMsg("Please enter your Samajam email or Admission Number.");
      idInputRef.current?.focus();
      return;
    }
    if (!password.trim()) {
      setErrorMsg("Please enter your password to continue.");
      pwInputRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    setSubmitting("credentials");
    const lowerId = identifier.trim().toLowerCase();
    const isTeamLeader =
      lowerId.includes("leader") ||
      lowerId.includes("haritha") ||
      lowerId.includes("neela") ||
      lowerId.includes("surya") ||
      lowerId.includes("aruna");
    router.push(isTeamLeader ? "/team" : "/admin");
  };

  const handleAdnoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const cleaned = adnoCode.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg("Enter a valid Admission Number (e.g. KS-101).");
      adnoInputRef.current?.focus();
      return;
    }

    const matched = INITIAL_STUDENTS.find(
      (s) => s.admissionNo.toUpperCase() === cleaned
    );
    setErrorMsg(null);
    setSubmitting("adno");
    setStatusMsg(
      matched
        ? `Verified ADNO ${matched.admissionNo} (${matched.name.split(" (")[0]}) · Opening dashboard...`
        : `Signed in with ADNO ${cleaned} · Opening dashboard...`
    );
    router.push("/admin/students");
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setSubmitting("google");
    setStatusMsg("Redirecting to Google Sign-In...");

    const nextParam = searchParams.get("next");
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : "/admin";

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error) {
      setSubmitting(null);
      setStatusMsg(null);
      setErrorMsg(error.message);
    }
  };

  const handleAdnoToggle = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setAuthMode((prev) => (prev === "adno" ? "credentials" : "adno"));
  };

  const handleForgotPassword = () => {
    setErrorMsg(null);
    setStatusMsg(
      "Password reset requests are handled by Main Admin at admin@samajam.org."
    );
  };

  const handleRequestAccess = () => {
    setErrorMsg(null);
    setStatusMsg(
      "Team Leaders receive credentials after being assigned in /admin/teams."
    );
  };

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 lg:grid lg:h-screen lg:grid-cols-[minmax(360px,40%)_1fr] lg:overflow-hidden lg:pt-3.5">
      {/* Left Authentication Column */}
      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 lg:min-h-0 lg:overflow-y-auto">
        <div className="w-full max-w-[384px]">
          {/* Centered Top Brand Mark */}
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#12161E] text-white shadow-sm">
            <SamajamMarkSvg className="h-5 w-5" />
          </div>

          <h1 className="mt-4 text-center text-[22px] font-semibold tracking-tight text-slate-950">
            Sign in to Kuttikal Samajam
          </h1>
          <p className="mt-1.5 text-center text-[13px] leading-relaxed text-slate-500">
            Manage Tuesday cycles, team programmes, and attendance without
            losing creative flow.
          </p>

          {/* Status & Validation Feedback */}
          {errorMsg && (
            <div
              id={errorId}
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMsg}
            </div>
          )}
          {statusMsg && !errorMsg && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-[#234B84]"
            >
              {statusMsg}
            </div>
          )}

          {/* Sign-In Form */}
          {authMode === "credentials" ? (
            <form
              onSubmit={handleCredentialsSubmit}
              noValidate
              className="mt-6 space-y-3"
            >
              <div>
                <label htmlFor={idInputId} className="sr-only">
                  Email or ADNO
                </label>
                <input
                  id={idInputId}
                  ref={idInputRef}
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={identifier}
                  aria-invalid={Boolean(errorMsg && !identifier.trim())}
                  aria-describedby={errorMsg ? errorId : undefined}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Email or ADNO (e.g. admin@samajam.org)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <div className="relative">
                <label htmlFor={pwInputId} className="sr-only">
                  Password
                </label>
                <input
                  id={pwInputId}
                  ref={pwInputRef}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  aria-invalid={Boolean(errorMsg && !password.trim())}
                  aria-describedby={errorMsg ? errorId : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Password"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-[13.5px] text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
                <span id={pwWarnId} className="sr-only">
                  Warning: this will display your password on the screen.
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-describedby={pwWarnId}
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting !== null}
                className="w-full rounded-xl bg-[#12161E] py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting === "credentials" ? "Signing in..." : "Log in"}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleAdnoSubmit}
              noValidate
              className="mt-6 space-y-3 rounded-2xl border border-sky-200/80 bg-sky-50/45 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#234B84]">
                  <AdnoLogoSvg className="h-4 w-4" />
                  Admission Number (ADNO) Sign-In
                </span>
                <button
                  type="button"
                  onClick={() => setAuthMode("credentials")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  Email login
                </button>
              </div>

              <div>
                <label htmlFor={adnoInputId} className="sr-only">
                  Admission Number (ADNO)
                </label>
                <input
                  id={adnoInputId}
                  ref={adnoInputRef}
                  name="adno"
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={adnoCode}
                  onChange={(e) => {
                    setAdnoCode(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Enter ADNO (e.g. KS-101)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-[13px] text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#234B84] focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {INITIAL_STUDENTS.slice(0, 2).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setAdnoCode(st.admissionNo);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-sky-300 hover:text-[#234B84]"
                  >
                    {st.admissionNo} · {st.name.split(" (")[0]}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting !== null}
                className="w-full rounded-xl bg-[#12161E] py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting === "adno"
                  ? "Verifying ADNO..."
                  : "Continue with ADNO"}
              </button>
            </form>
          )}

          {/* Divider: Or authorize with */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200/90" aria-hidden="true" />
            <span className="text-[11.5px] font-medium text-slate-400">
              Or authorize with
            </span>
            <span className="h-px flex-1 bg-slate-200/90" aria-hidden="true" />
          </div>

          {/* Side-by-Side Google + ADNO Social Auth Buttons */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleGoogleAuth}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
            >
              <GoogleLogoSvg className="h-4 w-4 shrink-0" />
              <span>
                {submitting === "google"
                  ? "Connecting..."
                  : "Continue with Google"}
              </span>
            </button>

            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleAdnoToggle}
              aria-pressed={authMode === "adno"}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2.5 text-xs font-semibold shadow-2xs transition disabled:opacity-60 ${
                authMode === "adno"
                  ? "border-[#234B84] bg-sky-50 text-[#234B84] ring-2 ring-sky-500/15"
                  : "border-slate-200 bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50/50"
              }`}
            >
              <AdnoLogoSvg className="h-4 w-4 shrink-0" />
              <span>Continue with ADNO</span>
            </button>
          </div>

          {/* Footer Links */}
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-semibold text-slate-900 transition hover:text-[#234B84]"
            >
              Forgot password?
            </button>

            <p className="mt-2.5 text-xs text-slate-500">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={handleRequestAccess}
                className="font-semibold text-slate-900 transition hover:text-[#234B84]"
              >
                Request access
              </button>
            </p>
            <p className="mt-2">
              <Link
                href="/team"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:underline"
              >
                Open Team Admin Portal
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-[#234B84]"
              >
                Explore Admin Dashboard
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link
                href="/team"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                Explore Leader Portal
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Right Showcase Panel (Cloned from Reference App Preview) */}
      <section
        aria-label="Kuttikal Samajam platform preview"
        className="samajam-admin-bg relative hidden h-full flex-col justify-between overflow-hidden rounded-tl-[26px] pt-9 pl-9 pr-0 pb-0 lg:flex"
      >
        {/* Decorative Ambient Glows matching left-edge blur aesthetic in Samajam palette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-64 rounded-full bg-emerald-300/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-32 -left-12 h-64 w-56 rounded-full bg-sky-200/45 blur-3xl"
        />

        {/* Editorial Tagline Top-Left */}
        <p className="relative z-10 max-w-[300px] text-[15px] font-medium leading-snug text-white/95">
          Structured Tuesday programmes &amp; live attendance for Kuttikal
          Samajam.
        </p>

        {/* Embedded Cropped App Window Preview */}
        <div
          aria-hidden="true"
          className="relative z-10 mt-8 ml-2 flex flex-1 overflow-hidden rounded-tl-[22px] border-t border-l border-white/80 bg-white shadow-2xl shadow-blue-950/20"
        >
          {/* Mini Left Sidebar */}
          <div className="flex w-[205px] shrink-0 flex-col justify-between border-r border-slate-200/80 bg-[#F8FAFC] p-3.5 text-xs">
            <div>
              {/* Org Switcher Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#12161E] text-white">
                    <SamajamMarkSvg className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="truncate font-semibold text-slate-900">
                        Samajam
                      </span>
                      <span className="rounded bg-sky-100 px-1 py-0.5 text-[9px] font-bold text-[#234B84]">
                        Term 2
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">140 students</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Bell className="h-3.5 w-3.5" />
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </div>
              </div>

              {/* + Schedule Tue & Search Button */}
              <div className="mt-3 flex items-center gap-1.5">
                <span className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-800 shadow-2xs">
                  <Plus className="h-3 w-3" />
                  Add new
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-2xs">
                  <Search className="h-3 w-3" />
                </span>
              </div>

              {/* Mini Nav Items */}
              <div className="mt-4 space-y-0.5 text-[11.5px]">
                <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-slate-600">
                  <Home className="h-3.5 w-3.5 text-slate-400" />
                  <span>Overview</span>
                </div>
                <div className="flex items-center justify-between rounded-lg px-2 py-1.5 font-medium text-slate-600">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                    <span>Programmes</span>
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                    25
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-slate-600">
                  <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
                  <span>Teams</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-slate-200/75 px-2 py-1.5 font-semibold text-slate-950">
                  <Users className="h-3.5 w-3.5 text-slate-800" />
                  <span>Students</span>
                </div>

                <p className="px-2 pt-2 pb-1 text-[10px] font-medium text-slate-400">
                  Cycle
                </p>
                <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                  <span>Calendar</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-slate-600">
                  <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
                  <span>Analytics</span>
                </div>
              </div>
            </div>

            <div className="space-y-0.5 border-t border-slate-200/70 pt-3 text-[11px] text-slate-500">
              <p className="px-2 pb-1 text-[10px] font-medium text-slate-400">
                Access Portals
              </p>
              <div className="flex items-center gap-2 rounded-lg px-2 py-1">
                <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                <span>Leader Portal</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg px-2 py-1">
                <AdnoLogoSvg className="h-3.5 w-3.5" />
                <span>ADNO Lookup</span>
              </div>
            </div>
          </div>

          {/* Mini Right Students Table Canvas (Cropped cleanly at right & bottom edge) */}
          <div className="flex min-w-0 flex-1 flex-col bg-white pt-5 pl-5 pr-0 pb-0">
            <h2 className="text-lg font-semibold tracking-tight text-slate-950">
              Students
            </h2>

            <div className="mt-2.5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs">
                <CalendarDays className="h-3 w-3 text-slate-400" />
                Last 4 Tuesdays
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs">
                Filters
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-l-xl border-y border-l border-r-0 border-slate-200 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-400">
              <Search className="h-3.5 w-3.5" />
              <span>Search students or ADNO...</span>
            </div>

            {/* Table Rows */}
            <div className="mt-3.5 flex-1 overflow-hidden rounded-tl-xl border-t border-l border-r-0 border-b-0 border-slate-200/80">
              <div className="grid grid-cols-[minmax(190px,1.4fr)_90px_104px_92px_96px] items-center border-b border-slate-100 bg-slate-50/80 px-3 py-2 text-[10.5px] font-semibold text-slate-400">
                <span>Student</span>
                <span>ADNO</span>
                <span>Team</span>
                <span>Class</span>
                <span>Attendance</span>
              </div>

              <div className="divide-y divide-slate-100">
                {INITIAL_STUDENTS.slice(0, 15).map((st) => {
                  const tm = SHOWCASE_TEAM_META[st.teamId];
                  return (
                    <div
                      key={st.id}
                      className="grid grid-cols-[minmax(190px,1.4fr)_90px_104px_92px_96px] items-center px-3 py-2 text-[11.5px]"
                    >
                      <div className="flex min-w-0 items-center gap-2 pr-2">
                        <span className="h-3.5 w-3.5 shrink-0 rounded border border-slate-200 bg-white" />
                        <Avatar
                          name={st.name}
                          src={st.avatarUrl}
                          size="xs"
                          fallbackGradient="from-sky-500 to-blue-600"
                        />
                        <span className="truncate font-medium text-slate-800">
                          {st.name.split(" (")[0]}
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] text-slate-500">
                        {st.admissionNo}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-600">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            tm?.dotClass ?? "bg-slate-400"
                          }`}
                        />
                        {tm?.label ?? "Team"}
                      </span>
                      <span className="text-[10.5px] text-slate-400">
                        {st.className}
                      </span>
                      <span className="font-mono text-[10.5px] font-semibold text-emerald-600 tabular-nums">
                        {st.attendancePct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
