/**
 * One displacement function, shared by every material, evaluated in WORLD space.
 * Because points, strands, gates and cores all call the same function with the same
 * inputs, a shared vertex lands in the same place everywhere — strands stay attached
 * while the whole web sways and is pushed by the pointer.
 *
 * The CPU never touches vertices per frame; React never sees any of this.
 */
export const COMMON_GLSL = /* glsl */ `
uniform float uTime;
uniform float uMotion;
uniform vec3  uPointer;
uniform float uStress;
uniform float uRadius;

// xyz = displaced world position, w = tension (0..1) used to tint toward electric blue.
vec4 weaveDisplace(vec3 p, float seed) {
  float t = uTime * 0.18;
  vec3 d = vec3(
    sin(t + p.y * 0.37 + seed * 6.2831),
    cos(t * 1.13 + p.z * 0.29 + seed * 3.1415),
    sin(t * 0.87 + p.x * 0.31 + seed * 5.0)
  ) * 0.32 * uMotion;

  vec3 away = p - uPointer;
  float dist = length(away);
  float f = 1.0 - smoothstep(0.0, uRadius, dist);
  f *= f;
  float tension = f * uStress;
  vec3 dir = away / max(dist, 1e-3);
  // Push strands away from the pointer, plus a little swirl so the web feels pulled, not just pushed.
  d += dir * tension * 2.6;
  d += normalize(cross(dir, vec3(0.0, 1.0, 0.0)) + vec3(1e-4)) * tension * 0.9;
  return vec4(p + d, tension);
}

float depthFade(float dist) {
  return smoothstep(1.4, 5.0, dist) * (1.0 - smoothstep(70.0, 130.0, dist));
}
`;

export const POINTS_VERT = /* glsl */ `
${COMMON_GLSL}
attribute float aSeed;
attribute float aSize;
uniform float uPixelRatio;
uniform float uFocus;
uniform float uFocusRange;
uniform float uChromatic;
varying float vAlpha;
varying float vTension;
varying float vSeed;
varying float vChromatic;

void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 d = weaveDisplace(w.xyz, aSeed);
  vec4 mv = viewMatrix * vec4(d.xyz, 1.0);
  gl_Position = projectionMatrix * mv;

  float dist = -mv.z;
  // Cheap depth of field: far-from-focus points swell and fade like bokeh.
  float coc = clamp(abs(dist - uFocus) / uFocusRange, 0.0, 1.0);
  float size = aSize * (1.0 + coc * 1.6) * (1.0 + d.w * 1.3);
  gl_PointSize = min(size * uPixelRatio * (42.0 / max(dist, 0.5)), 26.0 * uPixelRatio);

  vAlpha = depthFade(dist) * mix(1.0, 0.42, coc);
  vTension = d.w;
  vSeed = aSeed;
  vChromatic = uChromatic;
}
`;

export const POINTS_FRAG = /* glsl */ `
uniform vec3 uCrimson;
uniform vec3 uVolt;
uniform vec3 uBone;
uniform float uOpacity;
varying float vAlpha;
varying float vTension;
varying float vSeed;
varying float vChromatic;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  // Smooth circular aperture boundary
  float mask = smoothstep(0.5, 0.06, d);

  // Optical emissive core: hot center falloff + ethereal outer halo
  float core = smoothstep(0.18, 0.0, d);
  float halo = exp(-d * 6.2);

  // Base color: bone-white nodes, crimson default, volt on pointer tension
  vec3 baseCol = mix(uCrimson, uBone, step(0.92, vSeed) * 0.85);
  baseCol = mix(baseCol, uVolt, smoothstep(0.05, 0.6, vTension));

  // Core burns brilliant bone-white with neon halo
  vec3 col = mix(baseCol, uBone, core * 0.88);

  // Dimension hop: chromatic print misregistration fringing (<400ms surge)
  if (vChromatic > 0.001) {
    vec2 offset = vec2(vChromatic * 0.16, 0.0);
    float dR = length(uv - offset);
    float dB = length(uv + offset);
    float coreR = smoothstep(0.18, 0.0, dR);
    float coreB = smoothstep(0.18, 0.0, dB);
    col.r = mix(col.r, 1.0, coreR * vChromatic * 0.9);
    col.b = mix(col.b, 1.0, coreB * vChromatic * 0.9);
    mask = max(mask, max(smoothstep(0.5, 0.06, dR), smoothstep(0.5, 0.06, dB)));
  }

  float a = (core * 0.7 + halo * 0.8) * mask;
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}
`;

export const LINES_VERT = /* glsl */ `
${COMMON_GLSL}
attribute float aSeed;
attribute float aEnd;
attribute float aPhase;
uniform float uChromatic;
varying float vAlpha;
varying float vTension;
varying float vEnd;
varying float vPhase;
varying float vChromatic;

void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 d = weaveDisplace(w.xyz, aSeed);
  vec4 mv = viewMatrix * vec4(d.xyz, 1.0);
  gl_Position = projectionMatrix * mv;
  vAlpha = depthFade(-mv.z);
  vTension = d.w;
  vEnd = aEnd;
  vPhase = aPhase;
  vChromatic = uChromatic;
}
`;

export const LINES_FRAG = /* glsl */ `
uniform vec3 uCrimson;
uniform vec3 uVolt;
uniform vec3 uBone;
uniform float uOpacity;
uniform float uLineScale;
uniform float uPulse;
uniform float uTime;
varying float vAlpha;
varying float vTension;
varying float vEnd;
varying float vPhase;
varying float vChromatic;

void main() {
  vec3 col = uCrimson;
  col = mix(col, uVolt, smoothstep(0.04, 0.55, vTension) * 0.85);
  float a = uOpacity * (1.0 + vTension * 1.8);

  // A travelling "signal" on roughly a third of the strands (photon data packet)
  float on = step(0.68, fract(vPhase * 7.13));
  float p = fract(uTime * 0.32 + vPhase);
  float x = (vEnd - p) / 0.09;
  float pulse = exp(-x * x) * on * uPulse;

  // Pulse head burns electric-volt/bone-white
  vec3 pulseColor = mix(uVolt, uBone, 0.65);
  col = mix(col, pulseColor, pulse * 0.92);
  a += pulse * 0.85;

  // Dimension hop: chromatic print misregistration along strands (<400ms surge)
  if (vChromatic > 0.001) {
    float split = sin(vPhase * 18.0 + uTime * 4.0) * vChromatic;
    col.r += split * 0.35;
    col.b -= split * 0.35;
    col.g *= (1.0 - abs(split) * 0.3);
    a *= (1.0 + abs(split) * 0.6);
  }

  // Subtle electrical micro-shimmer along strands
  float shimmer = sin(uTime * 2.0 + vPhase * 12.56) * 0.12 * uPulse;
  a = clamp((a + shimmer * uOpacity) * uLineScale, 0.0, 1.0);

  gl_FragColor = vec4(col, a * vAlpha);
}
`;

export const EMBERS_VERT = /* glsl */ `
${COMMON_GLSL}
attribute float aSeed;
attribute float aSize;
attribute float aColorType;
uniform float uPixelRatio;
uniform float uFocus;
uniform float uFocusRange;
uniform float uChromatic;
varying float vAlpha;
varying float vSeed;
varying float vColorType;
varying float vChromatic;

void main() {
  // Harmonic 3D buoyancy & organic spatial drift
  float t = uTime * (0.32 + aSeed * 0.42) * uMotion;
  vec3 drift = vec3(
    sin(t + aSeed * 6.2831 + position.z * 0.22) * 1.1,
    cos(t * 0.95 + aSeed * 4.1415 + position.x * 0.16) * 1.4 + sin(t * 0.35) * 0.7,
    sin(t * 0.75 + aSeed * 5.1234 + position.y * 0.28) * 1.1
  );

  vec4 w = modelMatrix * vec4(position + drift, 1.0);

  // Dynamic cursor repulsion (tactile Spider-Verse motes)
  vec3 away = w.xyz - uPointer;
  float distPtr = length(away);
  float f = 1.0 - smoothstep(0.0, uRadius * 1.5, distPtr);
  f *= f;
  w.xyz += (away / max(distPtr, 1e-3)) * f * uStress * 3.4;

  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;

  float dist = -mv.z;
  float coc = clamp(abs(dist - uFocus) / uFocusRange, 0.0, 1.0);
  float size = aSize * (1.0 + coc * 1.5);
  gl_PointSize = clamp(size * uPixelRatio * (48.0 / max(dist, 0.8)), 1.5 * uPixelRatio, 24.0 * uPixelRatio);

  vAlpha = depthFade(dist) * mix(0.92, 0.38, coc);
  vSeed = aSeed;
  vColorType = aColorType;
  vChromatic = uChromatic;
}
`;

export const EMBERS_FRAG = /* glsl */ `
uniform vec3 uCrimson;
uniform vec3 uVolt;
uniform vec3 uBone;
uniform float uOpacity;
uniform float uTime;
varying float vAlpha;
varying float vSeed;
varying float vColorType;
varying float vChromatic;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float mask = smoothstep(0.5, 0.05, d);
  float core = smoothstep(0.16, 0.0, d);
  float halo = exp(-d * 5.8);

  // Scintillating twinkle
  float twinkle = 0.75 + 0.25 * sin(uTime * (2.2 + vSeed * 3.8) + vSeed * 25.0);

  // Color mapping: 0 = crimson, 1 = volt, 2 = bone
  vec3 col = uCrimson;
  if (vColorType > 1.5) {
    col = uBone;
  } else if (vColorType > 0.5) {
    col = uVolt;
  }

  // Dimension hop: chromatic fringe
  if (vChromatic > 0.001) {
    vec2 offset = vec2(vChromatic * 0.14, 0.0);
    float dR = length(uv - offset);
    float dB = length(uv + offset);
    col.r = mix(col.r, 1.0, smoothstep(0.2, 0.0, dR) * vChromatic * 0.8);
    col.b = mix(col.b, 1.0, smoothstep(0.2, 0.0, dB) * vChromatic * 0.8);
    mask = max(mask, max(smoothstep(0.5, 0.05, dR), smoothstep(0.5, 0.05, dB)));
  }

  col = mix(col, uBone, core * 0.7);
  float a = (core * 0.75 + halo * 0.65) * mask * twinkle;
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}
`;