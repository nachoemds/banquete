// src/components/BanqueteStage3D.tsx
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LaRengaSong } from '../data/laRengaSongs';
import {
  drawHandLetteredLaRengaLogo,
} from '../utils/albumArtGenerator';
import {
  loadBandCutoutTextures,
  loadStageCutoutTextures,
  loadFanCutoutTextures,
  loadPoleFlagCutoutTextures,
  loadMoonCutoutTexture,
  loadMotorcycleCutoutTextures,
  loadCoastalEnvironmentTextures,
  loadGuestCutoutTexture,
  ASSET_CARPO_01,
  resolvePublicAssetUrl,
  BandCutoutTextures,
} from '../utils/musicianSprites';

import {
  StageUnlockableId,
  NECOCHEA_TICKETS_OFFICIAL_URL,
} from '../data/banqueteGameData';
import { rockAudio } from '../utils/rockAudioEngine';

export const NECOCHEA_SCREEN_URL = resolvePublicAssetUrl('/assets/aistudio/image_26d06c56.png');

export type CameraPreset = 'general' | 'pogo' | 'stage' | 'entrance';

interface BanqueteStage3DProps {
  setlist: LaRengaSong[];
  activeSong: LaRengaSong | null;
  cameraPreset: CameraPreset;
  flareActive: boolean;
  enabledUnlockables?: StageUnlockableId[];
  activeGuestAssetUrl?: string;
  onSelectSlotOrStage?: () => void;
}

interface CrowdAgent {
  mesh: THREE.Mesh;
  fanVariantIndex: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  posX: number;
  posZ: number;
  radius: number;
  progress: number;
  speed: number;
  phase: number;
  jumpPhase: number;
  swayPhase: number;
  flagPhase: number;
  hasFlag: boolean;
  flagMesh?: THREE.Mesh;
  poleMesh?: THREE.Mesh;
  baseScale: number;
}

// Pre-allocated math helpers at module scope (zero GC in loop)
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 2.5, -5);

/**
 * Fallback procedural cutout sprites used only during the brief millisecond
 * while the high-res PNG/JPEG sprite sheets decode, plus coastal environment props (trees & waves).
 */
function createDontStarveCutoutTexture(
  type: 'fan_a' | 'fan_b' | 'fan_c' | 'chizzo' | 'tete' | 'tanque' | 'tree' | 'wave_crest',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 384);

  const drawCrossHatch = (x: number, y: number, w: number, h: number, lines = 22) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(8, 6, 5, 0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < lines; i++) {
      const lx = x + (i / lines) * w;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx - 10, y + h);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (type === 'wave_crest') {
    ctx.save();
    ctx.fillStyle = '#0f4c5c';
    ctx.strokeStyle = '#061821';
    ctx.lineWidth = 7;

    ctx.beginPath();
    ctx.moveTo(10, 370);
    ctx.quadraticCurveTo(45, 220, 155, 165);
    ctx.quadraticCurveTo(225, 145, 232, 210);
    ctx.quadraticCurveTo(235, 255, 185, 250);
    ctx.quadraticCurveTo(145, 240, 165, 205);
    ctx.quadraticCurveTo(120, 235, 130, 370);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 350);
    ctx.quadraticCurveTo(68, 225, 162, 180);
    ctx.stroke();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(192, 216, 22, 0, Math.PI * 1.4);
    ctx.stroke();

    ctx.restore();
  } else if (type === 'tree') {
    ctx.strokeStyle = '#070505';
    ctx.fillStyle = '#241c17';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(100, 380);
    ctx.quadraticCurveTo(110, 245, 142, 155);
    ctx.quadraticCurveTo(164, 245, 146, 380);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawCrossHatch(108, 190, 36, 180, 14);

    ctx.fillStyle = '#14261d';
    const canopies = [
      [145, 145, 78, 34],
      [115, 180, 62, 28],
      [172, 175, 64, 28],
      [148, 110, 58, 26],
    ];
    canopies.forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else {
    const isBand = type === 'chizzo' || type === 'tete' || type === 'tanque';

    ctx.save();
    ctx.fillStyle = '#181411';
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 7;

    ctx.fillRect(94, 262, 24, 108);
    ctx.strokeRect(94, 262, 24, 108);
    ctx.fillRect(138, 262, 24, 108);
    ctx.strokeRect(138, 262, 24, 108);

    ctx.fillStyle = isBand ? '#2b1814' : type === 'fan_b' ? '#2c1f19' : '#171412';
    ctx.beginPath();
    ctx.moveTo(74, 142);
    ctx.lineTo(182, 142);
    ctx.lineTo(168, 272);
    ctx.lineTo(88, 272);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawCrossHatch(82, 150, 88, 112, 18);
    drawHandLetteredLaRengaLogo(ctx, 128, 198, 0.36);

    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(80, 158);
    ctx.lineTo(44, 84);
    ctx.moveTo(176, 158);
    ctx.lineTo(212, 80);
    ctx.stroke();

    ctx.fillStyle = '#e5dac7';
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(92, 68);
    ctx.lineTo(164, 68);
    ctx.lineTo(154, 142);
    ctx.lineTo(128, 154);
    ctx.lineTo(102, 142);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(113, 105, 9.5, 11.5, 0, 0, Math.PI * 2);
    ctx.ellipse(143, 105, 9.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createFallbackFlagTexture(
  phrase: string,
  subtext: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5a5043';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#090706';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#090706';
  ctx.font = 'bold 42px "Germania One", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(phrase, 256, 108);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtext, 256, 168);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Hand-illustrated Night Beach Sand texture (Playa de Necochea) with ink sand ripples & pebbles
 */
function createBeachSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#261e15';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#382c1e';
  ctx.lineWidth = 2.5;
  for (let y = 16; y < 512; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.quadraticCurveTo(x + 32, y + (x % 128 === 0 ? 7 : -7), x + 64, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = '#17120c';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 8 + Math.random() * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Hand-illustrated Ocean Water texture (El Mar a la Izquierda) with deep teal/turquoise & golden wave lines
 */
function createIllustratedOceanTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07222b';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 20; y < 512; y += 32) {
    ctx.strokeStyle = y % 64 === 0 ? '#155e75' : '#0d3b49';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 64) {
      if (x === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(x - 32, y - 12, x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = y % 96 === 0 ? 'rgba(94, 234, 212, 0.45)' : 'rgba(217, 119, 6, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(20, y + 6);
    ctx.lineTo(480, y + 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLegendaryGuestTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 384);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Boots & leather pants
  ctx.fillStyle = '#141110';
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 7;
  ctx.fillRect(88, 255, 26, 112);
  ctx.strokeRect(88, 255, 26, 112);
  ctx.fillRect(142, 255, 26, 112);
  ctx.strokeRect(142, 255, 26, 112);

  // Classic rocker leather jacket
  ctx.fillStyle = '#1c1816';
  ctx.beginPath();
  ctx.moveTo(68, 138);
  ctx.lineTo(188, 138);
  ctx.lineTo(172, 264);
  ctx.lineTo(84, 264);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Silver lapels & chain
  ctx.strokeStyle = '#d6c9b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(106, 142);
  ctx.lineTo(128, 196);
  ctx.lineTo(150, 142);
  ctx.stroke();

  // Long dark mane + Rocker Top Hat ("Galera del Carpo")
  ctx.fillStyle = '#0f0c0b';
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 106, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face + Dark Sunglasses
  ctx.fillStyle = '#dfc8b2';
  ctx.beginPath();
  ctx.moveTo(98, 76);
  ctx.lineTo(158, 76);
  ctx.lineTo(150, 138);
  ctx.lineTo(128, 148);
  ctx.lineTo(106, 138);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sunglasses
  ctx.fillStyle = '#090707';
  ctx.fillRect(102, 92, 22, 14);
  ctx.fillRect(132, 92, 22, 14);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(102, 92, 22, 14);
  ctx.strokeRect(132, 92, 22, 14);

  // Rocker Top Hat
  ctx.fillStyle = '#181311';
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 6;
  ctx.fillRect(82, 66, 92, 12);
  ctx.strokeRect(82, 66, 92, 12);
  ctx.fillRect(96, 26, 64, 42);
  ctx.strokeRect(96, 26, 64, 42);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(98, 56, 60, 8);

  // Flying V Electric Guitar in Amber & Crimson
  ctx.save();
  ctx.translate(128, 218);
  ctx.rotate(-0.32);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-64, -22);
  ctx.lineTo(12, 0);
  ctx.lineTo(-64, 34);
  ctx.lineTo(-36, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Guitar neck
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(8, -6, 88, 11);
  ctx.strokeRect(8, -6, 88, 11);
  ctx.restore();

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export const BanqueteStage3D: React.FC<BanqueteStage3DProps> = ({
  setlist,
  activeSong,
  cameraPreset,
  flareActive,
  enabledUnlockables = [],
  activeGuestAssetUrl = ASSET_CARPO_01,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const songCountRef = useRef<number>(setlist.length);
  const activeSongRef = useRef<LaRengaSong | null>(activeSong);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const flareActiveRef = useRef<boolean>(flareActive);
  const enabledUnlockablesRef = useRef<StageUnlockableId[]>(enabledUnlockables);
  const guestMeshRef = useRef<THREE.Mesh | null>(null);
  const maxAnisoRef = useRef<number>(1);
  const userInteractingRef = useRef<boolean>(false);
  const [hoveredNecocheaPoster, setHoveredNecocheaPoster] =
    React.useState<boolean>(false);

  useEffect(() => {
    songCountRef.current = setlist.length;
  }, [setlist.length]);

  useEffect(() => {
    activeSongRef.current = activeSong;
  }, [activeSong]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    userInteractingRef.current = false;
  }, [cameraPreset]);

  useEffect(() => {
    flareActiveRef.current = flareActive;
  }, [flareActive]);

  useEffect(() => {
    enabledUnlockablesRef.current = enabledUnlockables;
  }, [enabledUnlockables]);

  useEffect(() => {
    if (!guestMeshRef.current) return;
    loadGuestCutoutTexture(maxAnisoRef.current, activeGuestAssetUrl)
      .then((tex) => {
        if (guestMeshRef.current) {
          const mat = guestMeshRef.current.material as THREE.MeshStandardMaterial;
          mat.map = tex;
          mat.needsUpdate = true;
        }
      })
      .catch(() => {
        // Keep current texture if load fails
      });
  }, [activeGuestAssetUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAnisotropy;

    // Coastal Night Sky in Necochea
    const scene = new THREE.Scene();
    const skyHex = 0x08131a;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, 0.0105);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.5,
      260
    );
    camera.position.set(0, 11.2, 26.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 82;
    controls.target.set(0, 4.5, -6);

    controls.addEventListener('start', () => {
      userInteractingRef.current = true;
    });

    // Lighting Rig (Warm stage light + Cool Atlantic Ocean moonlight from the left!)
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x261e15, 0.9);
    scene.add(hemiLight);

    const stageSpotLight = new THREE.DirectionalLight(0xffb066, 2.9);
    stageSpotLight.position.set(6, 22, 12);
    stageSpotLight.castShadow = !isSoftwareGl;
    stageSpotLight.shadow.mapSize.set(1024, 1024);
    stageSpotLight.shadow.camera.left = -28;
    stageSpotLight.shadow.camera.right = 28;
    stageSpotLight.shadow.camera.top = 28;
    stageSpotLight.shadow.camera.bottom = -28;
    stageSpotLight.shadow.bias = -0.0005;
    stageSpotLight.shadow.normalBias = 0.02;
    scene.add(stageSpotLight);

    // Moonlight over the sea on the left (-X)
    const seaMoonLight = new THREE.PointLight(0x2dd4bf, 22, 60, 1.2);
    seaMoonLight.position.set(-28, 16, -8);
    scene.add(seaMoonLight);

    const rimLight = new THREE.PointLight(0xe11d48, 20, 36, 1.5);
    rimLight.position.set(0, 9.5, -13.5);
    scene.add(rimLight);

    const crowdFlareLight = new THREE.PointLight(0xff2a00, 9, 28, 1.4);
    crowdFlareLight.position.set(0, 4.2, 6);
    scene.add(crowdFlareLight);

    // ============================================================================
    // 1. BEACH SAND TERRAIN (Playa de Necochea en el centro y derecha, extendida hacia atrás)
    // ============================================================================
    const sandTex = createBeachSandTexture(maxAnisotropy);
    const sandMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.9,
      metalness: 0.04,
    });
    const beachMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 210), sandMat);
    beachMesh.rotation.x = -Math.PI / 2;
    beachMesh.position.set(47.5, 0, 20);
    beachMesh.receiveShadow = true;
    scene.add(beachMesh);

    const wetSandMat = new THREE.MeshStandardMaterial({
      color: 0x161c1d,
      roughness: 0.25,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const wetShoreMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 210), wetSandMat);
    wetShoreMesh.rotation.x = -Math.PI / 2;
    wetShoreMesh.position.set(-17.2, 0.015, 20);
    scene.add(wetShoreMesh);

    // ============================================================================
    // 2. EL MAR A LA IZQUIERDA (x < -17.5, con olas animadas y espuma ilustrada)
    // ============================================================================
    const oceanTex = createIllustratedOceanTexture(maxAnisotropy);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: oceanTex,
      roughness: 0.22,
      metalness: 0.55,
    });
    const oceanGeo = new THREE.PlaneGeometry(80, 210, 28, 42);
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(-57.5, 0.02, 20);
    scene.add(oceanMesh);

    const foamMat = new THREE.MeshBasicMaterial({
      color: 0x99f6e4,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const foamRibbon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 210, 4, 48), foamMat);
    foamRibbon.rotation.x = -Math.PI / 2;
    foamRibbon.position.set(-17.6, 0.04, 20);
    scene.add(foamRibbon);

    const waveCrestTex = createDontStarveCutoutTexture('wave_crest', maxAnisotropy);
    const makeCutoutMesh = (
      tex: THREE.CanvasTexture,
      width: number,
      height: number,
      alphaCutoff = 0.35
    ) => {
      const geo = new THREE.PlaneGeometry(width, height);
      geo.translate(0, height / 2, 0);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: alphaCutoff,
        side: THREE.DoubleSide,
        roughness: 0.78,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      return mesh;
    };

    // 18 Hand-Illustrated Ocean Waves across 3 depth lines on the Left Sea (using Capa_12..Capa_18)
    const waveCrestMeshes: { mesh: THREE.Mesh; baseX: number; phase: number; waveVariant: number }[] = [];
    const waveLocations: [number, number][] = [
      // Shoreline breakers (closest to beach at x ~ -19 to -20)
      [-19.2, -22],
      [-19.8, -14],
      [-19.0, -6],
      [-19.6, 2],
      [-19.3, 10],
      [-19.9, 18],
      [-19.4, 26],
      // Mid-sea rolling waves (x ~ -24 to -26)
      [-24.2, -25],
      [-25.0, -15],
      [-23.8, -5],
      [-25.6, 5],
      [-24.4, 15],
      [-25.9, 24],
      // Deep ocean swells under the moonlight (x ~ -30 to -33)
      [-30.6, -20],
      [-32.2, -9],
      [-30.0, 1],
      [-32.8, 12],
      [-31.2, 22],
    ];
    waveLocations.forEach(([wx, wz], idx) => {
      const wMesh = makeCutoutMesh(waveCrestTex, 4.85, 2.25, 0.2);
      const scale = 0.88 + (idx % 4) * 0.12;
      wMesh.scale.set(scale, scale, scale);
      wMesh.position.set(wx, 0, wz);
      // Slight angle facing the viewer and the shoreline
      wMesh.rotation.y = 0.18 + (idx % 3) * 0.06;
      scene.add(wMesh);
      waveCrestMeshes.push({
        mesh: wMesh,
        baseX: wx,
        phase: idx * 0.75,
        waveVariant: idx % 7,
      });
    });

    // Hand-illustrated Moon (Luna_623e8d94.png) + Soft Golden-Yellow Glowing Halo
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const glowCtx = glowCanvas.getContext('2d')!;
    const glowGrad = glowCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    glowGrad.addColorStop(0.0, 'rgba(254, 240, 138, 0.92)');
    glowGrad.addColorStop(0.32, 'rgba(253, 224, 71, 0.48)');
    glowGrad.addColorStop(0.68, 'rgba(56, 189, 248, 0.14)');
    glowGrad.addColorStop(1.0, 'rgba(8, 19, 26, 0.0)');
    glowCtx.fillStyle = glowGrad;
    glowCtx.fillRect(0, 0, 256, 256);
    const moonGlowTex = new THREE.CanvasTexture(glowCanvas);
    moonGlowTex.colorSpace = THREE.SRGBColorSpace;

    const moonGroup = new THREE.Group();
    moonGroup.position.set(-21, 17.5, -34);
    moonGroup.lookAt(0, 4, 10);

    const moonHaloMat = new THREE.MeshBasicMaterial({
      map: moonGlowTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const moonHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(23, 23), moonHaloMat);
    moonHaloMesh.position.set(0, 0, -0.4);
    moonGroup.add(moonHaloMesh);

    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.72,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 10.5), moonMat);
    moonGroup.add(moonMesh);
    scene.add(moonGroup);

    loadMoonCutoutTexture(maxAnisotropy)
      .then((moonTex) => {
        moonMat.map = moonTex;
        moonMat.emissiveMap = moonTex;
        moonMat.needsUpdate = true;
      })
      .catch(() => {
        // Keep glowing disc fallback if image fails
      });

    // ============================================================================
    // 2B. STARRY NIGHT SKY OVER NECOCHEA (Twinkling fine starfield + 4-point illustrated stars)
    // ============================================================================
    const createStarSpriteTexture = (withCrossRays: boolean): THREE.CanvasTexture => {
      const size = withCrossRays ? 128 : 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const half = size / 2;

      ctx.clearRect(0, 0, size, size);

      // Soft outer halo
      const halo = ctx.createRadialGradient(half, half, 0, half, half, half * 0.92);
      halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      halo.addColorStop(0.22, 'rgba(255, 252, 232, 0.85)');
      halo.addColorStop(0.55, 'rgba(186, 230, 253, 0.24)');
      halo.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);

      if (withCrossRays) {
        // Hand-illustrated 4-point sparkle star rays
        ctx.save();
        ctx.translate(half, half);
        ctx.fillStyle = 'rgba(255, 253, 240, 0.95)';
        const drawSpike = (length: number, thickness: number, angle: number) => {
          ctx.save();
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(0, -length);
          ctx.quadraticCurveTo(thickness, -thickness, length, 0);
          ctx.quadraticCurveTo(thickness, thickness, 0, length);
          ctx.quadraticCurveTo(-thickness, thickness, -length, 0);
          ctx.quadraticCurveTo(-thickness, -thickness, 0, -length);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };
        drawSpike(half * 0.92, half * 0.085, 0);
        drawSpike(half * 0.48, half * 0.06, Math.PI / 4);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    };

    const starDotTex = createStarSpriteTexture(false);
    const starSparkleTex = createStarSpriteTexture(true);

    // Deterministic pseudo-random generator for stable constellations
    let starSeed = 19880711;
    const nextStarRand = () => {
      starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
      return starSeed / 4294967296;
    };

    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#fef9c3'), // warm parchment starlight
      new THREE.Color('#bae6fd'), // cool Atlantic night blue
      new THREE.Color('#fde68a'), // golden amber star
      new THREE.Color('#e0f2fe'), // pale ice white
    ];

    const skyStarsGroup = new THREE.Group();
    const starPixelRatio = renderer.getPixelRatio();

    const makeTwinkleStarMaterial = (spriteTex: THREE.CanvasTexture, maxPointSize: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: starPixelRatio },
          uSprite: { value: spriteTex },
          uMaxSize: { value: maxPointSize },
        },
        vertexShader: `
          attribute float aSize;
          attribute float aPhase;
          attribute float aSpeed;
          attribute vec3 aColor;
          uniform float uTime;
          uniform float uPixelRatio;
          uniform float uMaxSize;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            float twinkle = 0.58 + 0.42 * sin(uTime * aSpeed + aPhase);
            vAlpha = 0.45 + 0.55 * twinkle;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float distScale = 160.0 / max(1.0, -mvPosition.z);
            gl_PointSize = clamp(aSize * (0.82 + 0.28 * twinkle) * uPixelRatio * distScale, 1.5 * uPixelRatio, uMaxSize * uPixelRatio);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform sampler2D uSprite;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vec4 tex = texture2D(uSprite, gl_PointCoord);
            float alpha = tex.a * vAlpha;
            if (alpha < 0.02) discard;
            gl_FragColor = vec4(vColor * tex.rgb, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });

    // Layer 1: 950 fine stars across the upper sky dome + subtle diagonal Milky Way ribbon
    const FINE_STAR_COUNT = 950;
    const finePositions = new Float32Array(FINE_STAR_COUNT * 3);
    const fineColors = new Float32Array(FINE_STAR_COUNT * 3);
    const fineSizes = new Float32Array(FINE_STAR_COUNT);
    const finePhases = new Float32Array(FINE_STAR_COUNT);
    const fineSpeeds = new Float32Array(FINE_STAR_COUNT);

    for (let i = 0; i < FINE_STAR_COUNT; i++) {
      const isMilkyWay = i < 280;
      const radius = 152 + nextStarRand() * 22;
      let azimuth: number;
      let elevation: number;

      if (isMilkyWay) {
        // Gentle diagonal star band arching over the stage and sea
        const t = nextStarRand() * Math.PI * 1.45 - Math.PI * 0.72;
        azimuth = -Math.PI * 0.65 + t + (nextStarRand() - 0.5) * 0.34;
        const bandElev = 0.24 + Math.cos(t * 0.85) * 0.62;
        elevation = THREE.MathUtils.clamp(
          bandElev + (nextStarRand() - 0.5) * 0.22,
          0.08,
          Math.PI * 0.48
        );
      } else {
        azimuth = nextStarRand() * Math.PI * 2;
        // Bias slightly toward visible mid-sky so plenty of stars frame the stage & moon
        elevation = 0.06 + Math.pow(nextStarRand(), 1.25) * (Math.PI * 0.44);
      }

      const cosElev = Math.cos(elevation);
      finePositions[i * 3] = Math.cos(azimuth) * cosElev * radius;
      finePositions[i * 3 + 1] = Math.sin(elevation) * radius;
      finePositions[i * 3 + 2] = Math.sin(azimuth) * cosElev * radius;

      const c = starPalette[Math.floor(nextStarRand() * starPalette.length)];
      const brightness = isMilkyWay ? 0.65 + nextStarRand() * 0.35 : 0.72 + nextStarRand() * 0.28;
      fineColors[i * 3] = c.r * brightness;
      fineColors[i * 3 + 1] = c.g * brightness;
      fineColors[i * 3 + 2] = c.b * brightness;

      fineSizes[i] = isMilkyWay ? 1.7 + nextStarRand() * 2.1 : 1.9 + nextStarRand() * 2.6;
      finePhases[i] = nextStarRand() * Math.PI * 2;
      fineSpeeds[i] = 1.0 + nextStarRand() * 2.4;
    }

    const fineStarsGeo = new THREE.BufferGeometry();
    fineStarsGeo.setAttribute('position', new THREE.BufferAttribute(finePositions, 3));
    fineStarsGeo.setAttribute('aColor', new THREE.BufferAttribute(fineColors, 3));
    fineStarsGeo.setAttribute('aSize', new THREE.BufferAttribute(fineSizes, 1));
    fineStarsGeo.setAttribute('aPhase', new THREE.BufferAttribute(finePhases, 1));
    fineStarsGeo.setAttribute('aSpeed', new THREE.BufferAttribute(fineSpeeds, 1));

    const starFieldMat = makeTwinkleStarMaterial(starDotTex, 7.5);
    const fineStarsPoints = new THREE.Points(fineStarsGeo, starFieldMat);
    fineStarsPoints.frustumCulled = false;
    skyStarsGroup.add(fineStarsPoints);

    // Layer 2: 185 brighter hand-illustrated 4-point twinkling stars (including Cruz del Sur!)
    const CRUZ_DEL_SUR: [number, number, number][] = [
      // [azimuthRad, elevationRad, size] high above the right-center horizon behind the stage
      [-1.12, 0.44, 11.0], // Acrux
      [-1.16, 0.56, 10.2], // Gacrux
      [-1.23, 0.50, 9.6], // Mimosa
      [-1.06, 0.51, 8.8], // Imai
      [-1.10, 0.48, 6.8], // Ginan (la quinta estrella de la Cruz del Sur)
    ];
    const BRIGHT_STAR_COUNT = 180 + CRUZ_DEL_SUR.length;
    const brightPositions = new Float32Array(BRIGHT_STAR_COUNT * 3);
    const brightColors = new Float32Array(BRIGHT_STAR_COUNT * 3);
    const brightSizes = new Float32Array(BRIGHT_STAR_COUNT);
    const brightPhases = new Float32Array(BRIGHT_STAR_COUNT);
    const brightSpeeds = new Float32Array(BRIGHT_STAR_COUNT);

    for (let i = 0; i < BRIGHT_STAR_COUNT; i++) {
      const radius = 156 + nextStarRand() * 14;
      let azimuth: number;
      let elevation: number;
      let starSize: number;

      if (i < CRUZ_DEL_SUR.length) {
        [azimuth, elevation, starSize] = CRUZ_DEL_SUR[i];
      } else {
        azimuth = nextStarRand() * Math.PI * 2;
        elevation = 0.08 + Math.pow(nextStarRand(), 1.15) * (Math.PI * 0.41);
        starSize = 5.2 + nextStarRand() * 5.2;
      }

      const cosElev = Math.cos(elevation);
      brightPositions[i * 3] = Math.cos(azimuth) * cosElev * radius;
      brightPositions[i * 3 + 1] = Math.sin(elevation) * radius;
      brightPositions[i * 3 + 2] = Math.sin(azimuth) * cosElev * radius;

      const c =
        i < CRUZ_DEL_SUR.length
          ? new THREE.Color(i === 1 ? '#fde68a' : '#e0f2fe')
          : starPalette[Math.floor(nextStarRand() * starPalette.length)];
      brightColors[i * 3] = c.r;
      brightColors[i * 3 + 1] = c.g;
      brightColors[i * 3 + 2] = c.b;

      brightSizes[i] = starSize;
      brightPhases[i] = nextStarRand() * Math.PI * 2;
      brightSpeeds[i] = 1.4 + nextStarRand() * 2.8;
    }

    const brightStarsGeo = new THREE.BufferGeometry();
    brightStarsGeo.setAttribute('position', new THREE.BufferAttribute(brightPositions, 3));
    brightStarsGeo.setAttribute('aColor', new THREE.BufferAttribute(brightColors, 3));
    brightStarsGeo.setAttribute('aSize', new THREE.BufferAttribute(brightSizes, 1));
    brightStarsGeo.setAttribute('aPhase', new THREE.BufferAttribute(brightPhases, 1));
    brightStarsGeo.setAttribute('aSpeed', new THREE.BufferAttribute(brightSpeeds, 1));

    const brightStarsMat = makeTwinkleStarMaterial(starSparkleTex, 15.0);
    const brightStarsPoints = new THREE.Points(brightStarsGeo, brightStarsMat);
    brightStarsPoints.frustumCulled = false;
    skyStarsGroup.add(brightStarsPoints);

    scene.add(skyStarsGroup);

    const pogoRingGeo = new THREE.RingGeometry(4.8, 5.25, 48);
    const pogoRingMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pogoRing = new THREE.Mesh(pogoRingGeo, pogoRingMat);
    pogoRing.rotation.x = -Math.PI / 2;
    pogoRing.position.set(0, 0.03, 2.5);
    scene.add(pogoRing);

    // ============================================================================
    // 3. STAGE GROUP ("El Escenario en la Playa" con los assets de stage_01)
    // ============================================================================
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0, -11);

    // Hand-illustrated wooden plank texture covering the entire stage floor & deck
    const woodFloorCanvas = document.createElement('canvas');
    woodFloorCanvas.width = 512;
    woodFloorCanvas.height = 512;
    const wCtx = woodFloorCanvas.getContext('2d')!;
    wCtx.fillStyle = '#3d2b1f';
    wCtx.fillRect(0, 0, 512, 512);
    const plankCount = 10;
    const plankH = 512 / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const py = p * plankH;
      wCtx.fillStyle = p % 2 === 0 ? '#473325' : '#38271c';
      wCtx.fillRect(0, py, 512, plankH);
      // Wood grain lines
      wCtx.strokeStyle = 'rgba(20, 13, 9, 0.55)';
      wCtx.lineWidth = 2;
      for (let g = 1; g <= 3; g++) {
        wCtx.beginPath();
        wCtx.moveTo(0, py + (plankH * g) / 4);
        wCtx.bezierCurveTo(
          160,
          py + (plankH * g) / 4 + (p % 2 === 0 ? 4 : -4),
          350,
          py + (plankH * g) / 4 + (p % 2 === 0 ? -4 : 4),
          512,
          py + (plankH * g) / 4
        );
        wCtx.stroke();
      }
      // Thick Don't Starve ink seam between planks
      wCtx.strokeStyle = '#0b0806';
      wCtx.lineWidth = 4;
      wCtx.beginPath();
      wCtx.moveTo(0, py);
      wCtx.lineTo(512, py);
      wCtx.stroke();
      // Vertical plank joints & nail dots
      const jointX = ((p * 173) % 380) + 60;
      wCtx.beginPath();
      wCtx.moveTo(jointX, py);
      wCtx.lineTo(jointX, py + plankH);
      wCtx.stroke();
    }
    const woodPlankFloorTex = new THREE.CanvasTexture(woodFloorCanvas);
    woodPlankFloorTex.colorSpace = THREE.SRGBColorSpace;
    woodPlankFloorTex.wrapS = THREE.RepeatWrapping;
    woodPlankFloorTex.wrapT = THREE.RepeatWrapping;
    woodPlankFloorTex.repeat.set(4, 2);
    woodPlankFloorTex.anisotropy = maxAnisotropy;

    const darkWoodMat = new THREE.MeshStandardMaterial({
      map: woodPlankFloorTex,
      color: 0xd6b896,
      roughness: 0.86,
      metalness: 0.06,
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x2b2623,
      roughness: 0.42,
      metalness: 0.72,
    });
    const crimsonEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
    });

    // Base 3D Stage Platform for depth & shadows (bigger & significantly taller so musicians stand clearly above the entire crowd!)
    const STAGE_HEIGHT = 3.45;
    const stageDeck3D = new THREE.Mesh(
      new THREE.BoxGeometry(27.8, STAGE_HEIGHT, 11.2),
      darkWoodMat
    );
    stageDeck3D.position.set(0, STAGE_HEIGHT / 2, 0);
    stageDeck3D.castShadow = true;
    stageDeck3D.receiveShadow = true;
    stageGroup.add(stageDeck3D);

    // 2.5D Illustrated Wooden Stage Planks (from stage_01.png) laid HORIZONTALLY across the ENTIRE stage floor
    const fallbackCutoutTex = createDontStarveCutoutTexture('fan_a', maxAnisotropy);
    const stageFloorPlankMeshes: THREE.Mesh[] = [];
    const plankFloorMat = new THREE.MeshStandardMaterial({
      map: woodPlankFloorTex,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    [-3.65, 0, 3.65].forEach((pz, idx) => {
      const floorStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(27.8, 3.92),
        plankFloorMat
      );
      floorStrip.rotation.x = -Math.PI / 2;
      floorStrip.position.set(0, STAGE_HEIGHT + 0.008 + idx * 0.002, pz);
      floorStrip.receiveShadow = true;
      stageGroup.add(floorStrip);
      stageFloorPlankMeshes.push(floorStrip);
    });

    // 2.5D Illustrated Steel Truss Arch + Hanging Line-Arrays & Spotlights (scaled up & elevated with the grander stage)
    const trussArchFrontMesh = makeCutoutMesh(fallbackCutoutTex, 31.2, 18.2, 0.25);
    trussArchFrontMesh.position.set(0, 0.55, -2.1);
    stageGroup.add(trussArchFrontMesh);

    const trussArchBackMesh = makeCutoutMesh(fallbackCutoutTex, 29.8, 17.5, 0.25);
    trussArchBackMesh.position.set(0, 0.55, -4.65);
    stageGroup.add(trussArchBackMesh);

    // 2.5D Illustrated Weathered Cloth Backdrop Banner ("La Renga" Star Telón, larger & elevated)
    const laRengaBackdropMesh = makeCutoutMesh(fallbackCutoutTex, 19.2, 11.8, 0.25);
    laRengaBackdropMesh.position.set(0, STAGE_HEIGHT + 0.35, -4.35);
    stageGroup.add(laRengaBackdropMesh);

    // 2.5D Illustrated Marshall Amplifier Stacks flanking the outer back corners of the stage
    const marshallLeftMesh = makeCutoutMesh(fallbackCutoutTex, 5.8, 5.45, 0.25);
    marshallLeftMesh.position.set(-11.45, STAGE_HEIGHT, -2.35);
    marshallLeftMesh.rotation.y = 0.26;
    stageGroup.add(marshallLeftMesh);

    const marshallRightMesh = makeCutoutMesh(fallbackCutoutTex, 5.8, 5.45, 0.25);
    marshallRightMesh.position.set(11.45, STAGE_HEIGHT, -2.35);
    marshallRightMesh.rotation.y = -0.26;
    stageGroup.add(marshallRightMesh);

    // 2.5D Illustrated Wedge Floor Monitors along the wider front edge of the stage
    const wedgeMonitorMeshes: THREE.Mesh[] = [];
    [-8.2, -4.1, 0.0, 4.1, 8.2].forEach((wx) => {
      const wm = makeCutoutMesh(fallbackCutoutTex, 3.05, 1.6, 0.25);
      wm.position.set(wx, STAGE_HEIGHT, 4.55);
      stageGroup.add(wm);
      wedgeMonitorMeshes.push(wm);
    });

    // 2.5D Illustrated Microphone Stands (in front of Chizzo & Tete)
    const micStandChizzoMesh = makeCutoutMesh(fallbackCutoutTex, 1.58, 3.6, 0.25);
    micStandChizzoMesh.position.set(-2.4, STAGE_HEIGHT, 3.05);
    stageGroup.add(micStandChizzoMesh);

    const micStandTeteMesh = makeCutoutMesh(fallbackCutoutTex, 1.58, 3.6, 0.25);
    micStandTeteMesh.position.set(4.3, STAGE_HEIGHT, 3.05);
    stageGroup.add(micStandTeteMesh);

    // 2.5D Illustrated Spare Electric Guitars on Stands (from stage_01.png)
    const guitarsOnStandMesh = makeCutoutMesh(fallbackCutoutTex, 3.6, 4.4, 0.25);
    guitarsOnStandMesh.position.set(10.1, STAGE_HEIGHT, 1.35);
    guitarsOnStandMesh.rotation.y = -0.26;
    stageGroup.add(guitarsOnStandMesh);

    // 2.5D Illustrated Equipment Boxes & Coiled Cables (from stage_01.png)
    const cableBoxesLeftMesh = makeCutoutMesh(fallbackCutoutTex, 3.25, 2.15, 0.25);
    cableBoxesLeftMesh.position.set(-11.4, STAGE_HEIGHT, 2.85);
    stageGroup.add(cableBoxesLeftMesh);

    const cableBoxesRightMesh = makeCutoutMesh(fallbackCutoutTex, 3.25, 2.15, 0.25);
    cableBoxesRightMesh.position.set(11.4, STAGE_HEIGHT, 2.85);
    stageGroup.add(cableBoxesRightMesh);

    // 2.5D Illustrated Metal Crowd Control Barriers ("La Valla" spanning the wider stage front)
    const vallaBarrierMeshes: THREE.Mesh[] = [];
    [-12.0, -8.0, -4.0, 0, 4.0, 8.0, 12.0].forEach((vx) => {
      const vm = makeCutoutMesh(fallbackCutoutTex, 4.3, 2.35, 0.25);
      vm.position.set(vx, 0, 7.05);
      stageGroup.add(vm);
      vallaBarrierMeshes.push(vm);
    });

    // ============================================================================
    // 4. SIDE SCREENS SHOWING THE ATTACHED NECOCHEA POSTER (/assets/aistudio/image_26d06c56.png)
    // ============================================================================
    const sideScreenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });

    const necocheaImg = new Image();
    necocheaImg.crossOrigin = 'anonymous';
    necocheaImg.onload = () => {
      const screenTex = new THREE.Texture(necocheaImg);
      screenTex.colorSpace = THREE.SRGBColorSpace;
      screenTex.anisotropy = maxAnisotropy;
      screenTex.needsUpdate = true;
      sideScreenMat.map = screenTex;
      sideScreenMat.emissiveMap = screenTex;
      sideScreenMat.needsUpdate = true;
    };
    necocheaImg.src = NECOCHEA_SCREEN_URL;

    const necocheaPosterTargets: THREE.Object3D[] = [];

    [-17.8, 17.8].forEach((sx) => {
      const screenFrameGroup = new THREE.Group();
      screenFrameGroup.position.set(sx, 7.9, 0.65);
      screenFrameGroup.rotation.y = sx < 0 ? 0.24 : -0.24;

      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(6.6, 5.9, 0.3),
        brushedSteelMat
      );
      backing.position.set(0, 0, -0.17);
      backing.castShadow = true;
      screenFrameGroup.add(backing);
      necocheaPosterTargets.push(backing);

      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 5.5),
        sideScreenMat
      );
      screenFrameGroup.add(screenMesh);
      necocheaPosterTargets.push(screenMesh);

      [-2.8, 2.8].forEach((lx) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.18, 7.9, 8),
          brushedSteelMat
        );
        leg.position.set(lx, -3.95, -0.17);
        screenFrameGroup.add(leg);
      });

      stageGroup.add(screenFrameGroup);
    });

    // ============================================================================
    // 4B. 4 CHOPPER MOTORCYCLES PARKED UP ON THE BACK OF THE STAGE (Flanking Tanque & Backdrop!)
    // ============================================================================
    const motoPositions: { x: number; z: number; ry: number; flipX: boolean }[] = [
      // Left backline on stage (facing center-right toward Tanque)
      { x: -5.55, z: -3.25, ry: 0.22, flipX: false },
      { x: -8.95, z: -1.75, ry: 0.34, flipX: false },
      // Right backline on stage (facing center-left toward Tanque)
      { x: 5.55, z: -3.25, ry: -0.22, flipX: true },
      { x: 8.95, z: -1.75, ry: -0.34, flipX: false },
    ];
    const motorcycleMeshes: THREE.Mesh[] = motoPositions.map(({ x, z, ry, flipX }) => {
      const mMesh = makeCutoutMesh(fallbackCutoutTex, 4.05, 2.75, 0.22);
      mMesh.position.set(x, STAGE_HEIGHT, z);
      mMesh.rotation.y = ry;
      if (flipX) {
        mMesh.scale.x = -1;
      }
      stageGroup.add(mMesh);
      return mMesh;
    });

    // Warm amber backline lights illuminating the 4 motorcycles on the rear of the stage
    [-6.8, 6.8].forEach((mx) => {
      const motoLight = new THREE.PointLight(0xffa048, 10, 14, 1.4);
      motoLight.position.set(mx, STAGE_HEIGHT + 2.6, -1.2);
      stageGroup.add(motoLight);
    });

    loadMotorcycleCutoutTextures(maxAnisotropy)
      .then((motoTextures) => {
        motorcycleMeshes.forEach((mMesh, idx) => {
          const tex = motoTextures[idx % motoTextures.length];
          if (tex) {
            const mat = mMesh.material as THREE.MeshStandardMaterial;
            mat.map = tex;
            mat.needsUpdate = true;
          }
        });
      })
      .catch(() => {
        // Fallback stays if image fails
      });

    // ============================================================================
    // 5. TANQUE'S DRUM RISER + THE 4 UPLOADED MUSICIANS (Scaled up & raised for crisp visibility!)
    // ============================================================================
    const drumRiser = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.9, 0.85, 16),
      darkWoodMat
    );
    drumRiser.position.set(0, STAGE_HEIGHT + 0.425, -1.55);
    stageGroup.add(drumRiser);

    const chizzoFallbackTex = createDontStarveCutoutTexture('chizzo', maxAnisotropy);
    const teteFallbackTex = createDontStarveCutoutTexture('tete', maxAnisotropy);
    const tanqueFallbackTex = createDontStarveCutoutTexture('tanque', maxAnisotropy);

    // 1. Voz y Guitarra: CHIZZO (Front Center-Left)
    const chizzoMesh = makeCutoutMesh(chizzoFallbackTex, 4.0, 4.9);
    chizzoMesh.position.set(-3.35, STAGE_HEIGHT, 2.35);
    stageGroup.add(chizzoMesh);

    // 2. Bajo: TETE (Front Center-Right)
    const teteMesh = makeCutoutMesh(teteFallbackTex, 3.9, 4.8);
    teteMesh.position.set(3.45, STAGE_HEIGHT, 2.35);
    stageGroup.add(teteMesh);

    // 3. Batería: TANQUE con su propia batería "La Renga" (Center Drum Riser)
    const tanqueMesh = makeCutoutMesh(tanqueFallbackTex, 4.9, 5.45);
    tanqueMesh.position.set(0, STAGE_HEIGHT + 0.85, -1.05);
    stageGroup.add(tanqueMesh);

    // 4. Saxo y Armónica: MANU (Stage Left Flank)
    const manuMesh = makeCutoutMesh(chizzoFallbackTex, 3.4, 4.65);
    manuMesh.position.set(-6.85, STAGE_HEIGHT, 1.35);
    stageGroup.add(manuMesh);

    let bandSprites: BandCutoutTextures | null = null;
    loadBandCutoutTextures(maxAnisotropy)
      .then((loaded) => {
        bandSprites = loaded;
        (chizzoMesh.material as THREE.MeshStandardMaterial).map = loaded.chizzoSinging;
        (chizzoMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

        (teteMesh.material as THREE.MeshStandardMaterial).map = loaded.teteBass;
        (teteMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

        (tanqueMesh.material as THREE.MeshStandardMaterial).map = loaded.tanquePlaying;
        (tanqueMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

        (manuMesh.material as THREE.MeshStandardMaterial).map = loaded.manuSax;
        (manuMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
      })
      .catch(() => {
        // Fallback cutouts remain active if image load fails
      });

    // ============================================================================
    // 5B. UNLOCKABLE DECORATIVE STAGE REWARDS (Fire Columns, Huracán Lasers, Guest Legend, Golden Pyro)
    // ============================================================================
    // Reward 1: 6 Stage Fire Columns ("Lanzallamas de Valla & Escenario")
    const stageFireGroup = new THREE.Group();
    const fireColumnMeshes: { outer: THREE.Mesh; inner: THREE.Mesh; baseX: number; phase: number }[] = [];
    const outerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xff4500,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fireGeoOuter = new THREE.ConeGeometry(0.54, 2.95, 9);
    fireGeoOuter.translate(0, 1.475, 0);
    const fireGeoInner = new THREE.ConeGeometry(0.32, 2.05, 8);
    fireGeoInner.translate(0, 1.025, 0);

    [-9.8, -5.9, -2.0, 2.0, 5.9, 9.8].forEach((fx, idx) => {
      const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.24, 0.3, 8),
        brushedSteelMat
      );
      nozzle.position.set(fx, STAGE_HEIGHT + 0.08, 4.15);
      stageFireGroup.add(nozzle);

      const outer = new THREE.Mesh(fireGeoOuter, outerFlameMat);
      outer.position.set(fx, STAGE_HEIGHT + 0.16, 4.15);
      stageFireGroup.add(outer);

      const inner = new THREE.Mesh(fireGeoInner, innerFlameMat);
      inner.position.set(fx, STAGE_HEIGHT + 0.16, 4.15);
      stageFireGroup.add(inner);

      fireColumnMeshes.push({ outer, inner, baseX: fx, phase: idx * 1.15 });
    });
    const stageFireLight = new THREE.PointLight(0xff5500, 0, 28, 1.4);
    stageFireLight.position.set(0, STAGE_HEIGHT + 2.2, 4.4);
    stageFireGroup.add(stageFireLight);
    stageFireGroup.visible = false;
    stageGroup.add(stageFireGroup);

    // Reward 2: Stadium Volumetric Lasers ("Haces de Luz de Huracán") sweeping IN FRONT of the stage over the crowd
    const stadiumLasersGroup = new THREE.Group();
    const laserBeamMeshes: { mesh: THREE.Mesh; phase: number; baseX: number }[] = [];
    const laserGeo = new THREE.ConeGeometry(3.2, 28, 16, 1, true);
    laserGeo.translate(0, -14, 0);
    const laserLampGeo = new THREE.SphereGeometry(0.32, 10, 8);
    [-10.4, -6.2, -2.1, 2.1, 6.2, 10.4].forEach((lx, idx) => {
      const isAmber = idx % 2 === 0;
      const beamColor = isAmber ? 0xf59e0b : 0xef4444;
      const beamMat = new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(laserGeo, beamMat);
      beam.position.set(lx, 15.6, 4.2);
      // Negative rotation.x tilts a -Y cone FORWARD (+Z) out in front of the stage & over the audience
      beam.rotation.x = -0.64;
      beam.renderOrder = 3;
      stadiumLasersGroup.add(beam);

      const lampGlowMat = new THREE.MeshBasicMaterial({
        color: isAmber ? 0xfef08a : 0xfca5a5,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const lamp = new THREE.Mesh(laserLampGeo, lampGlowMat);
      lamp.position.set(lx, 15.6, 4.2);
      stadiumLasersGroup.add(lamp);

      laserBeamMeshes.push({ mesh: beam, phase: idx * 0.95, baseX: lx });
    });
    stadiumLasersGroup.visible = false;
    stageGroup.add(stadiumLasersGroup);

    // Reward 3: Legendary Guest Musician on Stage (Solo 1 en Escenario)
    const guestGroup = new THREE.Group();
    const guestTex = createLegendaryGuestTexture(maxAnisotropy);
    const guestMesh = makeCutoutMesh(guestTex, 3.9, 4.9, 0.22);
    guestMesh.position.set(6.95, STAGE_HEIGHT, 1.55);
    guestMeshRef.current = guestMesh;
    guestGroup.add(guestMesh);
    const guestSpotLight = new THREE.PointLight(0xfbbf24, 16, 14, 1.3);
    guestSpotLight.position.set(6.95, STAGE_HEIGHT + 3.4, 2.7);
    guestGroup.add(guestSpotLight);
    guestGroup.visible = false;
    stageGroup.add(guestGroup);

    loadGuestCutoutTexture(maxAnisotropy, activeGuestAssetUrl)
      .then((loadedGuestTex) => {
        const mat = guestMesh.material as THREE.MeshStandardMaterial;
        mat.map = loadedGuestTex;
        mat.needsUpdate = true;
      })
      .catch(() => {
        // Fallback procedural texture remains if load fails
      });

    // Reward 4: Golden Pyrotechnic Sparks ("Chispas Doradas del Banquete")
    const goldenPyroGroup = new THREE.Group();
    const PYRO_COUNT = 120;
    const pyroPositions = new Float32Array(PYRO_COUNT * 3);
    const pyroPhases = new Float32Array(PYRO_COUNT);
    const pyroEmitters = [-17.8, -8.8, 0, 8.8, 17.8];
    for (let p = 0; p < PYRO_COUNT; p++) {
      const emX = pyroEmitters[p % pyroEmitters.length];
      pyroPositions[p * 3] = emX + (Math.random() - 0.5) * 2.2;
      pyroPositions[p * 3 + 1] = 10.6 + Math.random() * 4.8;
      pyroPositions[p * 3 + 2] = 0.9 + (Math.random() - 0.5) * 1.4;
      pyroPhases[p] = Math.random() * Math.PI * 2;
    }
    const pyroGeo = new THREE.BufferGeometry();
    pyroGeo.setAttribute('position', new THREE.BufferAttribute(pyroPositions, 3));
    const pyroMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.36,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pyroPoints = new THREE.Points(pyroGeo, pyroMat);
    goldenPyroGroup.add(pyroPoints);
    goldenPyroGroup.visible = false;
    stageGroup.add(goldenPyroGroup);

    scene.add(stageGroup);

    // ============================================================================
    // 5C. COASTAL TREES (Capa_2..Capa_7) & DUNE BUSHES/GRASSES (Capa_8, 9, 11) ONLY ON RIGHT DUNES
    // ============================================================================
    const treeTex = createDontStarveCutoutTexture('tree', maxAnisotropy);
    const coastalTreeMeshes: { mesh: THREE.Mesh; variant: number; phase: number }[] = [];
    const rightBeachTreePositions: [number, number][] = [
      // Right-side coastal forest & dunes (Parque Miguel Lillo de Necochea, strictly x > 12)
      [20.5, -16],
      [23.5, -9],
      [20.8, -2],
      [24.0, 4],
      [19.5, 11],
      [17.2, 19],
      [24.5, 16],
      [26.5, -4],
      [25.2, -18],
      [18.8, -21],
      [14.5, -25],
      [20.5, -26],
      [22.0, 24],
    ];
    rightBeachTreePositions.forEach(([tx, tz], i) => {
      const tree = makeCutoutMesh(treeTex, 5.4, 7.4, 0.22);
      const s = 0.86 + (i % 4) * 0.14;
      tree.scale.set(s, s, s);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.22;
      scene.add(tree);
      coastalTreeMeshes.push({ mesh: tree, variant: i % 6, phase: i * 0.85 });
    });

    // Hand-Illustrated Dune Bushes & Beach Grasses strictly on the right-side dry sand dunes (zero in/near the sea!)
    const duneBushMeshes: { mesh: THREE.Mesh; variant: number; phase: number }[] = [];
    const duneBushPositions: [number, number][] = [
      [18.4, -12],
      [18.8, -6],
      [15.2, 1],
      [16.4, 7],
      [14.6, 14],
      [15.5, 21],
      [21.2, -12],
      [20.4, 2],
      [18.6, 15],
      [16.8, -3.2],
      [15.4, -13.5],
      [13.8, 23],
    ];
    duneBushPositions.forEach(([bx, bz], i) => {
      const bush = makeCutoutMesh(treeTex, 2.35, 2.05, 0.22);
      const s = 0.78 + (i % 3) * 0.16;
      bush.scale.set(s, s, s);
      bush.position.set(bx, 0, bz);
      bush.rotation.y = ((i % 5) - 2) * 0.18;
      scene.add(bush);
      duneBushMeshes.push({ mesh: bush, variant: i % 3, phase: i * 0.65 });
    });

    // Load all 17 hand-illustrated coastal assets (7 waves + 4 dune bushes + 6 coastal trees)
    loadCoastalEnvironmentTextures(maxAnisotropy)
      .then((envSprites) => {
        waveCrestMeshes.forEach((wc) => {
          const tex = envSprites.waves[wc.waveVariant % envSprites.waves.length];
          if (tex) {
            const mat = wc.mesh.material as THREE.MeshStandardMaterial;
            mat.map = tex;
            mat.needsUpdate = true;
          }
        });

        coastalTreeMeshes.forEach((ct) => {
          const tex = envSprites.trees[ct.variant % envSprites.trees.length];
          if (tex) {
            const mat = ct.mesh.material as THREE.MeshStandardMaterial;
            mat.map = tex;
            mat.needsUpdate = true;
          }
        });

        duneBushMeshes.forEach((db) => {
          const tex = envSprites.bushes[db.variant % envSprites.bushes.length];
          if (tex) {
            const mat = db.mesh.material as THREE.MeshStandardMaterial;
            mat.map = tex;
            mat.needsUpdate = true;
          }
        });
      })
      .catch(() => {
        // Fallback cutouts stay active if image load fails
      });

    // Beach Bonfires ("Fogones en la Playa")
    const barrelPositions = [
      [-11.8, -1.5],
      [12.4, -2.5],
      [-10.8, 9],
      [12.2, 8.5],
    ];
    barrelPositions.forEach(([bx, bz]) => {
      const barrelGroup = new THREE.Group();
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12),
        brushedSteelMat
      );
      drum.position.y = 0.7;
      drum.castShadow = true;
      const fireCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.9, 7),
        crimsonEmissiveMat
      );
      fireCore.position.y = 1.65;
      barrelGroup.add(drum);
      barrelGroup.add(fireCore);
      barrelGroup.position.set(bx, 0, bz);
      scene.add(barrelGroup);
    });

    // ============================================================================
    // 6. CROWD ("EL PÚBLICO") & TRAPOS FROM fans01, fans02, fans03 & stage_01
    // ============================================================================
    const initialFanTextures = [
      createDontStarveCutoutTexture('fan_a', maxAnisotropy),
      createDontStarveCutoutTexture('fan_b', maxAnisotropy),
      createDontStarveCutoutTexture('fan_c', maxAnisotropy),
    ];

    const flagConfigs = [
      { phrase: 'LA RENGA', sub: 'BANQUETE EN LA PLAYA', color: '#dc2626' },
      { phrase: 'EL BANQUETE', sub: 'DESPEDAZADO POR MIL PARTES', color: '#ea580c' },
      { phrase: 'LOS MISMOS', sub: 'DE SIEMPRE', color: '#14b8a6' },
      { phrase: 'ESTRELLAS', sub: 'TRIPA Y CORAZÓN', color: '#f59e0b' },
    ];
    const flagMaterials = flagConfigs.map((cfg) => {
      const tex = createFallbackFlagTexture(cfg.phrase, cfg.sub, cfg.color, maxAnisotropy);
      return new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.78,
      });
    });

    // 4 Illustrated Trapos hung along the wider front Valla (subdivided for subtle wind ripple)
    const vallaTrapoGeo = new THREE.PlaneGeometry(2.75, 2.2, 12, 8);
    vallaTrapoGeo.translate(0, 1.1, 0);
    const vallaTrapoBasePos = new Float32Array(
      (vallaTrapoGeo.attributes.position as THREE.BufferAttribute).array
    );
    const vallaTrapoMeshes: THREE.Mesh[] = [];
    [-9.2, -3.1, 3.1, 9.2].forEach((bx, idx) => {
      const trapoMesh = new THREE.Mesh(vallaTrapoGeo, flagMaterials[idx % flagMaterials.length]);
      trapoMesh.position.set(bx, 0.08, -3.82);
      scene.add(trapoMesh);
      vallaTrapoMeshes.push(trapoMesh);
    });

    // Load all stage props & the 4 illustrated trapos from stage_01_d698b7e4.png
    loadStageCutoutTextures(maxAnisotropy)
      .then((stageSprites) => {
        const applyTex = (mesh: THREE.Mesh, tex: THREE.CanvasTexture) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.map = tex;
          mat.needsUpdate = true;
        };

        stageFloorPlankMeshes.forEach((fm) => applyTex(fm, stageSprites.stageDeck));
        applyTex(trussArchFrontMesh, stageSprites.trussArch);
        applyTex(trussArchBackMesh, stageSprites.trussArch);
        applyTex(laRengaBackdropMesh, stageSprites.laRengaBackdrop);
        applyTex(marshallLeftMesh, stageSprites.marshallStacks);
        applyTex(marshallRightMesh, stageSprites.marshallStacks);
        applyTex(micStandChizzoMesh, stageSprites.micStand);
        applyTex(micStandTeteMesh, stageSprites.micStand);
        applyTex(guitarsOnStandMesh, stageSprites.guitarsOnStand);
        applyTex(cableBoxesLeftMesh, stageSprites.cableBoxes);
        applyTex(cableBoxesRightMesh, stageSprites.cableBoxes);

        wedgeMonitorMeshes.forEach((wm) => applyTex(wm, stageSprites.wedgeMonitors));
        vallaBarrierMeshes.forEach((vm) => applyTex(vm, stageSprites.vallaBarrier));

        // Update the 4 flag materials with the 4 hand-illustrated trapos from stage_01!
        const stageTrapos = [
          stageSprites.flagLaRenga,
          stageSprites.flagElBanquete,
          stageSprites.flagLosMismos,
          stageSprites.flagEstrellas,
        ];
        flagMaterials.forEach((mat, idx) => {
          mat.map = stageTrapos[idx % stageTrapos.length];
          mat.needsUpdate = true;
        });
      })
      .catch(() => {
        // Fallback props stay active if image fails
      });

    const MAX_AGENTS = 1120; // Doble de público: 1.120 fanáticos copando la playa de Necochea!
    const agents: CrowdAgent[] = [];

    // 20 Shared Materials for the 20 unique hand-illustrated fans (fans01..fans04 + caballito)
    const fanVariantMaterials: THREE.MeshStandardMaterial[] = Array.from(
      { length: 20 },
      (_, vIdx) =>
        new THREE.MeshStandardMaterial({
          map: initialFanTextures[vIdx % initialFanTextures.length],
          transparent: true,
          alphaTest: 0.25,
          side: THREE.DoubleSide,
          roughness: 0.78,
        })
    );

    // Audience cutouts scaled down by 3% for optimal human proportions relative to the taller stage and valla
    const standardFanGeo = new THREE.PlaneGeometry(2.57, 3.73);
    standardFanGeo.translate(0, 3.73 / 2, 0);
    const shoulderRiderFanGeo = new THREE.PlaneGeometry(2.96, 4.80);
    shoulderRiderFanGeo.translate(0, 4.80 / 2, 0);

    // 25 Materials for all 25 "Banderas de Palo" (15 illustrated + 10 Argentine province/city flags)
    const poleFlagMaterials: THREE.MeshStandardMaterial[] = Array.from({ length: 25 }, (_, idx) => {
      const fallbackTex = flagMaterials[idx % flagMaterials.length].map!;
      return new THREE.MeshStandardMaterial({
        map: fallbackTex,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.78,
      });
    });

    // 3 phase-staggered subdivided geometries (18x12) with origin (0,0,0) at the BOTTOM BASE OF THE WOODEN POLE
    // so each flag rotates left-to-right from the base of the stick while the cloth undulates in the wind!
    const poleFlagWaveGeos = [0, 1, 2].map(() => {
      const geo = new THREE.PlaneGeometry(3.44, 4.27, 18, 12);
      geo.translate(1.435, 2.135, 0);
      return {
        geo,
        basePos: new Float32Array((geo.attributes.position as THREE.BufferAttribute).array),
      };
    });

    let flagCarrierCounter = 0;

    // Pre-compute all 1,120 (ringIndex, slotInRing) spots stretched much deeper toward the back of the beach:
    // - 33 deep, spacious rings (34 fans per ring) extending all the way back across the Necochea sand!
    // - With 6 songs (~17 active fans), only 6 fans are at the valla (ringIndex = 0), widely spaced apart.
    const fansPerRing = 34;
    const crowdSlots: { ringIndex: number; slotInRing: number; priority: number }[] = [];
    for (let idx = 0; idx < MAX_AGENTS; idx++) {
      const rIdx = Math.floor(idx / fansPerRing);
      const sIdx = idx % fansPerRing;
      // Spread horizontal slots using a coprime stride (11, gcd(11, 34) = 1) so early arrivals are never clumped side-by-side
      const spreadSlot = (sIdx * 11) % fansPerRing;
      let priority = 0;

      if (rIdx === 0) {
        // Front valla row: only 6 early fans (every 6th slot) arrive for the initial 6-song setlist;
        // the other 28 valla slots pack in as the setlist grows from 10 to 36 songs.
        if (sIdx % 6 === 0) {
          priority = (sIdx / 6) * 2.4; // 6 fans in the first 17
        } else {
          priority = 36 + sIdx * 9.5;
        }
      } else if (rIdx >= 1 && rIdx <= 4) {
        // Mid-front rings: sparse early presence (~11 fans at 6 songs), filling out later
        if (sIdx % 12 === 0) {
          priority = 4 + rIdx * 3.1 + (sIdx / 12) * 3.2;
        } else {
          priority = 28 + rIdx * 20 + sIdx * 7.2;
        }
      } else {
        // Deeper beach rings stretch far toward the back as the Banquete grows toward 36 songs
        priority = 62 + rIdx * 17 + sIdx * 5.2;
      }

      crowdSlots.push({
        ringIndex: rIdx,
        slotInRing: spreadSlot,
        priority,
      });
    }
    crowdSlots.sort((a, b) => a.priority - b.priority);

    for (let i = 0; i < MAX_AGENTS; i++) {
      // Cycle across all 20 unique hand-illustrated fans from fans01, fans02, fans03, and fans04!
      const fanVariantIndex = i % 20;
      // Fan #0 (pibe a caballito) and Fan #16 (chica a caballito) are two people tall!
      const isShoulderRider = fanVariantIndex === 0 || fanVariantIndex === 16;
      const fanMesh = new THREE.Mesh(
        isShoulderRider ? shoulderRiderFanGeo : standardFanGeo,
        fanVariantMaterials[fanVariantIndex]
      );
      // Cast shadows on front/mid fans only to keep smooth 60fps with 1,120 crowd cutouts
      fanMesh.castShadow = i < 360;

      const spawnAngle = ((i / MAX_AGENTS) - 0.36) * Math.PI * 0.94;
      const spawnDist = 66 + (i % 18) * 2.4;
      const startX = Math.max(-14.5, Math.min(22.0, Math.sin(spawnAngle) * spawnDist));
      const startZ = Math.cos(spawnAngle) * spawnDist + 4;

      const assignedSlot = crowdSlots[i];
      const ringIndex = assignedSlot.ringIndex;
      const slotInRing = assignedSlot.slotInRing;
      const angleInRing =
        (slotInRing / fansPerRing) * Math.PI * 1.48 -
        Math.PI * 0.70 +
        (ringIndex % 2) * 0.042;
      // Wide, breathable backward depth spacing so the 1,120 fans stretch deep along the beach without clumping
      const radiusToStage = 2.65 + ringIndex * 1.28 + (Math.random() - 0.5) * 1.3;
      const targetX = Math.max(
        -14.4,
        Math.min(
          20.0,
          Math.sin(angleInRing) * (9.5 + ringIndex * 0.58) * 1.36 + (Math.random() - 0.5) * 1.35
        )
      );
      const targetZ =
        -3.25 + Math.cos(angleInRing * 0.5) * radiusToStage + ringIndex * 0.62;

      // Equip fans in the mid/back pogo with Banderas de Palo (all 25 designs clearly visible across the crowd)
      const hasFlag =
        i >= 24 &&
        ringIndex >= 1 &&
        i % 8 === 0 &&
        fanVariantIndex !== 8 &&
        fanVariantIndex !== 0 &&
        fanVariantIndex !== 16;
      let flagMesh: THREE.Mesh | undefined;

      if (hasFlag) {
        const poleFlagIdx = flagCarrierCounter % poleFlagMaterials.length;
        const sharedWaveGeo = poleFlagWaveGeos[flagCarrierCounter % poleFlagWaveGeos.length].geo;
        flagCarrierCounter++;

        flagMesh = new THREE.Mesh(sharedWaveGeo, poleFlagMaterials[poleFlagIdx]);
        // Position the base of the wooden pole (0,0,0) right at the fan's hands!
        flagMesh.position.set(0.427, 1.50, 0.08);
        flagMesh.castShadow = i < 360;
        fanMesh.add(flagMesh);
      }

      const baseScale = 0.93 + (i % 5) * 0.0485;
      const collisionRadius = (isShoulderRider ? 0.72 : 0.62) * baseScale;
      fanMesh.scale.set(baseScale, baseScale, baseScale);
      fanMesh.position.set(startX, 0, startZ);
      fanMesh.visible = i < 17;
      scene.add(fanMesh);

      agents.push({
        mesh: fanMesh,
        fanVariantIndex,
        startX,
        startZ,
        targetX,
        targetZ,
        posX: i < 17 ? targetX : startX,
        posZ: i < 17 ? targetZ : startZ,
        radius: collisionRadius,
        progress: i < 17 ? 1 : 0,
        speed: 0.25 + (i % 5) * 0.06,
        phase: i * 0.73,
        jumpPhase: i * 0.73,
        swayPhase: i * 0.73,
        flagPhase: i * 0.73,
        hasFlag,
        flagMesh,
        baseScale,
      });
    }

    // Pre-allocated flat spatial hash grid (zero GC in render loop) for O(N) smooth, non-bouncing crowd separation
    const CROWD_MIN_X = -14.5;
    const CROWD_MAX_X = 21.8;
    const CROWD_MIN_Z = -3.25;
    const GRID_MIN_X = -18.0;
    const GRID_MIN_Z = -6.0;
    const GRID_CELL_SIZE = 1.85;
    const GRID_COLS = 25; // covers x in [-18, 28.25]
    const GRID_ROWS = 68; // covers z in [-6, 119.8]
    const GRID_CELL_COUNT = GRID_COLS * GRID_ROWS;
    const cellHead = new Int32Array(GRID_CELL_COUNT);
    const agentNext = new Int32Array(MAX_AGENTS);
    const visibleAgentIndices = new Int32Array(MAX_AGENTS);
    const agentOllitaBoost = new Float32Array(MAX_AGENTS);
    let flagClothPhase = 0;

    // 3 staggered "Ollitas de Pogo" (mini circular mosh pits that open up for a few seconds and crash closed!)
    const ollitaConfigs = [
      { period: 11.5, phaseOffset: 1.8, baseRadius: 3.7, xMin: -6.5, xMax: 8.0, zFracMin: 0.16, zFracMax: 0.38 },
      { period: 14.0, phaseOffset: 6.4, baseRadius: 3.4, xMin: -10.5, xMax: -1.0, zFracMin: 0.30, zFracMax: 0.60 },
      { period: 15.8, phaseOffset: 10.6, baseRadius: 3.5, xMin: 2.0, xMax: 13.0, zFracMin: 0.28, zFracMax: 0.64 },
    ];
    const activeOllitaX = new Float32Array(3);
    const activeOllitaZ = new Float32Array(3);
    const activeOllitaR = new Float32Array(3);
    const activeOllitaSwirl = new Float32Array(3);
    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };

    // Relax all 1,120 resting target slots on init so no two fans share the same spot
    for (let pass = 0; pass < 10; pass++) {
      cellHead.fill(-1);
      for (let i = 0; i < MAX_AGENTS; i++) {
        const ag = agents[i];
        const gx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((ag.targetX - GRID_MIN_X) / GRID_CELL_SIZE)));
        const gz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((ag.targetZ - GRID_MIN_Z) / GRID_CELL_SIZE)));
        const cell = gz * GRID_COLS + gx;
        agentNext[i] = cellHead[cell];
        cellHead[cell] = i;
      }

      for (let i = 0; i < MAX_AGENTS; i++) {
        const agA = agents[i];
        const gx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((agA.targetX - GRID_MIN_X) / GRID_CELL_SIZE)));
        const gz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((agA.targetZ - GRID_MIN_Z) / GRID_CELL_SIZE)));
        const minGX = gx > 0 ? gx - 1 : 0;
        const maxGX = gx < GRID_COLS - 1 ? gx + 1 : GRID_COLS - 1;
        const minGZ = gz > 0 ? gz - 1 : 0;
        const maxGZ = gz < GRID_ROWS - 1 ? gz + 1 : GRID_ROWS - 1;

        for (let nz = minGZ; nz <= maxGZ; nz++) {
          const rowOff = nz * GRID_COLS;
          for (let nx = minGX; nx <= maxGX; nx++) {
            let j = cellHead[rowOff + nx];
            while (j !== -1) {
              if (j > i) {
                const agB = agents[j];
                let dx = agB.targetX - agA.targetX;
                let dz = agB.targetZ - agA.targetZ;
                const minDist = (agA.radius + agB.radius) * 1.05;
                const distSq = dx * dx + dz * dz;
                if (distSq < minDist * minDist) {
                  let dist = Math.sqrt(distSq);
                  if (dist < 0.001) {
                    const fallbackAngle = (i * 1.618 + j * 0.73) % (Math.PI * 2);
                    dx = Math.cos(fallbackAngle);
                    dz = Math.sin(fallbackAngle);
                    dist = 1;
                  }
                  const invDist = 1 / dist;
                  const push = (minDist - dist) * 0.52;
                  const px = dx * invDist * push;
                  const pz = dz * invDist * push;
                  agA.targetX = Math.max(CROWD_MIN_X, Math.min(CROWD_MAX_X, agA.targetX - px));
                  agA.targetZ = Math.max(CROWD_MIN_Z, agA.targetZ - pz);
                  agB.targetX = Math.max(CROWD_MIN_X, Math.min(CROWD_MAX_X, agB.targetX + px));
                  agB.targetZ = Math.max(CROWD_MIN_Z, agB.targetZ + pz);
                }
              }
              j = agentNext[j];
            }
          }
        }
      }
    }

    // Sync initial active fans to their relaxed non-overlapping positions
    for (let i = 0; i < MAX_AGENTS; i++) {
      const ag = agents[i];
      if (i < 17) {
        ag.posX = ag.targetX;
        ag.posZ = ag.targetZ;
        ag.mesh.position.set(ag.posX, 0, ag.posZ);
      }
    }

    // Load all 25 hand-illustrated "Banderas de Palo" (15 sheet flags + 10 Argentine province/city flags)
    loadPoleFlagCutoutTextures(maxAnisotropy)
      .then((loadedPoleFlags) => {
        for (let idx = 0; idx < poleFlagMaterials.length; idx++) {
          const tex = loadedPoleFlags[idx % loadedPoleFlags.length];
          if (tex) {
            poleFlagMaterials[idx].map = tex;
            poleFlagMaterials[idx].needsUpdate = true;
          }
        }
      })
      .catch(() => {
        // Fallback flags remain active if image load fails
      });

    // Load all 20 hand-illustrated fan cutouts from fans01, fans02, fans03, fans04 & caballito
    loadFanCutoutTextures(maxAnisotropy)
      .then((loadedFanTextures) => {
        if (!loadedFanTextures.length) return;
        for (let vIdx = 0; vIdx < fanVariantMaterials.length; vIdx++) {
          const tex = loadedFanTextures[vIdx % loadedFanTextures.length];
          if (tex) {
            fanVariantMaterials[vIdx].map = tex;
            fanVariantMaterials[vIdx].needsUpdate = true;
          }
        }
      })
      .catch(() => {
        // Fallback fan cutouts stay active if image load fails
      });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      const count = songCountRef.current;
      const currentSong = activeSongRef.current;
      const isPogoSong =
        currentSong?.energy === 'pogo' ||
        flareActiveRef.current ||
        count >= 30;

      if (!userInteractingRef.current) {
        const preset = cameraPresetRef.current;
        const isPortrait = camera.aspect < 0.85;
        if (preset === 'general') {
          _camTargetPos.set(
            isPortrait ? 0 : 2.8,
            isPortrait ? 13.5 : 11.2,
            isPortrait ? 36.5 : 26.5
          );
          _camLookAt.set(isPortrait ? 0 : -1.5, 4.8, -6.5);
        } else if (preset === 'pogo') {
          _camTargetPos.set(0, 4.6, isPortrait ? 14.5 : 10.2);
          _camLookAt.set(0, 5.4, -11);
        } else if (preset === 'stage') {
          _camTargetPos.set(0, 6.4, isPortrait ? 8.5 : 0.6);
          _camLookAt.set(0, 5.8, -11.5);
        } else if (preset === 'entrance') {
          _camTargetPos.set(-17, 8.8, isPortrait ? 28.0 : 21.5);
          _camLookAt.set(-2, 4.4, -6);
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 3.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 3.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 3.5, delta);

        _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _camLookAt.x, 4.0, delta);
        _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _camLookAt.y, 4.0, delta);
        _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _camLookAt.z, 4.0, delta);
        controls.target.copy(_currentLookAt);
      }

      controls.update();

      // Animate the ocean on the left: scroll UV towards the beach + bob the 2.5D wave crests + surf foam
      oceanTex.offset.x = -elapsed * 0.08;
      oceanTex.offset.y = Math.sin(elapsed * 0.4) * 0.04;
      foamRibbon.position.x = -17.5 + Math.sin(elapsed * 1.8) * 0.65;
      foamMat.opacity = 0.5 + Math.sin(elapsed * 3.6) * 0.25;

      for (let w = 0; w < waveCrestMeshes.length; w++) {
        const wc = waveCrestMeshes[w];
        const waveCycle = Math.sin(elapsed * 1.55 + wc.phase);
        wc.mesh.position.x = wc.baseX + waveCycle * 1.25;
        wc.mesh.position.y = Math.max(-0.35, waveCycle * 0.28);
        wc.mesh.rotation.z = Math.cos(elapsed * 1.55 + wc.phase) * 0.06;
      }

      // Gentle Atlantic wind sway on the coastal trees and dune bushes/grasses
      for (let t = 0; t < coastalTreeMeshes.length; t++) {
        const ct = coastalTreeMeshes[t];
        ct.mesh.rotation.z = Math.sin(elapsed * 1.2 + ct.phase) * 0.025;
      }
      for (let b = 0; b < duneBushMeshes.length; b++) {
        const db = duneBushMeshes[b];
        db.mesh.rotation.z = Math.sin(elapsed * 2.1 + db.phase) * 0.045;
      }

      // Progressive crowd curve (doubled capacity to 1,120 fans):
      // - 0 songs -> 0 fans
      // - 6 songs -> ~17 fans total (only 6 spaced-out fans at the valla + 11 in the sand)
      // - 18 songs -> ~200 fans
      // - 36 songs -> all 1,120 fans packing the valla and beach pogo
      const songRatio = THREE.MathUtils.clamp(count / 36, 0, 1);
      const activeCrowdCount =
        count <= 0
          ? 0
          : Math.min(
              MAX_AGENTS,
              Math.max(4, Math.round(4 + Math.pow(songRatio, 2.5) * (MAX_AGENTS - 4)))
            );

      const isAgitando = flareActiveRef.current;
      const jumpSpeed = isAgitando ? 15.5 : isPogoSong ? 11.2 : 6.5;
      const jumpHeight = isAgitando ? 0.65 : isPogoSong ? 0.40 : 0.16;

      // Compute the 3 staggered "Ollitas de Pogo" (circular pits that open smoothly, swirl, and close!)
      // Only activate ollitas once there are enough fans in the sand (~45+) so circles look real
      let activeOllitaCount = 0;
      const crowdDepthZ = 6.0 + Math.pow(songRatio, 1.35) * 44.0;
      if (activeCrowdCount >= 45) {
        const maxOllitas = activeCrowdCount >= 280 ? 3 : activeCrowdCount >= 110 ? 2 : 1;
        for (let o = 0; o < maxOllitas; o++) {
          const cfg = ollitaConfigs[o];
          const timeInCycle = elapsed + cfg.phaseOffset;
          const cycleIdx = Math.floor(timeInCycle / cfg.period);
          const u = (timeInCycle % cfg.period) / cfg.period;

          // 0.00-0.34: closed | 0.34-0.52: opening | 0.52-0.74: holding & swirling | 0.74-0.88: closing!
          let openFactor = 0;
          if (u >= 0.34 && u < 0.52) {
            openFactor = smoothstep(0.34, 0.52, u);
          } else if (u >= 0.52 && u < 0.74) {
            openFactor = 1.0;
          } else if (u >= 0.74 && u < 0.88) {
            openFactor = 1.0 - smoothstep(0.74, 0.88, u);
          }

          if (openFactor > 0.02) {
            // Deterministic fresh center per cycle inside the currently occupied crowd area
            const h1 = Math.sin(cycleIdx * 12.9898 + o * 78.233) * 43758.5453;
            const randX = h1 - Math.floor(h1);
            const h2 = Math.sin(cycleIdx * 39.3468 + o * 11.135) * 24634.6345;
            const randZ = h2 - Math.floor(h2);

            const ox = cfg.xMin + randX * (cfg.xMax - cfg.xMin);
            const zLow = Math.max(1.8, crowdDepthZ * cfg.zFracMin);
            const zHigh = Math.max(zLow + 2.0, crowdDepthZ * cfg.zFracMax);
            const oz = zLow + randZ * (zHigh - zLow);

            const radiusBoost = isAgitando ? 1.25 : isPogoSong ? 1.1 : 0.95;
            activeOllitaX[activeOllitaCount] = ox;
            activeOllitaZ[activeOllitaCount] = oz;
            activeOllitaR[activeOllitaCount] = cfg.baseRadius * radiusBoost * openFactor;
            activeOllitaSwirl[activeOllitaCount] =
              openFactor * (o % 2 === 0 ? 1 : -1) * (isAgitando ? 1.35 : 0.85);
            activeOllitaCount++;
          }
        }
      }

      // Step 1: Smooth damped movement + area-preserving "ollitas de pogo"
      let visibleCount = 0;
      for (let i = 0; i < MAX_AGENTS; i++) {
        const ag = agents[i];
        const isSummoned = i < activeCrowdCount;
        const targetProg = isSummoned ? 1 : 0;

        ag.progress = THREE.MathUtils.damp(ag.progress, targetProg, ag.speed * 4.5, delta);
        const nowVisible = isSummoned || ag.progress > 0.02;
        if (!nowVisible) {
          if (ag.mesh.visible) {
            ag.mesh.visible = false;
            ag.posX = ag.startX;
            ag.posZ = ag.startZ;
          }
          continue;
        }

        const baseX = THREE.MathUtils.lerp(ag.startX, ag.targetX, ag.progress);
        const baseZ = THREE.MathUtils.lerp(ag.startZ, ag.targetZ, ag.progress);

        if (!ag.mesh.visible) {
          ag.mesh.visible = true;
          ag.posX = baseX;
          ag.posZ = baseZ;
          ag.mesh.position.set(baseX, 0, baseZ);
        }

        let desiredX = baseX;
        let desiredZ = baseZ;
        let rimBoost = 0;

        if (ag.progress > 0.85) {
          const swayAmp = isAgitando ? 0.28 : isPogoSong ? 0.16 : 0.06;
          desiredX += Math.sin(elapsed * 2.0 + ag.phase) * swayAmp;
          desiredZ += Math.cos(elapsed * 1.7 + ag.phase * 1.2) * (swayAmp * 0.6);

          // Smooth area-preserving radial expansion for active "ollitas de pogo":
          // r_new = sqrt(r^2 + pitR^2) preserves fan ordering so they step out cleanly without stacking!
          for (let o = 0; o < activeOllitaCount; o++) {
            const ox = activeOllitaX[o];
            const oz = activeOllitaZ[o];
            const pitR = activeOllitaR[o];
            const dx = desiredX - ox;
            const dz = desiredZ - oz;
            const distSq = dx * dx + dz * dz;
            const falloffR = pitR * 2.5 + 2.5;

            if (distSq < falloffR * falloffR) {
              let dist = Math.sqrt(distSq);
              let rx: number;
              let rz: number;
              if (dist < 0.05) {
                rx = Math.cos(ag.phase);
                rz = Math.sin(ag.phase);
                dist = 0.05;
              } else {
                rx = dx / dist;
                rz = dz / dist;
              }

              const env = 1.0 - smoothstep(pitR * 1.1, falloffR, dist);
              const radialShift = (Math.sqrt(dist * dist + pitR * pitR) - dist) * env;
              const newR = dist + radialShift;

              // Subtle tangential circle-pit rotation on the rim while the ollita is open
              const rimWeight = 1.0 - smoothstep(0, pitR * 1.6, dist);
              const swirlAngle = activeOllitaSwirl[o] * 0.24 * rimWeight;
              const cosS = Math.cos(swirlAngle);
              const sinS = Math.sin(swirlAngle);
              const rrx = rx * cosS - rz * sinS;
              const rrz = rx * sinS + rz * cosS;

              desiredX = ox + rrx * newR;
              desiredZ = oz + rrz * newR;
              rimBoost = Math.max(rimBoost, rimWeight);
            }
          }
        }

        // Clamp gently inside beach sand & behind the valla
        desiredX = Math.max(CROWD_MIN_X, Math.min(CROWD_MAX_X, desiredX));
        desiredZ = Math.max(CROWD_MIN_Z, desiredZ);

        // Critically damped glide toward target (zero velocity overshoot, zero elastic bounce)
        const followRate = rimBoost > 0.1 ? 5.0 : 4.2;
        ag.posX = THREE.MathUtils.damp(ag.posX, desiredX, followRate, delta);
        ag.posZ = THREE.MathUtils.damp(ag.posZ, desiredZ, followRate, delta);

        visibleAgentIndices[visibleCount++] = i;
        agentOllitaBoost[i] = rimBoost;
      }

      // Step 2: 2-pass under-relaxed spatial-hash positional separation (PBD)
      // Prevents fans from clipping through each other without ANY velocity rebound or jitter
      for (let pass = 0; pass < 2; pass++) {
        cellHead.fill(-1);
        for (let vi = 0; vi < visibleCount; vi++) {
          const idx = visibleAgentIndices[vi];
          const ag = agents[idx];
          const gx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((ag.posX - GRID_MIN_X) / GRID_CELL_SIZE)));
          const gz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((ag.posZ - GRID_MIN_Z) / GRID_CELL_SIZE)));
          const cell = gz * GRID_COLS + gx;
          agentNext[idx] = cellHead[cell];
          cellHead[cell] = idx;
        }

        for (let vi = 0; vi < visibleCount; vi++) {
          const i = visibleAgentIndices[vi];
          const agA = agents[i];
          if (agA.progress < 0.45) continue;

          const gx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((agA.posX - GRID_MIN_X) / GRID_CELL_SIZE)));
          const gz = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((agA.posZ - GRID_MIN_Z) / GRID_CELL_SIZE)));
          const minGX = gx > 0 ? gx - 1 : 0;
          const maxGX = gx < GRID_COLS - 1 ? gx + 1 : GRID_COLS - 1;
          const minGZ = gz > 0 ? gz - 1 : 0;
          const maxGZ = gz < GRID_ROWS - 1 ? gz + 1 : GRID_ROWS - 1;

          for (let nz = minGZ; nz <= maxGZ; nz++) {
            const rowOff = nz * GRID_COLS;
            for (let nx = minGX; nx <= maxGX; nx++) {
              let j = cellHead[rowOff + nx];
              while (j !== -1) {
                if (j > i) {
                  const agB = agents[j];
                  if (agB.progress >= 0.45) {
                    let dx = agB.posX - agA.posX;
                    let dz = agB.posZ - agA.posZ;
                    // Slightly under resting init spacing (1.05) so idle fans never micro-collide
                    const minDist = (agA.radius + agB.radius) * 0.96;
                    const distSq = dx * dx + dz * dz;
                    if (distSq < minDist * minDist) {
                      let dist = Math.sqrt(distSq);
                      const overlap = minDist - dist;
                      if (overlap > 0.025) {
                        if (dist < 0.001) {
                          const fallbackAngle = (i * 1.618 + j * 0.73) % (Math.PI * 2);
                          dx = Math.cos(fallbackAngle);
                          dz = Math.sin(fallbackAngle);
                          dist = 1;
                        }
                        const invDist = 1 / dist;
                        // Under-relaxed push (< 0.5) guarantees monotone convergence with zero rebound
                        const push = Math.min(0.22, overlap * 0.34);
                        const px = dx * invDist * push;
                        const pz = dz * invDist * push;
                        agA.posX = Math.max(CROWD_MIN_X, Math.min(CROWD_MAX_X, agA.posX - px));
                        agA.posZ = Math.max(CROWD_MIN_Z, agA.posZ - pz);
                        agB.posX = Math.max(CROWD_MIN_X, Math.min(CROWD_MAX_X, agB.posX + px));
                        agB.posZ = Math.max(CROWD_MIN_Z, agB.posZ + pz);
                      }
                    }
                  }
                }
                j = agentNext[j];
              }
            }
          }
        }
      }

      // Step 3: Commit smoothly damped XY positions + continuous integrated jump/sway/flag phases
      // Integrating phases via `phase += speed * delta` prevents frequency-modulation hyper-jumping!
      const swayRate = isAgitando ? 4.8 : 2.3;
      const swingSpeed = isAgitando ? 3.8 : isPogoSong ? 2.3 : 1.55;
      const swingAngleZ = isAgitando ? 0.48 : isPogoSong ? 0.34 : 0.24;
      const flagYawAmp = isAgitando ? 0.26 : 0.14;
      const bodyYawAmp = isAgitando ? 0.24 : 0.15;
      const bodyRollAmp = isAgitando ? 0.10 : 0.05;

      for (let vi = 0; vi < visibleCount; vi++) {
        const i = visibleAgentIndices[vi];
        const ag = agents[i];
        const rimBoost = agentOllitaBoost[i];

        // Gentle visual low-pass filter so shoulder-to-shoulder slides stay completely fluid
        ag.mesh.position.x = THREE.MathUtils.damp(ag.mesh.position.x, ag.posX, 14, delta);
        ag.mesh.position.z = THREE.MathUtils.damp(ag.mesh.position.z, ag.posZ, 14, delta);

        const localJumpHeight = jumpHeight + rimBoost * 0.20;
        const localJumpSpeed = jumpSpeed + rimBoost * 1.4;
        ag.jumpPhase += localJumpSpeed * delta;
        const bounce =
          Math.abs(Math.sin(ag.jumpPhase)) *
          localJumpHeight *
          (0.3 + 0.7 * ag.progress);
        ag.mesh.position.y = bounce;

        ag.swayPhase += swayRate * delta;
        ag.mesh.rotation.y = Math.sin(ag.swayPhase) * bodyYawAmp;
        ag.mesh.rotation.z = Math.cos(ag.swayPhase * 1.25) * bodyRollAmp;

        if (ag.hasFlag && ag.flagMesh) {
          ag.flagPhase += swingSpeed * delta;
          ag.flagMesh.rotation.z = Math.sin(ag.flagPhase) * swingAngleZ;
          ag.flagMesh.rotation.y = Math.cos(ag.flagPhase * 0.85) * flagYawAmp;
        }
      }

      // Real-time cloth wave deformation on the 3 shared Banderas de Palo geometries
      // (keeps the wooden pole on the left straight while the cloth ripples towards the right tip)
      const waveSpeed = isAgitando ? 7.8 : isPogoSong ? 5.2 : 3.6;
      const waveBoost = isAgitando ? 1.55 : isPogoSong ? 1.18 : 0.85;
      flagClothPhase += waveSpeed * delta;
      for (let gIdx = 0; gIdx < poleFlagWaveGeos.length; gIdx++) {
        const { geo, basePos } = poleFlagWaveGeos[gIdx];
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        const countVerts = posAttr.count;
        const phaseOffset = gIdx * 2.1;

        for (let v = 0; v < countVerts; v++) {
          const bx = basePos[v * 3];
          const by = basePos[v * 3 + 1];
          // With translate(1.24, 1.825, 0), the wooden pole sits around bx <= 0.18; cloth extends to bx = 2.715
          const clothU = THREE.MathUtils.clamp((bx - 0.18) / 2.52, 0, 1);
          if (clothU <= 0) {
            posAttr.setXYZ(v, bx, by, 0);
          } else {
            const easeCloth = clothU * Math.sqrt(clothU);
            const primaryWave = Math.sin(
              clothU * 5.2 - flagClothPhase + phaseOffset + by * 0.42
            );
            const secondaryRipple = Math.cos(
              clothU * 9.6 - flagClothPhase * 1.45 + phaseOffset
            );
            const dz = (primaryWave * 0.36 + secondaryRipple * 0.11) * easeCloth * waveBoost;
            const dy = primaryWave * easeCloth * 0.055 * waveBoost;
            posAttr.setXYZ(v, bx, by + dy, dz);
          }
        }
        posAttr.needsUpdate = true;
      }

      // Subtle wind ripple on the 4 valla trapos
      {
        const posAttr = vallaTrapoGeo.attributes.position as THREE.BufferAttribute;
        const countVerts = posAttr.count;
        for (let v = 0; v < countVerts; v++) {
          const bx = vallaTrapoBasePos[v * 3];
          const by = vallaTrapoBasePos[v * 3 + 1];
          // Top edge of trapo (by ~ 2.05) is tied to the valla rail; bottom hangs down to by = 0
          const hangFactor = THREE.MathUtils.clamp((2.05 - by) / 2.05, 0, 1);
          const dz =
            Math.sin(bx * 2.6 - elapsed * 3.4 + hangFactor * 3.2) *
            hangFactor *
            0.16;
          posAttr.setXYZ(v, bx, by, dz);
        }
        posAttr.needsUpdate = true;
      }

      // Shimmering Moon glow halo & twinkling starry night sky
      moonHaloMat.opacity = 0.74 + Math.sin(elapsed * 2.1) * 0.16;
      const haloScale = 1.0 + Math.sin(elapsed * 1.5) * 0.045;
      moonHaloMesh.scale.set(haloScale, haloScale, 1);
      moonMat.emissiveIntensity = 0.68 + Math.sin(elapsed * 2.1) * 0.14;

      skyStarsGroup.position.set(camera.position.x, 0, camera.position.z);
      skyStarsGroup.rotation.y = elapsed * 0.0025;
      starFieldMat.uniforms.uTime.value = elapsed;
      brightStarsMat.uniforms.uTime.value = elapsed;

      // Subtle wind sway on the stage backdrop telón
      laRengaBackdropMesh.rotation.z = Math.sin(elapsed * 1.4) * 0.015;

      // ============================================================================
      // SPEAKER & MONITOR BASS VIBRATION (Marshall Stacks, Floor Monitors & Line-Arrays)
      // ============================================================================
      const songBpm = currentSong?.tempoBpm || 134;
      const beatFreq = (songBpm / 60) * Math.PI * 2; // radians per second matching the song's BPM
      const liveAudioLevel = rockAudio.getAudioPulse(); // 0..1 when Riff / Agitar audio is playing
      const energyMult =
        (isAgitando ? 1.85 : isPogoSong ? 1.35 : 0.95) + liveAudioLevel * 1.45;

      // Sharp bass cone punch (kick + snare + guitar cabinet thump + high-freq cabinet buzz)
      const kickPulse = Math.pow(Math.max(0, Math.sin(elapsed * beatFreq)), 3);
      const doublePulse = Math.pow(Math.max(0, Math.sin(elapsed * beatFreq * 2)), 4);
      const cabinetBuzz = Math.sin(elapsed * 44.0) * (0.014 + liveAudioLevel * 0.028);

      const marshallScaleX =
        1.0 + (kickPulse * 0.085 + doublePulse * 0.045) * energyMult + cabinetBuzz;
      const marshallScaleY =
        1.0 + (kickPulse * 0.065 - doublePulse * 0.025) * energyMult - cabinetBuzz * 0.6;
      const marshallHopY = STAGE_HEIGHT + kickPulse * 0.09 * energyMult;
      const marshallShakeZ =
        Math.sin(elapsed * beatFreq * 1.5) * 0.028 * energyMult + cabinetBuzz * 0.8;

      marshallLeftMesh.scale.set(marshallScaleX, marshallScaleY, 1);
      marshallLeftMesh.position.y = marshallHopY;
      marshallLeftMesh.rotation.z = marshallShakeZ;

      marshallRightMesh.scale.set(marshallScaleX, marshallScaleY, 1);
      marshallRightMesh.position.y = marshallHopY;
      marshallRightMesh.rotation.z = -marshallShakeZ;

      // Floor Wedge Monitors along the front edge of the stage vibrating in phase with the bass
      for (let m = 0; m < wedgeMonitorMeshes.length; m++) {
        const wm = wedgeMonitorMeshes[m];
        const mPhase = m * 0.65;
        const mKick = Math.pow(Math.max(0, Math.sin(elapsed * beatFreq * 2 + mPhase)), 3);
        const wmSx = 1.0 + mKick * 0.095 * energyMult + cabinetBuzz * 0.7;
        const wmSy = 1.0 + mKick * 0.075 * energyMult - cabinetBuzz * 0.5;
        wm.scale.set(wmSx, wmSy, 1);
        wm.position.y = STAGE_HEIGHT + mKick * 0.055 * energyMult;
        wm.rotation.z = Math.cos(elapsed * 32.0 + mPhase) * 0.022 * energyMult;
      }

      // Subtle bass thump on the front truss hanging line-array speakers
      const trussPulse = 1.0 + kickPulse * 0.016 * energyMult;
      trussArchFrontMesh.scale.set(trussPulse, 1.0 + kickPulse * 0.01 * energyMult, 1);

      // Band animation & slower, natural pose switching (~9–12s per pose)
      chizzoMesh.position.y = STAGE_HEIGHT + Math.abs(Math.sin(elapsed * 5.2)) * 0.12;
      chizzoMesh.rotation.z = Math.sin(elapsed * 2.4) * 0.04;

      teteMesh.position.x = 3.45 + Math.sin(elapsed * 1.25) * 1.45;
      teteMesh.position.y = STAGE_HEIGHT + Math.abs(Math.cos(elapsed * 6.2)) * 0.18;
      teteMesh.rotation.z = Math.cos(elapsed * 3.0) * 0.05;

      tanqueMesh.scale.y = 1.0 + Math.sin(elapsed * 11.0) * 0.03;

      manuMesh.position.y = STAGE_HEIGHT + Math.abs(Math.sin(elapsed * 4.4 + 1.1)) * 0.10;
      manuMesh.rotation.z = Math.sin(elapsed * 2.2) * 0.04;

      if (bandSprites) {
        const chizzoMat = chizzoMesh.material as THREE.MeshStandardMaterial;
        const chizzoCycle = Math.sin(elapsed * 0.18);
        const targetChizzoTex = isAgitando
          ? bandSprites.chizzoSolo
          : chizzoCycle > 0.48
            ? bandSprites.chizzoSolo
            : chizzoCycle < -0.42
              ? bandSprites.chizzoCheering
              : bandSprites.chizzoSinging;
        if (chizzoMat.map !== targetChizzoTex) {
          chizzoMat.map = targetChizzoTex;
          chizzoMat.needsUpdate = true;
        }

        const teteMat = teteMesh.material as THREE.MeshStandardMaterial;
        const teteCycle = Math.sin(elapsed * 0.21 + 1.2);
        const targetTeteTex =
          isAgitando || teteCycle > 0.52
            ? bandSprites.teteJumping
            : teteCycle < -0.32
              ? bandSprites.teteRunning
              : bandSprites.teteBass;
        if (teteMat.map !== targetTeteTex) {
          teteMat.map = targetTeteTex;
          teteMat.needsUpdate = true;
        }

        const tanqueMat = tanqueMesh.material as THREE.MeshStandardMaterial;
        const tanqueCycle = Math.sin(elapsed * 0.16 + 2.4);
        const targetTanqueTex = isAgitando
          ? bandSprites.tanqueCheering
          : tanqueCycle > 0.55
            ? bandSprites.tanqueCheering
            : tanqueCycle < -0.45
              ? bandSprites.tanqueRoaring
              : bandSprites.tanquePlaying;
        if (tanqueMat.map !== targetTanqueTex) {
          tanqueMat.map = targetTanqueTex;
          tanqueMat.needsUpdate = true;
        }

        const manuMat = manuMesh.material as THREE.MeshStandardMaterial;
        const targetManuTex =
          Math.cos(elapsed * 0.15) > 0.22
            ? bandSprites.manuSax
            : bandSprites.manuHarmonica;
        if (manuMat.map !== targetManuTex) {
          manuMat.map = targetManuTex;
          manuMat.needsUpdate = true;
        }
      }

      const flareMultiplier = flareActiveRef.current ? 2.4 : 1.0;
      crowdFlareLight.intensity =
        (6 + Math.sin(elapsed * 9.0) * 2.5 + (count / 36) * 8) * flareMultiplier;
      rimLight.intensity = 14 + Math.cos(elapsed * 4.0) * 4;

      // Animate Unlockable Decorative 3D Stage Rewards
      const activeUnlockables = enabledUnlockablesRef.current;
      const hasFire = activeUnlockables.includes('stage_fire');
      const hasLasers = activeUnlockables.includes('stadium_lasers');
      const hasGuest = activeUnlockables.includes('guest_musician');
      const hasPyro = activeUnlockables.includes('golden_pyro');

      stageFireGroup.visible = hasFire;
      if (hasFire) {
        const fireBoost = isAgitando ? 1.65 : isPogoSong ? 1.25 : 0.85;
        for (let f = 0; f < fireColumnMeshes.length; f++) {
          const fc = fireColumnMeshes[f];
          const pulse = Math.abs(Math.sin(elapsed * 8.5 + fc.phase));
          const sy = (0.55 + pulse * 0.95) * fireBoost;
          const sx = 0.85 + Math.sin(elapsed * 14.0 + fc.phase) * 0.18;
          fc.outer.scale.set(sx, sy, sx);
          fc.inner.scale.set(sx * 0.85, sy * 0.9, sx * 0.85);
        }
        stageFireLight.intensity = (14 + Math.sin(elapsed * 12) * 6) * fireBoost;
      }

      stadiumLasersGroup.visible = hasLasers;
      if (hasLasers) {
        for (let l = 0; l < laserBeamMeshes.length; l++) {
          const lb = laserBeamMeshes[l];
          lb.mesh.rotation.z = Math.sin(elapsed * 1.45 + lb.phase) * 0.45;
          // Negative X rotation sweeps the downward volumetric cones FORWARD (+Z) over the front of the stage and crowd
          lb.mesh.rotation.x = -0.64 + Math.cos(elapsed * 1.1 + lb.phase) * 0.22;
        }
      }

      guestGroup.visible = hasGuest;
      if (hasGuest) {
        guestMesh.position.y = STAGE_HEIGHT + Math.abs(Math.sin(elapsed * 5.6 + 0.6)) * 0.15;
        guestMesh.rotation.z = Math.sin(elapsed * 2.8) * 0.06;
      }

      goldenPyroGroup.visible = hasPyro;
      if (hasPyro) {
        const pAttr = pyroGeo.attributes.position as THREE.BufferAttribute;
        for (let p = 0; p < PYRO_COUNT; p++) {
          const emX = pyroEmitters[p % pyroEmitters.length];
          const cycle = (elapsed * 1.8 + pyroPhases[p]) % 3.2;
          const norm = cycle / 3.2;
          const px = emX + Math.sin(p * 1.7 + elapsed * 2.0) * (0.4 + norm * 1.6);
          const py = 11.2 + Math.sin(norm * Math.PI) * 4.5 - norm * 1.8;
          const pz = 0.9 + Math.cos(p * 2.3) * (0.3 + norm * 0.9);
          pAttr.setXYZ(p, px, py, pz);
        }
        pAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    // Raycasting on the 2 Necochea Posters to open official Arte Infernal Tickets URL
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const checkHitsNecocheaPoster = (clientX: number, clientY: number): boolean => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(necocheaPosterTargets, false);
      return hits.length > 0;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = checkHitsNecocheaPoster(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      sideScreenMat.emissiveIntensity = hit ? 0.72 : 0.42;
      setHoveredNecocheaPoster(hit);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 14) return; // Ignore camera drag gestures (14px tolerance for mobile touch taps)
      if (checkHitsNecocheaPoster(e.clientX, e.clientY)) {
        const a = document.createElement('a');
        a.href = NECOCHEA_TICKETS_OFFICIAL_URL;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointerup', handlePointerUp);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      fineStarsGeo.dispose();
      brightStarsGeo.dispose();
      starFieldMat.dispose();
      brightStarsMat.dispose();
      starDotTex.dispose();
      starSparkleTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="w-full h-full relative overflow-hidden select-none">
      <div
        ref={mountRef}
        className="w-full h-full relative overflow-hidden select-none"
        aria-label="Playa 3D de Necochea con el escenario ilustrado, público y pantallas del Banquete de La Renga"
      />
      {hoveredNecocheaPoster && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded sketch-panel border-2 border-[#f59e0b] text-xs font-bold text-[#fbbf24] shadow-xl">
          🎟️ Hacé clic en el cartel de Necochea para sacar las Entradas Oficiales (Arte Infernal) ↗
        </div>
      )}
    </div>
  );
};
