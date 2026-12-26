import * as THREE from "three";
import { hash11 } from "../../shared/math";
import { makeLanternTexture, makeShojiTexture, makeWoodTexture } from "../../shared/scene/textures";

export type Dojo = {
  group: THREE.Group;
  petals: THREE.InstancedMesh;
  motes: THREE.Points;
  update: (time: number, dt: number) => void;
};

export function createDojo(scene: THREE.Scene): Dojo {
  const group = new THREE.Group();
  group.name = "dojo";

  const wood = makeWoodTexture();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 64),
    new THREE.MeshStandardMaterial({
      map: wood,
      color: 0xc08a52,
      roughness: 0.38,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(9.5, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.9 }),
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = -0.01;
  group.add(floorRing);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x4a2c18,
    roughness: 0.62,
    metalness: 0.05,
  });
  const pillarGeo = new THREE.CylinderGeometry(0.16, 0.18, 4.4, 12);
  const positions: Array<[number, number]> = [
    [-3.6, -3.4],
    [3.6, -3.4],
    [-3.6, 3.2],
    [3.6, 3.2],
  ];
  for (const [x, z] of positions) {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(x, 2.2, z);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.18, 0.22), pillarMat);
  beam.position.set(0, 4.3, -3.4);
  group.add(beam);

  const shojiMap = makeShojiTexture();
  const shojiMat = new THREE.MeshStandardMaterial({
    map: shojiMap,
    emissive: 0xffb15a,
    emissiveMap: shojiMap,
    emissiveIntensity: 0.85,
    roughness: 0.9,
    metalness: 0,
  });
  for (let i = -2; i <= 2; i += 1) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.8), shojiMat);
    panel.position.set(i * 1.5, 1.7, -3.55);
    group.add(panel);
  }

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 1 }),
  );
  wall.position.set(0, 3, -4.2);
  group.add(wall);

  const lanternMap = makeLanternTexture();
  const lanternMat = new THREE.MeshStandardMaterial({
    map: lanternMap,
    emissive: 0xff9a3c,
    emissiveMap: lanternMap,
    emissiveIntensity: 1.4,
    roughness: 0.7,
  });
  const lanterns: THREE.PointLight[] = [];
  const lanternPos: Array<[number, number, number]> = [
    [-2.2, 3.3, -2.2],
    [2.2, 3.3, -2.2],
    [-2.6, 3.1, 1.4],
    [2.6, 3.1, 1.4],
  ];
  for (const [x, y, z] of lanternPos) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.38, 16), lanternMat);
    body.position.set(x, y, z);
    group.add(body);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12),
      new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6 }),
    );
    cap.position.set(x, y + 0.22, z);
    group.add(cap);
    const light = new THREE.PointLight(0xffb060, 6.5, 9, 2);
    light.position.set(x, y, z);
    group.add(light);
    lanterns.push(light);
  }

  const petalGeo = new THREE.SphereGeometry(0.035, 6, 4);
  petalGeo.scale(1.4, 0.25, 0.9);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffb7c5,
    roughness: 0.55,
    emissive: 0x4a1820,
    emissiveIntensity: 0.2,
    side: THREE.DoubleSide,
  });
  const petalCount = 140;
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const petalState = Array.from({ length: petalCount }, (_, i) => ({
    x: (hash11(i * 3.1) - 0.5) * 10,
    y: hash11(i * 7.7) * 5 + 0.4,
    z: (hash11(i * 5.3) - 0.5) * 10,
    s: 0.6 + hash11(i * 9.1) * 0.8,
    r: hash11(i * 2.2) * Math.PI,
    sp: 0.25 + hash11(i * 4.4) * 0.45,
  }));
  group.add(petals);

  const moteCount = 180;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    motePos[i * 3] = (hash11(i * 1.7) - 0.5) * 8;
    motePos[i * 3 + 1] = hash11(i * 2.9) * 4;
    motePos[i * 3 + 2] = (hash11(i * 3.3) - 0.5) * 8;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0xffe0b0,
      size: 0.025,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  group.add(motes);

  scene.add(group);
  scene.fog = new THREE.FogExp2(0x1a100c, 0.045);
  scene.background = new THREE.Color(0x120c0a);

  const dummy = new THREE.Object3D();
  const update = (time: number, dt: number): void => {
    for (let i = 0; i < petalCount; i += 1) {
      const p = petalState[i];
      p.y -= p.sp * dt * 0.55;
      p.x += Math.sin(time * 0.7 + i) * dt * 0.25;
      p.z += Math.cos(time * 0.5 + i * 0.3) * dt * 0.18;
      p.r += dt * 1.4;
      if (p.y < 0.05) {
        p.y = 4.6 + hash11(time + i) * 0.8;
        p.x = (hash11(i + time) - 0.5) * 10;
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.r, p.r * 0.6, p.r * 0.3);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    const attr = motes.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < moteCount; i += 1) {
      let y = attr.getY(i) + dt * 0.08;
      if (y > 4.2) y = 0.1;
      attr.setY(i, y);
      attr.setX(i, attr.getX(i) + Math.sin(time + i) * dt * 0.04);
    }
    attr.needsUpdate = true;

    for (let i = 0; i < lanterns.length; i += 1) {
      lanterns[i].intensity = 6.2 + Math.sin(time * 2.2 + i) * 0.45;
    }
  };

  return { group, petals, motes, update };
}

export function createLights(scene: THREE.Scene): THREE.DirectionalLight {
  const hemi = new THREE.HemisphereLight(0xffd7a8, 0x1a120e, 0.55);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffe6c8, 1.35);
  key.position.set(2.4, 5.2, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 18;
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.bias = -0.0008;
  key.shadow.radius = 3;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x8fb4ff, 0.28);
  fill.position.set(-3.5, 2.4, 2.2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xff8a3a, 1.8);
  rim.position.set(-0.4, 3.2, -4.2);
  scene.add(rim);

  const bounce = new THREE.PointLight(0xffc888, 1.4, 8, 2);
  bounce.position.set(0, 0.4, 1.5);
  scene.add(bounce);

  return key;
}
