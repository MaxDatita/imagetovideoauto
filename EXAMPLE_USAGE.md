# Example Usage Guide

This guide shows practical examples of using the Automatic Video Editor.

## Example 1: Basic 3-Image Video

### Scenario
You have 3 vertical photos from a trip and want to create a quick Instagram story.

### Steps

1. **Prepare your images**
   ```bash
   # Copy your images to the public folder
   cp ~/Photos/beach-1.jpg public/
   cp ~/Photos/beach-2.jpg public/
   cp ~/Photos/beach-3.jpg public/
   ```

2. **Edit src/Root.tsx**
   ```typescript
   import { Composition } from 'remotion';
   import { VideoSequence } from './components/VideoComposition';
   import { generateAnimationSequence } from './lib/animations';
   import { ImageConfig } from './lib/types';

   const animations = generateAnimationSequence(3);

   const testImages: ImageConfig[] = [
     {
       path: 'beach-1.jpg',
       animation: animations[0],
       durationInSeconds: 4,
     },
     {
       path: 'beach-2.jpg',
       animation: animations[1],
       durationInSeconds: 4,
     },
     {
       path: 'beach-3.jpg',
       animation: animations[2],
       durationInSeconds: 4,
     },
   ];

   export const RemotionRoot: React.FC = () => {
     return (
       <>
         <Composition
           id="VideoComposition"
           component={VideoSequence}
           durationInFrames={360} // 3 images × 4 seconds × 30 fps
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
   ```

3. **Preview**
   ```bash
   npm start
   ```

4. **Render**
   ```bash
   npx remotion render VideoComposition out/beach-story.mp4
   ```

**Result**: A 12-second video with 3 random animations, ready for Instagram.

---

## Example 2: Product Showcase (5 Images)

### Scenario
Create a product showcase video with 5 product photos.

### Configuration

```typescript
const animations = generateAnimationSequence(5);

const productImages: ImageConfig[] = [
  {
    path: 'product-hero.jpg',
    animation: animations[0],
    durationInSeconds: 3,
  },
  {
    path: 'product-detail-1.jpg',
    animation: animations[1],
    durationInSeconds: 2,
  },
  {
    path: 'product-detail-2.jpg',
    animation: animations[2],
    durationInSeconds: 2,
  },
  {
    path: 'product-lifestyle.jpg',
    animation: animations[3],
    durationInSeconds: 3,
  },
  {
    path: 'product-cta.jpg',
    animation: animations[4],
    durationInSeconds: 2,
  },
];

// Total: 12 seconds, 360 frames
```

**Render Command**:
```bash
npx remotion render VideoComposition out/product-showcase.mp4
```

---

## Example 3: Customizing Animation Intensity

### Scenario
You want more subtle animations (10% instead of 15%).

### Steps

1. **Edit src/lib/animations.ts**

   Find line 15:
   ```typescript
   const intensity = 0.15;
   ```

   Change to:
   ```typescript
   const intensity = 0.10; // More subtle
   ```

2. **Restart Remotion Studio**
   ```bash
   # Press Ctrl+C to stop, then:
   npm start
   ```

3. **Preview the difference**

**Before (15%)**: More noticeable zoom and pan
**After (10%)**: Subtle, elegant movement

---

## Example 4: Testing Different Animation Types

### Scenario
You want to see what each animation type looks like.

### Create Test Composition

Create `src/AnimationShowcase.tsx`:

```typescript
import { Composition } from 'remotion';
import { VideoSequence } from './components/VideoComposition';
import { ImageConfig, AnimationType } from './lib/types';
import { createAnimationConfig } from './lib/animations';

const animationTypes: AnimationType[] = [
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

const showcaseImages: ImageConfig[] = animationTypes.map((type) => ({
  path: 'test-image-1.svg',
  animation: createAnimationConfig(type, 0.15),
  durationInSeconds: 3,
}));

export const AnimationShowcase = () => {
  return (
    <Composition
      id="AnimationShowcase"
      component={VideoSequence}
      durationInFrames={990} // 11 animations × 3 seconds × 30 fps
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        images: showcaseImages,
      }}
    />
  );
};
```

Then import in `Root.tsx`:
```typescript
import { AnimationShowcase } from './AnimationShowcase';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition ... />
      <AnimationShowcase />
    </>
  );
};
```

**Result**: A 33-second video showing all 11 animation types in sequence.

---

## Example 5: Batch Processing Multiple Videos

### Scenario
You have 3 different video projects to create.

### Create Scripts

**Script 1: render-travel.sh**
```bash
#!/bin/bash
# Update Root.tsx with travel images first
npx remotion render VideoComposition out/travel-video.mp4
```

**Script 2: render-food.sh**
```bash
#!/bin/bash
# Update Root.tsx with food images first
npx remotion render VideoComposition out/food-video.mp4
```

**Script 3: render-fashion.sh**
```bash
#!/bin/bash
# Update Root.tsx with fashion images first
npx remotion render VideoComposition out/fashion-video.mp4
```

Make executable:
```bash
chmod +x render-*.sh
```

Run:
```bash
./render-travel.sh
./render-food.sh
./render-fashion.sh
```

---

## Example 6: Working with Different Image Sizes

### Scenario
Your images are different sizes: 1080x1920, 720x1280, 1440x2560.

### Solution

The system automatically scales all images to fill the frame:

```typescript
const mixedImages: ImageConfig[] = [
  {
    path: 'small-image.jpg',    // 720x1280
    animation: animations[0],
    durationInSeconds: 3,
  },
  {
    path: 'standard-image.jpg', // 1080x1920
    animation: animations[1],
    durationInSeconds: 3,
  },
  {
    path: 'large-image.jpg',    // 1440x2560
    animation: animations[2],
    durationInSeconds: 3,
  },
];
```

**Result**: All images fill the frame perfectly with no black spaces, thanks to the 150% scaling + object-fit cover strategy.

---

## Example 7: Creating a Longer Video (10+ Images)

### Scenario
You want to create a 1-minute video with 12 images (5 seconds each).

### Configuration

```typescript
import { generateAnimationSequence } from './lib/animations';

const images = Array.from({ length: 12 }, (_, i) => ({
  path: `photo-${i + 1}.jpg`,
  animation: generateAnimationSequence(12)[i],
  durationInSeconds: 5,
}));

// Total: 60 seconds, 1800 frames
```

In Root.tsx:
```typescript
<Composition
  id="VideoComposition"
  component={VideoSequence}
  durationInFrames={1800} // 12 × 5 × 30
  fps={30}
  width={1080}
  height={1920}
  defaultProps={{ images }}
/>
```

**Render**:
```bash
npx remotion render VideoComposition out/long-video.mp4
```

**Estimated Render Time**: 2-5 minutes (varies by CPU)

---

## Example 8: Quick Render Without Studio

### Scenario
You just want to render without previewing.

### One-Liner

```bash
# 1. Place images in public/
# 2. Update Root.tsx
# 3. Render directly
npx remotion render VideoComposition out/output.mp4
```

**Render Options**:
```bash
# High quality
npx remotion render VideoComposition out/video.mp4 --video-bitrate=8M

# Fast render (lower quality)
npx remotion render VideoComposition out/video.mp4 --video-bitrate=3M

# With custom codec
npx remotion render VideoComposition out/video.mp4 --codec=h264-mkv
```

---

## Example 9: Programmatic Image Selection

### Scenario
Automatically select all images from a folder.

### Create Helper Script

Create `scripts/generate-config.js`:

```javascript
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '../public');
const images = fs.readdirSync(publicDir)
  .filter(file => /\.(jpg|jpeg|png)$/i.test(file))
  .sort();

const config = images.map((file, index) => ({
  path: file,
  durationInSeconds: 4,
}));

console.log(JSON.stringify(config, null, 2));
```

Run:
```bash
node scripts/generate-config.js > config.json
```

Then use in Root.tsx:
```typescript
import configData from '../config.json';
import { generateAnimationSequence } from './lib/animations';

const animations = generateAnimationSequence(configData.length);

const testImages: ImageConfig[] = configData.map((img, i) => ({
  ...img,
  animation: animations[i],
}));
```

---

## Example 10: Exporting for Different Platforms

### Instagram Stories (Default)
```typescript
// remotion.config.ts
export default {
  width: 1080,
  height: 1920, // 9:16
  fps: 30,
  videoBitrate: '6M',
};
```

### Instagram Reels (Same as Stories)
Same configuration as above.

### TikTok (Same as Stories)
Same configuration as above.

### YouTube Shorts (Same as Stories)
Same configuration as above.

**All vertical video platforms use 9:16 (1080x1920).**

---

## Tips and Best Practices

### 1. Image Quality
- Use images at least 1080x1920 for best quality
- Higher resolution is fine (automatically scaled down)
- Avoid images smaller than 720x1280

### 2. Duration Guidelines
- **Quick cuts**: 2-3 seconds per image
- **Standard**: 4-5 seconds per image
- **Slow/cinematic**: 6-8 seconds per image

### 3. Animation Intensity
- **Product photos**: 0.10 (subtle)
- **Travel/lifestyle**: 0.15 (standard)
- **Dynamic/energetic**: 0.20 (noticeable)

### 4. Render Quality
- **Social media**: 6M bitrate (default)
- **Professional**: 8-10M bitrate
- **File size priority**: 3-4M bitrate

### 5. CapCut Workflow
1. Render from Remotion (no transitions)
2. Import MP4 to CapCut
3. Add transitions between clips
4. Add background music
5. Add text overlays if needed
6. Export final version

### 6. Testing Workflow
1. Start with 2-3 images for quick tests
2. Preview in Remotion Studio
3. Adjust intensity/duration
4. Render when satisfied
5. Scale up to full project

---

## Troubleshooting Examples

### Problem: Animation too slow
**Solution**: Reduce `durationInSeconds`
```typescript
durationInSeconds: 2, // Instead of 5
```

### Problem: Animation too fast
**Solution**: Increase `durationInSeconds`
```typescript
durationInSeconds: 6, // Instead of 3
```

### Problem: Movement too subtle
**Solution**: Increase intensity in `animations.ts`
```typescript
const intensity = 0.20; // Instead of 0.15
```

### Problem: Black bars appearing
**Cause**: Horizontal image used instead of vertical
**Solution**: Crop image to vertical (9:16) or use only vertical images

### Problem: Video won't import to CapCut
**Solution**: Check codec in `remotion.config.ts`
```typescript
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
```

---

## Advanced Usage

### Custom Animation Sequence

Instead of random, create a specific sequence:

```typescript
import { createAnimationConfig } from './lib/animations';

const customSequence: ImageConfig[] = [
  {
    path: 'intro.jpg',
    animation: createAnimationConfig('zoomIn', 0.15),
    durationInSeconds: 3,
  },
  {
    path: 'content-1.jpg',
    animation: createAnimationConfig('panRight', 0.12),
    durationInSeconds: 4,
  },
  {
    path: 'content-2.jpg',
    animation: createAnimationConfig('panLeft', 0.12),
    durationInSeconds: 4,
  },
  {
    path: 'outro.jpg',
    animation: createAnimationConfig('zoomOut', 0.15),
    durationInSeconds: 3,
  },
];
```

This gives you full control over which animation appears when.

---

## Next Steps

1. Try Example 1 with your own images
2. Experiment with different intensities (Example 3)
3. Create your first real video
4. Import to CapCut and add finishing touches
5. Share on Instagram, TikTok, or YouTube Shorts

Enjoy creating automated videos! 🎬
