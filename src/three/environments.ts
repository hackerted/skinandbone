import * as THREE from 'three';
import type { EnvironmentId } from '../data/timeline';
import type { ScenePhysicsWorld } from './physics';
import type { ProceduralTexturePack } from './proceduralTextures';

export interface EnvironmentRig {
  groups: Record<EnvironmentId, THREE.Group>;
  counterMugPos: THREE.Vector3;
  update: (time: number, elapsed: number, env: EnvironmentId, rainIntensity: number, flashAmount: number, warmth: number) => void;
  dispose: () => void;
}

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  radius: number,
  x = 0,
  y = 0.005,
  z = 0,
  opacity = 0.48,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

// Composite 6-part Vintage Street Lantern (bottom-center pivot at y=0)
function buildStreetLantern(tex: ProceduralTexturePack, warmColor = 0xfbbf24): { group: THREE.Group; glowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.42, metalness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb48a48, roughness: 0.25, metalness: 0.92 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: new THREE.Color(warmColor),
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.0,
  });

  // 1. Stepped octagonal base plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.28, 8), ironMat);
  base.position.y = 0.14;
  base.castShadow = true;
  group.add(base);

  // 2. Collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.29;
  group.add(collar);

  // 3. Fluted post shaft
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 1.95, 10), ironMat);
  post.position.y = 1.26;
  post.castShadow = true;
  group.add(post);

  // 4. Lantern cradle bracket
  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.07, 0.1, 6), ironMat);
  cradle.position.y = 2.26;
  group.add(cradle);

  // 5. Warm lantern core glass
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.26, 6), glowMat);
  glass.position.y = 2.43;
  group.add(glass);

  // 6. Cap & finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 6), ironMat);
  cap.position.y = 2.63;
  group.add(cap);

  addContactShadow(group, tex.contactShadow, 0.45);
  return { group, glowMat };
}

// Composite 5-part Stage Spotlight Fixture
function buildSpotlightCan(accentColor: number): { group: THREE.Group; coneMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.35, metalness: 0.85 });
  const yokeMat = new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.25, metalness: 0.9 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: accentColor,
    emissiveIntensity: 2.8,
    roughness: 0.1,
  });
  const coneMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 16, Math.PI), yokeMat);
  yoke.rotation.z = Math.PI;
  group.add(yoke);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.28, 12), housingMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.07, 12), yokeMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.z = 0.16;
  group.add(bezel);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), lensMat);
  lens.position.z = 0.198;
  group.add(lens);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 20, 1, true), coneMat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.z = 2.8;
  group.add(cone);

  return { group, coneMat };
}

// Composite 7-part Vanity Table + Makeup Props + Mirror Wall
function buildDressingRoomSet(tex: ProceduralTexturePack): { group: THREE.Group; rainShaderMat: THREE.ShaderMaterial } {
  const group = new THREE.Group();

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.65, metalness: 0.1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Back wall + side wall
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.85, metalness: 0.05 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 0.2), wallMat);
  backWall.position.set(0, 2.25, -1.85);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Vanity Table (Composite: tabletop, beveled apron, 4 tapered legs, drawers)
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(0, 0, -1.35);
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x241d1a, roughness: 0.42, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a25e, roughness: 0.22, metalness: 0.9 });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.62), darkWoodMat);
  tableTop.position.y = 0.74;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  vanityGroup.add(tableTop);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 0.54), darkWoodMat);
  apron.position.y = 0.65;
  vanityGroup.add(apron);

  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-0.23, 0.23]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.72, 10), darkWoodMat);
      leg.position.set(sx, 0.36, sz);
      leg.castShadow = true;
      vanityGroup.add(leg);
    }
  }

  // Drawer pulls
  for (const dx of [-0.55, 0.55]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), brassMat);
    knob.position.set(dx, 0.65, 0.28);
    vanityGroup.add(knob);
  }

  // Mirror Frame + Glass + Warm Vanity Bulbs
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.15, 0.06), brassMat);
  mirrorFrame.position.set(0, 1.38, -0.22);
  vanityGroup.add(mirrorFrame);

  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.03),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.92,
      roughness: 0.05,
      clearcoat: 1.0,
      envMapIntensity: 1.6,
    }),
  );
  mirrorGlass.position.set(0, 1.38, -0.185);
  vanityGroup.add(mirrorGlass);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  for (let i = 0; i < 7; i++) {
    const bx = -0.72 + i * 0.24;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), bulbMat);
    bulb.position.set(bx, 1.91, -0.17);
    vanityGroup.add(bulb);
  }

  // Makeup Brush Cup + Compact + Lipstick Tubes on tabletop
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.038, 0.11, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 }),
  );
  cup.position.set(-0.62, 0.825, 0.06);
  vanityGroup.add(cup);

  const compact = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), brassMat);
  compact.position.set(0.48, 0.78, 0.12);
  vanityGroup.add(compact);

  const lipstickBody = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.065, 10), brassMat);
  lipstickBody.position.set(0.64, 0.802, 0.08);
  vanityGroup.add(lipstickBody);
  const lipstickTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.011, 0.025, 10),
    new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.3 }),
  );
  lipstickTip.position.set(0.64, 0.845, 0.08);
  vanityGroup.add(lipstickTip);

  addContactShadow(vanityGroup, tex.contactShadow, 1.15);
  group.add(vanityGroup);

  // Rain-streaked Window Frame (for C03 emotional turn)
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-2.3, 1.45, -0.5);
  windowGroup.rotation.y = Math.PI / 3.4;

  const winFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.1, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.5, metalness: 0.4 }),
  );
  windowGroup.add(winFrame);

  const rainShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRainTex: { value: tex.rainGlassAlpha },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uRainTex;
      varying vec2 vUv;
      void main() {
        vec2 uv1 = vec2(vUv.x, fract(vUv.y + uTime * 0.18));
        vec2 uv2 = vec2(fract(vUv.x * 1.4 + 0.2), fract(vUv.y * 1.2 + uTime * 0.29));
        vec3 s1 = texture2D(uRainTex, uv1).rgb;
        vec3 s2 = texture2D(uRainTex, uv2).rgb;
        float streak = clamp((s1.b + s2.b) * 0.55, 0.0, 1.0);
        vec3 nightSky = mix(vec3(0.05, 0.09, 0.16), vec3(0.14, 0.24, 0.40), vUv.y);
        vec3 dropGlow = vec3(0.55, 0.78, 1.0) * smoothstep(0.45, 0.92, streak);
        gl_FragColor = vec4(nightSky + dropGlow * 0.85, 0.94);
      }
    `,
    transparent: true,
  });

  const rainPane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.92), rainShaderMat);
  rainPane.position.z = 0.045;
  windowGroup.add(rainPane);
  group.add(windowGroup);

  return { group, rainShaderMat };
}

// Composite Backstage Corridor with Repo Reference Posters
function buildCorridorSet(
  tex: ProceduralTexturePack,
  refTextures: THREE.Texture[],
): THREE.Group {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 18),
    new THREE.MeshStandardMaterial({
      color: 0x14171f,
      map: tex.stageFloorColor,
      roughnessMap: tex.stageFloorRoughness,
      roughness: 0.35,
      metalness: 0.25,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ribMat = new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.65, metalness: 0.3 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x93c5fd,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  for (let i = -3; i <= 3; i++) {
    const z = i * 1.9 - 0.5;
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.22), ribMat);
      pillar.position.set(side * 2.15, 1.7, z);
      pillar.castShadow = true;
      group.add(pillar);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.6, 0.03), stripMat);
      led.position.set(side * 2.04, 1.55, z);
      group.add(led);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 0.22), ribMat);
    beam.position.set(0, 3.32, z);
    group.add(beam);
  }

  // Framed Poster Panels (using repo reference art)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.3, metalness: 0.7 });
  const posterPositions: [number, number, number, number][] = [
    [-2.02, 1.48, -1.45, Math.PI / 2],
    [2.02, 1.48, -1.45, -Math.PI / 2],
    [0, 1.48, -3.55, 0],
  ];

  posterPositions.forEach(([x, y, z, ry], idx) => {
    const posterGroup = new THREE.Group();
    posterGroup.position.set(x, y, z);
    posterGroup.rotation.y = ry;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.48, 0.05), frameMat);
    posterGroup.add(frame);

    const artTex = refTextures[idx % refTextures.length];
    const artMat = new THREE.MeshStandardMaterial({
      map: artTex,
      roughness: 0.35,
      metalness: 0.05,
    });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.34), artMat);
    art.position.z = 0.028;
    posterGroup.add(art);
    group.add(posterGroup);
  });

  return group;
}

// Composite Rainy Park / Street Edge (Lanterns, Bench, Fan Picket Sign, Instanced Crowd Silhouettes)
function buildRainParkSet(tex: ProceduralTexturePack): { group: THREE.Group; lanternGlows: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const lanternGlows: THREE.MeshStandardMaterial[] = [];

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({
      map: tex.wetAsphaltColor,
      roughnessMap: tex.wetAsphaltRoughness,
      roughness: 0.45,
      metalness: 0.22,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Curb & Sidewalk slab
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.14, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x1d212b, roughness: 0.72, metalness: 0.05 }),
  );
  curb.position.set(0, 0.07, -3.2);
  curb.receiveShadow = true;
  group.add(curb);

  // Street Lanterns
  for (const [lx, lz] of [[-2.1, -1.9], [2.2, -2.3], [-4.8, -5.2], [4.6, -5.4]]) {
    const { group: lantern, glowMat } = buildStreetLantern(tex);
    lantern.position.set(lx, 0, lz);
    group.add(lantern);
    lanternGlows.push(glowMat);
  }

  // Park Bench (Composite: 2 iron frames + 5 wood slats)
  const bench = new THREE.Group();
  bench.position.set(-1.35, 0.14, -2.55);
  bench.rotation.y = 0.22;
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.4, metalness: 0.85 });
  const slatMat = new THREE.MeshStandardMaterial({
    map: tex.warmWoodColor,
    roughnessMap: tex.warmWoodRoughness,
    roughness: 0.68,
  });
  for (const sx of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.46), ironMat);
    leg.position.set(sx, 0.21, 0);
    bench.add(leg);
  }
  for (let i = 0; i < 3; i++) {
    const seatSlat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.035, 0.12), slatMat);
    seatSlat.position.set(0, 0.43, -0.14 + i * 0.14);
    bench.add(seatSlat);
  }
  for (let i = 0; i < 2; i++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.035), slatMat);
    backSlat.position.set(0, 0.62 + i * 0.15, -0.2);
    bench.add(backSlat);
  }
  addContactShadow(bench, tex.contactShadow, 0.8);
  group.add(bench);

  // Glowing Fan Picket Sign resting by lantern
  const signGroup = new THREE.Group();
  signGroup.position.set(1.35, 0, -1.65);
  signGroup.rotation.y = -0.35;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.5, metalness: 0.4 }),
  );
  handle.position.y = 0.45;
  signGroup.add(handle);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.34, 0.03),
    new THREE.MeshStandardMaterial({
      map: tex.fanSignColor,
      emissiveMap: tex.fanSignColor,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.7,
      roughness: 0.35,
    }),
  );
  board.position.y = 0.96;
  signGroup.add(board);
  addContactShadow(signGroup, tex.contactShadow, 0.28);
  group.add(signGroup);

  // Distant Autograph Silhouettes + Lightsticks (InstancedMesh > 20 repeated silhouettes)
  const count = 28;
  const bodyGeo = new THREE.CapsuleGeometry(0.16, 0.92, 4, 8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f1218, roughness: 0.85, metalness: 0.05 });
  const crowdMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const stickGeo = new THREE.SphereGeometry(0.038, 8, 8);
  const stickMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const stickMesh = new THREE.InstancedMesh(stickGeo, stickMat, count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.85 + (i / (count - 1)) * Math.PI * 0.7;
    const dist = 5.5 + (i % 4) * 1.4;
    const px = Math.cos(angle) * dist;
    const pz = -Math.abs(Math.sin(angle) * dist) - 2.4;
    const s = 0.88 + (i % 5) * 0.06;

    dummy.position.set(px, 0.62 * s, pz);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px + 0.18, 1.32 * s, pz + 0.12);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stickMesh.setMatrixAt(i, dummy.matrix);
  }
  crowdMesh.instanceMatrix.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  stickMesh.instanceMatrix.needsUpdate = true;
  stickMesh.computeBoundingSphere();
  group.add(crowdMesh, stickMesh);

  return { group, lanternGlows };
}

// Composite Warm Kitchen (Counter beside Soo-ah, Ceramic Coffee Cup, Hanging Pendant Lamp, Candle, Fridge with Photos, Rear Walkway for Ted)
function buildKitchenSet(
  tex: ProceduralTexturePack,
  refTextures: THREE.Texture[],
  physics: ScenePhysicsWorld,
): { group: THREE.Group; candleFlame: THREE.Mesh; candleLight: THREE.PointLight; counterMugWorldPos: THREE.Vector3 } {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({
      map: tex.warmWoodColor,
      roughnessMap: tex.warmWoodRoughness,
      roughness: 0.52,
      metalness: 0.05,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Back wall pushed to z = -2.95 to leave a clear rear walkway (z = -1.78) for Ted walking
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(12, 4.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.85 }),
  );
  wall.position.set(0, 2.2, -2.95);
  wall.receiveShadow = true;
  group.add(wall);

  // Warm kitchen window frame on back wall
  const backWinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.5, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1b1511, roughness: 0.6 }),
  );
  backWinFrame.position.set(0.35, 1.85, -2.84);
  group.add(backWinFrame);
  const backWinGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.38, 1.3),
    new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.88 }),
  );
  backWinGlass.position.set(0.35, 1.85, -2.79);
  group.add(backWinGlass);

  // Kitchen Counter Island right beside Soo-ah (x = 0.82, z = -0.34)
  const counterGroup = new THREE.Group();
  counterGroup.position.set(0.82, 0, -0.34);
  counterGroup.rotation.y = -0.26;
  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.65 });
  const stoneTopMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc7, roughness: 0.25, metalness: 0.08 });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.84, 0.68), cabinetMat);
  cabinet.position.y = 0.42;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  counterGroup.add(cabinet);

  const stoneTop = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.05, 0.74), stoneTopMat);
  stoneTop.position.y = 0.865;
  stoneTop.castShadow = true;
  stoneTop.receiveShadow = true;
  counterGroup.add(stoneTop);

  // Ceramic Coffee Mug + Saucer + Spoon resting cleanly on the counter/table
  const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f2ea, roughness: 0.18, clearcoat: 0.9 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.075, 0.016, 20), mugMat);
  saucer.position.set(-0.5, 0.898, 0.16);
  counterGroup.add(saucer);

  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.125, 18), mugMat);
  mugBody.position.set(-0.5, 0.962, 0.16);
  mugBody.castShadow = true;
  counterGroup.add(mugBody);

  const coffeeDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.049, 16),
    new THREE.MeshStandardMaterial({ color: 0x2b170b, roughness: 0.1 }),
  );
  coffeeDisc.rotation.x = -Math.PI / 2;
  coffeeDisc.position.set(-0.5, 1.018, 0.16);
  counterGroup.add(coffeeDisc);

  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 8, 14, Math.PI), mugMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(-0.445, 0.962, 0.16);
  counterGroup.add(mugHandle);

  const spoon = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.004, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.15, metalness: 0.95 }),
  );
  spoon.position.set(-0.39, 0.908, 0.22);
  spoon.rotation.y = 0.55;
  counterGroup.add(spoon);

  // Small Brass Candle Holder + Wax Candle + Flame
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a454, roughness: 0.22, metalness: 0.92 });
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 16), brassMat);
  holder.position.set(0.24, 0.902, 0.08);
  counterGroup.add(holder);

  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }),
  );
  wax.position.set(0.24, 0.968, 0.08);
  counterGroup.add(wax);

  const candleFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.014, 0.042, 10),
    new THREE.MeshBasicMaterial({ color: 0xffb703 }),
  );
  candleFlame.position.set(0.24, 1.045, 0.08);
  counterGroup.add(candleFlame);

  const candleLight = new THREE.PointLight(0xffa94d, 2.4, 7, 1.8);
  candleLight.position.set(0.24, 1.15, 0.08);
  counterGroup.add(candleLight);

  addContactShadow(counterGroup, tex.contactShadow, 1.15);
  group.add(counterGroup);

  // Hanging Warm Kitchen Pendant Lamp (pendulum physics!)
  const pendantPivot = new THREE.Group();
  pendantPivot.position.set(0.15, 3.15, -0.35);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.8 }),
  );
  cord.position.y = -0.475;
  pendantPivot.add(cord);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.18, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.35, metalness: 0.55, side: THREE.DoubleSide }),
  );
  shade.position.y = -0.95;
  pendantPivot.add(shade);

  const pendantBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff7ed, emissive: 0xfbbf24, emissiveIntensity: 2.8 }),
  );
  pendantBulb.position.y = -0.98;
  pendantPivot.add(pendantBulb);

  const pendantLight = new THREE.PointLight(0xffcf7d, 2.6, 8, 1.6);
  pendantLight.position.y = -1.04;
  pendantPivot.add(pendantLight);

  group.add(pendantPivot);
  physics.addPendulum(pendantPivot, 0.95, 1.8);

  // Refrigerator with Glossy K-pop Posters of Soo-ah (left side, leaving rear z=-1.78 clear for Ted)
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-1.32, 0, -0.82);
  fridgeGroup.rotation.y = 0.44;
  const fridgeMat = new THREE.MeshStandardMaterial({ color: 0x292d36, roughness: 0.3, metalness: 0.65 });
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.88, 0.74), fridgeMat);
  fridge.position.y = 0.94;
  fridge.castShadow = true;
  fridge.receiveShadow = true;
  fridgeGroup.add(fridge);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.9 }),
  );
  handle.position.set(0.32, 1.25, 0.39);
  fridgeGroup.add(handle);

  // K-pop idol posters pinned neatly to the fridge door with metallic magnets (3:4 poster ratio)
  const posterSpecs: { px: number; py: number; rotZ: number; w: number; h: number }[] = [
    { px: -0.14, py: 1.48, rotZ: 0.04, w: 0.3, h: 0.4 },
    { px: 0.17, py: 1.44, rotZ: -0.05, w: 0.23, h: 0.31 },
    { px: -0.02, py: 1.02, rotZ: 0.02, w: 0.26, h: 0.35 },
  ];
  const magnetMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.9 });
  posterSpecs.forEach(({ px, py, rotZ, w, h }, i) => {
    const posterCard = new THREE.Group();
    posterCard.position.set(px, py, 0.376);
    posterCard.rotation.z = rotZ;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.024, h + 0.024, 0.006),
      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.35, metalness: 0.25 }),
    );
    posterCard.add(backing);

    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshPhysicalMaterial({
        map: refTextures[i % refTextures.length],
        roughness: 0.24,
        clearcoat: 0.65,
      }),
    );
    pic.position.z = 0.004;
    posterCard.add(pic);

    const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12), magnetMat);
    magnet.rotation.x = Math.PI / 2;
    magnet.position.set(0, h * 0.5 - 0.015, 0.007);
    posterCard.add(magnet);

    fridgeGroup.add(posterCard);
  });

  addContactShadow(fridgeGroup, tex.contactShadow, 0.65);
  group.add(fridgeGroup);

  counterGroup.updateMatrixWorld(true);
  const counterMugWorldPos = new THREE.Vector3(-0.5, 1.05, 0.16).applyMatrix4(counterGroup.matrixWorld);

  return { group, candleFlame, candleLight, counterMugWorldPos };
}

// Composite Quiet Staircase with Slippers & Warm Window Light
function buildStaircaseSet(tex: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({
      map: tex.warmWoodColor,
      roughnessMap: tex.warmWoodRoughness,
      roughness: 0.6,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const stairGroup = new THREE.Group();
  stairGroup.position.set(0, 0, -1.6);
  const treadMat = new THREE.MeshStandardMaterial({
    map: tex.warmWoodColor,
    roughnessMap: tex.warmWoodRoughness,
    roughness: 0.52,
  });
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x241d19, roughness: 0.75 });

  for (let i = 0; i < 8; i++) {
    const stepY = i * 0.19;
    const stepZ = -i * 0.34;
    const riser = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.19, 0.04), riserMat);
    riser.position.set(0, stepY + 0.095, stepZ);
    stairGroup.add(riser);

    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.36), treadMat);
    tread.position.set(0, stepY + 0.19, stepZ - 0.16);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);
  }

  // Handrail
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.4 });
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.2, 10), railMat);
  rail.position.set(1.0, 1.48, -1.25);
  rail.rotation.x = Math.PI / 2 - 0.51;
  stairGroup.add(rail);

  // Pair of Cozy Slippers resting neatly on Step 2
  const slipperMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd5, roughness: 0.92 });
  for (const [sx, rz] of [[-0.42, 0.08], [-0.26, -0.05]]) {
    const slipper = new THREE.Group();
    slipper.position.set(sx, 0.4, -0.52);
    slipper.rotation.y = rz;
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 4, 10), slipperMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1, 1, 0.42);
    slipper.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.018, 6, 12, Math.PI), slipperMat);
    strap.position.set(0, 0.01, -0.02);
    slipper.add(strap);
    stairGroup.add(slipper);
  }

  // Warm Amber Window Glow behind landing
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.0),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.35 }),
  );
  winGlow.position.set(-1.3, 2.25, -3.5);
  stairGroup.add(winGlow);

  group.add(stairGroup);
  return group;
}

// Composite Final Rain Street Boulevard
function buildRainStreetSet(tex: ProceduralTexturePack): { group: THREE.Group; streetLampGlows: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const streetLampGlows: THREE.MeshStandardMaterial[] = [];

  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshStandardMaterial({
      map: tex.wetAsphaltColor,
      roughnessMap: tex.wetAsphaltRoughness,
      roughness: 0.34,
      metalness: 0.28,
    }),
  );
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  group.add(street);

  // Flanking urban facades receding into fog
  const facadeMat = new THREE.MeshStandardMaterial({ color: 0x13161f, roughness: 0.85, metalness: 0.1 });
  const winLitMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.3,
  });

  for (let i = 0; i < 6; i++) {
    const z = -2 - i * 4.2;
    for (const side of [-1, 1]) {
      const x = side * (4.6 + (i % 2) * 0.4);
      const h = 4.5 + (i % 3) * 1.4;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 3.6), facadeMat);
      bldg.position.set(x, h / 2, z);
      group.add(bldg);

      // Warm lit window panes
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), winLitMat);
      pane.position.set(x - side * 1.31, 1.85, z);
      pane.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(pane);
    }
  }

  // Warm boulevard streetlamps
  for (const [lx, lz] of [[-2.4, -1.5], [2.4, -2.5], [-2.5, -7.2], [2.5, -7.8]]) {
    const { group: lamp, glowMat } = buildStreetLantern(tex, 0xf59e0b);
    lamp.position.set(lx, 0, lz);
    group.add(lamp);
    streetLampGlows.push(glowMat);
  }

  return { group, streetLampGlows };
}

// Composite Dark Performance Stage
function buildStageSet(tex: ProceduralTexturePack): {
  group: THREE.Group;
  spotCones: THREE.MeshBasicMaterial[];
  flashMeshes: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const spotCones: THREE.MeshBasicMaterial[] = [];
  const flashMeshes: THREE.Mesh[] = [];

  // Main raised circular/octagonal stage + surrounding floor
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.9, metalness: 0.05 }),
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.08;
  outerFloor.receiveShadow = true;
  group.add(outerFloor);

  const stageDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.6, 0.16, 48),
    new THREE.MeshStandardMaterial({
      map: tex.stageFloorColor,
      roughnessMap: tex.stageFloorRoughness,
      roughness: 0.28,
      metalness: 0.35,
    }),
  );
  stageDeck.position.y = -0.08;
  stageDeck.receiveShadow = true;
  group.add(stageDeck);

  // Subtle rim ring around stage edge
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.42, 0.025, 10, 64),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.85 }),
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.005;
  group.add(rimRing);

  // Overhead Lighting Truss Frame
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x20242e, roughness: 0.35, metalness: 0.88 });
  const trussRing = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.06, 8, 32), trussMat);
  trussRing.rotation.x = Math.PI / 2;
  trussRing.position.y = 4.25;
  group.add(trussRing);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const { group: can, coneMat } = buildSpotlightCan(i % 2 === 0 ? 0xdbeafe : 0x93c5fd);
    can.position.set(Math.cos(angle) * 3.45, 4.15, Math.sin(angle) * 3.45);
    can.lookAt(0, 0.4, 0);
    group.add(can);
    spotCones.push(coneMat);
  }

  // Paparazzi Flash Strobe Emitters along front arena rim
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI * 0.38 + (i / 6) * Math.PI * 0.76;
    const fx = Math.sin(angle) * 4.8;
    const fz = Math.cos(angle) * 4.8 + 0.6;
    const flashOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), flashMat.clone());
    flashOrb.position.set(fx, 0.95 + (i % 3) * 0.3, fz);
    group.add(flashOrb);
    flashMeshes.push(flashOrb);
  }

  return { group, spotCones, flashMeshes };
}

export function createEnvironmentRig(
  parentScene: THREE.Scene,
  tex: ProceduralTexturePack,
  refTextures: THREE.Texture[],
  physics: ScenePhysicsWorld,
): EnvironmentRig {
  const stage = buildStageSet(tex);
  const dressingRoom = buildDressingRoomSet(tex);
  const corridor = buildCorridorSet(tex, refTextures);
  const rainPark = buildRainParkSet(tex);
  const kitchen = buildKitchenSet(tex, refTextures, physics);
  const staircase = buildStaircaseSet(tex);
  const rainStreet = buildRainStreetSet(tex);

  const groups: Record<EnvironmentId, THREE.Group> = {
    stage: stage.group,
    dressing_room: dressingRoom.group,
    corridor,
    rain_park: rainPark.group,
    kitchen: kitchen.group,
    staircase,
    rain_street: rainStreet.group,
  };

  Object.values(groups).forEach((g) => {
    g.visible = false;
    parentScene.add(g);
  });

  // Ambient Stage/Kitchen Dust Motes
  const moteCount = 160;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 8;
    motePos[i * 3 + 1] = 0.2 + Math.random() * 3.2;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 8;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.025,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  parentScene.add(motes);

  return {
    groups,
    counterMugPos: kitchen.counterMugWorldPos,
    update: (_time, elapsed, env, _rainIntensity, flashAmount, warmth) => {
      (Object.keys(groups) as EnvironmentId[]).forEach((k) => {
        groups[k].visible = k === env;
      });

      // Rain glass shader in dressing room
      dressingRoom.rainShaderMat.uniforms.uTime.value = elapsed;

      // Candle flicker in kitchen
      const flicker = 1 + Math.sin(elapsed * 13.0) * 0.14 + Math.cos(elapsed * 21.0) * 0.08;
      kitchen.candleFlame.scale.set(1, flicker, 1);
      kitchen.candleLight.intensity = 2.1 * flicker;

      // Stage spotlight warmth shift & paparazzi flashes
      for (const cone of stage.spotCones) {
        cone.color.setHex(warmth > 0.5 ? 0xfbbf24 : 0x93c5fd);
        cone.opacity = 0.075 + flashAmount * 0.06;
      }
      stage.flashMeshes.forEach((orb, i) => {
        const m = orb.material as THREE.MeshBasicMaterial;
        const gate = Math.sin(elapsed * 19.0 + i * 2.1) > 0.25 ? 1 : 0.15;
        m.opacity = Math.min(1, flashAmount * 1.4 * gate);
      });

      // Dust motes drift & warmth tint
      moteMat.color.setHex(warmth > 0.5 ? 0xfde68a : 0xcbd5e1);
      motes.rotation.y = elapsed * 0.03;
    },
    dispose: () => {
      Object.values(groups).forEach((g) => {
        g.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry?.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => m?.dispose());
          }
        });
      });
      moteGeo.dispose();
      moteMat.dispose();
    },
  };
}
