# Automatic Video Editor with Remotion

Generate professional videos from vertical images (Instagram 9:16 format) with smooth random animations.

## Features

- ✨ **Drag & Drop Interface** - Upload images directly from your browser
- 🎬 **11 Animation Types** - Zoom in/out, pan in all directions, diagonal movements, combo zoom+pan
- 🎨 **Smooth Linear Animations** - Subtle intensity (10-20%)
- 🚫 **No Black Spaces** - Intelligent image scaling guaranteed
- 📹 **Real-Time Preview** - See your video before rendering with Remotion Player
- 💾 **H.264 MP4 Export** - Compatible with CapCut and all editing software
- ⚡ **Fast Workflow** - From images to preview in seconds

## Installation

```bash
npm install
```

## Usage

### Option 1: Web Interface (Recommended - NEW! 🎉)

```bash
npm run dev
```

Opens the upload interface at `http://localhost:3000` where you can:
1. **Drag & drop** or select vertical images from your computer
2. Configure duration per image (2-10 seconds)
3. Generate video with random animations
4. Preview in real-time with Remotion Player
5. Export to MP4

**See [UPLOAD_INTERFACE_GUIDE.md](UPLOAD_INTERFACE_GUIDE.md) for detailed instructions.**

### Option 2: Remotion Studio (For Advanced Users)

```bash
npm start
```

This opens the Remotion Studio at `http://localhost:3000` where you can:
- Manually configure your composition
- Preview animations in real-time
- Render videos directly from the UI

### Manual Rendering

To render a video from the command line:

```bash
npx remotion render VideoComposition out/video.mp4
```

## Animation Types

1. **Zoom In** - Gradual zoom into the image
2. **Zoom Out** - Gradual zoom out from the image
3. **Pan Left** - Horizontal movement from right to left
4. **Pan Right** - Horizontal movement from left to right
5. **Pan Up** - Vertical movement from bottom to top
6. **Pan Down** - Vertical movement from top to bottom
7. **Pan Diagonal TL-BR** - Diagonal from top-left to bottom-right
8. **Pan Diagonal TR-BL** - Diagonal from top-right to bottom-left
9. **Pan Diagonal BL-TR** - Diagonal from bottom-left to top-right
10. **Pan Diagonal BR-TL** - Diagonal from bottom-right to top-left
11. **Zoom + Pan** - Combination of zoom with directional movement

## Configuration

### Video Settings

Edit `remotion.config.ts` to customize:
- Resolution (default: 1080x1920)
- FPS (default: 30)
- Video bitrate (default: 6M)
- Codec (default: h264)

### Animation Intensity

Edit `src/lib/animations.ts`:
```typescript
const intensity = 0.15; // 0.10 = subtle, 0.20 = noticeable
```

## Project Structure

```
editVideoAuto/
├── src/
│   ├── Root.tsx                 # Remotion composition entry point
│   ├── components/
│   │   ├── ImageSlide.tsx       # Individual animated image component
│   │   ├── VideoComposition.tsx # Video sequence with all images
│   │   └── UploadInterface.tsx  # Web UI for uploading images
│   ├── lib/
│   │   ├── animations.ts        # Random animation generator
│   │   ├── imageScaler.ts       # Image scaling utilities
│   │   └── types.ts             # TypeScript type definitions
│   └── public/
│       └── uploads/             # Uploaded images folder
├── remotion.config.ts           # Remotion video settings
└── vite.config.ts               # Vite development server config
```

## Export to CapCut

1. Render your video using `npm run build` or Remotion Studio
2. Open CapCut Desktop
3. Import the generated MP4 file
4. Add transitions between clips if desired
5. Export from CapCut

The video is exported with H.264 codec and yuv420p pixel format for maximum compatibility.

## Tips

- Use vertical images (portrait orientation) for best results
- Recommended image size: 1080x1920 or higher
- Animations are randomly selected to avoid repetition
- Duration of 3-5 seconds per image works well for most content

## Troubleshooting

**Preview not working?**
- Make sure all dependencies are installed: `npm install`
- Try clearing the cache: `rm -rf .remotion`

**Black spaces appearing?**
- Images are automatically scaled to 150% to prevent black spaces
- If you still see issues, check that images are vertical (height > width)

**Export fails?**
- Ensure FFmpeg is installed (comes with Remotion)
- Check available disk space
- Try reducing video bitrate in `remotion.config.ts`

## Technologies Used

- **Remotion 4.x** - React-based video creation
- **React + TypeScript** - UI and component logic
- **Vite** - Fast development server
- **FFmpeg** - Video encoding (embedded in Remotion)
