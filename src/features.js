/**
 * Centralized feature toggle switches.
 * Flip any boolean below to enable or disable optional UX features.
 */
export const FEATURES = {
  /** Press-and-hold on an adjacent monster to repeat melee attacks (mouse & touch). */
  holdRepeatAttack: true,

  /** Press-and-hold on the hero's own tile to repeatedly wait/rest in place. */
  holdRepeatSelfWait: true,

  /** Render a pulsing isometric indicator on the held tile while press-and-hold is active. */
  holdRepeatVisualFeedback: true,

  /** Show floating +HP text above the hero when recovering HP. */
  heroHealFloatingText: false,
};
