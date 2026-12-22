/* Three endless rows of pictures on a curved wall that smears into colour at
   the sides. One full-screen WebGL2 triangle; no libraries. */

/** Picture proportions, matching the files in /images/hero-projects. */
const IMAGE = { width: 880, height: 564 };
const ASPECT = IMAGE.width / IMAGE.height;
/** Drift of the top, middle and bottom rows, in half-heights per second. */
const DRIFT = [0.05, -0.065, 0.04];

/** Lengths are in half-heights of the stage, measured from its centre. */
type Layout = {
  cell: number;
  gap: number;
  /** Centres of the top, middle and bottom rows. */
  rows: [number, number, number];
  middle: boolean;
  bend: number;
  /** Where the edge smear starts: 0 is the centre, 1 the side of the stage. */
  melt: number;
  frame: number;
  /** How far the clearing around the copy takes to fade back to full picture. */
  soft: number;
  /** Starting position of each row, in pictures. */
  start: [number, number, number];
};

/** Three rows run behind the copy. */
const WIDE: Layout = {
  cell: 0.845, gap: 0.075, rows: [0.92, 0, -0.92], middle: true,
  bend: 2.7, melt: 0.52, frame: 0.13, soft: 0.26, start: [0.29, 0.54, 0.75],
};

/** Phones and upright tablets: one row of whole pictures above the copy and one below it. */
function narrow(width: number, half: number, copyHeight: number): Layout {
  const margin = 14 / half;
  const space = 1 - copyHeight / half / 2;
  const cell = Math.max(0.2, Math.min(space - margin * 2, (width * 0.86) / ASPECT / half));
  const centre = 1 - space / 2;
  return {
    cell, gap: 12 / half, rows: [centre, 0, -centre], middle: false,
    bend: 0.22, melt: 0.8, frame: 0.05, soft: 0.02, start: [0.5, 0.5, 0.5],
  };
}

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uImages;
uniform vec2 uSize;
uniform vec3 uShift;
uniform vec4 uCopy;
uniform vec3 uRows;
uniform vec2 uCell;
uniform float uCount, uLod, uBend, uPixel, uPitch, uMiddle, uMelt, uFrame, uSoft;
out vec4 outColor;

/* Premultiplied colour of the wall at p, both axes in half-heights. */
vec4 wall(vec2 p, float edge, float bend, float blur) {
  float lift = 1.0 + bend * pow(edge, 4.6);
  float v = p.y / lift;
  float u = p.x * (1.0 - 0.2 * pow(edge, 4.0));
  float row = v > (uRows.x + uRows.y) * 0.5 ? 1.0 : v < (uRows.y + uRows.z) * 0.5 ? -1.0 : 0.0;
  if (row == 0.0 && uMiddle < 0.5) return vec4(0.0);
  float centre = row > 0.5 ? uRows.x : row < -0.5 ? uRows.z : uRows.y;
  float shift = row > 0.5 ? uShift.x : row < -0.5 ? uShift.z : uShift.y;
  float x = u + shift;
  float column = floor(x / uPitch);
  vec2 q = vec2(x - (column + 0.5) * uPitch, v - centre);
  float radius = uCell.y * 0.08;
  vec2 corner = abs(q) - uCell * 0.5 + radius;
  float d = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - radius;
  float soft = uPixel + blur * 0.03;
  float alpha = 1.0 - smoothstep(-soft, soft, d);
  if (alpha <= 0.0) return vec4(0.0);
  vec2 uv = clamp(q / uCell + 0.5, 0.0, 1.0);
  float index = mod(column + row * 2.0, uCount);
  vec3 color = textureLod(uImages, vec3(uv.x, 1.0 - uv.y, index), uLod + blur * 4.0).rgb;
  return vec4(color, 1.0) * alpha;
}

void main() {
  vec2 screen = gl_FragCoord.xy / uSize * 2.0 - 1.0;
  float aspect = uSize.x / uSize.y;
  vec2 p = vec2(screen.x * aspect, screen.y);
  float edge = abs(screen.x);

  /* The clearing behind the copy: pictures blur and fade into the page. */
  vec2 box = abs(p - uCopy.xy) - uCopy.zw;
  float away = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0);
  float clearing = 1.0 - smoothstep(0.0, uSoft, away);

  float melt = smoothstep(uMelt, 1.0, edge);
  vec4 color;
  if (melt <= 0.0) {
    color = wall(p, edge, uBend, clearing);
  } else {
    /* Each tap bends a little differently and carries its own slice of the
       spectrum, which is what splits the edges into colour. */
    const int TAPS = 14;
    vec3 sum = vec3(0.0), weight = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < TAPS; i++) {
      float t = (float(i) + 0.5) / float(TAPS);
      vec3 w = max(vec3(1.0 - 2.0 * t, 1.0 - abs(2.0 * t - 1.0), 2.0 * t - 1.0), 0.0) + 0.12;
      float spread = (t - 0.5) * melt;
      vec2 tap = vec2(p.x * (1.0 - spread * 0.16), p.y);
      vec4 c = wall(tap, edge, uBend * (1.0 + spread * 0.9), clearing);
      sum += c.rgb * w;
      weight += w;
      alpha += c.a;
    }
    color = vec4(sum / weight, alpha / float(TAPS));
    color.a = max(color.a, max(color.r, max(color.g, color.b)));
  }

  vec2 border = (1.0 - abs(screen)) * vec2(aspect, 1.0);
  float frame = smoothstep(0.0, uFrame, border.x) * smoothstep(0.0, uFrame, border.y);
  outColor = color * frame * mix(1.0, 0.07, clearing);
}`;

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn("Hero gallery shader failed", gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

/** Resolves to null when WebGL2 or the pictures are unavailable; the hero's
 * copy and backdrop stand on their own in that case. */
export async function createMeltGallery(
  canvas: HTMLCanvasElement,
  copy: HTMLElement,
  sources: string[],
) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const images = await Promise.all(
    sources.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
  const program = compile(gl);
  if (!program) return null;

  const texture = gl.createTexture();
  const levels = Math.floor(Math.log2(IMAGE.width)) + 1;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, IMAGE.width, IMAGE.height, images.length);
  images.forEach((image, layer) =>
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, IMAGE.width, IMAGE.height, 1,
      gl.RGBA, gl.UNSIGNED_BYTE, image,
    ),
  );
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const shiftUniform = uniform("uShift");
  gl.uniform1f(uniform("uCount"), images.length);

  let layout: Layout | null = null;
  let pitch = 1;
  /** Row positions, counted in pictures so they survive a resize. */
  let shift = [0, 0, 0];
  const push = [0, 0, 0];
  let half = 1;

  const draw = () => {
    gl.uniform3f(shiftUniform, shift[0] * pitch, shift[1] * pitch, shift[2] * pitch);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const measure = () => {
    const stage = canvas.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const text = copy.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(stage.width * dpr);
    canvas.height = Math.round(stage.height * dpr);
    half = stage.height / 2;
    const upright = stage.width < Math.max(700, stage.height);
    const next = upright ? narrow(stage.width, half, text.height) : WIDE;
    if (layout?.middle !== next.middle) shift = [...next.start];
    layout = next;
    const cellWidth = layout.cell * ASPECT;
    pitch = cellWidth + layout.gap;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform("uSize"), canvas.width, canvas.height);
    gl.uniform4f(
      uniform("uCopy"),
      (text.left + text.width / 2 - stage.left - stage.width / 2) / half,
      (stage.top + half - text.top - text.height / 2) / half,
      text.width / 2 / half,
      text.height / 2 / half,
    );
    gl.uniform1f(uniform("uPixel"), 1 / (half * dpr));
    gl.uniform1f(uniform("uLod"), Math.max(0, Math.log2(IMAGE.width / (cellWidth * half * dpr))));
    gl.uniform3f(uniform("uRows"), ...layout.rows);
    gl.uniform2f(uniform("uCell"), cellWidth, layout.cell);
    gl.uniform1f(uniform("uPitch"), pitch);
    gl.uniform1f(uniform("uMiddle"), layout.middle ? 1 : 0);
    gl.uniform1f(uniform("uBend"), layout.bend);
    gl.uniform1f(uniform("uMelt"), layout.melt);
    gl.uniform1f(uniform("uFrame"), layout.frame);
    gl.uniform1f(uniform("uSoft"), layout.soft);
    draw();
  };
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(canvas);
  resize.observe(copy);

  let frame = 0;
  let last = 0;
  let grabbed = -1;
  const loop = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    for (let row = 0; row < 3; row++) {
      if (row === grabbed) continue;
      shift[row] += ((DRIFT[row] + push[row]) * dt) / pitch;
      push[row] *= Math.exp(-dt * 2.5);
    }
    draw();
    frame = requestAnimationFrame(loop);
  };

  let from = { x: 0, time: 0 };
  const rowAt = (event: PointerEvent) => {
    const y = 1 - (event.clientY - canvas.getBoundingClientRect().top) / half;
    const edge = (layout ?? WIDE).rows[0] / 2;
    return y > edge ? 0 : y < -edge ? 2 : 1;
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    grabbed = rowAt(event);
    push[grabbed] = 0;
    from = { x: event.clientX, time: event.timeStamp };
    canvas.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (grabbed < 0) return;
    const delta = (from.x - event.clientX) / half;
    const seconds = Math.max(0.008, (event.timeStamp - from.time) / 1000);
    shift[grabbed] += delta / pitch;
    push[grabbed] = Math.min(2.5, Math.max(-2.5, delta / seconds));
    from = { x: event.clientX, time: event.timeStamp };
    if (!frame) draw();
  };
  const up = () => {
    grabbed = -1;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  return {
    play() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    pause,
    destroy() {
      pause();
      resize.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      gl.deleteTexture(texture);
      gl.deleteVertexArray(vertexArray);
      gl.deleteProgram(program);
    },
  };
}
