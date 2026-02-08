import { useCurrentFrame, useVideoConfig, interpolate, Img, staticFile } from 'remotion';
import { AnimationConfig } from '../lib/types';

type ImageSlideProps = {
  imagePath: string;
  animation: AnimationConfig;
  durationInSeconds: number;
};

export const ImageSlide: React.FC<ImageSlideProps> = ({
  imagePath,
  animation,
  durationInSeconds,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = durationInSeconds * fps;

  // DIAGNOSTIC: Log animation config on first frame
  if (frame === 0) {
    console.log(`📹 ImageSlide rendering - ${imagePath}:`, {
      animationType: animation.type,
      scale: animation.scale,
      translateX: animation.translate.x,
      translateY: animation.translate.y,
      rotate: animation.rotate
    });
  }

  const progress = interpolate(frame, [0, totalFrames], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const scale = interpolate(progress, [0, 1], animation.scale);
  const translateX = interpolate(progress, [0, 1], animation.translate.x);
  const translateY = interpolate(progress, [0, 1], animation.translate.y);

  // Support rotation if defined in animation
  const rotate = animation.rotate
    ? interpolate(progress, [0, 1], animation.rotate)
    : 0;

  // DIAGNOSTIC: Log actual values every 30 frames to debug black spaces
  if (frame % 30 === 0) {
    const baseImageWidth = 2160; // 200% of 1080
    const baseImageHeight = 3840; // 200% of 1920
    const scaledWidth = baseImageWidth * scale;
    const scaledHeight = baseImageHeight * scale;

    // Calculate actual image boundaries after all transforms
    const leftEdge = -translateX - scaledWidth / 2;
    const rightEdge = -translateX + scaledWidth / 2;
    const topEdge = -translateY - scaledHeight / 2;
    const bottomEdge = -translateY + scaledHeight / 2;

    // Viewport is centered at 0,0 and extends ±540px horizontally, ±960px vertically
    const viewportLeft = -540;
    const viewportRight = 540;
    const viewportTop = -960;
    const viewportBottom = 960;

    const hasBlackSpaces =
      leftEdge > viewportLeft ||
      rightEdge < viewportRight ||
      topEdge > viewportTop ||
      bottomEdge < viewportBottom;

    if (hasBlackSpaces) {
      console.error(`🚨 BLACK SPACES DETECTED at frame ${frame}:`, {
        scale: scale.toFixed(3),
        translate: { x: translateX.toFixed(0), y: translateY.toFixed(0) },
        scaledSize: { w: scaledWidth.toFixed(0), h: scaledHeight.toFixed(0) },
        imageEdges: {
          left: leftEdge.toFixed(0),
          right: rightEdge.toFixed(0),
          top: topEdge.toFixed(0),
          bottom: bottomEdge.toFixed(0)
        },
        viewportEdges: { left: viewportLeft, right: viewportRight, top: viewportTop, bottom: viewportBottom },
        gaps: {
          left: Math.max(0, viewportLeft - leftEdge).toFixed(0),
          right: Math.max(0, rightEdge - viewportRight).toFixed(0),
          top: Math.max(0, viewportTop - topEdge).toFixed(0),
          bottom: Math.max(0, bottomEdge - viewportBottom).toFixed(0)
        }
      });
    }
  }

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000',
      }}
    >
      <Img
        src={staticFile(imagePath)}
        style={{
          width: '200%',
          height: '200%',
          objectFit: 'cover',
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `
            translate(-50%, -50%)
            scale(${scale})
            translate(${translateX}px, ${translateY}px)
            rotate(${rotate}deg)
          `,
        }}
      />
    </div>
  );
};
