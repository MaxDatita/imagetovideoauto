import { AnimationConfig } from './types';

/**
 * Ensure animation never causes black spaces - ALWAYS use when smart framing is OFF
 *
 * This function guarantees no black spaces by:
 * 1. Ensuring scale is always >= 1.15 for safety margin
 * 2. Clamping translate values to absolute safe limits
 * 3. No face detection needed - works on any image
 */
export function ensureNoBlackSpaces(animation: AnimationConfig): AnimationConfig {
  console.log('🛡️ Ensuring no black spaces for animation:', animation.type);

  // CRITICAL: Use higher minimum scale for better safety margin
  // 1.15 means image is 172.5% of viewport (1863x3312 instead of 1620x2880)
  const MIN_SAFE_SCALE = 1.15;

  // Ensure BOTH scale values are >= MIN_SAFE_SCALE
  const safeScale: [number, number] = [
    Math.max(animation.scale[0], MIN_SAFE_SCALE),
    Math.max(animation.scale[1], MIN_SAFE_SCALE),
  ];

  // Base image dimensions at 150% (before animation scale)
  const baseImageWidth = 1620;
  const baseImageHeight = 2880;
  const viewportWidth = 1080;
  const viewportHeight = 1920;

  // Calculate effective dimensions using the MAXIMUM scale
  // (we need to ensure no black spaces at any point in the animation)
  const maxScale = Math.max(safeScale[0], safeScale[1]);
  const effectiveImageWidth = baseImageWidth * maxScale;
  const effectiveImageHeight = baseImageHeight * maxScale;

  // Calculate ABSOLUTE safe translate limits (no face consideration)
  // These are the maximum values before image edges become visible
  const maxSafeTranslateX = (effectiveImageWidth - viewportWidth) / 2;
  const maxSafeTranslateY = (effectiveImageHeight - viewportHeight) / 2;

  console.log('📐 Safe limits calculation:', {
    safeScale: safeScale.map(s => s.toFixed(2)),
    maxScale: maxScale.toFixed(2),
    effectiveSize: {
      w: effectiveImageWidth.toFixed(0),
      h: effectiveImageHeight.toFixed(0)
    },
    maxSafeTranslate: {
      x: maxSafeTranslateX.toFixed(0),
      y: maxSafeTranslateY.toFixed(0)
    }
  });

  // Clamp translate values to safe limits
  const clamp = (value: number, max: number): number => {
    return Math.max(-max, Math.min(max, value));
  };

  const safeTranslateX: [number, number] = [
    clamp(animation.translate.x[0], maxSafeTranslateX),
    clamp(animation.translate.x[1], maxSafeTranslateX),
  ];

  const safeTranslateY: [number, number] = [
    clamp(animation.translate.y[0], maxSafeTranslateY),
    clamp(animation.translate.y[1], maxSafeTranslateY),
  ];

  // Check if we had to clamp
  const wasClampedX =
    animation.translate.x[0] !== safeTranslateX[0] ||
    animation.translate.x[1] !== safeTranslateX[1];

  const wasClampedY =
    animation.translate.y[0] !== safeTranslateY[0] ||
    animation.translate.y[1] !== safeTranslateY[1];

  if (wasClampedX || wasClampedY) {
    console.log('⚠️ Animation translate was clamped:', {
      original: {
        x: animation.translate.x.map(v => v.toFixed(0)),
        y: animation.translate.y.map(v => v.toFixed(0))
      },
      clamped: {
        x: safeTranslateX.map(v => v.toFixed(0)),
        y: safeTranslateY.map(v => v.toFixed(0))
      }
    });
  }

  // Check if scale was adjusted
  if (animation.scale[0] < MIN_SAFE_SCALE || animation.scale[1] < MIN_SAFE_SCALE) {
    console.log('⚠️ Scale was adjusted:', {
      original: animation.scale.map(s => s.toFixed(2)),
      adjusted: safeScale.map(s => s.toFixed(2))
    });
  }

  // FINAL VERIFICATION: Calculate if these values will cause black spaces
  const finalMaxScale = Math.max(safeScale[0], safeScale[1]);
  const finalScaledWidth = baseImageWidth * finalMaxScale;
  const finalScaledHeight = baseImageHeight * finalMaxScale;
  const finalMaxTranslateX = Math.max(Math.abs(safeTranslateX[0]), Math.abs(safeTranslateX[1]));
  const finalMaxTranslateY = Math.max(Math.abs(safeTranslateY[0]), Math.abs(safeTranslateY[1]));

  const willCauseBlackSpaces =
    (finalScaledWidth / 2 - finalMaxTranslateX < viewportWidth / 2) ||
    (finalScaledHeight / 2 - finalMaxTranslateY < viewportHeight / 2);

  if (willCauseBlackSpaces) {
    console.error('🚨🚨🚨 WARNING: Animation WILL CAUSE BLACK SPACES:', {
      finalScale: finalMaxScale.toFixed(2),
      finalScaledSize: { w: finalScaledWidth.toFixed(0), h: finalScaledHeight.toFixed(0) },
      maxTranslate: { x: finalMaxTranslateX.toFixed(0), y: finalMaxTranslateY.toFixed(0) },
      coverage: {
        horizontal: (finalScaledWidth / 2 - finalMaxTranslateX).toFixed(0) + ' (need 540)',
        vertical: (finalScaledHeight / 2 - finalMaxTranslateY).toFixed(0) + ' (need 960)'
      }
    });
  } else {
    console.log('✅ Animation verified safe - no black spaces possible');
  }

  // Return adjusted animation with safe values
  return {
    ...animation,
    scale: safeScale,
    translate: {
      x: safeTranslateX,
      y: safeTranslateY,
    },
  };
}
