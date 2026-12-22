import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceList } from "@/components/resource-list";
import { getResource } from "@/lib/resources";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[resource]">): Promise<Metadata> {
  return { title: getResource((await params).resource)?.title };
}

export default async function Page({ params }: PageProps<"/[resource]">) {
  const resource = getResource((await params).resource) ?? notFound();
  const supabase = await createClient();
  // shortcut: loads at most 1000 rows (the Supabase default), plenty for one person's stock; add paging if it grows past that.
  const { data, error } = await supabase.from(resource.table).select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return <ResourceList path={resource.path} rows={data} />;
}
