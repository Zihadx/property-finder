"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { properties } from "@/data/properties";
import { areas } from "@/data/areas";
import { agents } from "@/data/agents";

/* =====================================================================
   DATA — swap freely without touching layout/markup below
===================================================================== */

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80";

const stats: { value: string; label: string }[] = [
  { value: String(properties.length), label: "Demo listings" },
  { value: String(agents.length), label: "Advisors" },
  { value: String(areas.length), label: "Areas" },
];

function PasswordField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="
          peer w-full border-0 border-b border-border bg-transparent
          py-3 pr-10 text-[14px] text-foreground outline-none
          transition-colors duration-300
          placeholder:text-muted-foreground
          focus:border-foreground
        "
        placeholder="••••••••"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-muted-foreground transition-colors duration-300 hover:text-foreground"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
      <span
        className="
          pointer-events-none absolute bottom-0 left-0 h-px w-0 bg-foreground
          transition-all duration-500 peer-focus:w-full
        "
      />
    </div>
  );
}

/* =====================================================================
   LOGIN PAGE
===================================================================== */

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const nextParam = useSearchParams().get("next");
  const [error, setError] = React.useState<string | null>(null);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Sign-in failed. Please try again.");
        return;
      }
      const safe = nextParam && /^\/dashboard(\/[A-Za-z0-9\-_/]*)?(\?[A-Za-z0-9=&%_-]*)?$/.test(nextParam) ? nextParam : "/dashboard";
      router.replace(safe);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main" className="flex min-h-screen bg-background">
      {/* HERO — hidden below lg, so the form is the whole story on mobile */}
      <div className="relative hidden w-[52%] lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_IMAGE}
          alt="A light-filled living room in one of ListEasy's featured Dhaka residences"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />

        {/* Brand mark, over the image */}
        <Link href="/" className="absolute left-10 top-10 flex items-baseline gap-2">
          <span className="font-display text-[22px] font-medium tracking-[-0.035em] text-white">
            ListEasy
          </span>
          <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-white/70">
            BD
          </span>
        </Link>

        {/* Editorial copy block */}
        <div className="absolute inset-x-0 bottom-0 px-10 pb-12">
          <p className="max-w-md font-display text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-white">
            Where Dhaka&rsquo;s finest addresses find their owners.
          </p>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-white/70">
            Sign in to the desk where every inquiry, viewing and listing is tracked.
          </p>

          <div className="mt-10 flex items-center gap-8 border-t border-white/15 pt-6">
            {stats.map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-[20px] font-medium text-white">
                  {stat.value}
                </div>
                <div className="mt-1 text-[9.5px] uppercase tracking-[0.16em] text-white/60">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FORM SIDE */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-6 sm:px-10">
          <Link href="/" className="flex items-baseline gap-2 lg:hidden">
            <span className="font-display text-[19px] font-medium tracking-[-0.035em] text-foreground">
              ListEasy
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-accent-strong">
              BD
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-1.5 text-[10.5px]">
            <span className="text-muted-foreground">New to ListEasy?</span>
            <Link
              href="/signup"
              className="group inline-flex items-center gap-1 font-medium uppercase tracking-[0.14em] text-foreground"
            >
              Request access
              <ArrowUpRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Centered form column */}
        <div className="flex flex-1 items-center justify-center px-6 pb-16 sm:px-10">
          <div
            className={`
              w-full max-w-[400px]
              transition-all duration-700 ease-out
              ${mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}
            `}
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.24em] text-accent-strong">
              Sign In
            </span>
            <h1 className="mt-3 font-display text-[30px] font-medium tracking-[-0.02em] text-foreground">
              Welcome back.
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Sign in to the agency desk — leads, viewings and inventory.
            </p>

            <form onSubmit={handleSubmit} className="mt-9 space-y-6">
              <div>
                <label
                  htmlFor="email"
                  className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground"
                >
                  Email address
                </label>
                <div className="relative mt-2">
                  <Mail className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="
                      peer w-full border-0 border-b border-border bg-transparent
                      py-3 pl-6 text-[14px] text-foreground outline-none
                      transition-colors duration-300
                      placeholder:text-muted-foreground
                      focus:border-foreground
                    "
                    placeholder="you@example.com"
                  />
                  <span className="pointer-events-none absolute bottom-0 left-0 h-px w-0 bg-foreground transition-all duration-500 peer-focus:w-full" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground"
                  >
                    Password
                  </label>
                </div>
                <div className="mt-2">
                  <PasswordField id="password" value={password} onChange={setPassword} />
                </div>
              </div>

              {error && (
                <p role="alert" className="border-l-2 border-danger bg-danger/5 px-3 py-2 text-[12px] text-danger">
                  {error}
                </p>
              )}

              <p className="border border-dashed border-border-strong px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Demo access.</span> Email{" "}
                <button type="button" className="ledger-value text-foreground underline underline-offset-2" onClick={() => { setEmail("desk@listeasy.demo"); setPassword("ListEasy#2026"); }}>desk@listeasy.demo</button>{" "}
                · password <span className="ledger-value text-foreground">ListEasy#2026</span> (tap the email to fill both).
              </p>

              <Button
                type="submit"
                disabled={submitting}
                className="
                  group flex h-12 w-full items-center justify-center gap-2 rounded-none
                  bg-foreground text-[10px] font-semibold uppercase tracking-[0.2em] text-background
                  transition-all duration-500
                  hover:bg-foreground/90
                  disabled:opacity-60
                "
              >
                {submitting ? "Signing In…" : "Sign In"}
                {!submitting && (
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                )}
              </Button>
            </form>

            <div className="mt-10 flex items-center gap-2 text-[10px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Demo environment · session is a signed httpOnly cookie</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}