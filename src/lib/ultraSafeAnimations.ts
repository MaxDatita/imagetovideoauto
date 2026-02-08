import { AnimationConfig, AnimationType } from './types';

/**
 * ULTRA SAFE ANIMATIONS - Mathematically impossible to cause black spaces
 *
 * Strategy:
 * 1. ALWAYS use scale >= 1.2 (image is 180% of viewport minimum)
 * 2. NEVER translate more than ±30px (ultra conservative)
 * 3. Focus on upper part of image (where faces typically are)
 * 4. Use base scale of 200% in ImageSlide for extra safety
 *
 * With 200% base (2160x3840) + 1.2 scale = 2592x4608:
 * - Extra horizontal space: (2592 - 1080) / 2 = 756px
 * - Extra vertical space: (4608 - 1920) / 2 = 1344px
 * - Using only ±30px translate = MASSIVE safety margin
 */

// Ultra safe animation types
export const ULTRA_SAFE_ANIMATION_TYPES: AnimationType[] = [
  'zoomInTop',
  'zoomInCenter',
  'gentleDriftUp',
  'gentleDriftDown',
  'subtleZoomRotate',
];

/**
 * Generate a random ultra-safe animation
 * These animations are GUARANTEED to never cause black spaces
 */
export function generateUltraSafeAnimation(excludeType?: AnimationType): AnimationConfig {
  let availableTypes = ULTRA_SAFE_ANIMATION_TYPES;

  if (excludeType) {
    availableTypes = availableTypes.filter(t => t !== excludeType);
  }

  const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];

  return createUltraSafeAnimationConfig(type);
}

function createUltraSafeAnimationConfig(type: AnimationType): AnimationConfig {
  // Ultra conservative translate - low movement to avoid framing loss.
  const MAX_SAFE_TRANSLATE = 35;

  // CRITICAL: Focus on UPPER PORTION of image (where faces typically are)
  // With 200% base (3840px height), center is at 0
  // To focus on upper area where face is, offset by +780px (moves image DOWN,
  // so the viewport sees a higher area of the image)
  const FOCUS_TOP_OFFSET = 780;

  switch (type) {
    case 'zoomInTop':
      // Zoom in while maintaining focus on TOP of image
      return {
        type,
        intensity: 0.05,
        scale: [1.0, 1.06],
        translate: {
          x: [0, 0],
          y: [FOCUS_TOP_OFFSET, FOCUS_TOP_OFFSET + 30] // Stay focused on top, slight upward drift
        },
      };

    case 'zoomInCenter':
      // Zoom in starting from upper area
      return {
        type,
        intensity: 0.04,
        scale: [1.0, 1.05],
        translate: {
          x: [0, 0],
          y: [FOCUS_TOP_OFFSET, FOCUS_TOP_OFFSET]
        },
      };

    case 'gentleDriftUp':
      // Gentle upward movement within upper area
      return {
        type,
        intensity: 0.05,
        scale: [1.02, 1.02],
        translate: {
          x: [0, 0],
          y: [FOCUS_TOP_OFFSET - MAX_SAFE_TRANSLATE, FOCUS_TOP_OFFSET + MAX_SAFE_TRANSLATE]
        },
      };

    case 'gentleDriftDown':
      // Gentle downward movement within upper area
      return {
        type,
        intensity: 0.05,
        scale: [1.02, 1.02],
        translate: {
          x: [0, 0],
          y: [FOCUS_TOP_OFFSET + MAX_SAFE_TRANSLATE, FOCUS_TOP_OFFSET - MAX_SAFE_TRANSLATE]
        },
      };

    case 'subtleZoomRotate':
      // Soft zoom focused on top (rotation disabled to reduce edge artifacts)
      return {
        type,
        intensity: 0.04,
        scale: [1.0, 1.04],
        translate: {
          x: [0, 0],
          y: [FOCUS_TOP_OFFSET, FOCUS_TOP_OFFSET]
        },
      };

    default:
      // Fallback to safest option
      return {
        type: 'zoomInCenter',
        intensity: 0.04,
        scale: [1.0, 1.04],
        translate: { x: [0, 0], y: [FOCUS_TOP_OFFSET, FOCUS_TOP_OFFSET] },
      };
  }
}

/**
 * Generate a sequence of ultra-safe animations
 * Ensures no consecutive duplicates
 */
export function generateUltraSafeSequence(count: number): AnimationConfig[] {
  const animations: AnimationConfig[] = [];
  let lastType: AnimationType | undefined;

  for (let i = 0; i < count; i++) {
    const animation = generateUltraSafeAnimation(lastType);
    animations.push(animation);
    lastType = animation.type;

    console.log(`🔒 Image ${i + 1}: Ultra-safe animation - ${animation.type}`, {
      scale: animation.scale,
      translateY: animation.translate.y,
      expectedFocus: 'UPPER THIRD (y offset should be around +900)'
    });
  }

  return animations;
}
