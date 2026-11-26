import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { BruteTextureSuite } from './textures';

export type BrutePoseMode = 'march' | 'rush_windup' | 'rush_charge' | 'slam' | 'flak' | 'bash';

export interface ShieldChariotBruteRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: BrutePoseMode) => void;
  setBoosterFlame: (intensity: number) => void;
}

function buildJuggernautLeg(
  side: -1 | 1,
  armorMat: THREE.Material,
  bronzeMat: THREE.Material,
  jointMat: THREE.Material
) {
  const hip = new THREE.Group();

  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.145, rz: 0.155, squareness: 2.5 },
        { y: -0.24, rx: 0.14, rz: 0.15, squareness: 2.6 },
        { y: -0.46, rx: 0.11, rz: 0.118, squareness: 2.4 },
      ],
      14
    ),
    armorMat
  );
  thigh.castShadow = true;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.set(0, -0.46, 0);
  hip.add(knee);

  const kneeCap = new THREE.Mesh(createBeveledBox(0.18, 0.18, 0.11, 0.022), bronzeMat);
  kneeCap.position.set(0, 0.02, -0.12);
  kneeCap.castShadow = true;
  knee.add(kneeCap);

  const shin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.115, rz: 0.125, squareness: 2.5 },
        { y: -0.22, rx: 0.135, rz: 0.145, squareness: 2.7, pinchFront: 0.03 },
        { y: -0.48, rx: 0.12, rz: 0.13, squareness: 2.6 },
      ],
      14
    ),
    armorMat
  );
  shin.castShadow = true;
  knee.add(shin);

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.48, 0);
  knee.add(ankle);

  const stompBoot = new THREE.Mesh(createBeveledBox(0.22, 0.11, 0.36, 0.02), jointMat);
  stompBoot.position.set(side * 0.01, -0.055, -0.05);
  stompBoot.castShadow = true;
  ankle.add(stompBoot);

  return { hip, knee, ankle };
}

export function buildShieldChariotBruteRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: BruteTextureSuite
): ShieldChariotBruteRigHandle {
  const root = new THREE.Group();
  root.name = `ShieldChariotBrute_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const heavyIronMat = mats.createFlashArmorMaterial(0x4b5362, 0.62, 0.44, 'gladiator');
  const crimsonMat = mats.createFlashArmorMaterial(0x9a1c28, 0.36, 0.46, 'gladiator');
  const prowPlateMat = new THREE.MeshStandardMaterial({
    map: textures.prowMap,
    metalness: 0.58,
    roughness: 0.42,
  });
  const weakpointMat = mats.createWeakpointMaterial(0xfb923c, 0xf97316);
  const boosterGlowMat = mats.createWeakpointMaterial(0xfef08a, 0xf97316);
  ownedMats.push(heavyIronMat, crimsonMat, prowPlateMat, weakpointMat, boosterGlowMat);

  const shadow = createEnemyContactShadow(1.06, mats.shadowDisc);
  root.add(shadow);

  // Heavy pelvis at y = 1.05m (0.46 + 0.48 + 0.11 = 1.05m -> boots flush!)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.05, 0);
  root.add(pelvis);

  const hipBlock = new THREE.Mesh(createBeveledBox(0.62, 0.24, 0.46, 0.036), heavyIronMat);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  const leftLeg = buildJuggernautLeg(-1, heavyIronMat, mats.arenaBronze, mats.gunmetalJoint);
  leftLeg.hip.position.set(-0.22, 0, 0);
  pelvis.add(leftLeg.hip);

  const rightLeg = buildJuggernautLeg(1, heavyIronMat, mats.arenaBronze, mats.gunmetalJoint);
  rightLeg.hip.position.set(0.22, 0, 0);
  pelvis.add(rightLeg.hip);

  // Massive Hulking Barrel Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.16, 0);
  pelvis.add(torso);

  const chest = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.28, rz: 0.23, squareness: 2.5 },
        { y: 0.28, rx: 0.38, rz: 0.3, squareness: 2.7, pinchFront: 0.04 },
        { y: 0.62, rx: 0.44, rz: 0.32, squareness: 2.8, pinchFront: 0.05 },
        { y: 0.82, rx: 0.36, rz: 0.25, squareness: 2.5 },
      ],
      18
    ),
    heavyIronMat
  );
  chest.castShadow = true;
  torso.add(chest);

  // Crimson Minotaur Breastplate Collar
  const collar = new THREE.Mesh(createBeveledBox(0.64, 0.26, 0.16, 0.028), crimsonMat);
  collar.position.set(0, 0.6, -0.28);
  collar.castShadow = true;
  torso.add(collar);

  // Glowing DORSAL CHARIOT BOOSTER REACTOR (Weakpoint on Back +Z)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.56, 0.38);
  torso.add(weakpointAnchor);

  const reactorHousing = new THREE.Mesh(createBeveledBox(0.46, 0.44, 0.26, 0.032), mats.arenaObsidianSteel);
  reactorHousing.castShadow = true;
  weakpointAnchor.add(reactorHousing);

  const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 14), weakpointMat);
  reactorCore.position.set(0, 0, 0.12);
  weakpointAnchor.add(reactorCore);

  // Twin side booster thruster cones
  const flames: THREE.Mesh[] = [];
  for (const bx of [-0.22, 0.22]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.22, 10), mats.gunmetalJoint);
    nozzle.rotation.x = Math.PI * 0.42;
    nozzle.position.set(bx, -0.06, 0.18);
    weakpointAnchor.add(nozzle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 8), boosterGlowMat);
    flame.rotation.x = Math.PI * 0.42;
    flame.position.set(bx, -0.14, 0.44);
    flame.visible = false;
    weakpointAnchor.add(flame);
    flames.push(flame);
  }

  // Horned Minotaur Gladiator Helm
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, -0.08);
  torso.add(headGroup);

  const helm = new THREE.Mesh(createBeveledBox(0.32, 0.34, 0.34, 0.04), mats.arenaObsidianSteel);
  helm.position.set(0, 0.14, 0);
  helm.castShadow = true;
  headGroup.add(helm);

  const visor = new THREE.Mesh(createBeveledBox(0.24, 0.055, 0.05, 0.008), mats.moltenCrimsonGlow);
  visor.position.set(0, 0.16, -0.165);
  headGroup.add(visor);

  // Sweeping Curved Bronze Minotaur Bull Horns!
  for (const sgn of [-1, 1] as const) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 8), mats.arenaBronze);
    hornBase.position.set(sgn * 0.22, 0.26, -0.04);
    hornBase.rotation.set(0.38, 0, -sgn * 0.92);
    hornBase.castShadow = true;
    headGroup.add(hornBase);

    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.28, 8), mats.crucibleSteel);
    hornTip.position.set(sgn * 0.35, 0.39, -0.18);
    hornTip.rotation.set(-0.62, 0, -sgn * 0.28);
    hornTip.castShadow = true;
    headGroup.add(hornTip);
  }

  // Left Arm + MASSIVE V-PROW CHARIOT RAM SHIELD
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.52, 0.68, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(createBeveledBox(0.28, 0.28, 0.34, 0.036), crimsonMat);
  lPauldron.castShadow = true;
  leftShoulder.add(lPauldron);

  const lArm = new THREE.Mesh(createBeveledBox(0.18, 0.56, 0.2, 0.025), heavyIronMat);
  lArm.position.set(0, -0.32, -0.06);
  leftShoulder.add(lArm);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0.06, -0.38, -0.34);
  leftShoulder.add(shieldGroup);

  // Sculpted V-shaped Armored Chariot Prow Ram
  const prowLeft = new THREE.Mesh(createBeveledBox(0.56, 1.48, 0.12, 0.02), prowPlateMat);
  prowLeft.position.set(-0.22, 0, -0.08);
  prowLeft.rotation.y = 0.36;
  prowLeft.castShadow = true;
  shieldGroup.add(prowLeft);

  const prowRight = new THREE.Mesh(createBeveledBox(0.56, 1.48, 0.12, 0.02), prowPlateMat);
  prowRight.position.set(0.22, 0, -0.08);
  prowRight.rotation.y = -0.36;
  prowRight.castShadow = true;
  shieldGroup.add(prowRight);

  // Glowing molten prow keel edge + Twin steel ram tusks
  const prowKeel = new THREE.Mesh(createBeveledBox(0.09, 1.52, 0.14, 0.018), mats.plasmaGoldGlow);
  prowKeel.position.set(0, 0, -0.2);
  shieldGroup.add(prowKeel);

  for (const tx of [-0.26, 0.26]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.36, 6), mats.crucibleSteel);
    tusk.rotation.x = -Math.PI * 0.5;
    tusk.position.set(tx, -0.45, -0.28);
    shieldGroup.add(tusk);
  }

  const prowEnergyBarrier = new THREE.Mesh(
    createBeveledBox(1.18, 1.64, 0.05, 0.012),
    mats.gladiatorAegisShield
  );
  prowEnergyBarrier.position.set(0, 0, -0.24);
  shieldGroup.add(prowEnergyBarrier);

  // Right Arm + HEAVY ROTARY SHRAPNEL FLAK-CANNON
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.52, 0.68, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(createBeveledBox(0.28, 0.28, 0.34, 0.036), mats.arenaBronze);
  rPauldron.castShadow = true;
  rightShoulder.add(rPauldron);

  const rArm = new THREE.Mesh(createBeveledBox(0.18, 0.44, 0.2, 0.024), heavyIronMat);
  rArm.position.set(0, -0.26, 0);
  rightShoulder.add(rArm);

  const cannonGroup = new THREE.Group();
  cannonGroup.position.set(0.04, -0.46, -0.18);
  rightShoulder.add(cannonGroup);

  const cannonBody = new THREE.Mesh(createBeveledBox(0.24, 0.24, 0.72, 0.026), mats.arenaObsidianSteel);
  cannonBody.position.set(0, 0, -0.22);
  cannonBody.castShadow = true;
  cannonGroup.add(cannonBody);

  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0, -0.66);
  cannonGroup.add(barrelCluster);
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * Math.PI * 2;
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.48, 8), mats.gunmetalJoint);
    brl.rotation.x = Math.PI * 0.5;
    brl.position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0);
    barrelCluster.add(brl);
  }

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0, -0.92);
  cannonGroup.add(muzzleAnchor);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(0.95, 1.72, 0.78));
  bodyHb.position.set(0, 0.35, 0);
  pelvis.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.46, 0.44, 0.44));
  headHb.position.set(0, 0.16, 0);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.BoxGeometry(0.58, 0.56, 0.44),
    'dorsal_booster'
  );
  wpHb.position.set(0, 0, 0.14);
  weakpointAnchor.add(wpHb);

  const shieldHb = createEnemyHitboxMesh(enemyId, 'shield', new THREE.BoxGeometry(1.18, 1.66, 0.32));
  shieldHb.position.set(0, 0, -0.14);
  shieldGroup.add(shieldHb);
  hitboxes.push(bodyHb, headHb, wpHb, shieldHb);

  let poseMode: BrutePoseMode = 'march';
  let boosterFlame = 0;

  return {
    root,
    hitboxes,
    shieldGroup,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [heavyIronMat, crimsonMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    setBoosterFlame(intensity) {
      boosterFlame = intensity;
    },
    getMuzzleWorldPos(out) {
      return muzzleAnchor.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const { elapsed, behavior, speedRatio, attackProgress, flinchTimer, staggerTimer, deadProgress, shieldActive } =
        input;

      shieldGroup.visible = shieldActive && behavior !== 'dead';

      for (const f of flames) {
        f.visible = boosterFlame > 0.1 && behavior !== 'dead';
        if (f.visible) {
          const pulse = 0.8 + Math.sin(elapsed * 32) * 0.25;
          f.scale.set(1, boosterFlame * pulse, 1);
        }
      }

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        pelvis.position.y = 1.05 - d * 0.84;
        pelvis.rotation.x = d * 1.48;
        shadow.scale.setScalar(Math.max(0.25, 1 - d * 0.35));
        return;
      }

      pelvis.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      const spd = Math.min(1.8, speedRatio);
      const stride = elapsed * (4.6 + spd * 3.4);
      const swing = Math.sin(stride) * 0.48 * Math.min(1.2, spd);
      pelvis.position.y = 1.05 + Math.abs(Math.cos(stride)) * 0.06 * Math.min(1.2, spd);
      leftLeg.hip.rotation.x = swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(stride) * 0.55 * Math.min(1.2, spd));
      rightLeg.hip.rotation.x = -swing;
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(stride) * 0.55 * Math.min(1.2, spd));

      // Default Siege Guard stance
      leftShoulder.rotation.set(0.32, 0.45, 0.08);
      rightShoulder.rotation.set(0.45, -0.08, -0.08);
      barrelCluster.rotation.z = elapsed * (poseMode === 'flak' ? 18 : 2.5);

      if (staggerTimer > 0) {
        torso.rotation.x = 0.46;
        torso.rotation.z = Math.sin(elapsed * 16) * 0.1;
        leftShoulder.rotation.set(-0.35, -0.45, 0.55); // Drops shield wide open!
        rightShoulder.rotation.set(-0.2, 0, -0.45);
      } else if (poseMode === 'rush_windup') {
        const p = Math.min(1, attackProgress);
        pelvis.position.y = 1.05 - p * 0.14;
        torso.rotation.x = 0.32 * p;
        leftShoulder.rotation.set(0.55, 0.65, -0.1);
        headGroup.rotation.x = 0.25 * p;
      } else if (poseMode === 'rush_charge') {
        torso.rotation.x = 0.44;
        leftShoulder.rotation.set(0.65, 0.72, -0.14);
        rightShoulder.rotation.set(-0.35, 0, -0.15);
      } else if (poseMode === 'slam') {
        const p = Math.min(1, attackProgress);
        if (behavior === 'windup') {
          torso.rotation.x = -0.28 * p;
          leftShoulder.rotation.set(1.65 * p, 0.3, 0.12);
        } else {
          torso.rotation.x = 0.42;
          leftShoulder.rotation.set(0.15 - p * 0.3, 0.4, 0.05);
        }
      } else if (poseMode === 'bash') {
        const p = Math.min(1, attackProgress);
        torso.rotation.y = behavior === 'windup' ? -0.45 * p : 0.55;
        leftShoulder.rotation.set(0.75, behavior === 'windup' ? 0.1 : 0.85, 0);
      } else if (poseMode === 'flak') {
        torso.rotation.y = -0.22;
        rightShoulder.rotation.set(1.18, 0.12, -0.05);
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 0.7;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.5;
      }

      weakpointMat.emissiveIntensity = input.weakpointBroken
        ? 0.2
        : 2.1 + boosterFlame * 1.6 + Math.sin(elapsed * 8.0) * 0.5;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}
