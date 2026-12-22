import { signOut, signOutToRegister } from "@/app/login/actions";
import { Button } from "@/components/tremor/button";

/** Shown at the top of every page while someone uses the shared demo account. */
export function DemoBar() {
  return (
    <div role="region" aria-label="Mode demo" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-900">
      <p>
        <span className="font-semibold">Mode demo.</span> Data contoh dipakai bersama.
      </p>
      <div className="flex gap-2">
        <form action={signOutToRegister}>
          <Button type="submit">Daftar</Button>
        </form>
        <form action={signOut}>
          <Button type="submit" variant="secondary">
            Keluar
          </Button>
        </form>
      </div>
    </div>
  );
}
