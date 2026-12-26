export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function saturate(t: number): number {
  return clamp(t, 0, 1);
}

export function smoothstep(t: number): number {
  const x = saturate(t);
  return x * x * (3 - 2 * x);
}

export function easeInCubic(t: number): number {
  return t * t * t;
}

export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

export function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - 2 ** (-10 * t);
}

export function easeInExpo(t: number): number {
  return t <= 0 ? 0 : 2 ** (10 * t - 10);
}

export function snapEase(t: number): number {
  if (t < 0.18) return easeInCubic(t / 0.18) * 0.08;
  if (t < 0.42) return 0.08;
  return 0.08 + easeOutExpo((t - 0.42) / 0.58) * 0.92;
}

export type EaseName =
  | "linear"
  | "smooth"
  | "in"
  | "out"
  | "inout"
  | "snap"
  | "back"
  | "expo";

export function applyEase(name: EaseName, t: number): number {
  const x = saturate(t);
  switch (name) {
    case "linear":
      return x;
    case "smooth":
      return smoothstep(x);
    case "in":
      return easeInCubic(x);
    case "out":
      return easeOutCubic(x);
    case "inout":
      return easeInOutCubic(x);
    case "snap":
      return snapEase(x);
    case "back":
      return easeOutBack(x);
    case "expo":
      return easeOutExpo(x);
  }
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function hash11(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}
