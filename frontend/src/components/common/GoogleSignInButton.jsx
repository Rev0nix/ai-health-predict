import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";

export default function GoogleSignInButton({ text = "continue_with" }) {
  const { googleLogin } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const btnRef = useRef(null);
  const [clientId, setClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      if (clientId) return;
      try {
        const { data } = await authApi.config();
        if (active && data?.google_client_id) {
          setClientId(data.google_client_id);
        }
      } catch {
        // Server unavailable or unconfigured; fallback button handles feedback
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !btnRef.current) return;

    let timer = null;
    const initGsi = () => {
      if (!window.google?.accounts?.id || !btnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response?.credential) return;
          try {
            const user = await googleLogin(response.credential);
            addToast(`Signed in with Google as ${user.full_name}!`, "success");
            navigate(user.role === "admin" ? "/admin" : "/dashboard");
          } catch (err) {
            addToast(extractApiError(err, "Google sign-in failed."), "error");
          }
        },
      });
      btnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text,
        width: btnRef.current.offsetWidth || 360,
      });
      setReady(true);
      return true;
    };

    if (!initGsi()) {
      timer = setInterval(() => {
        if (initGsi()) clearInterval(timer);
      }, 250);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [clientId, googleLogin, addToast, navigate, text]);

  return (
    <div className="space-y-3">
      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          or
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      {clientId ? (
        <div className="flex justify-center">
          <div ref={btnRef} className="w-full flex justify-center min-h-[44px]" />
          {!ready && (
            <span className="text-xs text-slate-400">
              Loading Google Sign-In...
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() =>
            addToast(
              "Google Sign-In requires GOOGLE_CLIENT_ID to be set in backend/.env.",
              "info"
            )
          }
          className="flex w-full h-12 items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-ice-50 transition"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
          Continue with Google
        </button>
      )}
    </div>
  );
}
