export type AnimationType =
  | 'zoomIn'
  | 'zoomOut'
  | 'panLeft'
  | 'panRight'
  | 'panUp'
  | 'panDown'
  | 'panDiagonalTL_BR'
  | 'panDiagonalTR_BL'
  | 'panDiagonalBL_TR'
  | 'panDiagonalBR_TL'
  | 'zoomPan'
  | 'fade'              // Static fade (no movement)
  | 'zoomToFace'        // Zoom towards upper area (where faces are)
  | 'zoomRotateLeft'    // Zoom with subtle left rotation
  | 'zoomRotateRight'   // Zoom with subtle right rotation
  | 'tiltLeft'          // Subtle left tilt
  | 'tiltRight'         // Subtle right tilt
  // ULTRA SAFE animations (mathematically impossible to cause black spaces)
  | 'staticCenter'      // No movement - perfect for portraits
  | 'zoomInTop'         // Zoom in focused on top (where faces are)
  | 'zoomInCenter'      // Simple zoom in from center
  | 'gentleDriftUp'     // Very subtle upward drift
  | 'gentleDriftDown'   // Very subtle downward drift
  | 'subtleZoomRotate'; // Zoom with minimal rotation

export interface AnimationConfig {
  type: AnimationType;
  intensity: number;
  scale: [number, number];
  translate: {
    x: [number, number];
    y: [number, number];
  };
  rotate?: [number, number]; // NEW: Rotation in degrees (optional)
}

export interface ImageConfig {
  path: string;
  animation: AnimationConfig;
  durationInSeconds: number;
}

export interface VideoConfig {
  images: ImageConfig[];
  fps: number;
  width: number;
  height: number;
}
