import { use, useEffect, useRef, useState } from "react";
import AuthContext from "../../../core/context/AuthContext";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let googleScript;

const loadGoogle = () => {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  googleScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const identity = window.google?.accounts?.id;
      if (identity) resolve(identity);
      else reject(new Error("Google Identity Services unavailable"));
    };
    script.onerror = () => reject(new Error("Google Identity Services failed to load"));
    document.head.append(script);
  });
  return googleScript;
};

const GoogleLoginButton = ({ language, labels }) => {
  const { signIn } = use(AuthContext);
  const container = useRef(null);
  const credentialHandler = useRef(null);
  const initializedIdentity = useRef(null);
  const signingIn = useRef(false);
  const [state, setState] = useState(clientId ? "loading" : "configuration");

  useEffect(() => {
    if (!clientId) return;

    const target = container.current;
    let active = true;
    const receiveCredential = async ({ credential }) => {
      if (!active || signingIn.current) return;
      if (!credential) {
        setState("signInError");
        return;
      }
      signingIn.current = true;
      setState("signingIn");
      try {
        await signIn(credential);
      } catch {
        if (credentialHandler.current) setState("signInError");
      } finally {
        signingIn.current = false;
      }
    };
    credentialHandler.current = receiveCredential;

    loadGoogle().then((identity) => {
      if (!active) return;
      if (identity !== initializedIdentity.current) {
        identity.initialize({ client_id: clientId, callback: (result) => credentialHandler.current?.(result) });
        initializedIdentity.current = identity;
      }
      identity.renderButton(target, { theme: "outline", size: "large", text: "signin_with", locale: language });
      if (!signingIn.current) setState((previous) => previous === "loading" ? "ready" : previous);
    }).catch(() => {
      if (active) setState("loadError");
    });

    return () => {
      active = false;
      credentialHandler.current = null;
      target.replaceChildren();
    };
  }, [language, signIn]);

  const failed = ["signInError", "loadError", "configuration"].includes(state);
  return (
    <div className="space-y-3 text-center">
      <div ref={container} hidden={state === "signingIn"} className="flex justify-center" />
      {state !== "ready" && (
        <p role={failed ? "alert" : "status"} className={failed ? "text-red-700" : "text-slate-600"}>
          {labels[state]}
        </p>
      )}
    </div>
  );
};

export default GoogleLoginButton;
