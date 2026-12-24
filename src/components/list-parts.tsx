"use client";

import { cx, focusRing } from "@/lib/utils";
import Link from "next/link";
import { LoadingScreen } from "@/components/loading-screen";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";
import { PageHeading } from "@/components/page-heading";
import { Lines } from "@/components/lines";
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
  extra,
}: {
  title: string;
  addHref: string;
  /** Opens a pop-up instead of following addHref. */
  onAdd?: () => void;
  addLabel: string;
  search?: string;
  onSearch?: (value: string) => void;
  searchLabel: string;
  /** Another button beside the add button, e.g. Bagikan katalog. */
  extra?: React.ReactNode;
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
          {extra}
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

/** Price list card (yarn, material): a colored tile with the name on top and the price as a big number below. */
export type PriceCardContent = {
  kind: "price";
  name: string;
  subtitle?: string;
  value: string;
  unit?: string;
  /** Tile colors, taken in turn. */
  colors: (keyof typeof priceTiles)[];
};


const badgeVariant = { pink: "default", green: "success", dark: "neutral" } as const;

/** Price tile colors, like the status tiles of the design sample. */
const priceTiles = {
  purple: { bg: "bg-lilac", lines: "text-[#ddd0ec]" },
  pink: { bg: "bg-brand-100", lines: "text-[#f4c5d2]" },
  yellow: { bg: "bg-sun-soft", lines: "text-[#efdc95]" },
  green: { bg: "bg-sage-soft", lines: "text-[#cfdac4]" },
};

export type DeleteOption = { label: string; run: () => Promise<{ message: string | null }> };

/** A record card: clicking anywhere opens its form, where Hapus also is. Tag, labelled values and a footer split in two. */
export function RecordCard({
  card,
  editHref,
  onEdit,
  clickable = true,
  action,
  index = 0,
}: {
  card: CardContent | PriceCardContent;
  /** Position in the list; picks a price tile's color. */
  index?: number;
  editHref: string;
  /** Opens a pop-up instead of the edit page. */
  onEdit?: () => void;
  /** false, for a record nobody may change. */
  clickable?: boolean;
  /** A control in the top row, right side, that works without opening the form (an order's status). */
  action?: React.ReactNode;
}) {
  const name = "kind" in card ? card.name : card.pairs[0][1];
  const router = useRouter();
  if ("kind" in card) {
    const tile = priceTiles[card.colors[index % card.colors.length]];
    return (
      <article className={cx("relative isolate grid min-h-44 content-between gap-6 overflow-hidden rounded-[26px] px-6 py-5 text-ink", tile.bg, clickable && "transition hover:brightness-[.97]")}>
        <Lines className={cx("-z-10", tile.lines)} />
        {clickable && <EditCover name={name} onClick={() => (onEdit ? onEdit() : router.push(editHref))} />}
        <div className="min-w-0">
          <h2 className="font-sans text-[15px] font-semibold break-words">{card.name}</h2>
          {card.subtitle && <p className="text-[13px] text-muted">{card.subtitle}</p>}
        </div>
        <p className="text-[22px] leading-none font-extrabold tracking-tight tabular-nums lg:text-[32px]">
          {card.value}
          {card.unit && <span className="ml-1.5 text-sm font-semibold tracking-normal text-muted">{card.unit}</span>}
        </p>
      </article>
    );
  }
  return (
    <Card asChild className={cx("relative grid grid-rows-[auto_1fr_auto] p-0", clickable && "hover:border-gray-300 hover:bg-gray-50")}>
      <article>
        {clickable && <EditCover name={name} onClick={() => (onEdit ? onEdit() : router.push(editHref))} />}
        {card.tag && (
          <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
            <Badge variant={badgeVariant[card.tone ?? "pink"]}>{card.tag}</Badge>
            {/* Above the card-wide button, so it gets its own clicks. */}
            {action && <div className="relative z-10">{action}</div>}
          </div>
        )}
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
        <dl className="grid grid-cols-2 border-t border-gray-200">
          {card.footer.map(([label, value]) => (
            <div key={label} className="px-4 py-2.5 not-first:border-l not-first:border-gray-200">
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd className="text-sm font-semibold text-gray-900">{value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </Card>
  );
}

/** Covers the whole card, so a click anywhere opens its form. */
function EditCover({ name, onClick }: { name: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label={`Ubah ${name}`} className={cx("absolute inset-0 cursor-pointer rounded-[inherit]", focusRing)} />;
}

/** Hapus inside a form: asks first, with one button per option (several ways to delete). */
export function DeleteButton({
  name,
  text,
  options,
  onDeleted,
  label = "Hapus",
  phoneLink,
}: {
  name: string;
  text: string;
  options: DeleteOption[];
  onDeleted: () => void;
  label?: React.ReactNode;
  /** On phones the button is plain red text across the width, below the other buttons. */
  phoneLink?: boolean;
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
    <div className={cx("grid justify-items-start gap-2", phoneLink && "max-sm:justify-items-stretch")}>
      <Button
        type="button"
        variant="secondary"
        className={cx("text-red-600", phoneLink && "max-sm:border-transparent max-sm:bg-transparent max-sm:font-bold max-sm:shadow-none")}
        onClick={() => setOpen(true)}
        disabled={pending}
      >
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
