import * as THREE from 'three';
import { F5_PIT_Y } from '../../../arena/hideout/floors/floor05/layout';
import type { EnemyAiStepContext, EnemyArchetypeBrain } from '../../core/enemyManager';
import {
  computeFacingYaw,
  hasEnemyLineOfSight,
  rotateYawTowards,
  stepEnemyMovement,
} from '../../core/enemyNav';
import type { Floor05EnemyMaterials } from '../materials';
import { PLASMA_SPEAR_HOPLITE_CONFIG } from './config';
import {
  buildPlasmaSpearHopliteRig,
  type HoplitePoseMode,
  type PlasmaSpearHopliteRigHandle,
} from './mesh';
import { computeJavelinSpreadAngles, selectHopliteAction } from './tactics';
import { createHopliteTextures, type HopliteTextureSuite } from './textures';

const F5_MIN_FLOOR_Y = F5_PIT_Y - 0.6;

type HoplitePhase =
  | 'patrol'
  | 'pursue'
  | 'brace_march'
  | 'lunge_windup'
  | 'lunge_strike'
  | 'sweep_windup'
  | 'sweep_strike'
  | 'javelin_windup'
  | 'javelin_release'
  | 'recover';

interface HopliteAiState {
  phase: HoplitePhase;
  timer: number;
  maxTimer: number;
  patrolIdx: number;
  lungeCooldown: number;
  sweepCooldown: number;
  javelinCooldown: number;
  braceCooldown: number;
  lungeVx: number;
  lungeVz: number;
  hitDone: boolean;
  lastHp: number;
  damageBurstAccum: number;
}

const _origin = new THREE.Vector3();
const _tip = new THREE.Vector3();
const _dir = new THREE.Vector3();

let sharedHopliteTex: HopliteTextureSuite | null = null;
function getSharedHopliteTextures(): HopliteTextureSuite {
  if (!sharedHopliteTex) sharedHopliteTex = createHopliteTextures();
  return sharedHopliteTex;
}

export function createPlasmaSpearHopliteBrain(mats: Floor05EnemyMaterials): EnemyArchetypeBrain {
  return {
    config: PLASMA_SPEAR_HOPLITE_CONFIG,
    createRig: (enemyId) => buildPlasmaSpearHopliteRig(enemyId, mats, getSharedHopliteTextures()),
    createAiState: (): Record<string, unknown> => ({
      phase: 'patrol',
      timer: 0,
      maxTimer: 1,
      patrolIdx: 0,
      lungeCooldown: 1.2 + Math.random() * 1.0,
      sweepCooldown: 0.4,
      javelinCooldown: 1.8 + Math.random() * 1.4,
      braceCooldown: 2.2,
      lungeVx: 0,
      lungeVz: 0,
      hitDone: false,
      lastHp: PLASMA_SPEAR_HOPLITE_CONFIG.maxHp,
      damageBurstAccum: 0,
    }),
    stepAi(ctx: EnemyAiStepContext) {
      const ai = ctx.aiState as unknown as HopliteAiState;
      const rig = ctx.rig as PlasmaSpearHopliteRigHandle;
      const { dt, elapsed, state, spatial, playerPos, world, callbacks, patrolPoints } = ctx;
      const cfg = PLASMA_SPEAR_HOPLITE_CONFIG;

      ai.lungeCooldown = Math.max(0, ai.lungeCooldown - dt);
      ai.sweepCooldown = Math.max(0, ai.sweepCooldown - dt);
      ai.javelinCooldown = Math.max(0, ai.javelinCooldown - dt);
      ai.braceCooldown = Math.max(0, ai.braceCooldown - dt);
      ai.damageBurstAccum = Math.max(0, ai.damageBurstAccum - dt * 34);

      const dmgDelta = ai.lastHp - state.hp;
      ai.lastHp = state.hp;
      if (dmgDelta > 0.5) {
        state.engaged = true;
        ai.damageBurstAccum += dmgDelta;
      }

      if (state.staggerTimer > 0) {
        ai.phase = 'pursue';
        state.shieldActive = false;
        rig.setPoseMode('march');
        rig.setSpearCharge(0);
        stepEnemyMovement(spatial, 0, 0, world, dt, F5_MIN_FLOOR_Y);
        rig.updateAnimation({
          dt,
          elapsed,
          behavior: 'staggered',
          speedRatio: 0,
          localMoveX: 0,
          localMoveZ: 0,
          aimPitch: 0,
          attackProgress: 0,
          attackVariant: 0,
          flinchTimer: state.flinchTimer,
          flinchDirX: state.flinchDirX,
          staggerTimer: state.staggerTimer,
          deadProgress: 0,
          weakpointExposed: true,
          weakpointBroken: state.weakpoint.broken,
          shieldActive: false,
          phase: 1,
          airborneHeight: 0,
        });
        return;
      }

      const dx = playerPos.x - spatial.x;
      const dy = playerPos.y + 1.15 - (spatial.y + 1.38);
      const dz = playerPos.z - spatial.z;
      const horizDist = Math.hypot(dx, dz);
      const vertDist = Math.abs(playerPos.y - spatial.y);

      const hasLos =
        horizDist <= cfg.detectRange &&
        hasEnemyLineOfSight(
          spatial.x,
          spatial.y + 1.55,
          spatial.z,
          playerPos.x,
          playerPos.y + 1.25,
          playerPos.z,
          world
        );

      if (hasLos || horizDist < 16.0 || state.hp < state.maxHp) {
        state.engaged = true;
      }

      const targetYaw = computeFacingYaw(spatial.x, spatial.z, playerPos.x, playerPos.z);
      const dirX = horizDist > 0.01 ? dx / horizDist : -Math.sin(spatial.yaw);
      const dirZ = horizDist > 0.01 ? dz / horizDist : -Math.cos(spatial.yaw);

      let desVx = 0;
      let desVz = 0;
      let attackProgress = 0;
      let poseMode: HoplitePoseMode = 'march';
      let spearCharge = 0;
      let shieldUp = false;

      if (!state.engaged) {
        state.behavior = 'patrol';
        if (patrolPoints.length > 0) {
          const wp = patrolPoints[ai.patrolIdx % patrolPoints.length];
          const pdx = wp.x - spatial.x;
          const pdz = wp.z - spatial.z;
          const pdist = Math.hypot(pdx, pdz);
          if (pdist < 0.85) {
            ai.patrolIdx = (ai.patrolIdx + 1) % patrolPoints.length;
          } else {
            desVx = (pdx / pdist) * cfg.moveSpeed * 0.55;
            desVz = (pdz / pdist) * cfg.moveSpeed * 0.55;
            spatial.yaw = rotateYawTowards(
              spatial.yaw,
              computeFacingYaw(spatial.x, spatial.z, wp.x, wp.z),
              4.2,
              dt
            );
          }
        }
      } else if (ai.phase === 'patrol' || ai.phase === 'pursue') {
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 6.8, dt);
        const action = selectHopliteAction({
          horizDist,
          vertDist,
          hasLos,
          hasAttackToken: ctx.hasAttackToken,
          capacitorBroken: state.weakpoint.broken,
          lungeCooldown: ai.lungeCooldown,
          sweepCooldown: ai.sweepCooldown,
          javelinCooldown: ai.javelinCooldown,
          braceCooldown: ai.braceCooldown,
          damageBurstAccum: ai.damageBurstAccum,
          roll: Math.random(),
        });

        if (action === 'phalanx_brace_advance') {
          ai.phase = 'brace_march';
          ai.timer = 1.65;
          ai.maxTimer = 1.65;
          ai.damageBurstAccum = 0;
          ai.braceCooldown = 5.4 + Math.random() * 1.6;
          callbacks.onTelegraphAudio('shield_charge');
        } else if (action === 'phalanx_sweep_combo') {
          ai.phase = 'sweep_windup';
          ai.timer = 0.36;
          ai.maxTimer = 0.36;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('melee');
          rig.getSpearTipWorldPos(_tip);
          callbacks.spawnPerilGlint(_tip, 0xfbbf24);
        } else if (action === 'spear_lunge_thrust') {
          ai.phase = 'lunge_windup';
          ai.timer = 0.42;
          ai.maxTimer = 0.42;
          ai.hitDone = false;
          ai.lungeVx = dirX * 14.5;
          ai.lungeVz = dirZ * 14.5;
          callbacks.onTelegraphAudio('dash');
          rig.getSpearTipWorldPos(_tip);
          callbacks.spawnPerilGlint(_tip, 0xf59e0b);
        } else if (action === 'plasma_javelin_throw') {
          ai.phase = 'javelin_windup';
          ai.timer = 0.56;
          ai.maxTimer = 0.56;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('rail_charge');
          rig.getSpearTipWorldPos(_tip);
          callbacks.spawnPerilGlint(_tip, 0xfef08a);
        } else {
          state.behavior = 'chase';
          const spd = horizDist > 9.0 ? cfg.sprintSpeed : cfg.moveSpeed;
          desVx = dirX * spd + ctx.separation.x * 2.2;
          desVz = dirZ * spd + ctx.separation.y * 2.2;
        }
      } else if (ai.phase === 'brace_march') {
        state.behavior = 'chase';
        poseMode = 'brace';
        shieldUp = true;
        spearCharge = 0.45;
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 5.2, dt);
        ai.timer -= dt;
        desVx = dirX * (cfg.moveSpeed * 0.85);
        desVz = dirZ * (cfg.moveSpeed * 0.85);
        if (horizDist <= 3.6 && vertDist <= 2.3) {
          ai.phase = 'sweep_windup';
          ai.timer = 0.28;
          ai.maxTimer = 0.28;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('melee');
        } else if (ai.timer <= 0) {
          ai.phase = 'pursue';
        }
      } else if (ai.phase === 'lunge_windup') {
        state.behavior = 'windup';
        poseMode = 'lunge';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 8.2, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        spearCharge = 0.4 + attackProgress * 0.9;
        if (ai.timer <= 0) {
          ai.lungeVx = dirX * 15.2;
          ai.lungeVz = dirZ * 15.2;
          ai.phase = 'lunge_strike';
          ai.timer = 0.4;
          ai.maxTimer = 0.4;
        }
      } else if (ai.phase === 'lunge_strike') {
        state.behavior = 'attack';
        poseMode = 'lunge';
        spearCharge = 1.25;
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        desVx = ai.lungeVx;
        desVz = ai.lungeVz;
        if (!ai.hitDone && (horizDist <= 3.4 || attackProgress >= 0.55)) {
          ai.hitDone = true;
          _origin.set(spatial.x, spatial.y + 1.28, spatial.z);
          callbacks.spawnBladeSlashArc(_origin, spatial.yaw, 0.08, 0.04, 3.0, 0xfbbf24, true, 1);
          callbacks.onKatanaSlashAudio?.(true);
          if (horizDist <= 3.8 && vertDist <= 2.2) {
            callbacks.applyPlayerMeleeHit(24, _origin, 0.78);
          }
          ctx.exposeWeakpoint(1.4);
        }
        if (ai.timer <= 0) {
          ai.lungeCooldown = 3.8 + Math.random() * 1.4;
          ai.phase = 'recover';
          ai.timer = 0.52;
          ai.maxTimer = 0.52;
        }
      } else if (ai.phase === 'sweep_windup') {
        state.behavior = 'windup';
        poseMode = 'sweep';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 7.6, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        spearCharge = 0.5 + attackProgress * 0.7;
        if (ai.timer <= 0) {
          ai.phase = 'sweep_strike';
          ai.timer = 0.34;
          ai.maxTimer = 0.34;
        }
      } else if (ai.phase === 'sweep_strike') {
        state.behavior = 'attack';
        poseMode = 'sweep';
        spearCharge = 1.15;
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        desVx = dirX * 4.0;
        desVz = dirZ * 4.0;
        if (!ai.hitDone && attackProgress >= 0.32) {
          ai.hitDone = true;
          _origin.set(spatial.x, spatial.y + 1.28, spatial.z);
          callbacks.spawnBladeSlashArc(_origin, spatial.yaw, -0.22, 0.08, 3.1, 0xf59e0b, true, -1);
          callbacks.onKatanaSlashAudio?.(false);
          if (horizDist <= 3.7 && vertDist <= 2.2) {
            callbacks.applyPlayerMeleeHit(22, _origin, 0.7);
          }
        }
        if (ai.timer <= 0) {
          ai.sweepCooldown = 2.0 + Math.random() * 0.8;
          ai.phase = 'recover';
          ai.timer = 0.48;
          ai.maxTimer = 0.48;
        }
      } else if (ai.phase === 'javelin_windup') {
        state.behavior = 'windup';
        poseMode = 'javelin';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 7.2, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        spearCharge = 0.6 + attackProgress * 0.9;
        if (ai.timer <= 0) {
          ai.phase = 'javelin_release';
          ai.timer = 0.34;
          ai.maxTimer = 0.34;
        }
      } else if (ai.phase === 'javelin_release') {
        state.behavior = 'attack';
        poseMode = 'javelin';
        spearCharge = 1.3;
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (!ai.hitDone && attackProgress >= 0.22) {
          ai.hitDone = true;
          rig.getSpearTipWorldPos(_tip);
          const pitch = Math.atan2(dy, Math.max(1, horizDist));
          const cosP = Math.cos(pitch);
          const sinP = Math.sin(pitch);
          const angles = computeJavelinSpreadAngles(horizDist > 12 ? 1 : 2);
          for (let i = 0; i < angles.length; i++) {
            const yawOff = spatial.yaw + angles[i];
            _dir.set(-Math.sin(yawOff) * cosP, sinP, -Math.cos(yawOff) * cosP).normalize();
            callbacks.spawnProjectile({
              origin: _tip.clone(),
              direction: _dir.clone(),
              speed: 28.5,
              damage: 19,
              kind: 'rail_slug',
              color: 0xfbbf24,
              radius: 0.18,
              staggerStrength: 0.46,
            });
          }
          callbacks.spawnMuzzleFlash(_tip, _dir, 0xfef08a, true);
          callbacks.onFireAudio('rail_slug');
        }
        if (ai.timer <= 0) {
          ai.javelinCooldown = 3.8 + Math.random() * 1.4;
          ai.phase = 'recover';
          ai.timer = 0.5;
          ai.maxTimer = 0.5;
        }
      } else if (ai.phase === 'recover') {
        state.behavior = 'recover';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 3.6, dt);
        ai.timer -= dt;
        if (ai.timer <= 0) ai.phase = 'pursue';
      }

      state.shieldActive = shieldUp;
      rig.setPoseMode(poseMode);
      rig.setSpearCharge(spearCharge);

      stepEnemyMovement(spatial, desVx, desVz, world, dt, F5_MIN_FLOOR_Y);
      const speed = Math.hypot(spatial.vx, spatial.vz);

      rig.updateAnimation({
        dt,
        elapsed,
        behavior: state.behavior,
        speedRatio: speed / cfg.moveSpeed,
        localMoveX: 0,
        localMoveZ: speed / cfg.moveSpeed,
        aimPitch: 0,
        attackProgress,
        attackVariant: 0,
        flinchTimer: state.flinchTimer,
        flinchDirX: state.flinchDirX,
        staggerTimer: 0,
        deadProgress: 0,
        weakpointExposed: state.weakpoint.exposed,
        weakpointBroken: state.weakpoint.broken,
        shieldActive: shieldUp,
        phase: 1,
        airborneHeight: 0,
      });
    },
  };
}
