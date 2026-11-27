import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { createEnvironmentRig, type EnvironmentRig } from './environments';
import { ScenePhysicsWorld } from './physics';
import { createProceduralTexturePack, type ProceduralTexturePack } from './proceduralTextures';
import {
  CURATED_CLIP_KEYS,
  getClipBeatForShot,
  getShotAtTime,
  SONG_BPM,
  type ClipBeat,
  type DressVariant,
  type ShotCue,
} from '../data/timeline';

export type RigVariant = DressVariant | 'ted';
export type RainOverride = 'auto' | 'pour' | 'off';

export interface EngineCallbacks {
  onLoadProgress: (status: string, progress: number) => void;
  onReady: () => void;
  onError: (msg: string) => void;
  onContextLost: (lost: boolean) => void;
}

export interface EngineSnapshot {
  time: number;
  isPlaying: boolean;
  freeOrbit: boolean;
  audioEnergy: number;
  rainOverride: RainOverride;
}

interface RigBoneRefs {
  spine2?: THREE.Bone;
  neck?: THREE.Bone;
  head?: THREE.Bone;
  leftArm?: THREE.Bone;
  rightArm?: THREE.Bone;
  rightForeArm?: THREE.Bone;
  rightHand?: THREE.Bone;
}

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _colorScratch = new THREE.Color();
const _tedStart = new THREE.Vector3();
const _tedEnd = new THREE.Vector3();
const _tedDir = new THREE.Vector3();
const _steamOrigin = new THREE.Vector3();

const SOOAH_POSTER_URLS = [
  '/src/assets/images/sooah_kpop_poster_white_1795769644954.jpg',
  '/src/assets/images/sooah_kpop_poster_black_1795769644564.jpg',
  '/src/assets/images/sooah_kitchen_snapshot_1795769625296.jpg',
];

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function normalizeClipTracks(rawClip: THREE.AnimationClip, stripXZ: boolean): THREE.AnimationClip {
  const clip = rawClip.clone();
  if (!stripXZ) return clip;

  for (const track of clip.tracks) {
    const lower = track.name.toLowerCase();
    if (lower.endsWith('hips.position')) {
      const vals = track.values;
      if (vals.length >= 3) {
        const baseX = vals[0];
        const baseZ = vals[2];
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = baseX;
          vals[i + 2] = baseZ;
        }
      }
    }
  }
  return clip;
}

function normalizeCharacterRig(root: THREE.Group, targetHeight = 1.65): void {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.001) {
    const scaleFactor = targetHeight / size.y;
    root.scale.multiplyScalar(scaleFactor);
  }
  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= scaledBox.min.y;

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m && 'envMapIntensity' in m) {
          (m as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
        }
      }
    }
  });
}

function findRigBones(root: THREE.Group): RigBoneRefs {
  const refs: RigBoneRefs = {};
  root.traverse((obj) => {
    if (!(obj as THREE.Bone).isBone) return;
    const b = obj as THREE.Bone;
    const n = b.name.toLowerCase();
    if (n.endsWith('spine2')) refs.spine2 = b;
    else if (n.endsWith('neck')) refs.neck = b;
    else if (n.endsWith('head')) refs.head = b;
    else if (n.endsWith('leftarm')) refs.leftArm = b;
    else if (n.endsWith('rightarm')) refs.rightArm = b;
    else if (n.endsWith('rightforearm')) refs.rightForeArm = b;
    else if (n.endsWith('righthand')) refs.rightHand = b;
  });
  return refs;
}

export class MusicVideoEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremEnvTex: THREE.Texture;
  private texturePack: ProceduralTexturePack;
  private physics: ScenePhysicsWorld;
  private envRig!: EnvironmentRig;

  // Lighting Rig
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private flashLight: THREE.PointLight;
  private fog: THREE.FogExp2;

  // Character Rigs & Animation Mixers
  private characterStageRoot = new THREE.Group();
  private tedStageRoot = new THREE.Group();
  private rigs: Partial<Record<RigVariant, THREE.Group>> = {};
  private rigBones: Partial<Record<RigVariant, RigBoneRefs>> = {};
  private mixers: Partial<Record<RigVariant, THREE.AnimationMixer>> = {};
  private activeActions: Partial<Record<RigVariant, THREE.AnimationAction>> = {};
  private loadingVariants = new Set<RigVariant>();
  private clips = new Map<string, THREE.AnimationClip>();
  private refTextures: THREE.Texture[] = [];

  // Runtime Playback State
  private snapshot: EngineSnapshot = {
    time: 0,
    isPlaying: false,
    freeOrbit: false,
    audioEnergy: 0,
    rainOverride: 'auto',
  };
  private currentShotId = '';
  private currentClipKey = '';
  private currentDress: DressVariant = 'white';
  private userControllingOrbit = false;
  private flashPulse = 0;
  private lastBeatIndex = -1;

  // Loop & Lifecycle
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07080c);
    this.fog = new THREE.FogExp2(0x07080c, 0.042);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTex;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    this.camera.position.set(0.35, 1.38, 4.4);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.08, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 12;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.enabled = false;
    this.controls.addEventListener('start', () => {
      this.userControllingOrbit = true;
    });

    // Studio 3-Point + Hemisphere + Paparazzi Flash Rig
    this.hemiLight = new THREE.HemisphereLight(0x1e293b, 0x090a0f, 0.6);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xdbeafe, 2.3);
    this.keyLight.position.set(2.8, 4.6, 3.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 16;
    const d = 3.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 1.9);
    this.rimLight.position.set(-2.4, 3.4, -3.5);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0x94a3b8, 0.58);
    this.fillLight.position.set(-3.2, 2.0, 2.8);
    this.scene.add(this.fillLight);

    this.flashLight = new THREE.PointLight(0xffffff, 0, 14, 1.6);
    this.flashLight.position.set(0, 1.6, 3.6);
    this.scene.add(this.flashLight);

    this.texturePack = createProceduralTexturePack(
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    this.physics = new ScenePhysicsWorld(this.scene);

    this.scene.add(this.characterStageRoot);
    this.tedStageRoot.visible = false;
    this.scene.add(this.tedStageRoot);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onContextLost(false);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
  }

  public getCanvasElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public syncState(next: Partial<EngineSnapshot>): void {
    const prevOrbit = this.snapshot.freeOrbit;
    Object.assign(this.snapshot, next);

    if (prevOrbit !== this.snapshot.freeOrbit) {
      this.controls.enabled = this.snapshot.freeOrbit;
      this.userControllingOrbit = this.snapshot.freeOrbit;
    }
  }

  public jumpToShot(shot: ShotCue): void {
    this.snapshot.time = shot.startTime;
    this.userControllingOrbit = false;
    this.currentShotId = '';
    this.camera.position.set(...shot.cameraStart);
    this.controls.target.set(...shot.targetStart);
    this.camera.fov = shot.fovStart ?? 38;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.controls.target);
    this.applyShotImmediate(shot);
  }

  public async loadAssets(): Promise<void> {
    try {
      this.callbacks.onLoadProgress('Loading K-pop stage posters & memory artwork', 0.08);
      const texLoader = new THREE.TextureLoader();
      this.refTextures = await Promise.all(
        SOOAH_POSTER_URLS.map(
          (url) =>
            new Promise<THREE.Texture>((resolve) => {
              texLoader.load(
                url,
                (t) => {
                  t.colorSpace = THREE.SRGBColorSpace;
                  t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
                  resolve(t);
                },
                undefined,
                () => {
                  const c = document.createElement('canvas');
                  c.width = 64;
                  c.height = 64;
                  const ctx = c.getContext('2d');
                  if (ctx) {
                    ctx.fillStyle = '#1e293b';
                    ctx.fillRect(0, 0, 64, 64);
                  }
                  const fallback = new THREE.CanvasTexture(c);
                  fallback.colorSpace = THREE.SRGBColorSpace;
                  resolve(fallback);
                },
              );
            }),
        ),
      );

      this.envRig = createEnvironmentRig(this.scene, this.texturePack, this.refTextures, this.physics);

      // Grounding contact shadows under Soo-ah and Ted
      const createShadowDisc = (radius: number) => {
        const shadowMat = new THREE.MeshBasicMaterial({
          map: this.texturePack.contactShadow,
          transparent: true,
          depthWrite: false,
          opacity: 0.5,
        });
        const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(radius, radius), shadowMat);
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = 0.006;
        shadowPlane.renderOrder = 2;
        return shadowPlane;
      };
      this.characterStageRoot.add(createShadowDisc(0.9));
      this.tedStageRoot.add(createShadowDisc(0.95));

      // Load White Dress rig in <= 6 MB chunks so Cloud Run proxy never truncates
      await this.loadRigVariant('white', 'White Dress Soo-ah', 0.15, 0.78);

      // Load opening clip immediately so playback can begin fast
      this.callbacks.onLoadProgress('Loading opening motion', 0.86);
      await this.ensureClipLoaded('sad_idle');

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.applyShotImmediate(getShotAtTime(0));
      this.callbacks.onLoadProgress('Stage ready', 1.0);
      this.callbacks.onReady();
      this.startLoop();

      // Load Black Dress rig, Ted walking rig & remaining clips quietly in background
      void this.preloadBackgroundStageAssets();
    } catch (err) {
      this.callbacks.onError(err instanceof Error ? err.message : 'Failed to initialize 3D scene');
    }
  }

  private async loadRigVariant(
    variant: RigVariant,
    label: string,
    progressStart: number,
    progressEnd: number,
  ): Promise<void> {
    if (this.rigs[variant] || this.loadingVariants.has(variant) || this.disposed) return;
    this.loadingVariants.add(variant);

    try {
      const metaRes = await fetch(`/api/assets/rig-meta/${variant}`);
      if (!metaRes.ok) {
        throw new Error(`Failed to fetch ${label} metadata (HTTP ${metaRes.status})`);
      }
      const meta = (await metaRes.json()) as { size: number };
      const totalSize = meta.size;
      const chunkSize = 6 * 1024 * 1024;
      const combined = new Uint8Array(totalSize);

      let offset = 0;
      while (offset < totalSize) {
        if (this.disposed) return;
        const len = Math.min(chunkSize, totalSize - offset);
        const chunkRes = await fetch(
          `/api/assets/rig/${variant}?offset=${offset}&length=${len}`,
        );
        if (!chunkRes.ok) {
          throw new Error(`Failed to fetch ${label} chunk at ${offset} (HTTP ${chunkRes.status})`);
        }
        const chunkBuf = new Uint8Array(await chunkRes.arrayBuffer());
        combined.set(chunkBuf, offset);
        offset += chunkBuf.byteLength;

        const ratio = Math.min(1, offset / Math.max(1, totalSize));
        const mbDone = (offset / 1048576).toFixed(1);
        const mbTotal = (totalSize / 1048576).toFixed(1);
        this.callbacks.onLoadProgress(
          `Downloading ${label} (${mbDone} / ${mbTotal} MB)`,
          progressStart + ratio * (progressEnd - progressStart) * 0.85,
        );
      }

      if (this.disposed) return;
      this.callbacks.onLoadProgress(
        `Building ${label} skeleton`,
        progressStart + (progressEnd - progressStart) * 0.9,
      );

      await new Promise((r) => setTimeout(r, 16));

      const fbxManager = new THREE.LoadingManager();
      fbxManager.setURLModifier((url) => {
        if (url.includes('fbm/') || url.includes('texture_')) {
          return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
        }
        return url;
      });
      const fbxLoader = new FBXLoader(fbxManager);
      const group = fbxLoader.parse(combined.buffer, '');
      normalizeCharacterRig(group, variant === 'ted' ? 1.76 : 1.65);

      const rigTex = await new Promise<THREE.Texture | null>((resolve) => {
        new THREE.TextureLoader().load(
          `/api/assets/rig-tex/${variant}`,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
            t.flipY = true;
            t.needsUpdate = true;
            resolve(t);
          },
          undefined,
          () => resolve(null),
        );
      });

      if (rigTex) {
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              if (m && 'map' in m) {
                const std = m as THREE.MeshStandardMaterial;
                std.map = rigTex;
                std.color.setHex(0xffffff);
                std.needsUpdate = true;
              }
            }
          }
        });
      }

      this.rigs[variant] = group;
      this.rigBones[variant] = findRigBones(group);
      const mixer = new THREE.AnimationMixer(group);
      this.mixers[variant] = mixer;

      if (variant === 'ted') {
        group.visible = true;
        this.tedStageRoot.add(group);
        if (group.animations[0]) {
          const walkClip = normalizeClipTracks(group.animations[0], true);
          this.clips.set('ted_walking', walkClip);
          const tedAction = mixer.clipAction(walkClip);
          tedAction.setLoop(THREE.LoopRepeat, Infinity);
          tedAction.timeScale = 0.92;
          tedAction.play();
          this.activeActions.ted = tedAction;
        }
      } else {
        const activeShot = getShotAtTime(this.snapshot.time);
        group.visible = activeShot.dress === variant;
        this.characterStageRoot.add(group);

        const idleKey = variant === 'white' ? 'idle' : 'black_idle';
        if (group.animations[0]) {
          this.clips.set(idleKey, normalizeClipTracks(group.animations[0], true));
        }

        if (activeShot.dress === variant) {
          this.currentClipKey = '';
          const shotDur = Math.max(1, activeShot.endTime - activeShot.startTime);
          const p = THREE.MathUtils.clamp((this.snapshot.time - activeShot.startTime) / shotDur, 0, 1);
          this.switchDressAndClip(activeShot, getClipBeatForShot(activeShot, p), true);
        }
      }
    } finally {
      this.loadingVariants.delete(variant);
    }
  }

  private async preloadBackgroundStageAssets(): Promise<void> {
    try {
      await this.loadRigVariant('black', 'Black Dress Soo-ah', 0.88, 0.94);
    } catch {
      // Retried on demand
    }
    try {
      await this.loadRigVariant('ted', 'Ted Walking', 0.94, 0.99);
    } catch {
      // Retried on demand
    }
    const rest = CURATED_CLIP_KEYS.filter((k) => k !== 'sad_idle');
    for (const key of rest) {
      if (this.disposed) return;
      await this.ensureClipLoaded(key);
    }
  }

  private async ensureClipLoaded(key: string): Promise<THREE.AnimationClip | undefined> {
    if (this.clips.has(key)) return this.clips.get(key);
    try {
      const res = await fetch(`/api/assets/clip/${key}`);
      if (res.ok) {
        const json = await res.json();
        const parsed = THREE.AnimationClip.parse(json);
        const normalized = normalizeClipTracks(parsed, true);
        this.clips.set(key, normalized);
        return normalized;
      }
    } catch {
      // Graceful fallback
    }
    return undefined;
  }

  private switchDressAndClip(shot: ShotCue, beat: ClipBeat, forceSnap = false): void {
    const dressChanged = this.currentDress !== shot.dress;
    this.currentDress = shot.dress;

    if (shot.dress === 'black' && !this.rigs.black) {
      void this.loadRigVariant('black', 'Black Dress Soo-ah', 0.9, 0.95);
    }

    const activeDress: DressVariant = this.rigs[shot.dress] ? shot.dress : 'white';
    if (this.rigs.white) this.rigs.white.visible = activeDress === 'white';
    if (this.rigs.black) this.rigs.black.visible = activeDress === 'black';

    const mixer = this.mixers[activeDress];
    if (!mixer) return;

    const clip = this.clips.get(beat.clipKey);
    if (!clip) {
      void this.ensureClipLoaded(beat.clipKey).then((loadedClip) => {
        if (loadedClip && this.currentShotId === shot.id && !this.disposed) {
          this.currentClipKey = '';
          const dur = Math.max(1, shot.endTime - shot.startTime);
          const p = THREE.MathUtils.clamp((this.snapshot.time - shot.startTime) / dur, 0, 1);
          this.switchDressAndClip(shot, getClipBeatForShot(shot, p), false);
        }
      });
    }

    const activeClip =
      clip || this.clips.get(activeDress === 'white' ? 'idle' : 'black_idle');
    if (!activeClip) return;

    const targetKey = clip ? `${activeDress}:${beat.clipKey}` : `${activeDress}:fallback`;
    if (this.currentClipKey === targetKey && !dressChanged && !forceSnap) {
      return;
    }
    this.currentClipKey = targetKey;

    const timeScale = beat.timeScale ?? shot.clipTimeScale ?? 1.0;
    const nextAction = mixer.clipAction(activeClip);
    nextAction.reset();
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.timeScale = timeScale;

    const shotElapsed = Math.max(0, this.snapshot.time - shot.startTime);
    if (activeClip.duration > 0.05) {
      nextAction.time = (shotElapsed * timeScale) % activeClip.duration;
    }

    const prevAction = this.activeActions[activeDress];
    if (prevAction && prevAction !== nextAction && !forceSnap && !dressChanged) {
      nextAction.play();
      prevAction.crossFadeTo(nextAction, 0.55, true);
    } else {
      mixer.stopAllAction();
      nextAction.play();
    }
    this.activeActions[activeDress] = nextAction;
  }

  private applySecondaryProceduralMotion(
    variant: DressVariant,
    elapsed: number,
    songTime: number,
    energy: number,
  ): void {
    const bones = this.rigBones[variant];
    if (!bones) return;

    const beatPhase = songTime * (SONG_BPM / 60) * Math.PI;
    const breath = Math.sin(elapsed * 1.85);

    if (bones.spine2) {
      bones.spine2.rotation.x += breath * 0.022 + energy * 0.025;
      bones.spine2.rotation.y += Math.sin(elapsed * 0.68) * 0.032;
    }
    if (bones.neck) {
      bones.neck.rotation.y += Math.sin(elapsed * 0.72) * 0.055;
      bones.neck.rotation.x += Math.sin(beatPhase) * 0.018 * (0.4 + energy);
    }
    if (bones.head) {
      bones.head.rotation.y += Math.cos(elapsed * 0.54) * 0.065;
      bones.head.rotation.z += Math.sin(elapsed * 0.43) * 0.035;
    }
    if (bones.leftArm) {
      bones.leftArm.rotation.z += Math.sin(elapsed * 1.45) * 0.03;
    }
    if (bones.rightArm) {
      bones.rightArm.rotation.z -= Math.sin(elapsed * 1.45 + 0.8) * 0.03;
    }
  }

  private applyShotImmediate(shot: ShotCue): void {
    this.currentShotId = shot.id;
    const shotDur = Math.max(1, shot.endTime - shot.startTime);
    const p = THREE.MathUtils.clamp((this.snapshot.time - shot.startTime) / shotDur, 0, 1);
    this.switchDressAndClip(shot, getClipBeatForShot(shot, p), true);
    this.keyLight.color.set(shot.keyColor);
    this.keyLight.intensity = shot.keyIntensity;
    this.rimLight.color.set(shot.rimColor);
    this.rimLight.intensity = shot.rimIntensity;
    this.hemiLight.color.set(shot.hemiSky);
    this.hemiLight.groundColor.set(shot.hemiGround);
    this.hemiLight.intensity = shot.hemiIntensity;
    this.fog.color.set(shot.fogColor);
    this.fog.density = shot.fogDensity;
    (this.scene.background as THREE.Color).set(shot.fogColor);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const dt = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.elapsedTime;
      const t = this.snapshot.time;
      const shot = getShotAtTime(t);
      const shotDuration = Math.max(1, shot.endTime - shot.startTime);
      const shotProgress = THREE.MathUtils.clamp((t - shot.startTime) / shotDuration, 0, 1);
      const beat = getClipBeatForShot(shot, shotProgress);

      // Detect shot change OR multi-beat animation cue inside same shot
      if (shot.id !== this.currentShotId) {
        const prevEnv = this.currentShotId ? getShotAtTime(Math.max(0, t - 0.5)).environment : shot.environment;
        this.currentShotId = shot.id;
        this.switchDressAndClip(shot, beat, false);

        if (!this.snapshot.freeOrbit && prevEnv !== shot.environment) {
          this.camera.position.set(...shot.cameraStart);
          this.controls.target.set(...shot.targetStart);
          this.camera.fov = shot.fovStart ?? 38;
          this.camera.updateProjectionMatrix();
        }
      } else {
        const activeDressCheck: DressVariant = this.rigs[shot.dress] ? shot.dress : 'white';
        if (`${activeDressCheck}:${beat.clipKey}` !== this.currentClipKey && this.clips.has(beat.clipKey)) {
          this.switchDressAndClip(shot, beat, false);
        }
      }

      // Advance Soo-ah skeletal animation mixer + procedural secondary motion
      const activeDress: DressVariant = this.mixers[shot.dress] ? shot.dress : 'white';
      const activeMixer = this.mixers[activeDress];
      if (activeMixer) {
        activeMixer.update(this.snapshot.isPlaying ? dt : 0);
        this.applySecondaryProceduralMotion(
          activeDress,
          elapsed,
          t,
          this.snapshot.audioEnergy,
        );
      }

      // Subtle forward walking travel bounded within set
      if (shot.walkSpeedZ) {
        this.characterStageRoot.position.z = THREE.MathUtils.lerp(-0.45, 0.45, shotProgress);
      } else {
        this.characterStageRoot.position.z = THREE.MathUtils.damp(this.characterStageRoot.position.z, 0, 5, dt);
      }

      // Update Ted Walking Rig (in kitchen background or in the distance)
      if (shot.tedWalk?.visible) {
        if (!this.rigs.ted && !this.loadingVariants.has('ted')) {
          void this.loadRigVariant('ted', 'Ted Walking', 0.94, 0.99);
        }
        if (this.rigs.ted && this.mixers.ted) {
          this.tedStageRoot.visible = true;
          this.mixers.ted.update(this.snapshot.isPlaying ? dt : 0);

          _tedStart.set(...shot.tedWalk.startPos);
          _tedEnd.set(...shot.tedWalk.endPos);
          const dist = Math.max(0.5, _tedStart.distanceTo(_tedEnd));
          const cycleSpeed = (shot.tedWalk.speed ?? 0.6) / dist;
          const rawPhase = Math.max(0, t - shot.startTime + 0.3) * cycleSpeed;

          let u = rawPhase % 1;
          let dirSign = 1;
          if (shot.tedWalk.pingPong !== false) {
            const mod2 = rawPhase % 2;
            if (mod2 <= 1) {
              u = mod2;
              dirSign = 1;
            } else {
              u = 2 - mod2;
              dirSign = -1;
            }
          }

          this.tedStageRoot.position.lerpVectors(_tedStart, _tedEnd, u);
          _tedDir.subVectors(_tedEnd, _tedStart).multiplyScalar(dirSign);
          if (_tedDir.lengthSq() > 0.0001) {
            this.tedStageRoot.rotation.y = Math.atan2(_tedDir.x, _tedDir.z);
          }
        } else {
          this.tedStageRoot.visible = false;
        }
      } else {
        this.tedStageRoot.visible = false;
      }

      // Compute buoyant steam origin above the ceramic coffee mug resting on the kitchen counter
      let steamTarget: THREE.Vector3 | null = null;
      if (shot.environment === 'kitchen' && this.envRig) {
        _steamOrigin.copy(this.envRig.counterMugPos);
        steamTarget = _steamOrigin;
      }

      // Beat-synced paparazzi flash impulses (~76.5 BPM after 12.96s intro entry)
      const beatSec = 60 / SONG_BPM;
      const beatIdx = Math.floor(t / beatSec);
      if (this.snapshot.isPlaying && shot.cameraFlashes && t >= 12.8 && beatIdx !== this.lastBeatIndex) {
        this.lastBeatIndex = beatIdx;
        if (beatIdx % 2 === 0 || this.snapshot.audioEnergy > 0.52) {
          this.flashPulse = 1.0;
        }
      }
      this.flashPulse = THREE.MathUtils.damp(this.flashPulse, 0, 12, dt);
      this.flashLight.intensity = shot.cameraFlashes ? this.flashPulse * 14 : 0;

      // Smooth exponential damping for lighting & atmosphere
      _colorScratch.set(shot.keyColor);
      this.keyLight.color.lerp(_colorScratch, 1 - Math.exp(-4 * dt));
      this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, shot.keyIntensity, 4, dt);

      _colorScratch.set(shot.rimColor);
      this.rimLight.color.lerp(_colorScratch, 1 - Math.exp(-4 * dt));
      this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, shot.rimIntensity, 4, dt);

      _colorScratch.set(shot.hemiSky);
      this.hemiLight.color.lerp(_colorScratch, 1 - Math.exp(-4 * dt));
      _colorScratch.set(shot.hemiGround);
      this.hemiLight.groundColor.lerp(_colorScratch, 1 - Math.exp(-4 * dt));
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, shot.hemiIntensity, 4, dt);

      _colorScratch.set(shot.fogColor);
      this.fog.color.lerp(_colorScratch, 1 - Math.exp(-4 * dt));
      (this.scene.background as THREE.Color).copy(this.fog.color);
      this.fog.density = THREE.MathUtils.damp(this.fog.density, shot.fogDensity, 4, dt);

      // Compute effective rain intensity (respecting user HUD Rain override)
      const effectiveRain =
        this.snapshot.rainOverride === 'pour'
          ? Math.max(0.95, shot.rainIntensity)
          : this.snapshot.rainOverride === 'off'
            ? 0
            : shot.rainIntensity;

      // Step physics (pendulum lamps, wind-swept rain + splash ripples, rising coffee steam)
      this.physics.step(dt, elapsed, effectiveRain, steamTarget);

      // Update environment props & particles
      if (this.envRig) {
        this.envRig.update(t, elapsed, shot.environment, effectiveRain, this.flashPulse, shot.warmth);
      }

      // Damped Camera Choreography vs OrbitControls
      if (this.snapshot.freeOrbit && this.userControllingOrbit) {
        this.controls.update();
      } else {
        _camTargetPos.set(
          THREE.MathUtils.lerp(shot.cameraStart[0], shot.cameraEnd[0], shotProgress),
          THREE.MathUtils.lerp(shot.cameraStart[1], shot.cameraEnd[1], shotProgress),
          THREE.MathUtils.lerp(shot.cameraStart[2], shot.cameraEnd[2], shotProgress),
        );
        _camTargetPos.y += Math.sin(elapsed * 1.1) * 0.015;
        _camTargetPos.x += Math.cos(elapsed * 0.7) * 0.015;

        _camTargetLook.set(
          THREE.MathUtils.lerp(shot.targetStart[0], shot.targetEnd[0], shotProgress),
          THREE.MathUtils.lerp(shot.targetStart[1], shot.targetEnd[1], shotProgress),
          THREE.MathUtils.lerp(shot.targetStart[2], shot.targetEnd[2], shotProgress),
        );

        const dampLambda = 4.5;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, dampLambda, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, dampLambda, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, dampLambda, dt);

        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, dampLambda, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, dampLambda, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, dampLambda, dt);

        const targetFov = THREE.MathUtils.lerp(shot.fovStart ?? 38, shot.fovEnd ?? 35, shotProgress);
        if (Math.abs(this.camera.fov - targetFov) > 0.02) {
          this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
          this.camera.updateProjectionMatrix();
        }
        this.camera.lookAt(this.controls.target);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
    this.controls.dispose();
    this.envRig?.dispose();
    this.physics.dispose();
    this.texturePack.dispose();
    this.pmremEnvTex.dispose();
    this.refTextures.forEach((t) => t.dispose());

    Object.values(this.rigs).forEach((rig) => {
      rig?.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat?.dispose());
        }
      });
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
