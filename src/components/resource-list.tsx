"use client";

import { useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { ListHeader, matchesSearch, RecordCard } from "@/components/list-parts";
import { StockTabs } from "@/components/nav";
import { ResourceDialog } from "@/components/resource-form";
import { getResource } from "@/lib/resources";

type Row = Record<string, string | number | null> & { id: number };

export function ResourceList({ path, rows }: { path: string; rows: Row[] }) {
  const resource = getResource(path)!;
  const [search, setSearch] = useState("");
  /** The row in the pop-up form: id null adds a new one. Only for resources with few fields. */
  const [editing, setEditing] = useState<{ id: number | null; initial: Record<string, string> } | null>(null);
  const valuesOf = (row: Row) => Object.fromEntries(resource.fields.map((field) => [field.name, String(row[field.name] ?? "")]));
  const shown = rows.filter((row) => matchesSearch(resource.fields.map((field) => row[field.name] ?? "").join(" "), search));

  return (
    <>
      <ListHeader
        title={resource.title}
        addHref={`/${path}/baru`}
        addLabel={`Tambah ${resource.noun}`}
        search={search}
        onSearch={rows.length > 0 ? setSearch : undefined}
        searchLabel={`Cari ${resource.noun}`}
        onAdd={resource.dialog ? () => setEditing({ id: null, initial: {} }) : undefined}
      />
      {resource.priceList && <StockTabs />}
      {rows.length === 0 ? (
        <EmptyState>Belum ada {resource.noun}.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>Tidak ada {resource.noun} yang cocok.</EmptyState>
      ) : (
        <div
          className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
        >
          {shown.map((row, index) => (
            <RecordCard
              key={row.id}
              index={index}
              card={resource.card(row)}
              editHref={`/${path}/${row.id}`}
              onEdit={resource.dialog ? () => setEditing({ id: row.id, initial: valuesOf(row) }) : undefined}
            />
          ))}
        </div>
      )}
      {editing && <ResourceDialog path={path} id={editing.id} initial={editing.initial} onClose={() => setEditing(null)} />}
    </>
  );
}
