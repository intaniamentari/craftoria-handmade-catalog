import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { saveResource } from "@/app/(app)/resource-actions";
import { ResourceForm } from "@/components/resource-form";
import { getResource } from "@/lib/resources";

export async function generateMetadata({ params }: PageProps<"/[resource]/baru">): Promise<Metadata> {
  const resource = getResource((await params).resource);
  return { title: resource && `Tambah ${resource.noun}` };
}

export default async function Page({ params }: PageProps<"/[resource]/baru">) {
  const resource = getResource((await params).resource) ?? notFound();
  return (
    <ResourceForm
      path={resource.path}
      title={`Tambah ${resource.noun}`}
      initial={{}}
      action={saveResource.bind(null, resource.path, null)}
    />
  );
}
