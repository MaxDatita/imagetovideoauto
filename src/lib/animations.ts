import { AnimationType, AnimationConfig } from './types';

// Standard animations for when smart framing is active
const STANDARD_ANIMATION_TYPES: AnimationType[] = [
  'zoomIn',
  'zoomOut',
  'panLeft',
  'panRight',
  'panUp',
  'panDown',
  'panDiagonalTL_BR',
  'panDiagonalTR_BL',
  'panDiagonalBL_TR',
  'panDiagonalBR_TL',
  'zoomPan',
];

// Smart animations for when NO face is detected
// These are conservative and focus on the upper area where faces typically are
const SMART_NO_FACE_ANIMATIONS: AnimationType[] = [
  'fade',              // No movement - safe
  'zoomToFace',        // Zoom towards upper area
  'zoomIn',            // Subtle zoom in
  'panUp',             // Pan upwards (shows face if there)
  'panLeft',           // Gentle horizontal pan
  'panRight',          // Gentle horizontal pan
  'zoomRotateLeft',    // Zoom with subtle rotation
  'zoomRotateRight',   // Zoom with subtle rotation
  'tiltLeft',          // Subtle tilt
  'tiltRight',         // Subtle tilt
];

export function generateRandomAnimation(
  excludeType?: AnimationType,
  preferSafeMoves: boolean = false // NEW: Use safe animations when no face detected
): AnimationConfig {
  const intensity = 0.15; // Fixed 15% intensity

  // Choose animation pool based on whether we want safe moves
  let availableTypes = preferSafeMoves ? SMART_NO_FACE_ANIMATIONS : STANDARD_ANIMATION_TYPES;

  if (excludeType) {
    availableTypes = availableTypes.filter(t => t !== excludeType);
  }

  const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];

  return createAnimationConfig(type, intensity);
}

function createAnimationConfig(type: AnimationType, intensity: number): AnimationConfig {
  const maxTranslate = 108; // For 150% scaled image: (1620-1080)/2 * 0.2 = 108px for 20% movement
  const actualTranslate = maxTranslate * intensity / 0.15; // Scale based on intensity

  switch (type) {
    case 'zoomIn':
      return {
        type,
        intensity,
        scale: [1.0, 1.15],
        translate: { x: [0, 0], y: [0, 0] },
      };

    case 'zoomOut':
      return {
        type,
        intensity,
        scale: [1.15, 1.0],
        translate: { x: [0, 0], y: [0, 0] },
      };

    case 'panLeft':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: { x: [actualTranslate, -actualTranslate], y: [0, 0] },
      };

    case 'panRight':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: { x: [-actualTranslate, actualTranslate], y: [0, 0] },
      };

    case 'panUp':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: { x: [0, 0], y: [actualTranslate, -actualTranslate] },
      };

    case 'panDown':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: { x: [0, 0], y: [-actualTranslate, actualTranslate] },
      };

    case 'panDiagonalTL_BR':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [-actualTranslate, actualTranslate],
          y: [-actualTranslate, actualTranslate]
        },
      };

    case 'panDiagonalTR_BL':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [actualTranslate, -actualTranslate],
          y: [-actualTranslate, actualTranslate]
        },
      };

    case 'panDiagonalBL_TR':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [-actualTranslate, actualTranslate],
          y: [actualTranslate, -actualTranslate]
        },
      };

    case 'panDiagonalBR_TL':
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [actualTranslate, -actualTranslate],
          y: [actualTranslate, -actualTranslate]
        },
      };

    case 'zoomPan':
      const direction = Math.floor(Math.random() * 4);
      let xTranslate: [number, number] = [0, 0];
      let yTranslate: [number, number] = [0, 0];

      switch (direction) {
        case 0: // Right
          xTranslate = [-actualTranslate / 2, actualTranslate / 2];
          break;
        case 1: // Left
          xTranslate = [actualTranslate / 2, -actualTranslate / 2];
          break;
        case 2: // Down
          yTranslate = [-actualTranslate / 2, actualTranslate / 2];
          break;
        case 3: // Up
          yTranslate = [actualTranslate / 2, -actualTranslate / 2];
          break;
      }

      return {
        type,
        intensity,
        scale: [1.0, 1.15],
        translate: { x: xTranslate, y: yTranslate },
      };

    // ============ NEW ANIMATIONS ============

    case 'fade':
      // Static image - no movement, no zoom
      // Good for portraits where you don't want to risk cutting the face
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: { x: [0, 0], y: [0, 0] },
      };

    case 'zoomToFace':
      // Zoom in towards upper area (where faces typically are)
      // Starts centered, zooms in while moving slightly upward
      return {
        type,
        intensity,
        scale: [1.0, 1.12],
        translate: {
          x: [0, 0],
          y: [0, -actualTranslate * 0.8] // Move upward to keep face centered
        },
      };

    case 'zoomRotateLeft':
      // Zoom with subtle left rotation (1-2 degrees)
      return {
        type,
        intensity,
        scale: [1.0, 1.1],
        translate: { x: [0, 0], y: [0, 0] },
        rotate: [0, -1.5], // Subtle 1.5° counter-clockwise
      };

    case 'zoomRotateRight':
      // Zoom with subtle right rotation (1-2 degrees)
      return {
        type,
        intensity,
        scale: [1.0, 1.1],
        translate: { x: [0, 0], y: [0, 0] },
        rotate: [0, 1.5], // Subtle 1.5° clockwise
      };

    case 'tiltLeft':
      // Subtle left tilt without zoom
      // Creates a dynamic "looking around" effect
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [actualTranslate * 0.3, -actualTranslate * 0.3],
          y: [0, 0]
        },
        rotate: [-1, 1], // Tilt from -1° to +1°
      };

    case 'tiltRight':
      // Subtle right tilt without zoom
      return {
        type,
        intensity,
        scale: [1.0, 1.0],
        translate: {
          x: [-actualTranslate * 0.3, actualTranslate * 0.3],
          y: [0, 0]
        },
        rotate: [1, -1], // Tilt from +1° to -1°
      };

    default:
      throw new Error(`Unknown animation type: ${type}`);
  }
}

export function generateAnimationSequence(imageCount: number, hasSmartFraming: boolean[] = []): AnimationConfig[] {
  const animations: AnimationConfig[] = [];
  let lastType: AnimationType | undefined;

  for (let i = 0; i < imageCount; i++) {
    // Use safe animations if this image doesn't have smart framing
    const preferSafe = hasSmartFraming.length > 0 && !hasSmartFraming[i];

    const animation = generateRandomAnimation(lastType, preferSafe);
    animations.push(animation);
    lastType = animation.type;

    if (preferSafe) {
      console.log(`🎨 Image ${i + 1}: Using SAFE animation (no face detected) - ${animation.type}`);
    }
  }

  return animations;
}
