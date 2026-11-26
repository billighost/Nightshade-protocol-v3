import type { EnemyArchetypeConfig } from '../../core/types';

export const PLASMA_SPEAR_HOPLITE_CONFIG: EnemyArchetypeConfig = {
  id: 'plasma_spear_hoplite',
  displayName: 'PLASMA-SPEAR HOPLITE',
  roleSubtitle: 'SPARTAN PHALANX POLEARM VANGUARD',
  tier: 'normal',
  maxHp: 225,
  moveSpeed: 4.5,
  sprintSpeed: 6.4,
  collisionRadius: 0.56,
  height: 2.1,
  preferredMinRange: 2.4,
  preferredMaxRange: 13.5,
  detectRange: 30.0,
  scoreValue: 260,
  startsWithShield: false,
  weakpointIntel:
    'Flank or stagger the Plasma-Spear Hoplite and shatter its glowing DORSAL PHALANX CAPACITOR!',
  weakpoint: {
    id: 'dorsal_capacitor',
    label: 'DORSAL PHALANX CAPACITOR',
    damageMultiplier: 2.15,
    breakThreshold: 85,
    breakBonusDamage: 72,
    staggerDuration: 2.2,
    requiresExposedWindow: false,
    repeatable: false,
    repeatCooldown: 0,
    breaksShield: true,
  },
};
