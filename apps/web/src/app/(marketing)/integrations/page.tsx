import { Network } from "@/components/marketing/landing/Network";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ path: "/integrations", title: "Integrations & MCP", description: "Connect Slack and booking links, use MCP, or export your campaign results." });

export default function IntegrationsPage() {
  return <Network guide />;
}
