"use client";

import { useState, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { SlidingTabs } from "@/components/sliding-tabs";
import "./login.css";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/";
  if (raw.startsWith("/login") || raw.startsWith("/auth/")) return "/";
  return raw;
}

const proof = ["CD", "MD", "CC"];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(
    params.get("error") === "auth"
      ? "Não foi possível validar o link de acesso. Solicite um novo."
      : ""
  );
  const [isError, setIsError] = useState(params.get("error") === "auth");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "password") {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          setIsError(true);
          setMessage("Credenciais inválidas ou acesso não autorizado.");
          return;
        }
        router.replace(safeNext(params.get("next")));
        router.refresh();
      } else {
        const next = safeNext(params.get("next"));
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
        });
        if (error) {
          setIsError(true);
          setMessage("Não foi possível enviar o link agora. Tente novamente em instantes.");
          return;
        }
        setIsError(false);
        setMessage(
          "Se este e-mail estiver autorizado, enviamos um link de acesso para sua caixa de entrada."
        );
      }
    } catch {
      setIsError(true);
      setMessage("Falha de conexão ao autenticar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cc-login-shell">
      <div className="cc-login-theme">
        <ThemeToggle />
      </div>

      <section className="cc-login-split" aria-labelledby="login-title">
        <div className="cc-login-aside">
          <div className="cc-login-orb" aria-hidden="true" />

          <div className="cc-login-aside-brand">
            <div className="cc-login-logo-box">
              <img src="/comuniclean-flat.svg" alt="" width={20} height={20} />
            </div>
            <span>ComuniClean</span>
          </div>

          <h2 className="cc-login-tagline">Onde a operação comercial flui.</h2>

          <div className="cc-login-proof">
            <div className="cc-login-avatars" aria-hidden="true">
              {proof.map((initials) => (
                <span key={initials} className="cc-login-avatar">
                  {initials}
                </span>
              ))}
            </div>
            <span className="cc-login-proof-text">Clean Design · Minimum Design</span>
          </div>
        </div>

        <div className="cc-login-main">
          <div className="cc-login-mobile-brand">
            <img src="/comuniclean-flat.svg" alt="" width={26} height={26} />
            <span>ComuniClean</span>
          </div>

          <div className="cc-login-head">
            <h1 id="login-title">Bem-vindo de volta</h1>
            <p className="cc-login-sub">Entre na sua conta ComuniClean.</p>
          </div>

          <div className="cc-login-tabs-wrap">
            <SlidingTabs
              equalWidth
              ariaLabel="Método de entrada"
              items={[
                { value: "password", label: "E-mail e senha" },
                { value: "magic", label: "Link por e-mail" },
              ]}
              value={mode}
              onChange={(next) => {
                setMode(next as "password" | "magic");
                setShowPassword(false);
                setMessage("");
              }}
            />
          </div>

          <form key={mode} onSubmit={handleSubmit} className="cc-login-form tabEnter">
            <label className="field">
              <span>E-mail corporativo</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.com.br"
              />
            </label>

            {mode === "password" && (
              <label className="field">
                <span>Senha</span>
                <div className="cc-password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="cc-password-toggle"
                    aria-label={showPassword ? "Ocultar senha" : "Visualizar senha"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? (
                      <EyeOff size={17} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye size={17} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </label>
            )}

            {message && (
              <p
                role={isError ? "alert" : "status"}
                className={isError ? "cc-login-alert" : "cc-login-ok"}
              >
                {message}
              </p>
            )}

            <button type="submit" className="primary cc-login-btn" disabled={busy}>
              {busy
                ? "Validando…"
                : mode === "password"
                  ? "Entrar no ComuniClean"
                  : "Enviar link de acesso"}
            </button>
          </form>

          <p className="cc-login-foot">
            Acesso restrito a integrantes autorizados da equipe.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="cc-login-shell">
          <p>Carregando…</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
