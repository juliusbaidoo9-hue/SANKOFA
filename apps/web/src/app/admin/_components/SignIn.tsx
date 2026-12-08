"use client";

import { useState } from "react";
import { devAuthEnabled, firebaseConfigured } from "../_lib/firebase";
import { useSession } from "../_lib/session";

export function SignIn({ error }: { error?: string }) {
  const { signInWithPassword, signInAsDev } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(error ?? null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (firebaseConfigured) await signInWithPassword(email, password);
      else await signInAsDev(email);
    } catch {
      setMessage("That email and password didn't work.");
    } finally {
      setBusy(false);
    }
  }

  const canSignIn = firebaseConfigured || devAuthEnabled;

  return (
    <div className="signin">
      <div className="signin-box">
        <span className="cms-logo">Sankofa</span>
        <p className="muted">Editorial CMS</p>
        {!canSignIn ? (
          <div className="notice notice-warn" style={{ marginTop: 24 }}>
            Sign-in is not set up. Add the <code>NEXT_PUBLIC_FIREBASE_*</code> settings, or for
            local development set <code>DEV_AUTH_ENABLED=true</code> and{" "}
            <code>NEXT_PUBLIC_DEV_AUTH_ENABLED=true</code>.
          </div>
        ) : (
          <form onSubmit={submit}>
            {!firebaseConfigured && (
              <div className="notice notice-info">
                Developer sign-in (local only). Any email works; give it a role with{" "}
                <code>admin:grant-role</code>.
              </div>
            )}
            {message && <div className="notice notice-error">{message}</div>}
            <label className="field">
              <span>Email</span>
              <input
                className="input"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {firebaseConfigured && (
              <label className="field">
                <span>Password</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
