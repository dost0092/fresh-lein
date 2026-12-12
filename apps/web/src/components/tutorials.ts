export type Tutorial = {
  title: string;
  description: string;
  src: string;
  poster: string;
  captions?: string;
  length: string;
  chapters: { at: number; title: string; line: string }[];
};

function tutorial(path: string, slug: string, title: string, description: string, length: string, chapters: [number, string][]) {
  return {
    path, title, description, length,
    src: `/video/${slug}.mp4`,
    poster: `/video/${slug}.jpg`,
    captions: `/video/${slug}.vtt`,
    chapters: chapters.map(([at, name]) => ({ at, title: name, line: "" })),
  };
}

export const tutorials = [
  tutorial("/app/room/deck", "deck-builder", "Deck builder", "Turn your answers into slides and save a pitch deck to your room.", "0:36", [
    [0, "Pick a template"], [7, "Describe the problem"], [15, "Draft slides"], [22, "Edit a headline"], [29, "Save to room"],
  ]),
  tutorial("/app/room", "data-room", "Data Room", "Share files with an investor and see which materials they read.", "0:37", [
    [0, "Check visibility"], [7, "Name a link"], [15, "Set access"], [22, "Copy the link"], [29, "Review visits"],
  ]),
  tutorial("/app/leads", "hot-leads", "Hot leads", "Prioritize replies, find a contact and export your list.", "0:36", [
    [0, "Review responses"], [7, "Prioritize meetings"], [14, "Find a contact"], [22, "Copy an email"], [29, "Export leads"],
  ]),
  tutorial("/app/analytics", "analytics", "Analytics", "Compare weeks and see how outreach turns into interest.", "0:37", [
    [0, "Read the overview"], [6, "Compare weeks"], [13, "Check reply rate"], [21, "Inspect daily totals"], [28, "Find drop-offs"],
  ]),
];
