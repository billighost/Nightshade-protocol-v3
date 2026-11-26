import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { StalkerTextureSuite } from './textures';

export type StalkerPoseMode = 'prowl' | 'crouch' | 'pounce' | 'slash1' | 'slash2' | 'spit';

export interface LeapingCarapaceStalkerRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: StalkerPoseMode) => void;
  getJawWorldPos: (out: THREE.Vector3) => THREE.Vector3;
}

function buildDigitigradeHindLeg(
  side: -1 | 1,
  chitinMat: THREE.Material,
  darkMat: THREE.Material,
  steelMat: THREE.Material
) {
  const hip = new THREE.Group();

  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0.0, rx: 0.11, rz: 0.14, squareness: 2.3 },
        { y: -0.22, rx: 0.095, rz: 0.125, squareness: 2.5 },
        { y: -0.42, rx: 0.068, rz: 0.082, squareness: 2.2 },
      ],
      12
    ),
    chitinMat
  );
  thigh.rotation.x = 0.42; // Swept forward
  thigh.castShadow = true;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.set(0, -0.36, -0.17);
  hip.add(knee);

  const lowerShin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0.0, rx: 0.064, rz: 0.075, squareness: 2.3 },
        { y: -0.22, rx: 0.052, rz: 0.064, squareness: 2.4 },
        { y: -0.44, rx: 0.042, rz: 0.048, squareness: 2.2 },
      ],
      12
    ),
    darkMat
  );
  lowerShin.rotation.x = -0.58; // Reversed digitigrade sweep backward (+Z)
  lowerShin.castShadow = true;
  knee.add(lowerShin);

  const hock = new THREE.Group();
  hock.position.set(0, -0.36, 0.24);
  knee.add(hock);

  const tarsus = new THREE.Mesh(createBeveledBox(0.088, 0.28, 0.09, 0.014), chitinMat);
  tarsus.position.set(0, -0.11, -0.05);
  tarsus.rotation.x = 0.25;
  tarsus.castShadow = true;
  hock.add(tarsus);

  // Three curved talon claws anchored flush at y ≈ -0.24 (total leg height ≈ 0.96m)
  for (let c = -1; c <= 1; c++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.17, 6), steelMat);
    claw.rotation.x = -Math.PI * 0.45;
    claw.position.set(c * 0.036 + side * 0.005, -0.22, -0.14);
    hock.add(claw);
  }

  return { hip, knee, hock };
}

function buildScytheForelimb(
  side: -1 | 1,
  chitinMat: THREE.Material,
  darkMat: THREE.Material,
  steelMat: THREE.Material,
  glowMat: THREE.Material
) {
  const shoulder = new THREE.Group();

  const guard = new THREE.Mesh(createBeveledBox(0.16, 0.14, 0.22, 0.024), chitinMat);
  guard.position.set(side * 0.04, 0.02, -0.02);
  guard.rotation.z = -side * 0.28;
  guard.castShadow = true;
  shoulder.add(guard);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.28, 4, 10), darkMat);
  upper.position.set(0, -0.18, 0);
  upper.castShadow = true;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.35, 0);
  shoulder.add(elbow);

  const forearm = new THREE.Mesh(createBeveledBox(0.1, 0.34, 0.12, 0.018), chitinMat);
  forearm.position.set(0, -0.16, -0.02);
  forearm.castShadow = true;
  elbow.add(forearm);

  // Twin curved scythe-blade claws extending downward & forward (-Z)
  for (const offset of [-0.035, 0.035]) {
    const scythe = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.42, 5), steelMat);
    scythe.rotation.x = -Math.PI * 0.72;
    scythe.position.set(offset, -0.38, -0.16);
    scythe.castShadow = true;
    elbow.add(scythe);
  }
  const venomEdge = new THREE.Mesh(createBeveledBox(0.022, 0.28, 0.03, 0.006), glowMat);
  venomEdge.position.set(side * 0.048, -0.22, -0.065);
  elbow.add(venomEdge);

  return { shoulder, elbow };
}

export function buildLeapingCarapaceStalkerRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: StalkerTextureSuite
): LeapingCarapaceStalkerRigHandle {
  const root = new THREE.Group();
  root.name = `CarapaceStalker_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const chitinMat = mats.createFlashArmorMaterial(0x364d52, 0.3, 0.44, 'chitin');
  chitinMat.map = textures.carapaceMap;
  const darkChitinMat = mats.createFlashArmorMaterial(0x1f2a30, 0.36, 0.56, 'chitin');
  const weakpointMat = mats.createWeakpointMaterial(0x84cc16, 0x22c55e);
  ownedMats.push(chitinMat, darkChitinMat, weakpointMat);

  const shadow = createEnemyContactShadow(0.88, mats.shadowDisc);
  root.add(shadow);

  // Crouched horizontal-leaning predator body root at y = 0.92m
  const bodyRoot = new THREE.Group();
  bodyRoot.position.set(0, 0.92, 0);
  root.add(bodyRoot);

  // Sculpted hunched predator carapace torso (elongated along Z, facing -Z)
  const torso = new THREE.Group();
  bodyRoot.add(torso);

  const abdomen = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.12, rx: 0.18, rz: 0.19, squareness: 2.3 },
        { y: 0.14, rx: 0.25, rz: 0.26, squareness: 2.5, pinchFront: 0.03 },
        { y: 0.44, rx: 0.31, rz: 0.29, squareness: 2.6, pinchFront: 0.04 },
        { y: 0.68, rx: 0.22, rz: 0.2, squareness: 2.2 },
      ],
      16
    ),
    chitinMat
  );
  abdomen.rotation.x = -1.16; // Hunched predator posture leaning forward toward -Z!
  abdomen.position.set(0, 0.1, 0.22);
  abdomen.castShadow = true;
  torso.add(abdomen);

  // Overlapping armored dorsal shell plates
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(
      createBeveledBox(0.46 - i * 0.06, 0.1, 0.26, 0.022),
      i % 2 === 0 ? chitinMat : darkChitinMat
    );
    plate.position.set(0, 0.34 - i * 0.055, -0.26 + i * 0.22);
    plate.rotation.x = 0.24 + i * 0.08;
    plate.castShadow = true;
    torso.add(plate);
  }

  // Glowing EMERALD DORSAL CARAPACE CREST (Weakpoint!)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.44, -0.02);
  torso.add(weakpointAnchor);

  for (let s = 0; s < 3; s++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.068 - s * 0.01, 0.28 - s * 0.03, 6), weakpointMat);
    fin.position.set(0, 0.06 - s * 0.03, -0.14 + s * 0.18);
    fin.rotation.x = 0.35;
    weakpointAnchor.add(fin);
  }
  const crestSac = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), weakpointMat);
  crestSac.scale.set(0.95, 0.72, 1.45);
  weakpointAnchor.add(crestSac);

  // Reptilian Armored Predator Head + Split Mandibles
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, -0.52);
  torso.add(headGroup);

  const skull = new THREE.Mesh(createBeveledBox(0.26, 0.22, 0.38, 0.036), chitinMat);
  skull.position.set(0, 0.02, -0.14);
  skull.castShadow = true;
  headGroup.add(skull);

  const crestHornL = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.26, 6), darkChitinMat);
  crestHornL.position.set(-0.11, 0.12, 0.06);
  crestHornL.rotation.set(1.15, 0, 0.22);
  headGroup.add(crestHornL);
  const crestHornR = crestHornL.clone();
  crestHornR.position.x = 0.11;
  crestHornR.rotation.z = -0.22;
  headGroup.add(crestHornR);

  // Glowing quad predator eyes
  for (const ex of [-0.075, -0.036, 0.036, 0.075]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.acidEmeraldGlow);
    eye.position.set(ex, 0.03, -0.32);
    headGroup.add(eye);
  }

  // Split lower mandibles
  const mandibleL = new THREE.Mesh(createBeveledBox(0.055, 0.07, 0.22, 0.012), mats.crucibleSteel);
  mandibleL.position.set(-0.085, -0.08, -0.24);
  mandibleL.rotation.y = 0.22;
  headGroup.add(mandibleL);
  const mandibleR = mandibleL.clone();
  mandibleR.position.x = 0.085;
  mandibleR.rotation.y = -0.22;
  headGroup.add(mandibleR);

  const jawAnchor = new THREE.Object3D();
  jawAnchor.position.set(0, -0.02, -0.36);
  headGroup.add(jawAnchor);

  // Multi-segment barbed predator tail (+Z)
  const tail1 = new THREE.Group();
  tail1.position.set(0, 0.08, 0.44);
  torso.add(tail1);
  const tSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 10), darkChitinMat);
  tSeg1.rotation.x = Math.PI * 0.5;
  tSeg1.position.z = 0.22;
  tail1.add(tSeg1);

  const tail2 = new THREE.Group();
  tail2.position.set(0, 0, 0.44);
  tail1.add(tail2);
  const tSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.36, 4, 10), chitinMat);
  tSeg2.rotation.x = Math.PI * 0.5;
  tSeg2.position.z = 0.2;
  tail2.add(tSeg2);

  const tailStinger = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.3, 6), mats.acidEmeraldGlow);
  tailStinger.rotation.x = Math.PI * 0.5;
  tailStinger.position.z = 0.52;
  tail2.add(tailStinger);

  // Hind Digitigrade Legs
  const leftHind = buildDigitigradeHindLeg(-1, chitinMat, darkChitinMat, mats.crucibleSteel);
  leftHind.hip.position.set(-0.24, 0.0, 0.22);
  bodyRoot.add(leftHind.hip);

  const rightHind = buildDigitigradeHindLeg(1, chitinMat, darkChitinMat, mats.crucibleSteel);
  rightHind.hip.position.set(0.24, 0.0, 0.22);
  bodyRoot.add(rightHind.hip);

  // Front Scythe Forelimbs
  const leftArm = buildScytheForelimb(-1, chitinMat, darkChitinMat, mats.crucibleSteel, mats.acidEmeraldGlow);
  leftArm.shoulder.position.set(-0.32, 0.16, -0.34);
  torso.add(leftArm.shoulder);

  const rightArm = buildScytheForelimb(1, chitinMat, darkChitinMat, mats.crucibleSteel, mats.acidEmeraldGlow);
  rightArm.shoulder.position.set(0.32, 0.16, -0.34);
  torso.add(rightArm.shoulder);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(0.76, 0.85, 1.15));
  bodyHb.position.set(0, 0.1, -0.05);
  torso.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.4, 0.36, 0.44));
  headHb.position.set(0, 0.0, -0.14);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.BoxGeometry(0.44, 0.42, 0.56),
    'carapace_crest'
  );
  wpHb.position.set(0, 0.06, 0);
  weakpointAnchor.add(wpHb);
  hitboxes.push(bodyHb, headHb, wpHb);

  let poseMode: StalkerPoseMode = 'prowl';

  return {
    root,
    hitboxes,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [chitinMat, darkChitinMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    getMuzzleWorldPos(out) {
      return jawAnchor.getWorldPosition(out);
    },
    getJawWorldPos(out) {
      return jawAnchor.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const { elapsed, behavior, speedRatio, attackProgress, flinchTimer, staggerTimer, deadProgress, airborneHeight } =
        input;

      // Grounded shadow shrinks slightly when pouncing through the air
      shadow.position.y = 0.018;
      const airScale = Math.max(0.45, 1 - airborneHeight * 0.14);
      shadow.scale.setScalar(airScale);

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        bodyRoot.position.y = 0.92 - d * 0.68;
        bodyRoot.rotation.z = d * 1.38;
        bodyRoot.rotation.x = d * 0.25;
        tail1.rotation.y = d * 0.6;
        shadow.scale.setScalar(Math.max(0.25, 1 - d * 0.35));
        return;
      }

      bodyRoot.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      const spd = Math.min(1.5, speedRatio);
      const gallop = elapsed * (7.5 + spd * 5.5);
      const stride = Math.sin(gallop) * 0.62 * spd;

      bodyRoot.position.y = 0.92 + airborneHeight + Math.abs(Math.cos(gallop)) * 0.08 * spd;

      // Bounding predator quadruped/digitigrade gait
      leftHind.hip.rotation.x = stride;
      leftHind.knee.rotation.x = -stride * 0.55;
      rightHind.hip.rotation.x = -stride;
      rightHind.knee.rotation.x = stride * 0.55;

      leftArm.shoulder.rotation.set(-stride * 0.75 + 0.35, 0.12, 0.14);
      leftArm.elbow.rotation.set(0.62, 0, 0);
      rightArm.shoulder.rotation.set(stride * 0.75 + 0.35, -0.12, -0.14);
      rightArm.elbow.rotation.set(0.62, 0, 0);

      // Undulating whip tail
      tail1.rotation.y = Math.sin(elapsed * 5.2) * 0.32;
      tail1.rotation.x = 0.18 + Math.cos(elapsed * 4.0) * 0.08;
      tail2.rotation.y = Math.sin(elapsed * 5.2 - 0.9) * 0.42;

      if (staggerTimer > 0) {
        torso.rotation.x = -0.34;
        torso.rotation.z = Math.sin(elapsed * 20) * 0.14;
        headGroup.rotation.x = -0.32;
        leftArm.shoulder.rotation.set(-0.2, 0.45, 0.55);
        rightArm.shoulder.rotation.set(-0.2, -0.45, -0.55);
      } else if (poseMode === 'crouch') {
        const p = Math.min(1, attackProgress);
        bodyRoot.position.y = 0.92 - p * 0.28;
        torso.rotation.x = -0.18 * p;
        leftHind.hip.rotation.x = 0.65 * p;
        rightHind.hip.rotation.x = 0.65 * p;
        leftArm.shoulder.rotation.set(-0.4 * p, 0.35, 0.32);
        rightArm.shoulder.rotation.set(-0.4 * p, -0.35, -0.32);
      } else if (poseMode === 'pounce') {
        torso.rotation.x = 0.28 - attackProgress * 0.42;
        leftHind.hip.rotation.x = -0.68;
        rightHind.hip.rotation.x = -0.68;
        leftArm.shoulder.rotation.set(1.45, 0.2, 0.18);
        rightArm.shoulder.rotation.set(1.45, -0.2, -0.18);
        leftArm.elbow.rotation.set(0.25, 0, 0);
        rightArm.elbow.rotation.set(0.25, 0, 0);
      } else if (poseMode === 'slash1' || poseMode === 'slash2') {
        const isLeft = poseMode === 'slash1';
        const sgn = isLeft ? -1 : 1;
        const p = Math.min(1, attackProgress);
        const swingArc = behavior === 'windup' ? -0.8 * p : -0.8 + p * 2.1;
        torso.rotation.y = -sgn * swingArc * 0.45;
        if (isLeft) {
          leftArm.shoulder.rotation.set(0.95 + swingArc * 0.55, 0.4, 0.35);
          leftArm.elbow.rotation.set(0.2, 0, 0);
        } else {
          rightArm.shoulder.rotation.set(0.95 + swingArc * 0.55, -0.4, -0.35);
          rightArm.elbow.rotation.set(0.2, 0, 0);
        }
      } else if (poseMode === 'spit') {
        const p = Math.min(1, attackProgress);
        torso.rotation.x = behavior === 'windup' ? -0.35 * p : 0.24;
        headGroup.rotation.x = behavior === 'windup' ? -0.25 * p : 0.18;
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 0.9;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.7;
      }

      weakpointMat.emissiveIntensity = input.weakpointBroken
        ? 0.2
        : 2.1 + Math.sin(elapsed * 9.0) * 0.65 + (input.weakpointExposed ? 1.1 : 0);
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}
