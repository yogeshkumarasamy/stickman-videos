import * as THREE from "three";

class Trail {
  readonly mesh: THREE.Mesh;
  private readonly points: THREE.Vector3[] = [];
  private readonly max = 10;

  constructor(color: number) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.max * 2 * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < this.max - 1; i += 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  push(p: THREE.Vector3, active: boolean): void {
    if (active) {
      this.points.push(p.clone());
      if (this.points.length > this.max) this.points.shift();
    } else if (this.points.length) {
      this.points.shift();
    }
    const mat = this.mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = this.points.length > 2 ? 0.55 : 0;
    const attr = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    for (let i = 0; i < this.max; i += 1) {
      const src = this.points[Math.min(i, Math.max(0, this.points.length - 1))] ?? p;
      const nxt = this.points[Math.min(i + 1, Math.max(0, this.points.length - 1))] ?? src;
      side.copy(nxt).sub(src).cross(up);
      if (side.lengthSq() < 1e-6) side.set(0.04, 0, 0);
      else side.normalize().multiplyScalar(0.045 * (i / this.max));
      attr.setXYZ(i * 2, src.x - side.x, src.y - side.y, src.z - side.z);
      attr.setXYZ(i * 2 + 1, src.x + side.x, src.y + side.y, src.z + side.z);
    }
    attr.needsUpdate = true;
  }
}

type Burst = {
  mesh: THREE.Mesh;
  life: number;
  max: number;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
};

export class VfxSystem {
  readonly group = new THREE.Group();
  private readonly fistL: Trail;
  private readonly fistR: Trail;
  private readonly footL: Trail;
  private readonly footR: Trail;
  private readonly speedLines: THREE.LineSegments;
  private readonly rings: THREE.Mesh[] = [];
  private readonly sparks: THREE.Points;
  private readonly sparkVel: THREE.Vector3[] = [];
  private sparkLife = 0;
  private speedLife = 0;
  private flashLife = 0;
  private followCamera: THREE.Camera | null = null;
  private readonly debris: Burst[] = [];
  private readonly tmp = new THREE.Vector3();

  constructor() {
    this.fistL = new Trail(0xfff1c8);
    this.fistR = new Trail(0xffe08a);
    this.footL = new Trail(0xffd0a0);
    this.footR = new Trail(0xffc070);
    this.group.add(this.fistL.mesh, this.fistR.mesh, this.footL.mesh, this.footR.mesh);

    const linePos: number[] = [];
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      const r0 = 0.18 + (i % 5) * 0.03;
      const r1 = 0.95 + (i % 7) * 0.05;
      linePos.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    this.speedLines = new THREE.LineSegments(
      lineGeo,
      new THREE.LineBasicMaterial({
        color: 0xfff4d8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.speedLines.frustumCulled = false;
    this.group.add(this.speedLines);

    const sparkCount = 80;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
    this.sparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({
        color: 0xffe6a0,
        size: 0.045,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    for (let i = 0; i < sparkCount; i += 1) this.sparkVel.push(new THREE.Vector3());
    this.group.add(this.sparks);

    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.018, 8, 32),
        new THREE.MeshBasicMaterial({
          color: 0xffe2a8,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      this.rings.push(ring);
      this.group.add(ring);
    }
  }

  setSmear(active: boolean): void {
    this.group.userData.smear = active;
  }

  triggerSpeedLines(camera: THREE.Camera, duration = 0.28): void {
    this.speedLife = duration;
    this.followCamera = camera;
  }

  triggerImpact(at: THREE.Vector3, strength: number): void {
    this.sparkLife = 0.28;
    const attr = this.sparks.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < this.sparkVel.length; i += 1) {
      attr.setXYZ(i, at.x, at.y, at.z);
      this.sparkVel[i].set(
        (Math.random() - 0.5) * 6 * strength,
        Math.random() * 4 * strength,
        (Math.random() - 0.5) * 6 * strength,
      );
    }
    attr.needsUpdate = true;
    (this.sparks.material as THREE.PointsMaterial).opacity = 1;

    const ring = this.rings.find((r) => (r.material as THREE.MeshBasicMaterial).opacity <= 0.01) ?? this.rings[0];
    ring.position.copy(at);
    ring.scale.setScalar(0.4);
    (ring.material as THREE.MeshBasicMaterial).opacity = 0.9;
    ring.userData.life = 0.32;
  }

  triggerFlash(frames = 3): void {
    this.flashLife = frames / 60;
  }

  spawnDebris(at: THREE.Vector3, count: number, color: number, life = 1.6): void {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.05 + Math.random() * 0.08, 0.02, 0.03 + Math.random() * 0.05),
        new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
      );
      mesh.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.2, Math.random() * 0.2, 0));
      mesh.castShadow = true;
      this.group.add(mesh);
      this.debris.push({
        mesh,
        life,
        max: life,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4),
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
      });
    }
  }

  clearDebris(): void {
    for (const d of this.debris) this.group.remove(d.mesh);
    this.debris.length = 0;
  }

  reset(): void {
    this.clearDebris();
    this.speedLife = 0;
    this.sparkLife = 0;
    this.flashLife = 0;
    (this.speedLines.material as THREE.LineBasicMaterial).opacity = 0;
    (this.sparks.material as THREE.PointsMaterial).opacity = 0;
    for (const ring of this.rings) {
      ring.userData.life = 0;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  get flashing(): boolean {
    return this.flashLife > 0;
  }

  update(
    dt: number,
    sockets: {
      fistL: THREE.Object3D;
      fistR: THREE.Object3D;
      footL: THREE.Object3D;
      footR: THREE.Object3D;
    },
  ): void {
    const smear = Boolean(this.group.userData.smear);
    sockets.fistL.getWorldPosition(this.tmp);
    this.fistL.push(this.tmp, smear);
    sockets.fistR.getWorldPosition(this.tmp);
    this.fistR.push(this.tmp, smear);
    sockets.footL.getWorldPosition(this.tmp);
    this.footL.push(this.tmp, smear);
    sockets.footR.getWorldPosition(this.tmp);
    this.footR.push(this.tmp, smear);

    this.speedLife = Math.max(0, this.speedLife - dt);
    (this.speedLines.material as THREE.LineBasicMaterial).opacity = this.speedLife > 0 ? 0.55 : 0;
    if (this.followCamera) {
      this.speedLines.position.copy(this.followCamera.position);
      this.speedLines.quaternion.copy(this.followCamera.quaternion);
      this.speedLines.translateZ(-1.15);
      this.speedLines.rotateZ(dt * 1.8);
    }

    if (this.sparkLife > 0) {
      this.sparkLife -= dt;
      const attr = this.sparks.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < this.sparkVel.length; i += 1) {
        this.sparkVel[i].y -= 9 * dt;
        attr.setXYZ(
          i,
          attr.getX(i) + this.sparkVel[i].x * dt,
          attr.getY(i) + this.sparkVel[i].y * dt,
          attr.getZ(i) + this.sparkVel[i].z * dt,
        );
      }
      attr.needsUpdate = true;
      (this.sparks.material as THREE.PointsMaterial).opacity = Math.max(0, this.sparkLife * 3);
    }

    for (const ring of this.rings) {
      const life = (ring.userData.life as number) ?? 0;
      if (life > 0) {
        ring.userData.life = life - dt;
        ring.scale.addScalar(dt * 6);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life * 2.4);
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i -= 1) {
      const d = this.debris[i];
      d.life -= dt;
      d.vel.y -= 9.5 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.spin.x * dt;
      d.mesh.rotation.y += d.spin.y * dt;
      if (d.mesh.position.y < 0.03) {
        d.mesh.position.y = 0.03;
        d.vel.y *= -0.28;
        d.vel.x *= 0.7;
        d.vel.z *= 0.7;
      }
      if (d.life <= 0) {
        this.group.remove(d.mesh);
        this.debris.splice(i, 1);
      }
    }

    this.flashLife = Math.max(0, this.flashLife - dt);
  }
}
