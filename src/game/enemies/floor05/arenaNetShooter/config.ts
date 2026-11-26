import type { EnemyArchetypeConfig } from '../../core/types';

export const ARENA_NET_SHOOTER_CONFIG: EnemyArchetypeConfig = {
  id: 'arena_net_shooter',
  displayName: 'ARENA NET-SHOOTER',
  roleSubtitle: 'RETIARIUS ELEVATED SNARE-WEB HUNTER',
  tier: 'normal',
  maxHp: 205,
  moveSpeed: 4.1,
  sprintSpeed: 5.5,
  collisionRadius: 0.52,
  height: 2.02,
  preferredMinRange: 8.5,
  preferredMaxRange: 26.0,
  detectRange: 34.0,
  scoreValue: 250,
  weakpointIntel:
    'Target the Arena Net-Shooter’s twin glowing CYAN SHOULDER SNARE-COILS above its collar to short-circuit its snare launcher!',
  weakpoint: {
    id: 'snare_coils',
    label: 'SHOULDER SNARE-COILS',
    damageMultiplier: 2.25,
    breakThreshold: 80,
    breakBonusDamage: 74,
    staggerDuration: 2.35,
    requiresExposedWindow: false,
    repeatable: false,
    repeatCooldown: 0,
  },
};
