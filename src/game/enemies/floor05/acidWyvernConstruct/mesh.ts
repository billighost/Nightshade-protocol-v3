import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { WyvernTextureSuite } from './textures';

export type WyvernPoseMode = 'hover' | 'barrage' | 'spit' | 'dive';

export interface AcidWyvernRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: WyvernPoseMode) => void;
  setHoverGroundDelta: (heightAboveFloor: number) => void;
  getTailStingerWorldPos: (index: 0 | 1, out: THREE.Vector3) => THREE.Vector3;
}

export function buildAcidWyvernConstructRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: WyvernTextureSuite
): AcidWyvernRigHandle {
  const root = new THREE.Group();
  root.name = `AcidWyvern_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const scaleArmorMat = mats.createFlashArmorMaterial(0x365054, 0.36, 0.42, 'chitin');
  scaleArmorMat.map = textures.scaleMap;
  const darkFrameMat = mats.createFlashArmorMaterial(0x1f2830, 0.56, 0.46, 'gladiator');
  const weakpointMat = mats.createWeakpointMaterial(0x84cc16, 0x22c55e);
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    map: textures.wingMembraneMap,
    color: 0xa3e635,
    emissive: 0x16a34a,
    emissiveIntensity: 1.25,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.25,
    metalness: 0.1,
  });
  ownedMats.push(scaleArmorMat, darkFrameMat, weakpointMat, wingMembraneMat);

  // Ground-projected contact shadow (adjusted dynamically by heightAboveFloor!)
  const shadow = createEnemyContactShadow(1.55, mats.shadowDisc);
  root.add(shadow);

  // Main Wyvern Body Pivot
  const body = new THREE.Group();
  body.position.set(0, 1.3, 0);
  root.add(body);

  // Sculpted Aerodynamic Wyvern Fuselage / Torso (oriented facing -Z!)
  const fuselage = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.78, rx: 0.18, rz: 0.16, squareness: 2.2 },
        { y: -0.22, rx: 0.36, rz: 0.32, squareness: 2.5 },
        { y: 0.34, rx: 0.44, rz: 0.4, squareness: 2.6, pinchFront: 0.05 },
        { y: 0.78, rx: 0.26, rz: 0.24, squareness: 2.3 },
      ],
      16
    ),
    scaleArmorMat
  );
  fuselage.rotation.x = -Math.PI * 0.46; // Streamlined forward pitch toward -Z
  fuselage.castShadow = true;
  body.add(fuselage);

  // Dorsal spine ridges
  for (let i = 0; i < 4; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.26, 6), mats.arenaBronze);
    ridge.position.set(0, 0.4 - i * 0.04, -0.35 + i * 0.26);
    ridge.rotation.x = 0.42;
    body.add(ridge);
  }

  // Glowing EMERALD CHEST VENOM-CORE (Weakpoint right on the front sternum!)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, -0.08, -0.44);
  body.add(weakpointAnchor);

  const coreCage = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), mats.arenaBronze);
  weakpointAnchor.add(coreCage);

  const venomCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), weakpointMat);
  weakpointAnchor.add(venomCore);

  // S-Curved Armored Draconic Neck + Horned Mechanical Wyvern Head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.18, -0.66);
  body.add(neckPivot);

  const neckSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.48, 4, 10), darkFrameMat);
  neckSeg.rotation.x = Math.PI * 0.36;
  neckSeg.position.set(0, 0.18, -0.22);
  neckSeg.castShadow = true;
  neckPivot.add(neckSeg);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.34, -0.46);
  neckPivot.add(headGroup);

  const upperSkull = new THREE.Mesh(createBeveledBox(0.32, 0.22, 0.56, 0.036), scaleArmorMat);
  upperSkull.position.set(0, 0.04, -0.2);
  upperSkull.castShadow = true;
  headGroup.add(upperSkull);

  const lowerJaw = new THREE.Group();
  lowerJaw.position.set(0, -0.06, -0.05);
  headGroup.add(lowerJaw);
  const jawMesh = new THREE.Mesh(createBeveledBox(0.24, 0.1, 0.44, 0.02), darkFrameMat);
  jawMesh.position.set(0, -0.02, -0.18);
  lowerJaw.add(jawMesh);

  // Sweeping Draconic Horns & Glowing Emerald Optics
  for (const sgn of [-1, 1] as const) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.56, 6), mats.arenaBronze);
    horn.position.set(sgn * 0.16, 0.16, 0.12);
    horn.rotation.set(1.22, 0, -sgn * 0.25);
    headGroup.add(horn);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.acidEmeraldGlow);
    eye.position.set(sgn * 0.145, 0.06, -0.34);
    headGroup.add(eye);
  }

  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, -0.02, -0.5);
  headGroup.add(mouthAnchor);

  // 4.8m ARTICULATED BLADED ENERGY-MEMBRANE WINGS (Left & Right)
  const buildWing = (side: -1 | 1) => {
    const rootPivot = new THREE.Group();
    rootPivot.position.set(side * 0.38, 0.24, -0.2);
    body.add(rootPivot);

    // Inner wing spar
    const innerSpar = new THREE.Mesh(createBeveledBox(1.18, 0.1, 0.16, 0.018), darkFrameMat);
    innerSpar.position.set(side * 0.56, 0.04, 0);
    innerSpar.castShadow = true;
    rootPivot.add(innerSpar);

    // Inner energy wing membrane
    const innerMemGeo = new THREE.PlaneGeometry(1.16, 0.88);
    innerMemGeo.rotateX(-Math.PI * 0.5);
    ownedGeos.push(innerMemGeo);
    const innerMem = new THREE.Mesh(innerMemGeo, wingMembraneMat);
    innerMem.position.set(side * 0.58, 0.01, 0.44);
    rootPivot.add(innerMem);

    // Outer wing elbow joint + bladed pinion feathers
    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 1.12, 0.04, -0.02);
    rootPivot.add(outerPivot);

    const outerSpar = new THREE.Mesh(createBeveledBox(1.15, 0.08, 0.12, 0.014), mats.arenaBronze);
    outerSpar.position.set(side * 0.54, 0, 0.06);
    outerSpar.rotation.y = -side * 0.14;
    outerSpar.castShadow = true;
    outerPivot.add(outerSpar);

    const outerMemGeo = new THREE.PlaneGeometry(1.18, 0.78);
    outerMemGeo.rotateX(-Math.PI * 0.5);
    ownedGeos.push(outerMemGeo);
    const outerMem = new THREE.Mesh(outerMemGeo, wingMembraneMat);
    outerMem.position.set(side * 0.56, 0, 0.46);
    outerPivot.add(outerMem);

    // 3 bladed metallic wing-tip pinions
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.58, 5), mats.crucibleSteel);
      feather.rotation.z = -side * (Math.PI * 0.42 + f * 0.16);
      feather.position.set(side * (0.72 + f * 0.2), 0, 0.18 + f * 0.24);
      outerPivot.add(feather);
    }

    return { rootPivot, outerPivot };
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);

  // Retracted Raptorial Talons hanging under belly
  const talons: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.26, -0.24, 0.06);
    body.add(leg);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), darkFrameMat);
    thigh.position.set(0, -0.18, 0.04);
    thigh.rotation.x = 0.35;
    leg.add(thigh);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24, 5), mats.crucibleSteel);
      claw.rotation.x = -Math.PI * 0.65;
      claw.position.set(c * 0.045, -0.44, -0.06);
      leg.add(claw);
    }
    talons.push(leg);
  }

  // TWIN BARBED ACID WHIP-TAILS (+Z, flanking left & right!)
  const buildAcidTail = (side: -1 | 1) => {
    const base = new THREE.Group();
    base.position.set(side * 0.24, -0.06, 0.66);
    body.add(base);

    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.62, 4, 10), darkFrameMat);
    seg1.rotation.x = Math.PI * 0.5;
    seg1.position.z = 0.34;
    base.add(seg1);

    const mid = new THREE.Group();
    mid.position.set(0, 0, 0.68);
    base.add(mid);

    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.62, 4, 10), scaleArmorMat);
    seg2.rotation.x = Math.PI * 0.5;
    seg2.position.z = 0.34;
    mid.add(seg2);

    const tip = new THREE.Group();
    tip.position.set(0, 0, 0.68);
    mid.add(tip);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.acidEmeraldGlow);
    bulb.position.z = 0.14;
    tip.add(bulb);

    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 6), mats.acidEmeraldGlow);
    stinger.rotation.x = Math.PI * 0.5;
    stinger.position.z = 0.38;
    tip.add(stinger);

    const stingerTip = new THREE.Object3D();
    stingerTip.position.set(0, 0, 0.58);
    tip.add(stingerTip);

    return { base, mid, tip, stingerTip };
  };

  const leftTail = buildAcidTail(-1);
  const rightTail = buildAcidTail(1);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(1.55, 0.96, 1.8));
  body.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.54, 0.44, 0.68));
  headHb.position.set(0, 0.04, -0.2);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.SphereGeometry(0.38, 10, 10),
    'chest_venom_core'
  );
  weakpointAnchor.add(wpHb);
  hitboxes.push(bodyHb, headHb, wpHb);

  let poseMode: WyvernPoseMode = 'hover';
  let groundDelta = 3.0;

  return {
    root,
    hitboxes,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [scaleArmorMat, darkFrameMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    setHoverGroundDelta(heightAboveFloor) {
      groundDelta = Math.max(0.1, heightAboveFloor);
    },
    getMuzzleWorldPos(out) {
      return mouthAnchor.getWorldPosition(out);
    },
    getTailStingerWorldPos(index, out) {
      return (index === 0 ? leftTail : rightTail).stingerTip.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const { elapsed, behavior, attackProgress, flinchTimer, staggerTimer, deadProgress, phase } = input;

      // Project contact shadow cleanly onto the floor slab beneath the hovering wyvern!
      shadow.position.y = -groundDelta + 0.025;
      shadow.scale.setScalar(Math.max(0.45, 1.15 - groundDelta * 0.1));

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        body.position.y = 1.3 - d * (groundDelta + 0.7);
        body.rotation.x = d * 0.45;
        body.rotation.z = d * 1.1;
        leftWing.rootPivot.rotation.z = -0.5 * d;
        rightWing.rootPivot.rotation.z = 0.5 * d;
        shadow.scale.setScalar(Math.max(0.3, 1 - d * 0.35));
        return;
      }

      const flapRate = phase === 2 ? 7.2 : 5.4;
      const flap = Math.sin(elapsed * flapRate);
      const outerLag = Math.sin(elapsed * flapRate - 0.65);

      body.position.y = 1.3 + Math.sin(elapsed * flapRate - 0.5) * 0.16;
      body.rotation.set(0, 0, Math.sin(elapsed * 1.8) * 0.06);
      neckPivot.rotation.set(0, 0, 0);
      lowerJaw.rotation.x = 0.08 + Math.sin(elapsed * 4.5) * 0.04;

      // Organic articulated wyvern wingbeat (inner + lagged outer pinion fold)
      leftWing.rootPivot.rotation.set(0.12, 0.14, flap * 0.58);
      leftWing.outerPivot.rotation.set(0, 0, outerLag * 0.52);
      rightWing.rootPivot.rotation.set(0.12, -0.14, -flap * 0.58);
      rightWing.outerPivot.rotation.set(0, 0, -outerLag * 0.52);

      // Twin barbed acid tails weaving menacingly like scorpion-wyvern whips
      leftTail.base.rotation.set(0.45 + Math.sin(elapsed * 4.0) * 0.16, -0.3 + Math.cos(elapsed * 3.2) * 0.18, 0);
      leftTail.mid.rotation.set(0.55, Math.sin(elapsed * 4.0 - 0.8) * 0.25, 0);
      rightTail.base.rotation.set(0.45 + Math.cos(elapsed * 4.0) * 0.16, 0.3 - Math.sin(elapsed * 3.2) * 0.18, 0);
      rightTail.mid.rotation.set(0.55, -Math.cos(elapsed * 4.0 - 0.8) * 0.25, 0);

      if (staggerTimer > 0) {
        // Crash-stagger: drops low with flailing wings, exposing chest core!
        body.position.y = 1.3 - Math.min(1.8, groundDelta * 0.55);
        body.rotation.x = -0.38;
        body.rotation.z = Math.sin(elapsed * 18) * 0.22;
        leftWing.rootPivot.rotation.z = 0.65;
        rightWing.rootPivot.rotation.z = -0.65;
      } else if (poseMode === 'barrage') {
        // Whip both barbed acid tails forward over shoulders to fire venom barrage!
        const whip = behavior === 'windup' ? attackProgress : 1 - attackProgress * 0.3;
        leftTail.base.rotation.set(1.35 * whip, -0.22, 0);
        leftTail.mid.rotation.set(1.15 * whip, 0, 0);
        rightTail.base.rotation.set(1.35 * whip, 0.22, 0);
        rightTail.mid.rotation.set(1.15 * whip, 0, 0);
      } else if (poseMode === 'spit') {
        const p = Math.min(1, attackProgress);
        neckPivot.rotation.x = behavior === 'windup' ? -0.45 * p : 0.3;
        lowerJaw.rotation.x = behavior === 'windup' ? 0.55 * p : 0.68;
      } else if (poseMode === 'dive') {
        body.rotation.x = 0.45;
        leftWing.rootPivot.rotation.set(0, 0.55, 0.22);
        rightWing.rootPivot.rotation.set(0, -0.55, -0.22);
        talons[0].rotation.x = -0.65;
        talons[1].rotation.x = -0.65;
      } else {
        talons[0].rotation.x = 0.15;
        talons[1].rotation.x = 0.15;
      }

      if (flinchTimer > 0) {
        body.rotation.x -= flinchTimer * 0.55;
        body.rotation.z += input.flinchDirX * flinchTimer * 0.45;
      }

      venomCore.rotation.y = elapsed * (phase === 2 ? 4.8 : 2.6);
      weakpointMat.emissiveIntensity = input.weakpointBroken
        ? 0.22
        : 2.3 + (phase === 2 ? 1.2 : 0) + Math.sin(elapsed * 9.0) * 0.55;
      wingMembraneMat.emissiveIntensity = phase === 2 ? 1.85 : 1.2;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}
