"use client";

import { useEffect, useRef } from "react";
import styles from "./HomeIntro.module.css";
import {
  FLUID_DISPLAY_FRAG,
  FLUID_SIM_FRAG,
  FULLSCREEN_VERT,
  type FullPageIntroMetrics,
  type InkDropSpec,
  type RectBox,
} from "./home-intro-shader";

// Act 0: Paper sheet with "You've found your hive." (0 -> 1100ms hold, 1100 -> 1420ms dissolve)
// Acts I-IV: Liquid ink cascade, shallow-water ripples, mold pour & clarify (1180ms -> 3400ms)
const HOOK_HOLD_MS = 1100;
const HOOK_END_MS = 1420;
const FLUID_START_MS = 1180;
const FLUID_DURATION_MS = 2220;
const TOTAL_DURATION_MS = FLUID_START_MS + FLUID_DURATION_MS;
const SKIP_FADE_MS = 180;
const SIM_WIDTH = 512;

declare global {
  interface Window {
    __hexIntroFailsafe?: number;
  }
}

function toBox(r: DOMRect, kind: RectBox["kind"]): RectBox | null {
  if (r.width < 3 || r.height < 3) return null;
  if (r.bottom < -10 || r.top > window.innerHeight + 20) return null;
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
    cx: r.left + r.width * 0.5,
    cy: r.top + r.height * 0.5,
    kind,
  };
}

/** Measure per-line visual rectangles of a text-bearing element via DOM Range */
function getLineBoxes(el: Element, kind: RectBox["kind"]): RectBox[] {
  const boxes: RectBox[] = [];
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter(
      (r) => r.width >= 6 && r.height >= 6,
    );
    // Merge rects sitting on the same visual line
    const merged: DOMRect[] = [];
    for (const r of rects) {
      const existing = merged.find(
        (m) => Math.abs(m.top - r.top) < Math.min(m.height, r.height) * 0.55,
      );
      if (existing) {
        const left = Math.min(existing.left, r.left);
        const top = Math.min(existing.top, r.top);
        const right = Math.max(existing.right, r.right);
        const bottom = Math.max(existing.bottom, r.bottom);
        merged[merged.indexOf(existing)] = new DOMRect(
          left,
          top,
          right - left,
          bottom - top,
        );
      } else {
        merged.push(r);
      }
    }
    for (const m of merged) {
      const b = toBox(m, kind);
      if (b) boxes.push(b);
    }
  } catch {
    const b = toBox(el.getBoundingClientRect(), kind);
    if (b) boxes.push(b);
  }
  return boxes;
}

function measureFullPageMetrics(): FullPageIntroMetrics {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const minDim = Math.min(width, height);

  // Batch all DOM layout queries together (zero interleaved writes)
  const navEl = document.querySelector(".premium-nav");
  const heroEl = document.querySelector(".premium-hero");
  const logoEl = document.querySelector(".premium-logo");
  const navLinkEls = Array.from(
    document.querySelectorAll(".premium-desktop-nav a:not(.premium-nav-cta)"),
  );
  const navCtaEl = document.querySelector(".premium-nav-cta");
  const mobileMenuEl = document.querySelector(".premium-mobile-nav summary");
  const eyebrowEl = document.querySelector(".premium-hero .premium-eyebrow");
  const titleEl = document.querySelector("#home-title");
  const leadEl = document.querySelector(".premium-hero .premium-lead");
  const noteEl = document.querySelector(".premium-hero .premium-hero-note");
  const ctaEl = document.querySelector(".premium-hero .premium-button");
  const secLinkEl = document.querySelector(".premium-hero .premium-text-link");
  const creditEl = document.querySelector(".premium-hero .premium-hero-credit");
  const soundEl = document.querySelector(".premium-hero .premium-film-sound");
  const pauseEl = document.querySelector(".premium-hero .premium-film-control");
  const auditHeadingEl = document.querySelector("#home-audit-heading");
  const auditBtnEl = document.querySelector(".home-audit-banner .premium-button");

  const navDom = navEl?.getBoundingClientRect();
  const heroDom = heroEl?.getBoundingClientRect();
  const navLineY = navDom && navDom.height > 10 ? navDom.bottom : 88;
  const heroTop = heroDom ? Math.max(navLineY, heroDom.top) : navLineY;
  const heroBottom = heroDom ? Math.min(height + 40, heroDom.bottom) : height;

  const elementBoxes: RectBox[] = [];
  const drops: InkDropSpec[] = [];
  let seedCounter = 1.17;
  const nextSeed = () => {
    seedCounter += 1.6180339;
    return seedCounter;
  };

  const pushBox = (el: Element | null, kind: RectBox["kind"]): RectBox | null => {
    if (!el) return null;
    const b = toBox(el.getBoundingClientRect(), kind);
    if (b) elementBoxes.push(b);
    return b;
  };

  // --- 1. NAVBAR CONTENT DROPS (Logo + EVERY nav link + Contact CTA / Mobile Menu) ---
  const logoBox = pushBox(logoEl, "nav");
  if (logoBox) {
    drops.push({
      x: logoBox.cx,
      y: logoBox.cy,
      tStart: 0.01,
      tHit: 0.12,
      radius: Math.max(10, minDim * 0.016),
      strength: 0.92,
      layer: 1,
      seed: nextSeed(),
    });
  }

  const visibleNavLinks: RectBox[] = [];
  for (const link of navLinkEls) {
    const b = pushBox(link, "nav");
    if (b) visibleNavLinks.push(b);
  }
  visibleNavLinks.forEach((b, idx) => {
    const stagger = 0.04 + (idx / Math.max(1, visibleNavLinks.length)) * 0.14;
    drops.push({
      x: b.cx,
      y: b.cy,
      tStart: stagger,
      tHit: stagger + 0.10,
      radius: Math.max(8, minDim * 0.013),
      strength: 0.85,
      layer: 1,
      seed: nextSeed(),
    });
  });

  const navCtaBox =
    pushBox(navCtaEl, "nav") ?? pushBox(mobileMenuEl, "nav");
  if (navCtaBox) {
    drops.push({
      x: navCtaBox.cx,
      y: navCtaBox.cy,
      tStart: 0.16,
      tHit: 0.26,
      radius: Math.max(10, minDim * 0.016),
      strength: 0.95,
      layer: 1,
      seed: nextSeed(),
    });
  }

  // --- 2. HERO CONTENT DROPS (Eyebrow, Headline lines, Lead, Note, CTA, Secondary Link, Credit, Controls) ---
  const eyebrowBox = pushBox(eyebrowEl, "text");
  if (eyebrowBox) {
    drops.push({
      x: eyebrowBox.left + eyebrowBox.width * 0.35,
      y: eyebrowBox.cy,
      tStart: 0.03,
      tHit: 0.15,
      radius: Math.max(14, minDim * 0.022),
      strength: 0.92,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const titleLines = titleEl ? getLineBoxes(titleEl, "text") : [];
  for (const line of titleLines) elementBoxes.push(line);
  if (titleLines.length > 0) {
    const l0 = titleLines[0];
    // Two heavy drops slamming into the headline left & right so ink splashes across the full serif display title
    drops.push({
      x: l0.left + l0.width * 0.28,
      y: l0.cy,
      tStart: 0.0,
      tHit: 0.14,
      radius: Math.max(20, minDim * 0.036),
      strength: 1.15,
      layer: 0,
      seed: nextSeed(),
    });
    drops.push({
      x: l0.left + l0.width * 0.82,
      y: (titleLines[1]?.cy ?? l0.cy + l0.height * 0.4),
      tStart: 0.06,
      tHit: 0.19,
      radius: Math.max(18, minDim * 0.032),
      strength: 1.10,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const leadLines = leadEl ? getLineBoxes(leadEl, "text") : [];
  for (const line of leadLines) elementBoxes.push(line);
  if (leadLines.length > 0) {
    const midLead = leadLines[Math.floor(leadLines.length * 0.5)];
    drops.push({
      x: midLead.left + midLead.width * 0.36,
      y: midLead.cy,
      tStart: 0.09,
      tHit: 0.23,
      radius: Math.max(17, minDim * 0.029),
      strength: 1.05,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const noteBox = pushBox(noteEl, "text");
  if (noteBox) {
    drops.push({
      x: noteBox.left + noteBox.width * 0.62,
      y: noteBox.cy,
      tStart: 0.14,
      tHit: 0.27,
      radius: Math.max(15, minDim * 0.025),
      strength: 0.96,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const ctaRect = pushBox(ctaEl, "cta");
  if (ctaRect) {
    // Drop right beside the CTA button so ink visibly surges and curls cleanly around its 4 corners
    drops.push({
      x: Math.min(width * 0.9, ctaRect.left + ctaRect.width + minDim * 0.04),
      y: ctaRect.cy,
      tStart: 0.16,
      tHit: 0.30,
      radius: Math.max(16, minDim * 0.028),
      strength: 1.05,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const secLinkBox = pushBox(secLinkEl, "text");
  if (secLinkBox) {
    drops.push({
      x: secLinkBox.cx,
      y: secLinkBox.cy,
      tStart: 0.19,
      tHit: 0.32,
      radius: Math.max(14, minDim * 0.024),
      strength: 0.95,
      layer: 0,
      seed: nextSeed(),
    });
  }

  const creditBox = pushBox(creditEl, "text");
  if (creditBox) {
    drops.push({
      x: creditBox.left + creditBox.width * 0.45,
      y: creditBox.cy,
      tStart: 0.21,
      tHit: 0.35,
      radius: Math.max(14, minDim * 0.022),
      strength: 0.92,
      layer: 0,
      seed: nextSeed(),
    });
  }

  // --- 3. HERO CANVAS & VIDEO CONTROLS FLOOD DROPS (rich colliding shallow-water waves!) ---
  const heroMidY = heroTop + (heroBottom - heroTop) * 0.44;
  const heroLowY = heroTop + (heroBottom - heroTop) * 0.78;
  drops.push(
    {
      x: width * 0.62,
      y: heroTop + (heroBottom - heroTop) * 0.28,
      tStart: 0.05,
      tHit: 0.18,
      radius: Math.max(20, minDim * 0.036),
      strength: 1.15,
      layer: 0,
      seed: nextSeed(),
    },
    {
      x: width * 0.84,
      y: heroMidY,
      tStart: 0.11,
      tHit: 0.25,
      radius: Math.max(18, minDim * 0.032),
      strength: 1.08,
      layer: 0,
      seed: nextSeed(),
    },
    {
      x: width * 0.14,
      y: heroLowY,
      tStart: 0.15,
      tHit: 0.29,
      radius: Math.max(17, minDim * 0.030),
      strength: 1.05,
      layer: 0,
      seed: nextSeed(),
    },
    {
      x: width * 0.56,
      y: heroLowY,
      tStart: 0.18,
      tHit: 0.33,
      radius: Math.max(18, minDim * 0.031),
      strength: 1.05,
      layer: 0,
      seed: nextSeed(),
    },
  );

  const soundBox = pushBox(soundEl, "control");
  const pauseBox = pushBox(pauseEl, "control");
  if (pauseBox || soundBox) {
    const targetCtrl = pauseBox ?? soundBox!;
    drops.push({
      x: targetCtrl.cx,
      y: targetCtrl.cy,
      tStart: 0.20,
      tHit: 0.34,
      radius: Math.max(15, minDim * 0.025),
      strength: 1.0,
      layer: 0,
      seed: nextSeed(),
    });
  }

  // --- 4. BELOW-THE-FOLD PEEK (e.g. tall desktop monitors where audit banner shows) ---
  const auditHeadBox = pushBox(auditHeadingEl, "banner");
  const auditBtnBox = pushBox(auditBtnEl, "banner");
  if (auditHeadBox) {
    drops.push({
      x: auditHeadBox.cx,
      y: auditHeadBox.cy,
      tStart: 0.22,
      tHit: 0.36,
      radius: Math.max(12, minDim * 0.018),
      strength: 0.85,
      layer: 1,
      seed: nextSeed(),
    });
  }
  if (auditBtnBox) {
    drops.push({
      x: auditBtnBox.cx,
      y: auditBtnBox.cy,
      tStart: 0.24,
      tHit: 0.38,
      radius: Math.max(12, minDim * 0.018),
      strength: 0.85,
      layer: 1,
      seed: nextSeed(),
    });
  }

  return {
    width,
    height,
    navLineY,
    heroTop,
    heroBottom,
    ctaRect,
    elementBoxes,
    drops,
  };
}

/**
 * Rasterize ALL measured live DOM shapes into a single offscreen mold canvas:
 *   R = Hero basin (minus CTA cutout)
 *   G = Exact content element silhouettes (logo, every nav link, heading lines, copy, controls)
 *   B = Soft blurred gravity-well field pulling flowing liquid into every content shape
 *   A = Primary warm-paper CTA rectangle cutout
 */
function buildMoldImageData(
  metrics: FullPageIntroMetrics,
  simW: number,
  simH: number,
): Uint8Array {
  const sx = simW / Math.max(1, metrics.width);
  const sy = simH / Math.max(1, metrics.height);

  // Offscreen helper canvases for crisp channel compositing
  const shapeCanvas = document.createElement("canvas");
  shapeCanvas.width = simW;
  shapeCanvas.height = simH;
  const sCtx = shapeCanvas.getContext("2d");

  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = simW;
  blurCanvas.height = simH;
  const bCtx = blurCanvas.getContext("2d");

  const out = new Uint8Array(simW * simH * 4);
  if (!sCtx || !bCtx) return out;

  // Draw crisp content element shapes (G channel source)
  sCtx.clearRect(0, 0, simW, simH);
  sCtx.fillStyle = "#ffffff";
  for (const box of metrics.elementBoxes) {
    if (box.kind === "cta") continue;
    const padX = box.kind === "nav" ? 4 : 6;
    const padY = box.kind === "nav" ? 3 : 4;
    sCtx.fillRect(
      (box.left - padX) * sx,
      (box.top - padY) * sy,
      (box.width + padX * 2) * sx,
      (box.height + padY * 2) * sy,
    );
  }
  const shapeData = sCtx.getImageData(0, 0, simW, simH).data;

  // Draw soft blurred gravity-well attraction field (B channel source)
  bCtx.clearRect(0, 0, simW, simH);
  bCtx.filter = "blur(9px)";
  bCtx.drawImage(shapeCanvas, 0, 0);
  bCtx.filter = "none";
  const blurData = bCtx.getImageData(0, 0, simW, simH).data;

  const heroTopPx = metrics.heroTop * sy;
  const heroBotPx = metrics.heroBottom * sy;
  const cta = metrics.ctaRect;
  const ctaL = cta ? cta.left * sx : -10;
  const ctaR = cta ? (cta.left + cta.width) * sx : -10;
  const ctaT = cta ? cta.top * sy : -10;
  const ctaB = cta ? (cta.top + cta.height) * sy : -10;

  // Upload bottom-to-top to match WebGL UV y=0 at bottom, y=1 at top!
  for (let y = 0; y < simH; y++) {
    const srcY = simH - 1 - y;
    for (let x = 0; x < simW; x++) {
      const srcIdx = (srcY * simW + x) * 4;
      const dstIdx = (y * simW + x) * 4;

      const inCta =
        cta !== null && x >= ctaL && x <= ctaR && srcY >= ctaT && srcY <= ctaB;
      const inHero = srcY >= heroTopPx && srcY <= heroBotPx && !inCta;

      out[dstIdx + 0] = inHero ? 255 : 0; // R: hero basin
      out[dstIdx + 1] = shapeData[srcIdx + 3]; // G: crisp DOM shapes
      out[dstIdx + 2] = blurData[srcIdx + 3]; // B: soft gravity-well field
      out[dstIdx + 3] = inCta ? 255 : 0; // A: warm-paper CTA cutout
    }
  }

  return out;
}

function shouldPlayIntro(): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.hash) return false;
  if (document.hidden) return false;
  if (window.scrollY > 40) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  if (conn?.saveData) return false;
  return true;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

interface FluidEngine {
  setMetrics: (metrics: FullPageIntroMetrics) => void;
  stepAndRender: (
    prevFluidT: number,
    currFluidT: number,
    substeps: number,
  ) => void;
  resize: (width: number, height: number, dpr: number) => void;
  dispose: (releaseContext?: boolean) => void;
}

function createPingPongFluidEngine(
  canvas: HTMLCanvasElement,
  initialMetrics: FullPageIntroMetrics,
): FluidEngine | null {
  const opts: WebGLContextAttributes = {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  };
  const gl2 = canvas.getContext(
    "webgl2",
    opts,
  ) as WebGL2RenderingContext | null;
  const gl: WebGLRenderingContext | null =
    gl2 ||
    (canvas.getContext("webgl", opts) as WebGLRenderingContext | null) ||
    (canvas.getContext(
      "experimental-webgl",
      opts,
    ) as WebGLRenderingContext | null);

  if (!gl) return null;

  const simProg = createProgram(gl, FULLSCREEN_VERT, FLUID_SIM_FRAG);
  const dispProg = createProgram(gl, FULLSCREEN_VERT, FLUID_DISPLAY_FRAG);
  if (!simProg || !dispProg) {
    if (simProg) gl.deleteProgram(simProg);
    if (dispProg) gl.deleteProgram(dispProg);
    return null;
  }

  const simW = SIM_WIDTH;
  const simH = Math.max(
    180,
    Math.min(
      512,
      Math.round((SIM_WIDTH * initialMetrics.height) / Math.max(1, initialMetrics.width)),
    ),
  );

  // Probe WebGL2 RGBA16F renderability for silky half-float waves; gracefully fall back to RGBA8
  let internalFormat: number = gl.RGBA;
  let texType: number = gl.UNSIGNED_BYTE;
  if (gl2) {
    const extFloat =
      gl2.getExtension("EXT_color_buffer_float") ||
      gl2.getExtension("EXT_color_buffer_half_float");
    if (extFloat) {
      internalFormat = gl2.RGBA16F;
      texType = gl2.HALF_FLOAT;
    }
  }

  const createSimTarget = (
    intFmt: number,
    type: number,
  ): { tex: WebGLTexture; fbo: WebGLFramebuffer } | null => {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      intFmt,
      simW,
      simH,
      0,
      gl.RGBA,
      type,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return null;
    }
    return { tex, fbo };
  };

  let targetA = createSimTarget(internalFormat, texType);
  let targetB = createSimTarget(internalFormat, texType);
  if (!targetA || !targetB) {
    if (targetA) {
      gl.deleteFramebuffer(targetA.fbo);
      gl.deleteTexture(targetA.tex);
    }
    if (targetB) {
      gl.deleteFramebuffer(targetB.fbo);
      gl.deleteTexture(targetB.tex);
    }
    internalFormat = gl.RGBA;
    texType = gl.UNSIGNED_BYTE;
    targetA = createSimTarget(internalFormat, texType);
    targetB = createSimTarget(internalFormat, texType);
    if (!targetA || !targetB) {
      gl.deleteProgram(simProg);
      gl.deleteProgram(dispProg);
      return null;
    }
  }

  // Initialize both ping-pong buffers to dry resting surface: R=0 (no ink), G=0.5 (flat wave), B=0.5, A=0
  for (const tgt of [targetA, targetB]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgt.fbo);
    gl.viewport(0, 0, simW, simH);
    gl.clearColor(0, 0.5, 0.5, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Mold texture holding ALL measured DOM shapes
  const moldTex = gl.createTexture();
  if (!moldTex) return null;
  gl.bindTexture(gl.TEXTURE_2D, moldTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uploadMold = (m: FullPageIntroMetrics) => {
    const pixels = buildMoldImageData(m, simW, simH);
    gl.bindTexture(gl.TEXTURE_2D, moldTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      simW,
      simH,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels,
    );
  };
  uploadMold(initialMetrics);

  // Fullscreen quad geometry
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const simPosLoc = gl.getAttribLocation(simProg, "aPosition");
  const dispPosLoc = gl.getAttribLocation(dispProg, "aPosition");

  const simU = {
    uPrev: gl.getUniformLocation(simProg, "uPrev"),
    uMold: gl.getUniformLocation(simProg, "uMold"),
    uTexel: gl.getUniformLocation(simProg, "uTexel"),
    uRes: gl.getUniformLocation(simProg, "uRes"),
    uTime: gl.getUniformLocation(simProg, "uTime"),
    uDt: gl.getUniformLocation(simProg, "uDt"),
    uNavLineY: gl.getUniformLocation(simProg, "uNavLineY"),
    uImpacts: gl.getUniformLocation(simProg, "uImpacts"),
    uImpactCount: gl.getUniformLocation(simProg, "uImpactCount"),
  };

  const dispU = {
    uSim: gl.getUniformLocation(dispProg, "uSim"),
    uMold: gl.getUniformLocation(dispProg, "uMold"),
    uRes: gl.getUniformLocation(dispProg, "uRes"),
    uSimTexel: gl.getUniformLocation(dispProg, "uSimTexel"),
    uTime: gl.getUniformLocation(dispProg, "uTime"),
    uNavLineY: gl.getUniformLocation(dispProg, "uNavLineY"),
    uFalling: gl.getUniformLocation(dispProg, "uFalling"),
    uFallingCount: gl.getUniformLocation(dispProg, "uFallingCount"),
  };

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);

  let metrics = initialMetrics;
  let readTarget = targetA;
  let writeTarget = targetB;
  const firedDrops = new Set<number>();
  const impactBuf = new Float32Array(8 * 4);
  const fallingBuf = new Float32Array(10 * 4);
  let dispW = canvas.width;
  let dispH = canvas.height;

  const drawQuad = (loc: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  return {
    setMetrics(nextMetrics: FullPageIntroMetrics) {
      metrics = nextMetrics;
      uploadMold(metrics);
    },
    resize(width: number, height: number, dpr: number) {
      dispW = Math.max(1, Math.round(width * dpr));
      dispH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== dispW || canvas.height !== dispH) {
        canvas.width = dispW;
        canvas.height = dispH;
      }
    },
    stepAndRender(prevFluidT: number, currFluidT: number, substeps: number) {
      const navNorm = metrics.navLineY / Math.max(1, metrics.height);
      const safeSteps = Math.max(1, substeps);
      const dtStep = Math.max(0.002, (currFluidT - prevFluidT) / safeSteps);

      // Run simulation substeps (only once fluid phase starts)
      if (currFluidT > 0) {
        gl.useProgram(simProg);
        gl.viewport(0, 0, simW, simH);
        if (simU.uTexel) gl.uniform2f(simU.uTexel, 1 / simW, 1 / simH);
        if (simU.uRes) gl.uniform2f(simU.uRes, metrics.width, metrics.height);
        if (simU.uNavLineY) gl.uniform1f(simU.uNavLineY, navNorm);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, moldTex);
        if (simU.uMold) gl.uniform1i(simU.uMold, 1);

        for (let s = 0; s < safeSteps; s++) {
          const stepT =
            prevFluidT + ((s + 1) / safeSteps) * (currFluidT - prevFluidT);

          // Collect any drops that hit during this substep
          let impactCount = 0;
          impactBuf.fill(0);
          for (let i = 0; i < metrics.drops.length; i++) {
            const drop = metrics.drops[i];
            if (!firedDrops.has(i) && stepT >= drop.tHit && impactCount < 8) {
              firedDrops.add(i);
              const uvX = drop.x / Math.max(1, metrics.width);
              const uvY = 1 - drop.y / Math.max(1, metrics.height);
              const normR =
                (drop.radius * 1.45) / Math.max(1, metrics.height);
              impactBuf[impactCount * 4 + 0] = uvX;
              impactBuf[impactCount * 4 + 1] = uvY;
              impactBuf[impactCount * 4 + 2] = normR;
              impactBuf[impactCount * 4 + 3] = drop.strength;
              impactCount++;
            }
          }

          gl.bindFramebuffer(gl.FRAMEBUFFER, writeTarget.fbo);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, readTarget.tex);
          if (simU.uPrev) gl.uniform1i(simU.uPrev, 0);
          if (simU.uTime) gl.uniform1f(simU.uTime, stepT);
          if (simU.uDt) gl.uniform1f(simU.uDt, dtStep);
          if (simU.uImpactCount) gl.uniform1i(simU.uImpactCount, impactCount);
          if (simU.uImpacts) gl.uniform4fv(simU.uImpacts, impactBuf);

          drawQuad(simPosLoc);

          // Swap ping-pong buffers
          const tmp = readTarget;
          readTarget = writeTarget;
          writeTarget = tmp;
        }
      }

      // Collect currently mid-air falling teardrops for high-DPI display pass
      let fallingCount = 0;
      fallingBuf.fill(0);
      if (currFluidT > 0) {
        for (let i = 0; i < metrics.drops.length && fallingCount < 10; i++) {
          const d = metrics.drops[i];
          if (currFluidT >= d.tStart && currFluidT < d.tHit) {
            const u =
              (currFluidT - d.tStart) / Math.max(0.001, d.tHit - d.tStart);
            const startY = -d.radius * 3.2;
            const curY = startY + (d.y - startY) * u * u;
            const curX = d.x + Math.sin(u * 4.5 + d.seed) * d.radius * 0.14 * (1 - u);
            fallingBuf[fallingCount * 4 + 0] = curX;
            fallingBuf[fallingCount * 4 + 1] = curY;
            fallingBuf[fallingCount * 4 + 2] = d.radius;
            fallingBuf[fallingCount * 4 + 3] = Math.max(0.01, u);
            fallingCount++;
          }
        }
      }

      // Pass 2: High-DPI 3D Glossy Liquid Display Composite to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, dispW, dispH);
      gl.useProgram(dispProg);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, readTarget.tex);
      if (dispU.uSim) gl.uniform1i(dispU.uSim, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, moldTex);
      if (dispU.uMold) gl.uniform1i(dispU.uMold, 1);

      if (dispU.uRes) gl.uniform2f(dispU.uRes, metrics.width, metrics.height);
      if (dispU.uSimTexel) gl.uniform2f(dispU.uSimTexel, 1 / simW, 1 / simH);
      if (dispU.uTime) gl.uniform1f(dispU.uTime, currFluidT);
      if (dispU.uNavLineY) gl.uniform1f(dispU.uNavLineY, navNorm);
      if (dispU.uFallingCount) gl.uniform1i(dispU.uFallingCount, fallingCount);
      if (dispU.uFalling) gl.uniform4fv(dispU.uFalling, fallingBuf);

      drawQuad(dispPosLoc);
    },
    dispose(releaseContext = false) {
      gl.deleteFramebuffer(targetA!.fbo);
      gl.deleteTexture(targetA!.tex);
      gl.deleteFramebuffer(targetB!.fbo);
      gl.deleteTexture(targetB!.tex);
      gl.deleteTexture(moldTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteProgram(simProg);
      gl.deleteProgram(dispProg);
      if (releaseContext) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    },
  };
}

function createCanvas2DFallback(
  canvas: HTMLCanvasElement,
  initialMetrics: FullPageIntroMetrics,
): FluidEngine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let metrics = initialMetrics;
  let currentDpr = 1;

  const easeOutQuart = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return 1 - (1 - c) ** 4;
  };

  return {
    setMetrics(m) {
      metrics = m;
    },
    resize(width, height, dpr) {
      currentDpr = dpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    },
    stepAndRender(_prevT, t) {
      ctx.save();
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.clearRect(0, 0, metrics.width, metrics.height);

      const endFade = 1 - Math.max(0, Math.min(1, (t - 0.78) / 0.22));
      if (endFade <= 0.001) {
        ctx.restore();
        return;
      }
      ctx.globalAlpha = endFade;
      ctx.fillStyle = "#f3f1eb";
      ctx.fillRect(0, 0, metrics.width, metrics.height);

      const diag = Math.hypot(metrics.width, metrics.height);
      for (const drop of metrics.drops) {
        if (t < drop.tStart) continue;
        if (t < drop.tHit) {
          const u = (t - drop.tStart) / Math.max(0.001, drop.tHit - drop.tStart);
          ctx.fillStyle = "#171a16";
          ctx.beginPath();
          ctx.ellipse(
            drop.x,
            -drop.radius * 2 + (drop.y + drop.radius * 2) * u * u,
            drop.radius * 0.75,
            drop.radius * 1.4,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        } else {
          const dt = (t - drop.tHit) / 0.52;
          const rMax = drop.layer === 0 ? diag * 0.42 : drop.radius * 3.4;
          const r = drop.radius + easeOutQuart(dt) * rMax;
          ctx.fillStyle = "#171a16";
          ctx.beginPath();
          ctx.arc(drop.x, drop.y, r, 0, Math.PI * 2);
          ctx.fill();
          if (drop.layer === 0 && dt > 0.24) {
            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath();
            ctx.arc(drop.x, drop.y, Math.max(0, r - 20), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = "source-over";
          }
        }
      }

      ctx.restore();
    },
    dispose() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}

export default function HomeIntroCanvas() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hookRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const hookEl = hookRef.current;
    const html = document.documentElement;

    if (window.__hexIntroFailsafe) {
      window.clearTimeout(window.__hexIntroFailsafe);
      window.__hexIntroFailsafe = undefined;
    }

    const clearAll = () => {
      stage?.removeAttribute("data-state");
      delete html.dataset.homeIntro;
    };

    if (!shouldPlayIntro() || !stage || !canvas) {
      clearAll();
      return;
    }

    let metrics = measureFullPageMetrics();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const engine =
      createPingPongFluidEngine(canvas, metrics) ??
      createCanvas2DFallback(canvas, metrics);
    if (!engine) {
      clearAll();
      return;
    }

    engine.resize(metrics.width, metrics.height, dpr);

    // Optional development-only frame inspection (?intro-freeze=0.XX across total timeline 0..1)
    let devFreezeTotal: number | null = null;
    if (process.env.NODE_ENV === "development") {
      const raw = new URLSearchParams(window.location.search).get(
        "intro-freeze",
      );
      if (raw !== null) {
        const parsed = Number.parseFloat(raw);
        if (Number.isFinite(parsed)) {
          devFreezeTotal = Math.max(0, Math.min(1, parsed));
        }
      }
    }

    const updateHookOpacity = (elapsedMs: number) => {
      if (!hookEl) return;
      if (elapsedMs >= HOOK_END_MS + 120) {
        hookEl.style.opacity = "0";
        hookEl.style.visibility = "hidden";
        return;
      }
      // Starts crisp & readable immediately (zero flicker after pending SSR paint),
      // holds quietly through HOOK_HOLD_MS, then dissolves softly as the first ink drops fall.
      const fadeOut =
        elapsedMs <= HOOK_HOLD_MS
          ? 1
          : 1 - Math.min(1, (elapsedMs - HOOK_HOLD_MS) / (HOOK_END_MS - HOOK_HOLD_MS));
      const easeDissolve = fadeOut * fadeOut * (3 - 2 * fadeOut);
      const driftY = -(1 - easeDissolve) * 16;
      const blur = (1 - easeDissolve) * 3.5;

      hookEl.style.visibility = "visible";
      hookEl.style.opacity = easeDissolve.toFixed(4);
      hookEl.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
      hookEl.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
    };

    const copyNodes = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".premium-hero-copy > *, .premium-film-control, .premium-film-sound",
      ),
    );

    const updateCopyReveal = (fluidT: number) => {
      // Drive hero typography reveal directly from the fluid clock so both live playback
      // and ?intro-freeze stay 100% synchronized and crystal-clear by Act IV!
      for (let idx = 0; idx < copyNodes.length; idx++) {
        const node = copyNodes[idx];
        const start = 0.26 + Math.min(idx, 6) * 0.045;
        const local = Math.max(0, Math.min(1, (fluidT - start) / 0.26));
        const eased = 1 - (1 - local) ** 3;
        node.style.opacity = eased.toFixed(4);
        node.style.transform = `translate3d(0, ${((1 - eased) * 10).toFixed(2)}px, 0)`;
      }
    };

    const resetCopyReveal = () => {
      for (const node of copyNodes) {
        node.style.opacity = "";
        node.style.transform = "";
      }
    };

    stage.setAttribute("data-state", "playing");
    html.dataset.homeIntro = "playing";

    let rafId = 0;
    let skipTimer = 0;
    let finished = false;
    let prevFluidT = 0;
    const ac = new AbortController();

    const cleanup = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(skipTimer);
      ac.abort();
      engine.dispose(true);
      canvas.width = 0;
      canvas.height = 0;
      resetCopyReveal();
      clearAll();
    };

    const skip = () => {
      if (finished) return;
      if (document.hidden) {
        cleanup();
        return;
      }
      if (stage.getAttribute("data-state") === "skipping") return;
      stage.setAttribute("data-state", "skipping");
      html.dataset.homeIntro = "skipping";
      resetCopyReveal();
      window.cancelAnimationFrame(rafId);
      skipTimer = window.setTimeout(cleanup, SKIP_FADE_MS);
    };

    const runFrozen = (totalProgress: number) => {
      const elapsedMs = totalProgress * TOTAL_DURATION_MS;
      updateHookOpacity(elapsedMs);
      const targetFluidT = Math.max(
        0,
        Math.min(1, (elapsedMs - FLUID_START_MS) / FLUID_DURATION_MS),
      );
      updateCopyReveal(targetFluidT);
      if (targetFluidT <= 0) {
        engine.stepAndRender(0, 0, 1);
      } else {
        // Deterministically step the actual ping-pong fluid simulation to targetFluidT
        const totalSteps = Math.max(4, Math.round(targetFluidT * 120));
        let cur = 0;
        for (let i = 1; i <= totalSteps; i++) {
          const next = (i / totalSteps) * targetFluidT;
          engine.stepAndRender(cur, next, 2);
          cur = next;
        }
        prevFluidT = targetFluidT;
      }
    };

    const handleResize = () => {
      metrics = measureFullPageMetrics();
      engine.setMetrics(metrics);
      engine.resize(
        metrics.width,
        metrics.height,
        Math.min(window.devicePixelRatio || 1, 2),
      );
      if (devFreezeTotal !== null) {
        engine.stepAndRender(prevFluidT, prevFluidT, 1);
      }
    };

    window.addEventListener("resize", handleResize, {
      passive: true,
      signal: ac.signal,
    });
    document.fonts?.ready.then(() => {
      if (!finished) {
        metrics = measureFullPageMetrics();
        engine.setMetrics(metrics);
      }
    });

    if (devFreezeTotal !== null) {
      runFrozen(devFreezeTotal);
    } else {
      // Paint frame 0 immediately so warm paper + hook start with zero flash
      updateHookOpacity(0);
      updateCopyReveal(0);
      engine.stepAndRender(0, 0, 1);

      for (const evt of [
        "pointerdown",
        "keydown",
        "wheel",
        "touchstart",
      ] as const) {
        window.addEventListener(evt, skip, {
          capture: true,
          passive: true,
          signal: ac.signal,
        });
      }
      window.addEventListener("pagehide", cleanup, {
        passive: true,
        signal: ac.signal,
      });
      document.addEventListener(
        "visibilitychange",
        () => {
          if (document.hidden) cleanup();
        },
        { signal: ac.signal },
      );

      let startTime = 0;
      const tick = (now: number) => {
        if (finished) return;
        if (!startTime) startTime = now;
        const elapsedMs = now - startTime;

        updateHookOpacity(elapsedMs);

        const fluidT = Math.max(
          0,
          Math.min(1, (elapsedMs - FLUID_START_MS) / FLUID_DURATION_MS),
        );
        updateCopyReveal(fluidT);

        // Keep fluid spread distance identical at faster pacing (3 substeps at 60fps, up to 6 on slow frames)
        const deltaT = Math.max(0, fluidT - prevFluidT);
        const substeps =
          fluidT > 0 ? Math.max(1, Math.min(6, Math.ceil(deltaT / 0.0042))) : 1;

        engine.stepAndRender(prevFluidT, fluidT, substeps);
        prevFluidT = fluidT;

        if (elapsedMs >= TOTAL_DURATION_MS) {
          cleanup();
          return;
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(skipTimer);
      ac.abort();
      engine.dispose(false);
      resetCopyReveal();
      clearAll();
    };
  }, []);

  return (
    <div
      id="hex-home-intro"
      ref={stageRef}
      className={styles.stage}
      aria-hidden="true"
      suppressHydrationWarning
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <div ref={hookRef} className={styles.hook}>
        <p className={styles.hookLine}>You&rsquo;ve found your hive.</p>
      </div>
    </div>
  );
}
