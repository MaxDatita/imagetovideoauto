# Quick Start Guide

## Test the Installation

### Step 1: Start Remotion Studio

```bash
npm start
```

This will open Remotion Studio in your browser at `http://localhost:3000`.

### Step 2: Preview the Demo Video

The project includes 3 test images (colored SVGs). You should see:
- A composition named "VideoComposition"
- 9 seconds total duration (3 images × 3 seconds each)
- Each image has a random animation applied

### Step 3: Preview the Animation

1. Click on "VideoComposition" in the left sidebar
2. Click the play button to preview the video
3. You should see smooth animations on each colored image

### Step 4: Test with Your Own Images

#### Option A: Quick Test (Manual)

1. Add your vertical images (1080x1920 recommended) to the `public/` folder
2. Edit `src/Root.tsx` and update the `testImages` array:

```typescript
const testImages: ImageConfig[] = [
  {
    path: 'your-image-1.jpg',
    animation: generateAnimationSequence(1)[0],
    durationInSeconds: 4,
  },
  {
    path: 'your-image-2.jpg',
    animation: generateAnimationSequence(1)[0],
    durationInSeconds: 4,
  },
];
```

3. Reload Remotion Studio (it auto-reloads on file changes)

#### Option B: Using the Upload Interface (Coming Soon)

The web interface for uploading images is planned for a future update.

### Step 5: Render Your Video

Once you're happy with the preview:

```bash
npx remotion render VideoComposition out/my-video.mp4
```

This will create a high-quality MP4 file in the `out/` directory.

## Animation Examples

The system randomly selects from these animations:

- **Zoom In**: Smooth zoom into the image
- **Zoom Out**: Smooth zoom out
- **Pan Horizontal**: Left ↔ Right movement
- **Pan Vertical**: Up ↔ Down movement
- **Pan Diagonal**: Corner-to-corner movement (4 directions)
- **Zoom + Pan**: Combined zoom with directional movement

## Customize Animation Intensity

Edit `src/lib/animations.ts` line 15:

```typescript
const intensity = 0.15; // Range: 0.10 (subtle) to 0.20 (noticeable)
```

## Customize Video Settings

Edit `remotion.config.ts`:

```typescript
export default {
  width: 1080,        // Video width
  height: 1920,       // Video height (9:16 Instagram format)
  fps: 30,            // Frames per second
  codec: 'h264',      // Video codec
  videoBitrate: '6M', // Quality (higher = better quality, larger file)
};
```

## Troubleshooting

**Studio won't start?**
```bash
rm -rf node_modules .remotion
npm install
npm start
```

**Black spaces appearing?**
- Ensure images are vertical (portrait orientation)
- Images are automatically scaled to 150% to prevent black spaces
- Check that images are at least 1080x1920 pixels

**Render fails?**
- Check disk space
- Ensure all image paths in Root.tsx are correct
- Verify images exist in the `public/` folder

## Next Steps

1. Test with your own vertical images
2. Adjust animation intensity to your preference
3. Experiment with different durations per image
4. Render and import into CapCut for final touches

## Advanced: Programmatic Usage

For batch processing or automation, you can create custom scripts:

```typescript
import { generateAnimationSequence } from './src/lib/animations';

const images = ['img1.jpg', 'img2.jpg', 'img3.jpg'];
const animations = generateAnimationSequence(images.length);

// Each animation is guaranteed to be different from the previous one
```

## Tips for Best Results

1. **Image Quality**: Use high-resolution vertical images (1080x1920 or higher)
2. **Duration**: 3-5 seconds per image works well for social media
3. **Variety**: Mix different types of images (close-ups, wide shots, text overlays)
4. **Sequence**: The animations are randomized but never repeat consecutively
5. **Export**: Use H.264 codec for maximum compatibility with editing software

## Support

If you encounter issues:
1. Check that all dependencies are installed
2. Verify Node.js version (16+ recommended)
3. Clear cache and reinstall: `rm -rf node_modules && npm install`
4. Check the Remotion documentation: https://remotion.dev
