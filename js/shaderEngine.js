/**
 * GPU WebGL2 High-Detail Chaotic/Industrial Shader Engine
 * Reacts independently to 6 audio-recognition channels:
 * - 808 Sub Pitch & Pressure -> ferrofluid harmonic geometry, shockwave lens distortion
 * - Kick Flux -> expanding UV-refracting blast rings
 * - Lead Synth Tonal Pitch -> high-voltage electric plasma filaments & thermal scanlines
 * - Snare / Clap -> intense directional strobe bursts & chromatic split
 * - Hi-Hat Rolls -> crisp perimeter shimmer & high-freq micro-grid static
 * - Clipping / Distortion Chaos -> fractal surface fracturing & violent glitch tears
 */

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform int u_mode;
uniform float u_sub;
uniform float u_subPitch;
uniform float u_kick;
uniform float u_lowMid;
uniform float u_highMid;
uniform float u_air;
uniform float u_kickPulse;
uniform float u_snarePulse;
uniform float u_hatPulse;
uniform float u_leadPres;
uniform float u_leadPitch;
uniform float u_chaos;
uniform float u_shockPhase;
uniform float u_recoil;
uniform float u_grain;
uniform float u_glitch;
uniform float u_bloom;
uniform vec3 u_bg;
uniform vec3 u_accent;
uniform vec3 u_secondary;
uniform sampler2D u_audioTex;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03;
    a *= 0.5;
  }
  return v;
}

// Sharp ridged turbulence for lightning / molten plasma filaments
float ridgedFbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    v += a * n * n;
    p = rot * p * 2.12;
    a *= 0.5;
  }
  return v;
}

// Hexagonal grid distance for industrial mesh details
float hexGrid(vec2 p) {
  p *= vec2(1.0, 1.73205);
  vec2 h = vec2(1.0, 1.73205);
  vec2 a = mod(p, h) - h * 0.5;
  vec2 b = mod(p - h * 0.5, h) - h * 0.5;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float d = max(abs(gv.x), dot(abs(gv), normalize(vec2(1.0, 1.73205))));
  return smoothstep(0.45, 0.495, d);
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float sampleBand(float x) {
  return texture(u_audioTex, vec2(clamp(x, 0.01, 0.99), 0.25)).r;
}

float sampleWave(float x) {
  return texture(u_audioTex, vec2(clamp(x, 0.01, 0.99), 0.75)).r * 2.0 - 1.0;
}

// ============================================================
// MODE 0: HYPER-DETAILED RAYMARCHED MAGNETIC FERROFLUID CORE
// ============================================================
float ferroSDF(vec3 p) {
  vec3 q = p;
  float pitchTwist = (u_subPitch - 0.5) * 1.4;
  q.xz *= rot2(u_time * (0.48 + u_chaos * 0.55) + u_recoil * 0.35 + pitchTwist);
  q.xy *= rot2(u_time * 0.31 - u_leadPitch * 0.6);

  float rBase = 0.54 + u_sub * 0.11 + u_recoil * 0.09;
  float d = length(q) - rBase;

  vec3 n = normalize(q + 1e-5);
  float theta = acos(clamp(n.y, -1.0, 1.0)) / 3.14159;
  float band = sampleBand(theta * 0.85 + 0.04);

  // 808 Sub Pitch directly modulates spike harmonic frequency (you SEE bass notes change!)
  float harmFreq = 7.0 + u_subPitch * 8.5;
  float spikes1 = sin(n.x * harmFreq + u_time * 2.2) * sin(n.y * harmFreq - u_time * 1.7) * sin(n.z * harmFreq + u_time * 1.5);

  // Lead synth & clipping chaos fracture the surface into razor-sharp secondary chrome needles!
  float microFreq = 14.0 + u_leadPitch * 12.0;
  float spikes2 = sin((n.x + n.y) * microFreq - u_time * 3.4) * cos((n.y - n.z) * microFreq + u_time * 2.8);
  float gyroid = dot(sin(q * (5.2 + u_chaos * 3.5) + u_time * 1.1), cos(q.yzx * (5.2 + u_chaos * 3.5) - u_time * 0.9));

  float amp1 = 0.06 + u_sub * 0.12 + u_kickPulse * 0.11 + band * 0.11;
  float amp2 = 0.015 + u_leadPres * 0.075 + u_chaos * 0.055 + u_snarePulse * 0.05;
  float disp = spikes1 * amp1 + spikes2 * amp2 + gyroid * (0.025 + u_lowMid * 0.04 + u_chaos * 0.03);

  return (d - disp) * 0.62;
}

vec3 calcFerroNormal(vec3 p) {
  vec2 e = vec2(0.0035, 0.0);
  return normalize(vec3(
    ferroSDF(p + e.xyy) - ferroSDF(p - e.xyy),
    ferroSDF(p + e.yxy) - ferroSDF(p - e.yxy),
    ferroSDF(p + e.yyx) - ferroSDF(p - e.yyx)
  ));
}

vec3 renderFerro(vec2 p) {
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.20 : 0.07;
  vec2 cp = p - vec2(0.0, yShift);
  float r = length(cp);
  float ang = atan(cp.y, cp.x);

  vec3 col = u_bg * 1.05;

  // Deep industrial hex chamber mesh illuminated by sub pressure & hat pulses
  float hx = hexGrid(cp * 6.5 + vec2(0.0, u_time * 0.15));
  col += u_secondary * hx * exp(-r * 1.55) * (0.05 + u_hatPulse * 0.16 + u_sub * 0.06);

  // Magnetic flux contour lines warping with 808 pitch & audio waveform
  float wMod = sampleWave(fract(ang / 6.28318 + 0.5)) * (0.12 + u_chaos * 0.18);
  float fluxLines = smoothstep(0.92, 1.0, abs(sin((r + wMod) * (22.0 + u_subPitch * 14.0) - u_time * 3.0)));
  col += u_accent * fluxLines * exp(-r * 2.1) * (0.14 + u_sub * 0.25);

  // Electric Lead-Synth Plasma Tendrils radiating when tonal lead screams!
  if (u_leadPres > 0.06 || u_chaos > 0.2) {
    float plasma = ridgedFbm(vec2(ang * 3.5 + u_time * 1.2, r * 4.5 - u_time * 2.6));
    float pMask = pow(plasma, 4.2) * exp(-r * 1.65) * (u_leadPres * 1.15 + u_chaos * 0.45);
    col += mix(u_accent, vec3(0.95, 0.98, 1.0), 0.45) * pMask * (0.9 + u_bloom * 0.8);
  }

  // Volumetric back aura + kick blast ring
  float aura = exp(-r * 2.2) * (0.28 + u_sub * 0.58 + u_kickPulse * 0.52);
  col += u_accent * aura * (0.55 + u_bloom * 0.65);

  float shockR = u_shockPhase * 1.15;
  float shockRing = exp(-abs(r - shockR) * 28.0) * max(0.0, 1.0 - shockR / 1.45) * (0.45 + u_kickPulse * 0.9);
  col += mix(u_accent, vec3(1.0), 0.35) * shockRing * 0.85;

  // Raymarch the ferrofluid core
  vec3 ro = vec3(0.0, 0.0, 2.95 - u_recoil * 0.16);
  vec3 rd = normalize(vec3(cp * 1.16, -1.78));

  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 44; i++) {
    vec3 pos = ro + rd * t;
    float d = ferroSDF(pos);
    if (d < 0.0028) { hit = true; break; }
    if (t > 4.3) break;
    t += d;
  }

  if (hit) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcFerroNormal(pos);
    vec3 viewDir = -rd;

    // 3-point industrial studio chrome lighting (cold top key, hot molten under-light, snare rim)
    vec3 l1 = normalize(vec3(0.75, 0.95, 0.65));
    vec3 l2 = normalize(vec3(-0.85, -0.6, 0.45));
    vec3 l3 = normalize(vec3(sin(u_time * 2.4), cos(u_time * 1.9), 0.8));

    float diff1 = max(dot(nor, l1), 0.0);
    float diff2 = max(dot(nor, l2), 0.0);
    float spec1 = pow(max(dot(reflect(-l1, nor), viewDir), 0.0), 36.0);
    float spec2 = pow(max(dot(reflect(-l2, nor), viewDir), 0.0), 18.0);
    float spec3 = pow(max(dot(reflect(-l3, nor), viewDir), 0.0), 48.0);
    float fresnel = pow(1.0 - max(dot(nor, viewDir), 0.0), 2.8);

    // Liquid obsidian chrome base + iridescent metallic specular bands
    vec3 baseMetal = vec3(0.022, 0.026, 0.035);
    vec3 surface = baseMetal
      + u_secondary * (diff1 * 0.28 + spec1 * (1.1 + u_air * 0.7))
      + u_accent * (diff2 * (0.62 + u_kick * 0.75) + spec2 * (0.95 + u_sub * 0.5))
      + vec3(1.0) * spec3 * (u_snarePulse * 1.4 + u_leadPres * 0.85)
      + mix(u_accent, vec3(1.0), 0.35 + u_snarePulse * 0.4) * fresnel * (1.35 + u_kickPulse * 1.2 + u_bloom * 0.6);

    // Molten glowing plasma veins inside deep ferrofluid valleys
    float crevice = smoothstep(0.66, 0.48, length(pos));
    surface += u_accent * crevice * (0.35 + u_sub * 0.85 + u_chaos * 0.75);

    col = mix(col, surface, 0.97);
  }

  return col;
}

// ============================================================
// MODE 1: HYPER-DETAILED BRUTALIST BLAST FURNACE CHAMBER
// ============================================================
vec3 renderFurnace(vec2 p) {
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.20 : 0.07;
  vec2 cp = p - vec2(0.0, yShift);
  float r = length(cp);
  float ang = atan(cp.y, cp.x);

  // Heavy industrial brushed steel + hexagonal ventilation grate
  float brush = fbm(vec2(ang * 18.0, r * 32.0 - u_time * 0.45));
  float hx = hexGrid(cp * 8.0);
  vec3 col = u_bg + u_secondary * (0.04 + brush * 0.08 + hx * 0.045) * max(0.2, 1.0 - r * 0.55);

  // Rotating volumetric turbine furnace shafts
  float blades = pow(max(0.0, sin(ang * 12.0 + u_time * (1.6 + u_lowMid * 2.4 + u_chaos * 1.8) + sin(r * 7.0) * 0.35)), 4.5);
  float shaftGlow = blades * exp(-r * 1.55) * (0.38 + u_sub * 0.9 + u_kickPulse * 0.8);
  col += u_accent * shaftGlow * (0.75 + u_bloom * 0.7);

  // Turbulent ridged molten slag & over-voltage plasma core
  vec2 heatUv = cp * (3.6 + u_subPitch * 1.4) + vec2(0.0, -u_time * (1.1 + u_chaos));
  float slag = ridgedFbm(heatUv + vec2(fbm(heatUv * 1.8 + u_time * 0.6)));
  float forgeMask = exp(-r * 2.35) * (0.55 + u_kick * 0.95 + u_chaos * 0.55);
  col += mix(u_accent, vec3(1.0, 0.94, 0.82), pow(slag, 2.2) * 0.75) * slag * forgeMask * (1.15 + u_bloom * 0.65);

  // Kick shockwave heat ring
  float shockR = u_shockPhase * 1.1;
  float ring = exp(-abs(r - shockR) * 26.0) * max(0.0, 1.0 - shockR / 1.35);
  col += mix(u_accent, vec3(1.0), 0.4) * ring * (0.65 + u_kickPulse * 0.8);

  // High-voltage snare/lead chamber arc flash
  col += mix(u_accent, vec3(1.0), 0.5) * (u_snarePulse * 0.32 + u_leadPres * 0.16) * exp(-r * 1.2);
  return col;
}

// ============================================================
// MODE 2: TACTICAL HEX-SONAR & THERMAL PITCH CRT SUBSTRATE
// ============================================================
vec3 renderSonar(vec2 p) {
  vec2 wp = p * (1.0 + 0.055 * dot(p, p));
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.18 : 0.06;
  vec2 cp = wp - vec2(0.0, yShift);
  float r = length(cp);
  float ang = atan(cp.y, cp.x);

  vec3 col = u_bg * 1.05;

  // Dual-scale tactical coordinate + hex micro-lattice
  vec2 g1 = abs(fract(wp * 10.0 - 0.5) - 0.5) / fwidth(wp * 10.0);
  float gridLine = 1.0 - min(min(g1.x, g1.y), 1.0);
  float hx = hexGrid(wp * 9.0);
  col += u_accent * (gridLine * 0.055 + hx * (0.03 + u_hatPulse * 0.08));

  // Expanding sonar ping wave on kicks
  float pingR = u_shockPhase * 1.35;
  float ping = exp(-abs(r - pingR) * 30.0) * max(0.0, 1.0 - pingR / 1.6);
  col += u_accent * ping * (0.55 + u_kickPulse * 0.9);

  // Dual counter-rotating radar sweep beams
  float sw1 = mod(-ang - u_time * (1.6 + u_lowMid * 1.2), 6.28318);
  float sw2 = mod(ang - u_time * 0.85, 6.28318);
  col += u_accent * exp(-sw1 * 3.6) * exp(-r * 1.05) * (0.30 + u_sub * 0.4 + u_bloom * 0.35);
  col += u_secondary * exp(-sw2 * 5.0) * exp(-r * 1.4) * (0.12 + u_leadPres * 0.35);

  // Pitch-tracking thermal horizon beam chasing u_leadPitch!
  float leadY = -0.35 + u_leadPitch * 0.95;
  float leadBeam = exp(-abs(wp.y - leadY) * 28.0) * (0.08 + u_leadPres * 0.65);
  col += mix(u_accent, vec3(1.0), 0.5) * leadBeam;

  // Chaos magnetic interference bands
  float hum = ridgedFbm(vec2(wp.x * 2.5, wp.y * 16.0 - u_time * 4.5));
  col += u_accent * pow(hum, 4.5) * (0.08 + u_chaos * 0.38 + u_snarePulse * 0.25);

  return col;
}

// ============================================================
// MODE 3: BRUTALIST MONOLITH CANYON, SEARCHLIGHTS & ELECTRIC HORIZON
// ============================================================
vec3 renderMonolith(vec2 p) {
  vec3 col = u_bg * 0.88;

  // Textured brutalist architectural concrete + subtle grid panels
  float concrete = fbm(p * vec2(9.0, 16.0)) * 0.5 + fbm(p * 34.0) * 0.5;
  float panel = smoothstep(0.95, 1.0, abs(sin(p.x * 12.0))) + smoothstep(0.96, 1.0, abs(sin(p.y * 12.0)));
  col += u_secondary * (concrete * 0.055 + panel * 0.03);

  // Twin volumetric searchlights sweeping faster with chaos & sub energy
  vec2 s1 = p - vec2(-0.58, 0.95);
  vec2 s2 = p - vec2(0.58, 0.95);
  float sweep = sin(u_time * (0.85 + u_chaos * 0.9)) * 0.38;
  float a1 = atan(s1.y, s1.x) + sweep;
  float a2 = atan(s2.y, s2.x) - sweep * 0.9;
  float beam1 = pow(max(0.0, cos(a1 * 3.0 + 2.4)), 14.0) * exp(-length(s1) * 0.58);
  float beam2 = pow(max(0.0, cos(a2 * 3.0 + 0.7)), 14.0) * exp(-length(s2) * 0.58);
  col += mix(u_secondary, u_accent, 0.55) * (beam1 + beam2) * (0.42 + u_sub * 0.85 + u_snarePulse * 0.85 + u_bloom * 0.45);

  // High-voltage electric horizon plasma seam reactive to Lead Synth & 808 Pitch
  float hY = (u_res.y / u_res.x > 1.3) ? 0.16 : 0.04;
  float wDisp = sampleWave(clamp(p.x * 0.55 + 0.5, 0.01, 0.99)) * (0.06 + u_chaos * 0.14);
  float slit = exp(-abs(p.y - hY - wDisp) * (18.0 - u_kickPulse * 9.0));
  float audioMod = sampleBand(abs(p.x) * 0.95);
  col += mix(u_accent, vec3(1.0), u_leadPres * 0.55) * slit * (0.28 + u_kickPulse * 1.1 + u_leadPres * 0.75 + audioMod * 0.6) * (0.65 + u_bloom * 0.65);

  // Vertical high-hat digital data rain columns in background
  float colId = floor(p.x * 24.0);
  float colHash = hash21(vec2(colId, floor(u_time * 14.0)));
  if (colHash > 0.78 - u_hatPulse * 0.35) {
    float drop = fract(p.y * 2.5 + u_time * (1.8 + colHash * 2.0));
    col += u_accent * exp(-drop * 6.0) * (0.10 + u_hatPulse * 0.35);
  }

  return col;
}

// ============================================================
// MODE 4 (X-05): NON-EUCLIDEAN HYPERBOLIC WORMHOLE & 4D FOLD
// ============================================================
vec3 renderHyperbolic(vec2 p) {
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.20 : 0.07;
  vec2 cp = p - vec2(0.0, yShift);
  float r = length(cp) + 1e-4;
  float ang = atan(cp.y, cp.x);

  // Poincare-inspired radial inversion warp modulated by 808 pitch & recoil
  float invR = 0.75 / (r + 0.18 - u_recoil * 0.05);
  vec2 hyp = vec2(cos(ang + u_time * 0.28 + u_subPitch * 1.4), sin(ang + u_time * 0.28 + u_subPitch * 1.4)) * invR;
  vec2 fold = abs(fract(hyp * 1.35 + vec2(0.0, u_time * 0.35)) - 0.5);
  float lattice = smoothstep(0.04, 0.0, min(fold.x, fold.y));

  vec3 col = u_bg * 1.1;
  float band = sampleBand(clamp(r * 0.85, 0.02, 0.96));

  // Iridescent hyperbolic interference sheets
  float wave = sin(invR * (4.2 + u_subPitch * 4.5) - u_time * 2.8 + sin(ang * 6.0) * (0.4 + u_chaos * 0.8));
  float sheet = pow(max(0.0, wave * 0.5 + 0.5), 3.0) * exp(-r * 1.1);
  col += mix(u_accent, u_secondary, 0.5 + 0.5 * sin(invR * 1.6 + u_time)) * sheet * (0.35 + u_sub * 0.55 + band * 0.45);
  col += u_secondary * lattice * exp(-r * 1.3) * (0.14 + u_leadPres * 0.55 + u_hatPulse * 0.28);

  // Central dimensional singularity aura
  float sing = exp(-r * 3.8) * (0.45 + u_kickPulse * 1.1 + u_bloom * 0.5);
  col += mix(u_accent, vec3(1.0), 0.35) * sing;
  return col;
}

// ============================================================
// MODE 5 (X-06): ALIEN VORONOI BIO-MEMBRANE & BIOLUMINESCENCE
// ============================================================
float voronoiEdge(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md1 = 8.0, md2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      float h = hash21(n + g);
      vec2 o = 0.5 + 0.42 * sin(t + 6.2831 * vec2(h, fract(h * 17.3)));
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md1) { md2 = md1; md1 = d; }
      else if (d < md2) { md2 = d; }
    }
  }
  return sqrt(md2) - sqrt(md1);
}

vec3 renderBioMembrane(vec2 p) {
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.16 : 0.05;
  vec2 cp = p - vec2(0.0, yShift);
  float r = length(cp);

  // Organic domain warp breathing with 808 sub wave
  float w = sampleWave(clamp(cp.y * 0.45 + 0.5, 0.02, 0.98)) * (0.09 + u_sub * 0.14);
  vec2 bioUv = cp * (3.2 + u_subPitch * 1.2) + vec2(w, -u_time * 0.28);
  float cellDist = voronoiEdge(bioUv, u_time * (0.9 + u_chaos * 1.1));
  float vein = smoothstep(0.11 + u_kickPulse * 0.06, 0.0, cellDist);
  float tissue = smoothstep(0.0, 0.55, cellDist);

  vec3 col = u_bg * 1.05;
  // Bioluminescent subsurface veins pulsing from spine outward!
  float spineGlow = exp(-abs(cp.x) * (4.2 - u_sub * 1.6));
  col += u_secondary * tissue * spineGlow * (0.14 + u_sub * 0.28);
  col += mix(u_accent, u_secondary, 0.35 + 0.35 * sin(cp.y * 4.0 - u_time * 2.5)) * vein * (0.28 + u_sub * 0.72 + u_leadPres * 0.7 + u_bloom * 0.4) * exp(-r * 0.75);

  // Electric synaptic shock ripple along cellular membrane on kicks
  float pulse = exp(-abs(r - u_shockPhase * 1.15) * 18.0) * vein * (0.9 + u_kickPulse * 1.4);
  col += vec3(1.0) * pulse * 0.75;
  return col;
}

// ============================================================
// MODE 6 (X-07): RELATIVISTIC BLACK HOLE ACCRETION & GRAVITY WELL
// ============================================================
vec3 renderBlackHole(vec2 p) {
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.20 : 0.07;
  vec2 cp = p - vec2(0.0, yShift);
  float r = length(cp) + 1e-4;
  float ang = atan(cp.y, cp.x);

  vec3 col = u_bg * 0.95;

  // Relativistic polar jets shooting vertically on drops & snares
  float jet = exp(-abs(cp.x) * (16.0 - u_sub * 6.0)) * exp(-abs(cp.y) * 1.15);
  float jetTurb = ridgedFbm(vec2(cp.x * 6.0, cp.y * 5.0 - sign(cp.y) * u_time * 3.8));
  col += mix(u_accent, u_secondary, 0.4) * jet * jetTurb * (0.32 + u_sub * 0.9 + u_snarePulse * 0.95 + u_bloom * 0.5);

  // Swirling gravitational accretion swirl
  float swirlAng = ang + 1.4 / (r + 0.24) - u_time * (0.85 + u_chaos * 0.9);
  float disk = ridgedFbm(vec2(swirlAng * 2.2, r * 5.5 - u_time * 1.4));
  float ringEnv = exp(-pow((r - (0.36 + u_recoil * 0.04)) * 3.8, 2.0));
  col += mix(u_accent, vec3(1.0, 0.95, 0.9), disk * 0.5) * disk * ringEnv * (0.9 + u_kick * 1.1 + u_bloom * 0.6);

  // Sharp photon sphere ring + obsidian event horizon core
  float photon = exp(-abs(r - (0.24 + u_recoil * 0.02)) * 42.0) * (0.85 + u_kickPulse * 1.2 + u_leadPres * 0.7);
  col += mix(u_secondary, vec3(1.0), 0.55) * photon;
  col *= smoothstep(0.18, 0.25, r); // Pitch-black gravity singularity center!

  // Distant lensed alien starfield twinkling on hi-hats
  vec2 stCell = floor(cp * 24.0);
  float stH = hash21(stCell);
  if (stH > 0.955) {
    float tw = 0.4 + 0.6 * sin(u_time * 8.0 + stH * 90.0);
    col += u_secondary * tw * (0.25 + u_hatPulse * 0.95) * smoothstep(0.26, 0.45, r);
  }
  return col;
}

// ============================================================
// MODE 7 (X-08): XENO-MONOLITH AURORA & INTERFERENCE FRINGES
// ============================================================
vec3 renderXenoAurora(vec2 p) {
  vec3 col = u_bg * 1.05;

  // Vertical alien transmission interference curtains
  float wMod = sampleWave(clamp(p.x * 0.45 + 0.5, 0.01, 0.99));
  float band = sampleBand(clamp(abs(p.x) * 0.85, 0.02, 0.95));

  float cur1 = ridgedFbm(vec2(p.x * (3.2 + u_subPitch * 2.0), p.y * 1.4 - u_time * (0.55 + u_chaos * 0.6)));
  float cur2 = fbm(vec2(p.x * 6.5 + u_time * 0.4, p.y * 3.0 + wMod * 1.5));

  // Iridescent dual-palette harmonic interference bands
  float fringe = sin((cur1 * 8.0 + cur2 * 4.0) - u_time * 2.2 + u_leadPitch * 5.0) * 0.5 + 0.5;
  vec3 irid = mix(u_accent, u_secondary, fringe);

  float centerColumn = exp(-abs(p.x) * 2.1);
  col += irid * pow(cur1, 2.6) * (0.28 + u_sub * 0.65 + band * 0.55 + u_bloom * 0.45) * (0.45 + centerColumn * 0.85);

  // Horizontal alien decryption scan-laser locked to lead pitch!
  float scanY = -0.35 + u_leadPitch * 0.9;
  float laser = exp(-abs(p.y - scanY) * 34.0) * (0.12 + u_leadPres * 0.95 + u_snarePulse * 0.5);
  col += mix(u_secondary, vec3(1.0), 0.5) * laser;

  // Fine horizontal monolith micro-striations
  float stria = smoothstep(0.86, 1.0, sin(p.y * 95.0 - u_time * 3.0));
  col += u_secondary * stria * 0.045 * (1.0 + u_hatPulse * 2.0);
  return col;
}

// ============================================================
// MODE 8: OUTRUN / RETRO HORIZON SUN & STARLIGHT GRID (Ambient / Phonk / Synth)
// ============================================================
vec3 renderOutrunGrid(vec2 p) {
  vec3 col = u_bg * 1.05;
  float hY = (u_res.y / u_res.x > 1.3) ? 0.14 : 0.04;

  // Starfield sky above horizon
  if (p.y > hY) {
    vec2 sky = p - vec2(0.0, hY);
    float skyGrad = exp(-sky.y * 2.4);
    col += mix(u_accent, u_secondary, 0.45) * skyGrad * (0.28 + u_sub * 0.35 + u_bloom * 0.3);

    // Segmented sunset/tungsten disc
    vec2 sunP = p - vec2(0.0, hY + 0.36);
    float sr = length(sunP);
    float sunRad = 0.27 + u_sub * 0.04 + u_recoil * 0.025;
    if (sr < sunRad) {
      float stripes = smoothstep(0.18, 0.25, fract((sunP.y + sunRad) * 9.0 - u_time * 0.35));
      float mask = mix(1.0, stripes, smoothstep(0.08, -0.22, sunP.y));
      vec3 sunCol = mix(u_accent, vec3(1.0, 0.94, 0.8), clamp((sunP.y + sunRad) / (sunRad * 2.0), 0.0, 1.0));
      col = mix(col, sunCol * (1.05 + u_bloom * 0.35), mask);
    }
    col += u_accent * exp(-abs(sr - sunRad) * 14.0) * (0.35 + u_kickPulse * 0.5);

    // Subtle twinkling stars
    vec2 sc = floor(p * 30.0);
    float sh = hash21(sc);
    if (sh > 0.965 && sr > sunRad + 0.05) {
      col += vec3(1.0) * (0.35 + 0.65 * sin(u_time * 5.0 + sh * 80.0)) * (0.4 + u_hatPulse * 0.8);
    }
  } else {
    // 3D perspective rushing synth grid floor
    float z = 0.28 / max(0.015, hY - p.y);
    float gx = p.x * z * 1.15;
    float gz = z + u_time * (1.8 + u_lowMid * 1.4);
    vec2 grid = abs(fract(vec2(gx, gz)) - 0.5);
    float line = smoothstep(0.44, 0.495, max(grid.x, grid.y));
    float fog = exp(-z * 0.14);
    float band = sampleBand(clamp(abs(p.x) * 0.85, 0.02, 0.96));
    col += mix(u_accent, u_secondary, 0.35) * line * fog * (0.48 + u_sub * 0.65 + band * 0.55);
    col += u_accent * exp(-(hY - p.y) * 9.0) * (0.28 + u_kickPulse * 0.45);
  }
  return col;
}

// ============================================================
// MODE 9: VOLUMETRIC WAREHOUSE RAVE LASER FOG & ACID HAZE (Techno / Trap)
// ============================================================
vec3 renderRaveHaze(vec2 p) {
  vec3 col = u_bg * 0.92;
  float smoke = fbm(p * 2.6 + vec2(u_time * 0.18, -u_time * 0.25));
  float smoke2 = fbm(p * 5.4 - vec2(u_time * 0.32, u_time * 0.14));
  float fog = smoke * 0.6 + smoke2 * 0.4;

  // 4 sweeping volumetric club laser beams from top corners
  float beams = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 orig = vec2(-0.75 + fi * 0.5, 1.05);
    vec2 d = p - orig;
    float ang = atan(d.y, d.x) + sin(u_time * (0.85 + fi * 0.22) + u_subPitch * 2.0) * 0.45;
    float fan = pow(max(0.0, cos(ang * 5.0 + fi * 1.1)), 18.0) * exp(-length(d) * 0.52);
    beams += fan;
  }
  col += mix(u_accent, u_secondary, 0.45) * beams * (0.35 + fog * 0.95) * (0.45 + u_sub * 0.85 + u_kickPulse * 0.95 + u_bloom * 0.5);

  // Acid liquid floor reflection shimmer
  float wave = sampleWave(clamp(p.x * 0.5 + 0.5, 0.02, 0.98));
  float floorGlow = exp(-abs(p.y + 0.55 - wave * 0.08) * 6.5) * (0.22 + u_kickPulse * 0.55 + u_leadPres * 0.45);
  col += u_secondary * floorGlow * (0.5 + fog);
  return col;
}

// ============================================================
// MODE 10: LIQUID CHROME MERCURY WAVE FIELD (DnB / Liquid / Trap Chrome)
// ============================================================
vec3 renderLiquidMercury(vec2 p) {
  vec3 col = u_bg * 1.05;
  vec2 q = p * 2.2;
  float t = u_time * 0.55;

  // Domain-warped liquid metal ripples
  vec2 w1 = vec2(fbm(q + vec2(t, -t * 0.7)), fbm(q + vec2(-t * 0.6, t * 0.9)));
  float h = fbm(q + w1 * (1.8 + u_sub * 1.2 + u_chaos * 0.8));
  float ridge = pow(1.0 - abs(h * 2.0 - 1.0), 4.0);
  float chromeSpec = pow(max(0.0, sin(h * 18.0 - u_time * 2.2 + u_subPitch * 4.0)), 6.0);

  col += u_secondary * ridge * (0.28 + u_lowMid * 0.45 + u_air * 0.4);
  col += mix(u_accent, vec3(1.0), 0.4) * chromeSpec * (0.22 + u_kickPulse * 0.75 + u_leadPres * 0.65 + u_bloom * 0.4);
  return col;
}

// ============================================================
// MODE 11: WARM VOLUMETRIC NEBULA & LO-FI BOKEH DRIFT (Ambient / Lo-Fi)
// ============================================================
vec3 renderWarmNebula(vec2 p) {
  vec3 col = u_bg * 1.1;
  vec2 np = p * 1.65 + vec2(u_time * 0.08, -u_time * 0.06);
  float n1 = fbm(np + fbm(np * 1.4 - u_time * 0.09));
  float n2 = fbm(np * 2.1 + vec2(3.1, 1.7) + n1);

  vec3 neb = mix(u_accent, u_secondary, smoothstep(0.25, 0.78, n2));
  col += neb * pow(n1, 1.8) * (0.42 + u_sub * 0.45 + u_bloom * 0.45);

  // Soft glowing bokeh orbs drifting slowly
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      sin(u_time * (0.14 + fi * 0.03) + fi * 2.1) * 0.62,
      cos(u_time * (0.11 + fi * 0.025) + fi * 1.7) * 0.78
    );
    float d = length(p - bp);
    float b = smoothstep(0.22, 0.04, d) * (0.10 + u_sub * 0.14 + u_leadPres * 0.12);
    col += mix(u_secondary, u_accent, fract(fi * 0.37)) * b;
  }
  return col;
}

vec3 evalScene(vec2 p) {
  if (u_mode == 0) return renderFerro(p);
  if (u_mode == 1) return renderFurnace(p);
  if (u_mode == 2) return renderSonar(p);
  if (u_mode == 3) return renderMonolith(p);
  if (u_mode == 4) return renderHyperbolic(p);
  if (u_mode == 5) return renderBioMembrane(p);
  if (u_mode == 6) return renderBlackHole(p);
  if (u_mode == 7) return renderXenoAurora(p);
  if (u_mode == 8) return renderOutrunGrid(p);
  if (u_mode == 9) return renderRaveHaze(p);
  if (u_mode == 10) return renderLiquidMercury(p);
  return renderWarmNebula(p);
}

void main() {
  vec2 uv = vUv;
  float aspect = u_res.x / u_res.y;
  float yShift = (u_res.y / u_res.x > 1.3) ? 0.10 : 0.035;

  // 1) Kick Shockwave Radial Space-Refraction Lens!
  vec2 dCenter = (uv - vec2(0.5, 0.5 + yShift)) * vec2(aspect, 1.0);
  float dLen = length(dCenter);
  float waveFront = u_shockPhase * 0.72;
  float lens = exp(-pow((dLen - waveFront) * 14.0, 2.0)) * max(0.0, 1.0 - u_shockPhase * 0.75) * (0.014 + u_kickPulse * 0.022);
  if (dLen > 0.001) {
    uv -= (dCenter / dLen) * lens * vec2(1.0 / aspect, 1.0);
  }

  // 2) Violent Chaotic Glitch Slice Tearing on Snare / Clipping Spikes
  float glitchAmt = u_glitch * (u_kickPulse * 0.42 + u_snarePulse * 0.85 + u_chaos * 0.52);
  if (glitchAmt > 0.07) {
    float slice = floor(uv.y * (22.0 + u_chaos * 24.0));
    float rnd = hash21(vec2(slice, floor(u_time * 30.0)));
    if (rnd > 0.88 - glitchAmt * 0.24) {
      uv.x += (rnd - 0.5) * 0.075 * glitchAmt;
    }
  }

  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  // 3) Zero-cost screen-space derivative chromatic dispersion on heavy transients (keeps 60fps!)
  vec3 col = evalScene(p);
  if (glitchAmt > 0.12) {
    float ca = 1.6 * glitchAmt;
    col.r = clamp(col.r + dFdx(col.r) * ca * 4.0, 0.0, 1.5);
    col.b = clamp(col.b - dFdx(col.b) * ca * 4.0, 0.0, 1.5);
  }

  // 4) Snare white-hot over-exposure flash pulse
  col += u_accent * u_snarePulse * 0.09 * u_bloom;

  // 5) Crisp CRT Scanlines + High-Contrast Industrial Film Grain
  float scan = sin(uv.y * u_res.y * 1.2) * 0.5 + 0.5;
  col *= 1.0 - u_grain * 0.15 * (1.0 - scan);
  float grain = (hash21(uv * u_res + fract(u_time * 57.31)) - 0.5) * 0.15 * (u_grain + u_chaos * 0.25);
  col += grain;

  // 6) Vignette + Filmic Tone Curve
  float vig = 1.0 - dot((uv - 0.5) * 1.24, (uv - 0.5) * 1.24) * 0.74;
  col *= clamp(vig, 0.16, 1.0);
  col = col / (1.0 + col * 0.22);

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class ShaderEngine {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 540;
    this.canvas.height = 960;
    this.gl = null;
    this.program = null;
    this.audioTex = null;
    this.audioTexData = new Uint8Array(96 * 2 * 4);
    this.uniforms = {};
    this.ready = false;
    this.shockPhase = 1.5;

    this._init();
  }

  _init() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
    if (!gl) {
      console.warn('WebGL2 unavailable; falling back to 2D procedural backdrop.');
      return;
    }
    this.gl = gl;

    const vs = this._compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Shader link error:', gl.getProgramInfoLog(prog));
      return;
    }
    this.program = prog;

    // 96x2 RGBA texture: Row 0 = 96 log FFT bands, Row 1 = mono waveform
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 96, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.audioTexData);
    this.audioTex = tex;

    const names = [
      'u_res', 'u_time', 'u_mode',
      'u_sub', 'u_subPitch', 'u_kick', 'u_lowMid', 'u_highMid', 'u_air',
      'u_kickPulse', 'u_snarePulse', 'u_hatPulse',
      'u_leadPres', 'u_leadPitch', 'u_chaos', 'u_shockPhase', 'u_recoil',
      'u_grain', 'u_glitch', 'u_bloom',
      'u_bg', 'u_accent', 'u_secondary', 'u_audioTex'
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }

    this.ready = true;
  }

  _compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  resizeForMaster(masterW, masterH) {
    const scale = 0.5;
    const w = Math.max(320, Math.round(masterW * scale));
    const h = Math.max(320, Math.round(masterH * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      if (this.gl) {
        this.gl.viewport(0, 0, w, h);
      }
    }
  }

  render(audio, palette, mode, params, timeSec, dt = 0.016) {
    if (!this.ready) return false;
    const gl = this.gl;

    // Step shockwave phase on kick triggers
    if (audio.kickPulse > 0.62 && this.shockPhase > 0.25) {
      this.shockPhase = 0;
    }
    this.shockPhase = Math.min(2.0, this.shockPhase + dt * (1.85 + audio.chaos * 0.9) * params.speed);

    // Upload 96 FFT bands + waveform to GPU texture
    const data = this.audioTexData;
    const bands = audio.logBands;
    const wave = audio.timeMono;
    const waveStride = Math.floor(wave.length / 96);

    for (let i = 0; i < 96; i++) {
      const bVal = Math.min(255, Math.max(0, Math.round(bands[i] * 255)));
      const idx0 = i * 4;
      data[idx0] = bVal;
      data[idx0 + 1] = bVal;
      data[idx0 + 2] = bVal;
      data[idx0 + 3] = 255;

      const wVal = Math.min(255, Math.max(0, Math.round((wave[i * waveStride] * 0.5 + 0.5) * 255)));
      const idx1 = (96 + i) * 4;
      data[idx1] = wVal;
      data[idx1 + 1] = wVal;
      data[idx1 + 2] = wVal;
      data[idx1 + 3] = 255;
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 96, 2, gl.RGBA, gl.UNSIGNED_BYTE, data);

    gl.useProgram(this.program);
    const u = this.uniforms;
    gl.uniform2f(u.u_res, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.u_time, timeSec * params.speed);
    gl.uniform1i(u.u_mode, mode);

    gl.uniform1f(u.u_sub, audio.sub);
    gl.uniform1f(u.u_subPitch, audio.subPitchNorm);
    gl.uniform1f(u.u_kick, audio.kick);
    gl.uniform1f(u.u_lowMid, audio.lowMid);
    gl.uniform1f(u.u_highMid, audio.highMid);
    gl.uniform1f(u.u_air, audio.air);
    gl.uniform1f(u.u_kickPulse, audio.kickPulse);
    gl.uniform1f(u.u_snarePulse, audio.snarePulse);
    gl.uniform1f(u.u_hatPulse, audio.hatPulse);
    gl.uniform1f(u.u_leadPres, audio.leadPresence);
    gl.uniform1f(u.u_leadPitch, audio.leadPitchNorm);
    gl.uniform1f(u.u_chaos, audio.chaos * params.chaosDrive);
    gl.uniform1f(u.u_shockPhase, this.shockPhase);
    gl.uniform1f(u.u_recoil, audio.recoil * params.recoil);

    gl.uniform1f(u.u_grain, params.grain);
    gl.uniform1f(u.u_glitch, params.glitch);
    gl.uniform1f(u.u_bloom, params.bloom);

    gl.uniform3fv(u.u_bg, palette.bgRgb);
    gl.uniform3fv(u.u_accent, palette.accentRgb);
    gl.uniform3fv(u.u_secondary, palette.secondaryRgb);
    gl.uniform1i(u.u_audioTex, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }
}
