"use client";

import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { subscribeAuthEvents } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import { getMyProfile } from "@/lib/api/me";
import { getSupabaseClient } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

export type AuthStatus =
  | "loading"
  | "unauthenticated"
  | "authenticated"
  | "forbidden"
  | "error";

export type SignOutScope = "local" | "global";

interface AuthContextValue {
  status: AuthStatus;
  session: Session | null;
  profile: Profile | null;
  errorMessage: string | null;
  refreshProfile: () => Promise<Profile | null>;
  setProfile: (profile: Profile) => void;
  signOut: (scope?: SignOutScope) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function homeRouteForProfile(profile: Profile): string {
  if (profile.role === "student" && profile.needs_student_id) {
    return "/onboarding/student-id";
  }
  if (profile.role === "admin") {
    return "/staff/accounts";
  }
  if (profile.role === "librarian") {
    return "/staff/desk";
  }
  return "/catalog";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadedUserIdRef = useRef<string | null>(null);
  const inFlightRef = useRef<Promise<Profile | null> | null>(null);

  const loadProfileForSession = useCallback(async (activeSession: Session | null) => {
    if (!activeSession) {
      loadedUserIdRef.current = null;
      setSession(null);
      setProfileState(null);
      setErrorMessage(null);
      setStatus("unauthenticated");
      return null;
    }

    setSession(activeSession);
    setStatus("loading");
    setErrorMessage(null);

    const request = (async () => {
      try {
        const fetched = await getMyProfile({
          getAccessToken: async () => activeSession.access_token,
        });
        loadedUserIdRef.current = activeSession.user.id;
        setProfileState(fetched);
        setStatus("authenticated");
        return fetched;
      } catch (error) {
        if (isApiError(error)) {
          if (error.status === 401) {
            await getSupabaseClient().auth.signOut().catch(() => {});
            loadedUserIdRef.current = null;
            setSession(null);
            setProfileState(null);
            setErrorMessage(error.detail);
            setStatus("unauthenticated");
            return null;
          }
          if (error.status === 403) {
            // Never auto-retry 403 (non-DNSC email or inactive account).
            setProfileState(null);
            setErrorMessage(error.detail);
            setStatus("forbidden");
            return null;
          }
          setErrorMessage(error.detail);
        } else {
          setErrorMessage("Could not load your library profile. Please try again.");
        }
        setStatus("error");
        return null;
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = request;
    return request;
  }, []);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }
    const { data } = await getSupabaseClient().auth.getSession();
    return loadProfileForSession(data.session);
  }, [loadProfileForSession]);

  const setProfile = useCallback((nextProfile: Profile) => {
    setProfileState(nextProfile);
    setStatus("authenticated");
    setErrorMessage(null);
  }, []);

  const signOut = useCallback(async (scope: SignOutScope = "local") => {
    loadedUserIdRef.current = null;
    try {
      await getSupabaseClient().auth.signOut({ scope });
    } catch {
      await getSupabaseClient().auth.signOut({ scope: "local" }).catch(() => {});
    } finally {
      setSession(null);
      setProfileState(null);
      setErrorMessage(null);
      setStatus("unauthenticated");
    }
  }, []);

  useEffect(() => {
    return subscribeAuthEvents((event) => {
      if (event.type === "unauthorized") {
        loadedUserIdRef.current = null;
        void getSupabaseClient().auth.signOut({ scope: "local" }).catch(() => {});
        setSession(null);
        setProfileState(null);
        setErrorMessage("Your session has expired. Please sign in again.");
        setStatus("unauthenticated");
        return;
      }

      if (event.type === "deactivated") {
        loadedUserIdRef.current = null;
        setProfileState(null);
        setErrorMessage(event.detail);
        setStatus("forbidden");
        return;
      }

      if (event.type === "role_changed") {
        void refreshProfile();
      }
    });
  }, [refreshProfile]);

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabaseClient();

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      void loadProfileForSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      if (event === "SIGNED_OUT" || !nextSession) {
        loadedUserIdRef.current = null;
        setSession(null);
        setProfileState(null);
        setErrorMessage(null);
        setStatus("unauthenticated");
        return;
      }

      if (event === "TOKEN_REFRESHED") {
        setSession(nextSession);
        return;
      }

      if (event === "SIGNED_IN") {
        if (loadedUserIdRef.current === nextSession.user.id) {
          setSession(nextSession);
          return;
        }
        void loadProfileForSession(nextSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  return (
    <AuthContext.Provider
      value={{
        status,
        session,
        profile,
        errorMessage,
        refreshProfile,
        setProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
