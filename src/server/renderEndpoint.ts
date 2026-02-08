import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RenderRequest {
  images: Array<{
    path: string;
    animation: {
      type: string;
      intensity: number;
      scale: [number, number];
      translate: { x: [number, number]; y: [number, number] };
    };
    durationInSeconds: number;
  }>;
}

export async function handleRenderRequest(req: Request, res: Response) {
  try {
    const { images } = req.body as RenderRequest;

    if (!images || images.length === 0) {
      res.status(400).json({ error: 'No images provided' });
      return;
    }

    console.log('Starting render with', images.length, 'images');

    // Calculate total duration
    const totalDuration = images.reduce((sum, img) => sum + img.durationInSeconds, 0);
    const totalFrames = totalDuration * 30;

    // Bundle the Remotion project
    const bundleLocation = await bundle({
      entryPoint: path.join(__dirname, '../index.tsx'),
      webpackOverride: (config) => config,
    });

    console.log('Bundle created at:', bundleLocation);

    // Get the composition
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'VideoComposition',
      inputProps: { images },
    });

    console.log('Composition selected:', composition.id);

    // Create output directory if it doesn't exist
    const outputDir = path.join(__dirname, '../../out');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const outputPath = path.join(outputDir, `video-${timestamp}.mp4`);

    console.log('Starting render to:', outputPath);

    // Render the video
    await renderMedia({
      composition: {
        ...composition,
        durationInFrames: totalFrames,
      },
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation: outputPath,
      inputProps: { images },
      onProgress: ({ progress }) => {
        console.log(`Render progress: ${Math.round(progress * 100)}%`);
      },
    });

    console.log('Render completed:', outputPath);

    // Send the file path back to client
    res.json({
      success: true,
      outputPath,
      filename: `video-${timestamp}.mp4`,
    });
  } catch (error) {
    console.error('Render error:', error);
    res.status(500).json({
      error: 'Failed to render video',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

export async function handleDownloadRequest(req: Request, res: Response) {
  try {
    const filename = typeof req.params.filename === 'string' ? req.params.filename : req.params.filename[0];

    if (!filename) {
      res.status(400).json({ error: 'No filename provided' });
      return;
    }

    const filePath = path.join(__dirname, '../../out', filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    // Set headers for download
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      error: 'Failed to download video',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
