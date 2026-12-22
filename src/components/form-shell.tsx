"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Card } from "@/components/tremor/card";
import { Input } from "@/components/tremor/input";
import { Label } from "@/components/tremor/label";
import { Textarea } from "@/components/tremor/textarea";
import { formatMoneyInput } from "@/lib/format";
import type { Field } from "@/lib/resources";

/** Page title, Cancel and Save (top right on desktop, fixed at the bottom on mobile), error box, fields and an optional side panel. */
export function FormShell({
  title,
  cancelHref,
  action,
  pending,
  busy,
  message,
  aside,
  after,
  children,
}: {
  title: string;
  cancelHref: string;
  action: (formData: FormData) => void;
  pending: boolean;
  /** Save stays off while this is set, for example during an upload. */
  busy?: string;
  message?: React.ReactNode;
  aside?: React.ReactNode;
  /** Shown under the fields, for example a delete button. */
  after?: React.ReactNode;
  children: React.ReactNode;
}) {
  const save = (
    <Button type="submit" disabled={!!busy} isLoading={pending} loadingText="Menyimpan..." className="w-full lg:w-auto">
      {busy ?? "Simpan"}
    </Button>
  );
  const cancel = (
    <Button asChild variant="secondary">
      <Link href={cancelHref}>Batal</Link>
    </Button>
  );
  return (
    <form action={action} className="grid gap-6" noValidate>
      {/* On desktop the title and buttons stay at the top while scrolling; the side panel sticks just below. */}
      <div className="flex items-center justify-between gap-3 lg:sticky lg:top-0 lg:z-10 lg:-mx-8 lg:bg-white/95 lg:px-8 lg:py-4 lg:backdrop-blur-sm">
        <PageHeading>{title}</PageHeading>
        <div className="hidden gap-2 lg:flex">
          {cancel}
          {save}
        </div>
      </div>
      {message && (
        <Callout role="alert" variant="error" title="Belum bisa disimpan">
          {message}
        </Callout>
      )}
      <div className={aside ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" : "grid"}>
        <div className="grid max-w-3xl content-start gap-5 lg:grid-cols-2">{children}</div>
        {aside && (
          <Card asChild className="grid gap-2 p-5 lg:sticky lg:top-24">
            <aside>{aside}</aside>
          </Card>
        )}
      </div>
      {after}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 grid grid-cols-[auto_1fr] gap-2 border-t border-gray-200 bg-white p-3 lg:hidden">
        {cancel}
        {save}
      </div>
      <div aria-hidden className="h-16 lg:hidden" />
      {pending && <LoadingScreen text="Menyimpan..." />}
    </form>
  );
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} className="text-sm text-red-600">
      {error}
    </p>
  ) : null;
}

export function OptionalMark() {
  return <span className="font-normal text-gray-500">(opsional)</span>;
}

export function FormField({
  field,
  value,
  error,
  onInput,
}: {
  field: Field;
  value?: string;
  error?: string;
  onInput?: (value: string) => void;
}) {
  const id = `field-${field.name}`;
  const common = {
    id,
    name: field.name,
    defaultValue: value ?? "",
    hasError: !!error,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    onChange: onInput && ((event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onInput(event.target.value)),
  };
  return (
    <div className={field.kind === "textarea" ? "grid gap-2 lg:col-span-2" : "grid content-start gap-2"}>
      <Label htmlFor={id} className="font-medium">
        {field.label} {field.optional && <OptionalMark />}
      </Label>
      {field.kind === "textarea" ? (
        <Textarea {...common} rows={3} />
      ) : field.kind === "money" ? (
        <MoneyInput {...common} onChange={undefined} onDigits={onInput} />
      ) : (
        <Input
          {...common}
          type={field.kind === "text" ? "text" : field.kind === "date" ? "date" : "number"}
          inputMode={field.kind === "int" ? "numeric" : field.kind === "decimal" ? "decimal" : undefined}
          min={field.min}
          max={field.max}
          step={field.kind === "decimal" ? "any" : field.kind === "int" ? 1 : undefined}
        />
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

/** Rupiah field that adds commas while typing (30,000). The server removes them again; onDigits gets plain digits. */
function MoneyInput({
  defaultValue,
  onDigits,
  ...props
}: React.ComponentProps<typeof Input> & { defaultValue: string; onDigits?: (digits: string) => void }) {
  const [text, setText] = useState(() => formatMoneyInput(defaultValue));
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={text}
      onChange={(event) => {
        const input = event.target;
        // Keep the cursor after the same digit it was after, even though commas move.
        const digitsBefore = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, "").length;
        const next = formatMoneyInput(input.value);
        setText(next);
        onDigits?.(next.replace(/,/g, ""));
        requestAnimationFrame(() => {
          let caret = 0;
          for (let seen = 0; caret < next.length && seen < digitsBefore; caret++) if (/\d/.test(next[caret])) seen++;
          input.setSelectionRange(caret, caret);
        });
      }}
    />
  );
}
