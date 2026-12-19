"use client";

import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { LockClosedIcon } from "@heroicons/react/24/solid";
import { getFirebaseClientAuth } from "@/lib/firebase-client";
import { AdminDashboard, type AuthenticatedAdmin } from "./AdminDashboard";

export function AdminAuthGate() {
  const [admin, setAdmin] = useState<AuthenticatedAdmin | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("admin@sankofa.app");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verifyAdminToken(idToken: string): Promise<AuthenticatedAdmin> {
    const res = await fetch("/api/v1/admin/me", {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    const body = (await res.json()) as {
      data?: AuthenticatedAdmin;
      error?: { message?: string };
    };
    if (!res.ok || !body.data) {
      throw new Error(body.error?.message ?? "Access denied. Admin privileges required.");
    }
    return body.data;
  }

  useEffect(() => {
    const auth = getFirebaseClientAuth();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAdmin(null);
        setChecking(false);
        return;
      }

      try {
        const idToken = await fbUser.getIdToken();
        const verified = await verifyAdminToken(idToken);
        setAdmin(verified);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to verify admin session.");
        setAdmin(null);
      } finally {
        setChecking(false);
      }
    });

    return () => unsub();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await cred.user.getIdToken();
      const verified = await verifyAdminToken(idToken);
      setAdmin(verified);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    const auth = getFirebaseClientAuth();
    await signOut(auth);
    setAdmin(null);
  }

  if (checking) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="flex min-h-screen items-center justify-center bg-[#F7F7F5]"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#E9E9E6] border-t-[#14213D]" />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#E9E9E6] bg-white p-7 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14213D] text-white">
              <LockClosedIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#14213D]">Sankofa CMS</h1>
              <p className="text-xs text-neutral-500">Sign in with your admin account</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2.5 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2.5 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-[#D64545]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14213D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e3159] disabled:opacity-60"
            >
              {submitting && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              <span>{submitting ? "Signing in" : "Sign in"}</span>
            </button>
          </form>

          {process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST && (
            <div className="mt-5 rounded-lg bg-[#F7F7F5] p-3 text-xs text-neutral-600">
              <p className="font-semibold text-[#14213D]">Local Dev Super Admin:</p>
              <p className="mt-0.5 font-mono text-[11px]">admin@sankofa.app</p>
              <p className="font-mono text-[11px]">SankofaAdmin2026!</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return <AdminDashboard currentAdmin={admin} onSignOut={() => void handleSignOut()} />;
}
