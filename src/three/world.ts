import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineSegments,
  Matrix4,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";

import { clampParam, createDefaultLabParams, WEAVE_PARAM, type WeaveParamDetail } from "@/lib/events";
import { clamp, damp, hashSeed, mulberry32, smoothstep, Spring } from "@/lib/math";

import { COLORS, GATES, LAB_PARAMS, PATH_POINTS, STATIONS, WORLD, type WeaveParamKey } from "./config";
import { generateEmbers } from "./embers";
import { pickInitialTier, QualityGovernor, TIERS, type Tier } from "./governor";
import { buildEdges, edgeCountForNodes, generateNodes, type PathFrame } from "./network";
import { computeDimensionHopImpulse, interpolatePalette } from "./palette";
import { buildAnchors, scrollToPathT, type Anchor, type StationRect } from "./path";
import { EMBERS_FRAG, EMBERS_VERT, LINES_FRAG, LINES_VERT, POINTS_FRAG, POINTS_VERT } from "./shaders";
import { buildWebGate } from "./web-gate";

const UP = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);
const UNIT_SCALE = new Vector3(1, 1, 1);

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
}

type Uniform<T> = { value: T };
interface SharedUniforms {
  uTime: Uniform<number>;
  uMotion: Uniform<number>;
  uPointer: Uniform<Vector3>;
  uStress: Uniform<number>;
  uRadius: Uniform<number>;
  uPixelRatio: Uniform<number>;
  uFocus: Uniform<number>;
  uFocusRange: Uniform<number>;
  uCrimson: Uniform<Vector3>;
  uVolt: Uniform<Vector3>;
  uBone: Uniform<Vector3>;
  uChromatic: Uniform<number>;
  uLineScale: Uniform<number>;
}

/**
 * The scroll-driven "Multiverse Weave": a fixed full-page canvas whose camera rides a
 * CatmullRom route as the page scrolls. All per-frame work is imperative and GPU-side
 * (one shared displacement shader); nothing here touches React state.
 */
export class WeaveWorld {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(WORLD.fov, 1, WORLD.near, WORLD.far);
  private readonly reduced: boolean;
  private readonly coarse: boolean;

  // Route
  private readonly curve: CatmullRomCurve3;
  private readonly curveLength: number;
  private readonly frames: { normals: Vector3[]; binormals: Vector3[] };
  private readonly frameSegments = 480;

  // Rendering resources (tracked for explicit disposal)
  private readonly shared: SharedUniforms;
  private readonly geometries: BufferGeometry[] = [];
  private readonly materials: ShaderMaterial[] = [];
  private networkPoints!: Points;
  private networkLines!: LineSegments;
  private emberPoints!: Points;
  private edges!: Uint32Array;
  private readonly cores: Array<{ group: Group; inner: Group; speed: number; tilt: number }> = [];

  // Quality
  private readonly governor: QualityGovernor;
  private tier: Tier;

  // Scroll / camera state
  private anchors: Anchor[] = [
    { scroll: 0, t: 0 },
    { scroll: 1, t: 1 },
  ];
  private scrollY = 0;
  private scrollVel = 0;
  private pathT = 0;
  private cameraInit = false;
  private roll = 0;
  private fov: number = WORLD.fov;
  private baseFov: number = WORLD.fov;
  private readonly look = new Vector3();
  private readonly targetCrimson = new Vector3();
  private readonly targetVolt = new Vector3();
  private readonly targetBone = new Vector3();
  private lastGateT = 0;
  private hopStart = -1e9;

  // Pointer state (NDC)
  private readonly pointer = { x: 0, y: 0 };
  private readonly pointerTarget = { x: 0, y: 0 };
  private pointerActive = false;
  private everHadMousePointer = false;
  private lastPointerAt = -1e9;
  private readonly stress = new Spring(0);

  // Fly-to state for navigation page transitions
  private flyToState: {
    startT: number;
    targetT: number;
    startTime: number;
    duration: number;
  } | null = null;

  // Loop state
  private overclock = false;
  private readonly labTarget: Record<WeaveParamKey, number> = createDefaultLabParams();
  private readonly labCurrent: Record<WeaveParamKey, number> = createDefaultLabParams();
  private raf = 0;
  private lastRender = 0;
  private lastActivity = 0;
  private paused = false;
  private disposed = false;
  private started = false;
  private resizeRaf = 0;

  // Scratch vectors (no per-frame allocation)
  private readonly camBase = new Vector3();
  private readonly lookTarget = new Vector3();
  private readonly tangent = new Vector3();
  private readonly tangent2 = new Vector3();
  private readonly right = new Vector3();
  private readonly upv = new Vector3();
  private readonly tmp = new Vector3();

  constructor(opts: WorldOptions) {
    this.canvas = opts.canvas;
    this.reduced = opts.reducedMotion;
    this.coarse = window.matchMedia("(pointer: coarse)").matches;

    // Throws when WebGL is unavailable — the caller falls back to the CSS background.
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "default",
    });
    this.renderer.setClearColor(COLORS.void, 1);

    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const startLevel = pickInitialTier({
      cores: nav.hardwareConcurrency,
      memoryGb: nav.deviceMemory,
      saveData: nav.connection?.saveData,
      coarsePointer: this.coarse,
      width: window.innerWidth,
      reducedMotion: this.reduced,
    });
    this.governor = new QualityGovernor(TIERS, startLevel);
    this.tier = this.governor.tier;

    this.curve = new CatmullRomCurve3(
      PATH_POINTS.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      "catmullrom",
      0.5,
    );
    this.curveLength = this.curve.getLength();
    const f = this.curve.computeFrenetFrames(this.frameSegments, false);
    this.frames = { normals: f.normals, binormals: f.binormals };

    this.shared = {
      uTime: { value: 0 },
      uMotion: { value: this.reduced ? 0 : 1 },
      uPointer: { value: new Vector3(0, 0, -9999) },
      uStress: { value: 0 },
      uRadius: { value: WORLD.pointerRadius },
      uPixelRatio: { value: 1 },
      uFocus: { value: WORLD.focus },
      uFocusRange: { value: WORLD.focusRange },
      uCrimson: { value: new Vector3(...COLORS.crimson) },
      uVolt: { value: new Vector3(...COLORS.volt) },
      uBone: { value: new Vector3(...COLORS.bone) },
      uChromatic: { value: 0 },
      uLineScale: { value: LAB_PARAMS.lineOpacity.def },
    };

    const initialPal = interpolatePalette(0);
    this.targetCrimson.set(...initialPal.crimson);
    this.targetVolt.set(...initialPal.volt);
    this.targetBone.set(...initialPal.bone);

    this.buildScene();
    this.applyTier(this.tier);
    this.bind();
  }

  // ───────────────────────────── public API ─────────────────────────────

  /** Begin rendering. Safe to call once. */
  start(): void {
    if (this.started || this.disposed) return;
    this.started = true;
    this.resize();
    this.refreshAnchors();
    this.wake();
  }

  setScroll(scrollY: number, velocityPxPerSec: number): void {
    this.scrollY = scrollY;
    // Normalise to roughly −1..1 (≈ 4 viewport-heights per second is "very fast").
    this.scrollVel = clamp(velocityPxPerSec / (window.innerHeight * 4), -1, 1);
    this.wake();
  }

  setPointer(ndcX: number, ndcY: number, active: boolean): void {
    this.pointerTarget.x = clamp(ndcX, -1, 1);
    this.pointerTarget.y = clamp(ndcY, -1, 1);
    this.pointerActive = active;
    this.lastPointerAt = performance.now();
    this.wake();
  }

  setOverclock(enabled: boolean): void {
    this.overclock = enabled;
    if (enabled) {
      this.shared.uCrimson.value.set(...COLORS.volt);
    } else {
      this.shared.uCrimson.value.copy(this.targetCrimson);
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.overclock = enabled ? "true" : "false";
    }
    this.wake();
  }

  isOverclocked(): boolean {
    return this.overclock;
  }

  /**
   * Flies camera directly to route position `targetT` with dynamic web tension.
   * Respects QualityGovernor: simplified tension in tier low.
   */
  flyTo(targetT: number, durationMs = 380): void {
    if (this.reduced) {
      this.pathT = targetT;
      this.wake();
      return;
    }
    const now = performance.now();
    this.flyToState = {
      startT: this.pathT,
      targetT,
      startTime: now,
      duration: Math.max(durationMs, 100),
    };
    const isLow = this.tier.name === "low";
    this.shared.uStress.value = isLow ? 0.35 : 0.95;
    if (!isLow) {
      const dir = targetT >= this.pathT ? 1 : -1;
      this.pointerTarget.y = dir * -0.45;
    }
    this.wake();
  }

  cancelFlyTo(): void {
    if (this.flyToState) {
      this.pathT = this.flyToState.targetT;
      this.flyToState = null;
      this.shared.uStress.value = 0;
      this.wake();
    }
  }

  /** Re-measure `[data-station]` sections. Call after layout changes (resize, fonts, route). */
  refreshAnchors(): void {
    const byId = new Map(STATIONS.map((s) => [s.id, s.t]));
    const rects: StationRect[] = [];
    const scrollY = window.scrollY;

    const panorama = document.querySelector<HTMLElement>("[data-horizontal-panorama]");
    const track = document.querySelector<HTMLElement>("[data-horizontal-track]");

    let panoramaTop = 0;
    let scrollDist = 0;
    if (panorama && track) {
      const pinContainer = panorama.closest<HTMLElement>(".pin-spacer") || panorama;
      panoramaTop = pinContainer.getBoundingClientRect().top + scrollY;
      scrollDist = Math.max(0, track.scrollWidth - window.innerWidth);
    }

    document.querySelectorAll<HTMLElement>("[data-station]").forEach((el) => {
      const stationId = el.dataset.station ?? "";
      const t = byId.get(stationId);
      if (t === undefined) return;

      const slide = el.closest<HTMLElement>(".horizontal-slide");
      if (slide && panorama && track && scrollDist > 0) {
        const slides = Array.from(track.querySelectorAll(".horizontal-slide"));
        const slideIndex = slides.indexOf(slide);
        const totalSlides = slides.length;
        const fraction = totalSlides > 1 ? slideIndex / (totalSlides - 1) : 0;
        const effectiveScroll = panoramaTop + fraction * scrollDist;
        rects.push({
          t,
          top: effectiveScroll,
          height: window.innerHeight,
        });
      } else {
        const r = el.getBoundingClientRect();
        rects.push({ t, top: r.top + scrollY, height: r.height });
      }
    });

    const anchors = buildAnchors(rects, window.innerHeight, document.documentElement.scrollHeight);
    if (anchors.length >= 2) this.anchors = anchors;
    this.wake();
  }

  resize(): void {
    if (this.disposed) return;
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.tier.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.shared.uPixelRatio.value = dpr;

    const aspect = w / Math.max(h, 1);
    this.camera.aspect = aspect;
    // Keep the horizontal field of view sensible on portrait phones.
    this.baseFov = WORLD.fov + (aspect < 1 ? (1 - aspect) * 24 : 0);
    this.camera.fov = this.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.wake();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.resizeRaf);
    this.unbind();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.geometries.length = 0;
    this.materials.length = 0;
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ───────────────────────────── scene construction ─────────────────────────────

  private buildScene(): void {
    const { network } = WORLD;

    // 1. Neural network: nodes + proximity edges (spatial-hash, not O(n²)).
    const heroCenter = this.heroCorePosition();
    const nodes = generateNodes(this.sampleFrame, {
      count: TIERS[0]!.nodes,
      seed: network.seed,
      innerRadius: network.innerRadius,
      outerRadius: network.outerRadius,
      cluster: { center: [heroCenter.x, heroCenter.y, heroCenter.z], radius: 6, share: network.clusterShare },
    });
    this.edges = buildEdges(nodes.positions, network.linkDist, network.maxDegree);

    const pointsGeo = new BufferGeometry();
    pointsGeo.setAttribute("position", new BufferAttribute(nodes.positions, 3));
    pointsGeo.setAttribute("aSeed", new BufferAttribute(nodes.seeds, 1));
    pointsGeo.setAttribute("aSize", new BufferAttribute(nodes.sizes, 1));
    this.geometries.push(pointsGeo);

    const pointsMat = this.makeMaterial("points", { uOpacity: 0.9 });
    this.networkPoints = new Points(pointsGeo, pointsMat);
    this.networkPoints.frustumCulled = false;
    this.networkPoints.renderOrder = 3;

    const edgeCount = this.edges.length / 2;
    const linePos = new Float32Array(edgeCount * 6);
    const lineSeed = new Float32Array(edgeCount * 2);
    for (let e = 0; e < edgeCount; e++) {
      for (let end = 0; end < 2; end++) {
        const node = this.edges[e * 2 + end]!;
        const v = e * 2 + end;
        linePos[v * 3] = nodes.positions[node * 3]!;
        linePos[v * 3 + 1] = nodes.positions[node * 3 + 1]!;
        linePos[v * 3 + 2] = nodes.positions[node * 3 + 2]!;
        lineSeed[v] = nodes.seeds[node]!;
      }
    }
    const linesGeo = this.makeLineGeometry(linePos, (v) => lineSeed[v]!, 4141);
    const linesMat = this.makeMaterial("lines", { uOpacity: 0.2, uPulse: this.reduced ? 0 : 1 });
    this.networkLines = new LineSegments(linesGeo, linesMat);
    this.networkLines.frustumCulled = false;
    this.networkLines.renderOrder = 2;

    // 2. Web gates — merged into one geometry (one draw call), transformed once on the CPU.
    const gates = this.buildGates();

    this.scene.add(gates, this.networkLines, this.networkPoints);

    // 3. Hero core ("objek 3D awal fokus di depan") and the closing nexus.
    const hero = this.makeCore(WORLD.heroCore.radius, 1, 0.5, 0.11, 0.35);
    hero.group.position.copy(heroCenter);
    const nexusPos = this.pointAt(WORLD.nexusCore.t, new Vector3());
    nexusPos.y += WORLD.nexusCore.up;
    const nexus = this.makeCore(WORLD.nexusCore.radius, 1, 0.55, 0.05, 0.1);
    nexus.group.position.copy(nexusPos);
    this.scene.add(hero.group, nexus.group);
    this.cores.push(hero, nexus);

    // 4. Ambient cosmic dust / stardust particles for enhanced 3D spatial depth
    const dustCount = 280;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSeeds = new Float32Array(dustCount);
    const dustSizes = new Float32Array(dustCount);
    const dustRng = mulberry32(1337);
    const tmpF: PathFrame = { px: 0, py: 0, pz: 0, nx: 0, ny: 0, nz: 0, bx: 0, by: 0, bz: 0 };
    for (let i = 0; i < dustCount; i++) {
      const u = dustRng();
      this.sampleFrame(u, tmpF);
      const angle = dustRng() * Math.PI * 2;
      const radius = 2.2 + dustRng() * 10.5;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      dustPos[i * 3] = tmpF.px + (tmpF.nx * cosA + tmpF.bx * sinA) * radius;
      dustPos[i * 3 + 1] = tmpF.py + (tmpF.ny * cosA + tmpF.by * sinA) * radius;
      dustPos[i * 3 + 2] = tmpF.pz + (tmpF.nz * cosA + tmpF.bz * sinA) * radius;
      dustSeeds[i] = dustRng();
      dustSizes[i] = 1.0 + dustRng() * 1.5;
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute("position", new BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aSeed", new BufferAttribute(dustSeeds, 1));
    dustGeo.setAttribute("aSize", new BufferAttribute(dustSizes, 1));
    this.geometries.push(dustGeo);
    const dustMat = this.makeMaterial("points", { uOpacity: 0.4 });
    const dustPoints = new Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    dustPoints.renderOrder = 1;
    this.scene.add(dustPoints);

    // 5. Digital embers / floating data motes in 3D data space
    const maxEmbers = TIERS[0]!.embers;
    const embers = generateEmbers(maxEmbers, this.sampleFrame, 7733);
    const emberGeo = new BufferGeometry();
    emberGeo.setAttribute("position", new BufferAttribute(embers.positions, 3));
    emberGeo.setAttribute("aSeed", new BufferAttribute(embers.seeds, 1));
    emberGeo.setAttribute("aSize", new BufferAttribute(embers.sizes, 1));
    emberGeo.setAttribute("aColorType", new BufferAttribute(embers.colors, 1));
    this.geometries.push(emberGeo);

    const emberMat = this.makeMaterial("embers", { uOpacity: 0.65 });
    this.emberPoints = new Points(emberGeo, emberMat);
    this.emberPoints.frustumCulled = false;
    this.emberPoints.renderOrder = 4;
    this.scene.add(this.emberPoints);
  }

  private heroCorePosition(): Vector3 {
    const { t, right, up } = WORLD.heroCore;
    const p = this.pointAt(t, new Vector3());
    const tan = this.tangentAt(t, new Vector3());
    const r = new Vector3().crossVectors(tan, UP).normalize();
    return p.addScaledVector(r, right).addScaledVector(UP, up);
  }

  private buildGates(): LineSegments {
    const chunks: Float32Array[] = [];
    const q = new Quaternion();
    const qRoll = new Quaternion();
    const m = new Matrix4();
    const v = new Vector3();
    const center = new Vector3();
    const tan = new Vector3();
    const xAxis = new Vector3();
    const yAxis = new Vector3();

    for (const g of GATES) {
      const local = buildWebGate({ spokes: g.spokes, rings: g.rings, radius: g.radius, hub: 0.6, sag: 0.09, seed: g.seed });
      this.tangentAt(g.t, tan);
      q.setFromUnitVectors(Z_AXIS, tan);
      qRoll.setFromAxisAngle(tan, g.roll);
      q.premultiply(qRoll);
      xAxis.set(1, 0, 0).applyQuaternion(q);
      yAxis.set(0, 1, 0).applyQuaternion(q);
      this.pointAt(g.t, center).addScaledVector(xAxis, g.offset[0]).addScaledVector(yAxis, g.offset[1]);
      m.compose(center, q, UNIT_SCALE);

      for (let i = 0; i < local.length; i += 3) {
        v.set(local[i]!, local[i + 1]!, local[i + 2]!).applyMatrix4(m);
        local[i] = v.x;
        local[i + 1] = v.y;
        local[i + 2] = v.z;
      }
      chunks.push(local);
    }

    const total = chunks.reduce((n, c) => n + c.length, 0);
    const positions = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) {
      positions.set(c, offset);
      offset += c.length;
    }
    // Seeds derive from the *world* position, so a vertex shared by two strands sways identically.
    const geo = this.makeLineGeometry(
      positions,
      (i) => hashSeed(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!),
      9001,
    );
    const mat = this.makeMaterial("lines", { uOpacity: 0.17, uPulse: 0 });
    const lines = new LineSegments(geo, mat);
    lines.frustumCulled = false;
    lines.renderOrder = 1;
    return lines;
  }

  /** Wireframe icosahedron + counter-rotating inner shell + vertex nodes. */
  private makeCore(radius: number, detail: number, innerRatio: number, speed: number, tilt: number) {
    const group = new Group();
    const inner = new Group();

    const shell = (r: number, d: number, opacity: number, seed: number, target: Group) => {
      const ico = new IcosahedronGeometry(r, d);
      const edges = new EdgesGeometry(ico);
      const positions = Float32Array.from(edges.getAttribute("position").array as ArrayLike<number>);
      ico.dispose();
      edges.dispose();

      const geo = this.makeLineGeometry(
        positions,
        (i) => hashSeed(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!),
        seed,
      );
      const lines = new LineSegments(geo, this.makeMaterial("lines", { uOpacity: opacity, uPulse: this.reduced ? 0 : 0.8 }));
      lines.frustumCulled = false;
      lines.renderOrder = 4;

      // Unique vertices become glowing nodes.
      const seen = new Set<string>();
      const verts: number[] = [];
      for (let i = 0; i < positions.length; i += 3) {
        const key = `${positions[i]!.toFixed(3)},${positions[i + 1]!.toFixed(3)},${positions[i + 2]!.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        verts.push(positions[i]!, positions[i + 1]!, positions[i + 2]!);
      }
      const vpos = new Float32Array(verts);
      const n = vpos.length / 3;
      const pgeo = new BufferGeometry();
      pgeo.setAttribute("position", new BufferAttribute(vpos, 3));
      pgeo.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: n }, (_, k) => hashSeed(vpos[k * 3]!, vpos[k * 3 + 1]!, vpos[k * 3 + 2]!)), 1));
      pgeo.setAttribute("aSize", new BufferAttribute(new Float32Array(n).fill(2.6), 1));
      this.geometries.push(pgeo);
      const pts = new Points(pgeo, this.makeMaterial("points", { uOpacity: 1 }));
      pts.frustumCulled = false;
      pts.renderOrder = 5;

      target.add(lines, pts);
    };

    shell(radius, detail, 0.5, 5150, group);
    shell(radius * innerRatio, 0, 0.45, 5151, inner);
    group.add(inner);
    return { group, inner, speed, tilt };
  }

  private makeLineGeometry(positions: Float32Array, seedOf: (vertex: number) => number, phaseSeed: number): BufferGeometry {
    const vCount = positions.length / 3;
    const segCount = vCount / 2;
    const rng = mulberry32(phaseSeed);
    const phases = new Float32Array(segCount);
    for (let s = 0; s < segCount; s++) phases[s] = rng();

    const seed = new Float32Array(vCount);
    const end = new Float32Array(vCount);
    const phase = new Float32Array(vCount);
    for (let v = 0; v < vCount; v++) {
      seed[v] = seedOf(v);
      end[v] = v & 1;
      phase[v] = phases[v >> 1]!;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new BufferAttribute(seed, 1));
    geo.setAttribute("aEnd", new BufferAttribute(end, 1));
    geo.setAttribute("aPhase", new BufferAttribute(phase, 1));
    this.geometries.push(geo);
    return geo;
  }

  private makeMaterial(kind: "points" | "lines" | "embers", extra: Record<string, number>): ShaderMaterial {
    const uniforms: Record<string, Uniform<unknown>> = { ...this.shared };
    for (const [k, value] of Object.entries(extra)) uniforms[k] = { value };
    const mat = new ShaderMaterial({
      vertexShader: kind === "points" ? POINTS_VERT : kind === "embers" ? EMBERS_VERT : LINES_VERT,
      fragmentShader: kind === "points" ? POINTS_FRAG : kind === "embers" ? EMBERS_FRAG : LINES_FRAG,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
    });
    this.materials.push(mat);
    return mat;
  }

  // ───────────────────────────── route helpers ─────────────────────────────

  /** Position on the route; `u` > 1 extrapolates along the final tangent. */
  private pointAt(u: number, out: Vector3): Vector3 {
    if (u <= 1) return this.curve.getPointAt(Math.max(0, u), out);
    this.curve.getPointAt(1, out);
    this.curve.getTangentAt(1, this.tmp);
    return out.addScaledVector(this.tmp, (u - 1) * this.curveLength);
  }

  private tangentAt(u: number, out: Vector3): Vector3 {
    return this.curve.getTangentAt(clamp(u, 0, 1), out);
  }

  /** Arc-length sampler used by node placement (interpolates the pre-computed frames). */
  private readonly sampleFrame = (u: number, out: PathFrame): PathFrame => {
    const p = this.curve.getPointAt(clamp(u, 0, 1), this.tmp);
    out.px = p.x;
    out.py = p.y;
    out.pz = p.z;
    // Frenet frames are indexed by the curve's parameter t, while `u` is arc-length — convert.
    // (The 0 is the optional `distance`; a falsy value makes three derive it from `u`.)
    const f = this.curve.getUtoTmapping(clamp(u, 0, 1), 0) * this.frameSegments;
    const i = Math.min(Math.floor(f), this.frameSegments - 1);
    const k = f - i;
    const n0 = this.frames.normals[i]!;
    const n1 = this.frames.normals[i + 1]!;
    const b0 = this.frames.binormals[i]!;
    const b1 = this.frames.binormals[i + 1]!;
    out.nx = n0.x + (n1.x - n0.x) * k;
    out.ny = n0.y + (n1.y - n0.y) * k;
    out.nz = n0.z + (n1.z - n0.z) * k;
    out.bx = b0.x + (b1.x - b0.x) * k;
    out.by = b0.y + (b1.y - b0.y) * k;
    out.bz = b0.z + (b1.z - b0.z) * k;
    return out;
  };

  // ───────────────────────────── quality ─────────────────────────────

  private applyTier(tier: Tier): void {
    this.tier = tier;
    this.networkPoints.geometry.setDrawRange(0, tier.nodes);
    this.networkLines.geometry.setDrawRange(0, edgeCountForNodes(this.edges, tier.nodes) * 2);
    if (this.emberPoints) {
      this.emberPoints.geometry.setDrawRange(0, tier.embers);
    }
    if (this.started) this.resize();
  }

  // ───────────────────────────── loop ─────────────────────────────

  private wake(): void {
    this.lastActivity = performance.now();
    if (this.raf || this.paused || this.disposed || !this.started) return;
    this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    if (this.disposed || this.paused) return;

    const idle = now - this.lastActivity > WORLD.idleAfterMs;
    const sinceRender = now - this.lastRender;
    const throttled = idle && !this.reduced;

    // Battery: when the viewer is idle, drop to ~30 fps instead of 60/120.
    if (throttled && this.lastRender && sinceRender < WORLD.idleFrameMs - 2) {
      this.raf = requestAnimationFrame(this.frame);
      return;
    }

    const dt = Math.min(this.lastRender ? sinceRender / 1000 : 1 / 60, 0.05);
    this.lastRender = now;

    const settled = this.update(dt, now);
    this.renderer.render(this.scene, this.camera);

    if (!throttled && this.lastRender) {
      const next = this.governor.push(sinceRender);
      if (next) this.applyTier(next);
    }

    // Reduced motion renders on demand only; everyone else keeps the ambient drift alive.
    if (this.reduced && settled) return;
    this.raf = requestAnimationFrame(this.frame);
  };

  /** Advances all damped state. Returns true once nothing is still moving. */
  private update(dt: number, now: number): boolean {
    const reduced = this.reduced;
    const labLambda = reduced ? 40 : 6.5;
    this.labCurrent.timeScale = damp(this.labCurrent.timeScale, this.labTarget.timeScale, labLambda, dt);
    this.labCurrent.pointerRadius = damp(this.labCurrent.pointerRadius, this.labTarget.pointerRadius, labLambda, dt);
    this.labCurrent.colorMix = damp(this.labCurrent.colorMix, this.labTarget.colorMix, labLambda, dt);
    this.labCurrent.lineOpacity = damp(this.labCurrent.lineOpacity, this.labTarget.lineOpacity, labLambda, dt);

    this.shared.uRadius.value = this.labCurrent.pointerRadius;
    this.shared.uLineScale.value = this.labCurrent.lineOpacity;

    const speedFactor = (this.overclock ? 2.6 : 1) * this.labCurrent.timeScale;
    if (!reduced) this.shared.uTime.value += dt * speedFactor;

    // Scroll-velocity memory decays on its own when scrolling stops.
    this.scrollVel *= Math.exp(-dt * 6);

    // ── Camera rides the route ──
    let targetT = scrollToPathT(this.scrollY, this.anchors);
    if (this.flyToState) {
      const elapsed = now - this.flyToState.startTime;
      const p = clamp(elapsed / this.flyToState.duration, 0, 1);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      this.pathT = this.flyToState.startT + (this.flyToState.targetT - this.flyToState.startT) * ease;
      const isLow = this.tier.name === "low";
      this.shared.uStress.value = (isLow ? 0.35 : 0.95) * (1 - ease);
      targetT = this.pathT;
      if (p >= 1) {
        this.pathT = this.flyToState.targetT;
        this.flyToState = null;
        this.shared.uStress.value = 0;
      }
    } else if (!this.cameraInit) {
      this.pathT = targetT;
      this.pointAt(targetT + WORLD.lookAhead, this.look);
      this.cameraInit = true;
    } else {
      this.pathT = damp(this.pathT, targetT, reduced ? 40 : WORLD.cameraLambda, dt);
    }
    this.pointAt(this.pathT, this.camBase);
    this.tangentAt(this.pathT, this.tangent);
    this.right.crossVectors(this.tangent, UP).normalize();
    this.upv.crossVectors(this.right, this.tangent).normalize();

    this.pointAt(this.pathT + WORLD.lookAhead, this.lookTarget);
    this.look.lerp(this.lookTarget, 1 - Math.exp(-dt * (reduced ? 40 : WORLD.lookLambda)));

    // ── Pointer: smoothed position + spring-driven stress ──
    const sinceInput = now - this.lastPointerAt;
    const touchLike = this.coarse || !this.everHadMousePointer;
    const autopilot = !reduced && touchLike && !this.pointerActive && sinceInput > 1800;
    if (autopilot) {
      // Touch devices have no hover: a virtual pointer drifts through the web so it still feels alive.
      this.pointerTarget.x = Math.sin(now * 0.00042) * 0.55;
      this.pointerTarget.y = Math.cos(now * 0.00031) * 0.38;
    }
    this.pointer.x = damp(this.pointer.x, this.pointerTarget.x, 9, dt);
    this.pointer.y = damp(this.pointer.y, this.pointerTarget.y, 9, dt);

    let stressTarget = this.pointerActive && sinceInput < 1200 ? 1 : 0;
    if (autopilot) stressTarget = 0.45;
    stressTarget = Math.max(stressTarget, Math.min(1, Math.abs(this.scrollVel)) * 0.85);
    this.shared.uStress.value = Math.max(0, this.stress.step(stressTarget, dt));

    // ── Camera pose ──
    this.camera.position
      .copy(this.camBase)
      .addScaledVector(this.right, this.pointer.x * 0.7)
      .addScaledVector(this.upv, this.pointer.y * 0.45);
    this.camera.up.copy(UP);
    this.camera.lookAt(this.look);

    // ── Dimension hop: Section color palette interpolation ──
    const targetPal = interpolatePalette(this.pathT);
    this.targetCrimson.set(...targetPal.crimson);
    this.targetVolt.set(...targetPal.volt);
    this.targetBone.set(...targetPal.bone);

    if (!this.overclock) {
      if (this.labCurrent.colorMix > 0.001) {
        this.targetCrimson.lerp(this.targetVolt, this.labCurrent.colorMix);
      }
      const palLerp = 1 - Math.exp(-dt * (reduced ? 40 : 4.5));
      this.shared.uCrimson.value.lerp(this.targetCrimson, palLerp);
      this.shared.uVolt.value.lerp(this.targetVolt, palLerp);
      this.shared.uBone.value.lerp(this.targetBone, palLerp);
    }

    // Bank slightly into turns — cheap, and it's what makes the ride feel physical.
    this.tangentAt(this.pathT + 0.03, this.tangent2);
    const turn = this.tangent.x * this.tangent2.z - this.tangent.z * this.tangent2.x;
    this.roll = damp(this.roll, clamp(turn * 2.2, -0.1, 0.1), 3, dt);
    this.camera.rotateZ(this.roll);

    // ── Dimension hop: Gate fly-through elastic warp surge & chromatic misregistration (<400ms duration) ──
    if (!reduced && this.cameraInit) {
      for (const g of GATES) {
        const crossedForward = this.lastGateT < g.t && this.pathT >= g.t;
        const crossedBackward = this.lastGateT > g.t && this.pathT <= g.t;
        if (crossedForward || crossedBackward) {
          if (now - this.hopStart > 380) {
            this.hopStart = now;
          }
          break;
        }
      }
    }
    this.lastGateT = this.pathT;

    let hopFov = 0;
    let chromatic = 0;
    if (!reduced) {
      const hopElapsed = now - this.hopStart;
      const impulse = computeDimensionHopImpulse(hopElapsed, 360);
      if (impulse > 0) {
        hopFov = impulse * (this.tier.name === "low" ? 4.0 : 10.5);
        chromatic = this.tier.name === "low" ? 0 : impulse;
        if (this.tier.name !== "low" && typeof document !== "undefined") {
          document.documentElement.dataset.dimensionHop = "true";
        }
      } else {
        if (typeof document !== "undefined" && document.documentElement.dataset.dimensionHop === "true") {
          delete document.documentElement.dataset.dimensionHop;
        }
      }
    } else {
      if (typeof document !== "undefined" && document.documentElement.dataset.dimensionHop === "true") {
        delete document.documentElement.dataset.dimensionHop;
      }
    }
    this.shared.uChromatic.value = chromatic;

    // Widen toward the end for the closing vista, breathe with scroll speed & gate hop warp.
    const fovTarget =
      this.baseFov +
      9 * smoothstep(0.86, 1, this.pathT) +
      Math.min(1, Math.abs(this.scrollVel)) * 4 +
      hopFov;
    const nextFov = damp(this.fov, fovTarget, reduced ? 40 : 6, dt);
    if (Math.abs(nextFov - this.fov) > 0.005) {
      this.fov = nextFov;
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.updateMatrixWorld();

    // Pointer → world: a point on the camera ray at the focus distance.
    this.tmp.set(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    this.shared.uPointer.value.copy(this.camera.position).addScaledVector(this.tmp, WORLD.focus);

    // ── Cores: slow rotation + pointer tilt ──
    for (const core of this.cores) {
      if (!reduced) {
        core.group.rotation.y += dt * core.speed * speedFactor;
        core.inner.rotation.y -= dt * core.speed * 2.2 * speedFactor;
        core.inner.rotation.x += dt * core.speed * 0.8 * speedFactor;
      }
      core.group.rotation.x = damp(core.group.rotation.x, -this.pointer.y * core.tilt, 3, dt);
      core.group.rotation.z = damp(core.group.rotation.z, this.pointer.x * core.tilt * 0.5, 3, dt);
    }

    const labsSettled =
      Math.abs(this.labCurrent.timeScale - this.labTarget.timeScale) < 1e-3 &&
      Math.abs(this.labCurrent.pointerRadius - this.labTarget.pointerRadius) < 1e-3 &&
      Math.abs(this.labCurrent.colorMix - this.labTarget.colorMix) < 1e-3 &&
      Math.abs(this.labCurrent.lineOpacity - this.labTarget.lineOpacity) < 1e-3;

    return (
      labsSettled &&
      Math.abs(targetT - this.pathT) < 2e-4 &&
      this.look.distanceToSquared(this.lookTarget) < 1e-6 &&
      this.stress.isSettled(stressTarget, 2e-3) &&
      Math.abs(this.pointer.x - this.pointerTarget.x) < 1e-3 &&
      Math.abs(this.pointer.y - this.pointerTarget.y) < 1e-3 &&
      Math.abs(this.scrollVel) < 1e-3 &&
      this.shared.uChromatic.value < 1e-3
    );
  }

  // ───────────────────────────── listeners ─────────────────────────────

  private bind(): void {
    if (typeof window !== "undefined") {
      (window as unknown as { __toggleHyperdrive?: (active?: boolean) => boolean }).__toggleHyperdrive = (active?: boolean) => {
        const next = typeof active === "boolean" ? active : !this.overclock;
        this.setOverclock(next);
        return next;
      };
      (window as unknown as { __weaveFlyTo?: (targetT: number, durationMs?: number) => void }).__weaveFlyTo = (targetT, durationMs) => {
        this.flyTo(targetT, durationMs);
      };
      (window as unknown as { __weaveCancelFlyTo?: () => void }).__weaveCancelFlyTo = () => {
        this.cancelFlyTo();
      };
      (window as unknown as { __weaveRefreshAnchors?: () => void }).__weaveRefreshAnchors = () => {
        this.refreshAnchors();
      };
      (window as unknown as {
        __weaveInspect?: () => { drawCalls: number; params: Record<WeaveParamKey, number>; target: Record<WeaveParamKey, number> };
      }).__weaveInspect = () => ({
        drawCalls: this.renderer.info.render.calls,
        params: { ...this.labCurrent },
        target: { ...this.labTarget },
      });
      if (typeof document !== "undefined") {
        document.documentElement.dataset.webglReady = "true";
      }
    }
    window.addEventListener(WEAVE_PARAM, this.onWeaveParam);
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    window.addEventListener("pointerdown", this.onPointerMove, { passive: true });
    window.addEventListener("pointerup", this.onPointerUp, { passive: true });
    window.addEventListener("pointercancel", this.onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", this.onPointerLeave, { passive: true });
    window.addEventListener("resize", this.onResize, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    this.canvas.addEventListener("webglcontextlost", this.onContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.onContextRestored);
  }

  private unbind(): void {
    if (typeof window !== "undefined") {
      delete (window as unknown as { __toggleHyperdrive?: unknown }).__toggleHyperdrive;
      delete (window as unknown as { __weaveFlyTo?: unknown }).__weaveFlyTo;
      delete (window as unknown as { __weaveCancelFlyTo?: unknown }).__weaveCancelFlyTo;
      delete (window as unknown as { __weaveRefreshAnchors?: unknown }).__weaveRefreshAnchors;
      delete (window as unknown as { __weaveInspect?: unknown }).__weaveInspect;
    }
    if (typeof document !== "undefined") {
      delete document.documentElement.dataset.dimensionHop;
      delete document.documentElement.dataset.webglReady;
    }
    window.removeEventListener(WEAVE_PARAM, this.onWeaveParam);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerdown", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    document.documentElement.removeEventListener("pointerleave", this.onPointerLeave);
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onContextRestored);
  }

  private readonly onWeaveParam = (e: Event): void => {
    const detail = (e as CustomEvent<WeaveParamDetail>).detail;
    if (!detail || !(detail.key in LAB_PARAMS)) return;
    this.labTarget[detail.key] = clampParam(detail.key, detail.value);
    this.wake();
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === "mouse") this.everHadMousePointer = true;
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = -((e.clientY / window.innerHeight) * 2 - 1);
    this.setPointer(x, y, true);
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    // A lifted finger ends the interaction; a mouse stays "present" until it leaves the window.
    if (e.pointerType !== "mouse") this.pointerActive = false;
    this.wake();
  };

  private readonly onPointerLeave = (): void => {
    this.pointerActive = false;
    this.wake();
  };

  private readonly onResize = (): void => {
    // Coalesce bursts of resize events into one reconfigure per frame.
    cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = requestAnimationFrame(() => {
      this.resize();
      this.refreshAnchors();
    });
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.paused = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.paused = false;
      this.lastRender = 0;
      this.wake();
    }
  };

  private readonly onContextLost = (e: Event): void => {
    e.preventDefault();
    this.paused = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  private readonly onContextRestored = (): void => {
    this.paused = false;
    this.lastRender = 0;
    this.wake();
  };
}