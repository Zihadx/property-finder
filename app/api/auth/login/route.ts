import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, demoCredentials, safeEqual } from "@/lib/demo-auth";

const bodySchema = z.object({ email: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) });

// Best-effort brute-force damping (per server instance; a real deployment needs a shared store).
const attempts = new Map<string, { n: number; reset: number }>();

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && rec.reset > now && rec.n >= 8) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  const creds = demoCredentials();
  const ok = safeEqual(parsed.data.email.toLowerCase(), creds.email) && safeEqual(parsed.data.password, creds.password);
  if (!ok) {
    attempts.set(ip, { n: (rec && rec.reset > now ? rec.n : 0) + 1, reset: rec && rec.reset > now ? rec.reset : now + 10 * 60_000 });
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  attempts.delete(ip);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(creds.email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
