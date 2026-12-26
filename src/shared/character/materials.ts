import * as THREE from "three";

export type StickMaterials = {
  skin: THREE.MeshStandardMaterial;
  gi: THREE.MeshStandardMaterial;
  giDark: THREE.MeshStandardMaterial;
  belt: THREE.MeshStandardMaterial;
  headband: THREE.MeshStandardMaterial;
  ribbon: THREE.MeshStandardMaterial;
  eye: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
};

export function createMaterials(): StickMaterials {
  return {
    skin: new THREE.MeshStandardMaterial({
      color: 0x1a1412,
      roughness: 0.42,
      metalness: 0.08,
    }),
    gi: new THREE.MeshStandardMaterial({
      color: 0xf3eee4,
      roughness: 0.78,
      metalness: 0.02,
    }),
    giDark: new THREE.MeshStandardMaterial({
      color: 0xe4dccb,
      roughness: 0.82,
      metalness: 0.02,
    }),
    belt: new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.55,
      metalness: 0.12,
    }),
    headband: new THREE.MeshStandardMaterial({
      color: 0xc81e2a,
      roughness: 0.62,
      metalness: 0.04,
    }),
    ribbon: new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.7,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    eye: new THREE.MeshStandardMaterial({
      color: 0xfff8ee,
      roughness: 0.25,
      metalness: 0.05,
      emissive: 0xfff1d2,
      emissiveIntensity: 0.85,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x8a5a32,
      roughness: 0.7,
      metalness: 0.04,
    }),
  };
}
