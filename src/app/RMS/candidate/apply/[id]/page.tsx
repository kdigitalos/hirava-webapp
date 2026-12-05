import { redirect } from "next/navigation";
export default async function LegacyApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/careers/apply/${encodeURIComponent(id)}`);
}
