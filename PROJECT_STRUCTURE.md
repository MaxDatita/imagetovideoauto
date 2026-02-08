# Project Structure

## Overview

This document describes the architecture and file organization of the Automatic Video Editor.

## Directory Tree

```
editVideoAuto/
├── public/                      # Static assets
│   ├── uploads/                 # User-uploaded images
│   │   └── .gitkeep
│   ├── test-image-1.svg        # Demo image 1
│   ├── test-image-2.svg        # Demo image 2
│   └── test-image-3.svg        # Demo image 3
│
├── src/                         # Source code
│   ├── components/              # React components
│   │   ├── ImageSlide.tsx      # Individual animated image component
│   │   ├── VideoComposition.tsx # Video sequence composition
│   │   └── UploadInterface.tsx # Web UI for image upload
│   │
│   ├── lib/                     # Core logic and utilities
│   │   ├── animations.ts       # Animation generation engine
│   │   ├── imageScaler.ts      # Image scaling utilities
│   │   └── types.ts            # TypeScript type definitions
│   │
│   ├── server/                  # Backend utilities (planned)
│   │
│   ├── Root.tsx                # Remotion entry point
│   ├── index.tsx               # Remotion registration
│   ├── App.tsx                 # Main app component
│   └── main.tsx                # Vite entry point
│
├── out/                         # Rendered videos (created on render)
│
├── node_modules/                # Dependencies
│
├── package.json                 # Project configuration
├── tsconfig.json               # TypeScript configuration
├── tsconfig.node.json          # TypeScript config for Node files
├── remotion.config.ts          # Remotion video settings
├── vite.config.ts              # Vite dev server configuration
├── index.html                  # HTML entry point
│
├── README.md                   # Project documentation
├── QUICKSTART.md               # Quick start guide
└── PROJECT_STRUCTURE.md        # This file
```

## Key Files Explained

### Entry Points

**`src/index.tsx`**
- Registers the Remotion root component
- Required by Remotion to discover compositions

**`src/main.tsx`**
- Entry point for the web interface (Vite)
- Renders the React app to the DOM

**`index.html`**
- HTML template for the web interface
- Loads `main.tsx` via Vite

### Remotion Components

**`src/Root.tsx`**
- Defines all available Remotion compositions
- Currently includes "VideoComposition" with test data
- This is what appears in Remotion Studio

**`src/components/VideoComposition.tsx`**
- Implements the video sequence using Remotion's `<Series>` component
- Receives array of images with animations
- Calculates total duration based on image count

**`src/components/ImageSlide.tsx`**
- Core component that renders a single animated image
- Uses `useCurrentFrame()` and `interpolate()` for smooth animations
- Implements the 150% scaling strategy to prevent black spaces
- Applies linear interpolation (no easing) for uniform motion

### Animation System

**`src/lib/animations.ts`**
- Contains the animation generation logic
- Implements 11 different animation types
- `generateRandomAnimation()`: Creates a single random animation
- `generateAnimationSequence()`: Creates animations for multiple images
- Prevents consecutive duplicate animations

**`src/lib/types.ts`**
- TypeScript type definitions
- `AnimationType`: Union type of all 11 animation types
- `AnimationConfig`: Full animation configuration with scale/translate values
- `ImageConfig`: Image path + animation + duration
- `VideoConfig`: Complete video configuration

**`src/lib/imageScaler.ts`**
- Utility functions for image scaling calculations
- `calculateScaleForCover()`: Computes scale factor to fill frame
- `isVerticalImage()`: Checks image orientation

### UI Components

**`src/components/UploadInterface.tsx`**
- Web interface for uploading images
- File selection with preview
- Duration configuration
- Integration with Remotion Player for preview
- Export functionality (placeholder for now)

**`src/App.tsx`**
- Main application wrapper
- Renders UploadInterface

### Configuration Files

**`remotion.config.ts`**
- Video export settings
- Resolution: 1080x1920 (Instagram 9:16)
- Codec: H.264 for CapCut compatibility
- Bitrate: 6M for high quality

**`vite.config.ts`**
- Development server configuration
- React plugin setup
- Port 3000 for local development

**`tsconfig.json`**
- TypeScript compiler options
- Strict mode enabled
- JSX support for React

## Data Flow

### 1. Image Upload Flow (Planned)
```
User selects images
    ↓
Files sent to backend
    ↓
Saved to public/uploads/
    ↓
Generate animation configs
    ↓
Create ImageConfig[]
    ↓
Pass to VideoComposition
    ↓
Render preview in Player
```

### 2. Animation Generation Flow
```
Number of images
    ↓
generateAnimationSequence()
    ↓
For each image:
  - Select random animation type (avoid duplicates)
  - Calculate scale values [start, end]
  - Calculate translate values {x: [start, end], y: [start, end]}
    ↓
Return AnimationConfig[]
```

### 3. Rendering Flow
```
VideoComposition receives ImageConfig[]
    ↓
<Series> component sequences images
    ↓
For each image:
  - <Series.Sequence> with duration
  - <ImageSlide> with animation config
    ↓
ImageSlide interpolates values per frame:
  - frame → progress (0 to 1)
  - progress → scale value
  - progress → translateX value
  - progress → translateY value
    ↓
Apply transform to <Img> component
    ↓
Remotion renders to video frames
    ↓
FFmpeg encodes to MP4
```

## Animation Math

### Pre-scaling Strategy

**Goal**: Ensure no black spaces during animations

**Approach**:
1. Scale all images to 150% of canvas size
2. Canvas: 1080x1920
3. Scaled image: 1620x2880
4. Extra space: 540px width, 960px height

**Safe Movement Range**:
- Horizontal: ±270px (540 / 2)
- Vertical: ±480px (960 / 2)

**At 15% intensity**:
- Horizontal movement: ±108px (270 * 0.15 / 0.15)
- Vertical movement: ±108px (scaled proportionally)

### Transform Composition

Each image uses this transform chain:
```css
transform:
  translate(-50%, -50%)        /* Center the image */
  scale(${scale})              /* Apply zoom */
  translate(${translateX}px, ${translateY}px)  /* Apply pan */
```

This order is critical:
1. Center the image first
2. Scale from center
3. Pan within safe bounds

## Component Props

### VideoSequence
```typescript
interface VideoCompositionProps {
  images: ImageConfig[];
}
```

### ImageSlide
```typescript
interface ImageSlideProps {
  imagePath: string;           // Path relative to public/
  animation: AnimationConfig;  // Animation configuration
  durationInSeconds: number;   // How long to display this image
}
```

## Adding New Animation Types

To add a new animation:

1. Add type to `AnimationType` union in `types.ts`
2. Add case to `createAnimationConfig()` in `animations.ts`
3. Define scale and translate values
4. Test in Remotion Studio

Example:
```typescript
case 'newAnimation':
  return {
    type,
    intensity,
    scale: [1.0, 1.1],
    translate: { x: [50, -50], y: [0, 0] },
  };
```

## Future Extensions

### Planned Features
- File upload backend endpoint
- Export directly from web interface
- Animation intensity selector
- Custom animation presets
- Background music integration
- Transition effects between images

### Potential Improvements
- Face detection for smart framing
- Automatic color grading
- Text overlay support
- Multiple aspect ratio presets (16:9, 1:1, 4:5)
- Batch processing from folder

## Dependencies

### Core Dependencies
- `remotion`: Video creation framework
- `react` / `react-dom`: UI library
- `@remotion/cli`: Command-line tools
- `@remotion/player`: Preview player component

### Development Dependencies
- `typescript`: Type checking
- `vite`: Development server
- `@vitejs/plugin-react`: React support for Vite
- Type definitions for React

## Build Artifacts

When you run commands, these artifacts are created:

**`npm start`**
- Creates `.remotion/` cache directory
- Opens Remotion Studio in browser

**`npx remotion render`**
- Creates `out/` directory
- Generates MP4 file in `out/`

**`npm run dev`**
- Starts Vite dev server
- Hot module replacement enabled

## Testing

### Manual Testing Checklist
- [ ] Install dependencies: `npm install`
- [ ] Start Remotion Studio: `npm start`
- [ ] Verify 3 test images appear
- [ ] Play preview and check animations
- [ ] Test render: `npx remotion render VideoComposition out/test.mp4`
- [ ] Verify output file exists and plays
- [ ] Import to CapCut and verify compatibility

### Animation Testing
For each animation type:
- [ ] Verify smooth motion (no jitter)
- [ ] Check no black spaces appear
- [ ] Confirm duration matches expected
- [ ] Validate linear motion (constant speed)

## Performance Notes

- Rendering is CPU-intensive (uses all cores)
- Memory usage: ~500MB per process
- Recommended: 8GB+ RAM for smooth development
- Preview is real-time in Remotion Studio
- Export speed: ~1 minute for 30 seconds of video (varies by CPU)

## Troubleshooting Reference

**Issue**: Black spaces during animation
- **Cause**: Image too small or scaling issue
- **Fix**: Verify 150% scaling in ImageSlide.tsx

**Issue**: Jerky animations
- **Cause**: Low FPS or incorrect interpolation
- **Fix**: Check FPS is 30, verify linear interpolation

**Issue**: Wrong video dimensions
- **Cause**: Config mismatch
- **Fix**: Verify remotion.config.ts and composition settings match

**Issue**: Render fails
- **Cause**: Missing images or FFmpeg error
- **Fix**: Verify all image paths exist in public/
