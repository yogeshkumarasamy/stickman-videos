import * as THREE from "three";
import type { StickMaterials } from "./materials";

type Particle = {
  pos: THREE.Vector3;
  prev: THREE.Vector3;
};

export class ClothStrip {
  readonly mesh: THREE.Mesh;
  private readonly particles: Particle[] = [];
  private readonly rest: number;
  private readonly gravity = new THREE.Vector3(0, -9.2, 0);
  private readonly tmp = new THREE.Vector3();
  private readonly attach = new THREE.Vector3();

  constructor(
    segments: number,
    length: number,
    width: number,
    material: THREE.Material,
  ) {
    this.rest = length / segments;
    for (let i = 0; i <= segments; i += 1) {
      const p = new THREE.Vector3(0, -i * this.rest, 0);
      this.particles.push({ pos: p.clone(), prev: p.clone() });
    }
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array((segments + 1) * 2 * 3);
    const idx: number[] = [];
    for (let i = 0; i < segments; i += 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.userData.width = width;
  }

  reset(origin: THREE.Vector3, dir: THREE.Vector3): void {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      p.pos.copy(origin).addScaledVector(dir, i * this.rest);
      p.prev.copy(p.pos);
    }
    this.writeMesh();
  }

  update(origin: THREE.Vector3, wind: THREE.Vector3, dt: number, damping = 0.92): void {
    const step = Math.min(dt, 1 / 30);
    this.attach.copy(origin);
    const first = this.particles[0];
    first.prev.copy(first.pos);
    first.pos.copy(origin);

    for (let i = 1; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      this.tmp.copy(p.pos).sub(p.prev).multiplyScalar(damping);
      p.prev.copy(p.pos);
      p.pos.add(this.tmp);
      p.pos.addScaledVector(this.gravity, step * step);
      p.pos.addScaledVector(wind, step * step);
    }

    for (let k = 0; k < 6; k += 1) {
      this.particles[0].pos.copy(this.attach);
      for (let i = 0; i < this.particles.length - 1; i += 1) {
        const a = this.particles[i];
        const b = this.particles[i + 1];
        this.tmp.copy(b.pos).sub(a.pos);
        const dist = this.tmp.length() || 0.0001;
        const diff = (dist - this.rest) / dist;
        if (i === 0) {
          b.pos.addScaledVector(this.tmp, -diff);
        } else {
          a.pos.addScaledVector(this.tmp, diff * 0.5);
          b.pos.addScaledVector(this.tmp, -diff * 0.5);
        }
      }
    }
    this.writeMesh();
  }

  private writeMesh(): void {
    const pos = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const width = this.mesh.userData.width as number;
    const side = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i].pos;
      const next = this.particles[Math.min(i + 1, this.particles.length - 1)].pos;
      const prev = this.particles[Math.max(i - 1, 0)].pos;
      side.copy(next).sub(prev).cross(up);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize().multiplyScalar(width * (1 - i / this.particles.length) * 0.5 + width * 0.18);
      pos.setXYZ(i * 2, p.x - side.x, p.y - side.y, p.z - side.z);
      pos.setXYZ(i * 2 + 1, p.x + side.x, p.y + side.y, p.z + side.z);
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

export class KarateCloth {
  readonly group = new THREE.Group();
  private readonly beltL: ClothStrip;
  private readonly beltR: ClothStrip;
  private readonly ribbonL: ClothStrip;
  private readonly ribbonR: ClothStrip;
  private readonly hip = new THREE.Vector3();
  private readonly head = new THREE.Vector3();
  private readonly wind = new THREE.Vector3();
  private readonly quat = new THREE.Quaternion();
  private readonly offset = new THREE.Vector3();
  private readonly lastHip = new THREE.Vector3();
  private readonly lastHead = new THREE.Vector3();

  constructor(materials: StickMaterials) {
    this.beltL = new ClothStrip(8, 0.46, 0.07, materials.belt);
    this.beltR = new ClothStrip(8, 0.46, 0.07, materials.belt);
    this.ribbonL = new ClothStrip(10, 0.62, 0.055, materials.ribbon);
    this.ribbonR = new ClothStrip(10, 0.62, 0.055, materials.headband);
    this.group.add(this.beltL.mesh, this.beltR.mesh, this.ribbonL.mesh, this.ribbonR.mesh);
  }

  reset(hip: THREE.Object3D, head: THREE.Object3D): void {
    hip.getWorldPosition(this.hip);
    head.getWorldPosition(this.head);
    this.beltL.reset(this.hip.clone().add(new THREE.Vector3(0.03, -0.02, -0.12)), new THREE.Vector3(0.05, -1, -0.15).normalize());
    this.beltR.reset(this.hip.clone().add(new THREE.Vector3(-0.03, -0.02, -0.12)), new THREE.Vector3(-0.05, -1, -0.15).normalize());
    this.ribbonL.reset(this.head.clone().add(new THREE.Vector3(0.02, 0.12, -0.14)), new THREE.Vector3(0.1, -0.4, -1).normalize());
    this.ribbonR.reset(this.head.clone().add(new THREE.Vector3(-0.02, 0.12, -0.14)), new THREE.Vector3(-0.1, -0.35, -1).normalize());
    this.lastHip.copy(this.hip);
    this.lastHead.copy(this.head);
  }

  update(hip: THREE.Object3D, head: THREE.Object3D, dt: number): void {
    hip.getWorldPosition(this.hip);
    head.getWorldPosition(this.head);
    const hipVel = this.hip.clone().sub(this.lastHip).multiplyScalar(18);
    const headVel = this.head.clone().sub(this.lastHead).multiplyScalar(22);
    this.lastHip.copy(this.hip);
    this.lastHead.copy(this.head);

    hip.getWorldQuaternion(this.quat);
    const beltOriginL = this.hip.clone().add(this.offset.set(0.12, -0.01, 0.06).applyQuaternion(this.quat));
    const beltOriginR = this.hip.clone().add(this.offset.set(-0.12, -0.01, 0.06).applyQuaternion(this.quat));
    this.wind.copy(hipVel).multiplyScalar(-1.4).add(new THREE.Vector3(0.2, 0, 0.1));
    this.beltL.update(beltOriginL, this.wind, dt, 0.9);
    this.beltR.update(beltOriginR, this.wind, dt, 0.9);

    head.getWorldQuaternion(this.quat);
    const ribL = this.head.clone().add(this.offset.set(0.03, 0.13, -0.14).applyQuaternion(this.quat));
    const ribR = this.head.clone().add(this.offset.set(-0.03, 0.13, -0.14).applyQuaternion(this.quat));
    this.wind.copy(headVel).multiplyScalar(-1.8).add(new THREE.Vector3(-0.15, 0.05, 0.2));
    this.ribbonL.update(ribL, this.wind, dt, 0.88);
    this.ribbonR.update(ribR, this.wind, dt, 0.88);
  }
}
