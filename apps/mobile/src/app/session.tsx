import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { GamificationSummary, Me } from "@sankofa/contracts";
import { signOut as firebaseSignOut, watchAuthState } from "../services/auth/firebase";
import { sankofaApi } from "../services/api/sankofa";
import { cancelAllReminders, syncReminders } from "../services/notifications/reminders";
import { cardCache } from "../services/offline/storage";

type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "error"; message: string }
  | { status: "signedIn"; me: Me };

interface SessionValue {
  state: SessionState;
  /** Re-fetch the learner from the API. */
  refresh: () => Promise<void>;
  /** Replace the cached learner (e.g. after a profile update). */
  setMe: (me: Me) => void;
  /** Update just XP/streak after a reward, without another request. */
  setGamification: (summary: GamificationSummary) => void;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

/**
 * Keeps Firebase sign-in and the Sankofa learner record in step:
 * every Firebase sign-in calls POST /auth/session, which creates the user on first use.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: "loading" });

  const startSession = useCallback(async () => {
    try {
      const me = await sankofaApi.startSession();
      setState({ status: "signedIn", me });
    } catch (error) {
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "Could not load your account.",
      });
    }
  }, []);

  useEffect(() => {
    return watchAuthState((user) => {
      if (user) {
        setState({ status: "loading" });
        void startSession();
      } else {
        setState({ status: "signedOut" });
      }
    });
  }, [startSession]);

  // Keep local reminders in step with settings and today's goal.
  const signedInMe = state.status === "signedIn" ? state.me : null;
  useEffect(() => {
    if (signedInMe?.profile.onboardingCompleted) void syncReminders(signedInMe);
  }, [signedInMe]);

  const value = useMemo<SessionValue>(
    () => ({
      state,
      refresh: startSession,
      setMe: (me) => setState({ status: "signedIn", me }),
      setGamification: (gamification) =>
        setState((prev) =>
          prev.status === "signedIn"
            ? { status: "signedIn", me: { ...prev.me, gamification } }
            : prev,
        ),
      signOut: async () => {
        await cancelAllReminders();
        if (state.status === "signedIn") await cardCache.clear(state.me.id).catch(() => undefined);
        await firebaseSignOut();
        setState({ status: "signedOut" });
      },
    }),
    [state, startSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

/** For screens that only render when signed in. */
export function useMe(): Me {
  const { state } = useSession();
  if (state.status !== "signedIn") throw new Error("useMe requires a signed-in session");
  return state.me;
}
