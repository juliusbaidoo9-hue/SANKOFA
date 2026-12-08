"use client";

import type { AdminMe } from "@sankofa/contracts";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, apiFetch, type TokenGetter } from "./api";
import { devAuthEnabled, firebaseAuth } from "./firebase";

const DEV_KEY = "sankofa.cms.devEmail";

type State =
  | { kind: "loading" }
  | { kind: "signedOut"; error?: string }
  | { kind: "notStaff"; email: string | null }
  | { kind: "signedIn"; me: AdminMe };

interface SessionValue {
  state: State;
  getToken: TokenGetter;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signInAsDev: (email: string) => Promise<void>;
  signOutNow: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

async function currentToken(): Promise<string | null> {
  const devEmail = devAuthEnabled ? sessionStorage.getItem(DEV_KEY) : null;
  if (devEmail) return `dev:${devEmail}`;
  const user = firebaseAuth()?.currentUser;
  return user ? user.getIdToken() : null;
}

export function AdminSessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  const getToken = useCallback<TokenGetter>(async () => {
    const token = await currentToken();
    if (!token) throw new ApiError("Please sign in again.", 401, "UNAUTHORIZED");
    return token;
  }, []);

  const load = useCallback(async () => {
    const token = await currentToken();
    if (!token) return setState({ kind: "signedOut" });
    try {
      // Creates the Sankofa user on first sign-in, then checks the CMS role.
      await apiFetch(getToken, "/auth/session", { method: "POST" });
      const me = await apiFetch<AdminMe>(getToken, "/admin/me");
      setState({ kind: "signedIn", me });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        const email = devAuthEnabled
          ? sessionStorage.getItem(DEV_KEY)
          : (firebaseAuth()?.currentUser?.email ?? null);
        return setState({ kind: "notStaff", email });
      }
      setState({ kind: "signedOut", error: error instanceof Error ? error.message : undefined });
    }
  }, [getToken]);

  useEffect(() => {
    const auth = firebaseAuth();
    if (!auth) {
      void load();
      return;
    }
    return onAuthStateChanged(auth, () => void load());
  }, [load]);

  const value = useMemo<SessionValue>(
    () => ({
      state,
      getToken,
      async signInWithPassword(email, password) {
        const auth = firebaseAuth();
        if (!auth) throw new Error("Firebase sign-in is not set up yet.");
        await signInWithEmailAndPassword(auth, email, password);
      },
      async signInAsDev(email) {
        sessionStorage.setItem(DEV_KEY, email.trim().toLowerCase());
        setState({ kind: "loading" });
        await load();
      },
      async signOutNow() {
        sessionStorage.removeItem(DEV_KEY);
        const auth = firebaseAuth();
        if (auth?.currentUser) await signOut(auth);
        setState({ kind: "signedOut" });
      },
    }),
    [state, getToken, load],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside AdminSessionProvider");
  return value;
}

/** The signed-in staff member. Only use under the admin layout's signed-in branch. */
export function useMe(): AdminMe {
  const { state } = useSession();
  if (state.kind !== "signedIn") throw new Error("Not signed in");
  return state.me;
}
