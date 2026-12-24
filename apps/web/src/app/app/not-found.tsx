import Link from "next/link";
import { Blank, Panel, Sheet } from "@/components/app/Sheet";

/** An unknown address inside the workspace keeps the sidebar and offers the way back. */
export default function NotFound() {
  return (
    <Sheet title="Page not found">
      <Panel>
        <Blank photo="teal" icon="search" title="There’s nothing at this address" actions={<Link href="/app" className="btn btn-signal btn-sm">Back to Overview</Link>}>
          The link may be old or mistyped. Your campaigns and replies are safe.
        </Blank>
      </Panel>
    </Sheet>
  );
}
