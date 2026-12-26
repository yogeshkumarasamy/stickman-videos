export type VideoEntry = {
  slug: string;
  title: string;
  duration: string;
  blurb: string;
  href: string;
};

export const VIDEOS: VideoEntry[] = [
  {
    slug: "karate",
    title: "Karate Master",
    duration: "1:00",
    blurb: "A 60-second cinematic karate stickman Short: bow, kata, spinning kicks, board breaks, and a 540° finisher.",
    href: "./karate/",
  },
];
