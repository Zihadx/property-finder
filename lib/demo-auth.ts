/**
 * Demo authentication — a REAL server-validated session, scaled for a demo.
 *
 *  - Credentials are checked on the server against env vars (never shipped to the client bundle).
 *  - The session is an HMAC-SHA256 signed, expiring, httpOnly + SameSite=Lax cookie.
 *  - proxy.ts and the dashboard layout both verify it.
 *
 * It is a single shared demo account, NOT a user database. Replace with a real
 * identity provider (see docs/05-BACKEND-INTEGRATION.md) before handling real data.
 * Uses Web Crypto only, so it runs in the proxy and in route handlers alike.
 */

export const SESSION_COOKIE = "le_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

const enc = new TextEncoder();
const DEV_SECRET = "listeasy-demo-secret-change-me";

function secret(): string {
  const s = process.env.DEMO_AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    console.warn("[auth] DEMO_AUTH_SECRET is not set — using an insecure built-in secret. Set it in production.");
  }
  return s || DEV_SECRET;
}

export function demoCredentials() {
  return {
    email: (process.env.DEMO_ADMIN_EMAIL || "desk@listeasy.demo").toLowerCase(),
    password: process.env.DEMO_ADMIN_PASSWORD || "ListEasy#2026",
  };
}

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (const b of arr) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(usage: "sign" | "verify") {
  return crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

export async function createSessionToken(email: string): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ sub: email, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey("sign"), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<{ sub: string } | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey("verify"), fromB64url(sig) as BufferSource, enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { sub: string; exp: number };
    return data.exp > Math.floor(Date.now() / 1000) ? { sub: data.sub } : null;
  } catch {
    return null;
  }
}

/** Constant-time string comparison (length is not secret here). */
export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Only allow post-login redirects back into the dashboard (prevents open redirects). */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/dashboard(\/[A-Za-z0-9\-_/]*)?(\?[A-Za-z0-9=&%_-]*)?$/.test(next) ? next : "/dashboard";
}
