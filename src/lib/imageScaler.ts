export function calculateScaleForCover(
  imageWidth: number,
  imageHeight: number,
  targetWidth: number,
  targetHeight: number
): number {
  const widthRatio = targetWidth / imageWidth;
  const heightRatio = targetHeight / imageHeight;

  return Math.max(widthRatio, heightRatio) * 1.5;
}

export function getImageAspectRatio(width: number, height: number): number {
  return width / height;
}

export function isVerticalImage(width: number, height: number): boolean {
  return height > width;
}
