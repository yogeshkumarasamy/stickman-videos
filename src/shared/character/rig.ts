import * as THREE from "three";
import { BONE_NAMES, type BoneName } from "../types";
import { createMaterials, type StickMaterials } from "./materials";

export type StickRig = {
  root: THREE.Group;
  bones: Record<BoneName, THREE.Bone>;
  boneList: THREE.Bone[];
  skeleton: THREE.Skeleton;
  materials: StickMaterials;
  sockets: {
    fistL: THREE.Object3D;
    fistR: THREE.Object3D;
    footL: THREE.Object3D;
    footR: THREE.Object3D;
    hip: THREE.Object3D;
    head: THREE.Object3D;
    chest: THREE.Object3D;
  };
};

const LIMB = {
  thigh: 0.4,
  shin: 0.38,
  foot: 0.16,
  upperArm: 0.28,
  forearm: 0.25,
  hand: 0.11,
};

function bone(name: BoneName, x: number, y: number, z: number): THREE.Bone {
  const b = new THREE.Bone();
  b.name = name;
  b.position.set(x, y, z);
  return b;
}

function capsule(
  radius: number,
  length: number,
  material: THREE.Material,
  y: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 6, 12),
    material,
  );
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sphere(radius: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createStickRig(): StickRig {
  const materials = createMaterials();
  const root = new THREE.Group();
  root.name = "stickman";

  const hips = bone("hips", 0, 0.92, 0);
  const spine = bone("spine", 0, 0.12, 0);
  const chest = bone("chest", 0, 0.16, 0);
  const neck = bone("neck", 0, 0.13, 0);
  const head = bone("head", 0, 0.12, 0);

  const clavicleL = bone("clavicleL", 0.08, 0.1, 0);
  const upperArmL = bone("upperArmL", 0.12, 0, 0);
  const forearmL = bone("forearmL", 0, -LIMB.upperArm, 0);
  const handL = bone("handL", 0, -LIMB.forearm, 0);

  const clavicleR = bone("clavicleR", -0.08, 0.1, 0);
  const upperArmR = bone("upperArmR", -0.12, 0, 0);
  const forearmR = bone("forearmR", 0, -LIMB.upperArm, 0);
  const handR = bone("handR", 0, -LIMB.forearm, 0);

  const thighL = bone("thighL", 0.09, -0.04, 0);
  const shinL = bone("shinL", 0, -LIMB.thigh, 0);
  const footL = bone("footL", 0, -LIMB.shin, 0);

  const thighR = bone("thighR", -0.09, -0.04, 0);
  const shinR = bone("shinR", 0, -LIMB.thigh, 0);
  const footR = bone("footR", 0, -LIMB.shin, 0);

  hips.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);
  chest.add(clavicleL, clavicleR);
  clavicleL.add(upperArmL);
  upperArmL.add(forearmL);
  forearmL.add(handL);
  clavicleR.add(upperArmR);
  upperArmR.add(forearmR);
  forearmR.add(handR);
  hips.add(thighL, thighR);
  thighL.add(shinL);
  shinL.add(footL);
  thighR.add(shinR);
  shinR.add(footR);

  const bones = {
    hips,
    spine,
    chest,
    neck,
    head,
    clavicleL,
    upperArmL,
    forearmL,
    handL,
    clavicleR,
    upperArmR,
    forearmR,
    handR,
    thighL,
    shinL,
    footL,
    thighR,
    shinR,
    footR,
  } satisfies Record<BoneName, THREE.Bone>;

  const boneList = BONE_NAMES.map((name) => bones[name]);
  const skeleton = new THREE.Skeleton(boneList);

  root.add(hips);

  // Core stickman volumes for 3D depth.
  hips.add(sphere(0.09, materials.skin));
  spine.add(capsule(0.055, 0.14, materials.skin, 0.06));
  chest.add(capsule(0.07, 0.18, materials.skin, 0.04));
  neck.add(capsule(0.035, 0.1, materials.skin, 0.05));

  const headMesh = sphere(0.125, materials.skin);
  headMesh.position.y = 0.1;
  head.add(headMesh);
  const eyeL = sphere(0.028, materials.eye);
  eyeL.position.set(0.045, 0.13, 0.112);
  const eyeR = sphere(0.028, materials.eye);
  eyeR.position.set(-0.045, 0.13, 0.112);
  const brow = box(0.09, 0.012, 0.02, materials.skin);
  brow.position.set(0, 0.165, 0.11);
  head.add(eyeL, eyeR, brow);

  upperArmL.add(capsule(0.038, LIMB.upperArm, materials.skin, -LIMB.upperArm / 2));
  forearmL.add(capsule(0.032, LIMB.forearm, materials.skin, -LIMB.forearm / 2));
  handL.add(capsule(0.03, LIMB.hand, materials.skin, -LIMB.hand / 2));
  upperArmR.add(capsule(0.038, LIMB.upperArm, materials.skin, -LIMB.upperArm / 2));
  forearmR.add(capsule(0.032, LIMB.forearm, materials.skin, -LIMB.forearm / 2));
  handR.add(capsule(0.03, LIMB.hand, materials.skin, -LIMB.hand / 2));

  thighL.add(capsule(0.05, LIMB.thigh, materials.skin, -LIMB.thigh / 2));
  shinL.add(capsule(0.042, LIMB.shin, materials.skin, -LIMB.shin / 2));
  footL.add(capsule(0.038, LIMB.foot, materials.skin, -0.02));
  thighR.add(capsule(0.05, LIMB.thigh, materials.skin, -LIMB.thigh / 2));
  shinR.add(capsule(0.042, LIMB.shin, materials.skin, -LIMB.shin / 2));
  footR.add(capsule(0.038, LIMB.foot, materials.skin, -0.02));

  for (const joint of [
    clavicleL,
    clavicleR,
    upperArmL,
    upperArmR,
    forearmL,
    forearmR,
    thighL,
    thighR,
    shinL,
    shinR,
  ]) {
    joint.add(sphere(0.046, materials.skin));
  }

  attachGi(bones, materials);
  attachBelt(hips, materials);
  attachHeadband(head, materials);

  const fistL = new THREE.Object3D();
  fistL.position.set(0, -LIMB.hand, 0);
  handL.add(fistL);
  const fistR = new THREE.Object3D();
  fistR.position.set(0, -LIMB.hand, 0);
  handR.add(fistR);
  const footTipL = new THREE.Object3D();
  footTipL.position.set(0, -0.04, 0.1);
  footL.add(footTipL);
  const footTipR = new THREE.Object3D();
  footTipR.position.set(0, -0.04, 0.1);
  footR.add(footTipR);

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    bones,
    boneList,
    skeleton,
    materials,
    sockets: {
      fistL,
      fistR,
      footL: footTipL,
      footR: footTipR,
      hip: hips,
      head,
      chest,
    },
  };
}

function attachGi(bones: Record<BoneName, THREE.Bone>, materials: StickMaterials): void {
  const jacket = new THREE.Group();
  jacket.name = "gi-jacket";
  const torso = capsule(0.11, 0.38, materials.gi, 0.02);
  torso.scale.set(1.15, 1, 0.92);
  jacket.add(torso);

  const skirt = capsule(0.13, 0.2, materials.giDark, -0.16);
  skirt.scale.set(1.2, 1, 0.95);
  jacket.add(skirt);

  const lapelL = box(0.07, 0.28, 0.02, materials.giDark);
  lapelL.position.set(0.045, 0.06, 0.1);
  lapelL.rotation.z = 0.28;
  lapelL.rotation.y = -0.18;
  const lapelR = box(0.07, 0.28, 0.02, materials.gi);
  lapelR.position.set(-0.045, 0.06, 0.105);
  lapelR.rotation.z = -0.28;
  lapelR.rotation.y = 0.18;
  jacket.add(lapelL, lapelR);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.016, 8, 18, Math.PI),
    materials.giDark,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.16, 0.02);
  jacket.add(collar);
  bones.chest.add(jacket);

  bones.upperArmL.add(capsule(0.058, LIMB.upperArm + 0.02, materials.gi, -LIMB.upperArm / 2));
  bones.upperArmR.add(capsule(0.058, LIMB.upperArm + 0.02, materials.gi, -LIMB.upperArm / 2));
  bones.forearmL.add(capsule(0.05, LIMB.forearm * 0.72, materials.gi, -LIMB.forearm * 0.32));
  bones.forearmR.add(capsule(0.05, LIMB.forearm * 0.72, materials.gi, -LIMB.forearm * 0.32));

  bones.thighL.add(capsule(0.068, LIMB.thigh + 0.02, materials.gi, -LIMB.thigh / 2));
  bones.thighR.add(capsule(0.068, LIMB.thigh + 0.02, materials.gi, -LIMB.thigh / 2));
  bones.shinL.add(capsule(0.058, LIMB.shin * 0.92, materials.gi, -LIMB.shin * 0.46));
  bones.shinR.add(capsule(0.058, LIMB.shin * 0.92, materials.gi, -LIMB.shin * 0.46));

  const hipWrap = capsule(0.14, 0.16, materials.giDark, -0.02);
  hipWrap.scale.set(1.15, 1, 0.95);
  bones.hips.add(hipWrap);
}

function attachBelt(hips: THREE.Bone, materials: StickMaterials): void {
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 10, 24), materials.belt);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.02;
  belt.castShadow = true;
  hips.add(belt);

  const knot = box(0.07, 0.05, 0.05, materials.belt);
  knot.position.set(0, 0.01, 0.145);
  hips.add(knot);
}

function attachHeadband(head: THREE.Bone, materials: StickMaterials): void {
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.016, 8, 24), materials.headband);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.12;
  head.add(band);

  const knot = sphere(0.028, materials.headband);
  knot.position.set(0, 0.12, -0.13);
  head.add(knot);
}

export const LIMB_LENGTHS = LIMB;
