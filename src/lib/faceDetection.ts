import * as faceapi from '@vladmandic/face-api';

export interface FacePosition {
  x: number; // Normalized 0-1
  y: number; // Normalized 0-1
  width: number; // Normalized 0-1
  height: number; // Normalized 0-1
  detected: boolean;
}

// Flag to track if models are loaded
let modelsLoaded = false;

async function tryLoadModelsFromUri(modelUrl: string): Promise<void> {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
    faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
  ]);
}

/**
 * Load face-api.js models (only once)
 */
async function loadModels(): Promise<void> {
  if (modelsLoaded) return;

  try {
    console.log('🔄 Loading face detection models...');

    const modelSources = [
      '/models', // Local-first (public/models)
      'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model', // Fallback
    ];

    let loaded = false;
    let lastError: unknown = null;

    for (const source of modelSources) {
      try {
        await tryLoadModelsFromUri(source);
        loaded = true;
        console.log(`✅ Face detection models loaded from: ${source}`);
        break;
      } catch (error) {
        lastError = error;
        console.warn(`⚠️ Failed loading face models from ${source}`, error);
      }
    }

    if (!loaded) {
      throw lastError ?? new Error('Failed to load face detection models from all sources');
    }

    modelsLoaded = true;
  } catch (error) {
    console.error('❌ Failed to load face detection models:', error);
    throw error;
  }
}

export async function detectFaceInImage(_imagePath: string): Promise<FacePosition> {
  // For now, return center position with conservative area
  return {
    x: 0.5,
    y: 0.35,
    width: 0.4,
    height: 0.3,
    detected: false,
  };
}

/**
 * REAL FACE DETECTION using face-api.js
 */
export async function detectFaceInImageElement(img: HTMLImageElement): Promise<FacePosition> {
  try {
    // Ensure models are loaded
    await loadModels();

    console.log('🔍 Detecting face in image...');

    // Detect face using TinyFaceDetector (fast and accurate)
    const detection = await faceapi
      .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({
        inputSize: 512,
        scoreThreshold: 0.35, // Slightly lower threshold to reduce missed faces
      }));

    if (!detection) {
      console.log('⚠️ No face detected in image');
      return {
        x: 0.5,
        y: 0.35,
        width: 0.4,
        height: 0.3,
        detected: false,
      };
    }

    // Extract face bounding box
    const box = detection.box;
    const imgWidth = img.naturalWidth || img.width;
    const imgHeight = img.naturalHeight || img.height;

    // Calculate center of face
    const faceCenterX = (box.x + box.width / 2) / imgWidth;
    const faceCenterY = (box.y + box.height / 2) / imgHeight;

    // Normalize face size
    const faceWidth = box.width / imgWidth;
    const faceHeight = box.height / imgHeight;

    // Add some margin around detected face (15% on each side)
    const margin = 0.15;
    const adjustedWidth = Math.min(faceWidth * (1 + margin * 2), 0.9);
    const adjustedHeight = Math.min(faceHeight * (1 + margin * 2), 0.9);

    console.log('✅ Face detected!', {
      position: { x: faceCenterX.toFixed(3), y: faceCenterY.toFixed(3) },
      size: { w: adjustedWidth.toFixed(3), h: adjustedHeight.toFixed(3) },
      originalBox: { x: box.x, y: box.y, w: box.width, h: box.height },
      confidence: detection.score.toFixed(3)
    });

    return {
      x: faceCenterX,
      y: faceCenterY,
      width: adjustedWidth,
      height: adjustedHeight,
      detected: true,
    };
  } catch (error) {
    console.error('❌ Face detection error:', error);
    // Fallback to center position
    return {
      x: 0.5,
      y: 0.35,
      width: 0.4,
      height: 0.3,
      detected: false,
    };
  }
}

/**
 * DYNAMIC ZOOM STRATEGY: Calculate optimal scale to avoid black spaces
 *
 * When centering face with large translate offsets, we need to increase scale
 * to ensure the image always fills the viewport completely.
 */
export function adjustAnimationForFace(
  animation: {
    scale: [number, number];
    translate: { x: [number, number]; y: [number, number] };
    rotate?: [number, number];
  },
  facePosition: FacePosition
): {
  scale: [number, number];
  translate: { x: [number, number]; y: [number, number] };
  rotate?: [number, number];
} {
  if (!facePosition.detected) {
    console.log('⚠️ No face detected, using original animation');
    return animation;
  }

  // Canvas dimensions (viewport)
  const viewportWidth = 1080;
  const viewportHeight = 1920;

  // Base scaled image dimensions (200% - updated from 150%)
  const baseImageWidth = 2160;
  const baseImageHeight = 3840;

  // Face position in pixels on the base scaled image
  const faceXpx = facePosition.x * baseImageWidth;
  const faceYpx = facePosition.y * baseImageHeight;

  // Calculate center offset needed to center the face
  const imageCenterX = baseImageWidth / 2;
  const imageCenterY = baseImageHeight / 2;

  const baseCenterOffsetX = imageCenterX - faceXpx;
  const baseCenterOffsetY = imageCenterY - faceYpx;

  console.log('🎯 Face centering calculation:', {
    facePosition: { x: faceXpx.toFixed(0), y: faceYpx.toFixed(0) },
    imageCenter: { x: imageCenterX, y: imageCenterY },
    centerOffset: { x: baseCenterOffsetX.toFixed(0), y: baseCenterOffsetY.toFixed(0) }
  });

  // Calculate REQUIRED SCALE to avoid black spaces
  // When we translate the image, we need enough "extra image" to fill the viewport

  // Maximum safe translate at 150% scale (before black spaces appear)
  const baseMaxTranslateX = (baseImageWidth - viewportWidth) / 2;  // 270px
  const baseMaxTranslateY = (baseImageHeight - viewportHeight) / 2; // 480px

  // Calculate how much we need to translate to center face + allow animation movement
  // We need to accommodate both the centering offset AND the animation movement
  const maxAnimationMoveX = Math.max(Math.abs(animation.translate.x[0]), Math.abs(animation.translate.x[1]));
  const maxAnimationMoveY = Math.max(Math.abs(animation.translate.y[0]), Math.abs(animation.translate.y[1]));

  const totalNeededTranslateX = Math.abs(baseCenterOffsetX) + maxAnimationMoveX;
  const totalNeededTranslateY = Math.abs(baseCenterOffsetY) + maxAnimationMoveY;

  // Calculate required scale multiplier to accommodate this translate
  // If we need to translate more than baseMax, we need more scale
  const requiredScaleX = totalNeededTranslateX > baseMaxTranslateX
    ? 1 + (totalNeededTranslateX - baseMaxTranslateX) / (viewportWidth / 2)
    : 1.0;

  const requiredScaleY = totalNeededTranslateY > baseMaxTranslateY
    ? 1 + (totalNeededTranslateY - baseMaxTranslateY) / (viewportHeight / 2)
    : 1.0;

  // Use the larger of the two to ensure no black spaces in any direction
  // Add modest safety margin (10%) - with 200% base we have plenty of room
  const safetyMargin = 1.1;
  const requiredScale = Math.max(requiredScaleX, requiredScaleY) * safetyMargin;

  // Set minimum scale when smart framing is active
  // Modest zoom for better framing without being aggressive
  const minimumSmartFramingScale = 1.05;

  // Clamp to reasonable bounds (max 1.3x = 260% total with base 200%)
  // Reduced from 1.5 to provide less aggressive zoom
  const finalScale = Math.max(minimumSmartFramingScale, Math.min(requiredScale, 1.3));

  console.log('📐 Scale calculation:', {
    baseMax: { x: baseMaxTranslateX.toFixed(0), y: baseMaxTranslateY.toFixed(0) },
    neededTranslate: { x: totalNeededTranslateX.toFixed(0), y: totalNeededTranslateY.toFixed(0) },
    requiredScale: { x: requiredScaleX.toFixed(3), y: requiredScaleY.toFixed(3) },
    finalScale: finalScale.toFixed(3)
  });

  // Apply the calculated scale to original animation scale
  const adjustedScale: [number, number] = [
    animation.scale[0] * finalScale,
    animation.scale[1] * finalScale,
  ];

  // Now calculate safe movement boundaries with the new scale
  const scaledImageWidth = baseImageWidth * finalScale;
  const scaledImageHeight = baseImageHeight * finalScale;

  const maxTranslateX = (scaledImageWidth - viewportWidth) / 2;
  const maxTranslateY = (scaledImageHeight - viewportHeight) / 2;

  // Face bounding box
  const faceWidthPx = facePosition.width * baseImageWidth;
  const faceHeightPx = facePosition.height * baseImageHeight;
  const faceHalfWidth = faceWidthPx / 2;
  const faceHalfHeight = faceHeightPx / 2;

  // Calculate safe range to keep 100% of face visible
  const strictSafeMaxX = Math.min(maxTranslateX, viewportWidth / 2 - faceHalfWidth);
  const strictSafeMaxY = Math.min(maxTranslateY, viewportHeight / 2 - faceHalfHeight);

  console.log('📏 Movement constraints:', {
    scaledImageSize: { w: scaledImageWidth.toFixed(0), h: scaledImageHeight.toFixed(0) },
    maxTranslate: { x: maxTranslateX.toFixed(0), y: maxTranslateY.toFixed(0) },
    strictSafe: { x: strictSafeMaxX.toFixed(0), y: strictSafeMaxY.toFixed(0) },
    faceSize: { w: faceWidthPx.toFixed(0), h: faceHeightPx.toFixed(0) }
  });

  // Clamp function
  const clampValue = (value: number, max: number): number => {
    return Math.max(-max, Math.min(max, value));
  };

  // Apply centering offset + clamp movement to safe range
  let adjustedTranslateX: [number, number] = [
    baseCenterOffsetX + clampValue(animation.translate.x[0], strictSafeMaxX),
    baseCenterOffsetX + clampValue(animation.translate.x[1], strictSafeMaxX),
  ];

  let adjustedTranslateY: [number, number] = [
    baseCenterOffsetY + clampValue(animation.translate.y[0], strictSafeMaxY),
    baseCenterOffsetY + clampValue(animation.translate.y[1], strictSafeMaxY),
  ];

  // CRITICAL: Ensure there's ALWAYS movement (never static)
  // If both translate values are the same, the image will be frozen
  const MINIMUM_MOVEMENT = 30; // At least 30px of movement

  // Check X movement
  const xMovement = Math.abs(adjustedTranslateX[1] - adjustedTranslateX[0]);
  if (xMovement < MINIMUM_MOVEMENT) {
    // Not enough X movement, try to add some
    const xCenter = (adjustedTranslateX[0] + adjustedTranslateX[1]) / 2;
    const halfMinMove = MINIMUM_MOVEMENT / 2;

    // Try to expand around center
    const newX0 = xCenter - halfMinMove;
    const newX1 = xCenter + halfMinMove;

    // Only apply if both values are within safe range
    if (Math.abs(newX0) <= strictSafeMaxX && Math.abs(newX1) <= strictSafeMaxX) {
      adjustedTranslateX = [newX0, newX1];
      console.log('⚠️ Adjusted X movement to minimum:', MINIMUM_MOVEMENT);
    }
  }

  // Check Y movement
  const yMovement = Math.abs(adjustedTranslateY[1] - adjustedTranslateY[0]);
  if (yMovement < MINIMUM_MOVEMENT) {
    // Not enough Y movement, try to add some
    const yCenter = (adjustedTranslateY[0] + adjustedTranslateY[1]) / 2;
    const halfMinMove = MINIMUM_MOVEMENT / 2;

    // Try to expand around center
    const newY0 = yCenter - halfMinMove;
    const newY1 = yCenter + halfMinMove;

    // Only apply if both values are within safe range
    if (Math.abs(newY0) <= strictSafeMaxY && Math.abs(newY1) <= strictSafeMaxY) {
      adjustedTranslateY = [newY0, newY1];
      console.log('⚠️ Adjusted Y movement to minimum:', MINIMUM_MOVEMENT);
    }
  }

  // If STILL no movement in either direction, force at least SOME animation
  const finalXMovement = Math.abs(adjustedTranslateX[1] - adjustedTranslateX[0]);
  const finalYMovement = Math.abs(adjustedTranslateY[1] - adjustedTranslateY[0]);

  if (finalXMovement < 5 && finalYMovement < 5) {
    console.warn('⚠️⚠️ WARNING: Image would be STATIC! Face is too large or constraints too tight.');
    console.warn('   Using original animation with reduced intensity as fallback.');

    // Fallback: use original animation but at 50% intensity
    adjustedTranslateX = [
      baseCenterOffsetX + animation.translate.x[0] * 0.5,
      baseCenterOffsetX + animation.translate.x[1] * 0.5,
    ];
    adjustedTranslateY = [
      baseCenterOffsetY + animation.translate.y[0] * 0.5,
      baseCenterOffsetY + animation.translate.y[1] * 0.5,
    ];
  }

  const finalXMovementPx = Math.abs(adjustedTranslateX[1] - adjustedTranslateX[0]);
  const finalYMovementPx = Math.abs(adjustedTranslateY[1] - adjustedTranslateY[0]);

  console.log('✨ Animation adjustment:', {
    original: {
      scale: animation.scale,
      translateX: animation.translate.x.map(v => v.toFixed(0)),
      translateY: animation.translate.y.map(v => v.toFixed(0))
    },
    adjusted: {
      scale: adjustedScale.map(s => s.toFixed(3)),
      translateX: adjustedTranslateX.map(v => v.toFixed(0)),
      translateY: adjustedTranslateY.map(v => v.toFixed(0))
    },
    movement: {
      x: `${finalXMovementPx.toFixed(0)}px`,
      y: `${finalYMovementPx.toFixed(0)}px`,
      total: `${Math.sqrt(finalXMovementPx**2 + finalYMovementPx**2).toFixed(0)}px`
    },
    scaleMultiplier: `${finalScale.toFixed(3)}x`,
    totalScale: `${(2.0 * finalScale).toFixed(2)}x of original`, // 200% base * finalScale
    safetyMargin: '10%'
  });

  // Preserve rotation if present in original animation
  const result: {
    scale: [number, number];
    translate: { x: [number, number]; y: [number, number] };
    rotate?: [number, number];
  } = {
    scale: adjustedScale, // ✅ DYNAMIC SCALE to prevent black spaces
    translate: {
      x: adjustedTranslateX,
      y: adjustedTranslateY,
    },
  };

  // Keep rotation if it was part of the original animation
  if (animation.rotate) {
    result.rotate = animation.rotate;
    console.log('🔄 Preserving rotation:', animation.rotate.map(r => `${r.toFixed(1)}°`));
  }

  return result;
}
