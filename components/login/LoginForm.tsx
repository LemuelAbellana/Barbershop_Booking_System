"use client";

import { useActionState, useEffect, useRef } from "react";

import { signIn, type SignInState } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shop } from "@/config/shop";

const INITIAL: SignInState = {};

export function LoginForm() {
  const [state, action, isPending] = useActionState(signIn, INITIAL);
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) password.current?.focus();
  }, [state]);

  return (
    <form action={action} className="grid gap-4">
      {/* Gives password managers a name to save the password under. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={shop.name}
        readOnly
        hidden
      />
      <div className="grid gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          ref={password}
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "password-error" : undefined}
          className="h-11 border-input text-base"
        />
        {state.error ? (
          <p id="password-error" role="alert" className="text-sm font-medium">
            {state.error}
          </p>
        ) : null}
      </div>
      <Button type="submit" className="h-11 text-base" disabled={isPending}>
        {isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
