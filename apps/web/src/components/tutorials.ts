export type Tutorial = {
  title: string;
  description: string;
  src: string;
  poster: string;
  captions?: string;
  length: string;
  chapters: { at: number; title: string; line: string }[];
};
