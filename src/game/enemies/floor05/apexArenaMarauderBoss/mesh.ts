import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { MarauderTextureSuite } from './textures';

export type MarauderPoseMode =
  | 'stalk'
  | 'parry_guard'
  | 'dash_cleave1'
  | 'dash_cleave2'
  | 'shotgun'
  | 'axe_wave'
  | 'leap_crouch'
  | 'leap_air'
  | 'cataclysm_slam'
  | 'salvo';

export interface ApexArenaMarauderRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: MarauderPoseMode) => void;
  setAxeCharge: (charge: number) => void;
  getAxeTipWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  getShotgunMuzzleWorldPos: (out: THREE.Vector3) => THREE.Vector3;
}

function buildWarlordLeg(
  side: -1 | 1,
  sovereignMat: THREE.Material,
  bronzeMat: THREE.Material,
  undersuitMat: THREE.Material
) {
  const hip = new THREE.Group();

  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.155, rz: 0.165, squareness: 2.5 },
        { y: -0.28, rx: 0.145, rz: 0.155, squareness: 2.6 },
        { y: -0.56, rx: 0.11, rz: 0.12, squareness: 2.4 },
      ],
      16
    ),
    undersuitMat
  );
  thigh.castShadow = true;
  hip.add(thigh);

  const thighPlate = new THREE.Mesh(createBeveledBox(0.12, 0.42, 0.24, 0.024), sovereignMat);
  thighPlate.position.set(side * 0.11, -0.26, -0.02);
  thighPlate.castShadow = true;
  hip.add(thighPlate);

  const knee = new THREE.Group();
  knee.position.set(0, -0.56, 0);
  hip.add(knee);

  const kneeCrest = new THREE.Mesh(createBeveledBox(0.18, 0.2, 0.12, 0.024), bronzeMat);
  kneeCrest.position.set(0, 0.02, -0.13);
  kneeCrest.castShadow = true;
  knee.add(kneeCrest);

  const shin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.115, rz: 0.125, squareness: 2.5 },
        { y: -0.28, rx: 0.138, rz: 0.155, squareness: 2.7, pinchFront: 0.036 },
        { y: -0.58, rx: 0.115, rz: 0.128, squareness: 2.5 },
      ],
      16
    ),
    sovereignMat
  );
  shin.castShadow = true;
  knee.add(shin);

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.58, 0);
  knee.add(ankle);

  const greaveBoot = new THREE.Mesh(createBeveledBox(0.24, 0.12, 0.42, 0.022), bronzeMat);
  greaveBoot.position.set(0, -0.06, -0.06);
  greaveBoot.castShadow = true;
  ankle.add(greaveBoot);

  return { hip, knee, ankle };
}

function buildArgentWarAxe(
  bronzeMat: THREE.Material,
  darkMat: THREE.Material,
  energyMat: THREE.Material,
  ownedGeos: THREE.BufferGeometry[]
): { axeGroup: THREE.Group; tipAnchor: THREE.Object3D } {
  const axeGroup = new THREE.Group();

  // 2.45m War-Axe Haft pointing cleanly forward along -Z
  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 2.35, 12), darkMat);
  haft.rotation.x = Math.PI * 0.5;
  haft.position.z = -0.55;
  haft.castShadow = true;
  axeGroup.add(haft);

  // Bronze pommel spike & ornate collar
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.24, 8), bronzeMat);
  pommel.rotation.x = Math.PI * 0.5;
  pommel.position.z = 0.72;
  axeGroup.add(pommel);

  const headCollar = new THREE.Mesh(createBeveledBox(0.16, 0.22, 0.34, 0.022), bronzeMat);
  headCollar.position.set(0, 0, -1.56);
  axeGroup.add(headCollar);

  // Twin sweeping crescent Crimson Argent Energy Axe-Blades (upper & lower symmetrical war-axe!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.08);
  bladeShape.quadraticCurveTo(0.32, 0.56, 0.68, 0.48);
  bladeShape.quadraticCurveTo(0.46, 0.22, 0.42, 0.04);
  bladeShape.lineTo(0.42, -0.04);
  bladeShape.quadraticCurveTo(0.46, -0.22, 0.68, -0.48);
  bladeShape.quadraticCurveTo(0.32, -0.56, 0, -0.08);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.018);
  bladeGeo.rotateY(Math.PI * 0.5);
  ownedGeos.push(bladeGeo);

  const bladeMesh = new THREE.Mesh(bladeGeo, energyMat);
  bladeMesh.position.set(0, 0, -1.32);
  axeGroup.add(bladeMesh);

  // Central spear-point finial crowning the War-Axe
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.44, 6), energyMat);
  finial.rotation.x = -Math.PI * 0.5;
  finial.position.z = -1.96;
  axeGroup.add(finial);

  const tipAnchor = new THREE.Object3D();
  tipAnchor.position.set(0, 0, -2.18);
  axeGroup.add(tipAnchor);

  return { axeGroup, tipAnchor };
}

export function buildApexArenaMarauderBossRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: MarauderTextureSuite
): ApexArenaMarauderRigHandle {
  const root = new THREE.Group();
  root.name = `ApexArenaMarauder_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const sovereignMat = mats.createFlashArmorMaterial(0x303542, 0.64, 0.38, 'gladiator');
  sovereignMat.map = textures.sovereignArmorMap;
  const bronzeMat = mats.createFlashArmorMaterial(0xd89f44, 0.78, 0.3, 'gladiator');
  const mantleMat = new THREE.MeshLambertMaterial({
    map: textures.mantleMap,
    side: THREE.DoubleSide,
  });
  const weakpointMat = mats.createWeakpointMaterial(0xfef08a, 0xff4518);
  const axeEnergyMat = mats.createWeakpointMaterial(0xff4d3b, 0xdc2626);
  const aegisMat = new THREE.MeshPhysicalMaterial({
    color: 0xff3b2f,
    emissive: 0xdc2626,
    emissiveIntensity: 1.35,
    transparent: true,
    opacity: 0.48,
    roughness: 0.14,
    metalness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  ownedMats.push(sovereignMat, bronzeMat, mantleMat, weakpointMat, axeEnergyMat, aegisMat);

  const shadow = createEnemyContactShadow(1.38, mats.shadowDisc);
  root.add(shadow);

  // Pelvis at y = 1.26m (0.56 + 0.58 + 0.12 = 1.26m -> greave boots flush on pit floor!)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.26, 0);
  root.add(pelvis);

  const waist = new THREE.Mesh(createBeveledBox(0.64, 0.28, 0.48, 0.036), sovereignMat);
  waist.castShadow = true;
  pelvis.add(waist);

  const beltBuckle = new THREE.Mesh(createBeveledBox(0.24, 0.18, 0.08, 0.018), bronzeMat);
  beltBuckle.position.set(0, 0.02, -0.25);
  pelvis.add(beltBuckle);

  // Front & side armored gladiator tassets
  for (let i = -2; i <= 2; i++) {
    const tasset = new THREE.Mesh(createBeveledBox(0.11, 0.42, 0.04, 0.01), sovereignMat);
    tasset.position.set(i * 0.125, -0.22, -0.22);
    tasset.rotation.x = -0.1;
    tasset.castShadow = true;
    pelvis.add(tasset);
  }

  const leftLeg = buildWarlordLeg(-1, sovereignMat, bronzeMat, mats.gladiatorUndersuit);
  leftLeg.hip.position.set(-0.24, 0, 0);
  pelvis.add(leftLeg.hip);

  const rightLeg = buildWarlordLeg(1, sovereignMat, bronzeMat, mats.gladiatorUndersuit);
  rightLeg.hip.position.set(0.24, 0, 0);
  pelvis.add(rightLeg.hip);

  // Monumental Imperial Gladiator Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.2, 0);
  pelvis.add(torso);

  const chest = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.29, rz: 0.24, squareness: 2.5 },
        { y: 0.34, rx: 0.42, rz: 0.32, squareness: 2.7, pinchFront: 0.05 },
        { y: 0.78, rx: 0.5, rz: 0.36, squareness: 2.85, pinchFront: 0.06 },
        { y: 1.02, rx: 0.4, rz: 0.28, squareness: 2.5 },
      ],
      18
    ),
    sovereignMat
  );
  chest.castShadow = true;
  torso.add(chest);

  // Sweeping Matte Crimson & Gold War-Mantle Cape hanging off the back shoulders (+Z)
  const mantlePivot = new THREE.Group();
  mantlePivot.position.set(0, 0.94, 0.3);
  torso.add(mantlePivot);
  const mantleGeo = new THREE.PlaneGeometry(1.16, 1.85, 6, 8);
  mantleGeo.translate(0, -0.92, 0.06);
  ownedGeos.push(mantleGeo);
  const mantleMesh = new THREE.Mesh(mantleGeo, mantleMat);
  mantleMesh.rotation.x = 0.16;
  mantlePivot.add(mantleMesh);

  // Venting CHEST APEX CORE Weakpoint with Hinged Bronze Ribs!
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.62, -0.36);
  torso.add(weakpointAnchor);

  const coreBezel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.044, 8, 20), bronzeMat);
  weakpointAnchor.add(coreBezel);

  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), weakpointMat);
  weakpointAnchor.add(coreOrb);

  // Hinged shutter plates flanking chest core (swing open when weakpoint exposed or Phase 2!)
  const shutterL = new THREE.Mesh(createBeveledBox(0.18, 0.28, 0.05, 0.01), bronzeMat);
  shutterL.position.set(-0.14, 0, -0.05);
  weakpointAnchor.add(shutterL);
  const shutterR = new THREE.Mesh(createBeveledBox(0.18, 0.28, 0.05, 0.01), bronzeMat);
  shutterR.position.set(0.14, 0, -0.05);
  weakpointAnchor.add(shutterR);

  // Horned Sovereign Demon-Gladiator Helm Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.04, -0.04);
  torso.add(headGroup);

  const helm = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.04, rx: 0.14, rz: 0.16, squareness: 2.3 },
        { y: 0.16, rx: 0.175, rz: 0.195, squareness: 2.6, pinchFront: 0.036 },
        { y: 0.36, rx: 0.15, rz: 0.165, squareness: 2.3 },
      ],
      16
    ),
    sovereignMat
  );
  helm.castShadow = true;
  headGroup.add(helm);

  // Glowing Emerald-Gold Marauder Visor Eyes (DOOM Eternal counter-glint homage!)
  for (const ex of [-0.068, 0.068]) {
    const eye = new THREE.Mesh(createBeveledBox(0.065, 0.03, 0.04, 0.005), mats.acidEmeraldGlow);
    eye.position.set(ex, 0.18, -0.195);
    eye.rotation.z = ex < 0 ? -0.18 : 0.18;
    headGroup.add(eye);
  }

  // Sweeping Crown Horns + Imperial Crest Spines
  for (const sgn of [-1, 1] as const) {
    const crownHorn = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.54, 8), bronzeMat);
    crownHorn.position.set(sgn * 0.22, 0.36, -0.02);
    crownHorn.rotation.set(-0.28, 0, -sgn * 0.56);
    crownHorn.castShadow = true;
    headGroup.add(crownHorn);
  }
  const crestFin = new THREE.Mesh(createBeveledBox(0.055, 0.34, 0.32, 0.012), axeEnergyMat);
  crestFin.position.set(0, 0.42, 0.04);
  headGroup.add(crestFin);

  // Left Arm + HEXAGONAL AEGIS PARRY-BUCKLER + WAR-SHOTGUN
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.6, 0.84, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(createBeveledBox(0.36, 0.34, 0.42, 0.042), bronzeMat);
  lPauldron.position.set(-0.04, 0.06, 0);
  lPauldron.rotation.z = 0.26;
  lPauldron.castShadow = true;
  leftShoulder.add(lPauldron);

  const lBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 4, 10), mats.gladiatorUndersuit);
  lBicep.position.set(0, -0.24, 0);
  leftShoulder.add(lBicep);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.48, 0);
  leftShoulder.add(leftElbow);

  const lGauntlet = new THREE.Mesh(createBeveledBox(0.17, 0.42, 0.19, 0.024), sovereignMat);
  lGauntlet.position.set(0, -0.2, 0);
  lGauntlet.castShadow = true;
  leftElbow.add(lGauntlet);

  // Hexagonal Crimson Argent Aegis Parry Shield
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.14, -0.2, -0.18);
  shieldGroup.visible = false;
  leftElbow.add(shieldGroup);

  const hexShield = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.045, 6), aegisMat);
  hexShield.rotation.x = Math.PI * 0.5;
  shieldGroup.add(hexShield);

  const hexRim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.042, 8, 6), axeEnergyMat);
  shieldGroup.add(hexRim);

  // Twin-Barrel War-Shotgun Sidearm mounted beneath left forearm
  const shotgun = new THREE.Mesh(createBeveledBox(0.14, 0.16, 0.66, 0.018), mats.gunmetalJoint);
  shotgun.position.set(0.04, -0.34, -0.28);
  leftElbow.add(shotgun);
  const shotgunMuzzle = new THREE.Object3D();
  shotgunMuzzle.position.set(0.04, -0.34, -0.64);
  leftElbow.add(shotgunMuzzle);

  // Right Arm + COLOSSAL DOUBLE-BITTED ARGENT WAR-AXE
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.6, 0.84, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(createBeveledBox(0.36, 0.34, 0.42, 0.042), bronzeMat);
  rPauldron.position.set(0.04, 0.06, 0);
  rPauldron.rotation.z = -0.26;
  rPauldron.castShadow = true;
  rightShoulder.add(rPauldron);

  const rBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 4, 10), mats.gladiatorUndersuit);
  rBicep.position.set(0, -0.24, 0);
  rightShoulder.add(rBicep);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.48, 0);
  rightShoulder.add(rightElbow);

  const rGauntlet = new THREE.Mesh(createBeveledBox(0.17, 0.42, 0.19, 0.024), sovereignMat);
  rGauntlet.position.set(0, -0.2, 0);
  rGauntlet.castShadow = true;
  rightElbow.add(rGauntlet);

  const { axeGroup, tipAnchor: axeTip } = buildArgentWarAxe(
    bronzeMat,
    mats.arenaObsidianSteel,
    axeEnergyMat,
    ownedGeos
  );
  axeGroup.position.set(0, -0.42, -0.06);
  rightElbow.add(axeGroup);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(1.16, 2.2, 0.92));
  bodyHb.position.set(0, 0.48, 0);
  pelvis.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.5, 0.5, 0.5));
  headHb.position.set(0, 0.2, 0);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.SphereGeometry(0.36, 10, 10),
    'chest_apex_core'
  );
  weakpointAnchor.add(wpHb);

  const shieldHb = createEnemyHitboxMesh(enemyId, 'shield', new THREE.CylinderGeometry(0.92, 0.92, 0.28, 6));
  shieldHb.rotation.x = Math.PI * 0.5;
  shieldGroup.add(shieldHb);
  hitboxes.push(bodyHb, headHb, wpHb, shieldHb);

  let poseMode: MarauderPoseMode = 'stalk';
  let axeCharge = 0;

  return {
    root,
    hitboxes,
    shieldGroup,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [sovereignMat, bronzeMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    setAxeCharge(charge) {
      axeCharge = charge;
    },
    getMuzzleWorldPos(out) {
      return axeTip.getWorldPosition(out);
    },
    getAxeTipWorldPos(out) {
      return axeTip.getWorldPosition(out);
    },
    getShotgunMuzzleWorldPos(out) {
      return shotgunMuzzle.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const {
        elapsed,
        behavior,
        speedRatio,
        attackProgress,
        flinchTimer,
        staggerTimer,
        deadProgress,
        shieldActive,
        phase,
        airborneHeight,
        weakpointExposed,
      } = input;

      shieldGroup.visible = shieldActive && behavior !== 'dead';
      shadow.scale.setScalar(Math.max(0.45, 1 - airborneHeight * 0.1));

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        pelvis.position.y = 1.26 - d * 1.02;
        pelvis.rotation.x = d * 1.48;
        rightShoulder.rotation.set(-0.3 * d, 0, -0.6 * d);
        leftShoulder.rotation.set(-0.3 * d, 0, 0.6 * d);
        shadow.scale.setScalar(Math.max(0.25, 1 - d * 0.4));
        return;
      }

      pelvis.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      const spd = Math.min(1.6, speedRatio);
      const stride = elapsed * (5.2 + spd * 3.8);
      const swing = Math.sin(stride) * 0.52 * spd;
      pelvis.position.y = 1.26 + airborneHeight + Math.abs(Math.cos(stride)) * 0.065 * spd;
      leftLeg.hip.rotation.x = swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(stride) * 0.58 * spd);
      rightLeg.hip.rotation.x = -swing;
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(stride) * 0.58 * spd);

      // Dynamic cape billow
      mantlePivot.rotation.x = 0.18 + Math.min(0.5, spd * 0.25) + Math.sin(elapsed * 4.2) * 0.06;

      // Default commanding Warlord stance
      leftShoulder.rotation.set(0.38, 0.28, 0.14);
      leftElbow.rotation.set(0.62, 0, 0);
      rightShoulder.rotation.set(0.42, -0.22, -0.18);
      rightElbow.rotation.set(0.75, 0, 0);

      // Venting chest core shutters open dramatically when exposed, staggered, or Phase 2!
      const ventOpen = staggerTimer > 0 || weakpointExposed || phase === 2 ? 0.62 : 0.08;
      shutterL.rotation.y = -ventOpen;
      shutterL.position.x = -0.14 - ventOpen * 0.12;
      shutterR.rotation.y = ventOpen;
      shutterR.position.x = 0.14 + ventOpen * 0.12;
      coreOrb.rotation.y = elapsed * (phase === 2 ? 5.2 : 2.6);

      if (staggerTimer > 0) {
        torso.rotation.x = -0.26; // Reels backward exposing glowing Venting Chest Core!
        torso.rotation.z = Math.sin(elapsed * 18) * 0.12;
        leftShoulder.rotation.set(-0.35, -0.5, 0.65);
        rightShoulder.rotation.set(-0.35, 0.5, -0.65);
      } else if (poseMode === 'parry_guard' || shieldActive) {
        torso.rotation.y = 0.42;
        leftShoulder.rotation.set(1.08, 0.68, -0.16);
        leftElbow.rotation.set(0.45, 0.45, 0);
        rightShoulder.rotation.set(0.25, -0.45, -0.32);
      } else if (poseMode === 'dash_cleave1' || poseMode === 'dash_cleave2') {
        const p = Math.min(1, attackProgress);
        const rev = poseMode === 'dash_cleave2' ? -1 : 1;
        if (behavior === 'windup') {
          torso.rotation.y = -0.75 * rev * p;
          rightShoulder.rotation.set(1.15, -0.9 * rev * p, -0.55 * p);
          rightElbow.rotation.set(0.35, 0, 0);
        } else {
          const arc = (-0.85 + p * 2.05) * rev;
          torso.rotation.y = arc * 0.72;
          rightShoulder.rotation.set(1.15, arc, -0.32);
          rightElbow.rotation.set(0.2, 0, 0);
        }
      } else if (poseMode === 'shotgun') {
        torso.rotation.y = 0.45;
        leftShoulder.rotation.set(1.38, 0.18, 0.05);
        leftElbow.rotation.set(0.12, 0, 0);
      } else if (poseMode === 'axe_wave' || poseMode === 'salvo') {
        const p = Math.min(1, attackProgress);
        const arc = behavior === 'windup' ? -0.9 * p : -0.9 + p * 2.15;
        torso.rotation.y = arc * 0.6;
        rightShoulder.rotation.set(1.2, arc, -0.35);
        rightElbow.rotation.set(0.18, 0, 0);
      } else if (poseMode === 'leap_crouch') {
        const p = Math.min(1, attackProgress);
        pelvis.position.y = 1.26 - p * 0.28;
        torso.rotation.x = 0.28 * p;
        rightShoulder.rotation.set(1.9 * p, -0.2, -0.2);
      } else if (poseMode === 'leap_air') {
        torso.rotation.x = -0.28 + attackProgress * 0.65;
        rightShoulder.rotation.set(2.55 - attackProgress * 1.6, 0, -0.1);
        rightElbow.rotation.set(0.2, 0, 0);
      } else if (poseMode === 'cataclysm_slam') {
        torso.rotation.x = 0.48;
        rightShoulder.rotation.set(0.25, 0.15, -0.12);
        rightElbow.rotation.set(0.25, 0, 0);
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 0.5;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.35;
      }

      const pBoost = phase === 2 ? 1.5 : 0;
      weakpointMat.emissiveIntensity =
        2.1 + pBoost + (weakpointExposed ? 1.4 : 0) + Math.sin(elapsed * 9.5) * 0.55;
      axeEnergyMat.emissiveIntensity = 2.0 + pBoost + axeCharge * 2.2;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}
