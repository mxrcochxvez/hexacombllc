/* The animated crowd behind SearchCrowdStage: people walk past, one searches,
   your website answers, and they get in touch. Loaded on demand, so none of
   this is in the page's initial JavaScript.
   Adapted from the 21st.dev "cold email crowd hero"; Open Peeps artwork (CC0). */

export type SearchStory = { search: string; answer: string; tag: string; reply: string };

type Person = {
  el: HTMLElement;
  body: HTMLElement;
  img: HTMLImageElement;
  /** Horizontal position as a percentage of the stage, so resizing is free. */
  x: number;
  px: number;
  cy: number;
  w: number;
  h: number;
  depth: number;
  dir: 1 | -1;
  speed: number;
  pace: number;
  phase: number;
  bob: number;
  state: "walk" | "search" | "read";
  reached: boolean;
};

type Reach = {
  tip: HTMLElement;
  box: HTMLElement;
  half: number;
  person: Person | null;
  story: SearchStory;
  start: number;
  step: number;
  x: number;
  y: number;
  lift: number;
};

const PEOPLE = 12;
const ASPECT = 1.35;
const ACCENT = "47, 98, 68";
const TAU = Math.PI * 2;
/** Where the search lines meet: the centre of the "your website" tile. */
const BEACON_Y = 44;

/** Seconds into a reach at which each beat happens. */
const BEAT = { bubble: 0.9, answer: 1.8, send: 3.4, land: 4.25, reply: 4.95, back: 5.8, done: 6.5, leave: 7.9, free: 8.3 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const accent = (o: number) => `rgba(${ACCENT}, ${o})`;

export function createSearchCrowd(root: HTMLElement, stories: SearchStory[], { still = false } = {}) {
  const query = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const crowd = query<HTMLElement>(".search-crowd-people");
  const canvas = query<HTMLCanvasElement>("canvas");
  const beacon = query<HTMLElement>(".search-crowd-beacon");
  const answer = query<HTMLElement>(".search-crowd-answer");
  const answerText = query<HTMLElement>(".search-crowd-answer-text");
  const g = canvas.getContext("2d");
  if (!g) return null;

  let W = 0;
  let H = 0;
  let clock = 0;
  // Dealt in order rather than at random, so the same face rarely repeats nearby.
  let nextFace = 0;

  // A fixed seed keeps the still (reduced-motion) composition predictable.
  let seed = still ? 11 : (Math.random() * 1e9) | 0;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const measure = () => {
    W = root.clientWidth;
    H = root.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  measure();

  const faded = (p: Person) =>
    `contrast(${(0.34 + 0.3 * p.depth).toFixed(2)}) brightness(${(1.42 - 0.2 * p.depth).toFixed(2)})`;
  const facing = (p: Person, scale = 1) => `scaleX(${p.dir}) scale(${scale})`;

  /** The artwork ends at the waist, so every figure is cropped by the stage edge. */
  const centreY = (p: Person) => H - (0.33 - p.depth * 0.09) * p.h;

  function place(p: Person, anywhere: boolean) {
    p.depth = rnd();
    const scale = W < 640 ? 0.76 : 1;
    p.w = (176 + p.depth * 66) * scale;
    p.h = p.w * ASPECT;
    p.cy = centreY(p);
    p.dir = rnd() < 0.5 ? 1 : -1;
    p.speed = (22 + rnd() * 42) * scale;
    const edge = ((p.w / 2 + 10) / W) * 100;
    p.x = anywhere ? rnd() * 100 : p.dir > 0 ? -edge : 100 + edge;
    p.px = (p.x / 100) * W;
    p.pace = 1;
    p.phase = rnd() * TAU;
    p.bob = 0;
    p.state = "walk";
    p.reached = false;
    p.el.className = "search-crowd-person";
    p.el.style.cssText = `width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;z-index:${(p.depth * 90) | 0}`;
    p.img.src = `/images/crowd/${String(1 + (nextFace++ % PEOPLE)).padStart(2, "0")}.webp`;
    p.img.style.filter = faded(p);
    p.img.style.transform = facing(p);
  }

  const people: Person[] = Array.from({ length: clamp(Math.round(W / 52), 8, 26) }, () => {
    const el = document.createElement("div");
    const body = document.createElement("div");
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    body.append(img);
    el.append(body);
    crowd.append(el);
    const p: Person = {
      el, body, img, x: 0, px: 0, cy: 0, w: 0, h: 0, depth: 0, dir: 1, speed: 0,
      pace: 1, phase: 0, bob: 0, state: "walk", reached: false,
    };
    place(p, true);
    return p;
  });

  // Narrow screens have room for one speech bubble at a time.
  const reaches: Reach[] = [0, 1].map(() => {
    const tip = document.createElement("div");
    const box = document.createElement("div");
    tip.className = "search-crowd-tip";
    box.className = "search-crowd-bubble";
    tip.append(box);
    root.append(tip);
    return { tip, box, half: 0, person: null, story: stories[0], start: 0, step: 0, x: 0, y: 0, lift: 0 };
  });

  const animate = (el: Element, frames: Keyframe[], duration: number, easing = "cubic-bezier(.3,1.5,.5,1)") => {
    if (!still) el.animate(frames, { duration, easing });
  };
  const show = (el: HTMLElement, on: boolean) => {
    el.style.visibility = on ? "visible" : "hidden";
    if (on) animate(el, [{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], 380);
  };
  const say = (r: Reach, tag: string, text: string, kind: "search" | "reply") => {
    const label = document.createElement("span");
    label.textContent = tag;
    r.box.dataset.kind = kind;
    r.box.replaceChildren(label, text);
    r.half = r.box.offsetWidth / 2;
  };
  const pulse = () =>
    animate(beacon, [{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "none" }], 450, "ease");

  let side = 1;
  let nextStory = 0;
  let nextAt = 0.5;
  let answering: { reach: Reach; start: number; shown: number } | null = null;

  function pick() {
    const centre = W / 2;
    const busy = reaches.flatMap((r) => (r.person ? [r.person.px] : []));
    const margin = W < 640 ? 0.14 : 0.12;
    const eligible = people.filter((p) => {
      if (p.state !== "walk" || p.reached || p.depth < 0.35) return false;
      const ahead = p.px + p.dir * p.speed * 2.4;
      return (
        p.px > W * margin && p.px < W * (1 - margin) && ahead > W * 0.1 && ahead < W * 0.9 &&
        Math.abs(p.px - centre) > W * 0.1 && busy.every((x) => Math.abs(x - p.px) > 340)
      );
    });
    const preferred = eligible.filter((p) => (p.px - centre) * side > 0);
    const pool = preferred.length ? preferred : eligible;
    if (!pool.length) return null;
    side = -side;
    return pool[(rnd() * pool.length) | 0];
  }

  function begin(now: number) {
    const free = reaches.slice(0, W < 760 ? 1 : 2).find((r) => !r.person);
    const p = free && pick();
    if (!free || !p) {
      nextAt = now + 0.3;
      return;
    }
    Object.assign(free, { person: p, story: stories[nextStory++ % stories.length], start: now, step: 0, lift: 0 });
    nextAt = now + 4.4;
    p.state = "search";
    p.el.style.zIndex = "100";
    p.img.style.filter = "none";
    p.img.style.transform = facing(p, 1.06);
  }

  function advance(r: Reach, p: Person, now: number) {
    const age = now - r.start;
    const { story } = r;
    const reached = (step: number, at: number) => {
      if (r.step >= step || age < at) return false;
      r.step = step;
      return true;
    };
    if (reached(1, BEAT.bubble)) {
      say(r, "Searching", story.search, "search");
      show(r.box, true);
    }
    if (reached(2, BEAT.answer)) {
      answering = { reach: r, start: now, shown: -1 };
      answerText.textContent = "";
      show(answer, true);
    }
    if (reached(3, BEAT.send)) {
      if (answering?.reach === r) {
        show(answer, false);
        answering = null;
      }
      pulse();
    }
    if (reached(4, BEAT.land)) {
      p.state = "read";
      p.reached = true;
      animate(p.body, [{ transform: "none" }, { transform: "translateY(-22px) scale(1.05)" }, { transform: "none" }], 600, "ease-in-out");
    }
    if (reached(5, BEAT.reply)) {
      say(r, story.tag, story.reply, "reply");
      animate(r.box, [{ transform: "scale(.8)" }, { transform: "none" }], 320);
    }
    if (reached(6, BEAT.done)) pulse();
    if (reached(7, BEAT.leave)) {
      show(r.box, false);
      p.state = "walk";
      p.el.style.zIndex = String((p.depth * 90) | 0);
      p.img.style.transform = facing(p);
    }
    if (age >= BEAT.free) r.person = null;
  }

  function drawReach(r: Reach, p: Person, now: number) {
    if (!g) return;
    const age = now - r.start;
    const hx = p.px;
    const hy = p.cy - p.h * 0.2 + p.bob;
    const from = [W / 2, BEACON_Y];
    const crown = p.cy - p.h * 0.42 + p.bob;
    const bend = [(from[0] + hx) / 2, from[1] - 8];
    const at = (u: number) => {
      const v = 1 - u;
      return [
        v * v * from[0] + 2 * v * u * bend[0] + u * u * hx,
        v * v * from[1] + 2 * v * u * bend[1] + u * u * crown,
      ];
    };
    const line = (a: number, b: number) => {
      g.beginPath();
      for (let i = 0; i <= 28; i++) {
        const [x, y] = at(a + ((b - a) * i) / 28);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    };
    const dot = (u: number) => {
      const [x, y] = at(u);
      g.globalAlpha = 1;
      g.fillStyle = accent(1);
      g.beginPath();
      g.arc(x, y, 6, 0, TAU);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x, y, 2.4, 0, TAU);
      g.fill();
    };

    g.save();
    g.strokeStyle = accent(1);
    g.lineCap = "round";
    if (age < BEAT.land) {
      // The search: a dashed line reaches out and a ring settles on the person.
      const k = Math.min(1, age / 0.6);
      const radius = p.w * 0.27 * (2 - k);
      g.globalAlpha = 0.6 * k;
      g.lineWidth = 1.3;
      g.setLineDash([3, 6]);
      g.lineDashOffset = -now * 24;
      line(0, k);
      g.globalAlpha = 0.85 * k;
      g.lineWidth = 2;
      g.setLineDash([radius * 0.5, radius * 0.285]);
      g.lineDashOffset = -now * 18;
      g.beginPath();
      g.arc(hx, hy, radius, 0, TAU);
      g.stroke();
      g.setLineDash([]);
    } else if (age < BEAT.done) {
      g.globalAlpha = 0.35 * Math.min(1, (BEAT.done - age) / 0.4);
      g.lineWidth = 1.3;
      line(0, 1);
    }
    if (age >= BEAT.send && age < BEAT.land) {
      const u = ease((age - BEAT.send) / (BEAT.land - BEAT.send));
      g.globalAlpha = 0.8;
      g.lineWidth = 4;
      line(Math.max(0, u - 0.3), u);
      dot(u);
    }
    if (age >= BEAT.land && age < BEAT.land + 0.65) {
      const k = (age - BEAT.land) / 0.65;
      g.globalAlpha = 1 - k;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(hx, hy, p.w * (0.24 + 0.28 * ease(k)), 0, TAU);
      g.stroke();
    }
    if (age >= BEAT.back && age < BEAT.done) {
      const u = 1 - ease((age - BEAT.back) / (BEAT.done - BEAT.back));
      g.globalAlpha = 0.6;
      g.lineWidth = 3;
      line(u, Math.min(1, u + 0.22));
      dot(u);
    }
    g.restore();
  }

  function positionTip(r: Reach, p: Person, dt: number) {
    const top = p.cy - p.h * 0.47 + p.bob - 12;
    r.x = clamp(p.px, r.half + 8, Math.max(r.half + 8, W - r.half - 8));
    r.y = top;
    const collides = reaches.some(
      (o) => o !== r && o.person && o.start < r.start && Math.abs(o.x - r.x) < o.half + r.half + 12 && Math.abs(o.y - top) < 46,
    );
    r.lift += ((collides ? -46 : 0) - r.lift) * Math.min(1, dt * 8);
    r.tip.style.transform = `translate(${r.x.toFixed(1)}px, ${(top + r.lift).toFixed(1)}px)`;
    // Keep the pointer over the person even when the bubble is held on screen.
    r.box.style.setProperty("--point", `${clamp(p.px - r.x, -r.half + 16, r.half - 16).toFixed(1)}px`);
  }

  function tick(dt: number, draw: boolean) {
    clock += dt;
    for (const p of people) {
      const target = p.state === "walk" ? 1 : p.state === "search" ? 0.35 : 0;
      p.pace += (target - p.pace) * Math.min(1, dt * 5);
      p.x += ((p.dir * p.speed * p.pace * dt) / W) * 100;
      p.px = (p.x / 100) * W;
      if (p.state === "walk" && (p.px < -p.w / 2 - 12 || p.px > W + p.w / 2 + 12)) place(p, false);
      const stride = Math.sin(clock * (4.5 + p.speed * 0.05) + p.phase);
      p.bob = -Math.abs(stride) * (1.5 + 2.5 * p.depth) * p.pace;
      if (draw) {
        p.el.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px, ${(p.cy - p.h / 2 + p.bob).toFixed(1)}px, 0) rotate(${(stride * 0.7 * p.pace).toFixed(2)}deg)`;
      }
    }
    if (clock >= nextAt) begin(clock);
    if (draw) g!.clearRect(0, 0, W, H);
    for (const r of reaches) {
      const p = r.person;
      if (!p) continue;
      advance(r, p, clock);
      if (draw && r.person) {
        positionTip(r, p, dt);
        drawReach(r, p, clock);
      }
    }
    if (answering) {
      const text = answering.reach.story.answer;
      const shown = Math.ceil(Math.min(1, (clock - answering.start) / 0.8) * text.length);
      if (shown !== answering.shown) {
        answering.shown = shown;
        answerText.textContent = text.slice(0, shown);
      }
    }
  }

  let frame = 0;
  let last = 0;
  const loop = (ms: number) => {
    tick(clamp((ms - last) / 1000, 0, 0.1), true);
    last = ms;
    frame = requestAnimationFrame(loop);
  };
  const play = () => {
    if (still || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  if (still) {
    // Reduced motion / data saver: hold the frame where the website answers.
    for (let i = 0; i < 1200 && !(reaches[0].person && clock - reaches[0].start > 3); i++) tick(1 / 60, false);
  }
  tick(0, true);

  const resize = new ResizeObserver(() => {
    if (root.clientWidth === W && root.clientHeight === H) return;
    measure();
    for (const p of people) p.cy = centreY(p);
    tick(0, true);
  });
  resize.observe(root);

  return {
    play,
    pause,
    destroy() {
      pause();
      resize.disconnect();
      crowd.replaceChildren();
      for (const r of reaches) r.tip.remove();
      answer.style.visibility = "hidden";
      g.clearRect(0, 0, W, H);
    },
  };
}
