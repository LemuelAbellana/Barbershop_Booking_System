import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Kept free of database imports: proxy.ts loads this file for every admin page.

export const SESSION_COOKIE = "owner-session";
const SESSION_DAYS = 30;
/** One password guards everything, so a short one counts as not set. */
const MIN_PASSWORD = 12;

const sha256 = (text: string) => createHash("sha256").update(text).digest();
/** Hashing first gives equal lengths, so the time taken says nothing about the secret. */
export const isSame = (a: string, b: string) =>
  timingSafeEqual(sha256(a), sha256(b));

function login() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (!password || password.length < MIN_PASSWORD || !secret) return null;
  // Both are in the key, so changing either one signs everyone out.
  const key = createHmac("sha256", secret).update(password).digest();
  return { password, key };
}

/** False when ADMIN_PASSWORD is missing or short, or SESSION_SECRET is missing: then nobody can sign in. */
export const isLoginSetUp = () => login() !== null;

export function isPassword(typed: string): boolean {
  const setup = login();
  return setup !== null && isSame(typed, setup.password);
}

const sign = (key: Buffer, expiresAt: string) =>
  createHmac("sha256", key).update(expiresAt).digest("base64url");

/** The cookie that proves the owner signed in. Call it only after `isPassword`. */
export function createSession(now: Date) {
  const setup = login();
  if (!setup) throw new Error("The login isn't set up.");
  const maxAge = SESSION_DAYS * 86_400;
  const expiresAt = String(now.getTime() + maxAge * 1000);
  return {
    name: SESSION_COOKIE,
    value: `${expiresAt}.${sign(setup.key, expiresAt)}`,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function isSession(cookie: string | undefined, now: Date): boolean {
  const setup = login();
  const [expiresAt, signature, ...rest] = cookie?.split(".") ?? [];
  if (!setup || !expiresAt || !signature || rest.length > 0) return false;
  return (
    isSame(signature, sign(setup.key, expiresAt)) &&
    Number(expiresAt) > now.getTime()
  );
}
