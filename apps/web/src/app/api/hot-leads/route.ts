import { getLeads } from "@/lib/data";

// Used by the desktop app for notifications.
export async function GET() {
  try {
    const { data, demo } = await getLeads();
    return Response.json({ count: demo ? 0 : data.length, demo });
  } catch (e) {
    return Response.json({ count: 0, error: (e as Error).message }, { status: 502 });
  }
}
