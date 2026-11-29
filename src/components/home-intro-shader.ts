export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  kind: "hero" | "nav" | "cta" | "text" | "control" | "banner";
}

export interface InkDropSpec {
  /** Impact target in CSS pixels */
  x: number;
  y: number;
  /** Normalized start time (0..1 of fluid phase) */
  tStart: number;
  /** Normalized impact time (0..1 of fluid phase) */
  tHit: number;
  /** Base droplet radius in CSS pixels */
  radius: number;
  /** Fluid impulse strength (1.0 = standard hero drop) */
  strength: number;
  /** 0 = hero dark basin drop, 1 = navbar / light-surface element drop */
  layer: 0 | 1;
  /** Deterministic seed for splash asymmetry */
  seed: number;
}

export interface FullPageIntroMetrics {
  width: number;
  height: number;
  navLineY: number;
  heroTop: number;
  heroBottom: number;
  ctaRect: RectBox | null;
  elementBoxes: RectBox[];
  drops: InkDropSpec[];
}

export const FULLSCREEN_VERT = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * Pass 1: GPU Ping-Pong Shallow-Water Ripple & Viscous Ink Transport Simulation
 *
 * Texture channels (ping-pong FBO):
 *   R = inkMass       (0..1 liquid ink coverage & thickness)
 *   G = waveH         (0.5 = resting surface; >0.5 crest, <0.5 trough)
 *   B = wavePrev      (previous waveH for Verlet shallow-water ripple propagation)
 *   A = settledAge    (0..1 how long ink has seated into its DOM shape)
 *
 * Mold texture (uMold, rasterized once from ALL measured live DOM elements):
 *   R = heroBasin     (1.0 inside .premium-hero minus CTA cutout)
 *   G = contentShapes (1.0 inside every measured nav link, logo, heading line, copy block, button, control)
 *   B = attractField  (soft blurred gravity-well field pulling flowing ink into every element's exact silhouette)
 *   A = ctaCutout     (1.0 inside the warm-paper primary CTA rectangle)
 */
export const FLUID_SIM_FRAG = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uPrev;
uniform sampler2D uMold;
uniform vec2 uTexel;
uniform vec2 uRes;
uniform float uTime;      // fluid phase progress 0..1
uniform float uDt;        // substep delta
uniform float uNavLineY;  // normalized 0..1 from top

// Up to 8 drop impact impulses injected on their impact substep
// xy = UV impact center (y=0 bottom, y=1 top), z = normalized radius, w = impulse intensity
uniform vec4 uImpacts[8];
uniform int uImpactCount;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbmNoise(vec2 p) {
  float v = 0.0;
  float a = 0.54;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.07 + vec2(13.1, 29.7);
    a *= 0.48;
  }
  return v;
}

float paperFibers(vec2 uv) {
  vec2 p = uv * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 10.5;
  return fbmNoise(p);
}

void main() {
  vec4 c = texture2D(uPrev, vUv);
  vec4 mold = texture2D(uMold, vUv);

  float ink = c.r;
  float h = c.g;
  float hPrev = c.b;
  float age = c.a;

  // 8-neighbor stencil for isotropic shallow-water waves & viscous ink spreading
  vec2 dx = vec2(uTexel.x, 0.0);
  vec2 dy = vec2(0.0, uTexel.y);

  vec4 nL = texture2D(uPrev, vUv - dx);
  vec4 nR = texture2D(uPrev, vUv + dx);
  vec4 nD = texture2D(uPrev, vUv - dy);
  vec4 nU = texture2D(uPrev, vUv + dy);

  vec4 nLD = texture2D(uPrev, vUv - dx - dy);
  vec4 nRD = texture2D(uPrev, vUv + dx - dy);
  vec4 nLU = texture2D(uPrev, vUv - dx + dy);
  vec4 nRU = texture2D(uPrev, vUv + dx + dy);

  // Mold neighbors for physical wall containment & gravity-well attraction
  vec4 mL = texture2D(uMold, vUv - dx);
  vec4 mR = texture2D(uMold, vUv + dx);
  vec4 mD = texture2D(uMold, vUv - dy);
  vec4 mU = texture2D(uMold, vUv + dy);

  // 1. Shallow-Water Wave Equation (smooth concentric ripples + interference!)
  float hAvg =
    (nL.g + nR.g + nD.g + nU.g) * 0.20 +
    (nLD.g + nRD.g + nLU.g + nRU.g) * 0.05;
  float lapH = hAvg - h;

  float velH = (h - hPrev) * 0.964;
  float waveSpeed = 0.42;
  float nextH = h + velH + lapH * waveSpeed;
  float wetness = smoothstep(0.02, 0.16, ink);
  nextH = mix(0.5, nextH, 0.74 + 0.26 * wetness);
  // Settle waves peacefully toward glass-flat near the end
  nextH = mix(nextH, 0.5, smoothstep(0.62, 0.92, uTime) * 0.16);

  // 2. CFL-Safe Viscous Semi-Lagrangian Advection (NO ballistic streaks!)
  vec2 waveGrad = vec2(nR.g - nL.g, nU.g - nD.g);
  vec2 moldGrad = vec2(mR.b - mL.b, mU.b - mD.b);

  // Organic curling paper-fiber flow field
  float fiber = paperFibers(vUv);
  float fiberX = paperFibers(vUv + dx * 3.0) - fiber;
  float fiberY = paperFibers(vUv + dy * 3.0) - fiber;
  vec2 fiberCurl = vec2(-fiberY, fiberX) * 2.4;

  // Clamp velocity strictly within CFL limit (<= 1.35 texels/step) so ink flows as rich, smooth billowing liquid!
  float moldPull = mix(0.50, 1.30, smoothstep(0.26, 0.68, uTime));
  vec2 rawVel =
    waveGrad * 1.45 -
    moldGrad * moldPull * 1.6 +
    fiberCurl * (1.0 - smoothstep(0.55, 0.85, uTime));
  float speed = length(rawVel);
  vec2 flowVel = speed > 1.35 ? rawVel * (1.35 / speed) : rawVel;

  vec2 advUv = clamp(vUv - flowVel * uTexel, uTexel, 1.0 - uTexel);
  float advInk = texture2D(uPrev, advUv).r;

  // Isotropic capillary diffusion modulated by organic paper grain -> billowing liquid lobes!
  float avgNeighbor =
    (nL.r + nR.r + nD.r + nU.r) * 0.195 +
    (nLD.r + nRD.r + nLU.r + nRU.r) * 0.055;
  float maxNeighbor = max(
    max(max(nL.r, nR.r), max(nD.r, nU.r)),
    max(max(nLD.r, nRD.r), max(nLU.r, nRU.r))
  );

  float inHero = mold.r;
  float inContent = mold.g;
  float inCta = mold.a;

  float yFromTop = 1.0 - vUv.y;
  float isNavbar = 1.0 - smoothstep(uNavLineY - 0.004, uNavLineY + 0.004, yFromTop);

  // Anisotropic cotton-fiber wicking creates feathery natural liquid contours
  float wickBias = 0.56 + 0.88 * fiber;
  float spreadRate = mix(0.34, 0.105, isNavbar) * wickBias;
  float diffused = mix(advInk, max(advInk, avgNeighbor * 1.09 + maxNeighbor * 0.14), spreadRate);
  float nextInk = diffused;

  // Smooth basin completion: once ink floods into the hero, capillary pressure pulls it seamlessly into every corner
  float basinFill = smoothstep(0.28, 0.66, uTime) * inHero * smoothstep(0.02, 0.30, maxNeighbor);
  nextInk = min(1.0, nextInk + basinFill * 0.17 * wickBias);

  // Navbar surface-tension snap: ink splashes over logo, nav links & Contact CTA, then pulls cleanly into their silhouettes!
  float navTighten = smoothstep(0.32, 0.68, uTime) * isNavbar;
  if (isNavbar > 0.5) {
    float outsideNavShape = 1.0 - max(inContent, mold.b * 0.42);
    nextInk *= 1.0 - outsideNavShape * navTighten * 0.22;
    if (inContent > 0.20 && maxNeighbor > 0.04) {
      nextInk = min(1.0, nextInk + 0.13 * inContent);
    }
  }

  // Primary CTA button carve-out: dark hero ink parts cleanly around the warm-paper button rectangle!
  float ctaCarve = smoothstep(0.26, 0.60, uTime) * inCta;
  if (ctaCarve > 0.001) {
    nextInk *= 1.0 - ctaCarve * 0.38;
    float ctaEdge = clamp((1.0 - inCta) * (mL.a + mR.a + mD.a + mU.a) * 0.25, 0.0, 1.0);
    nextH += ctaEdge * ctaCarve * 0.028;
  }

  // Hero liquid meniscus gently reflects off the navbar boundary wall (y = uNavLineY)
  if (isNavbar < 0.5 && yFromTop < uNavLineY + 0.012 && ink > 0.14) {
    nextH += 0.011 * (1.0 - smoothstep(0.45, 0.74, uTime));
  }

  // 3. Inject New Drop Impacts (Organic FBM Splash Pools + Concentric Shallow-Water Ripples!)
  float aspect = uRes.x / max(uRes.y, 1.0);
  for (int i = 0; i < 8; i++) {
    if (i >= uImpactCount) break;
    vec4 imp = uImpacts[i];
    if (imp.w <= 0.001) continue;

    vec2 dp = (vUv - imp.xy) * vec2(aspect, 1.0);
    float dist = length(dp);
    float rad = imp.z;

    // Organic noise-warped splash shape (replaces mechanical sin-spokes with true natural liquid lobes!)
    vec2 dir = dist > 0.0001 ? dp / dist : vec2(1.0, 0.0);
    float lobeNoise = fbmNoise(dir * 2.6 + imp.xy * 19.0);
    float fineNoise = vnoise(dir * 7.0 - imp.xy * 37.0);
    float organicRad = rad * (0.86 + 0.85 * lobeNoise + 0.26 * fineNoise);
    float splashMask = 1.0 - smoothstep(organicRad * 0.42, organicRad * 1.48, dist);

    // Subtle organic micro-droplet flecks around impact perimeter
    float fleckNoise = vnoise(dp * 42.0 + imp.xy * 51.0);
    float fleckRing = exp(-pow((dist - rad * 1.85) / max(rad * 0.52, 0.005), 2.0));
    float specks = smoothstep(0.76, 0.90, fleckNoise) * fleckRing;

    float addInk = (splashMask + specks * 0.65) * imp.w;
    nextInk = max(nextInk, clamp(nextInk + addInk * 0.95, 0.0, 1.0));

    // Smooth shallow-water splash crater + expanding concentric ripple crest
    float crater = -exp(-pow(dist / max(rad * 0.72, 0.005), 2.0)) * 0.26;
    float crest = exp(-pow((dist - rad * 1.18) / max(rad * 0.52, 0.005), 2.0)) * 0.34;
    nextH += (crater + crest) * imp.w;
  }

  // 4. Track Settled Age (smoothly drives organic ink clarification behind the wet front!)
  float isFilled = smoothstep(0.22, 0.54, nextInk);
  float ageStep = isFilled * uDt * (0.78 + 0.42 * smoothstep(0.38, 0.78, uTime));
  float nextAge = clamp(age + ageStep, 0.0, 1.0);

  gl_FragColor = vec4(
    clamp(nextInk, 0.0, 1.0),
    clamp(nextH, 0.0, 1.0),
    clamp(h, 0.0, 1.0),
    nextAge
  );
}
`;

/**
 * Pass 2: High-DPI 3D Glossy Liquid Ink Display & Seamless Live Website Reveal
 */
export const FLUID_DISPLAY_FRAG = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSim;
uniform sampler2D uMold;
uniform vec2 uRes;
uniform vec2 uSimTexel;
uniform float uTime;      // fluid phase progress 0..1
uniform float uNavLineY;  // normalized 0..1 from top

// Active mid-air falling drops (up to 10 in flight simultaneously)
// xy = current CSS px position, z = radius CSS px, w = fall progress u (0..1)
uniform vec4 uFalling[10];
uniform int uFallingCount;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = r * p * 2.04 + vec2(13.7, 29.3);
    a *= 0.48;
  }
  return v;
}

float easeInOutCubic(float x) {
  float c = clamp(x, 0.0, 1.0);
  return c < 0.5 ? 4.0 * c * c * c : 1.0 - pow(-2.0 * c + 2.0, 3.0) * 0.5;
}

// Organic, fluidly wobbling falling ink droplet (smooth bulbous head tapering to a delicate liquid filament)
float evalFallingDrops(vec2 p) {
  float d = 9999.0;
  for (int i = 0; i < 10; i++) {
    if (i >= uFallingCount) break;
    vec4 dr = uFalling[i];
    if (dr.w <= 0.001) continue;

    vec2 c = dr.xy;
    float r = dr.z;
    float u = dr.w;

    vec2 dp = p - c;
    // Subtle liquid surface oscillation as the drop falls through air
    float wobble = sin(dp.y * 0.14 + u * 12.0 + c.x * 0.05) * r * 0.07;
    dp.x += wobble;

    // Heavier, slightly flattened bulbous base (air resistance) + silky tapering upper tail
    float stretch = 1.0 + 0.85 * u;
    float isTail = clamp(-dp.y / max(r * 2.6 * stretch, 1.0), 0.0, 1.0);
    float widthScale = mix(0.92, 3.2, isTail * isTail);
    float yScale = mix(0.95, 1.65 * stretch, isTail);
    vec2 td = vec2(dp.x * widthScale, dp.y / yScale);
    float dropD = length(td) - r * (0.86 + 0.12 * u);

    d = min(d, dropD);
  }
  return d;
}

void main() {
  vec2 p = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
  float yFromTop = 1.0 - vUv.y;

  // --- Hexacomb Tactile Cotton Paper & Glossy India Ink Palette ---
  vec3 cPaper = vec3(0.9529, 0.9451, 0.9216);      // #f3f1eb warm cotton paper
  vec3 cDampPaper = vec3(0.848, 0.826, 0.774);     // capillary wet paper halo
  vec3 cInkDeep = vec3(0.055, 0.063, 0.055);       // glossy wet carbon ink
  vec3 cInkMid = vec3(0.122, 0.138, 0.119);        // translucent charcoal-olive ink
  vec3 cSpecKey = vec3(0.97, 0.95, 0.90);          // overhead studio softbox specular
  vec3 cSpecWarm = vec3(0.76, 0.65, 0.45);         // subtle warm brass rim reflection

  float toothFine = vnoise(p * 0.48) - 0.5;
  float toothMid = fbm2(p * 0.018) - 0.5;
  float edgeVig = dot(vUv - 0.5, vUv - 0.5);
  vec3 paperCol = cPaper + vec3(toothFine * 0.016 + toothMid * 0.015) - vec3(edgeVig * 0.024);

  vec4 sim = texture2D(uSim, vUv);
  vec4 mold = texture2D(uMold, vUv);

  // Subtle high-DPI cotton capillary grain along the wet liquid edge
  float microFiber = (fbm2(p * 0.048) - 0.5) * 0.085;
  float inkField = sim.r + microFiber * smoothstep(0.04, 0.36, sim.r) * (1.0 - smoothstep(0.55, 0.88, sim.r));

  float inkMask = smoothstep(0.11, 0.22, inkField);
  float dampHalo = smoothstep(0.02, 0.14, inkField) * (1.0 - inkMask);

  // --- 3D Glossy Liquid Surface Normals (Meniscus Dome + Dynamic Shallow-Water Ripples) ---
  vec2 tx = vec2(uSimTexel.x * 1.5, 0.0);
  vec2 ty = vec2(0.0, uSimTexel.y * 1.5);

  vec4 sL = texture2D(uSim, vUv - tx);
  vec4 sR = texture2D(uSim, vUv + tx);
  vec4 sD = texture2D(uSim, vUv - ty);
  vec4 sU = texture2D(uSim, vUv + ty);

  float hL = smoothstep(0.09, 0.42, sL.r) * 0.72 + (sL.g - 0.5) * 3.0;
  float hR = smoothstep(0.09, 0.42, sR.r) * 0.72 + (sR.g - 0.5) * 3.0;
  float hD = smoothstep(0.09, 0.42, sD.r) * 0.72 + (sD.g - 0.5) * 3.0;
  float hU = smoothstep(0.09, 0.42, sU.r) * 0.72 + (sU.g - 0.5) * 3.0;

  vec3 N = normalize(vec3((hL - hR) * 4.8, (hD - hU) * 4.8, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(-0.48, 0.62, 0.78));
  vec3 L2 = normalize(vec3(0.65, -0.42, 0.55));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float specTight = pow(max(dot(N, H1), 0.0), 60.0);
  float specBroad = pow(max(dot(N, H1), 0.0), 14.0);
  float specRim = pow(max(dot(N, H2), 0.0), 22.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  // Gloss settles gracefully as ink clarifies into the live site
  float wetGloss = (1.0 - smoothstep(0.46, 0.82, sim.a)) * (1.0 - smoothstep(0.68, 0.90, uTime));

  float rimPool = smoothstep(0.11, 0.24, inkField) * (1.0 - smoothstep(0.24, 0.50, inkField));
  float rippleShade = clamp((sim.g - 0.5) * 2.1, -0.32, 0.42);
  vec3 liquidCol = mix(cInkMid, cInkDeep, clamp(0.45 + rimPool * 0.55 - rippleShade * 0.42, 0.0, 1.0));
  liquidCol += cSpecKey * (specTight * 0.82 + specBroad * 0.16) * wetGloss;
  liquidCol += cSpecWarm * (specRim * 0.26 + fresnel * 0.20) * wetGloss;

  // --- High-DPI Mid-Air Falling Ink Droplets ---
  float dropD = evalFallingDrops(p);
  float dropMask = 1.0 - smoothstep(-1.1, 1.1, dropD);
  vec3 dropCol = cInkDeep;
  if (dropMask > 0.01) {
    float dX = evalFallingDrops(p + vec2(2.0, 0.0));
    float dY = evalFallingDrops(p + vec2(0.0, 2.0));
    float dh0 = smoothstep(0.0, 14.0, -dropD);
    float dhx = smoothstep(0.0, 14.0, -dX);
    float dhy = smoothstep(0.0, 14.0, -dY);
    vec3 dN = normalize(vec3((dh0 - dhx) * 2.6, (dhy - dh0) * 2.6, 0.44));
    float dSpec = pow(max(dot(dN, H1), 0.0), 44.0);
    float dRim = pow(max(dot(dN, H2), 0.0), 16.0);
    dropCol = cInkDeep + cSpecKey * dSpec * 0.90 + cSpecWarm * dRim * 0.28;
  }

  // --- Compose Paper + Damp Halo + Liquid Surface + Falling Drops (zero artificial divider line!) ---
  vec3 col = mix(paperCol, cDampPaper, dampHalo * 0.52 * (1.0 - smoothstep(0.68, 0.90, uTime)));
  col = mix(col, liquidCol, inkMask);
  col = mix(col, dropCol, dropMask);

  // --- Purely Organic Liquid Clarification Into the Live Website (NO hard rectangular windows!) ---
  float isNavbar = 1.0 - smoothstep(uNavLineY - 0.005, uNavLineY + 0.005, yFromTop);
  float inHero = mold.r;
  float inContent = mold.g;
  float inCta = mold.a;

  // Gentle fluid swirl modulation makes the dark ink thin like ink diffusing in water
  float swirlClear = (fbm2(p * 0.009 - vec2(0.0, uTime * 0.8)) - 0.5) * 0.24;

  // 1. Hero basin clarifies organically from impact pools outward (smooth, zero hard boxes!)
  float heroInterior = smoothstep(0.24, 0.56, inkField) * inHero;
  float heroClarify = easeInOutCubic((sim.a + swirlClear - 0.20) / 0.44) * heroInterior;
  // Also boost smoothly across the hero in the final third so typography is crystal-clear well before the end!
  float heroGlobalClear = inHero * easeInOutCubic((uTime + swirlClear * 0.5 - 0.52) / 0.28);
  heroClarify = max(heroClarify, heroGlobalClear);

  // 2. Primary CTA warm-paper rectangle opens cleanly right after dark ink curls around its perimeter
  float ctaClear = inCta * easeInOutCubic((uTime - 0.42) / 0.22);

  // 3. Navbar (warm paper #f3f1eb): ink drops contract into logo/links/Contact shapes then dissolve into the live crisp nav!
  float navElementClear = isNavbar * inContent * easeInOutCubic((sim.a - 0.16) / 0.36);
  float navPaperClear = isNavbar * easeInOutCubic((uTime - 0.46) / 0.26);

  // 4. Below-hero peek (tall monitors): dissolves cleanly with the hero settle
  float belowHero = smoothstep(0.0, 0.02, 1.0 - inHero - isNavbar - inCta);
  float belowClear = belowHero * easeInOutCubic((uTime - 0.50) / 0.26);

  float totalClear = max(
    max(heroClarify, ctaClear),
    max(max(navElementClear, navPaperClear), belowClear)
  );
  float alpha = clamp(1.0 - totalClear, 0.0, 1.0);
  alpha = max(alpha, dropMask);

  // Smooth final dissolve finishing cleanly by uTime = 0.96
  float endFade = 1.0 - easeInOutCubic((uTime - 0.72) / 0.24);
  alpha *= endFade;

  gl_FragColor = vec4(col * alpha, alpha);
}
`;
