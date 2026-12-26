export type PlayerElements = {
  stage: HTMLElement;
  play: HTMLButtonElement;
  replay: HTMLButtonElement;
  mute: HTMLButtonElement;
  aspect: HTMLButtonElement;
  full: HTMLButtonElement;
  orbit: HTMLButtonElement;
  scrubber: HTMLInputElement;
  timeNow: HTMLElement;
  act: HTMLElement;
  move: HTMLElement;
  title: HTMLElement;
  flash: HTMLElement;
};

export function queryPlayer(): PlayerElements {
  const need = <T extends HTMLElement>(id: string): T => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing #${id}`);
    return el as T;
  };
  return {
    stage: need("stage"),
    play: need("btn-play"),
    replay: need("btn-replay"),
    mute: need("btn-mute"),
    aspect: need("btn-aspect"),
    full: need("btn-full"),
    orbit: need("btn-orbit"),
    scrubber: need("scrubber"),
    timeNow: need("time-now"),
    act: need("act-label"),
    move: need("move-label"),
    title: need("title-card"),
    flash: need("impact-flash"),
  };
}

export function formatTime(t: number): string {
  const s = Math.max(0, Math.min(60, t));
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export function bindChrome(
  ui: PlayerElements,
  handlers: {
    onPlay: () => void;
    onReplay: () => void;
    onMute: () => void;
    onAspect: () => void;
    onFull: () => void;
    onOrbit: () => void;
    onScrub: (t: number) => void;
  },
): void {
  ui.play.addEventListener("click", handlers.onPlay);
  ui.replay.addEventListener("click", handlers.onReplay);
  ui.mute.addEventListener("click", handlers.onMute);
  ui.aspect.addEventListener("click", handlers.onAspect);
  ui.full.addEventListener("click", handlers.onFull);
  ui.orbit.addEventListener("click", handlers.onOrbit);
  ui.scrubber.addEventListener("input", () => handlers.onScrub(Number(ui.scrubber.value)));
  ui.title.addEventListener("click", handlers.onPlay);
}
