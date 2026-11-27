import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const PORT = 3000;
const REPO_RAW_BASE = 'https://raw.githubusercontent.com/hackerted/skinandboneandname/main';
const CACHE_DIR = path.resolve(process.cwd(), '.cache', 'assets');
const CLIPS_CACHE_DIR = path.join(CACHE_DIR, 'clips');

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(CLIPS_CACHE_DIR, { recursive: true });

// Minimal DOM shims for headless Node FBX animation extraction only.
function ensureNodeThreeShims(): void {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.window === 'undefined') {
    g.window = { innerWidth: 1920, innerHeight: 1080 };
  }
  if (typeof g.document === 'undefined') {
    g.document = {
      createElementNS: () => ({
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        setAttribute: () => {},
      }),
    };
  }
}

const AUDIO_FILE = '이름으로 불러줘 (Skin and Bone and Name).mp3';

const REF_IMAGES: Record<string, string> = {
  '1': 'ChatGPT Image 26 Nov 2026, 23_08_35.png',
  '2': 'ChatGPT Image 26 Nov 2026, 23_56_04.png',
  '3': 'ChatGPT Image 27 Nov 2026, 00_21_16.png',
};

const RIG_FILES: Record<string, string> = {
  white: 'Idle.fbx',
  black: 'blackdresssooahIdle.fbx',
  ted: 'tedwalking.fbx',
};

const CLIP_FILES: Record<string, string> = {
  idle: 'Idle.fbx',
  sad_idle: 'Sad Idle.fbx',
  thinking: 'Thinking.fbx',
  talking: 'Talking.fbx',
  talking_2: 'Talking-2.fbx',
  standing_greeting: 'Standing Greeting.fbx',
  standing_arguing: 'Standing Arguing.fbx',
  crying: 'Crying.fbx',
  walking: 'Walking.fbx',
  start_walking: 'Female Start Walking.fbx',
  stop_walking: 'Female Stop Walking.fbx',
  rejected: 'Rejected.fbx',
  dismissing_gesture: 'Dismissing Gesture.fbx',
  black_idle: 'blackdresssooahIdle.fbx',
  black_standing_idle: 'blackdresssooahStanding Idle.fbx',
  black_talking: 'blackdresssooahTalking.fbx',
  black_thinking: 'blackdresssooahThinking.fbx',
  black_standing_greeting: 'blackdresssooahStanding Greeting.fbx',
  black_start_walking: 'blackdresssooahFemale Start Walking.fbx',
  black_crazy_gesture: 'blackdresssooahCrazy Gesture.fbx',
};

// Curated clips extracted for the 13 shots (plus base rigs & audio).
const ESSENTIAL_CLIPS = [
  'sad_idle',
  'thinking',
  'talking',
  'talking_2',
  'standing_greeting',
  'standing_arguing',
  'crying',
  'walking',
  'start_walking',
  'stop_walking',
  'rejected',
  'dismissing_gesture',
  'black_start_walking',
  'black_standing_greeting',
  'black_thinking',
  'black_crazy_gesture',
  'black_standing_idle',
  'black_talking',
];

// Opening clips required immediately before playback begins; remaining clips extract in background.
const INITIAL_CLIPS = ['sad_idle'];
const BACKGROUND_CLIPS = ESSENTIAL_CLIPS.filter((k) => !INITIAL_CLIPS.includes(k));

interface PrepareState {
  started: boolean;
  ready: boolean;
  error: string | null;
  currentTask: string;
  completedSteps: number;
  totalSteps: number;
}

const prepareState: PrepareState = {
  started: false,
  ready: false,
  error: null,
  currentTask: 'Idle',
  completedSteps: 0,
  totalSteps: 3 + INITIAL_CLIPS.length,
};

const inFlightDownloads = new Map<string, Promise<string>>();
const inFlightTextures = new Map<string, Promise<string>>();
const inFlightClips = new Map<string, Promise<string>>();

function safeLocalName(repoFile: string): string {
  return repoFile.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function ensureRepoFile(repoFile: string): Promise<string> {
  const localPath = path.join(CACHE_DIR, safeLocalName(repoFile));
  if (fs.existsSync(localPath) && fs.statSync(localPath).size > 1024) {
    return localPath;
  }

  const existing = inFlightDownloads.get(repoFile);
  if (existing) return existing;

  const task = (async () => {
    const encoded = repoFile
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const url = `${REPO_RAW_BASE}/${encoded}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${repoFile}: HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const tmpPath = `${localPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, buf);
    fs.renameSync(tmpPath, localPath);
    return localPath;
  })();

  inFlightDownloads.set(repoFile, task);
  try {
    return await task;
  } finally {
    inFlightDownloads.delete(repoFile);
  }
}

async function ensureRigTexture(variant: string): Promise<string> {
  const repoFile = RIG_FILES[variant];
  if (!repoFile) {
    throw new Error(`Unknown rig variant: ${variant}`);
  }
  const pngPath = path.join(CACHE_DIR, `rig_tex_${variant}.png`);
  if (fs.existsSync(pngPath) && fs.statSync(pngPath).size > 1024) {
    return pngPath;
  }

  const existing = inFlightTextures.get(variant);
  if (existing) return existing;

  const task = (async () => {
    const fbxPath = await ensureRepoFile(repoFile);
    const buf = fs.readFileSync(fbxPath);
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pngEnd = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
    const start = buf.indexOf(pngHeader);
    const end = start >= 0 ? buf.indexOf(pngEnd, start) : -1;
    if (start < 0 || end <= start) {
      throw new Error(`Embedded PNG texture not found in ${repoFile}`);
    }
    const slice = buf.subarray(start, end + 8);
    const tmpPath = `${pngPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, slice);
    fs.renameSync(tmpPath, pngPath);
    return pngPath;
  })();

  inFlightTextures.set(variant, task);
  try {
    return await task;
  } finally {
    inFlightTextures.delete(variant);
  }
}

async function ensureExtractedClip(clipKey: string): Promise<string> {
  const repoFile = CLIP_FILES[clipKey];
  if (!repoFile) {
    throw new Error(`Unknown clip key: ${clipKey}`);
  }
  const jsonPath = path.join(CLIPS_CACHE_DIR, `${clipKey}.anim.json`);
  if (fs.existsSync(jsonPath) && fs.statSync(jsonPath).size > 200) {
    return jsonPath;
  }

  const existing = inFlightClips.get(clipKey);
  if (existing) return existing;

  const task = (async () => {
    const fbxPath = await ensureRepoFile(repoFile);
    ensureNodeThreeShims();
    const fbxBuffer = fs.readFileSync(fbxPath);
    const arrayBuffer = fbxBuffer.buffer.slice(
      fbxBuffer.byteOffset,
      fbxBuffer.byteOffset + fbxBuffer.byteLength,
    );

    const manager = new THREE.LoadingManager();
    const loader = new FBXLoader(manager);
    const group = loader.parse(arrayBuffer, '');
    const rawClip = group.animations?.[0];
    if (!rawClip) {
      throw new Error(`No animation clip found inside ${repoFile}`);
    }

    const clip = rawClip.clone();
    clip.name = clipKey;
    clip.optimize();
    const json = THREE.AnimationClip.toJSON(clip);
    const tmpJson = `${jsonPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpJson, JSON.stringify(json));
    fs.renameSync(tmpJson, jsonPath);

    // Dispose parsed FBX geometries/materials immediately to keep Node RAM lean.
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
      }
    });

    // Remove non-base FBX binary after extracting clip JSON to save disk space.
    if (repoFile !== RIG_FILES.white && repoFile !== RIG_FILES.black && repoFile !== RIG_FILES.ted) {
      try {
        fs.unlinkSync(fbxPath);
      } catch {
        // Ignore cleanup errors
      }
    }

    return jsonPath;
  })();

  inFlightClips.set(clipKey, task);
  try {
    return await task;
  } finally {
    inFlightClips.delete(clipKey);
  }
}

function checkAllEssentialCached(): boolean {
  const audioOk = fs.existsSync(path.join(CACHE_DIR, safeLocalName(AUDIO_FILE)));
  const whiteOk = fs.existsSync(path.join(CACHE_DIR, safeLocalName(RIG_FILES.white)));
  const refsOk = Object.values(REF_IMAGES).every((f) =>
    fs.existsSync(path.join(CACHE_DIR, safeLocalName(f))),
  );
  const clipsOk = INITIAL_CLIPS.every((k) =>
    fs.existsSync(path.join(CLIPS_CACHE_DIR, `${k}.anim.json`)),
  );
  return audioOk && whiteOk && refsOk && clipsOk;
}

async function warmBackgroundAssets(): Promise<void> {
  try {
    await ensureRigTexture('white');
    await ensureRepoFile(RIG_FILES.black);
    await ensureRigTexture('black');
    await ensureRepoFile(RIG_FILES.ted);
    await ensureRigTexture('ted');
  } catch {
    // On-demand endpoints will handle retries if needed
  }
  for (const clipKey of BACKGROUND_CLIPS) {
    try {
      await ensureExtractedClip(clipKey);
    } catch {
      // On-demand endpoint will retry if needed
    }
  }
}

async function runPreparePipeline(): Promise<void> {
  if (prepareState.started) return;
  prepareState.started = true;
  prepareState.error = null;
  prepareState.completedSteps = 0;

  try {
    prepareState.currentTask = 'Downloading original MP3 soundtrack';
    await ensureRepoFile(AUDIO_FILE);
    prepareState.completedSteps += 1;

    prepareState.currentTask = 'Downloading stage & memory reference art';
    await Promise.all(Object.values(REF_IMAGES).map((f) => ensureRepoFile(f)));
    prepareState.completedSteps += 1;

    prepareState.currentTask = 'Downloading White Dress Soo-ah FBX rig';
    await ensureRepoFile(RIG_FILES.white);
    await ensureRigTexture('white');
    prepareState.completedSteps += 1;

    for (const clipKey of INITIAL_CLIPS) {
      prepareState.currentTask = `Extracting opening clip: ${clipKey.replace(/_/g, ' ')}`;
      await ensureExtractedClip(clipKey);
      prepareState.completedSteps += 1;
    }

    prepareState.currentTask = 'Core stage ready';
    prepareState.ready = true;

    // Warm Black Dress rig & remaining performance clips quietly in background
    void warmBackgroundAssets();
  } catch (err) {
    prepareState.error = err instanceof Error ? err.message : String(err);
    prepareState.started = false;
  }
}

function streamFileWithRange(req: Request, res: Response, filePath: string, contentType: string): void {
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=86400');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
    if (Number.isNaN(start) || start >= total || end >= total) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
      return;
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    res.setHeader('Content-Length', String(end - start + 1));
    res.setHeader('Content-Type', contentType);
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.status(200);
  res.setHeader('Content-Length', String(total));
  res.setHeader('Content-Type', contentType);
  fs.createReadStream(filePath).pipe(res);
}

async function startServer(): Promise<void> {
  const app = express();

  if (checkAllEssentialCached()) {
    prepareState.started = true;
    prepareState.ready = true;
    prepareState.completedSteps = prepareState.totalSteps;
    prepareState.currentTask = 'Core stage ready';
    void warmBackgroundAssets();
  }

  app.get('/api/assets/status', (_req, res) => {
    if (!prepareState.ready && checkAllEssentialCached()) {
      prepareState.ready = true;
      prepareState.completedSteps = prepareState.totalSteps;
      prepareState.currentTask = 'Core stage ready';
    }
    res.json({
      ...prepareState,
      progress: Math.min(1, prepareState.completedSteps / Math.max(1, prepareState.totalSteps)),
    });
  });

  app.post('/api/assets/prepare', (_req, res) => {
    void runPreparePipeline();
    res.json({
      ...prepareState,
      progress: Math.min(1, prepareState.completedSteps / Math.max(1, prepareState.totalSteps)),
    });
  });

  app.get('/api/assets/audio', async (req, res) => {
    try {
      const filePath = await ensureRepoFile(AUDIO_FILE);
      streamFileWithRange(req, res, filePath, 'audio/mpeg');
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Audio fetch failed' });
    }
  });

  app.get('/api/assets/ref/:id', async (req, res) => {
    const repoFile = REF_IMAGES[req.params.id];
    if (!repoFile) {
      res.status(404).json({ error: 'Reference image not found' });
      return;
    }
    try {
      const filePath = await ensureRepoFile(repoFile);
      streamFileWithRange(req, res, filePath, 'image/png');
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Image fetch failed' });
    }
  });

  app.get('/api/assets/rig-meta/:variant', async (req, res) => {
    const repoFile = RIG_FILES[req.params.variant];
    if (!repoFile) {
      res.status(404).json({ error: 'Rig variant not found' });
      return;
    }
    try {
      const filePath = await ensureRepoFile(repoFile);
      const stat = fs.statSync(filePath);
      res.json({ variant: req.params.variant, size: stat.size });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Rig fetch failed' });
    }
  });

  app.get('/api/assets/rig-tex/:variant', async (req, res) => {
    if (!RIG_FILES[req.params.variant]) {
      res.status(404).json({ error: 'Rig variant not found' });
      return;
    }
    try {
      const pngPath = await ensureRigTexture(req.params.variant);
      streamFileWithRange(req, res, pngPath, 'image/png');
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Rig texture fetch failed' });
    }
  });

  app.get('/api/assets/rig/:variant', async (req, res) => {
    const repoFile = RIG_FILES[req.params.variant];
    if (!repoFile) {
      res.status(404).json({ error: 'Rig variant not found' });
      return;
    }
    try {
      const filePath = await ensureRepoFile(repoFile);
      const stat = fs.statSync(filePath);
      const total = stat.size;
      const offsetParam = req.query.offset;
      const lengthParam = req.query.length;

      if (offsetParam !== undefined) {
        const offset = Math.max(0, parseInt(String(offsetParam), 10) || 0);
        const maxLen = Math.min(8 * 1024 * 1024, parseInt(String(lengthParam ?? 6 * 1024 * 1024), 10) || 6 * 1024 * 1024);
        if (offset >= total) {
          res.status(416).json({ error: 'Offset out of bounds' });
          return;
        }
        const end = Math.min(total - 1, offset + maxLen - 1);
        res.status(200);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', String(end - offset + 1));
        res.setHeader('X-Total-Size', String(total));
        fs.createReadStream(filePath, { start: offset, end }).pipe(res);
        return;
      }

      streamFileWithRange(req, res, filePath, 'application/octet-stream');
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Rig fetch failed' });
    }
  });

  app.get('/api/assets/clip/:clipKey', async (req, res) => {
    const clipKey = req.params.clipKey;
    if (!CLIP_FILES[clipKey]) {
      res.status(404).json({ error: 'Unknown animation clip' });
      return;
    }
    try {
      const jsonPath = await ensureExtractedClip(clipKey);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', 'application/json');
      fs.createReadStream(jsonPath).pipe(res);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Clip extraction failed' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skin and Bone and Name server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
