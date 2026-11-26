import type { EnemyArchetypeConfig } from '../../core/types';

export const SHIELD_CHARIOT_BRUTE_CONFIG: EnemyArchetypeConfig = {
  id: 'shield_chariot_brute',
  displayName: 'SHIELD-CHARIOT BRUTE',
  roleSubtitle: 'HORNED PROW-RAM SIEGE JUGGERNAUT',
  tier: 'normal',
  maxHp: 340,
  moveSpeed: 3.55,
  sprintSpeed: 5.1,
  collisionRadius: 0.78,
  height: 2.48,
  preferredMinRange: 3.0,
  preferredMaxRange: 14.5,
  detectRange: 30.0,
  scoreValue: 340,
  startsWithShield: true,
  weakpointIntel:
    'Dodge the Brute’s Chariot Bull-Rush and shred his exposed DORSAL BOOSTER REACTOR to shatter his Prow Shield!',
  weakpoint: {
    id: 'dorsal_booster',
    label: 'DORSAL BOOSTER REACTOR',
    damageMultiplier: 2.35,
    breakThreshold: 105,
    breakBonusDamage: 95,
    staggerDuration: 2.6,
    requiresExposedWindow: false,
    repeatable: false,
    repeatCooldown: 0,
    breaksShield: true,
  },
};
