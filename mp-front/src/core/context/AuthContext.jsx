import { createContext, useCallback, useRef, useState } from "react";
import axiosClient, { exchangeGoogleCredential, setApiSession } from "../api/axiosClient";
import { useAppDispatch } from "../../store/hooks";
import { assignmentKey, resetPrivateData } from "../../features/auth/authSlice";

const AuthContext = createContext(null);

/**
 * Owns the in-memory Google session and clears private caches on account or assignment changes.
 * @param {object} props - Application content that can consume the session.
 * @returns {import("react").ReactElement}
 */
export const AuthProvider = ({ children }) => {
  const dispatch = useAppDispatch();
  const activeSession = useRef(null);
  const [session, setSession] = useState(null);

  const logout = useCallback(() => {
    activeSession.current = null;
    setApiSession(null);
    dispatch(resetPrivateData());
    setSession(null);
    window.google?.accounts?.id?.disableAutoSelect?.();
  }, [dispatch]);

  const signIn = useCallback(async (credential) => {
    const nextSession = await exchangeGoogleCredential(credential);
    activeSession.current = nextSession;
    setApiSession({ token: nextSession.token, onUnauthorized: logout });
    dispatch(resetPrivateData());
    setSession(nextSession);
  }, [dispatch, logout]);

  const applyProfile = useCallback((profile, expectedSession) => {
    if (activeSession.current !== expectedSession) return false;
    if (assignmentKey(expectedSession.user) !== assignmentKey(profile)) {
      dispatch(resetPrivateData());
    }
    const updatedSession = { ...expectedSession, user: profile };
    activeSession.current = updatedSession;
    setSession(updatedSession);
    return true;
  }, [dispatch]);

  const refreshProfile = useCallback(async (signal) => {
    const current = activeSession.current;
    const { data } = await axiosClient.get("/users/me", { signal });
    return applyProfile(data, current);
  }, [applyProfile]);

  const acceptInvitation = useCallback(async (id) => {
    const current = activeSession.current;
    const { data } = await axiosClient.post("/users/me/invitations/" + id + "/accept");
    const latest = activeSession.current;
    if (!latest || latest.token !== current?.token) return false;
    return applyProfile(data, latest);
  }, [applyProfile]);

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      token: session?.token ?? null,
      signIn,
      logout,
      refreshProfile,
      acceptInvitation,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
