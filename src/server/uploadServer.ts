import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { handleRenderRequest, handleDownloadRequest } from './renderEndpoint.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Enable CORS for Vite dev server
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadDir = path.join(__dirname, '../../public/uploads');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    // Use timestamp + original name to avoid conflicts
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    // Accept images only
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files are allowed'));
      return;
    }
    cb(null, true);
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
});

// Upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  res.json({
    success: true,
    filename: req.file.filename,
    path: `uploads/${req.file.filename}`,
    size: req.file.size,
  });
});

// Clear uploads endpoint
app.post('/api/clear-uploads', (_req, res) => {
  const uploadDir = path.join(__dirname, '../../public/uploads');

  if (fs.existsSync(uploadDir)) {
    const files = fs.readdirSync(uploadDir);
    files.forEach(file => {
      if (file !== '.gitkeep') {
        fs.unlinkSync(path.join(uploadDir, file));
      }
    });
  }

  res.json({ success: true, message: 'Uploads cleared' });
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Render video endpoint
app.post('/api/render', handleRenderRequest);

// Download video endpoint
app.get('/api/download/:filename', handleDownloadRequest);

app.listen(PORT, () => {
  console.log(`Upload server running on http://localhost:${PORT}`);
});
