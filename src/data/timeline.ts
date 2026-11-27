export type EnvironmentId =
  | 'stage'
  | 'dressing_room'
  | 'corridor'
  | 'rain_park'
  | 'kitchen'
  | 'staircase'
  | 'rain_street';

export type DressVariant = 'white' | 'black';

export interface ClipBeat {
  atProgress: number; // 0..1 normalized within shot
  clipKey: string;
  timeScale?: number;
}

export interface TedWalkCue {
  visible: boolean;
  startPos: [number, number, number];
  endPos: [number, number, number];
  speed?: number;
  pingPong?: boolean;
}

export interface ShotCue {
  id: string;
  label: string;
  section: string;
  startTime: number;
  endTime: number;
  environment: EnvironmentId;
  dress: DressVariant;
  clipKey: string;
  animationSequence: ClipBeat[];
  clipTimeScale?: number;
  stripRootXZ?: boolean;
  walkSpeedZ?: number;
  tedWalk?: TedWalkCue;
  cameraStart: [number, number, number];
  cameraEnd: [number, number, number];
  targetStart: [number, number, number];
  targetEnd: [number, number, number];
  fovStart?: number;
  fovEnd?: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fogColor: string;
  fogDensity: number;
  rainIntensity: number;
  cameraFlashes: boolean;
  warmth: number; // 0 = cold idol stage, 1 = warm lived truth
}

export interface LyricCue {
  startTime: number;
  endTime: number;
  text: string;
  section?: string;
}

export const SONG_DURATION = 356.2;
export const SONG_BPM = 76.5;

export const CURATED_CLIP_KEYS: string[] = [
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

export const SHOTS: ShotCue[] = [
  {
    id: 'C01',
    label: 'Dark Stage',
    section: 'Verse 1',
    startTime: 0,
    endTime: 24.2,
    environment: 'stage',
    dress: 'white',
    clipKey: 'sad_idle',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'sad_idle', timeScale: 0.92 },
      { atProgress: 0.3, clipKey: 'thinking', timeScale: 0.96 },
      { atProgress: 0.58, clipKey: 'rejected', timeScale: 0.95 },
      { atProgress: 0.82, clipKey: 'dismissing_gesture', timeScale: 0.95 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    cameraStart: [0.35, 1.38, 4.4],
    cameraEnd: [-0.28, 1.28, 2.3],
    targetStart: [0, 1.05, 0],
    targetEnd: [0, 1.12, 0],
    fovStart: 40,
    fovEnd: 35,
    keyColor: '#dbeafe',
    keyIntensity: 2.35,
    rimColor: '#93c5fd',
    rimIntensity: 2.0,
    hemiSky: '#1e293b',
    hemiGround: '#090a0f',
    hemiIntensity: 0.58,
    fogColor: '#07080c',
    fogDensity: 0.045,
    rainIntensity: 0.35,
    cameraFlashes: true,
    warmth: 0.0,
  },
  {
    id: 'C02',
    label: 'Dressing Room Mirror',
    section: 'Verse 1',
    startTime: 24.2,
    endTime: 47.0,
    environment: 'dressing_room',
    dress: 'white',
    clipKey: 'thinking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'thinking', timeScale: 0.95 },
      { atProgress: 0.34, clipKey: 'sad_idle', timeScale: 0.95 },
      { atProgress: 0.68, clipKey: 'dismissing_gesture', timeScale: 0.95 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    cameraStart: [1.45, 1.26, 2.25],
    cameraEnd: [0.72, 1.24, 1.75],
    targetStart: [-0.2, 1.1, -0.35],
    targetEnd: [0.05, 1.15, -0.25],
    fovStart: 38,
    fovEnd: 34,
    keyColor: '#fef3c7',
    keyIntensity: 1.9,
    rimColor: '#93c5fd',
    rimIntensity: 1.35,
    hemiSky: '#334155',
    hemiGround: '#11131a',
    hemiIntensity: 0.78,
    fogColor: '#0e1017',
    fogDensity: 0.034,
    rainIntensity: 0.45,
    cameraFlashes: false,
    warmth: 0.25,
  },
  {
    id: 'C03',
    label: 'Rain Window',
    section: 'Pre-Chorus 1',
    startTime: 47.0,
    endTime: 63.3,
    environment: 'dressing_room',
    dress: 'white',
    clipKey: 'talking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'talking', timeScale: 1.0 },
      { atProgress: 0.38, clipKey: 'rejected', timeScale: 0.95 },
      { atProgress: 0.72, clipKey: 'standing_arguing', timeScale: 0.95 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    cameraStart: [-1.55, 1.24, 1.95],
    cameraEnd: [-0.62, 1.26, 1.55],
    targetStart: [0, 1.16, 0],
    targetEnd: [0, 1.18, 0],
    fovStart: 35,
    fovEnd: 32,
    keyColor: '#bfdbfe',
    keyIntensity: 1.8,
    rimColor: '#60a5fa',
    rimIntensity: 2.15,
    hemiSky: '#1e3a5f',
    hemiGround: '#0b0e16',
    hemiIntensity: 0.68,
    fogColor: '#0b0e16',
    fogDensity: 0.04,
    rainIntensity: 0.88,
    cameraFlashes: false,
    warmth: 0.18,
  },
  {
    id: 'C04',
    label: 'Empty Arena Chorus',
    section: 'Chorus 1',
    startTime: 63.3,
    endTime: 73.2,
    environment: 'stage',
    dress: 'white',
    clipKey: 'talking_2',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'talking_2', timeScale: 1.04 },
      { atProgress: 0.48, clipKey: 'standing_arguing', timeScale: 1.0 },
    ],
    clipTimeScale: 1.02,
    stripRootXZ: true,
    cameraStart: [-1.75, 1.15, 2.8],
    cameraEnd: [1.45, 1.32, 2.55],
    targetStart: [0, 1.05, 0],
    targetEnd: [0, 1.12, 0],
    fovStart: 42,
    fovEnd: 37,
    keyColor: '#f8fafc',
    keyIntensity: 2.6,
    rimColor: '#93c5fd',
    rimIntensity: 2.25,
    hemiSky: '#334155',
    hemiGround: '#090b10',
    hemiIntensity: 0.72,
    fogColor: '#080a10',
    fogDensity: 0.038,
    rainIntensity: 0.2,
    cameraFlashes: true,
    warmth: 0.15,
  },
  {
    id: 'C05',
    label: 'Kitchen Laughter',
    section: 'Chorus 1',
    startTime: 73.2,
    endTime: 96.0,
    environment: 'kitchen',
    dress: 'white',
    clipKey: 'standing_greeting',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'standing_greeting', timeScale: 0.96 },
      { atProgress: 0.35, clipKey: 'talking', timeScale: 1.0 },
      { atProgress: 0.7, clipKey: 'thinking', timeScale: 0.95 },
    ],
    clipTimeScale: 0.96,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [-2.35, 0, -1.78],
      endPos: [2.25, 0, -1.78],
      speed: 0.55,
      pingPong: true,
    },
    cameraStart: [1.48, 1.28, 2.48],
    cameraEnd: [-0.95, 1.24, 1.98],
    targetStart: [0.15, 0.98, -0.15],
    targetEnd: [-0.1, 1.05, -0.35],
    fovStart: 42,
    fovEnd: 38,
    keyColor: '#fbbf24',
    keyIntensity: 2.35,
    rimColor: '#fb923c',
    rimIntensity: 1.65,
    hemiSky: '#4a3520',
    hemiGround: '#1c1209',
    hemiIntensity: 0.92,
    fogColor: '#17110c',
    fogDensity: 0.025,
    rainIntensity: 0,
    cameraFlashes: false,
    warmth: 0.92,
  },
  {
    id: 'C06',
    label: 'Backstage Poster Cut',
    section: 'Post-Chorus 1',
    startTime: 96.0,
    endTime: 112.8,
    environment: 'corridor',
    dress: 'white',
    clipKey: 'start_walking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'start_walking', timeScale: 0.95 },
      { atProgress: 0.35, clipKey: 'walking', timeScale: 0.95 },
      { atProgress: 0.72, clipKey: 'stop_walking', timeScale: 0.92 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    walkSpeedZ: 0.12,
    cameraStart: [0.35, 1.25, 3.05],
    cameraEnd: [-0.42, 1.24, 1.92],
    targetStart: [0, 1.08, -0.2],
    targetEnd: [0, 1.15, -0.5],
    fovStart: 40,
    fovEnd: 36,
    keyColor: '#e2e8f0',
    keyIntensity: 2.05,
    rimColor: '#fbbf24',
    rimIntensity: 1.55,
    hemiSky: '#273043',
    hemiGround: '#12131a',
    hemiIntensity: 0.76,
    fogColor: '#0c0e14',
    fogDensity: 0.036,
    rainIntensity: 0,
    cameraFlashes: true,
    warmth: 0.45,
  },
  {
    id: 'C07',
    label: 'Lanterns & Rain Edge',
    section: 'Verse 2',
    startTime: 112.8,
    endTime: 129.0,
    environment: 'rain_park',
    dress: 'black',
    clipKey: 'black_start_walking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_start_walking', timeScale: 0.96 },
      { atProgress: 0.36, clipKey: 'walking', timeScale: 0.98 },
      { atProgress: 0.72, clipKey: 'black_standing_idle', timeScale: 0.95 },
    ],
    clipTimeScale: 0.96,
    stripRootXZ: true,
    walkSpeedZ: 0.16,
    tedWalk: {
      visible: true,
      startPos: [-4.6, 0.14, -3.4],
      endPos: [4.6, 0.14, -3.4],
      speed: 0.65,
      pingPong: true,
    },
    cameraStart: [1.52, 1.18, 3.35],
    cameraEnd: [0.42, 1.2, 2.5],
    targetStart: [0, 1.0, 0],
    targetEnd: [0, 1.08, 0.25],
    fovStart: 42,
    fovEnd: 37,
    keyColor: '#fcd34d',
    keyIntensity: 2.15,
    rimColor: '#60a5fa',
    rimIntensity: 1.7,
    hemiSky: '#1e293b',
    hemiGround: '#1a140d',
    hemiIntensity: 0.75,
    fogColor: '#0d1018',
    fogDensity: 0.04,
    rainIntensity: 0.92,
    cameraFlashes: false,
    warmth: 0.65,
  },
  {
    id: 'C08',
    label: 'Distant Autograph Line',
    section: 'Verse 2 / Pre-Chorus 2',
    startTime: 129.0,
    endTime: 152.2,
    environment: 'rain_park',
    dress: 'black',
    clipKey: 'black_standing_greeting',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_standing_greeting', timeScale: 0.95 },
      { atProgress: 0.3, clipKey: 'black_talking', timeScale: 0.98 },
      { atProgress: 0.6, clipKey: 'black_thinking', timeScale: 0.94 },
      { atProgress: 0.82, clipKey: 'black_crazy_gesture', timeScale: 0.96 },
    ],
    clipTimeScale: 0.96,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [4.4, 0.14, -4.3],
      endPos: [-4.4, 0.14, -4.3],
      speed: 0.6,
      pingPong: true,
    },
    cameraStart: [-1.38, 1.22, 2.95],
    cameraEnd: [0.95, 1.28, 2.35],
    targetStart: [0, 1.08, 0],
    targetEnd: [0, 1.1, -0.45],
    fovStart: 40,
    fovEnd: 36,
    keyColor: '#fde68a',
    keyIntensity: 2.25,
    rimColor: '#f59e0b',
    rimIntensity: 1.8,
    hemiSky: '#293245',
    hemiGround: '#1f160d',
    hemiIntensity: 0.8,
    fogColor: '#10131b',
    fogDensity: 0.036,
    rainIntensity: 0.78,
    cameraFlashes: false,
    warmth: 0.75,
  },
  {
    id: 'C09',
    label: 'Warm Kitchen Memory',
    section: 'Chorus 2',
    startTime: 152.2,
    endTime: 184.8,
    environment: 'kitchen',
    dress: 'black',
    clipKey: 'black_thinking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_thinking', timeScale: 0.95 },
      { atProgress: 0.3, clipKey: 'black_talking', timeScale: 0.98 },
      { atProgress: 0.62, clipKey: 'black_standing_greeting', timeScale: 0.94 },
      { atProgress: 0.84, clipKey: 'black_standing_idle', timeScale: 0.9 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [2.25, 0, -1.78],
      endPos: [-2.35, 0, -1.78],
      speed: 0.52,
      pingPong: true,
    },
    cameraStart: [1.5, 1.28, 2.48],
    cameraEnd: [-0.95, 1.24, 1.98],
    targetStart: [0.15, 0.98, -0.15],
    targetEnd: [-0.08, 1.05, -0.35],
    fovStart: 42,
    fovEnd: 37,
    keyColor: '#fbbf24',
    keyIntensity: 2.45,
    rimColor: '#fb923c',
    rimIntensity: 1.7,
    hemiSky: '#4a3520',
    hemiGround: '#1c1209',
    hemiIntensity: 0.92,
    fogColor: '#17110c',
    fogDensity: 0.025,
    rainIntensity: 0,
    cameraFlashes: false,
    warmth: 0.95,
  },
  {
    id: 'C10',
    label: 'Slippers on the Staircase',
    section: 'Post-Chorus 2',
    startTime: 184.8,
    endTime: 202.8,
    environment: 'staircase',
    dress: 'black',
    clipKey: 'stop_walking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'stop_walking', timeScale: 0.9 },
      { atProgress: 0.35, clipKey: 'black_standing_greeting', timeScale: 0.95 },
      { atProgress: 0.68, clipKey: 'black_standing_idle', timeScale: 0.9 },
    ],
    clipTimeScale: 0.92,
    stripRootXZ: true,
    cameraStart: [-1.15, 1.35, 2.6],
    cameraEnd: [0.65, 1.25, 2.0],
    targetStart: [0, 1.05, 0],
    targetEnd: [0, 1.1, 0],
    fovStart: 38,
    fovEnd: 34,
    keyColor: '#fcd34d',
    keyIntensity: 2.25,
    rimColor: '#f59e0b',
    rimIntensity: 1.5,
    hemiSky: '#43301c',
    hemiGround: '#18110a',
    hemiIntensity: 0.88,
    fogColor: '#15100c',
    fogDensity: 0.032,
    rainIntensity: 0.3,
    cameraFlashes: false,
    warmth: 0.9,
  },
  {
    id: 'C11',
    label: 'Rain Street Reflections',
    section: 'Bridge',
    startTime: 202.8,
    endTime: 246.8,
    environment: 'rain_street',
    dress: 'black',
    clipKey: 'crying',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'crying', timeScale: 0.92 },
      { atProgress: 0.28, clipKey: 'rejected', timeScale: 0.96 },
      { atProgress: 0.56, clipKey: 'black_talking', timeScale: 0.98 },
      { atProgress: 0.8, clipKey: 'black_thinking', timeScale: 0.94 },
    ],
    clipTimeScale: 0.95,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [-3.4, 0, -6.4],
      endPos: [3.4, 0, -5.8],
      speed: 0.62,
      pingPong: true,
    },
    cameraStart: [0.9, 1.14, 2.85],
    cameraEnd: [-0.75, 1.24, 1.98],
    targetStart: [0, 1.02, 0],
    targetEnd: [0, 1.12, -0.35],
    fovStart: 39,
    fovEnd: 34,
    keyColor: '#cbd5e1',
    keyIntensity: 2.05,
    rimColor: '#fbbf24',
    rimIntensity: 2.15,
    hemiSky: '#1e293b',
    hemiGround: '#13100d',
    hemiIntensity: 0.72,
    fogColor: '#0b0e15',
    fogDensity: 0.038,
    rainIntensity: 1.0,
    cameraFlashes: false,
    warmth: 0.55,
  },
  {
    id: 'C12',
    label: 'Open Street Lift',
    section: 'Lift',
    startTime: 246.8,
    endTime: 282.0,
    environment: 'rain_street',
    dress: 'black',
    clipKey: 'black_crazy_gesture',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_crazy_gesture', timeScale: 0.98 },
      { atProgress: 0.28, clipKey: 'standing_arguing', timeScale: 1.02 },
      { atProgress: 0.56, clipKey: 'black_start_walking', timeScale: 1.0 },
      { atProgress: 0.8, clipKey: 'black_talking', timeScale: 1.0 },
    ],
    clipTimeScale: 0.98,
    stripRootXZ: true,
    walkSpeedZ: 0.12,
    tedWalk: {
      visible: true,
      startPos: [3.6, 0, -5.6],
      endPos: [-3.6, 0, -6.8],
      speed: 0.68,
      pingPong: true,
    },
    cameraStart: [-0.45, 1.1, 3.2],
    cameraEnd: [0.28, 1.26, 2.05],
    targetStart: [0, 1.05, 0],
    targetEnd: [0, 1.14, -0.25],
    fovStart: 42,
    fovEnd: 36,
    keyColor: '#fde68a',
    keyIntensity: 2.65,
    rimColor: '#f59e0b',
    rimIntensity: 2.4,
    hemiSky: '#3b2e1e',
    hemiGround: '#1b140d',
    hemiIntensity: 0.9,
    fogColor: '#16120e',
    fogDensity: 0.028,
    rainIntensity: 0.75,
    cameraFlashes: false,
    warmth: 0.95,
  },
  {
    id: 'C13',
    label: 'Stage & Lived World',
    section: 'Final Chorus',
    startTime: 282.0,
    endTime: 295.2,
    environment: 'stage',
    dress: 'black',
    clipKey: 'black_talking',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_talking', timeScale: 1.02 },
      { atProgress: 0.52, clipKey: 'black_crazy_gesture', timeScale: 1.0 },
    ],
    clipTimeScale: 1.02,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [-4.8, -0.08, -6.0],
      endPos: [4.8, -0.08, -6.0],
      speed: 0.7,
      pingPong: true,
    },
    cameraStart: [1.65, 1.25, 2.9],
    cameraEnd: [-1.15, 1.32, 2.35],
    targetStart: [0, 1.08, 0],
    targetEnd: [0, 1.12, 0],
    fovStart: 40,
    fovEnd: 36,
    keyColor: '#fef08a',
    keyIntensity: 2.7,
    rimColor: '#fb923c',
    rimIntensity: 2.2,
    hemiSky: '#3a2d20',
    hemiGround: '#14110e',
    hemiIntensity: 0.85,
    fogColor: '#120f0c',
    fogDensity: 0.032,
    rainIntensity: 0.25,
    cameraFlashes: true,
    warmth: 0.88,
  },
  {
    id: 'C14',
    label: 'Coffee on the Counter',
    section: 'Final Chorus',
    startTime: 295.2,
    endTime: 328.8,
    environment: 'kitchen',
    dress: 'black',
    clipKey: 'black_standing_greeting',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_standing_greeting', timeScale: 0.96 },
      { atProgress: 0.3, clipKey: 'black_talking', timeScale: 0.98 },
      { atProgress: 0.62, clipKey: 'black_thinking', timeScale: 0.95 },
      { atProgress: 0.84, clipKey: 'black_standing_idle', timeScale: 0.92 },
    ],
    clipTimeScale: 0.96,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [-2.35, 0, -1.78],
      endPos: [2.25, 0, -1.78],
      speed: 0.56,
      pingPong: true,
    },
    cameraStart: [1.52, 1.28, 2.52],
    cameraEnd: [-1.05, 1.24, 1.98],
    targetStart: [0.15, 0.98, -0.15],
    targetEnd: [-0.22, 1.05, -0.45],
    fovStart: 42,
    fovEnd: 37,
    keyColor: '#fde68a',
    keyIntensity: 2.55,
    rimColor: '#fb923c',
    rimIntensity: 1.85,
    hemiSky: '#4a3520',
    hemiGround: '#1c1209',
    hemiIntensity: 0.94,
    fogColor: '#17110c',
    fogDensity: 0.025,
    rainIntensity: 0,
    cameraFlashes: false,
    warmth: 0.98,
  },
  {
    id: 'C15',
    label: 'Rain-Soaked Street Outro',
    section: 'Outro',
    startTime: 328.8,
    endTime: SONG_DURATION,
    environment: 'rain_street',
    dress: 'black',
    clipKey: 'black_standing_idle',
    animationSequence: [
      { atProgress: 0.0, clipKey: 'black_standing_idle', timeScale: 0.9 },
      { atProgress: 0.35, clipKey: 'black_standing_greeting', timeScale: 0.9 },
      { atProgress: 0.72, clipKey: 'black_thinking', timeScale: 0.88 },
    ],
    clipTimeScale: 0.9,
    stripRootXZ: true,
    tedWalk: {
      visible: true,
      startPos: [-1.8, 0, -5.4],
      endPos: [2.1, 0, -8.8],
      speed: 0.45,
      pingPong: true,
    },
    cameraStart: [0.22, 1.22, 2.55],
    cameraEnd: [-0.08, 1.26, 1.82],
    targetStart: [0, 1.12, -0.2],
    targetEnd: [0, 1.14, -0.6],
    fovStart: 37,
    fovEnd: 33,
    keyColor: '#fde68a',
    keyIntensity: 2.15,
    rimColor: '#f59e0b',
    rimIntensity: 1.95,
    hemiSky: '#26232b',
    hemiGround: '#14110e',
    hemiIntensity: 0.75,
    fogColor: '#0c0d12',
    fogDensity: 0.036,
    rainIntensity: 0.65,
    cameraFlashes: false,
    warmth: 0.92,
  },
];

// Timestamps calibrated directly against the MP3's 350Hz-3200Hz vocal phrasing envelope
export const LYRICS: LyricCue[] = [
  // Verse 1 (vocal enters cleanly at 12.1s)
  { startTime: 12.0, endTime: 17.2, text: 'Spotlight on, 또 하얀 드레스', section: 'Verse 1' },
  { startTime: 17.2, endTime: 23.6, text: '짙은 메이크업, I fake the innocence' },
  { startTime: 23.6, endTime: 29.8, text: "사람들은 말해, '천사 같아, stay that way'" },
  { startTime: 29.8, endTime: 36.6, text: '숨 막히는 compliment, I cannot escape' },
  { startTime: 37.8, endTime: 41.8, text: '연습생 때 그렸던 모습' },
  { startTime: 41.8, endTime: 45.2, text: '다 잘려 나가, pretty filter on my truth' },
  { startTime: 45.2, endTime: 50.1, text: '넌 몰랐지, 빛 뒤의 stain' },
  { startTime: 50.1, endTime: 56.0, text: '무대 끝에 혼자 걷는 나의 lane' },

  // Pre-chorus 1
  { startTime: 56.0, endTime: 59.8, text: 'I did not fall from heaven, I walked here in the rain', section: 'Pre-Chorus 1' },
  { startTime: 59.8, endTime: 63.3, text: 'I am not your paper angel, I am skin and bone and name' },

  // Chorus 1 (chorus energy hits at 63.3s)
  { startTime: 63.3, endTime: 67.6, text: '이름으로 불러줘, not the poster on your wall', section: 'Chorus 1' },
  { startTime: 67.6, endTime: 73.2, text: '내가 넘어질 때에도, do not call it just a fall' },
  { startTime: 73.2, endTime: 78.8, text: 'I am laughter in the kitchen, 눈물 젖은 지하철' },
  { startTime: 78.8, endTime: 84.8, text: '완벽하지 않은 마음, that is where the magic dwells' },
  { startTime: 84.8, endTime: 89.4, text: 'If you need me to be flawless, you will lose me in the frame' },
  { startTime: 89.4, endTime: 96.0, text: 'I am more than what you printed, I am skin and bone and name' },

  // Post-chorus 1 (96.0s - 112.8s)
  { startTime: 96.0, endTime: 101.4, text: 'Oh oh, 이름으로 불러줘', section: 'Post-Chorus' },
  { startTime: 101.4, endTime: 105.8, text: 'Oh oh, not your paper angel' },
  { startTime: 105.8, endTime: 109.2, text: 'Oh oh, 이름으로 불러줘' },
  { startTime: 109.2, endTime: 112.8, text: 'Skin and bone and name' },

  // Verse 2 (112.8s - 144.5s)
  { startTime: 112.8, endTime: 117.2, text: '맨 뒤에서 들리던 fan chant', section: 'Verse 2' },
  { startTime: 117.2, endTime: 122.6, text: '작은 피켓 들고 있던 그 한 사람' },
  { startTime: 122.6, endTime: 128.6, text: 'Lantern in the dark, 네가 비춘 나의 stage' },
  { startTime: 128.6, endTime: 132.2, text: '그때 처음 알았어, love is not a cage' },
  { startTime: 132.2, endTime: 135.7, text: '계약서에 없는 약속' },
  { startTime: 135.7, endTime: 141.5, text: '우리 둘의 밤을 지키는 작은 촛불' },
  { startTime: 141.5, endTime: 144.5, text: '세상이 다 욕해도, you stayed' },
  { startTime: 144.5, endTime: 147.6, text: '나의 잘못보다 나를 먼저 안아 준 사람' },

  // Pre-chorus 2 (147.6s - 152.2s)
  { startTime: 147.6, endTime: 149.9, text: 'I did not fall from heaven, I walked here in the rain', section: 'Pre-Chorus 2' },
  { startTime: 149.9, endTime: 152.2, text: 'I am not your paper angel, I am skin and bone and name' },

  // Chorus 2 (152.2s - 184.8s)
  { startTime: 152.2, endTime: 157.9, text: '이름으로 불러줘, not the rumour that you read', section: 'Chorus 2' },
  { startTime: 157.9, endTime: 163.3, text: '나는 깨진 약속이 아냐, vows we meant and said' },
  { startTime: 163.3, endTime: 169.9, text: 'I am slippers on the staircase, 떡국 끓는 새해 밤' },
  { startTime: 169.9, endTime: 174.9, text: '조용히 웃는 옆모습, 더 이상은 숨지 않아' },
  { startTime: 174.9, endTime: 180.5, text: 'If you need me to be perfect, you will break me just the same' },
  { startTime: 180.5, endTime: 184.8, text: 'I am more than what you printed, I am skin and bone and name' },

  // Post-chorus 2 (184.8s - 202.8s)
  { startTime: 184.8, endTime: 189.4, text: 'Oh oh, 이름으로 불러줘', section: 'Post-Chorus' },
  { startTime: 189.4, endTime: 194.0, text: 'Oh oh, Ari도, 수아도' },
  { startTime: 194.0, endTime: 197.4, text: 'Oh oh, 이름으로 불러줘' },
  { startTime: 197.4, endTime: 202.8, text: 'Skin and bone and name' },

  // Bridge (202.8s - 246.8s)
  { startTime: 202.8, endTime: 208.6, text: '난 떨어진 천사가 아냐, 비를 밟고 걸어왔지', section: 'Bridge' },
  { startTime: 208.6, endTime: 214.6, text: '종이 같은 천사가 아냐, 살과 뼈, 내 이름이지' },
  { startTime: 214.6, endTime: 221.0, text: 'If you only love the drawing, you will never stay for rain' },
  { startTime: 221.0, endTime: 226.8, text: 'If you only want the story, you will never learn my name' },
  { startTime: 226.8, endTime: 232.6, text: '불러줘, 내가 잊을 때' },
  { startTime: 232.6, endTime: 238.6, text: '속삭여, when I am lost again' },
  { startTime: 238.6, endTime: 243.4, text: '무대 위의 나와' },
  { startTime: 243.4, endTime: 246.8, text: '키친 불빛 아래 나, same heart, same name' },

  // Lift (246.8s - 282.0s)
  { startTime: 246.8, endTime: 252.4, text: 'No more hiding in the corners of your story,', section: 'Lift' },
  { startTime: 252.4, endTime: 258.0, text: 'No more waiting for permission just to breathe.' },
  { startTime: 258.0, endTime: 263.6, text: 'If I burn, I burn for something of my choosing,' },
  { startTime: 263.6, endTime: 270.0, text: 'If I stay, it will be because I chose to stay, not for you.' },
  { startTime: 270.0, endTime: 276.0, text: '이제 너의 대본 밖에서 숨 쉬어, I am free' },
  { startTime: 276.0, endTime: 282.0, text: '내가 고른 불에 타도, that is still on me' },

  // Final Chorus (282.0s - 328.8s)
  { startTime: 282.0, endTime: 288.2, text: '이름으로 불러줘, when the crowd is getting loud', section: 'Final Chorus' },
  { startTime: 288.2, endTime: 295.2, text: '내가 조명 밖에 서도, will you see me in the crowd' },
  { startTime: 295.2, endTime: 301.5, text: 'I am coffee on the counter, 사진 붙은 fridge door' },
  { startTime: 301.5, endTime: 308.0, text: '넘어지고 또 일어나, coming back a little more' },
  { startTime: 308.0, endTime: 316.0, text: 'If you need me to be spotless, you will lose me in the frame' },
  { startTime: 316.0, endTime: 328.8, text: 'I am more than what you printed, I am skin and bone and name' },

  // Outro (328.8s - 356.2s)
  { startTime: 328.8, endTime: 334.2, text: 'Turn the cameras off a minute, let the glitter fade away', section: 'Outro' },
  { startTime: 334.2, endTime: 338.8, text: '비가 그친 이 거리에서, I still choose to stay' },
  { startTime: 338.8, endTime: 343.6, text: 'I did not fall from heaven, I walked here through all this rain' },
  { startTime: 343.6, endTime: 350.0, text: 'If you still want who is left now, you can call me by my name' },
  { startTime: 350.0, endTime: 352.6, text: 'Oh oh, 이름으로 불러줘' },
  { startTime: 352.6, endTime: 356.2, text: 'Skin and bone and name.' },
];

export function getShotAtTime(time: number): ShotCue {
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (time >= s.startTime && time < s.endTime) {
      return s;
    }
  }
  return time >= SONG_DURATION ? SHOTS[SHOTS.length - 1] : SHOTS[0];
}

export function getClipBeatForShot(shot: ShotCue, shotProgress: number): ClipBeat {
  if (!shot.animationSequence || shot.animationSequence.length === 0) {
    return { atProgress: 0, clipKey: shot.clipKey, timeScale: shot.clipTimeScale ?? 1.0 };
  }
  let chosen = shot.animationSequence[0];
  for (let i = 0; i < shot.animationSequence.length; i++) {
    if (shotProgress >= shot.animationSequence[i].atProgress) {
      chosen = shot.animationSequence[i];
    }
  }
  return chosen;
}

export function getLyricAtTime(time: number): LyricCue | null {
  for (let i = 0; i < LYRICS.length; i++) {
    const l = LYRICS[i];
    if (time >= l.startTime && time < l.endTime) {
      return l;
    }
  }
  return null;
}
