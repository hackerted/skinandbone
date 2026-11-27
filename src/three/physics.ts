import * as THREE from 'three';

/**
 * Lightweight deterministic physics simulation (rigid-body bounce collisions,
 * wind-driven angular pendulums, raindrop ground-impact splash rings, and
 * buoyant steam plumes) without external WASM binary dependencies.
 */

export interface PendulumBody {
  object: THREE.Object3D;
  angleX: number;
  angleZ: number;
  velX: number;
  velZ: number;
  length: number;
  damping: number;
}

export interface RainSplashParticle {
  active: boolean;
  x: number;
  z: number;
  age: number;
  maxAge: number;
  maxScale: number;
}

export interface SteamParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}

interface DropBody {
  x: number;
  y: number;
  z: number;
  vy: number;
  len: number;
}

export class ScenePhysicsWorld {
  private gravity = -18.5;
  private pendulums: PendulumBody[] = [];

  // Rain rigid-body drops + impact splash rings
  private dropCount = 1500;
  private drops: DropBody[] = [];
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  public rainLines: THREE.LineSegments;

  private splashCount = 220;
  private splashes: RainSplashParticle[] = [];
  private splashMesh: THREE.InstancedMesh;
  private splashCursor = 0;

  // Coffee cup buoyant steam particles
  private steamCount = 48;
  private steamParticles: SteamParticle[] = [];
  private steamGeo: THREE.BufferGeometry;
  private steamMat: THREE.PointsMaterial;
  public steamPoints: THREE.Points;

  private scratchDummy = new THREE.Object3D();

  constructor(parentScene: THREE.Scene) {
    // 1. Rain Streaks
    const rainPos = new Float32Array(this.dropCount * 6);
    for (let i = 0; i < this.dropCount; i++) {
      const d: DropBody = {
        x: (Math.random() - 0.5) * 16,
        y: Math.random() * 7.5,
        z: (Math.random() - 0.5) * 16,
        vy: -(8.5 + Math.random() * 5.0),
        len: 0.28 + Math.random() * 0.24,
      };
      this.drops.push(d);
      rainPos[i * 6] = d.x;
      rainPos[i * 6 + 1] = d.y;
      rainPos[i * 6 + 2] = d.z;
      rainPos[i * 6 + 3] = d.x;
      rainPos[i * 6 + 4] = d.y + d.len;
      rainPos[i * 6 + 5] = d.z;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    parentScene.add(this.rainLines);

    // 2. Ground Impact Puddle Splash Rings (InstancedMesh)
    const ringGeo = new THREE.RingGeometry(0.03, 0.055, 16);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.splashMesh = new THREE.InstancedMesh(ringGeo, ringMat, this.splashCount);
    this.splashMesh.frustumCulled = false;
    for (let i = 0; i < this.splashCount; i++) {
      this.splashes.push({
        active: false,
        x: 0,
        z: 0,
        age: 0,
        maxAge: 0.45,
        maxScale: 1.5,
      });
      this.scratchDummy.position.set(0, -10, 0);
      this.scratchDummy.scale.setScalar(0.001);
      this.scratchDummy.updateMatrix();
      this.splashMesh.setMatrixAt(i, this.scratchDummy.matrix);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    parentScene.add(this.splashMesh);

    // 3. Buoyant Steam Plume (attached/positioned dynamically above coffee cup)
    const steamPos = new Float32Array(this.steamCount * 3);
    for (let i = 0; i < this.steamCount; i++) {
      const p: SteamParticle = {
        x: (Math.random() - 0.5) * 0.04,
        y: Math.random() * 0.32,
        z: (Math.random() - 0.5) * 0.04,
        vx: (Math.random() - 0.5) * 0.04,
        vy: 0.14 + Math.random() * 0.12,
        vz: (Math.random() - 0.5) * 0.04,
        age: Math.random() * 1.6,
        life: 1.4 + Math.random() * 0.8,
      };
      this.steamParticles.push(p);
      steamPos[i * 3] = p.x;
      steamPos[i * 3 + 1] = p.y;
      steamPos[i * 3 + 2] = p.z;
    }
    this.steamGeo = new THREE.BufferGeometry();
    this.steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    this.steamMat = new THREE.PointsMaterial({
      color: 0xfef3c7,
      size: 0.032,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.steamPoints = new THREE.Points(this.steamGeo, this.steamMat);
    this.steamPoints.visible = false;
    this.steamPoints.frustumCulled = false;
    parentScene.add(this.steamPoints);
  }

  public addPendulum(object: THREE.Object3D, length = 1.2, damping = 1.6): void {
    this.pendulums.push({
      object,
      angleX: 0,
      angleZ: 0,
      velX: 0,
      velZ: 0,
      length,
      damping,
    });
  }

  public step(
    dt: number,
    elapsed: number,
    rainIntensity: number,
    steamOrigin: THREE.Vector3 | null,
  ): void {
    const safeDt = Math.min(dt, 0.05);
    const windX = Math.sin(elapsed * 0.85) * 0.9 - 0.65;
    const windZ = Math.cos(elapsed * 0.62) * 0.35;

    // 1. Step angular pendulums (hanging pendant lamp / lanterns)
    for (const p of this.pendulums) {
      const gOverL = Math.abs(this.gravity) / Math.max(0.25, p.length);
      const torqueX = windZ * 0.18 - gOverL * Math.sin(p.angleX) - p.damping * p.velX;
      const torqueZ = -windX * 0.18 - gOverL * Math.sin(p.angleZ) - p.damping * p.velZ;
      p.velX += torqueX * safeDt;
      p.velZ += torqueZ * safeDt;
      p.angleX += p.velX * safeDt;
      p.angleZ += p.velZ * safeDt;
      p.object.rotation.x = THREE.MathUtils.clamp(p.angleX, -0.22, 0.22);
      p.object.rotation.z = THREE.MathUtils.clamp(p.angleZ, -0.22, 0.22);
    }

    // 2. Step falling raindrop rigid bodies + ground impact collisions
    const activeRain = rainIntensity > 0.03;
    this.rainLines.visible = activeRain;
    this.splashMesh.visible = activeRain;
    if (activeRain) {
      this.rainMat.opacity = Math.min(0.68, rainIntensity * 0.62);
      const attr = this.rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const activeCount = Math.floor(this.dropCount * Math.min(1, rainIntensity));

      for (let i = 0; i < this.dropCount; i++) {
        const d = this.drops[i];
        if (i >= activeCount) {
          arr[i * 6 + 1] = -20;
          arr[i * 6 + 4] = -20;
          continue;
        }
        d.vy = Math.max(-14.5, d.vy + this.gravity * 0.15 * safeDt);
        d.x += windX * 0.65 * safeDt;
        d.y += d.vy * safeDt;
        d.z += windZ * 0.65 * safeDt;

        // Ground collision at y = 0 -> spawn splash ring
        if (d.y <= 0) {
          if (Math.random() < 0.35) {
            const s = this.splashes[this.splashCursor];
            s.active = true;
            s.x = d.x;
            s.z = d.z;
            s.age = 0;
            s.maxAge = 0.28 + Math.random() * 0.24;
            s.maxScale = 1.2 + Math.random() * 1.4;
            this.splashCursor = (this.splashCursor + 1) % this.splashCount;
          }
          d.x = (Math.random() - 0.5) * 16;
          d.y = 6.5 + Math.random() * 1.5;
          d.z = (Math.random() - 0.5) * 16;
          d.vy = -(8.5 + Math.random() * 5.0);
        }

        arr[i * 6] = d.x;
        arr[i * 6 + 1] = d.y;
        arr[i * 6 + 2] = d.z;
        arr[i * 6 + 3] = d.x - windX * 0.032;
        arr[i * 6 + 4] = d.y + d.len;
        arr[i * 6 + 5] = d.z - windZ * 0.032;
      }
      attr.needsUpdate = true;

      // Update splash ring expansion
      for (let i = 0; i < this.splashCount; i++) {
        const s = this.splashes[i];
        if (!s.active) continue;
        s.age += safeDt;
        if (s.age >= s.maxAge) {
          s.active = false;
          this.scratchDummy.position.set(0, -10, 0);
          this.scratchDummy.scale.setScalar(0.001);
        } else {
          const p = s.age / s.maxAge;
          this.scratchDummy.position.set(s.x, 0.012, s.z);
          this.scratchDummy.scale.setScalar(0.4 + p * s.maxScale);
        }
        this.scratchDummy.updateMatrix();
        this.splashMesh.setMatrixAt(i, this.scratchDummy.matrix);
      }
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Step buoyant coffee steam plume
    if (steamOrigin) {
      this.steamPoints.visible = true;
      this.steamPoints.position.copy(steamOrigin);
      const attr = this.steamGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < this.steamCount; i++) {
        const sp = this.steamParticles[i];
        sp.age += safeDt;
        if (sp.age >= sp.life) {
          sp.age = 0;
          sp.x = (Math.random() - 0.5) * 0.035;
          sp.y = 0;
          sp.z = (Math.random() - 0.5) * 0.035;
          sp.vx = (Math.random() - 0.5) * 0.03;
          sp.vy = 0.14 + Math.random() * 0.1;
          sp.vz = (Math.random() - 0.5) * 0.03;
        } else {
          sp.x += (sp.vx + Math.sin(elapsed * 2.1 + i) * 0.015) * safeDt;
          sp.y += sp.vy * safeDt;
          sp.z += (sp.vz + Math.cos(elapsed * 1.7 + i) * 0.015) * safeDt;
        }
        arr[i * 3] = sp.x;
        arr[i * 3 + 1] = sp.y;
        arr[i * 3 + 2] = sp.z;
      }
      attr.needsUpdate = true;
    } else {
      this.steamPoints.visible = false;
    }
  }

  public dispose(): void {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.splashMesh.geometry.dispose();
    (this.splashMesh.material as THREE.Material).dispose();
    this.steamGeo.dispose();
    this.steamMat.dispose();
  }
}
