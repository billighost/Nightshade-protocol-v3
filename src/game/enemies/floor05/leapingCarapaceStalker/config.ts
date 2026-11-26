import type { EnemyArchetypeConfig } from '../../core/types';

export const LEAPING_CARAPACE_STALKER_CONFIG: EnemyArchetypeConfig = {
  id: 'leaping_carapace_stalker',
  displayName: 'LEAPING CARAPACE STALKER',
  roleSubtitle: 'AGILE BIO-ARMORED ARENA PREDATOR',
  tier: 'normal',
  maxHp: 195,
  moveSpeed: 5.8,
  sprintSpeed: 8.2,
  collisionRadius: 0.58,
  height: 1.58,
  preferredMinRange: 1.9,
  preferredMaxRange: 11.5,
  detectRange: 30.0,
  scoreValue: 255,
  weakpointIntel:
    'Punish the Stalker mid-crouch or flank its glowing EMERALD DORSAL CARAPACE CREST to shatter its leap momentum!',
  weakpoint: {
    id: 'carapace_crest',
    label: 'DORSAL CARAPACE CREST',
    damageMultiplier: 2.3,
    breakThreshold: 75,
    breakBonusDamage: 72,
    staggerDuration: 2.35,
    requiresExposedWindow: false,
    repeatable: false,
    repeatCooldown: 0,
  },
};
