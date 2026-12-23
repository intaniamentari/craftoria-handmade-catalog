"use client";

import Link from "next/link";
import { useActionState } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Card } from "@/components/tremor/card";
import { Input } from "@/components/tremor/input";
import { Label } from "@/components/tremor/label";
import { Logo } from "@/components/logo";
import { signIn, signInDemo } from "./actions";

/** Sign-in card. The real login starts empty; the demo version shows the demo email and signs in on the server, without a password field. */
export function LoginForm({
  text = "Masuk untuk mengelola harga bahan, produk dan pesanan.",
  notice,
  email = "",
  demo = false,
  links,
}: {
  text?: string;
  notice?: React.ReactNode;
  email?: string;
  /** Signs in as the shared demo account; the password is never sent to the page. */
  demo?: boolean;
  links: { href: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(demo ? signInDemo : signIn, { message: "", email });
  return (
    <Card asChild className="grid max-w-sm gap-5">
      <form action={formAction}>
        <div>
          <h1>
            <Logo size="lg" />
          </h1>
          <p className="mt-3 text-sm text-gray-500">{text}</p>
        </div>
        {notice}
        <div className="grid gap-2">
          <Label htmlFor="email" className="font-medium">
            Email
          </Label>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} readOnly={demo} required />
        </div>
        {!demo && (
          <div className="grid gap-2">
            <Label htmlFor="password" className="font-medium">
              Kata sandi
            </Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
        )}
        {state.message && <Callout role="alert" variant="error" title={state.message} />}
        <Button type="submit" isLoading={pending} loadingText="Masuk...">
          {demo ? "Masuk sebagai demo" : "Masuk"}
        </Button>
        <nav aria-label="Pilihan lain" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="font-medium text-brand-600 underline-offset-4 hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
        {pending && <LoadingScreen text="Masuk..." />}
      </form>
    </Card>
  );
}
