"use client";

import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { RiArrowDownSLine, RiCheckLine } from "@remixicon/react";
import { useState } from "react";
import { matchesSearch } from "@/components/list-parts";
import { cx, focusInput, hasErrorInput } from "@/lib/utils";

export type SearchOption = { value: string; label: string; disabled?: boolean };

/**
 * A dropdown you can type into to search. Sends the chosen value under `name`, like a native select.
 * Typing filters by every word, in any order ("cokelat katun" finds "Katun susu Cokelat").
 */
export function SearchSelect({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  hasError,
  "aria-describedby": describedBy,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchOption[];
  placeholder: string;
  hasError?: boolean;
  "aria-describedby"?: string;
}) {
  const [query, setQuery] = useState("");
  const shown = query ? options.filter((option) => matchesSearch(option.label, query)) : options;
  const labelOf = (selected: string | null) => options.find((option) => option.value === selected)?.label ?? "";
  return (
    <Combobox value={value} onChange={(next: string | null) => next !== null && onChange(next)} onClose={() => setQuery("")} immediate>
      {/* Always sent, even when empty: the server pairs each row's choice with its amount by position. */}
      <input type="hidden" name={name} value={value} />
      <div className="relative">
        <ComboboxInput
          id={id}
          aria-describedby={describedBy}
          placeholder={placeholder}
          displayValue={labelOf}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          className={cx(
            "w-full truncate rounded-md border border-gray-300 bg-white py-2 pr-9 pl-3 text-base text-gray-900 shadow-xs outline-hidden transition-all placeholder:text-gray-400 max-lg:min-h-11 sm:text-sm",
            focusInput,
            hasError && hasErrorInput,
          )}
        />
        <ComboboxButton aria-label="Buka daftar" className="absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 max-lg:min-w-11 max-lg:justify-center">
          <RiArrowDownSLine aria-hidden className="size-5" />
        </ComboboxButton>
      </div>
      <ComboboxOptions
        anchor="bottom start"
        className="z-50 max-h-72 w-(--input-width) overflow-y-auto rounded-md border border-gray-200 bg-white p-1 text-base shadow-lg [--anchor-gap:4px] empty:invisible sm:text-sm"
      >
        {shown.length === 0 && <div className="px-3 py-2 text-gray-500">Tidak ada yang cocok.</div>}
        {shown.map((option) => (
          <ComboboxOption
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className="group flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-gray-900 select-none data-disabled:cursor-not-allowed data-disabled:text-gray-400 data-focus:bg-gray-100 max-lg:min-h-11"
          >
            <RiCheckLine aria-hidden className="invisible size-4 shrink-0 text-brand-500 group-data-selected:visible" />
            <span className="truncate">{option.label}</span>
          </ComboboxOption>
        ))}
      </ComboboxOptions>
    </Combobox>
  );
}

