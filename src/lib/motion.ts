import type { Transition, Variants } from 'motion/react';

/** Single easing curve shared across the entire BillShrink UI. */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

/** Durations strictly constrained to 150–400ms (seconds for Motion). */
export const MOTION_DURATION = {
  fast: 0.16,
  normal: 0.26,
  slow: 0.38,
} as const;

export const MOTION_TRANSITION: Transition = {
  duration: MOTION_DURATION.normal,
  ease: MOTION_EASE,
};

/** Transform + opacity only — zero layout shift (CLS ~ 0). */
export const fadeUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE,
    },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const staggerItemVariants: Variants = fadeUpVariants;

/** Returns a reduced-motion-safe transition. */
export function resolveMotionTransition(
  shouldReduceMotion: boolean | null,
  duration: number = MOTION_DURATION.normal,
): Transition {
  if (shouldReduceMotion) {
    return { duration: 0.01 };
  }
  return {
    duration,
    ease: MOTION_EASE,
  };
}

/** Returns fade-up variants with transform removed when reduced motion is enabled. */
export function resolveFadeUpVariants(shouldReduceMotion: boolean | null): Variants {
  if (shouldReduceMotion) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.01 } },
      exit: { opacity: 0, transition: { duration: 0.01 } },
    };
  }
  return fadeUpVariants;
}
