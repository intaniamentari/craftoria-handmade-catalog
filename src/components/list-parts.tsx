"use client";

import { cx, focusRing } from "@/lib/utils";
import Link from "next/link";
import { LoadingScreen } from "@/components/loading-screen";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";
import { PageHeading } from "@/components/page-heading";
import { Badge } from "@/components/tremor/badge";
import { Button } from "@/components/tremor/button";
import { Card } from "@/components/tremor/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/tremor/dialog";
import { Input } from "@/components/tremor/input";

/** Every word typed in the search box must appear somewhere in the text. */
export const matchesSearch = (text: string, search: string) =>
  search.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.toLowerCase().includes(word));

/** Title, search box and add button: beside each other on desktop, the add button below them on mobile. */
export function ListHeader({
  title,
  addHref,
  onAdd,
  addLabel,
  search,
  onSearch,
  searchLabel,
}: {
  title: string;
  addHref: string;
  /** Opens a pop-up instead of following addHref. */
  onAdd?: () => void;
  addLabel: string;
  search?: string;
  onSearch?: (value: string) => void;
  searchLabel: string;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading>{title}</PageHeading>
        <div className="flex w-full flex-col gap-3 lg:w-auto lg:flex-row lg:items-center">
          {onSearch && (
            <Input
              type="search"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              className="w-full lg:w-72"
            />
          )}
          {onAdd ? (
            <Button type="button" onClick={onAdd}>
              <RiAddLine aria-hidden className="size-4 shrink-0" />
              {addLabel}
            </Button>
          ) : (
            <Button asChild>
              <Link href={addHref}>
                <RiAddLine aria-hidden className="size-4 shrink-0" />
                {addLabel}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

export type CardContent = {
  /** Left out when every card in the list would say the same. */
  tag?: string;
  tone?: "pink" | "green" | "dark";
  pairs: [string, string][];
  footer: [string, string][];
};

/** Stock card, one compact row: name on the left, stock as the big number on the right. Only a problem gets a badge and a colored edge. */
export type StockCardContent = {
  kind: "stock";
  name: string;
  subtitle?: string;
  stock: string;
  unit?: string;
  /** low: less than 1 left; out: none left. */
  status: "ok" | "low" | "out";
};

/** Simple card, top to bottom: name, the main value, then a short note. Used for shipping. */
export type ItemCardContent = {
  kind: "item";
  name: string;
  value: string;
  note?: string;
};

const badgeVariant = { pink: "default", green: "success", dark: "neutral" } as const;
const stockLook = {
  ok: { edge: "", number: "text-gray-900", badge: null },
  low: { edge: "border-l-4 border-l-yellow-500", number: "text-yellow-700", badge: { variant: "warning", text: "Hampir habis" } },
  out: { edge: "border-l-4 border-l-red-500", number: "text-red-600", badge: { variant: "error", text: "Habis" } },
} as const;

export type DeleteOption = { label: string; run: () => Promise<{ message: string | null }> };

/** A record card: clicking anywhere opens its form, where Hapus also is. Tag, labelled values and a footer split in two. */
export function RecordCard({
  card,
  editHref,
  onEdit,
  clickable = true,
  action,
}: {
  card: CardContent | StockCardContent | ItemCardContent;
  editHref: string;
  /** Opens a pop-up instead of the edit page. */
  onEdit?: () => void;
  /** false, for a record nobody may change. */
  clickable?: boolean;
  /** A control in the top row, right side, that works without opening the form (an order's status). */
  action?: React.ReactNode;
}) {
  const name = "kind" in card ? card.name : card.pairs[0][1];
  const look = "kind" in card && card.kind === "stock" ? stockLook[card.status] : null;
  const router = useRouter();
  if ("kind" in card && card.kind === "item")
    return (
      <Card asChild className={cx("relative grid content-start gap-1 px-4 py-3.5", clickable && "hover:border-gray-300 hover:bg-gray-50")}>
        <article>
          {clickable && <EditCover name={name} onClick={() => (onEdit ? onEdit() : router.push(editHref))} />}
          <h2 className="text-xl font-semibold break-words text-gray-900">{card.name}</h2>
          <p className="text-lg font-semibold text-brand-600 tabular-nums">{card.value}</p>
          {card.note && <p className="text-sm text-gray-500">{card.note}</p>}
        </article>
      </Card>
    );
  const stockCard = "kind" in card;
  return (
    <Card asChild className={cx("relative grid p-0", stockCard ? "content-center" : "grid-rows-[auto_1fr_auto]", clickable && "hover:border-gray-300 hover:bg-gray-50", look?.edge)}>
      <article>
        {clickable && <EditCover name={name} onClick={() => (onEdit ? onEdit() : router.push(editHref))} />}
        {(stockCard || card.tag) && (
        <div className={cx("flex items-center justify-between gap-3 px-4", stockCard ? "py-3" : "pt-3 pb-2")}>
          {stockCard ? (
            <>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold break-words text-gray-900">{card.name}</h2>
                {card.subtitle && <p className="text-sm text-gray-500">{card.subtitle}</p>}
                {look!.badge && (
                  <Badge variant={look!.badge.variant} className="mt-1.5">
                    {look!.badge.text}
                  </Badge>
                )}
              </div>
              <p className={cx("shrink-0 text-right text-2xl leading-tight font-semibold tabular-nums", look!.number)}>
                {card.stock}
                {card.unit && <span className="block text-xs font-medium text-gray-500">{card.unit}</span>}
              </p>
            </>
          ) : (
            <>
              <Badge variant={badgeVariant[card.tone ?? "pink"]}>{card.tag}</Badge>
              {/* Above the card-wide button, so it gets its own clicks. */}
              {action && <div className="relative z-10">{action}</div>}
            </>
          )}
        </div>
        )}
        {!stockCard && (
          <dl className={cx("grid content-start gap-3 px-4 pb-4", !card.tag && "pt-4")}>
            {card.pairs.map(([label, value], index) => (
              <div key={label}>
                <dt className="text-xs text-gray-500">{label}</dt>
                <dd className={index === 0 ? "text-base font-semibold break-words text-gray-900" : "text-sm font-medium break-words whitespace-pre-line text-gray-900"}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {!stockCard && (
          <dl className="grid grid-cols-2 border-t border-gray-200">
            {card.footer.map(([label, value]) => (
              <div key={label} className="px-4 py-2.5 not-first:border-l not-first:border-gray-200">
                <dt className="text-xs text-gray-500">{label}</dt>
                <dd className="text-sm font-semibold text-gray-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </article>
    </Card>
  );
}

/** Covers the whole card, so a click anywhere opens its form. */
function EditCover({ name, onClick }: { name: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label={`Ubah ${name}`} className={cx("absolute inset-0 cursor-pointer rounded-[inherit]", focusRing)} />;
}

/** Hapus inside a form: asks first, with one button per option (an order asks whether stock comes back). */
export function DeleteButton({
  name,
  text,
  options,
  onDeleted,
  label = "Hapus",
}: {
  name: string;
  text: string;
  options: DeleteOption[];
  onDeleted: () => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (option: DeleteOption) =>
    startTransition(async () => {
      const result = await option.run();
      setOpen(false);
      if (result.message) setError(result.message);
      else onDeleted();
    });
  return (
    <div className="grid justify-items-start gap-2">
      <Button type="button" variant="secondary" className="text-red-600" onClick={() => setOpen(true)} disabled={pending}>
        <RiDeleteBinLine aria-hidden className="size-4 shrink-0" />
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <AskSheet open={open} onOpenChange={setOpen} title={`Hapus ${name}?`} text={text}>
        {options.map((option) => (
          <Button key={option.label} type="button" variant="destructive" onClick={() => run(option)} disabled={pending}>
            {pending ? "Menghapus..." : option.label}
          </Button>
        ))}
      </AskSheet>
      {pending && <LoadingScreen text={`Menghapus ${name}...`} />}
    </div>
  );
}

/** Dialog in the center on desktop, a sheet from the bottom on mobile. */
export const sheetClass =
  "grid gap-5 max-lg:top-auto max-lg:bottom-0 max-lg:left-0 max-lg:w-full max-lg:max-w-none max-lg:translate-x-0 max-lg:translate-y-0 max-lg:data-[state=open]:animate-slide-up-and-fade max-lg:rounded-b-none max-lg:pb-[calc(1.5rem+env(safe-area-inset-bottom))]";

export function AskSheet({
  open,
  onOpenChange,
  title,
  text,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={sheetClass}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-sm">{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button variant="secondary">Batal</Button>
          </DialogClose>
          {children}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
