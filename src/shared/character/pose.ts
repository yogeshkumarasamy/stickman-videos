import { DEG } from "../math";
import { BONE_NAMES, type BoneName, type Pose, type Vec3 } from "../types";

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

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const out = clonePose(a);
  for (let i = 0; i < 3; i += 1) {
    out.hipsPos[i] = a.hipsPos[i] + (b.hipsPos[i] - a.hipsPos[i]) * t;
    out.hipsRot[i] = a.hipsRot[i] + (b.hipsRot[i] - a.hipsRot[i]) * t;
  }
  for (const name of BONE_NAMES) {
    for (let i = 0; i < 3; i += 1) {
      out.bones[name][i] = a.bones[name][i] + (b.bones[name][i] - a.bones[name][i]) * t;
    }
  }
  return out;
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
  return p;
}

export function restPose(): Pose {
  return makePose();
}
