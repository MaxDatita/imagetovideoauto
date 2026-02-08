import { AnimationConfig } from './types';
import { FacePosition } from './faceDetection';
import { generateUltraSafeAnimation } from './ultraSafeAnimations';

/**
 * Generate ultra-safe animation focused on detected face position
 *
 * This combines the best of both worlds:
 * 1. Ultra-safe animations (no risk of black spaces)
 * 2. Smart positioning based on actual face location
 *
 * When face is detected: centers animation on face
 * When no face: defaults to upper area (y = 0.3)
 */
export function generateUltraSafeWithFaceDetection(
  facePosition: FacePosition,
  excludeType?: string
): AnimationConfig {
  // Generate base ultra-safe animation
  const baseAnimation = generateUltraSafeAnimation(excludeType as any);

  // If no face is detected, keep the base ultra-safe framing as-is.
  // This already biases to the upper area where faces are usually located.
  if (!facePosition.detected) {
    console.log('🎯 Ultra-safe animation (no face detected): using base upper framing', {
      animationType: baseAnimation.type,
      translateY: baseAnimation.translate.y,
    });
    return baseAnimation;
  }

  // With 200% base image (3840px), translateY determines which normalized Y is centered:
  // centeredY = 0.5 - translateY / baseImageHeight
  const baseImageHeight = 3840;
  const viewportHeight = 1920;

  // Keep the same motion shape, only shift both keyframes by the same delta.
  const baseCenterTranslateY =
    (baseAnimation.translate.y[0] + baseAnimation.translate.y[1]) / 2;
  const targetCenterTranslateY = (0.5 - facePosition.y) * baseImageHeight;
  const desiredDelta = targetCenterTranslateY - baseCenterTranslateY;

  // Compute exact safe delta range so BOTH keyframes remain inside the viewport.
  const minScale = Math.min(baseAnimation.scale[0], baseAnimation.scale[1]);
  const maxScale = Math.max(baseAnimation.scale[0], baseAnimation.scale[1]);
  const minSafeTranslate = (baseImageHeight * minScale - viewportHeight) / 2;
  const maxSafeTranslate = (baseImageHeight * maxScale - viewportHeight) / 2;
  const strictSafeTranslate = Math.min(minSafeTranslate, maxSafeTranslate);

  const deltaMinForStart = -strictSafeTranslate - baseAnimation.translate.y[0];
  const deltaMaxForStart = strictSafeTranslate - baseAnimation.translate.y[0];
  const deltaMinForEnd = -strictSafeTranslate - baseAnimation.translate.y[1];
  const deltaMaxForEnd = strictSafeTranslate - baseAnimation.translate.y[1];

  const safeDeltaMin = Math.max(deltaMinForStart, deltaMinForEnd);
  const safeDeltaMax = Math.min(deltaMaxForStart, deltaMaxForEnd);
  const safeDelta = Math.max(safeDeltaMin, Math.min(safeDeltaMax, desiredDelta));

  console.log('🎯 Ultra-safe animation with face detection:', {
    faceDetected: true,
    faceY: facePosition.y.toFixed(3),
    baseCenterTranslateY: baseCenterTranslateY.toFixed(0),
    targetCenterTranslateY: targetCenterTranslateY.toFixed(0),
    desiredDelta: desiredDelta.toFixed(0),
    safeDeltaRange: [safeDeltaMin.toFixed(0), safeDeltaMax.toFixed(0)],
    appliedDelta: safeDelta.toFixed(0),
    strictSafeTranslate: strictSafeTranslate.toFixed(0),
    animationType: baseAnimation.type,
  });

  // Apply safe shift to all translate.y values.
  const adjustedAnimation: AnimationConfig = {
    ...baseAnimation,
    translate: {
      x: baseAnimation.translate.x,
      y: [
        baseAnimation.translate.y[0] + safeDelta,
        baseAnimation.translate.y[1] + safeDelta,
      ],
    },
  };

  return adjustedAnimation;
}

/**
 * Generate sequence of ultra-safe animations with face detection
 */
export function generateUltraSafeSequenceWithFaces(
  facePositions: FacePosition[]
): AnimationConfig[] {
  const animations: AnimationConfig[] = [];
  let lastType: string | undefined;

  for (let i = 0; i < facePositions.length; i++) {
    const animation = generateUltraSafeWithFaceDetection(facePositions[i], lastType);
    animations.push(animation);
    lastType = animation.type;

    console.log(`🔒 Image ${i + 1}: Ultra-safe + face-aware (${animation.type})`);
  }

  return animations;
}
