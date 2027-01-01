import * as THREE from 'three';
import {
  createIndustrialFloorTexture,
  createIndustrialFloorRoughnessMap,
  createConcreteBlockTexture,
  createCorrugatedWallTexture,
  createContactShadowTexture,
  createRolledSteelMicroTexture,
  createRubberGripTexture
} from './textures.js';

export function createMaterials() {
  const steelMicroTex = createRolledSteelMicroTexture();
  const rubberGripTex = createRubberGripTexture();
  const floorRoughTex = createIndustrialFloorRoughnessMap();

  return {
    floor: new THREE.MeshStandardMaterial({
      map: createIndustrialFloorTexture(),
      roughnessMap: floorRoughTex,
      bumpMap: floorRoughTex,
      bumpScale: 0.008,
      roughness: 0.92,
      metalness: 0.06
    }),
    blockWall: new THREE.MeshStandardMaterial({
      map: createConcreteBlockTexture(),
      roughness: 0.90,
      metalness: 0.02
    }),
    upperWall: new THREE.MeshStandardMaterial({
      map: createCorrugatedWallTexture(),
      roughness: 0.56,
      metalness: 0.25
    }),
    roof: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85, side: THREE.DoubleSide }),
    steelBeam: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.40, metalness: 0.78 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.82 }),
    pedestal: new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.46, metalness: 0.62 }),
    craneYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.32, metalness: 0.42 }),
    viradorBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.56 }),
    motorYellow: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.42 }),
    rollerRubber: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.86,
      metalness: 0.08,
      bumpMap: rubberGripTex,
      bumpScale: 0.012
    }),
    virolaSteel: new THREE.MeshStandardMaterial({
      color: 0x8f9aa8,
      roughness: 0.48,
      metalness: 0.78,
      roughnessMap: steelMicroTex,
      bumpMap: steelMicroTex,
      bumpScale: 0.008,
      side: THREE.DoubleSide
    }),
    machinedBevel: new THREE.MeshStandardMaterial({
      color: 0xe8eef5,
      roughness: 0.18,
      metalness: 0.94,
      bumpMap: steelMicroTex,
      bumpScale: 0.0025
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.26,
      metalness: 0.92
    }),
    cableRubber: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.82,
      metalness: 0.05
    }),
    timber: new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.88, metalness: 0.02 }),
    walkway: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.58 }),
    safetyYellow: new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false }),
    walkwayGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84, metalness: 0.04 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xfefce8, toneMapped: false }),
    skylightGlow: new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.88, toneMapped: false }),
    slagMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.94, metalness: 0.12 }),
    fluxBag: new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.90, metalness: 0.02 }),
    ovenRed: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.45 }),
    gloveLeather: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.88, metalness: 0.04 }),
    doorLeaf: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.48 }),
    extRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.45 }),
    utBottle: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }),
    towerWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.25 }),
    towerActive: new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.35
    }),
    modelLongSeam: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      roughness: 0.30,
      metalness: 0.68
    }),
    modelActiveSeam: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.26,
      metalness: 0.60
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false
    })
  };
}
