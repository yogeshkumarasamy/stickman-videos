import type { EaseName } from "./math";

export const BONE_NAMES = [
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  "clavicleL",
  "upperArmL",
  "forearmL",
  "handL",
  "clavicleR",
  "upperArmR",
  "forearmR",
  "handR",
  "thighL",
  "shinL",
  "footL",
  "thighR",
  "shinR",
  "footR",
] as const;

export type BoneName = (typeof BONE_NAMES)[number];

export type Vec3 = [number, number, number];

export type Pose = {
  hipsPos: Vec3;
  hipsRot: Vec3;
  bones: Record<BoneName, Vec3>;
};

export type Keyframe = {
  t: number;
  pose: Pose;
  ease: EaseName;
};

export type ActId =
  | "opening"
  | "kata"
  | "kicks"
  | "boards"
  | "climax"
  | "finale";

export type ShowEventType =
  | "whoosh"
  | "impact"
  | "wood"
  | "step"
  | "gong"
  | "hitstop"
  | "flash"
  | "shake"
  | "smear"
  | "speedlines"
  | "shockwave"
  | "break"
  | "slowmo"
  | "title";

export type ShowEvent = {
  t: number;
  type: ShowEventType;
  strength?: number;
  duration?: number;
  label?: string;
  target?: "board0" | "board1" | "board2";
};

export type CameraKey = {
  t: number;
  pos: Vec3;
  look: Vec3;
  fov: number;
  ease: EaseName;
};

export type ActInfo = {
  id: ActId;
  start: number;
  end: number;
  title: string;
};
