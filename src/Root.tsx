import { Composition } from 'remotion';
import { VideoSequence } from './components/VideoComposition';
import { generateAnimationSequence } from './lib/animations';
import { ImageConfig } from './lib/types';

// Generate animation sequence once for all images
const animations = generateAnimationSequence(3);

const testImages: ImageConfig[] = [
  {
    path: 'test-image-1.svg',
    animation: animations[0],
    durationInSeconds: 3,
  },
  {
    path: 'test-image-2.svg',
    animation: animations[1],
    durationInSeconds: 3,
  },
  {
    path: 'test-image-3.svg',
    animation: animations[2],
    durationInSeconds: 3,
  },
];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="VideoComposition"
        component={VideoSequence}
        durationInFrames={270}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          images: testImages,
        }}
      />
    </>
  );
};
