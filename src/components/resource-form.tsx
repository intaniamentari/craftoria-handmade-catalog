"use client";

import { useActionState } from "react";
import { deleteResource, saveResource, type FormState } from "@/app/(app)/resource-actions";
import { useRouter } from "next/navigation";
import { FormField, FormShell } from "@/components/form-shell";
import { DeleteButton, sheetClass } from "@/components/list-parts";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/tremor/dialog";
import { getResource } from "@/lib/resources";
import { cx } from "@/lib/utils";

type Values = Record<string, string>;

export function ResourceForm({
  path,
  title,
  initial,
  action,
  id,
}: {
  path: string;
  title: string;
  initial: Values;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** Set when editing: shows Hapus under the fields. */
  id?: number;
}) {
  const resource = getResource(path)!;
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const values = state.values ?? initial;
  const after = id !== undefined && (
    <div className="border-t border-gray-200 pt-5">
      <DeleteButton
        name={resource.noun}
        text="Data ini akan dihapus dan tidak bisa dikembalikan."
        options={[{ label: "Hapus", run: () => deleteResource(path, id) }]}
        onDeleted={() => router.push(`/${path}`)}
      />
    </div>
  );

  return (
    // The key remounts the fields after a failed save, so they show what was sent.
    <FormShell key={state.attempt} title={title} cancelHref={`/${path}`} action={formAction} pending={pending} message={state.message} after={after}>
      {resource.fields.map((field) => (
        <FormField key={field.name} field={field} value={values[field.name]} error={state.errors?.[field.name]} />
      ))}
    </FormShell>
  );
}


/** The same form in a pop-up, for resources with few fields. Closes itself after a successful save. */
export function ResourceDialog({
  path,
  id,
  initial,
  onClose,
}: {
  path: string;
  /** null adds a new one. */
  id: number | null;
  initial: Values;
  onClose: () => void;
}) {
  const resource = getResource(path)!;
  const [state, formAction, pending] = useActionState(async (previous: FormState, formData: FormData) => {
    const next = await saveResource(path, id, previous, formData);
    if (next.done) onClose();
    return next;
  }, { attempt: 0 });
  const values = state.values ?? initial;
  const title = `${id === null ? "Tambah" : "Ubah"} ${resource.noun}`;
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className={cx(sheetClass, "max-h-[90dvh] overflow-y-auto lg:max-w-md")}>
        {/* *:col-span-full keeps one column: the description field would otherwise make a second one. */}
        <form key={state.attempt} action={formAction} noValidate className="grid grid-cols-1 gap-4 *:col-span-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              {resource.fields.some((field) => field.optional) ? "Isian bertanda (opsional) boleh dikosongkan." : "Semua isian wajib diisi."}
            </DialogDescription>
          </DialogHeader>
          <input type="hidden" name="in_dialog" value="1" />
          {state.message && <Callout role="alert" variant="error" title={state.message} />}
          {resource.fields.map((field) => (
            <FormField key={field.name} field={field} value={values[field.name]} error={state.errors?.[field.name]} />
          ))}
          {/* Phones: Batal and Simpan in one row, Hapus as red text under them. */}
          <DialogFooter className="mt-2 grid grid-cols-[auto_1fr] gap-2 border-t border-gray-200 pt-4 sm:flex sm:space-x-0">
            {id !== null && (
              <div className="order-last col-span-2 sm:order-none sm:mr-auto">
                <DeleteButton
                  phoneLink
                  label={
                    <>
                      <span className="sm:hidden">Hapus {resource.noun} ini</span>
                      <span className="max-sm:hidden">Hapus</span>
                    </>
                  }
                  name={resource.noun}
                  text="Data ini akan dihapus dan tidak bisa dikembalikan."
                  options={[{ label: "Hapus", run: () => deleteResource(path, id) }]}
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
