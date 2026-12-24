"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useActionState, useState } from "react";
import { RiAddLine, RiCloseLine, RiDeleteBinLine, RiFileUploadLine, RiLinksLine, RiText } from "@remixicon/react";
import type { FormState } from "@/app/(app)/resource-actions";
import { FieldError, FormField, FormShell, OptionalMark } from "@/components/form-shell";
import { Button } from "@/components/tremor/button";
import { Input } from "@/components/tremor/input";
import { Label } from "@/components/tremor/label";
import { SearchSelect } from "@/components/search-select";
import { Textarea } from "@/components/tremor/textarea";
import { priceBreakdown } from "@/lib/calc";
import { formatRupiah } from "@/lib/format";
import { productFields } from "@/lib/products";
import { MAX_MB } from "@/lib/supabase/client";

type Row = { id: string; amount: string };
// FilePond needs the browser, so it is loaded there only.
const FileDrop = dynamic(() => import("@/components/file-drop").then((module) => module.FileDrop), { ssr: false });
export type YarnOption = {
  id: number;
  label: string;
  price_per_ball: number;
};
export type MaterialOption = { id: number; label: string; price: number };
export type SavedPattern = {
  id: number;
  type: "image" | "pdf" | "text" | "link";
  pattern: string;
  url?: string;
};

export function ProductForm({
  title,
  userId,
  initial,
  imageUrl,
  initialYarns,
  initialMaterials,
  patterns,
  yarnOptions,
  materialOptions,
  after,
  action,
}: {
  title: string;
  userId: string;
  initial: Record<string, string>;
  imageUrl?: string;
  initialYarns: Row[];
  initialMaterials: Row[];
  patterns: SavedPattern[];
  yarnOptions: YarnOption[];
  materialOptions: MaterialOption[];
  after?: React.ReactNode;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const values = state.values ?? initial;
  const [numbers, setNumbers] = useState({
    processing_time: initial.processing_time ?? "",
    hour_rate: initial.hour_rate ?? "",
    percentage_profit: initial.percentage_profit ?? "",
  });
  const [yarns, setYarns] = useState<Row[]>(initialYarns.length ? initialYarns : [{ id: "", amount: "" }]);
  const [materials, setMaterials] = useState<Row[]>(initialMaterials);
  const [keepPhoto, setKeepPhoto] = useState(!!initial.image);
  const [newPhoto, setNewPhoto] = useState("");
  const [files, setFiles] = useState<{ path: string; name: string }[]>([]);
  const [showFiles, setShowFiles] = useState(false);
  const [texts, setTexts] = useState<string[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  /** Saved text and link patterns being edited, by pattern id. */
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [uploading, setUploading] = useState({ photo: false, files: false });

  const price = priceBreakdown({
    yarns: yarns.flatMap((row) => {
      const yarn = yarnOptions.find((option) => String(option.id) === row.id);
      return yarn
        ? [
            {
              amount: Number(row.amount) || 0,
              pricePerBall: yarn.price_per_ball,
            },
          ]
        : [];
    }),
    materials: materials.flatMap((row) => {
      const material = materialOptions.find((option) => String(option.id) === row.id);
      return material ? [{ amount: Number(row.amount) || 0, price: material.price }] : [];
    }),
    processingTime: Number(numbers.processing_time) || 0,
    hourRate: Number(numbers.hour_rate) || 0,
    percentageProfit: Number(numbers.percentage_profit) || 0,
  });
  const profitLabel = `Untung ${Number(numbers.percentage_profit) || 0}%`;

  const message = state.message && (
    <>
      {state.message}
      {state.lines?.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  );

  return (
    <FormShell
      key={state.attempt}
      title={title}
      cancelHref="/galeri"
      action={formAction}
      pending={pending}
      busy={uploading.photo || uploading.files ? "Mengunggah..." : undefined}
      message={message}
      after={after}
      aside={
        <>
          <h2 className="font-sans text-sm text-gray-500">Harga jual</h2>
          <p className="mb-2 text-3xl font-semibold text-gray-900" aria-live="polite">
            {formatRupiah(price.price)}
          </p>
          {(
            [
              ["Benang", price.yarn],
              ["Bahan", price.material],
              ["Jasa", price.labor],
              [profitLabel, price.profit],
              ["Pembulatan", price.rounding],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 text-sm text-gray-700">
              <span>{label}</span>
              <span className="font-medium text-gray-900">{formatRupiah(Math.round(value))}</span>
            </div>
          ))}
          <p className="mt-2 text-xs text-gray-500">Ongkir dipilih saat membuat pesanan.</p>
        </>
      }
    >
      {/* The photo comes first: it is what the product is recognised by. */}
      <fieldset className="grid gap-2 lg:col-span-2">
        <legend className="mb-2 text-sm font-medium text-gray-900">
          Foto <OptionalMark />
        </legend>
        <input type="hidden" name="image" value={newPhoto || (keepPhoto ? (initial.image ?? "") : "")} />
        {keepPhoto && imageUrl && !newPhoto && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative size-24 overflow-hidden rounded-md border border-gray-200">
              <Image src={imageUrl} alt="Foto produk sekarang" fill unoptimized className="object-cover" />
            </div>
            <Button type="button" variant="ghost" onClick={() => setKeepPhoto(false)}>
              <RiCloseLine aria-hidden className="size-4 shrink-0" />
              Hapus foto
            </Button>
          </div>
        )}
        <FileDrop
          userId={userId}
          photo
          label={keepPhoto && imageUrl ? "Ganti foto" : "Foto"}
          onChange={(done) => setNewPhoto(done[0]?.path ?? "")}
          onBusyChange={(busy) => setUploading((old) => ({ ...old, photo: busy }))}
        />
        <p className="text-xs text-gray-500">JPEG, PNG atau WebP, maksimal {MAX_MB.photo} MB. Foto besar otomatis diperkecil.</p>
        <FieldError id="image-error" error={state.errors?.image} />
      </fieldset>

      {productFields.map((field) => (
        <FormField
          key={field.name}
          field={field}
          value={values[field.name]}
          error={state.errors?.[field.name]}
          onInput={field.name in numbers ? (value) => setNumbers((old) => ({ ...old, [field.name]: value })) : undefined}
        />
      ))}

      <Rows
        legend="Benang"
        hint="Minimal 1 benang."
        rows={yarns}
        setRows={setYarns}
        options={yarnOptions}
        idName="yarn_id"
        amountName="yarn_amount"
        amountLabel="Jumlah (gulung)"
        addLabel="Tambah benang"
        error={state.errors?.yarns}
      />
      <Rows
        legend="Bahan"
        hint="Opsional."
        rows={materials}
        setRows={setMaterials}
        options={materialOptions}
        idName="material_id"
        amountName="material_amount"
        amountLabel="Jumlah"
        addLabel="Tambah bahan"
        error={state.errors?.materials}
      />

      <fieldset className="grid gap-3 lg:col-span-2">
        <legend className="mb-2 text-sm font-medium text-gray-900">
          Pola <OptionalMark />
        </legend>
        {patterns.length > 0 && (
          <ul className="grid gap-2">
            {patterns.map((pattern) => {
              const gone = removed.includes(pattern.id);
              const edit = edits[pattern.id];
              const editable = !gone && (pattern.type === "text" || pattern.type === "link");
              const startEdit = () => setEdits((old) => ({ ...old, [pattern.id]: pattern.pattern }));
              const stopEdit = () => setEdits((old) => Object.fromEntries(Object.entries(old).filter(([id]) => Number(id) !== pattern.id)));
              if (edit !== undefined && !gone) {
                // A changed pattern is saved as "remove the old one, add the new one", so it gets the same checks as a new pattern.
                const changed = edit.trim() !== pattern.pattern;
                const label = pattern.type === "text" ? "Ubah teks pola" : "Ubah tautan pola";
                return (
                  <li key={pattern.id} className="flex items-start gap-2">
                    {changed && <input type="hidden" name="remove_pattern" value={pattern.id} />}
                    {pattern.type === "text" ? (
                      <Textarea
                        autoFocus
                        name={changed ? "pattern_text" : undefined}
                        aria-label={label}
                        rows={4}
                        value={edit}
                        onChange={(event) =>
                          setEdits((old) => ({
                            ...old,
                            [pattern.id]: event.target.value,
                          }))
                        }
                      />
                    ) : (
                      <Input
                        autoFocus
                        name={changed ? "pattern_link" : undefined}
                        type="url"
                        inputMode="url"
                        aria-label={label}
                        value={edit}
                        onChange={(event) =>
                          setEdits((old) => ({
                            ...old,
                            [pattern.id]: event.target.value,
                          }))
                        }
                      />
                    )}
                    <Button type="button" variant="ghost" className="shrink-0" onClick={stopEdit}>
                      Batal ubah
                    </Button>
                  </li>
                );
              }
              return (
                <li key={pattern.id} className="relative flex items-start gap-2 rounded-md border border-gray-200 p-2.5 has-[>button.edit-card:hover]:bg-gray-50">
                  {editable && (
                    // The whole card opens the editor; the link and Hapus sit above it, so they keep working.
                    <button
                      type="button"
                      className="edit-card absolute inset-0 cursor-text rounded-md focus-visible:outline-2 focus-visible:outline-brand-500"
                      aria-label={pattern.type === "text" ? "Ubah teks pola" : "Ubah tautan pola"}
                      onClick={startEdit}
                    />
                  )}
                  {/* Only text lets clicks through to the editor; links and files must stay clickable. */}
                  <div className={pattern.type === "text" ? "pointer-events-none relative min-w-0" : "relative min-w-0"}>
                    <PatternView pattern={pattern} faded={gone} />
                  </div>
                  {gone && <input type="hidden" name="remove_pattern" value={pattern.id} />}
                  <Button
                    type="button"
                    variant="ghost"
                    className="relative ml-auto shrink-0"
                    onClick={() => setRemoved((old) => (gone ? old.filter((id) => id !== pattern.id) : [...old, pattern.id]))}
                  >
                    {gone ? "Batal hapus" : "Hapus"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        {files.map((file) => (
          <input key={file.path} type="hidden" name="pattern_file" value={file.path} />
        ))}
        {showFiles && (
          <FileDrop
            userId={userId}
            photo={false}
            label="File pola"
            onChange={setFiles}
            onBusyChange={(busy) => setUploading((old) => ({ ...old, files: busy }))}
          />
        )}
        {texts.map((text, index) => (
          <div key={`text-${index}`} className="flex items-start gap-2">
            <Textarea
              name="pattern_text"
              aria-label={`Teks pola ${index + 1}`}
              rows={4}
              value={text}
              onChange={(event) => setTexts((old) => old.map((value, i) => (i === index ? event.target.value : value)))}
            />
            <Button
              type="button"
              variant="ghost"
              className="px-2 max-lg:min-w-11"
              aria-label="Hapus teks pola"
              onClick={() => setTexts((old) => old.filter((_, i) => i !== index))}
            >
              <RiDeleteBinLine aria-hidden className="size-5" />
            </Button>
          </div>
        ))}
        {links.map((link, index) => (
          <div key={`link-${index}`} className="flex items-center gap-2">
            <Input
              name="pattern_link"
              type="url"
              inputMode="url"
              placeholder="https://"
              aria-label={`Tautan pola ${index + 1}`}
              value={link}
              onChange={(event) => setLinks((old) => old.map((value, i) => (i === index ? event.target.value : value)))}
            />
            <Button
              type="button"
              variant="ghost"
              className="px-2 max-lg:min-w-11"
              aria-label="Hapus tautan pola"
              onClick={() => setLinks((old) => old.filter((_, i) => i !== index))}
            >
              <RiDeleteBinLine aria-hidden className="size-5" />
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setTexts((old) => [...old, ""])}>
            <RiText aria-hidden className="size-4 shrink-0" />
            Tambah teks
          </Button>
          <Button type="button" variant="secondary" onClick={() => setLinks((old) => [...old, ""])}>
            <RiLinksLine aria-hidden className="size-4 shrink-0" />
            Tambah tautan
          </Button>
          {!showFiles && (
            <Button type="button" variant="secondary" onClick={() => setShowFiles(true)}>
              <RiFileUploadLine aria-hidden className="size-4 shrink-0" />
              Upload file
            </Button>
          )}
        </div>
        <p className="text-xs text-gray-500">File: JPEG, PNG, WebP atau PDF, maksimal {MAX_MB.pattern} MB per file. Bisa pilih beberapa sekaligus.</p>
        <FieldError id="patterns-error" error={state.errors?.patterns} />
      </fieldset>
    </FormShell>
  );
}

function Rows({
  legend,
  hint,
  rows,
  setRows,
  options,
  idName,
  amountName,
  amountLabel,
  addLabel,
  whole,
  error,
}: {
  legend: string;
  hint: string;
  rows: Row[];
  setRows: (update: (rows: Row[]) => Row[]) => void;
  options: { id: number; label: string }[];
  idName: string;
  amountName: string;
  amountLabel: string;
  addLabel: string;
  whole?: boolean;
  error?: string;
}) {
  const change = (index: number, part: Partial<Row>) => setRows((old) => old.map((row, i) => (i === index ? { ...row, ...part } : row)));
  return (
    <fieldset className="grid gap-2 lg:col-span-2">
      {/* Title and the amount heading share one line, lined up with the columns below. */}
      <legend className="mb-2 grid w-full grid-cols-[minmax(0,1fr)_7rem_2.25rem] gap-2 text-sm font-medium text-gray-900 max-lg:grid-cols-[minmax(0,1fr)_7rem_2.75rem]">
        <span>
          {legend} <span className="font-normal text-gray-500">{hint}</span>
        </span>
        {rows.length > 0 && <span aria-hidden>{amountLabel}</span>}
      </legend>
      {options.length === 0 && (
        <p className="text-sm text-gray-500">
          Belum ada {legend.toLowerCase()}. Tambahkan dulu di menu {legend}.
        </p>
      )}
      {rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-2">
          <div className="grid gap-2">
            {/* The section title already says what this is; the label stays for screen readers. */}
            <Label htmlFor={`${idName}-${index}`} className="sr-only">
              {legend}
            </Label>
            <SearchSelect
              id={`${idName}-${index}`}
              name={idName}
              value={row.id}
              onChange={(id) => change(index, { id })}
              placeholder={`Cari ${legend.toLowerCase()}`}
              // A yarn or material is listed once per product: choices used in another row are off.
              options={options.map((option) => ({
                value: String(option.id),
                label: option.label,
                disabled: rows.some((other, i) => i !== index && other.id === String(option.id)),
              }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${amountName}-${index}`} className="sr-only">
              {amountLabel}
            </Label>
            <Input
              id={`${amountName}-${index}`}
              name={amountName}
              type="number"
              inputMode={whole ? "numeric" : "decimal"}
              min={0}
              step={whole ? 1 : "any"}
              value={row.amount}
              onChange={(event) => change(index, { amount: event.target.value })}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            className="px-2 max-lg:min-w-11"
            aria-label={`Hapus ${legend.toLowerCase()} ${index + 1}`}
            onClick={() => setRows((old) => old.filter((_, i) => i !== index))}
          >
            <RiDeleteBinLine aria-hidden className="size-5" />
          </Button>
        </div>
      ))}
      <div>
        <Button type="button" variant="secondary" onClick={() => setRows((old) => [...old, { id: "", amount: "" }])} disabled={options.length === 0}>
          <RiAddLine aria-hidden className="size-4 shrink-0" />
          {addLabel}
        </Button>
      </div>
      <FieldError id={`${idName}-error`} error={error} />
    </fieldset>
  );
}

/** Shows a saved pattern. Text is shown as plain text, so nothing in it can run as code. */
export function PatternView({ pattern, faded }: { pattern: SavedPattern; faded?: boolean }) {
  const style = faded ? "min-w-0 line-through opacity-50" : "min-w-0";
  if (pattern.type === "text") return <p className={`${style} text-sm whitespace-pre-line`}>{pattern.pattern}</p>;
  const label = pattern.type === "link" ? pattern.pattern : pattern.type === "pdf" ? "File PDF" : "Gambar pola";
  const href = pattern.type === "link" ? pattern.pattern : pattern.url;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${style} break-all text-sm font-medium text-brand-600 underline underline-offset-3`}
    >
      {label}
    </a>
  );
}
