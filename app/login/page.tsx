import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/login/LoginForm";
import { Logo } from "@/components/site/Logo";

export const metadata: Metadata = {
  title: "Owner login",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <Logo className="mx-auto w-40" />
      <div aria-hidden className="slash-divider" />
      <h1 className="text-center text-3xl">Owner login</h1>
      <LoginForm />
      <Link
        href="/"
        className="mx-auto inline-flex min-h-11 items-center text-sm underline underline-offset-4"
      >
        Back to the site
      </Link>
    </main>
  );
}
