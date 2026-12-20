import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SKY_MOODS, type FireworkStyleId, type SkyMoodId } from '../types/moods';
import { buildConstellationPattern } from '../utils/constellation';
import { soundEngine } from '../utils/soundEngine';
import {
  createBrushedBumpTexture,
  createGlowSpriteTexture,
  createLanternPaperTexture,
  createMeridianScaleTexture,
} from './proceduralTextures';

export type CameraViewMode = 'orbit' | 'horizon' | 'zenith';

export interface ObservatoryStateRef {
  mood: SkyMoodId;
  fireworkStyle: FireworkStyleId;
  snowEnabled: boolean;
  showConstellation: boolean;
  constellationWord: string;
  cameraMode: CameraViewMode;
  scrollProgress: number;
  pointerX: number;
  pointerY: number;
  reducedMotion: boolean;
}

export interface ObservatoryController {
  launchBurstAtScreen: (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => void;
  launchSalute: () => void;
  launchLantern: () => void;
  resize: (width: number, height: number) => void;
  renderFrame: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

interface SparkSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  r: number;
  g: number;
  b: number;
}

interface LanternUnit {
  group: THREE.Group;
  flameMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  baseX: number;
  baseZ: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  isUserWish: boolean;
}

interface ShootingMeteor {
  active: boolean;
  line: THREE.Line;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  length: number;
}

const MAX_SPARKS = 540;
const SNOW_COUNT = 320;
const STAR_COUNT = 900;

const _color = new THREE.Color();
const _targetBg = new THREE.Color();
const _targetOcean = new THREE.Color();
const _targetAccent = new THREE.Color();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
const _hitPoint = new THREE.Vector3();
const _lookTarget = new THREE.Vector3(0, 3.2, 0);

const MOOD_3D_CONFIG: Record<
  SkyMoodId,
  {
    bg: string;
    fogDensity: number;
    ocean: string;
    keyColor: string;
    hemiSky: string;
    hemiGround: string;
    auroraOpacity: number;
  }
> = {
  midnight: {
    bg: '#050811',
    fogDensity: 0.015,
    ocean: '#03060E',
    keyColor: '#FFE5B4',
    hemiSky: '#6C94CF',
    hemiGround: '#0A0E18',
    auroraOpacity: 0,
  },
  aurora: {
    bg: '#040C11',
    fogDensity: 0.015,
    ocean: '#030F14',
    keyColor: '#C5F5E6',
    hemiSky: '#58B8A4',
    hemiGround: '#051015',
    auroraOpacity: 0.34,
  },
  dawn: {
    bg: '#130B14',
    fogDensity: 0.015,
    ocean: '#120A13',
    keyColor: '#FFD5B5',
    hemiSky: '#CF9296',
    hemiGround: '#140B11',
    auroraOpacity: 0,
  },
  lanterns: {
    bg: '#100906',
    fogDensity: 0.016,
    ocean: '#0F0806',
    keyColor: '#FFCF88',
    hemiSky: '#C48A4E',
    hemiGround: '#120A06',
    auroraOpacity: 0,
  },
};

export function buildObservatoryScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  stateRef: { current: ObservatoryStateRef }
): ObservatoryController {
  const scene = new THREE.Scene();
  const initialMood = MOOD_3D_CONFIG[stateRef.current.mood];
  scene.background = new THREE.Color(initialMood.bg);
  scene.fog = new THREE.FogExp2(initialMood.bg, initialMood.fogDensity);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 220);
  camera.position.set(0, 3.6, 17.5);

  // Studio Environment Reflection (mandatory on every device for crisp gold reflections)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  // Balanced warm/cool 3-point lighting rig
  const keyLight = new THREE.DirectionalLight(initialMood.keyColor, 2.4);
  keyLight.position.set(9, 14, 10);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    const d = 10;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(initialMood.hemiSky, initialMood.hemiGround, 1.05);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight('#9FC5F8', 1.25);
  rimLight.position.set(-10, 8, -12);
  scene.add(rimLight);

  // Dynamic firework flash light that bathes the armillary gold & ocean waves
  const burstFlashLight = new THREE.PointLight('#FFE7B8', 0, 52, 1.6);
  burstFlashLight.position.set(0, 8, -4);
  scene.add(burstFlashLight);

  // Track disposables for clean React unmount
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const glowTex = trackTex(createGlowSpriteTexture());
  const scaleTex = trackTex(createMeridianScaleTexture(maxAniso));
  const bumpTex = trackTex(createBrushedBumpTexture());
  const lanternTex = trackTex(createLanternPaperTexture());

  // ---------------------------------------------------------------------------
  // 1. HERO COMPOSITE 3D CELESTIAL ARMILLARY SPHERE (14 distinct metallic parts)
  // ---------------------------------------------------------------------------
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.set(0, 5.1, -6.2);
  const getTargetArmillaryScale = (aspect: number) => (aspect < 0.75 ? 0.62 : aspect < 1.05 ? 0.8 : 1.0);
  armillaryGroup.scale.setScalar(getTargetArmillaryScale(window.innerWidth / Math.max(1, window.innerHeight)));
  scene.add(armillaryGroup);

  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#E7C37A',
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.3,
      clearcoatRoughness: 0.28,
      bumpMap: bumpTex,
      bumpScale: 0.015,
    })
  );

  const engravedGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E8C680',
      map: scaleTex,
      metalness: 0.86,
      roughness: 0.26,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    })
  );

  const bluedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E3152',
      metalness: 0.72,
      roughness: 0.44,
    })
  );

  const coreJewelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F6D996',
      emissive: '#C9963A',
      emissiveIntensity: 0.82,
      metalness: 0.55,
      roughness: 0.22,
    })
  );

  // Outer meridian ring
  const outerRingGroup = new THREE.Group();
  const outerRingMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.05, 0.075, 16, 96)), engravedGoldMat);
  outerRingGroup.add(outerRingMesh);

  // Outer hairline companion accent ring
  const outerAccentRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.24, 0.022, 10, 96)), goldMat);
  outerRingGroup.add(outerAccentRing);

  // 4 Cardinal hour marker diamond studs on the meridian rim
  const diamondGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const gem = new THREE.Mesh(diamondGeo, i === 0 ? coreJewelMat : goldMat);
    gem.position.set(Math.cos(angle) * 4.24, Math.sin(angle) * 4.24, 0);
    gem.rotation.z = Math.PI / 4;
    outerRingGroup.add(gem);
  }
  armillaryGroup.add(outerRingGroup);

  // Mid ecliptic tilted ring (counter-rotating)
  const midRingGroup = new THREE.Group();
  midRingGroup.rotation.set(Math.PI * 0.24, 0.4, 0);
  const midRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.38, 0.06, 16, 84)), goldMat);
  midRingGroup.add(midRing);

  // Inner contrast blued-steel structural band
  const contrastRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.12, 0.055, 12, 72)), bluedSteelMat);
  contrastRing.rotation.y = Math.PI / 2;
  midRingGroup.add(contrastRing);
  armillaryGroup.add(midRingGroup);

  // Innermost spinning gimbal ring
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.set(-0.35, 0.65, 0);
  const innerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.42, 0.045, 14, 72)), engravedGoldMat);
  innerRingGroup.add(innerRing);

  // Crossed orbital collar
  const crossRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.025, 10, 64)), goldMat);
  crossRing.rotation.x = Math.PI / 2;
  innerRingGroup.add(crossRing);
  armillaryGroup.add(innerRingGroup);

  // Vertical polar axis + lathed brass finials
  const axisGroup = new THREE.Group();
  axisGroup.rotation.z = 0.26;
  const rodMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 9.4, 16)), bluedSteelMat);
  axisGroup.add(rodMesh);

  const finialProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.08),
    new THREE.Vector2(0.06, 0.26),
    new THREE.Vector2(0.12, 0.42),
    new THREE.Vector2(0.0, 0.72),
  ];
  const finialGeo = trackGeo(new THREE.LatheGeometry(finialProfile, 16));
  const topFinial = new THREE.Mesh(finialGeo, goldMat);
  topFinial.position.y = 4.35;
  axisGroup.add(topFinial);

  const bottomFinial = new THREE.Mesh(finialGeo, goldMat);
  bottomFinial.rotation.x = Math.PI;
  bottomFinial.position.y = -4.35;
  axisGroup.add(bottomFinial);
  armillaryGroup.add(axisGroup);

  // Glowing inner core jewel + subtle filigree halo
  const coreMesh = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 0)), coreJewelMat);
  armillaryGroup.add(coreMesh);

  const coreHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#E5C27A',
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  coreHalo.scale.set(2.4, 2.4, 1);
  armillaryGroup.add(coreHalo);

  // 3 Orbiting gilded beacon satellites
  const satellites: Array<{ mesh: THREE.Object3D; radius: number; speed: number; tilt: number; phase: number }> = [];
  const satGeo = trackGeo(new THREE.SphereGeometry(0.09, 12, 12));
  const satGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#FFF1C8',
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  for (let i = 0; i < 3; i++) {
    const holder = new THREE.Group();
    const bead = new THREE.Mesh(satGeo, coreJewelMat);
    const halo = new THREE.Sprite(satGlowMat);
    halo.scale.set(0.85, 0.85, 1);
    holder.add(bead, halo);
    armillaryGroup.add(holder);
    satellites.push({
      mesh: holder,
      radius: 4.55 + i * 0.48,
      speed: 0.34 - i * 0.08,
      tilt: (i - 1) * 0.55,
      phase: i * 2.1,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. EXTENDED 3D REFLECTIVE OCEAN HORIZON (onBeforeCompile PBR waves)
  // ---------------------------------------------------------------------------
  const waveUniforms = { uTime: { value: 0 } };
  const oceanGeo = trackGeo(new THREE.PlaneGeometry(190, 190, 44, 44));
  oceanGeo.rotateX(-Math.PI / 2);

  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialMood.ocean,
      metalness: 0.52,
      roughness: 0.46,
      envMapIntensity: 0.12,
    })
  );
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waveUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float w1 = sin(position.x * 0.24 + uTime * 0.85) * 0.16;
         float w2 = cos(position.z * 0.31 + uTime * 0.62) * 0.14;
         float w3 = sin((position.x + position.z) * 0.16 - uTime * 0.45) * 0.1;
         transformed.y += w1 + w2 + w3;`
      );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -2.25;
  oceanMesh.receiveShadow = !isSoftwareGl;
  scene.add(oceanMesh);

  // Delicate gilded horizon shimmer disc beneath the armillary over the water
  const waterGlow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(8.5, 48)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#E5C27A',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  waterGlow.rotation.x = -Math.PI / 2;
  waterGlow.position.set(0, -1.98, -6.2);
  scene.add(waterGlow);

  // ---------------------------------------------------------------------------
  // 3. 3D AURORA CURTAIN RIBBONS (visible in Aurora mood)
  // ---------------------------------------------------------------------------
  const auroraGroup = new THREE.Group();
  auroraGroup.position.set(0, 12, -28);
  const auroraMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 2; i++) {
    const geo = trackGeo(new THREE.PlaneGeometry(58, 9, 28, 1));
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i === 0 ? '#6ADEC3' : '#7BAFE0',
        transparent: true,
        opacity: initialMood.auroraOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    auroraMats.push(mat);
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.position.set(i === 0 ? -4 : 6, i * 2.4, -i * 5);
    ribbon.rotation.x = 0.2;
    auroraGroup.add(ribbon);
  }
  scene.add(auroraGroup);

  // ---------------------------------------------------------------------------
  // 4. 3D STARFIELD DOME
  // ---------------------------------------------------------------------------
  const starPositions = new Float32Array(STAR_COUNT * 3);
  const starColors = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = 38 + Math.random() * 56;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.49; // Upper hemisphere above horizon
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    starPositions[i * 3 + 1] = Math.cos(phi) * radius - 1.5;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius - 10;

    const roll = Math.random();
    _color.set(roll < 0.55 ? '#F5EFE3' : roll < 0.85 ? '#F0D594' : '#BFD7FA');
    starColors[i * 3] = _color.r;
    starColors[i * 3 + 1] = _color.g;
    starColors[i * 3 + 2] = _color.b;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.82,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ---------------------------------------------------------------------------
  // 5. 3D CONSTELLATION WORD IN THE NIGHT SKY
  // ---------------------------------------------------------------------------
  const constellationGroup = new THREE.Group();
  constellationGroup.position.set(0, 7.6, -12);
  scene.add(constellationGroup);
  let cachedConstellationWord = '';
  let constellationLines: THREE.LineSegments | null = null;
  let constellationPoints: THREE.Points | null = null;

  const rebuildConstellation = (word: string) => {
    if (constellationLines) {
      constellationGroup.remove(constellationLines);
      constellationLines.geometry.dispose();
      constellationLines = null;
    }
    if (constellationPoints) {
      constellationGroup.remove(constellationPoints);
      constellationPoints.geometry.dispose();
      constellationPoints = null;
    }
    const pattern = buildConstellationPattern(word);
    if (pattern.nodes.length === 0) return;

    const spanW = 19;
    const spanH = 9.5;
    const ptsArr = new Float32Array(pattern.nodes.length * 3);
    pattern.nodes.forEach((n, idx) => {
      ptsArr[idx * 3] = (n.x - 0.5) * spanW;
      ptsArr[idx * 3 + 1] = (0.34 - n.y) * spanH;
      ptsArr[idx * 3 + 2] = Math.sin(n.x * Math.PI) * -1.4;
    });
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(ptsArr, 3));
    const ptMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.72,
        map: glowTex,
        color: '#FFF4D8',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    constellationPoints = new THREE.Points(ptGeo, ptMat);
    constellationGroup.add(constellationPoints);

    const segArr = new Float32Array(pattern.edges.length * 6);
    pattern.edges.forEach((e, idx) => {
      const a = pattern.nodes[e.from];
      const b = pattern.nodes[e.to];
      segArr[idx * 6] = (a.x - 0.5) * spanW;
      segArr[idx * 6 + 1] = (0.34 - a.y) * spanH;
      segArr[idx * 6 + 2] = Math.sin(a.x * Math.PI) * -1.4;
      segArr[idx * 6 + 3] = (b.x - 0.5) * spanW;
      segArr[idx * 6 + 4] = (0.34 - b.y) * spanH;
      segArr[idx * 6 + 5] = Math.sin(b.x * Math.PI) * -1.4;
    });
    const segGeo = new THREE.BufferGeometry();
    segGeo.setAttribute('position', new THREE.BufferAttribute(segArr, 3));
    const segMat = trackMat(
      new THREE.LineBasicMaterial({
        color: '#E5C27A',
        transparent: true,
        opacity: 0.44,
      })
    );
    constellationLines = new THREE.LineSegments(segGeo, segMat);
    constellationGroup.add(constellationLines);
  };

  // ---------------------------------------------------------------------------
  // 6. 3D FALLING WINTER SNOW
  // ---------------------------------------------------------------------------
  const snowPositions = new Float32Array(SNOW_COUNT * 3);
  const snowSpeeds = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 20 - 1;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    snowSpeeds[i] = 0.9 + Math.random() * 1.4;
  }
  const snowGeo = trackGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.24,
      map: glowTex,
      color: '#F4F7FC',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.visible = stateRef.current.snowEnabled;
  scene.add(snowPoints);

  // ---------------------------------------------------------------------------
  // 7. 3D COMPOSITE SKY LANTERNS (Lathed rice-paper body + rim + flame + halo)
  // ---------------------------------------------------------------------------
  const lanternBodyProfile = [
    new THREE.Vector2(0.0, 0.46),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.31, -0.22),
    new THREE.Vector2(0.21, -0.44),
  ];
  const lanternBodyGeo = trackGeo(new THREE.LatheGeometry(lanternBodyProfile, 16));
  const lanternRimGeo = trackGeo(new THREE.TorusGeometry(0.21, 0.018, 8, 16));
  const lanternFlameGeo = trackGeo(new THREE.SphereGeometry(0.08, 8, 8));
  const lanternBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: lanternTex,
      emissive: '#E59438',
      emissiveMap: lanternTex,
      emissiveIntensity: 1.05,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const lanternRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7D542A', roughness: 0.5, metalness: 0.65 })
  );

  const lanterns: LanternUnit[] = [];
  const createLantern = (x: number, y: number, z: number, scale: number, isUserWish: boolean): LanternUnit => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(lanternBodyGeo, lanternBodyMat);
    const rim = new THREE.Mesh(lanternRimGeo, lanternRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.43;
    const flameMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF6D6' }));
    const flame = new THREE.Mesh(lanternFlameGeo, flameMat);
    flame.position.y = -0.3;
    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#F5B558',
        transparent: true,
        opacity: isUserWish ? 0.62 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.4, 2.4, 1);
    group.add(body, rim, flame, halo);
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    scene.add(group);
    return {
      group,
      flameMat,
      haloMat,
      baseX: x,
      baseZ: z,
      speed: isUserWish ? 1.15 : 0.35 + Math.random() * 0.28,
      swayAmp: 0.4 + Math.random() * 0.5,
      swayFreq: 0.45 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
      isUserWish,
    };
  };

  const ambientCoords = [
    [-7.8, 0.5, -5.5, 0.92],
    [8.2, 2.1, -6.8, 0.85],
    [-4.6, 5.4, -10.2, 0.72],
    [5.8, 6.2, -11.4, 0.68],
    [-11.2, 3.8, -13.0, 0.76],
    [11.4, 1.2, -10.5, 0.78],
    [1.8, 7.6, -15.5, 0.62],
    [-2.4, -0.4, -8.5, 0.74],
  ];
  ambientCoords.forEach(([x, y, z, s]) => lanterns.push(createLantern(x, y, z, s, false)));

  // ---------------------------------------------------------------------------
  // 8. 3D SHOOTING STARS
  // ---------------------------------------------------------------------------
  const meteors: ShootingMeteor[] = [];
  for (let i = 0; i < 2; i++) {
    const geo = trackGeo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]));
    const mat = trackMat(
      new THREE.LineBasicMaterial({ color: '#FFF5DD', transparent: true, opacity: 0 })
    );
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    scene.add(line);
    meteors.push({
      active: false,
      line,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1.2,
      length: 5.5,
    });
  }

  // ---------------------------------------------------------------------------
  // 9. 3D VOLUMETRIC FIREWORK PARTICLE POOL
  // ---------------------------------------------------------------------------
  const sparkPool: SparkSlot[] = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    x: 0,
    y: -100,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    gravity: 2.2,
    drag: 0.96,
    r: 1,
    g: 0.9,
    b: 0.65,
  }));

  const sparkPositions = new Float32Array(MAX_SPARKS * 3);
  const sparkColors = new Float32Array(MAX_SPARKS * 3);
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparkPositions[i * 3 + 1] = -100;
  }
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  const sparkPosAttr = new THREE.BufferAttribute(sparkPositions, 3);
  const sparkColAttr = new THREE.BufferAttribute(sparkColors, 3);
  sparkGeo.setAttribute('position', sparkPosAttr);
  sparkGeo.setAttribute('color', sparkColAttr);
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.88,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  scene.add(sparkPoints);

  let sparkCursor = 0;
  let flashIntensity = 0;

  const spawnBurst3D = (
    originX: number,
    originY: number,
    originZ: number,
    overrideStyle?: FireworkStyleId,
    paletteIdx?: number
  ) => {
    const activeMood = SKY_MOODS[stateRef.current.mood];
    const palettes = activeMood.fireworkPalettes;
    const [pHex, sHex] =
      palettes[paletteIdx !== undefined ? paletteIdx % palettes.length : Math.floor(Math.random() * palettes.length)];
    const c1 = new THREE.Color(pHex);
    const c2 = new THREE.Color(sHex);
    const style = overrideStyle ?? stateRef.current.fireworkStyle;

    soundEngine.playFireworkBloom(style === 'willow' ? 0.9 : 0.68);
    burstFlashLight.position.set(originX, originY, originZ + 2);
    burstFlashLight.color.copy(c1);
    flashIntensity = 9.5;

    const count = stateRef.current.reducedMotion ? 36 : style === 'willow' ? 96 : 86;
    for (let i = 0; i < count; i++) {
      const slot = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      slot.active = true;
      slot.x = originX;
      slot.y = originY;
      slot.z = originZ;
      slot.life = 0;

      if (style === 'ring') {
        const theta = (Math.PI * 2 * i) / count;
        const speed = 5.4 + Math.random() * 0.6;
        slot.vx = Math.cos(theta) * speed;
        slot.vy = Math.sin(theta) * speed * 0.92;
        slot.vz = (Math.random() - 0.5) * 0.8;
        slot.maxLife = 1.45 + Math.random() * 0.35;
        slot.gravity = 1.1;
        slot.drag = 0.97;
      } else if (style === 'willow') {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 2.6 + Math.random() * 3.8;
        slot.vx = Math.sin(phi) * Math.cos(theta) * speed;
        slot.vy = Math.cos(phi) * speed + 1.4;
        slot.vz = Math.sin(phi) * Math.sin(theta) * speed;
        slot.maxLife = 2.2 + Math.random() * 0.9;
        slot.gravity = 2.9;
        slot.drag = 0.955;
      } else if (style === 'peony') {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 1.6 + Math.random() * 4.4;
        slot.vx = Math.sin(phi) * Math.cos(theta) * speed;
        slot.vy = Math.cos(phi) * speed;
        slot.vz = Math.sin(phi) * Math.sin(theta) * speed;
        slot.maxLife = 1.3 + Math.random() * 0.45;
        slot.gravity = 1.35;
        slot.drag = 0.95;
      } else {
        // Chrysanthemum sphere
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 3.2 + Math.random() * 3.6;
        slot.vx = Math.sin(phi) * Math.cos(theta) * speed;
        slot.vy = Math.cos(phi) * speed;
        slot.vz = Math.sin(phi) * Math.sin(theta) * speed;
        slot.maxLife = 1.65 + Math.random() * 0.55;
        slot.gravity = 1.85;
        slot.drag = 0.962;
      }

      const chosen = i % 3 === 0 ? c2 : c1;
      slot.r = chosen.r;
      slot.g = chosen.g;
      slot.b = chosen.b;
    }
  };

  const timers: number[] = [];
  let ambientTimer = 2.2;
  let meteorTimer = 3.5;

  // Opening gentle salute so the 3D scene immediately feels festive
  if (!stateRef.current.reducedMotion) {
    timers.push(
      window.setTimeout(() => spawnBurst3D(-6.2, 7.2, -9.5, 'chrysanthemum', 0), 380),
      window.setTimeout(() => spawnBurst3D(6.4, 6.8, -10.5, 'willow', 1), 980)
    );
  }

  const launchBurstAtScreen = (clientX: number, clientY: number, overrideStyle?: FireworkStyleId) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    _raycaster.setFromCamera(_ndc, camera);
    _raycaster.ray.intersectPlane(_plane, _hitPoint);
    spawnBurst3D(
      THREE.MathUtils.clamp(_hitPoint.x, -16, 16),
      THREE.MathUtils.clamp(_hitPoint.y, 2.2, 12.5),
      THREE.MathUtils.clamp(_hitPoint.z, -14, -4),
      overrideStyle
    );
  };

  const launchSalute = () => {
    const styles: FireworkStyleId[] = ['chrysanthemum', 'willow', 'ring', 'peony', 'willow'];
    const coords = [
      [-6.8, 7.8, -10],
      [7.1, 8.2, -11],
      [0.2, 9.2, -9.5],
      [-3.8, 6.8, -12],
      [4.2, 7.1, -10.5],
    ];
    coords.forEach(([x, y, z], idx) => {
      const id = window.setTimeout(() => spawnBurst3D(x, y, z, styles[idx], idx), idx * 280);
      timers.push(id);
    });
  };

  const launchLantern = () => {
    soundEngine.playLanternRelease();
    const x = (Math.random() - 0.5) * 10;
    const z = -4 - Math.random() * 6;
    lanterns.push(createLantern(x, -1.8, z, 1.05, true));
    if (lanterns.length > 14) {
      const oldest = lanterns.shift();
      if (oldest) {
        scene.remove(oldest.group);
      }
    }
  };

  const resize = (width: number, height: number) => {
    const aspect = Math.max(0.4, width / Math.max(1, height));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    armillaryGroup.scale.setScalar(getTargetArmillaryScale(aspect));
    renderer.setSize(width, height, false);
  };

  const renderFrame = (elapsed: number, delta: number) => {
    const s = stateRef.current;
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const moodCfg = MOOD_3D_CONFIG[s.mood];

    // Smoothly transition atmosphere colors to match selected mood
    _targetBg.set(moodCfg.bg);
    _targetOcean.set(moodCfg.ocean);
    _targetAccent.set(SKY_MOODS[s.mood].accent);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(_targetBg, Math.min(1, dt * 2.5));
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(_targetBg, Math.min(1, dt * 2.5));
      scene.fog.density = THREE.MathUtils.damp(scene.fog.density, moodCfg.fogDensity, 2.5, dt);
    }
    oceanMat.color.lerp(_targetOcean, Math.min(1, dt * 2.2));
    keyLight.color.lerp(new THREE.Color(moodCfg.keyColor), Math.min(1, dt * 2.2));
    hemiLight.color.lerp(new THREE.Color(moodCfg.hemiSky), Math.min(1, dt * 2.2));
    (waterGlow.material as THREE.MeshBasicMaterial).color.lerp(_targetAccent, Math.min(1, dt * 2.5));

    // Wave motion
    waveUniforms.uTime.value = s.reducedMotion ? 0 : elapsed;

    // Aurora ribbons
    auroraMats.forEach((mat, idx) => {
      mat.opacity = THREE.MathUtils.damp(mat.opacity, moodCfg.auroraOpacity * (idx === 0 ? 1 : 0.72), 2.0, dt);
    });
    auroraGroup.visible = auroraMats[0].opacity > 0.01;
    if (auroraGroup.visible && !s.reducedMotion) {
      auroraGroup.rotation.z = Math.sin(elapsed * 0.25) * 0.05;
      auroraGroup.position.y = 11.8 + Math.sin(elapsed * 0.4) * 0.6;
    }

    // Rotate 3D Celestial Armillary Sculpture
    const motionFactor = s.reducedMotion ? 0 : 1;
    outerRingGroup.rotation.y = elapsed * 0.14 * motionFactor + s.scrollProgress * 0.9;
    outerRingGroup.rotation.z = Math.sin(elapsed * 0.18) * 0.08 * motionFactor;
    midRingGroup.rotation.y = -elapsed * 0.22 * motionFactor;
    midRingGroup.rotation.x = Math.PI * 0.24 + Math.sin(elapsed * 0.16) * 0.22 * motionFactor;
    innerRingGroup.rotation.x = -0.35 + elapsed * 0.36 * motionFactor;
    innerRingGroup.rotation.z = elapsed * 0.19 * motionFactor;
    coreMesh.rotation.y = -elapsed * 0.5 * motionFactor;
    coreMesh.rotation.x = elapsed * 0.3 * motionFactor;
    armillaryGroup.position.y = 5.1 + Math.sin(elapsed * 0.55) * 0.16 * motionFactor;

    satellites.forEach((sat) => {
      const a = elapsed * sat.speed * motionFactor + sat.phase;
      sat.mesh.position.set(
        Math.cos(a) * sat.radius,
        Math.sin(a) * sat.radius * Math.sin(sat.tilt),
        Math.sin(a) * sat.radius * Math.cos(sat.tilt)
      );
    });

    // Subtle starfield drift
    starField.rotation.y = elapsed * 0.014 * motionFactor;

    // Constellation update
    constellationGroup.visible = s.showConstellation;
    if (s.showConstellation && s.constellationWord !== cachedConstellationWord) {
      cachedConstellationWord = s.constellationWord;
      rebuildConstellation(s.constellationWord);
    }
    if (s.showConstellation && !s.reducedMotion) {
      constellationGroup.position.y = 7.6 + Math.sin(elapsed * 0.5) * 0.16;
    }

    // Snowfall
    snowPoints.visible = s.snowEnabled;
    if (s.snowEnabled && !s.reducedMotion) {
      const arr = snowGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        arr[i * 3 + 1] -= snowSpeeds[i] * dt;
        arr[i * 3] += Math.sin(elapsed * 0.7 + i) * 0.008;
        if (arr[i * 3 + 1] < -2.2) {
          arr[i * 3 + 1] = 17;
          arr[i * 3] = (Math.random() - 0.5) * 34;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    // Rising 3D Sky Lanterns
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      if (!s.reducedMotion) {
        l.group.position.y += l.speed * dt;
        l.group.position.x = l.baseX + Math.sin(elapsed * l.swayFreq + l.phase) * l.swayAmp;
        l.group.position.z = l.baseZ + Math.cos(elapsed * l.swayFreq * 0.7 + l.phase) * 0.35;
        l.group.rotation.y += dt * 0.16;
      }
      if (l.group.position.y > 18) {
        if (l.isUserWish) {
          scene.remove(l.group);
          lanterns.splice(i, 1);
        } else {
          l.group.position.y = -1.6;
        }
      }
    }

    // Shooting Stars
    if (!s.reducedMotion) {
      meteorTimer -= dt;
      if (meteorTimer <= 0) {
        meteorTimer = 4.6 + Math.random() * 5.2;
        const m = meteors.find((item) => !item.active);
        if (m) {
          m.active = true;
          m.life = 0;
          m.maxLife = 1.05;
          m.pos.set(-16 + Math.random() * 20, 12 + Math.random() * 6, -24);
          m.vel.set(16 + Math.random() * 8, -7.5 - Math.random() * 2.5, 0);
          m.line.visible = true;
        }
      }
    }
    meteors.forEach((m) => {
      if (!m.active) return;
      m.life += dt;
      const p = m.life / m.maxLife;
      if (p >= 1) {
        m.active = false;
        m.line.visible = false;
        return;
      }
      m.pos.addScaledVector(m.vel, dt);
      const tail = m.pos.clone().addScaledVector(m.vel.clone().normalize(), -m.length);
      const posAttr = m.line.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, m.pos.x, m.pos.y, m.pos.z);
      posAttr.setXYZ(1, tail.x, tail.y, tail.z);
      posAttr.needsUpdate = true;
      (m.line.material as THREE.LineBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.8;
    });

    // Ambient distant 3D firework bursts
    if (!s.reducedMotion) {
      ambientTimer -= dt;
      if (ambientTimer <= 0) {
        ambientTimer = 4.4 + Math.random() * 2.2;
        spawnBurst3D(
          (Math.random() - 0.5) * 18,
          6.5 + Math.random() * 4.5,
          -10 - Math.random() * 5
        );
      }
    }

    // Dynamic firework flash decay
    if (flashIntensity > 0.05) {
      flashIntensity = THREE.MathUtils.damp(flashIntensity, 0, 3.8, dt);
      burstFlashLight.intensity = flashIntensity;
    } else {
      burstFlashLight.intensity = 0;
    }

    // Step 3D firework particle pool
    let dirtySparks = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparkPool[i];
      if (!sp.active) continue;
      dirtySparks = true;
      sp.life += dt;
      const progress = sp.life / sp.maxLife;
      if (progress >= 1) {
        sp.active = false;
        sparkPositions[i * 3 + 1] = -100;
        continue;
      }
      const dragFactor = Math.pow(sp.drag, dt * 60);
      sp.vx *= dragFactor;
      sp.vy = sp.vy * dragFactor - sp.gravity * dt;
      sp.vz *= dragFactor;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;

      const fade = Math.pow(1 - progress, 1.45);
      sparkPositions[i * 3] = sp.x;
      sparkPositions[i * 3 + 1] = sp.y;
      sparkPositions[i * 3 + 2] = sp.z;
      sparkColors[i * 3] = sp.r * fade;
      sparkColors[i * 3 + 1] = sp.g * fade;
      sparkColors[i * 3 + 2] = sp.b * fade;
    }
    if (dirtySparks) {
      sparkPosAttr.needsUpdate = true;
      sparkColAttr.needsUpdate = true;
    }

    // Smooth 3D Camera Flight driven by camera mode, scroll position & mouse parallax
    let targetX = s.pointerX * 1.4;
    let targetY = 3.2 - s.scrollProgress * 0.4 + s.pointerY * 0.8;
    let targetZ = 18.8;
    let lookY = 4.2;

    if (s.cameraMode === 'horizon') {
      targetX = Math.sin(elapsed * 0.1) * 1.2 + s.pointerX * 1.1;
      targetY = 0.75 + s.pointerY * 0.5;
      targetZ = 15.2;
      lookY = 4.8;
    } else if (s.cameraMode === 'zenith') {
      targetX = Math.sin(elapsed * 0.14) * 3.8 + s.pointerX * 1.6;
      targetY = 10.6;
      targetZ = 12.6;
      lookY = 3.2;
    } else {
      // Scroll-linked orbital choreography across website sections
      const scrollAngle = s.scrollProgress * 0.72;
      targetX += Math.sin(scrollAngle) * 6.5;
      targetY += s.scrollProgress * 2.8;
      targetZ = 18.8 - Math.sin(s.scrollProgress * Math.PI) * 2.4;
      lookY = 4.2 + s.scrollProgress * 1.4;
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 3.2, dt);
    _lookTarget.set(0, lookY, -6.2);
    camera.lookAt(_lookTarget);

    renderer.render(scene, camera);
  };

  const dispose = () => {
    timers.forEach((id) => window.clearTimeout(id));
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    envTexture.dispose();
  };

  return {
    launchBurstAtScreen,
    launchSalute,
    launchLantern,
    resize,
    renderFrame,
    dispose,
  };
}
