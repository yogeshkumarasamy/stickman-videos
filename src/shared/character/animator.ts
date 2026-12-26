import * as THREE from "three";
import { applyEase } from "../math";
import type { BoneName, Keyframe, Pose } from "../types";
import { BONE_NAMES } from "../types";
import { clonePose, lerpPose, restPose } from "./pose";
import type { StickRig } from "./rig";

export class StickAnimator {
  private keys: Keyframe[] = [];
  private current: Pose = restPose();

  setKeys(keys: Keyframe[]): void {
    this.keys = [...keys].sort((a, b) => a.t - b.t);
    if (this.keys[0]) this.current = clonePose(this.keys[0].pose);
  }

  sample(time: number): Pose {
    if (this.keys.length === 0) return clonePose(this.current);
    if (time <= this.keys[0].t) {
      this.current = clonePose(this.keys[0].pose);
      return this.current;
    }
    const last = this.keys[this.keys.length - 1];
    if (time >= last.t) {
      this.current = clonePose(last.pose);
      return this.current;
    }
    let i = 0;
    while (i < this.keys.length - 1 && this.keys[i + 1].t < time) i += 1;
    const a = this.keys[i];
    const b = this.keys[i + 1];
    const span = Math.max(1e-5, b.t - a.t);
    const u = applyEase(b.ease, (time - a.t) / span);
    this.current = lerpPose(a.pose, b.pose, u);
    return this.current;
  }

  apply(rig: StickRig, pose: Pose): void {
    rig.bones.hips.position.set(pose.hipsPos[0], pose.hipsPos[1], pose.hipsPos[2]);
    rig.bones.hips.rotation.set(pose.hipsRot[0], pose.hipsRot[1], pose.hipsRot[2]);
    for (const name of BONE_NAMES) {
      if (name === "hips") continue;
      const bone = rig.bones[name as BoneName];
      const r = pose.bones[name];
      bone.rotation.set(r[0], r[1], r[2]);
    }
    rig.root.updateMatrixWorld(true);
    rig.skeleton.update();
  }
}

export function worldPos(obj: THREE.Object3D, target = new THREE.Vector3()): THREE.Vector3 {
  return obj.getWorldPosition(target);
}
