import * as THREE from "three";
import { applyEase, lerp } from "../math";
import type { CameraKey, Vec3 } from "../types";

function v(a: Vec3): THREE.Vector3 {
  return new THREE.Vector3(a[0], a[1], a[2]);
}

export class CameraDirector {
  readonly camera: THREE.PerspectiveCamera;
  private keys: CameraKey[] = [];
  private shake = 0;
  private shakeTime = 0;
  private readonly look = new THREE.Vector3();
  freeOrbit = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.08, 60);
    this.camera.position.set(0.8, 0.55, 3.4);
  }

  setKeys(keys: CameraKey[]): void {
    this.keys = [...keys].sort((a, b) => a.t - b.t);
  }

  addShake(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  update(time: number, dt: number, target: THREE.Vector3): void {
    if (this.freeOrbit) return;
    if (this.keys.length === 0) return;

    let pos = v(this.keys[0].pos);
    let look = v(this.keys[0].look);
    let fov = this.keys[0].fov;

    if (time <= this.keys[0].t) {
      // hold first key
    } else if (time >= this.keys[this.keys.length - 1].t) {
      const last = this.keys[this.keys.length - 1];
      pos = v(last.pos);
      look = v(last.look);
      fov = last.fov;
    } else {
      let i = 0;
      while (i < this.keys.length - 1 && this.keys[i + 1].t < time) i += 1;
      const a = this.keys[i];
      const b = this.keys[i + 1];
      const u = applyEase(b.ease, (time - a.t) / Math.max(1e-5, b.t - a.t));
      pos = v(a.pos).lerp(v(b.pos), u);
      look = v(a.look).lerp(v(b.look), u);
      fov = lerp(a.fov, b.fov, u);
    }

    look.lerp(target, 0.08);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();

    this.shakeTime += dt;
    this.shake = Math.max(0, this.shake - dt * 4.5);
    const sx = Math.sin(this.shakeTime * 62) * this.shake * 0.08;
    const sy = Math.cos(this.shakeTime * 71) * this.shake * 0.06;
    this.camera.position.copy(pos).add(new THREE.Vector3(sx, sy, sx * 0.4));
    this.look.copy(look);
    this.camera.lookAt(this.look);
  }
}
