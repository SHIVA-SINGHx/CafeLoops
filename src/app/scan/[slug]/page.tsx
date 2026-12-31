import Link from "next/link";
import { notFound } from "next/navigation";
import { Coffee } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CustomerClaimForm } from "@/components/customer-claim-form";

export default async function PublicTablePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-f0-9]{48}$/.test(slug)) notFound();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("resolve_public_qr", { p_slug: slug });
  const table = data?.[0];
  if (error || !table) notFound();

  return <main className="scan-page">
    <Link className="brand" href="/">cafe<span>loops</span><i>.</i></Link>
    <section className="scan-card">
      <span className="scan-mark"><Coffee size={24} /></span>
      <p className="eyebrow">Welcome to</p>
      <h1>{table.restaurant_name}</h1>
      <p className="scan-location">{table.branch_name} · Table {table.table_label}</p>
      <div className="scan-divider" />
      <h2>Claim a table reward</h2>
      <p className="scan-copy scan-intro">Enter your details to see the reward selected for you. No account or app needed.</p>
      <CustomerClaimForm slug={slug} />
    </section>
    <p className="scan-footer">Powered by CafeLoops · Scan. Reward. Return.</p>
  </main>;
}
