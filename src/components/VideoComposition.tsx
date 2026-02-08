import { Composition } from 'remotion';
import { Series } from 'remotion';
import { ImageSlide } from './ImageSlide';
import { ImageConfig } from '../lib/types';

export type VideoCompositionProps = {
  images: ImageConfig[];
};

export const VideoSequence: React.FC<VideoCompositionProps> = ({ images }) => {
  return (
    <Series>
      {images.map((image, index) => (
        <Series.Sequence key={index} durationInFrames={image.durationInSeconds * 30}>
          <ImageSlide
            imagePath={image.path}
            animation={image.animation}
            durationInSeconds={image.durationInSeconds}
          />
        </Series.Sequence>
      ))}
    </Series>
  );
};

export const VideoComposition: React.FC = () => {
  const defaultImages: ImageConfig[] = [];

  return (
    <Composition
      id="VideoComposition"
      component={VideoSequence}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        images: defaultImages,
      }}
    />
  );
};
