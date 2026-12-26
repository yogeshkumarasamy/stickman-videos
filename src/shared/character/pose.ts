import { clamp, DEG, TAU } from "../math";
import { BONE_NAMES, type BoneName, type Pose, type Vec3 } from "../types";

const ELBOW_MIN = 0;
const ELBOW_MAX = 150 * DEG;
const KNEE_MIN = 0;
const KNEE_MAX = 145 * DEG;
const ELBOW_SWING = 28 * DEG;
const KNEE_SWING = 12 * DEG;

function z(): Vec3 {
  return [0, 0, 0];
}

function emptyBones(): Record<BoneName, Vec3> {
  const bones = {} as Record<BoneName, Vec3>;
  for (const name of BONE_NAMES) bones[name] = z();
  return bones;
}

export function clonePose(pose: Pose): Pose {
  const bones = emptyBones();
  for (const name of BONE_NAMES) bones[name] = [...pose.bones[name]] as Vec3;
  return {
    hipsPos: [...pose.hipsPos] as Vec3,
    hipsRot: [...pose.hipsRot] as Vec3,
    bones,
  };
}

function shortestAngle(from: number, to: number): number {
  let delta = to - from;
  while (delta > Math.PI) delta -= TAU;
  while (delta < -Math.PI) delta += TAU;
  return delta;
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const out = clonePose(a);
  for (let i = 0; i < 3; i += 1) {
    out.hipsPos[i] = a.hipsPos[i] + (b.hipsPos[i] - a.hipsPos[i]) * t;
    out.hipsRot[i] = a.hipsRot[i] + shortestAngle(a.hipsRot[i], b.hipsRot[i]) * t;
  }
  for (const name of BONE_NAMES) {
    for (let i = 0; i < 3; i += 1) {
      out.bones[name][i] = a.bones[name][i] + (b.bones[name][i] - a.bones[name][i]) * t;
    }
  }
  return constrainPose(out);
}

/** Keep elbows flexing forward and knees flexing backward, like a human. */
export function constrainPose(pose: Pose): Pose {
  pose.bones.forearmL[0] = clamp(pose.bones.forearmL[0], ELBOW_MIN, ELBOW_MAX);
  pose.bones.forearmR[0] = clamp(pose.bones.forearmR[0], ELBOW_MIN, ELBOW_MAX);
  pose.bones.shinL[0] = clamp(pose.bones.shinL[0], KNEE_MIN, KNEE_MAX);
  pose.bones.shinR[0] = clamp(pose.bones.shinR[0], KNEE_MIN, KNEE_MAX);
  pose.bones.forearmL[1] = clamp(pose.bones.forearmL[1], -ELBOW_SWING, ELBOW_SWING);
  pose.bones.forearmR[1] = clamp(pose.bones.forearmR[1], -ELBOW_SWING, ELBOW_SWING);
  pose.bones.forearmL[2] = clamp(pose.bones.forearmL[2], -ELBOW_SWING, ELBOW_SWING);
  pose.bones.forearmR[2] = clamp(pose.bones.forearmR[2], -ELBOW_SWING, ELBOW_SWING);
  pose.bones.shinL[1] = clamp(pose.bones.shinL[1], -KNEE_SWING, KNEE_SWING);
  pose.bones.shinR[1] = clamp(pose.bones.shinR[1], -KNEE_SWING, KNEE_SWING);
  pose.bones.shinL[2] = clamp(pose.bones.shinL[2], -KNEE_SWING, KNEE_SWING);
  pose.bones.shinR[2] = clamp(pose.bones.shinR[2], -KNEE_SWING, KNEE_SWING);
  return pose;
}

export type PoseEdit = {
  hipsPos?: Vec3;
  hipsRot?: Vec3;
} & Partial<Record<BoneName, Vec3>>;

export function makePose(edit: PoseEdit = {}): Pose {
  const p: Pose = {
    hipsPos: edit.hipsPos ?? [0, 0.92, 0],
    hipsRot: [0, 0, 0],
    bones: emptyBones(),
  };
  for (const name of BONE_NAMES) {
    if (name === "hips") continue;
    const v = edit[name];
    if (v) p.bones[name] = [v[0] * DEG, v[1] * DEG, v[2] * DEG];
  }
  p.hipsRot = [
    (edit.hipsRot?.[0] ?? 0) * DEG,
    (edit.hipsRot?.[1] ?? 0) * DEG,
    (edit.hipsRot?.[2] ?? 0) * DEG,
  ];
  return constrainPose(p);
}

export function restPose(): Pose {
  return makePose();
}
