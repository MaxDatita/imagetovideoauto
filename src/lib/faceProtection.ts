import { AnimationConfig } from './types';
import { FacePosition } from './faceDetection';

/**
 * Adjust animation to prevent cutting the face WITHOUT applying zoom
 *
 * This is used when smart framing is OFF but we still want to protect the face
 * from being cut out of frame.
 *
 * Strategy:
 * - Detect where the face is (top, bottom, left, right)
 * - Limit translate movements that would push the face out of frame
 * - Do NOT apply scale changes (keep it at 1.0)
 * - Do NOT center the face (keep it where it is)
 */
export function protectFaceWithoutZoom(
  animation: AnimationConfig,
  facePosition: FacePosition
): AnimationConfig {
  if (!facePosition.detected) {
    // No face detected, return animation as-is
    return animation;
  }

  console.log('🛡️ Protecting face without zoom:', {
    facePosition: { x: facePosition.x.toFixed(3), y: facePosition.y.toFixed(3) },
    originalAnimation: animation.type
  });

  // Image dimensions at 150% scale
  const imageWidth = 1620;
  const imageHeight = 2880;
  const viewportWidth = 1080;
  const viewportHeight = 1920;

  // Face position in pixels
  const faceXpx = facePosition.x * imageWidth;
  const faceYpx = facePosition.y * imageHeight;

  // Face bounding box
  const faceWidthPx = facePosition.width * imageWidth;
  const faceHeightPx = facePosition.height * imageHeight;

  // Calculate face edges
  const faceLeft = faceXpx - faceWidthPx / 2;
  const faceRight = faceXpx + faceWidthPx / 2;
  const faceTop = faceYpx - faceHeightPx / 2;
  const faceBottom = faceYpx + faceHeightPx / 2;

  // Image center (where viewport is centered)
  const imageCenterX = imageWidth / 2;
  const imageCenterY = imageHeight / 2;

  // Viewport edges in image coordinates
  const viewportLeft = imageCenterX - viewportWidth / 2;
  const viewportRight = imageCenterX + viewportWidth / 2;
  const viewportTop = imageCenterY - viewportHeight / 2;
  const viewportBottom = imageCenterY + viewportHeight / 2;

  // First, ensure scale is always >= 1.1 to prevent black spaces
  // This MUST be done BEFORE calculating safe translate limits
  const MIN_SAFE_SCALE = 1.1; // Increased from 1.05 for more safety margin
  const safeScale: [number, number] = [
    Math.max(animation.scale[0], MIN_SAFE_SCALE),
    Math.max(animation.scale[1], MIN_SAFE_SCALE),
  ];

  // Calculate effective image dimensions with the safe scale
  const effectiveImageWidth = imageWidth * Math.max(safeScale[0], safeScale[1]);
  const effectiveImageHeight = imageHeight * Math.max(safeScale[0], safeScale[1]);

  // Maximum safe translate based on ACTUAL scale (not base 1.0)
  const maxSafeTranslateX = (effectiveImageWidth - viewportWidth) / 2;
  const maxSafeTranslateY = (effectiveImageHeight - viewportHeight) / 2;

  console.log('🔍 Effective dimensions:', {
    baseImage: { w: imageWidth, h: imageHeight },
    safeScale: safeScale.map(s => s.toFixed(2)),
    effectiveImage: { w: effectiveImageWidth.toFixed(0), h: effectiveImageHeight.toFixed(0) },
    maxSafeTranslate: { x: maxSafeTranslateX.toFixed(0), y: maxSafeTranslateY.toFixed(0) }
  });

  // Calculate how much we can safely move without cutting the face
  // Translate moves the image, so:
  // - Positive translateX moves image right (face moves left in viewport)
  // - Negative translateX moves image left (face moves right in viewport)
  // - Positive translateY moves image down (face moves up in viewport)
  // - Negative translateY moves image up (face moves down in viewport)

  // For face to stay visible after translate:
  // faceLeft - translateX >= viewportLeft
  // faceRight - translateX <= viewportRight
  // faceTop - translateY >= viewportTop
  // faceBottom - translateY <= viewportBottom

  // Solve for safe translateX range:
  const minTranslateX = -(faceRight - viewportRight); // Most negative X allowed
  const maxTranslateX = -(faceLeft - viewportLeft);   // Most positive X allowed

  // Solve for safe translateY range:
  const minTranslateY = -(faceBottom - viewportBottom); // Most negative Y allowed
  const maxTranslateY = -(faceTop - viewportTop);       // Most positive Y allowed

  // Clamp to absolute max translate possible
  const safeMinX = Math.max(minTranslateX, -maxSafeTranslateX);
  const safeMaxX = Math.min(maxTranslateX, maxSafeTranslateX);
  const safeMinY = Math.max(minTranslateY, -maxSafeTranslateY);
  const safeMaxY = Math.min(maxTranslateY, maxSafeTranslateY);

  console.log('📏 Safe translate ranges:', {
    safeX: { min: safeMinX.toFixed(0), max: safeMaxX.toFixed(0) },
    safeY: { min: safeMinY.toFixed(0), max: safeMaxY.toFixed(0) }
  });

  // Clamp the animation translate values to safe ranges
  const clamp = (value: number, min: number, max: number): number => {
    return Math.max(min, Math.min(max, value));
  };

  const protectedTranslateX: [number, number] = [
    clamp(animation.translate.x[0], safeMinX, safeMaxX),
    clamp(animation.translate.x[1], safeMinX, safeMaxX),
  ];

  const protectedTranslateY: [number, number] = [
    clamp(animation.translate.y[0], safeMinY, safeMaxY),
    clamp(animation.translate.y[1], safeMinY, safeMaxY),
  ];

  // Check if we had to clamp (meaning original animation would cut the face)
  const wasClampedX =
    animation.translate.x[0] !== protectedTranslateX[0] ||
    animation.translate.x[1] !== protectedTranslateX[1];

  const wasClampedY =
    animation.translate.y[0] !== protectedTranslateY[0] ||
    animation.translate.y[1] !== protectedTranslateY[1];

  if (wasClampedX || wasClampedY) {
    console.log('⚠️ Animation was adjusted to protect face:', {
      original: {
        x: animation.translate.x.map(v => v.toFixed(0)),
        y: animation.translate.y.map(v => v.toFixed(0))
      },
      protected: {
        x: protectedTranslateX.map(v => v.toFixed(0)),
        y: protectedTranslateY.map(v => v.toFixed(0))
      }
    });
  }

  // Log if scale was adjusted
  if (animation.scale[0] < MIN_SAFE_SCALE || animation.scale[1] < MIN_SAFE_SCALE) {
    console.log('⚠️ Scale adjusted to prevent black spaces:', {
      original: animation.scale.map(s => s.toFixed(2)),
      adjusted: safeScale.map(s => s.toFixed(2))
    });
  }

  // Return adjusted animation (safe scale + protected translate)
  return {
    ...animation,
    scale: safeScale,
    translate: {
      x: protectedTranslateX,
      y: protectedTranslateY,
    },
  };
}
