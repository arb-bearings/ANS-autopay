"use client";

import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function StatusBannerInner() {
  const params = useSearchParams();
  const error = params.get("error") || "";
  const message = params.get("message") || "";

  if (!error && !message) return null;

  return (
    <p className={`status-banner ${error ? "status-error" : "status-success"}`}>
      {decodeURIComponent(error || message)}
    </p>
  );
}

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <section className="auth-layout">
        <aside className="auth-showcase">
          <Link href="/" className="brand-lockup">
            <span className="brand-mark" />
            <span className="brand-text">
              <span className="brand-title">ANS Autopay</span>
              <span className="brand-subtitle">ANS PETRO PVT LTD finance platform</span>
            </span>
          </Link>

          <div className="auth-showcase-content">
            <p className="eyebrow">Welcome back</p>
            <h1>Step into the ANS Autopay reminder control room.</h1>
            <p>
              Review ANS PETRO PVT LTD dues, manage templates, and send payment reminders with
              confidence from one focused workspace.
            </p>

            <div className="auth-stat-grid">
              <div className="auth-stat-card">
                <strong>1</strong>
                <span>dashboard for dues, rules, and dispatch</span>
              </div>
              <div className="auth-stat-card">
                <strong>3</strong>
                <span>channels supported across reminders</span>
              </div>
            </div>

            <div className="auth-bullet-list">
              <span>Upload master contacts and dues without changing your team workflow.</span>
              <span>Generate reminders from day-based rules before going live.</span>
              <span>Check templates and provider settings before sending live reminders.</span>
            </div>
          </div>
        </aside>

        <section className="auth-panel">
          <p className="eyebrow">ANS Autopay Login</p>
          <h2>Access your reminder dashboard</h2>
          <p className="hero-copy">
            Sign in with your ANS PETRO PVT LTD credentials to continue.
          </p>

          <Suspense>
            <StatusBannerInner />
          </Suspense>

          <form action="/api/auth/login" method="post" className="form-stack">
            <input type="hidden" name="company" value="ANS" />

            <label className="field">
              <span>Email</span>
              <input name="email" type="email" placeholder="you@company.com" required />
            </label>

            <label className="field">
              <span>Password</span>
              <PasswordInput name="password" required />
            </label>

            <button className="button full-width" type="submit">
              Login to ANS Autopay
            </button>
          </form>

          <p className="muted-copy">
            New here? <Link href="/signup">Create an account</Link>.
          </p>
        </section>
      </section>
    </main>
  );
}
