"use client";

import { useActionState, useState } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";
import type { FormState } from "@/app/(app)/resource-actions";
import { deleteOrder } from "@/app/(app)/pesanan/actions";
import { useRouter } from "next/navigation";
import { DeleteButton } from "@/components/list-parts";
import { FieldError, FormField, FormShell, OptionalMark } from "@/components/form-shell";
import { Button } from "@/components/tremor/button";
import { Input } from "@/components/tremor/input";
import { Label } from "@/components/tremor/label";
import { SearchSelect } from "@/components/search-select";
import { orderTime } from "@/lib/calc";
import { formatNumber, formatRupiah } from "@/lib/format";
import { customerFields, orderStatuses, scheduleFields, timeLabels } from "@/lib/orders";
import { SelectNative } from "@/components/tremor/select-native";

export type OrderProduct = { id: number; name: string; price: number; processing_time: number; canMake: boolean };
export type OrderShipping = { id: number; name: string; price: number };
/** Items of a saved order, with the copied names and prices. */
export type SavedItem = { product_name: string; quantity: number; unit_price: number; processing_time: number };

type Row = { id: string; quantity: string };

export function OrderForm({
  title,
  initial,
  products,
  shippings,
  savedItems,
  savedShipping,
  action,
  deleteId,
}: {
  title: string;
  initial: Record<string, string>;
  products: OrderProduct[];
  shippings: OrderShipping[];
  /** Set when editing: products and quantities can no longer change. */
  savedItems?: SavedItem[];
  /** The shipping copied into a saved order. */
  savedShipping?: { id: string; name: string | null; price: number };
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** Set when editing: shows Hapus under the fields. */
  deleteId?: number;
}) {
  const editing = !!savedItems;
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const router = useRouter();
  const values = state.values ?? initial;
  const [rows, setRows] = useState<Row[]>([{ id: "", quantity: "1" }]);
  const [shippingId, setShippingId] = useState(initial.shipping_id ?? "");
  const [schedule, setSchedule] = useState({
    order_date: initial.order_date ?? "",
    deadline: initial.deadline ?? "",
    work_hours_per_day: initial.work_hours_per_day ?? "1",
  });

  const items: SavedItem[] =
    savedItems ??
    rows.flatMap((row) => {
      const product = products.find((p) => String(p.id) === row.id);
      const quantity = Number(row.quantity);
      return product && quantity > 0
        ? [{ product_name: product.name, quantity, unit_price: product.price, processing_time: product.processing_time }]
        : [];
    });
  const subtotal = items.reduce((total, item) => total + item.unit_price * item.quantity, 0);
  const shipping =
    savedShipping && shippingId === savedShipping.id
      ? { name: savedShipping.name, price: savedShipping.price }
      : (shippings.find((s) => String(s.id) === shippingId) ?? { name: null, price: 0 });
  const hours = Number(schedule.work_hours_per_day);
  const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
  const time =
    items.length && hours > 0 && validDate(schedule.order_date)
      ? orderTime({
          items: items.map((item) => ({ processingTime: item.processing_time, quantity: item.quantity })),
          workHoursPerDay: hours,
          orderDate: schedule.order_date,
          deadline: validDate(schedule.deadline) ? schedule.deadline : null,
        })
      : null;

  const change = (index: number, part: Partial<Row>) => setRows((old) => old.map((row, i) => (i === index ? { ...row, ...part } : row)));
  const message = state.message && (
    <>
      {state.message}
      {state.lines && (
        <ul className="list-disc pl-5">
          {state.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <FormShell
      key={state.attempt}
      title={title}
      cancelHref="/pesanan"
      action={formAction}
      pending={pending}
      message={message}
      after={
        deleteId !== undefined && (
          <div className="border-t border-gray-200 pt-5">
            <DeleteButton
              name="pesanan ini"
              label="Hapus pesanan"
              text="Benang dan bahan yang dipakai pesanan ini mau dikembalikan ke stok?"
              options={[
                { label: "Kembalikan ke stok", run: () => deleteOrder(deleteId, true) },
                { label: "Jangan kembalikan", run: () => deleteOrder(deleteId, false) },
              ]}
              onDeleted={() => router.push("/pesanan")}
            />
          </div>
        )
      }
      aside={
        <>
          <h2 className="mb-1 text-sm font-medium text-gray-900">Ringkasan</h2>
          <div className="flex justify-between gap-3 text-sm text-gray-700">
            <span>Produk</span>
            <span className="font-medium text-gray-900">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between gap-3 text-sm text-gray-700">
            <span>Ongkir{shipping.name ? ` (${shipping.name})` : ""}</span>
            <span className="font-medium text-gray-900">{formatRupiah(shipping.price)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-gray-200 pt-2 text-sm text-gray-700">
            <span>Total</span>
            <span className="text-2xl font-semibold text-gray-900" aria-live="polite">
              {formatRupiah(subtotal + shipping.price)}
            </span>
          </div>
          {time && (
            <div className="grid gap-1 border-t border-gray-200 pt-2 text-sm" aria-live="polite">
              <div className="flex justify-between gap-3 text-sm text-gray-700">
                <span>Waktu kerja</span>
                <span className="font-medium text-gray-900">
                  {formatNumber(time.workHours)} jam, {time.daysNeeded} hari
                </span>
              </div>
              {time.result && (
                <p className={time.result === "longer" ? "font-medium text-red-600" : "font-medium text-emerald-700"}>
                  {timeLabels[time.result]}
                  {time.daysDifference ? `, ${time.daysDifference} hari` : ""}
                  {time.result === "longer" && " dari batas waktu. Pesanan tetap bisa disimpan."}
                </p>
              )}
            </div>
          )}
        </>
      }
    >
      {/* Only an existing order has a status; a new one starts as Menunggu. */}
      {initial.status && (
        <div className="grid content-start gap-2">
          <Label className="font-medium" htmlFor="field-status">
            Status
          </Label>
          <SelectNative id="field-status" name="status" defaultValue={values.status ?? initial.status} hasError={!!state.errors?.status}>
            {orderStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </SelectNative>
          <FieldError id="field-status-error" error={state.errors?.status} />
        </div>
      )}
      {customerFields.map((field) => (
        <FormField key={field.name} field={field} value={values[field.name]} error={state.errors?.[field.name]} />
      ))}

      <div className="grid content-start gap-2">
        <Label className="font-medium" htmlFor="field-shipping_id">
          Ongkir <OptionalMark />
        </Label>
        <SearchSelect
          id="field-shipping_id"
          name="shipping_id"
          value={shippingId}
          onChange={setShippingId}
          placeholder="Cari ongkir"
          aria-describedby={state.errors?.shipping_id ? "field-shipping_id-error" : undefined}
          hasError={!!state.errors?.shipping_id}
          options={[
            { value: "", label: "Tanpa ongkir" },
            // A service deleted after the order was made stays selectable under its copied name.
            ...(savedShipping?.id && !shippings.some((s) => String(s.id) === savedShipping.id) ? [{ value: savedShipping.id, label: savedShipping.name ?? "Ongkir lama" }] : []),
            ...shippings.map((s) => ({ value: String(s.id), label: `${s.name}, ${formatRupiah(s.price)}` })),
          ]}
        />
        <FieldError id="field-shipping_id-error" error={state.errors?.shipping_id} />
      </div>

      {editing ? (
        <section className="grid gap-2 lg:col-span-2">
          <h2 className="text-sm font-medium text-gray-900">Produk</h2>
          <ul className="grid gap-2">
            {savedItems.map((item, index) => (
              <li key={index} className="flex justify-between gap-3 rounded-md border border-gray-200 px-3 py-2">
                <span>
                  {item.product_name} x {item.quantity}
                </span>
                <span className="font-medium text-gray-900">{formatRupiah(item.unit_price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gray-500">Produk dan jumlah tidak bisa diubah setelah pesanan dibuat.</p>
          <dl className="grid grid-cols-3 gap-2">
            {(
              [
                ["Tanggal pesanan", schedule.order_date],
                ["Batas waktu", schedule.deadline || "-"],
                ["Jam kerja per hari", formatNumber(hours)],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-gray-500">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <>
          <fieldset className="grid gap-2 lg:col-span-2">
            {/* Title and the quantity heading share one line, lined up with the columns below. */}
            <legend className="mb-2 grid w-full grid-cols-[minmax(0,1fr)_6rem_2.25rem] gap-2 text-sm font-medium text-gray-900 max-lg:grid-cols-[minmax(0,1fr)_6rem_2.75rem]">
              <span>
                Produk <span className="font-normal text-gray-500">Minimal 1.</span>
              </span>
              {rows.length > 0 && <span aria-hidden>Jumlah</span>}
            </legend>
            {products.length === 0 && <p className="text-sm text-gray-500">Belum ada produk. Tambahkan dulu di Galeri produk.</p>}
            {rows.map((row, index) => (
              <div key={index} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] items-end gap-2">
                <div className="grid gap-2">
                  <Label htmlFor={`product-${index}`} className="sr-only">
                    Produk
                  </Label>
                  <SearchSelect
                    id={`product-${index}`}
                    name="product_id"
                    value={row.id}
                    onChange={(id) => change(index, { id })}
                    placeholder="Cari produk"
                    // Each product once per order (raise the quantity instead): products used in another row are off.
                    options={products.map((product) => ({
                      value: String(product.id),
                      label: `${product.name}, ${formatRupiah(product.price)}${product.canMake ? "" : " (stok tidak cukup)"}`,
                      disabled: rows.some((other, i) => i !== index && other.id === String(product.id)),
                    }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`quantity-${index}`} className="sr-only">
                    Jumlah
                  </Label>
                  <Input
                    id={`quantity-${index}`}
                    name="quantity"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={row.quantity}
                    onChange={(event) => change(index, { quantity: event.target.value })}
                  />
                </div>
                <Button type="button" variant="ghost" className="px-2 max-lg:min-w-11" aria-label={`Hapus produk ${index + 1}`} onClick={() => setRows((old) => old.filter((_, i) => i !== index))}>
                  <RiDeleteBinLine aria-hidden className="size-5" />
                </Button>
              </div>
            ))}
            <div>
              <Button type="button" variant="secondary" disabled={products.length === 0} onClick={() => setRows((old) => [...old, { id: "", quantity: "1" }])}>
                <RiAddLine aria-hidden className="size-4 shrink-0" />
                Tambah produk
              </Button>
            </div>
            <FieldError id="items-error" error={state.errors?.items} />
          </fieldset>
          {scheduleFields.map((field) => (
            <FormField
              key={field.name}
              field={field}
              value={values[field.name]}
              error={state.errors?.[field.name]}
              onInput={(value) => setSchedule((old) => ({ ...old, [field.name]: value }))}
            />
          ))}
        </>
      )}
    </FormShell>
  );
}
