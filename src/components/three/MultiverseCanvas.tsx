import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HERO_BACKDROP_URL } from '../../data/seedData';
import type { RealityStatus, Universe } from '../../types/multiverse';

interface MultiverseCanvasProps {
  universes: Universe[];
  selectedUniverseId: string | null;
  onSelectUniverse?: (universeId: string) => void;
  lockdownActive?: boolean;
  cameraPreset?: 'overview' | 'core' | 'top';
  showArcs?: boolean;
  compact?: boolean;
  className?: string;
}

const STATUS_HEX: Record<RealityStatus, number> = {
  Stable: 0x10b981,
  Elevated: 0xd97706,
  Critical: 0xf43f5e,
  Colliding: 0xe11d48,
};

const _scratchTarget = new THREE.Vector3();
const _scratchCamPos = new THREE.Vector3();
const _scratchPointer = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPlanetTexture(seed: number, statusHex: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const baseColor = new THREE.Color(statusHex);
  const darkBase = new THREE.Color('#0e1520').lerp(baseColor, 0.28);

  ctx.fillStyle = `#${darkBase.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  // Procedural tectonic striations / orbital bands
  for (let i = 0; i < 28; i += 1) {
    const y = ((Math.sin(seed * 13.7 + i * 2.3) + 1) * 0.5) * size;
    const h = 3 + ((i * 7 + seed * 3) % 14);
    const alpha = 0.08 + ((i * 11) % 10) * 0.014;
    ctx.fillStyle = i % 3 === 0
      ? `rgba(${Math.round(baseColor.r * 255)}, ${Math.round(baseColor.g * 255)}, ${Math.round(baseColor.b * 255)}, ${alpha + 0.08})`
      : `rgba(190, 210, 230, ${alpha * 0.5})`;
    ctx.fillRect(0, y, size, h);

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(180,180,180,0.35)' : 'rgba(20,20,20,0.35)';
    bCtx.fillRect(0, y, size, h * 0.7);
  }

  // Subtle geometric fracture seams
  ctx.strokeStyle = `rgba(${Math.round(baseColor.r * 255)}, ${Math.round(baseColor.g * 255)}, ${Math.round(baseColor.b * 255)}, 0.55)`;
  ctx.lineWidth = 1.5;
  for (let s = 0; s < 5; s += 1) {
    ctx.beginPath();
    const startX = ((seed * 37 + s * 59) % size);
    ctx.moveTo(startX, 0);
    ctx.bezierCurveTo(
      startX + Math.sin(seed + s) * 40,
      size * 0.35,
      startX - Math.cos(seed + s * 2) * 45,
      size * 0.7,
      (startX + 32) % size,
      size
    );
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export const MultiverseCanvas: React.FC<MultiverseCanvasProps> = ({
  universes,
  selectedUniverseId,
  onSelectUniverse,
  lockdownActive = false,
  cameraPreset = 'overview',
  showArcs = true,
  compact = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<{
    code: string;
    name: string;
    status: RealityStatus;
    x: number;
    y: number;
  } | null>(null);

  const universesRef = useRef(universes);
  const selectedIdRef = useRef(selectedUniverseId);
  const onSelectRef = useRef(onSelectUniverse);
  const lockdownRef = useRef(lockdownActive);
  const presetRef = useRef(cameraPreset);
  const showArcsRef = useRef(showArcs);
  const userMovedCameraRef = useRef(false);

  universesRef.current = universes;
  selectedIdRef.current = selectedUniverseId;
  onSelectRef.current = onSelectUniverse;
  lockdownRef.current = lockdownActive;
  showArcsRef.current = showArcs;

  useEffect(() => {
    presetRef.current = cameraPreset;
    userMovedCameraRef.current = false;
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06080b);
    scene.fog = new THREE.FogExp2(0x06080b, 0.026);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.set(0, compact ? 7.8 : 9.2, compact ? 16.5 : 19.8);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Procedural Studio Environment for crisp metallic PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Lighting rig: warm key vs cool hemisphere + emerald reactor rim
    const hemiLight = new THREE.HemisphereLight(0x88b4e8, 0x0b121c, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4b8, 2.2);
    keyLight.position.set(12, 16, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 1.3);
    rimLight.position.set(-14, 6, -12);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x10b981, 3.6, 22, 1.6);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 6.5;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, 0, 0);
    controls.addEventListener('start', () => {
      userMovedCameraRef.current = true;
    });

    // Subtle polar reference grid plane underneath
    const gridHelper = new THREE.PolarGridHelper(13.5, 12, 4, 64, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -3.4;
    scene.add(gridHelper);

    // Central Composite Convergence Anchor Core (10 distinct parts)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const coreGeos: THREE.BufferGeometry[] = [];
    const coreMats: THREE.Material[] = [];

    const innerSphereGeo = new THREE.SphereGeometry(0.88, 24, 24);
    const innerSphereMat = new THREE.MeshStandardMaterial({
      color: 0x0a2e24,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.65,
    });
    const innerSphere = new THREE.Mesh(innerSphereGeo, innerSphereMat);
    coreGroup.add(innerSphere);
    coreGeos.push(innerSphereGeo);
    coreMats.push(innerSphereMat);

    const cageGeo = new THREE.IcosahedronGeometry(1.32, 0);
    const cageMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.92,
      roughness: 0.28,
      wireframe: true,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    coreGroup.add(cageMesh);
    coreGeos.push(cageGeo);
    coreMats.push(cageMat);

    // Three interlocking titanium gimbal rings
    const ringMatA = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.94,
      roughness: 0.22,
    });
    const ringMatB = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.35,
    });
    coreMats.push(ringMatA, ringMatB);

    const gimbal1Geo = new THREE.TorusGeometry(1.85, 0.065, 16, 64);
    const gimbal1 = new THREE.Mesh(gimbal1Geo, ringMatA);
    gimbal1.rotation.x = Math.PI * 0.35;
    coreGroup.add(gimbal1);

    const gimbal2Geo = new THREE.TorusGeometry(2.28, 0.045, 16, 64);
    const gimbal2 = new THREE.Mesh(gimbal2Geo, ringMatB);
    gimbal2.rotation.y = Math.PI * 0.42;
    gimbal2.rotation.x = Math.PI * 0.18;
    coreGroup.add(gimbal2);

    const gimbal3Geo = new THREE.TorusGeometry(2.75, 0.032, 16, 72);
    const gimbal3 = new THREE.Mesh(gimbal3Geo, ringMatA);
    gimbal3.rotation.x = Math.PI * 0.5;
    coreGroup.add(gimbal3);
    coreGeos.push(gimbal1Geo, gimbal2Geo, gimbal3Geo);

    // Four axial containment pylons
    const pylonGeo = new THREE.BoxGeometry(0.18, 0.85, 0.18);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.88,
      roughness: 0.42,
    });
    coreGeos.push(pylonGeo);
    coreMats.push(pylonMat);
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2;
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.set(Math.cos(angle) * 2.75, 0, Math.sin(angle) * 2.75);
      pylon.rotation.y = -angle;
      coreGroup.add(pylon);
    }

    // Instanced calibration tick marks around the outer equatorial ring
    const tickCount = 36;
    const tickGeo = new THREE.BoxGeometry(0.05, 0.04, 0.24);
    const tickMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.7,
      roughness: 0.35,
    });
    const ticksMesh = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i += 1) {
      const a = (i / tickCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 3.15, 0, Math.sin(a) * 3.15);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.scale.set(1, i % 3 === 0 ? 1.8 : 1, i % 3 === 0 ? 1.6 : 1);
      dummy.updateMatrix();
      ticksMesh.setMatrixAt(i, dummy.matrix);
    }
    ticksMesh.instanceMatrix.needsUpdate = true;
    ticksMesh.computeBoundingSphere();
    coreGroup.add(ticksMesh);
    coreGeos.push(tickGeo);
    coreMats.push(tickMat);

    // Subtle deep starfield / rift dust
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const cSilver = new THREE.Color(0x94a3b8);
    const cEmerald = new THREE.Color(0x34d399);
    const cAmber = new THREE.Color(0xd97706);

    for (let i = 0; i < starCount; i += 1) {
      const r = 16 + ((i * 19.3) % 34);
      const theta = ((i * 2.39996) % (Math.PI * 2));
      const phi = Math.acos(1 - 2 * (((i * 0.6180339) % 1)));
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = i % 9 === 0 ? cEmerald : i % 13 === 0 ? cAmber : cSilver;
      starColors[i * 3] = pick.r;
      starColors[i * 3 + 1] = pick.g;
      starColors[i * 3 + 2] = pick.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Composite Universe Nodes + Proxy hit spheres for fast raycasting
    const nodesRoot = new THREE.Group();
    scene.add(nodesRoot);

    interface NodeEntry {
      id: string;
      group: THREE.Group;
      planet: THREE.Mesh;
      ring: THREE.Mesh;
      selectHalo: THREE.Mesh;
      hitProxy: THREE.Mesh;
      orbitLine: THREE.Line;
      baseAngle: number;
      orbitRadius: number;
      orbitY: number;
      orbitSpeed: number;
      textures: THREE.Texture[];
    }

    const nodeEntries: NodeEntry[] = [];
    const hitProxies: THREE.Object3D[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const sharedProxyGeo = new THREE.SphereGeometry(0.95, 10, 10);
    const sharedProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    universesRef.current.forEach((u, index) => {
      const statusHex = STATUS_HEX[u.status];
      const group = new THREE.Group();
      const { map, bumpMap } = createPlanetTexture(index + 1, statusHex);
      map.anisotropy = maxAniso;

      const isMajor = u.status === 'Colliding' || u.status === 'Critical';
      const radius = isMajor ? 0.56 : 0.42;

      // Primary planetoid body
      const planetGeo = new THREE.SphereGeometry(radius, 24, 24);
      const planetMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map,
        bumpMap,
        bumpScale: 0.04,
        roughness: 0.52,
        metalness: 0.35,
        emissive: statusHex,
        emissiveIntensity: u.status === 'Colliding' ? 0.45 : 0.18,
      });
      const planet = new THREE.Mesh(planetGeo, planetMat);
      group.add(planet);

      // Tilted metallic orbital ring collar
      const ringGeo = new THREE.TorusGeometry(radius + 0.24, 0.025, 10, 40);
      const ringMat = new THREE.MeshStandardMaterial({
        color: statusHex,
        metalness: 0.85,
        roughness: 0.28,
        emissive: statusHex,
        emissiveIntensity: 0.35,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.42 + (index % 3) * 0.18;
      ring.rotation.y = index * 0.4;
      group.add(ring);

      // Selection halo (shown when selected)
      const haloGeo = new THREE.TorusGeometry(radius + 0.46, 0.022, 10, 48);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.9,
      });
      const selectHalo = new THREE.Mesh(haloGeo, haloMat);
      selectHalo.visible = u.id === selectedIdRef.current;
      group.add(selectHalo);

      // Raycast hit proxy
      const hitProxy = new THREE.Mesh(sharedProxyGeo, sharedProxyMat);
      hitProxy.userData.universeId = u.id;
      group.add(hitProxy);
      hitProxies.push(hitProxy);

      // Subtle orbital track ellipse
      const orbitPts: THREE.Vector3[] = [];
      const segments = 64;
      for (let s = 0; s <= segments; s += 1) {
        const ang = (s / segments) * Math.PI * 2;
        orbitPts.push(new THREE.Vector3(Math.cos(ang) * u.orbitRadius, u.position[1] * 0.85, Math.sin(ang) * u.orbitRadius));
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
      const orbitMat = new THREE.LineBasicMaterial({
        color: u.status === 'Colliding' ? 0xe11d48 : 0x334155,
        transparent: true,
        opacity: u.status === 'Colliding' ? 0.38 : 0.18,
      });
      const orbitLine = new THREE.Line(orbitGeo, orbitMat);
      nodesRoot.add(orbitLine);

      const baseAngle = Math.atan2(u.position[2], u.position[0]);
      group.position.set(
        Math.cos(baseAngle) * u.orbitRadius,
        u.position[1] * 0.85,
        Math.sin(baseAngle) * u.orbitRadius
      );

      nodesRoot.add(group);
      nodeEntries.push({
        id: u.id,
        group,
        planet,
        ring,
        selectHalo,
        hitProxy,
        orbitLine,
        baseAngle,
        orbitRadius: u.orbitRadius,
        orbitY: u.position[1] * 0.85,
        orbitSpeed: u.orbitSpeed,
        textures: [map, bumpMap],
      });
    });

    // Dynamic Incursion Arcs group (rebuilt only when links change)
    const arcsGroup = new THREE.Group();
    scene.add(arcsGroup);
    const arcMeshes: Array<{
      mesh: THREE.Mesh;
      idA: string;
      idB: string;
      mat: THREE.MeshStandardMaterial;
    }> = [];

    const pairSeen = new Set<string>();
    universesRef.current.forEach((u) => {
      if (!u.linkedUniverseId) return;
      const key = [u.id, u.linkedUniverseId].sort().join('::');
      if (pairSeen.has(key)) return;
      pairSeen.add(key);

      const other = universesRef.current.find((x) => x.id === u.linkedUniverseId);
      if (!other) return;

      const isColliding = u.status === 'Colliding' || other.status === 'Colliding';
      const arcColor = isColliding ? 0xe11d48 : 0xd97706;
      const mat = new THREE.MeshStandardMaterial({
        color: arcColor,
        emissive: arcColor,
        emissiveIntensity: 0.95,
        roughness: 0.3,
        metalness: 0.4,
        transparent: true,
        opacity: 0.78,
      });
      const dummyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(0, 1.5, 0),
        new THREE.Vector3(1, 0, 0),
      ]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(dummyCurve, 20, 0.04, 8, false), mat);
      arcsGroup.add(mesh);
      arcMeshes.push({ mesh, idA: u.id, idB: other.id, mat });
    });

    // Raycasting handlers
    const raycaster = new THREE.Raycaster();
    let lastMoveTs = 0;

    const getNormalizedCoords = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _scratchPointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _scratchPointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTs < 55) return;
      lastMoveTs = now;

      const rect = getNormalizedCoords(ev);
      raycaster.setFromCamera(_scratchPointer, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);

      if (hits.length > 0) {
        const uid = hits[0].object.userData.universeId as string;
        const found = universesRef.current.find((item) => item.id === uid);
        if (found) {
          renderer.domElement.style.cursor = 'pointer';
          setHoveredLabel({
            code: found.code,
            name: found.name,
            status: found.status,
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
          });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHoveredLabel(null);
    };

    const handlePointerDown = (ev: PointerEvent) => {
      getNormalizedCoords(ev);
      raycaster.setFromCamera(_scratchPointer, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.universeId as string;
        if (uid && onSelectRef.current) {
          onSelectRef.current(uid);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop paced properly for both GPU and software WebGL
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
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

    const updateArcs = () => {
      arcsGroup.visible = showArcsRef.current;
      if (!showArcsRef.current) return;

      for (let i = 0; i < arcMeshes.length; i += 1) {
        const entry = arcMeshes[i];
        const a = nodeEntries.find((n) => n.id === entry.idA);
        const b = nodeEntries.find((n) => n.id === entry.idB);
        if (!a || !b) continue;

        const midX = (a.group.position.x + b.group.position.x) * 0.5;
        const midY = (a.group.position.y + b.group.position.y) * 0.5 + 1.75;
        const midZ = (a.group.position.z + b.group.position.z) * 0.5;

        const curve = new THREE.CatmullRomCurve3([
          a.group.position.clone(),
          new THREE.Vector3(midX, midY, midZ),
          b.group.position.clone(),
        ]);
        const nextGeo = new THREE.TubeGeometry(curve, 18, 0.036, 6, false);
        entry.mesh.geometry.dispose();
        entry.mesh.geometry = nextGeo;
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) * 0.001, 0.12);
      lastTime = now;
      elapsed += delta;

      const isLocked = lockdownRef.current;
      const speedScale = isLocked ? 0.25 : 1;

      // Rotate central containment core
      gimbal1.rotation.z += delta * 0.26 * speedScale;
      gimbal2.rotation.y -= delta * 0.34 * speedScale;
      gimbal3.rotation.z += delta * 0.12 * speedScale;
      cageMesh.rotation.y += delta * 0.18 * speedScale;
      cageMesh.rotation.x += delta * 0.08 * speedScale;
      innerSphereMat.emissive.setHex(isLocked ? 0xd97706 : 0x10b981);
      coreLight.color.setHex(isLocked ? 0xd97706 : 0x10b981);

      // Update orbiting universe nodes and live status coloring
      for (let i = 0; i < nodeEntries.length; i += 1) {
        const entry = nodeEntries[i];
        const data = universesRef.current.find((u) => u.id === entry.id);
        if (!data) continue;

        const angle = entry.baseAngle + elapsed * entry.orbitSpeed * 0.45 * speedScale;
        entry.group.position.set(
          Math.cos(angle) * entry.orbitRadius,
          entry.orbitY + Math.sin(elapsed * 0.8 + i) * 0.14,
          Math.sin(angle) * entry.orbitRadius
        );
        entry.planet.rotation.y += delta * 0.28;
        entry.ring.rotation.z += delta * 0.18;

        const statusHex = STATUS_HEX[data.status];
        const pMat = entry.planet.material as THREE.MeshStandardMaterial;
        pMat.emissive.setHex(statusHex);
        pMat.emissiveIntensity = data.status === 'Colliding' ? 0.55 : data.status === 'Critical' ? 0.32 : 0.18;
        const rMat = entry.ring.material as THREE.MeshStandardMaterial;
        rMat.color.setHex(statusHex);
        rMat.emissive.setHex(statusHex);

        const isSelected = data.id === selectedIdRef.current;
        entry.selectHalo.visible = isSelected;
        if (isSelected) {
          entry.selectHalo.lookAt(camera.position);
        }
      }

      if (showArcsRef.current && (isSoftwareGl || elapsed < 0.2 || Math.floor(elapsed * 12) !== Math.floor((elapsed - delta) * 12))) {
        updateArcs();
      } else {
        arcsGroup.visible = showArcsRef.current;
      }

      starField.rotation.y += delta * 0.009;

      // Smooth damped camera preset transitions (yields immediately on user drag)
      if (!userMovedCameraRef.current) {
        if (presetRef.current === 'core') {
          _scratchCamPos.set(0, 3.6, 10.2);
          _scratchTarget.set(0, 0, 0);
        } else if (presetRef.current === 'top') {
          _scratchCamPos.set(0, 22.5, 4.5);
          _scratchTarget.set(0, 0, 0);
        } else {
          _scratchCamPos.set(0, compact ? 7.8 : 9.2, compact ? 16.5 : 19.8);
          _scratchTarget.set(0, 0, 0);
        }
        const dampLambda = 3.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _scratchCamPos.x, dampLambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _scratchCamPos.y, dampLambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _scratchCamPos.z, dampLambda, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _scratchTarget.x, dampLambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _scratchTarget.y, dampLambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _scratchTarget.z, dampLambda, delta);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Draw initial arcs immediately before first render
    updateArcs();
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      coreGeos.forEach((g) => g.dispose());
      coreMats.forEach((m) => m.dispose());
      sharedProxyGeo.dispose();
      sharedProxyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      envTex.dispose();

      nodeEntries.forEach((entry) => {
        entry.planet.geometry.dispose();
        (entry.planet.material as THREE.Material).dispose();
        entry.ring.geometry.dispose();
        (entry.ring.material as THREE.Material).dispose();
        entry.selectHalo.geometry.dispose();
        (entry.selectHalo.material as THREE.Material).dispose();
        entry.orbitLine.geometry.dispose();
        (entry.orbitLine.material as THREE.Material).dispose();
        entry.textures.forEach((t) => t.dispose());
      });

      arcMeshes.forEach((a) => {
        a.mesh.geometry.dispose();
        a.mat.dispose();
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  if (contextLost) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#06080b] ${className}`}>
        <img
          src={HERO_BACKDROP_URL}
          alt="Intersecting multiverse horizons"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080b] via-[#06080b]/40 to-transparent flex items-end p-6">
          <div>
            <p className="font-display text-lg font-semibold text-slate-100">
              Multiverse Horizon View
            </p>
            <p className="text-sm text-slate-400">
              WebGL context unavailable; displaying static orbital projection.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="multiverse-3d-canvas"
      className={`relative w-full h-full overflow-hidden bg-[#06080b] select-none ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {hoveredLabel && (
        <div
          className="pointer-events-none absolute z-20 px-3 py-1.5 rounded border border-white/15 bg-[#0a0e14]/95 text-xs shadow-lg"
          style={{
            left: Math.min(hoveredLabel.x + 14, 900),
            top: Math.max(hoveredLabel.y - 36, 12),
          }}
        >
          <span className="font-mono text-slate-300 mr-2 tabular-nums">
            {hoveredLabel.code}
          </span>
          <span className="font-medium text-white mr-2">{hoveredLabel.name}</span>
          <span
            className={
              hoveredLabel.status === 'Colliding' || hoveredLabel.status === 'Critical'
                ? 'text-rose-400'
                : hoveredLabel.status === 'Elevated'
                ? 'text-amber-400'
                : 'text-emerald-400'
            }
          >
            {hoveredLabel.status}
          </span>
        </div>
      )}
    </div>
  );
};
