"use client";

import { useActionState, useState } from "react";
import { adminDeleteUser, adminSaveProfile } from "@/app/(app)/pengguna/actions";
import { EmptyState } from "@/components/empty-state";
import { FormField } from "@/components/form-shell";
import { DeleteButton, matchesSearch, RecordCard, sheetClass } from "@/components/list-parts";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/tremor/dialog";
import { Input } from "@/components/tremor/input";
import type { Field } from "@/lib/resources";

type User = {
  id: string;
  email: string;
  role: string;
  business_name: string | null;
  whatsapp: string | null;
  created_at: string;
  last_sign_in_at: string | null;
};

const roleLook = {
  admin: { tag: "Admin", tone: "pink" },
  demo: { tag: "Demo", tone: "dark" },
  user: { tag: "Pengguna", tone: "green" },
} as const;

const profileFields: Field[] = [
  { name: "business_name", label: "Nama usaha", kind: "text" },
  { name: "whatsapp", label: "Nomor WhatsApp", kind: "text" },
];

const day = (date: string | null) =>
  date ? new Date(date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }) : "Belum pernah";

export function UserList({ users, myId }: { users: User[]; myId: string }) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<User | null>(null);
  const shown = users.filter((user) => matchesSearch(`${user.email} ${user.business_name ?? ""} ${user.whatsapp ?? ""}`, search));
  return (
    <>
      <Input type="search" placeholder="Cari email, nama usaha atau WhatsApp" aria-label="Cari pengguna" value={search} onChange={(event) => setSearch(event.target.value)} className="lg:max-w-sm" />
      {shown.length === 0 ? (
        <EmptyState>Tidak ada pengguna yang cocok.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((user) => {
            const look = roleLook[user.role as keyof typeof roleLook] ?? roleLook.user;
            const demo = user.role === "demo";
            return (
              <RecordCard
                key={user.id}
                card={{
                  tag: user.id === myId ? `${look.tag} · Anda` : look.tag,
                  tone: look.tone,
                  pairs: [
                    ["Email", user.email],
                    ["Nama usaha", user.business_name ?? "Belum diisi"],
                    ["WhatsApp", user.whatsapp ?? "Belum diisi"],
                  ],
                  footer: [
                    ["Daftar", day(user.created_at)],
                    ["Terakhir masuk", day(user.last_sign_in_at)],
                  ],
                }}
                editHref="/pengguna"
                // The demo account stays as it is, for everyone.
                onEdit={() => setEditing(user)}
                clickable={!demo}
              />
            );
          })}
        </div>
      )}
      {editing && <UserDialog user={editing} self={editing.id === myId} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserDialog({ user, self, onClose }: { user: User; self: boolean; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(
    async (previous: Parameters<typeof adminSaveProfile>[1], formData: FormData) => {
      const next = await adminSaveProfile(user.id, previous, formData);
      if (next.done) onClose();
      return next;
    },
    { attempt: 0 },
  );
  const values = state.values ?? { business_name: user.business_name ?? "", whatsapp: user.whatsapp ?? "" };
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className={`${sheetClass} max-h-[90dvh] overflow-y-auto lg:max-w-md`}>
        <form key={state.attempt} action={formAction} noValidate className="grid grid-cols-1 gap-4 *:col-span-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Ubah pengguna</DialogTitle>
            <DialogDescription className="text-sm text-gray-500 break-all">{user.email}</DialogDescription>
          </DialogHeader>
          {state.message && <Callout role="alert" variant="error" title={state.message} />}
          {profileFields.map((field) => (
            <FormField key={field.name} field={field} value={values[field.name]} error={state.errors?.[field.name]} />
          ))}
          <DialogFooter className="mt-2 gap-2 border-t border-gray-200 pt-4 sm:space-x-0">
            {/* An admin cannot delete their own account here. */}
            {!self && (
              <div className="sm:mr-auto">
                <DeleteButton
                  name={user.email}
                  label="Hapus akun"
                  text="Akun ini beserta semua benang, bahan, produk, pesanan dan file-nya akan dihapus dan tidak bisa dikembalikan."
                  options={[{ label: "Hapus akun", run: () => adminDeleteUser(user.id) }]}
                  onDeleted={onClose}
                />
              </div>
            )}
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" isLoading={pending} loadingText="Menyimpan...">
              Simpan
            </Button>
          </DialogFooter>
          {pending && <LoadingScreen text="Menyimpan..." />}
        </form>
      </DialogContent>
    </Dialog>
  );
}
