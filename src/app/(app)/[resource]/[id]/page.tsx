import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { saveResource } from "@/app/(app)/resource-actions";
import { ResourceForm } from "@/components/resource-form";
import { getResource } from "@/lib/resources";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[resource]/[id]">): Promise<Metadata> {
  const resource = getResource((await params).resource);
  return { title: resource && `Ubah ${resource.noun}` };
}

export default async function Page({ params }: PageProps<"/[resource]/[id]">) {
  const { resource: path, id: rawId } = await params;
  const resource = getResource(path);
  const id = Number(rawId);
  if (!resource || !/^\d+$/.test(rawId) || !Number.isSafeInteger(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase.from(resource.table).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();

  const row = data as Record<string, unknown>;
  const initial = Object.fromEntries(resource.fields.map((field) => [field.name, String(row[field.name] ?? "")]));
  return (
    <ResourceForm
      path={resource.path}
      title={`Ubah ${resource.noun}`}
      initial={initial}
      id={id}
      action={saveResource.bind(null, resource.path, id)}
    />
  );
}
