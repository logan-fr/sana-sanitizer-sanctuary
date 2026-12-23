import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BottleShape, BottleSpec, EnvironmentId, MoodSpec } from '../data/catalog';
import {
  createCausticTexture,
  createContactShadowTexture,
  createFlutedBumpTexture,
  createLabelTexture,
  createSoftCircleTexture,
  createStoneTexture,
  createStudioEnvMap,
} from './textures';

interface Droplet {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface InclusionParticle {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  speed: number;
  phase: number;
  driftRadius: number;
  maxY: number;
  minY: number;
}

interface RippleRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

/** Smooth bottle silhouette LatheGeometry profile */
function buildBottleProfile(shape: BottleShape, inset = 0): THREE.Vector2[] {
  let pts: [number, number][];

  switch (shape) {
    case 'cylinder':
      pts = [
        [0.0, 0.0],
        [0.64, 0.0],
        [0.72, 0.05],
        [0.73, 0.14],
        [0.73, 2.15],
        [0.7, 2.3],
        [0.54, 2.42],
        [0.34, 2.48],
        [0.27, 2.52],
        [0.27, 2.74],
      ];
      break;
    case 'amber-shoulder':
      pts = [
        [0.0, 0.0],
        [0.68, 0.0],
        [0.78, 0.08],
        [0.8, 0.22],
        [0.8, 1.72],
        [0.76, 1.98],
        [0.62, 2.22],
        [0.42, 2.38],
        [0.28, 2.46],
        [0.28, 2.7],
      ];
      break;
    case 'ceramic-vase':
      pts = [
        [0.0, 0.0],
        [0.5, 0.0],
        [0.58, 0.07],
        [0.72, 0.45],
        [0.82, 1.05],
        [0.78, 1.72],
        [0.6, 2.2],
        [0.38, 2.42],
        [0.28, 2.5],
        [0.28, 2.72],
      ];
      break;
    case 'obsidian-prism':
      pts = [
        [0.0, 0.0],
        [0.66, 0.0],
        [0.75, 0.12],
        [0.78, 1.9],
        [0.64, 2.26],
        [0.4, 2.44],
        [0.28, 2.5],
        [0.28, 2.74],
      ];
      break;
    case 'fluted-decanter':
      pts = [
        [0.0, 0.0],
        [0.62, 0.0],
        [0.74, 0.08],
        [0.72, 0.22],
        [0.72, 2.22],
        [0.66, 2.4],
        [0.46, 2.55],
        [0.31, 2.63],
        [0.27, 2.86],
      ];
      break;
    case 'apothecary':
    default:
      pts = [
        [0.0, 0.0],
        [0.66, 0.0],
        [0.76, 0.07],
        [0.78, 0.18],
        [0.78, 1.88],
        [0.75, 2.08],
        [0.62, 2.28],
        [0.42, 2.42],
        [0.27, 2.5],
        [0.27, 2.74],
      ];
      break;
  }

  return pts.map(([r, y], idx) => {
    if (inset === 0) return new THREE.Vector2(r, y);
    if (idx === 0) return new THREE.Vector2(0, y + inset * 1.4);
    const nr = Math.max(0.0, r - inset);
    const ny = idx === pts.length - 1 ? y : y + (idx < 3 ? inset * 1.1 : 0);
    return new THREE.Vector2(nr, ny);
  });
}

function getBottleMetrics(shape: BottleShape) {
  switch (shape) {
    case 'cylinder':
      return { radius: 0.73, labelY: 1.16, labelH: 1.02, neckY: 2.74, liquidTop: 1.98 };
    case 'amber-shoulder':
      return { radius: 0.8, labelY: 1.02, labelH: 0.96, neckY: 2.7, liquidTop: 1.82 };
    case 'ceramic-vase':
      return { radius: 0.82, labelY: 1.18, labelH: 0.84, neckY: 2.72, liquidTop: 1.75 };
    case 'obsidian-prism':
      return { radius: 0.77, labelY: 1.08, labelH: 0.98, neckY: 2.74, liquidTop: 1.86 };
    case 'fluted-decanter':
      return { radius: 0.72, labelY: 1.24, labelH: 0.98, neckY: 2.86, liquidTop: 2.06 };
    case 'apothecary':
    default:
      return { radius: 0.78, labelY: 1.08, labelH: 0.98, neckY: 2.74, liquidTop: 1.86 };
  }
}

export class SanitizerScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envMap: THREE.Texture;
  private rafId: number | null = null;
  private clock = new THREE.Clock();

  // Groups
  private bottleRoot = new THREE.Group();
  private pumpHeadGroup = new THREE.Group();
  private botanicalGroup = new THREE.Group();
  private envPropsGroup = new THREE.Group();
  private dropletsGroup = new THREE.Group();
  private ripplesGroup = new THREE.Group();

  // Animated environment upgrade refs
  private smokeParticles: { mesh: THREE.Mesh; life: number; maxLife: number; driftX: number; driftZ: number }[] = [];
  private candleFlames: { mesh: THREE.Mesh; light: THREE.PointLight; phase: number; baseY: number; baseInt: number }[] = [];
  private lotusFlowers: { group: THREE.Group; baseAngle: number; radius: number; bobPhase: number }[] = [];
  private currentEnvId: EnvironmentId = 'minimal';

  // Reusable textures
  private softCircleTex: THREE.CanvasTexture;
  private causticTex: THREE.CanvasTexture;
  private flutedBumpTex: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;

  // Dynamic mood refs
  private skyMat!: THREE.ShaderMaterial;
  private plinthTopMat!: THREE.MeshStandardMaterial;
  private plinthSideMat!: THREE.MeshStandardMaterial;
  private archMat!: THREE.MeshStandardMaterial;
  private causticMat!: THREE.MeshBasicMaterial;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private dustMat!: THREE.PointsMaterial;
  private dustPoints!: THREE.Points;
  private vaseMat!: THREE.MeshStandardMaterial;
  private leafMat!: THREE.MeshStandardMaterial;

  // Dynamic bottle refs
  private liquidSurfaceMesh: THREE.Mesh | null = null;
  private inclusions: InclusionParticle[] = [];
  private droplets: Droplet[] = [];
  private ripples: RippleRing[] = [];
  private currentBottle: BottleSpec;
  private nozzleTipWorld = new THREE.Vector3(0.75, 3.22, 0);

  // Spring physics for tactile pump & liquid slosh
  private pumpOffset = 0;
  private pumpVel = 0;
  private bottleTilt = new THREE.Vector2(0, 0);
  private bottleTiltVel = new THREE.Vector2(0, 0);
  private bottleBounceY = 0;
  private bottleBounceVel = 0;
  private liquidSlosh = new THREE.Vector2(0, 0);
  private liquidSloshVel = new THREE.Vector2(0, 0);
  private swapProgress = 1;
  private lastCamAzimuth = 0;

  // Interaction
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private onBottlePump?: () => void;
  private breathActive = false;
  private breathScale = 0;
  private breathRingMesh!: THREE.Mesh;
  private breathRingMat!: THREE.MeshBasicMaterial;
  private causticMesh!: THREE.Mesh;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialBottle: BottleSpec,
    initialMood: MoodSpec,
    onBottlePump?: () => void
  ) {
    this.container = container;
    this.currentBottle = initialBottle;
    this.onBottlePump = onBottlePump;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialMood.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(initialMood.fogColor, initialMood.fogDensity);

    this.envMap = createStudioEnvMap(this.renderer);
    this.scene.environment = this.envMap;

    this.softCircleTex = createSoftCircleTexture();
    this.causticTex = createCausticTexture();
    this.flutedBumpTex = createFlutedBumpTexture(38);
    this.contactShadowTex = createContactShadowTexture();

    this.camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 60);
    this.applyResponsiveCamera(width, height);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.6;
    this.controls.maxDistance = 13.5;
    this.controls.minPolarAngle = Math.PI * 0.24;
    this.controls.maxPolarAngle = Math.PI * 0.505;
    this.controls.target.set(0, 1.62, 0);
    this.controls.update();

    this.buildEnvironment(initialMood);
    this.buildBotanicalAccent(initialMood);
    this.buildDustMotes(initialMood);
    this.buildBreathRing();

    this.scene.add(this.bottleRoot);
    this.scene.add(this.envPropsGroup);
    this.scene.add(this.dropletsGroup);
    this.scene.add(this.ripplesGroup);

    this.setBottle(initialBottle, false);
    this.setMood(initialMood);
    this.setEnvironment('minimal');

    // Pointer interaction for direct click-to-pump on bottle
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    this.animate();
  }

  private buildEnvironment(mood: MoodSpec) {
    // 1. Gradient sky dome shader
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(mood.skyTop) },
        uMid: { value: new THREE.Color(mood.skyMid) },
        uBottom: { value: new THREE.Color(mood.skyBottom) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp((normalize(vWorldPos).y + 0.35) / 1.15, 0.0, 1.0);
          vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.42, h));
          col = mix(col, uTop, smoothstep(0.42, 1.0, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(28, 32, 24), this.skyMat);
    this.scene.add(skyDome);

    // 2. Soft architectural curved backdrop alcove
    const archGeo = new THREE.CylinderGeometry(7.8, 7.8, 12, 48, 1, true, Math.PI * 0.55, Math.PI * 0.9);
    this.archMat = new THREE.MeshStandardMaterial({
      color: mood.archColor,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.BackSide,
    });
    const archWall = new THREE.Mesh(archGeo, this.archMat);
    archWall.position.set(0, 4.2, -1.6);
    archWall.receiveShadow = true;
    this.scene.add(archWall);

    // 3. Sculpted circular travertine plinth
    const stoneTex = createStoneTexture(mood.plinthTop, 0.075);
    this.plinthTopMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: '#ffffff',
      roughness: mood.plinthRoughness,
      metalness: 0.03,
    });
    this.plinthSideMat = new THREE.MeshStandardMaterial({
      color: mood.plinthSide,
      roughness: mood.plinthRoughness + 0.08,
      metalness: 0.02,
    });

    const plinthMain = new THREE.Mesh(
      new THREE.CylinderGeometry(2.55, 2.62, 0.42, 72),
      [this.plinthSideMat, this.plinthTopMat, this.plinthSideMat]
    );
    plinthMain.position.y = -0.21;
    plinthMain.receiveShadow = true;
    plinthMain.castShadow = true;
    this.scene.add(plinthMain);

    // Thin stepped chamfer ring on top edge for architectural precision
    const bevelRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.54, 0.018, 12, 72),
      this.plinthSideMat
    );
    bevelRing.rotation.x = Math.PI / 2;
    bevelRing.position.y = -0.008;
    this.scene.add(bevelRing);

    // Recessed plinth pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 3.2, 56),
      this.plinthSideMat
    );
    pedestal.position.y = -2.0;
    pedestal.receiveShadow = true;
    this.scene.add(pedestal);

    // Wide serene floor below
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(24, 48),
      new THREE.MeshStandardMaterial({
        color: mood.skyBottom,
        roughness: 0.96,
        metalness: 0.0,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.4;
    this.scene.add(floor);

    // 4. Soft grounded contact shadow + radial glass caustic glow on plinth surface
    const bottleShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 2.35),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    bottleShadow.rotation.x = -Math.PI / 2;
    bottleShadow.position.set(0, 0.002, 0);
    this.scene.add(bottleShadow);

    this.causticMat = new THREE.MeshBasicMaterial({
      map: this.causticTex,
      color: mood.causticColor,
      transparent: true,
      opacity: mood.causticOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.causticMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), this.causticMat);
    this.causticMesh.rotation.x = -Math.PI / 2;
    this.causticMesh.position.set(-0.22, 0.005, 0.14);
    this.scene.add(this.causticMesh);

    // 5. Three-point luxury lighting rig
    this.hemiLight = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(mood.keyColor, mood.keyIntensity);
    this.keyLight.position.set(...mood.keyPos);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 20;
    const d = 4.2;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.radius = 5;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(mood.fillColor, mood.fillIntensity);
    this.fillLight.position.set(-5.2, 2.8, 3.2);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(mood.rimColor, mood.rimIntensity);
    this.rimLight.position.set(-2.5, 4.4, -5.2);
    this.scene.add(this.rimLight);
  }

  /** Minimal sculptural bud vase + olive/eucalyptus stem for calm editorial framing */
  private buildBotanicalAccent(mood: MoodSpec) {
    this.vaseMat = new THREE.MeshStandardMaterial({
      color: mood.vaseColor,
      roughness: 0.86,
      metalness: 0.02,
    });
    const vaseSpline = new THREE.SplineCurve([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.39, 0.24),
      new THREE.Vector2(0.35, 0.62),
      new THREE.Vector2(0.18, 0.9),
      new THREE.Vector2(0.135, 1.08),
      new THREE.Vector2(0.155, 1.13),
    ]);
    const vase = new THREE.Mesh(new THREE.LatheGeometry(vaseSpline.getPoints(36), 48), this.vaseMat);
    vase.castShadow = true;
    vase.receiveShadow = true;
    this.botanicalGroup.add(vase);

    // Subtle grounded contact shadow beneath bud vase
    const vaseShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    vaseShadow.rotation.x = -Math.PI / 2;
    vaseShadow.position.y = 0.003;
    this.botanicalGroup.add(vaseShadow);

    // Curved delicate stem
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.95, 0),
      new THREE.Vector3(0.08, 1.55, -0.02),
      new THREE.Vector3(0.28, 2.25, 0.06),
      new THREE.Vector3(0.45, 2.85, 0.12),
    ]);
    const stemMat = new THREE.MeshStandardMaterial({
      color: '#6b6757',
      roughness: 0.9,
    });
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 20, 0.017, 8, false), stemMat);
    stem.castShadow = true;
    this.botanicalGroup.add(stem);

    // Sculpted translucent sage leaves
    this.leafMat = new THREE.MeshStandardMaterial({
      color: mood.leafColor,
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const leafGeo = new THREE.SphereGeometry(0.16, 12, 10);
    leafGeo.scale(0.55, 1.6, 0.12);

    const leafSpecs: { t: number; rotZ: number; rotY: number; scale: number }[] = [
      { t: 0.36, rotZ: -0.9, rotY: 0.25, scale: 0.9 },
      { t: 0.48, rotZ: 0.72, rotY: -0.45, scale: 0.95 },
      { t: 0.62, rotZ: -0.85, rotY: 0.6, scale: 1.05 },
      { t: 0.74, rotZ: 0.58, rotY: -0.2, scale: 0.85 },
      { t: 0.88, rotZ: -0.5, rotY: 0.35, scale: 0.72 },
      { t: 0.99, rotZ: 0.18, rotY: -0.1, scale: 0.62 },
    ];
    leafSpecs.forEach(({ t, rotZ, rotY, scale }) => {
      const p = stemCurve.getPoint(t);
      const leaf = new THREE.Mesh(leafGeo, this.leafMat);
      leaf.position.copy(p);
      leaf.rotation.set(0.18, rotY, rotZ);
      leaf.scale.setScalar(scale);
      leaf.castShadow = true;
      this.botanicalGroup.add(leaf);
    });

    // Place harmoniously behind-left of hero bottle
    this.botanicalGroup.position.set(-1.58, 0, -1.05);
    this.botanicalGroup.rotation.y = 0.25;
    this.scene.add(this.botanicalGroup);
  }

  /** Softly drifting backlit sunlit dust motes */
  private buildDustMotes(mood: MoodSpec) {
    const count = 88;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9.0;
      positions[i * 3 + 1] = 0.2 + Math.random() * 4.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dustMat = new THREE.PointsMaterial({
      color: mood.dustColor,
      map: this.softCircleTex,
      size: 0.085,
      transparent: true,
      opacity: mood.dustOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(geo, this.dustMat);
    this.scene.add(this.dustPoints);
  }

  /** Luminous ring for Guided Breathing Mode */
  private buildBreathRing() {
    this.breathRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.breathRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.24, 96),
      this.breathRingMat
    );
    this.breathRingMesh.rotation.x = -Math.PI / 2;
    this.breathRingMesh.position.y = 0.015;
    this.scene.add(this.breathRingMesh);
  }

  private clearBottleGroup() {
    this.inclusions = [];
    this.liquidSurfaceMesh = null;
    while (this.bottleRoot.children.length > 0) {
      const child = this.bottleRoot.children[0];
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
              if (m.map && m.map !== this.causticTex && m.map !== this.softCircleTex) {
                m.map.dispose();
              }
            }
            m.dispose();
          });
        }
      });
      this.bottleRoot.remove(child);
    }
    this.pumpHeadGroup = new THREE.Group();
  }

  public setBottle(spec: BottleSpec, animate = true) {
    this.currentBottle = spec;
    this.clearBottleGroup();
    this.clearEnvProps();

    const segs = spec.radialSegments ?? 64;
    const metrics = getBottleMetrics(spec.shape);

    // 1. Inner liquid volume (only visible for glass/translucent editions)
    if (!spec.isOpaqueCeramic) {
      const liquidPts = buildBottleProfile(spec.shape, 0.058).filter(
        (p) => p.y <= metrics.liquidTop
      );
      liquidPts.push(new THREE.Vector2(Math.max(0.55, metrics.radius - 0.068), metrics.liquidTop));

      const liquidGeo = new THREE.LatheGeometry(liquidPts, segs);
      const liquidMat = new THREE.MeshPhysicalMaterial({
        color: spec.liquidColor,
        roughness: 0.16,
        metalness: 0.0,
        transparent: true,
        opacity: Math.max(0.26, spec.liquidOpacity * 0.65),
        emissive: spec.liquidEmissive ? new THREE.Color(spec.liquidEmissive) : new THREE.Color(0x000000),
        emissiveIntensity: spec.liquidEmissiveIntensity ?? 0,
        depthWrite: false,
      });
      const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
      liquidMesh.renderOrder = 1;
      this.bottleRoot.add(liquidMesh);

      // Meniscus top disc that sloshes softly & catches studio highlight
      const meniscusGeo = new THREE.CircleGeometry(metrics.radius - 0.065, segs);
      const meniscusMat = new THREE.MeshPhysicalMaterial({
        color: spec.liquidColor,
        roughness: 0.05,
        metalness: 0.08,
        transparent: true,
        opacity: Math.min(0.92, spec.liquidOpacity + 0.18),
        side: THREE.DoubleSide,
        envMapIntensity: 1.8,
      });
      const meniscus = new THREE.Mesh(meniscusGeo, meniscusMat);
      meniscus.rotation.x = -Math.PI / 2;
      meniscus.position.y = metrics.liquidTop;
      meniscus.renderOrder = 2;
      this.liquidSurfaceMesh = meniscus;
      this.bottleRoot.add(meniscus);

      // Thin crisp meniscus rim line so liquid level reads instantly
      const meniscusRim = new THREE.Mesh(
        new THREE.TorusGeometry(metrics.radius - 0.065, 0.011, 10, segs),
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.62,
        })
      );
      meniscusRim.rotation.x = Math.PI / 2;
      meniscusRim.position.y = metrics.liquidTop;
      meniscusRim.renderOrder = 3;
      this.bottleRoot.add(meniscusRim);

      // Curved translucent dip tube inside the bottle
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, metrics.neckY + 0.02, 0),
        new THREE.Vector3(0.01, 1.8, 0.01),
        new THREE.Vector3(0.11, 0.9, 0.04),
        new THREE.Vector3(0.32, 0.16, 0.09),
      ]);
      const tubeMat = new THREE.MeshPhysicalMaterial({
        color: '#f7f9fa',
        roughness: 0.18,
        metalness: 0.08,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      const dipTube = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 22, 0.026, 10, false), tubeMat);
      dipTube.renderOrder = 2;
      this.bottleRoot.add(dipTube);

      // Suspended internal inclusions (micro-bubbles, botanicals, stardust, gold leaf)
      this.buildInclusions(spec, metrics.radius - 0.14, metrics.liquidTop - 0.14);
    }

    // 2. Outer bottle shell (crisp high-contrast physical glass or satin stoneware ceramic)
    const outerPts = buildBottleProfile(spec.shape, 0);
    const outerGeo = new THREE.LatheGeometry(outerPts, segs);
    const outerMat = spec.isOpaqueCeramic
      ? new THREE.MeshPhysicalMaterial({
          color: spec.glassColor,
          roughness: spec.glassRoughness,
          metalness: spec.glassMetalness,
          clearcoat: 0.2,
          clearcoatRoughness: 0.42,
        })
      : new THREE.MeshPhysicalMaterial({
          color: spec.glassColor,
          roughness: spec.glassRoughness,
          metalness: Math.max(spec.glassMetalness, 0.08),
          ior: spec.glassIor,
          reflectivity: 1.0,
          transparent: true,
          opacity: spec.id === 'obsidian-noir' ? 0.68 : spec.id === 'amber-botanical' ? 0.56 : spec.id === 'sage-mist' ? 0.48 : 0.24,
          clearcoat: 1.0,
          clearcoatRoughness: spec.glassRoughness * 0.55,
          envMapIntensity: 2.05,
          depthWrite: false,
          bumpMap: spec.isFluted ? this.flutedBumpTex : undefined,
          bumpScale: spec.isFluted ? 0.055 : 0,
        });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.castShadow = true;
    outerMesh.receiveShadow = true;
    outerMesh.renderOrder = 3;
    this.bottleRoot.add(outerMesh);

    // Subtle solid glass base thickness disk + glowing rim for unmistakable glass weight
    if (!spec.isOpaqueCeramic) {
      const baseGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(metrics.radius * 0.88, metrics.radius * 0.82, 0.16, segs),
        new THREE.MeshPhysicalMaterial({
          color: spec.attenuationColor,
          roughness: 0.08,
          metalness: 0.12,
          transparent: true,
          opacity: 0.46,
          envMapIntensity: 2.2,
          clearcoat: 1.0,
        })
      );
      baseGlass.position.y = 0.08;
      baseGlass.renderOrder = 2;
      this.bottleRoot.add(baseGlass);
    }

    // 3. Curved editorial apothecary label
    const labelTex = createLabelTexture(spec);
    const labelRadius = metrics.radius + (spec.shape === 'obsidian-prism' ? 0.012 : 0.008);
    const labelArc = Math.PI * 0.98;
    const labelGeo = new THREE.CylinderGeometry(
      labelRadius,
      labelRadius,
      metrics.labelH,
      48,
      1,
      true,
      -labelArc / 2,
      labelArc
    );
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.y = metrics.labelY;
    labelMesh.rotation.y = 0; // faces +Z front toward viewer
    labelMesh.renderOrder = 4;
    this.bottleRoot.add(labelMesh);

    // 4. Precision collar & metallic accent ring
    const collarMat = new THREE.MeshStandardMaterial({
      color: spec.collarColor,
      metalness: spec.collarMetalness,
      roughness: spec.collarRoughness,
    });
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.325, 0.345, 0.34, 48),
      collarMat
    );
    collar.position.y = metrics.neckY - 0.04;
    collar.castShadow = true;
    collar.receiveShadow = true;
    this.bottleRoot.add(collar);

    // Delicate brushed accent ring
    const ringMat = new THREE.MeshStandardMaterial({
      color: spec.ringAccentColor,
      metalness: 0.94,
      roughness: 0.18,
    });
    const accentRing = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.016, 12, 48), ringMat);
    accentRing.rotation.x = Math.PI / 2;
    accentRing.position.y = metrics.neckY - 0.19;
    this.bottleRoot.add(accentRing);

    // Fine ribbed grip rings on upper collar
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.328, 0.006, 8, 48), collarMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = metrics.neckY + 0.02 + i * 0.036;
      this.bottleRoot.add(rib);
    }

    // 5. Spring-loaded pump stem + sculpted nozzle head
    this.pumpHeadGroup = new THREE.Group();
    const headMat = new THREE.MeshStandardMaterial({
      color: spec.headColor,
      metalness: spec.headMetalness,
      roughness: spec.headRoughness,
    });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.44, 28), collarMat);
    stem.position.y = metrics.neckY + 0.25;
    stem.castShadow = true;
    this.pumpHeadGroup.add(stem);

    // Ergonomic sculpted pump crown
    const crownProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.27, 0.03),
      new THREE.Vector2(0.29, 0.12),
      new THREE.Vector2(0.26, 0.175),
      new THREE.Vector2(0.18, 0.195),
      new THREE.Vector2(0, 0.19),
    ];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(crownProfile, 40), headMat);
    crown.position.y = metrics.neckY + 0.4;
    crown.castShadow = true;
    crown.receiveShadow = true;
    this.pumpHeadGroup.add(crown);

    // Tapered dispensing spout arm
    const spoutArm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.62, 24), headMat);
    spoutArm.rotation.z = Math.PI / 2 + 0.06;
    spoutArm.position.set(0.46, metrics.neckY + 0.475, 0);
    spoutArm.castShadow = true;
    this.pumpHeadGroup.add(spoutArm);

    // Slight downward nozzle tip
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.11, 20), headMat);
    tip.position.set(0.76, metrics.neckY + 0.415, 0);
    tip.rotation.z = 0.14;
    tip.castShadow = true;
    this.pumpHeadGroup.add(tip);

    // Dark recessed aperture dot at tip
    const aperture = new THREE.Mesh(
      new THREE.CircleGeometry(0.022, 16),
      new THREE.MeshBasicMaterial({ color: '#181818' })
    );
    aperture.rotation.x = Math.PI / 2;
    aperture.position.set(0.768, metrics.neckY + 0.358, 0);
    this.pumpHeadGroup.add(aperture);

    // Tag nozzle origin
    this.nozzleTipWorld.set(0.77, metrics.neckY + 0.34, 0);
    this.bottleRoot.add(this.pumpHeadGroup);

    if (animate) {
      this.swapProgress = 0;
      this.bottleBounceVel = 2.6;
      this.liquidSloshVel.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9);
      this.spawnRipple();
    }
  }

  private buildInclusions(spec: BottleSpec, maxR: number, maxY: number) {
    const count = spec.inclusionCount;
    const isFlat = spec.inclusionType === 'goldleaf' || spec.inclusionType === 'botanical';
    const baseGeo = isFlat
      ? new THREE.PlaneGeometry(0.055, 0.032)
      : new THREE.SphereGeometry(spec.inclusionType === 'stardust' ? 0.016 : 0.022, 8, 8);

    const mat = new THREE.MeshStandardMaterial({
      color: spec.inclusionColor,
      emissive: new THREE.Color(spec.inclusionColor),
      emissiveIntensity:
        spec.inclusionType === 'goldleaf' || spec.inclusionType === 'stardust' ? 0.65 : 0.18,
      roughness: spec.inclusionType === 'goldleaf' ? 0.2 : 0.35,
      metalness: spec.inclusionType === 'goldleaf' ? 0.95 : 0.05,
      transparent: true,
      opacity: spec.inclusionType === 'bubbles' ? 0.42 : 0.82,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(baseGeo, mat);
      const r = Math.sqrt(Math.random()) * maxR;
      const a = Math.random() * Math.PI * 2;
      const y = 0.24 + Math.random() * (maxY - 0.24);
      const scale = 0.55 + Math.random() * 1.15;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.scale.setScalar(scale);
      if (isFlat) {
        m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      }
      m.renderOrder = 2;
      this.bottleRoot.add(m);
      this.inclusions.push({
        mesh: m,
        basePos: m.position.clone(),
        speed: 0.08 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        driftRadius: 0.015 + Math.random() * 0.035,
        minY: 0.24,
        maxY,
      });
    }
  }

  private clearEnvProps() {
    this.smokeParticles = [];
    this.candleFlames = [];
    this.lotusFlowers = [];
    while (this.envPropsGroup.children.length > 0) {
      const child = this.envPropsGroup.children[0];
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      this.envPropsGroup.remove(child);
    }
  }

  /** Builds progressive luxury 3D environment upgrades around the sanitizer plinth */
  public setEnvironment(envId: EnvironmentId) {
    this.currentEnvId = envId;
    this.clearEnvProps();

    const tier =
      envId === 'lotus-conservatory'
        ? 4
        : envId === 'candlelit-spa'
          ? 3
          : envId === 'zen-sanctuary'
            ? 2
            : 1;

    // Tier 2+: Stacked Zen River Stones + Ceramic Incense Dish with wisps of rising smoke
    if (tier >= 2) {
      const stoneGroup = new THREE.Group();
      const stonePalette = ['#8c8b84', '#6f716a', '#9ea096'];
      const stoneSpecs: { y: number; sx: number; sy: number; sz: number; rx: number; rz: number }[] = [
        { y: 0.085, sx: 0.34, sy: 0.095, sz: 0.28, rx: 0.02, rz: -0.04 },
        { y: 0.225, sx: 0.24, sy: 0.075, sz: 0.21, rx: -0.03, rz: 0.06 },
        { y: 0.335, sx: 0.145, sy: 0.055, sz: 0.13, rx: 0.04, rz: -0.02 },
      ];
      stoneSpecs.forEach((st, idx) => {
        const mat = new THREE.MeshStandardMaterial({
          color: stonePalette[idx],
          roughness: 0.88,
          metalness: 0.02,
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), mat);
        mesh.scale.set(st.sx, st.sy, st.sz);
        mesh.position.set(idx * 0.015, st.y, 0);
        mesh.rotation.set(st.rx, idx * 0.8, st.rz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        stoneGroup.add(mesh);
      });

      const stoneShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.8),
        new THREE.MeshBasicMaterial({ map: this.contactShadowTex, transparent: true, opacity: 0.62, depthWrite: false })
      );
      stoneShadow.rotation.x = -Math.PI / 2;
      stoneShadow.position.y = 0.004;
      stoneGroup.add(stoneShadow);

      stoneGroup.position.set(1.52, 0, -0.78);
      this.envPropsGroup.add(stoneGroup);

      // Minimal stoneware incense dish + tilted sandalwood stick + glowing ember
      const dishGroup = new THREE.Group();
      const dishMat = new THREE.MeshStandardMaterial({ color: '#d5cdc0', roughness: 0.72, metalness: 0.04 });
      const dishPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.28, 0.045),
        new THREE.Vector2(0.29, 0.075),
        new THREE.Vector2(0.26, 0.078),
        new THREE.Vector2(0.16, 0.025),
        new THREE.Vector2(0, 0.02),
      ];
      const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 32), dishMat);
      dish.castShadow = true;
      dish.receiveShadow = true;
      dishGroup.add(dish);

      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.011, 0.62, 10),
        new THREE.MeshStandardMaterial({ color: '#6b4e38', roughness: 0.9 })
      );
      stick.position.set(0.08, 0.28, 0);
      stick.rotation.z = -0.32;
      stick.castShadow = true;
      dishGroup.add(stick);

      const ember = new THREE.Mesh(
        new THREE.SphereGeometry(0.014, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#ff8a47' })
      );
      ember.position.set(0.175, 0.57, 0);
      dishGroup.add(ember);

      // Wispy rising incense smoke sprites
      for (let i = 0; i < 16; i++) {
        const sMat = new THREE.MeshBasicMaterial({
          map: this.softCircleTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), sMat);
        const maxLife = 3.8 + Math.random() * 1.6;
        sMesh.position.set(0.175, 0.6, 0);
        dishGroup.add(sMesh);
        this.smokeParticles.push({
          mesh: sMesh,
          life: (i / 16) * maxLife,
          maxLife,
          driftX: (Math.random() - 0.5) * 0.08,
          driftZ: (Math.random() - 0.5) * 0.06,
        });
      }

      dishGroup.position.set(1.22, 0, 0.72);
      this.envPropsGroup.add(dishGroup);
    }

    // Tier 3+: Warm flickering beeswax spa pillar candles with real golden rim bounce
    if (tier >= 3) {
      const candleSpecs = [
        { pos: [-1.18, 0, 0.88] as [number, number, number], h: 0.62, r: 0.2 },
        { pos: [-1.62, 0, 0.42] as [number, number, number], h: 0.44, r: 0.17 },
      ];
      candleSpecs.forEach((c, idx) => {
        const cg = new THREE.Group();

        const coaster = new THREE.Mesh(
          new THREE.CylinderGeometry(c.r + 0.07, c.r + 0.08, 0.028, 28),
          new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.8 })
        );
        coaster.position.y = 0.014;
        coaster.receiveShadow = true;
        cg.add(coaster);

        const wax = new THREE.Mesh(
          new THREE.CylinderGeometry(c.r, c.r * 1.02, c.h, 28),
          new THREE.MeshPhysicalMaterial({
            color: '#f5e8d0',
            emissive: new THREE.Color('#ffbd6b'),
            emissiveIntensity: 0.28,
            roughness: 0.52,
            transparent: true,
            opacity: 0.94,
          })
        );
        wax.position.y = c.h / 2 + 0.028;
        wax.castShadow = true;
        wax.receiveShadow = true;
        cg.add(wax);

        const wick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6),
          new THREE.MeshBasicMaterial({ color: '#2b241d' })
        );
        wick.position.y = c.h + 0.06;
        cg.add(wick);

        const flameGeo = new THREE.SphereGeometry(0.042, 12, 12);
        flameGeo.scale(0.65, 1.9, 0.65);
        const flame = new THREE.Mesh(
          flameGeo,
          new THREE.MeshBasicMaterial({ color: '#ffdf8e' })
        );
        flame.position.y = c.h + 0.145;
        cg.add(flame);

        const light = new THREE.PointLight('#ffbd66', 0.95, 5.2, 2);
        light.position.y = c.h + 0.24;
        cg.add(light);

        cg.position.set(...c.pos);
        this.envPropsGroup.add(cg);
        this.candleFlames.push({
          mesh: flame,
          light,
          phase: idx * 2.1,
          baseY: c.h + 0.145,
          baseInt: 0.95,
        });
      });
    }

    // Tier 4: Shallow Reflecting Water Basin Rim + Floating Lotus Blossoms
    if (tier >= 4) {
      const curbMat = new THREE.MeshStandardMaterial({ color: '#6b706d', roughness: 0.58, metalness: 0.08 });
      const outerCurb = new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.14, 16, 72), curbMat);
      outerCurb.rotation.x = Math.PI / 2;
      outerCurb.position.y = -0.14;
      this.envPropsGroup.add(outerCurb);

      const waterMat = new THREE.MeshPhysicalMaterial({
        color: '#7ca7ac',
        roughness: 0.06,
        metalness: 0.22,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.78,
        envMapIntensity: 2.1,
      });
      const waterRing = new THREE.Mesh(new THREE.RingGeometry(2.58, 3.4, 72), waterMat);
      waterRing.rotation.x = -Math.PI / 2;
      waterRing.position.y = -0.11;
      this.envPropsGroup.add(waterRing);

      const padMat = new THREE.MeshStandardMaterial({ color: '#5c7c66', roughness: 0.65, side: THREE.DoubleSide });
      const petalMat = new THREE.MeshStandardMaterial({
        color: '#f7dce1',
        emissive: new THREE.Color('#e8b8c4'),
        emissiveIntensity: 0.14,
        roughness: 0.55,
        side: THREE.DoubleSide,
      });
      const centerMat = new THREE.MeshStandardMaterial({
        color: '#f0cb68',
        emissive: new THREE.Color('#e5b43c'),
        emissiveIntensity: 0.25,
        roughness: 0.4,
      });

      const angles = [0.55, 1.85, 3.25, 4.95];
      angles.forEach((angle, idx) => {
        const lg = new THREE.Group();
        const r = 2.98 + (idx % 2) * 0.12;

        const pad = new THREE.Mesh(new THREE.CircleGeometry(0.28, 22, 0.25, Math.PI * 1.84), padMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.y = 0.008;
        lg.add(pad);

        const petalGeo = new THREE.SphereGeometry(0.085, 10, 8);
        petalGeo.scale(0.6, 0.25, 1.4);
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          const petal = new THREE.Mesh(petalGeo, petalMat);
          petal.position.set(Math.cos(a) * 0.085, 0.055, Math.sin(a) * 0.085);
          petal.rotation.y = -a + Math.PI / 2;
          petal.rotation.x = -0.35;
          lg.add(petal);
        }
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2 + 0.26;
          const petal = new THREE.Mesh(petalGeo, petalMat);
          petal.scale.setScalar(0.75);
          petal.position.set(Math.cos(a) * 0.05, 0.085, Math.sin(a) * 0.05);
          petal.rotation.y = -a + Math.PI / 2;
          petal.rotation.x = -0.68;
          lg.add(petal);
        }

        const core = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), centerMat);
        core.position.y = 0.09;
        lg.add(core);

        lg.position.set(Math.cos(angle) * r, -0.098, Math.sin(angle) * r);
        this.envPropsGroup.add(lg);
        this.lotusFlowers.push({ group: lg, baseAngle: angle, radius: r, bobPhase: idx * 1.6 });
      });
    }
  }

  public getEnvironmentId(): EnvironmentId {
    return this.currentEnvId;
  }

  public setMood(mood: MoodSpec) {
    this.skyMat.uniforms.uTop.value.set(mood.skyTop);
    this.skyMat.uniforms.uMid.value.set(mood.skyMid);
    this.skyMat.uniforms.uBottom.value.set(mood.skyBottom);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(mood.fogColor);
      this.scene.fog.density = mood.fogDensity;
    }

    if (this.plinthTopMat.map) this.plinthTopMat.map.dispose();
    this.plinthTopMat.map = createStoneTexture(mood.plinthTop, mood.isDark ? 0.055 : 0.075);
    this.plinthTopMat.roughness = mood.plinthRoughness;
    this.plinthTopMat.needsUpdate = true;

    this.plinthSideMat.color.set(mood.plinthSide);
    this.plinthSideMat.roughness = mood.plinthRoughness + 0.08;
    this.archMat.color.set(mood.archColor);

    this.keyLight.color.set(mood.keyColor);
    this.keyLight.intensity = mood.keyIntensity;
    this.keyLight.position.set(...mood.keyPos);

    this.fillLight.color.set(mood.fillColor);
    this.fillLight.intensity = mood.fillIntensity;

    this.rimLight.color.set(mood.rimColor);
    this.rimLight.intensity = mood.rimIntensity;

    this.hemiLight.color.set(mood.hemiSky);
    this.hemiLight.groundColor.set(mood.hemiGround);
    this.hemiLight.intensity = mood.hemiIntensity;

    this.renderer.toneMappingExposure = mood.exposure;

    this.causticMat.color.set(mood.causticColor);
    this.causticMat.opacity = mood.causticOpacity;
    this.dustMat.color.set(mood.dustColor);
    this.dustMat.opacity = mood.dustOpacity;
    this.vaseMat.color.set(mood.vaseColor);
    this.leafMat.color.set(mood.leafColor);
  }

  public setBreathState(active: boolean, normalizedScale: number) {
    this.breathActive = active;
    this.breathScale = normalizedScale;
  }

  /** Trigger tactile pump depression, gel/mist arc, liquid slosh, and stone ripple */
  public triggerPump() {
    this.pumpVel -= 4.9;
    this.bottleBounceVel -= 0.45;
    this.liquidSloshVel.x += (Math.random() - 0.5) * 1.4;
    this.liquidSloshVel.y += 1.15;

    const tipWorld = this.nozzleTipWorld.clone();
    this.bottleRoot.localToWorld(tipWorld);

    const isMist =
      this.currentBottle.pumpStyle === 'mist' ||
      this.currentBottle.pumpStyle === 'silk' ||
      this.currentBottle.pumpStyle === 'gold-mist';
    const count = isMist ? 28 : 10;

    for (let i = 0; i < count; i++) {
      const radius = isMist
        ? 0.018 + Math.random() * 0.022
        : 0.032 + Math.random() * 0.026;
      const geo = new THREE.SphereGeometry(radius, 10, 10);
      const mat = new THREE.MeshPhysicalMaterial({
        color: this.currentBottle.dropletColor,
        emissive: new THREE.Color(this.currentBottle.dropletEmissive),
        emissiveIntensity: this.currentBottle.pumpStyle === 'gold-mist' ? 0.45 : 0.12,
        roughness: 0.08,
        metalness: this.currentBottle.pumpStyle === 'gold-mist' ? 0.55 : 0.0,
        transparent: true,
        opacity: isMist ? 0.72 : 0.88,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(tipWorld);
      if (isMist) {
        mesh.position.x += (Math.random() - 0.5) * 0.04;
        mesh.position.z += (Math.random() - 0.5) * 0.04;
      }

      const spread = isMist ? 0.85 : 0.25;
      const vel = new THREE.Vector3(
        (isMist ? 0.65 : 0.28) + (Math.random() - 0.5) * spread,
        isMist ? 0.15 + (Math.random() - 0.5) * 0.7 : -0.35 - Math.random() * 0.35,
        (Math.random() - 0.5) * spread
      );

      this.dropletsGroup.add(mesh);
      this.droplets.push({
        mesh,
        vel,
        life: 0,
        maxLife: isMist ? 1.05 + Math.random() * 0.55 : 0.85 + Math.random() * 0.25,
        baseScale: 1,
      });
    }

    this.spawnRipple();
  }

  private spawnRipple() {
    const mat = new THREE.MeshBasicMaterial({
      color: this.currentBottle.dropletColor,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.82, 64), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.012;
    this.ripplesGroup.add(mesh);
    this.ripples.push({ mesh, life: 0, maxLife: 1.55 });
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.bottleRoot, true);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return; // user was orbiting, not clicking

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.bottleRoot, true);
    if (hits.length > 0) {
      this.onBottlePump?.();
    }
  };

  private applyResponsiveCamera(width: number, height: number) {
    const aspect = width / Math.max(1, height);
    // Give generous editorial breathing room on both desktop landscape and mobile portrait viewports
    const dist = aspect < 0.9 ? 10.6 : aspect < 1.25 ? 8.8 : 7.8;
    const x = dist * 0.23;
    const y = dist * 0.34;
    const z = dist * 0.94;
    this.camera.position.set(x, y, z);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.controls.update();

    // React liquid slosh subtly to camera orbit velocity
    const az = this.controls.getAzimuthalAngle();
    const dAz = az - this.lastCamAzimuth;
    this.lastCamAzimuth = az;
    if (Math.abs(dAz) < 0.3) {
      this.liquidSloshVel.x += dAz * 2.2;
    }

    // Spring-damper for pump depression
    const pumpK = 115;
    const pumpD = 12;
    this.pumpVel += (-pumpK * this.pumpOffset - pumpD * this.pumpVel) * dt;
    this.pumpOffset = Math.max(-0.24, Math.min(0.05, this.pumpOffset + this.pumpVel * dt));
    this.pumpHeadGroup.position.y = this.pumpOffset;

    // Gentle bottle bounce & swap entrance
    this.bottleBounceVel += (-95 * this.bottleBounceY - 11 * this.bottleBounceVel) * dt;
    this.bottleBounceY += this.bottleBounceVel * dt;
    if (this.swapProgress < 1) {
      this.swapProgress = Math.min(1, this.swapProgress + dt * 2.6);
    }
    const ease = 1 - Math.pow(1 - this.swapProgress, 3);
    const s = 0.86 + 0.14 * ease;
    this.bottleRoot.scale.set(s, s, s);
    this.bottleRoot.position.y = this.bottleBounceY * 0.05 + (1 - ease) * 0.25;
    this.bottleRoot.rotation.y = (1 - ease) * -0.45 + Math.sin(elapsed * 0.28) * 0.04;

    // Bottle micro-tilt on pump
    this.bottleTiltVel.x += (-65 * this.bottleTilt.x - 10 * this.bottleTiltVel.x) * dt;
    this.bottleTiltVel.y += (-65 * this.bottleTilt.y - 10 * this.bottleTiltVel.y) * dt;
    this.bottleTilt.addScaledVector(this.bottleTiltVel, dt);
    this.bottleRoot.rotation.x = this.bottleTilt.x;
    this.bottleRoot.rotation.z = this.bottleTilt.y;

    // Liquid surface slosh
    this.liquidSloshVel.x += (-40 * this.liquidSlosh.x - 5.2 * this.liquidSloshVel.x) * dt;
    this.liquidSloshVel.y += (-40 * this.liquidSlosh.y - 5.2 * this.liquidSloshVel.y) * dt;
    this.liquidSlosh.addScaledVector(this.liquidSloshVel, dt);
    if (this.liquidSurfaceMesh) {
      this.liquidSurfaceMesh.rotation.x =
        -Math.PI / 2 + Math.sin(elapsed * 1.1) * 0.015 + this.liquidSlosh.y * 0.09;
      this.liquidSurfaceMesh.rotation.y =
        Math.cos(elapsed * 0.9) * 0.015 + this.liquidSlosh.x * 0.09;
    }

    // Internal floating inclusions (rising bubbles, drifting botanicals, shimmering gold leaf)
    for (const p of this.inclusions) {
      const yRange = p.maxY - p.minY;
      const offsetY = ((elapsed * p.speed + p.phase) % yRange) + p.minY;
      p.mesh.position.y = offsetY;
      p.mesh.position.x =
        p.basePos.x + Math.sin(elapsed * 0.7 + p.phase) * p.driftRadius;
      p.mesh.position.z =
        p.basePos.z + Math.cos(elapsed * 0.55 + p.phase) * p.driftRadius;
      if (this.currentBottle.inclusionType === 'goldleaf' || this.currentBottle.inclusionType === 'botanical') {
        p.mesh.rotation.x += dt * 0.35;
        p.mesh.rotation.y += dt * 0.5;
      }
    }

    // Droplets ballistic motion
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.life += dt;
      d.vel.y -= 2.4 * dt; // soft gravity
      d.vel.multiplyScalar(1 - dt * 1.1); // airy drag
      d.mesh.position.addScaledVector(d.vel, dt);

      const t = d.life / d.maxLife;
      const sc = d.baseScale * (1 - t * 0.65);
      d.mesh.scale.setScalar(Math.max(0.01, sc));
      if (d.mesh.material instanceof THREE.MeshPhysicalMaterial) {
        d.mesh.material.opacity = (1 - t) * 0.75;
      }

      if (d.life >= d.maxLife || d.mesh.position.y < -0.1) {
        this.dropletsGroup.remove(d.mesh);
        d.mesh.geometry.dispose();
        if (d.mesh.material instanceof THREE.Material) d.mesh.material.dispose();
        this.droplets.splice(i, 1);
      }
    }

    // Expanding stone ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life += dt;
      const t = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(1 + eased * 1.85);
      if (r.mesh.material instanceof THREE.MeshBasicMaterial) {
        r.mesh.material.opacity = (1 - t) * 0.42;
      }
      if (r.life >= r.maxLife) {
        this.ripplesGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        if (r.mesh.material instanceof THREE.Material) r.mesh.material.dispose();
        this.ripples.splice(i, 1);
      }
    }

    // Breathing botanical branch sway
    this.botanicalGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.022;
    this.botanicalGroup.rotation.x = Math.cos(elapsed * 0.4) * 0.012;

    // Gentle sunlit caustic pulse
    const causticScale = 1 + Math.sin(elapsed * 0.65) * 0.035;
    this.causticMesh.scale.set(causticScale, causticScale, 1);

    // Drifting ambient dust motes
    const pos = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * 0.045;
      if (y > 5.0) y = 0.25;
      const x = pos.getX(i) + Math.sin(elapsed * 0.22 + i) * dt * 0.035;
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;

    // Guided breathing luminous plinth halo
    const targetOpacity = this.breathActive ? 0.42 + this.breathScale * 0.35 : 0;
    this.breathRingMat.opacity += (targetOpacity - this.breathRingMat.opacity) * Math.min(1, dt * 4);
    const ringSc = 0.92 + this.breathScale * 0.95;
    this.breathRingMesh.scale.setScalar(ringSc);

    // Rising wispy incense smoke (Tier 2+)
    for (const sp of this.smokeParticles) {
      sp.life += dt;
      if (sp.life >= sp.maxLife) sp.life -= sp.maxLife;
      const t = sp.life / sp.maxLife;
      sp.mesh.position.set(
        0.175 + Math.sin(elapsed * 0.9 + t * 5) * 0.08 * t + sp.driftX * t * 1.4,
        0.59 + t * 1.45,
        Math.cos(elapsed * 0.65 + t * 4) * 0.06 * t + sp.driftZ * t * 1.4
      );
      sp.mesh.scale.setScalar(0.75 + t * 2.4);
      sp.mesh.lookAt(this.camera.position);
      if (sp.mesh.material instanceof THREE.MeshBasicMaterial) {
        sp.mesh.material.opacity = Math.sin(t * Math.PI) * 0.22;
      }
    }

    // Flickering warm beeswax candle flames (Tier 3+)
    for (const cf of this.candleFlames) {
      const f = Math.sin(elapsed * 8.5 + cf.phase) * 0.5 + Math.sin(elapsed * 14.2 + cf.phase) * 0.3;
      cf.mesh.scale.set(0.65 + f * 0.04, 1.9 + f * 0.22, 0.65 + f * 0.04);
      cf.mesh.position.y = cf.baseY + f * 0.008;
      cf.light.intensity = cf.baseInt + f * 0.22;
    }

    // Gently drifting lotus blossoms (Tier 4)
    for (const lf of this.lotusFlowers) {
      const a = lf.baseAngle + elapsed * 0.04;
      lf.group.position.set(
        Math.cos(a) * lf.radius,
        -0.098 + Math.sin(elapsed * 0.95 + lf.bobPhase) * 0.012,
        Math.sin(a) * lf.radius
      );
      lf.group.rotation.y = a + Math.sin(elapsed * 0.4 + lf.bobPhase) * 0.12;
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.dispose();

    this.clearBottleGroup();
    this.clearEnvProps();
    this.droplets.forEach((d) => {
      d.mesh.geometry.dispose();
      if (d.mesh.material instanceof THREE.Material) d.mesh.material.dispose();
    });
    this.ripples.forEach((r) => {
      r.mesh.geometry.dispose();
      if (r.mesh.material instanceof THREE.Material) r.mesh.material.dispose();
    });

    this.envMap.dispose();
    this.softCircleTex.dispose();
    this.causticTex.dispose();
    this.flutedBumpTex.dispose();
    this.contactShadowTex.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
