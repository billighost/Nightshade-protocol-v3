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
import { ARENA_NET_SHOOTER_CONFIG } from './config';
import { buildArenaNetShooterRig, type ArenaNetShooterRigHandle } from './mesh';
import {
  computeSnareNetSpreadAngles,
  selectNetShooterAction,
  solveShockBolaArc,
} from './tactics';
import { createNetShooterTextures, type NetShooterTextureSuite } from './textures';

const F5_MIN_FLOOR_Y = F5_PIT_Y - 0.6;

type NetShooterPhase =
  | 'patrol'
  | 'aim_hold'
  | 'strafe'
  | 'net_windup'
  | 'net_fire'
  | 'mortar_windup'
  | 'mortar_fire'
  | 'snipe_windup'
  | 'snipe_fire'
  | 'recover';

interface NetShooterAiState {
  phase: NetShooterPhase;
  timer: number;
  maxTimer: number;
  patrolIdx: number;
  netCooldown: number;
  mortarCooldown: number;
  snipeCooldown: number;
  strafeCooldown: number;
  strafeSign: number;
  hitDone: boolean;
}

const _muzzle = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _target = new THREE.Vector3();

let sharedNetTex: NetShooterTextureSuite | null = null;
function getSharedNetTextures(): NetShooterTextureSuite {
  if (!sharedNetTex) sharedNetTex = createNetShooterTextures();
  return sharedNetTex;
}

export function createArenaNetShooterBrain(mats: Floor05EnemyMaterials): EnemyArchetypeBrain {
  return {
    config: ARENA_NET_SHOOTER_CONFIG,
    createRig: (enemyId) => buildArenaNetShooterRig(enemyId, mats, getSharedNetTextures()),
    createAiState: (): Record<string, unknown> => ({
      phase: 'patrol',
      timer: 0,
      maxTimer: 1,
      patrolIdx: 0,
      netCooldown: 1.0 + Math.random() * 1.2,
      mortarCooldown: 2.8 + Math.random() * 1.6,
      snipeCooldown: 3.4 + Math.random() * 1.8,
      strafeCooldown: 1.5,
      strafeSign: Math.random() < 0.5 ? -1 : 1,
      hitDone: false,
    }),
    stepAi(ctx: EnemyAiStepContext) {
      const ai = ctx.aiState as unknown as NetShooterAiState;
      const rig = ctx.rig as ArenaNetShooterRigHandle;
      const { dt, elapsed, state, spatial, playerPos, world, callbacks, patrolPoints } = ctx;
      const cfg = ARENA_NET_SHOOTER_CONFIG;

      ai.netCooldown = Math.max(0, ai.netCooldown - dt);
      ai.mortarCooldown = Math.max(0, ai.mortarCooldown - dt);
      ai.snipeCooldown = Math.max(0, ai.snipeCooldown - dt);
      ai.strafeCooldown = Math.max(0, ai.strafeCooldown - dt);

      if (state.staggerTimer > 0) {
        ai.phase = 'aim_hold';
        rig.setAimLaser(false);
        rig.setChargeLevel(0);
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
      const dy = playerPos.y + 1.15 - (spatial.y + 1.44);
      const dz = playerPos.z - spatial.z;
      const horizDist = Math.hypot(dx, dz);
      const aimPitch = Math.atan2(dy, Math.max(0.8, horizDist));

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

      if (hasLos || horizDist < 19.0 || state.hp < state.maxHp) {
        state.engaged = true;
      }

      const targetYaw = computeFacingYaw(spatial.x, spatial.z, playerPos.x, playerPos.z);
      const dirX = horizDist > 0.01 ? dx / horizDist : -Math.sin(spatial.yaw);
      const dirZ = horizDist > 0.01 ? dz / horizDist : -Math.cos(spatial.yaw);

      let desVx = 0;
      let desVz = 0;
      let attackProgress = 0;
      let laserActive = false;
      let chargeLevel = 0;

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
            desVx = (pdx / pdist) * cfg.moveSpeed * 0.5;
            desVz = (pdz / pdist) * cfg.moveSpeed * 0.5;
            spatial.yaw = rotateYawTowards(
              spatial.yaw,
              computeFacingYaw(spatial.x, spatial.z, wp.x, wp.z),
              4.0,
              dt
            );
          }
        }
      } else if (ai.phase === 'patrol' || ai.phase === 'aim_hold') {
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 6.2, dt);
        const action = selectNetShooterAction({
          horizDist,
          hasLos,
          hasAttackToken: ctx.hasAttackToken,
          netCooldown: ai.netCooldown,
          mortarCooldown: ai.mortarCooldown,
          snipeCooldown: ai.snipeCooldown,
          strafeCooldown: ai.strafeCooldown,
          roll: Math.random(),
        });

        if (action === 'electric_snare_net') {
          ai.phase = 'net_windup';
          ai.timer = 0.52;
          ai.maxTimer = 0.52;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('rail_charge');
          rig.getMuzzleWorldPos(_muzzle);
          callbacks.spawnPerilGlint(_muzzle, 0x38bdf8);
        } else if (action === 'shock_bola_mortar') {
          ai.phase = 'mortar_windup';
          ai.timer = 0.64;
          ai.maxTimer = 0.64;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('mortar');
          rig.getMuzzleWorldPos(_muzzle);
          callbacks.spawnPerilGlint(_muzzle, 0x7dd3fc);
        } else if (action === 'arc_rail_snipe') {
          ai.phase = 'snipe_windup';
          ai.timer = 0.78;
          ai.maxTimer = 0.78;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('rail_charge');
        } else if (action === 'strafe_reposition') {
          ai.phase = 'strafe';
          ai.timer = 0.95;
          ai.maxTimer = 0.95;
          ai.strafeSign = -ai.strafeSign;
          ai.strafeCooldown = 2.8 + Math.random() * 1.4;
        } else {
          state.behavior = 'idle';
        }
      } else if (ai.phase === 'strafe') {
        state.behavior = 'strafe';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 7.0, dt);
        ai.timer -= dt;
        const backBias = horizDist < 8.0 ? -0.65 : 0.12;
        desVx = (-dirZ * ai.strafeSign * 0.8 + dirX * backBias) * cfg.moveSpeed;
        desVz = (dirX * ai.strafeSign * 0.8 + dirZ * backBias) * cfg.moveSpeed;
        if (ai.timer <= 0) ai.phase = 'aim_hold';
      } else if (ai.phase === 'net_windup') {
        state.behavior = 'windup';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 6.8, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        chargeLevel = 0.4 + attackProgress * 0.8;
        laserActive = true;
        if (ai.timer <= 0) {
          ai.phase = 'net_fire';
          ai.timer = 0.28;
          ai.maxTimer = 0.28;
        }
      } else if (ai.phase === 'net_fire') {
        state.behavior = 'attack';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        chargeLevel = 1.0;
        if (!ai.hitDone && attackProgress >= 0.2) {
          ai.hitDone = true;
          rig.getMuzzleWorldPos(_muzzle);
          const cosP = Math.cos(aimPitch);
          const sinP = Math.sin(aimPitch);
          const spread = computeSnareNetSpreadAngles();
          for (let i = 0; i < spread.length; i++) {
            const yawOff = spatial.yaw + spread[i];
            _dir.set(-Math.sin(yawOff) * cosP, sinP, -Math.cos(yawOff) * cosP).normalize();
            callbacks.spawnProjectile({
              origin: _muzzle.clone(),
              direction: _dir.clone(),
              speed: 22.5,
              damage: 11,
              kind: 'plasma_bolt',
              color: 0x38bdf8,
              radius: 0.18,
              staggerStrength: 0.65, // Heavy snare stagger!
            });
          }
          callbacks.spawnMuzzleFlash(_muzzle, _dir, 0x38bdf8, true);
          callbacks.onFireAudio('shotgun');
        }
        if (ai.timer <= 0) {
          ai.netCooldown = 3.2 + Math.random() * 1.4;
          ai.phase = 'recover';
          ai.timer = 0.55;
          ai.maxTimer = 0.55;
        }
      } else if (ai.phase === 'mortar_windup') {
        state.behavior = 'windup';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 6.0, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        chargeLevel = 0.5 + attackProgress * 0.9;
        if (ai.timer <= 0) {
          ai.phase = 'mortar_fire';
          ai.timer = 0.3;
          ai.maxTimer = 0.3;
        }
      } else if (ai.phase === 'mortar_fire') {
        state.behavior = 'attack';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (!ai.hitDone && attackProgress >= 0.2) {
          ai.hitDone = true;
          rig.getMuzzleWorldPos(_muzzle);
          _target.set(playerPos.x, playerPos.y, playerPos.z);
          const v = solveShockBolaArc(
            _muzzle.x,
            _muzzle.y,
            _muzzle.z,
            _target.x,
            _target.y,
            _target.z,
            16.5,
            1.02
          );
          const spd = Math.hypot(v.vx, v.vy, v.vz);
          _dir.set(v.vx / spd, v.vy / spd, v.vz / spd);
          callbacks.spawnProjectile({
            origin: _muzzle.clone(),
            direction: _dir.clone(),
            speed: spd,
            damage: 20,
            kind: 'mortar_canister',
            color: 0x0ea5e9,
            radius: 0.24,
            gravity: 16.5,
            splashRadius: 3.1,
            targetPos: _target.clone(),
            staggerStrength: 0.72,
          });
          callbacks.spawnMuzzleFlash(_muzzle, _dir, 0x7dd3fc, true);
          callbacks.onFireAudio('mortar');
        }
        if (ai.timer <= 0) {
          ai.mortarCooldown = 5.4 + Math.random() * 1.8;
          ai.phase = 'recover';
          ai.timer = 0.62;
          ai.maxTimer = 0.62;
        }
      } else if (ai.phase === 'snipe_windup') {
        state.behavior = 'windup';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 5.2, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        laserActive = true;
        chargeLevel = 0.6 + attackProgress * 1.1;
        if (ai.timer <= 0) {
          ai.phase = 'snipe_fire';
          ai.timer = 0.26;
          ai.maxTimer = 0.26;
        }
      } else if (ai.phase === 'snipe_fire') {
        state.behavior = 'attack';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (!ai.hitDone && attackProgress >= 0.16) {
          ai.hitDone = true;
          rig.getMuzzleWorldPos(_muzzle);
          const cosP = Math.cos(aimPitch);
          const sinP = Math.sin(aimPitch);
          _dir.set(-Math.sin(spatial.yaw) * cosP, sinP, -Math.cos(spatial.yaw) * cosP).normalize();
          callbacks.spawnProjectile({
            origin: _muzzle.clone(),
            direction: _dir.clone(),
            speed: 36.0,
            damage: 22,
            kind: 'rail_slug',
            color: 0x7dd3fc,
            radius: 0.16,
            staggerStrength: 0.56,
          });
          callbacks.spawnMuzzleFlash(_muzzle, _dir, 0x7dd3fc, true);
          callbacks.onFireAudio('rail_slug');
        }
        if (ai.timer <= 0) {
          ai.snipeCooldown = 4.6 + Math.random() * 1.6;
          ai.phase = 'recover';
          ai.timer = 0.58;
          ai.maxTimer = 0.58;
        }
      } else if (ai.phase === 'recover') {
        state.behavior = 'recover';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 4.0, dt);
        ai.timer -= dt;
        if (ai.timer <= 0) ai.phase = 'aim_hold';
      }

      rig.setAimLaser(laserActive, Math.min(34, horizDist + 2));
      rig.setChargeLevel(chargeLevel);

      stepEnemyMovement(spatial, desVx, desVz, world, dt, F5_MIN_FLOOR_Y);
      const speed = Math.hypot(spatial.vx, spatial.vz);

      rig.updateAnimation({
        dt,
        elapsed,
        behavior: state.behavior,
        speedRatio: speed / cfg.moveSpeed,
        localMoveX: 0,
        localMoveZ: speed / cfg.moveSpeed,
        aimPitch,
        attackProgress,
        attackVariant: 0,
        flinchTimer: state.flinchTimer,
        flinchDirX: state.flinchDirX,
        staggerTimer: 0,
        deadProgress: 0,
        weakpointExposed: state.weakpoint.exposed,
        weakpointBroken: state.weakpoint.broken,
        shieldActive: false,
        phase: 1,
        airborneHeight: 0,
      });
    },
  };
}
