"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { BookingError } from "@/lib/data/source";
import {
  SESSION_COOKIE,
  createSession,
  isLoginSetUp,
  isPassword,
} from "@/lib/server/auth";
import { serverCtx } from "@/lib/server/data";
import { clientIp, hit } from "@/lib/server/rateLimit";

export interface SignInState {
  error?: string;
}

/** For useActionState. Reads the "password" field, then redirects to /admin. */
export async function signIn(
  _previous: SignInState,
  form: FormData,
): Promise<SignInState> {
  if (!isLoginSetUp())
    return {
      error:
        "The login isn't set up yet. Set ADMIN_PASSWORD (12 characters or more) and SESSION_SECRET on the server, then restart it.",
    };
  const { db, now } = serverCtx();
  try {
    await hit(
      db,
      now(),
      `signIn:${clientIp(await headers())}`,
      10,
      15 * 60_000,
    );
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    throw error;
  }
  const password = form.get("password");
  if (typeof password !== "string" || !isPassword(password))
    return { error: "That password isn't right." };
  (await cookies()).set(createSession(now()));
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
