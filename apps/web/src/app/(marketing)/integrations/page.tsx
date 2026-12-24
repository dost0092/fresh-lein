import { Integrations } from "@/components/marketing/landing/Network";
import { Welcome } from "@/components/marketing/landing/Welcome";
import { currentUser } from "@/lib/supabase/server";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ path: "/integrations", title: "Integrations & MCP", description: "Connect Slack and booking links, use MCP, or export your campaign results." });

export default async function IntegrationsPage() {
  const { user } = await currentUser();
  return <><Integrations approved={Boolean(user)} /><Welcome /></>;
}
