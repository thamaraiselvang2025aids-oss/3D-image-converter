import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, UserPlus } from "lucide-react";
import { motion } from "framer-motion";
import { BrandLogo } from "../components/layout/Navbar";
import { useAuth, type AuthSession } from "../context/AuthContext";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { resolveApiUrl } from "../services/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const navigate = useNavigate();
  const { loginWithResponse } = useAuth();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const endpoint = resolveApiUrl(
        mode === "register" ? "/api/auth/register" : "/api/auth/login",
        false,
      );
      const body =
        mode === "register"
          ? { name: name.trim(), email: normalizedEmail, password }
          : { email: normalizedEmail, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      const data = (text ? JSON.parse(text) : null) as Partial<AuthSession> & {
        detail?: string;
        message?: string;
      } | null;
      if (!res.ok || !data?.user?.id || !data?.user?.email || !data?.token) {
        throw new Error(data?.detail || data?.message || `Auth failed (${res.status})`);
      }
      loginWithResponse({
        user: data.user,
        token: data.token,
      });
      navigate("/home", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-[100svh] items-center overflow-x-hidden overflow-y-auto bg-[#080D19] px-4 py-8 text-white sm:px-6 lg:py-5">
      <video
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
        src="/sculpture-login.mp4"
        autoPlay={!reducedMotion}
        loop
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        style={{ filter: "brightness(1.32) saturate(1.12)" }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-[#080D19]/20" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse at 70% 48%, rgba(73,52,139,0.08), transparent 55%), linear-gradient(90deg, rgba(8,13,25,0.76) 0%, rgba(8,13,25,0.42) 36%, rgba(8,13,25,0.08) 74%, rgba(8,13,25,0.18) 100%)",
        }}
      />

      <Link
        to="/home"
        className="absolute left-5 top-2 z-10 inline-flex items-center gap-2 text-sm text-slate-200 transition-colors hover:text-white sm:left-8 sm:top-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Explore Home
      </Link>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 pt-8 lg:grid-cols-[minmax(360px,420px)_1fr] lg:gap-12 lg:pt-0">
        <motion.section
          initial={reducedMotion ? false : { opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-[420px] rounded-2xl border border-white/[0.16] bg-[#0b1020]/70 p-4 shadow-[0_24px_100px_rgba(0,0,0,0.42)] backdrop-blur-xl sm:p-5"
          aria-labelledby="login-title"
        >
          <div className="mb-3 flex justify-center">
            <BrandLogo />
          </div>

          <div className="mb-3 text-center">
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10 text-violet-200">
              {mode === "register" ? <UserPlus className="h-4 w-4" /> : <LockKeyhole className="h-4 w-4" />}
            </div>
            <h1 id="login-title" className="font-display text-2xl font-semibold tracking-tight">
              {mode === "register" ? "Create account" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {mode === "register"
                ? "Create your Transform2Shape account to get started."
                : "Sign in to open your Transform2Shape workspace."}
            </p>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#080D19]/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-violet-500/25 text-white border border-violet-300/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-cyan-500/25 text-white border border-cyan-300/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          <form className="space-y-2" onSubmit={handleSubmit}>
            {mode === "register" && (
              <div>
                <label htmlFor="login-name" className="mb-1 block text-sm font-medium text-slate-200">
                  Full name
                </label>
                <input
                  id="login-name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#080D19]/75 px-4 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-300/50 focus:ring-2 focus:ring-violet-400/15"
                  placeholder="Your name"
                />
              </div>
            )}
            <div>
              <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-200">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080D19]/75 px-4 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-300/50 focus:ring-2 focus:ring-violet-400/15"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-200">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#080D19]/75 px-4 py-2 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-300/50 focus:ring-2 focus:ring-violet-400/15"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
            >
              {loading ? "Please wait..." : mode === "register" ? "Create Account" : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.section>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: reducedMotion ? 0 : 0.12, ease: "easeOut" }}
          className="hidden w-full min-w-0 max-w-xl justify-self-end pb-8 text-right lg:block"
        >
          <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.24em] text-cyan-100/85">
            IMAGE IN · DIMENSION OUT
          </p>
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
            Give your ideas
            <span className="block bg-gradient-to-r from-violet-200 to-cyan-200 bg-clip-text text-transparent">
              another dimension.
            </span>
          </h2>
          <p className="mt-4 ml-auto max-w-md text-base leading-relaxed text-slate-200/90">
            Turn a single object photo into a model you can rotate, inspect, and export.
          </p>
        </motion.div>
      </div>
    </main>
  );
}
