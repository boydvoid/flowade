// The agent, drawn with Three.js: one soft body that melts into a shape for what it is doing.
// Every .blob on the page is drawn by one renderer, and takes its color from CSS. Change
// data-is on one and it morphs. Its shapes are distances in a shader, so any of them can
// become any other, and the eyes are painted on whatever is in front.
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from "./three.js";

/**
 * What it can be. eyes: where they are, how far apart and how big. face: 0 open, 1 happy, 2 a prompt, 3 crosses.
 * move: how the whole of it moves, from the seconds it has been at it: x, y, turn, tilt, roll, and where it looks.
 * Listening also moves with how loud you are, 0 to 1, from data-loud. Without one it hears someone who isn't there.
 */
const { sin, cos, abs, max, min, PI } = Math;
export const SHAPES = {
  rest: { eyes: [0, 0.12, 0.26, 0.17], move: (t) => ({ y: 0.02 * sin(t * 1.6), wide: 0.015 * sin(t * 1.6), look: [0.5 * sin(t * 0.7), 0.2 * sin(t * 0.43)] }) },
  think: { eyes: [0, 0.06, 0.2, 0.14], move: (t) => ({ y: 0.03 * sin(t * 1.3), look: [0.8 * sin(t * 0.8), 0.8] }) },
  read: { eyes: [0, 0.14, 0.44, 0.15], move: (t) => ({ y: 0.03 * sin(t * 2), tilt: -0.3, look: [((t * 0.7) % 1) * 2 - 1, -0.5] }) },
  search: { eyes: [-0.16, 0.18, 0.2, 0.18], move: (t) => ({ x: 0.16 * cos(t * 2.1), y: 0.13 * sin(t * 2.1), roll: 0.08 * sin(t * 2.1), look: [cos(t * 2.1), sin(t * 2.1)] }) },
  draw: { eyes: [0.24, 0.3, 0.13, 0.12], move: (t) => ({ x: 0.09 * sin(t * 8), y: 0.05 * sin(t * 16) + 0.03 * sin(t * 1.7), roll: 0.05 * sin(t * 8 + 0.6), look: [-0.7, -0.9] }) },
  layout: { eyes: [-0.44, 0.2, 0.16, 0.13], move: (t) => ({ turn: 0.12 * sin(t * 1.1), look: [0.9, 0.7 * sin(t * 2.2)] }) },
  paint: { eyes: [0, -0.16, 0.22, 0.15], move: (t) => ({ roll: 0.1 * sin(t * 2.4), y: 0.04 * sin(t * 4.8), look: [0.3 * sin(t * 2.4), -0.8] }) },
  run: { eyes: [-0.14, 0.02, 0.3, 0.21], face: 2, move: (t) => ({ turn: 0.16 * sin(t * 1.2), tilt: 0.05, y: 0.02 * abs(sin(t * 9)), look: [0, 0] }) },
  web: { eyes: [0, 0.08, 0.19, 0.13], move: (t) => ({ y: 0.03 * sin(t * 1.5), roll: 0.06 * sin(t * 0.9), look: [cos(t * 1.9), 0.3 * sin(t * 1.9)] }) },
  team: { eyes: [0, 0.06, 0.13, 0.1], move: () => ({ look: [0, 0.2] }) },
  ask: { eyes: [0, 0.6, 0.13, 0.11], move: (t) => ({ y: 0.16 * max(0, sin(t * 5)) * (t % 2.5 < 1.26 ? 1 : 0), tall: 0.06 * sin(t * 5) * (t % 2.5 < 1.26 ? 1 : 0), look: [0, 0] }) },
  done: { eyes: [0.245, 0.07, 0.095, 0.082], face: 1, move: (t) => ({ y: 0.12 * abs(sin(t * 6)) * max(0, 1 - t), look: [0, 0] }) },
  failed: { eyes: [0, -0.4, 0.26, 0.13], face: 3, move: (t) => ({ wide: 0.03 * sin(t * 1.1), look: [0, 0] }) },
  // It bobs with your voice and looks down at the words. When you pause it looks up at you, with its head to one side.
  listen: { eyes: [0, 0.1, 0.22, 0.16], move: (t, loud) => ({ y: 0.02 * sin(t * 1.6) + 0.07 * loud, tall: 0.09 * loud, roll: 0.09 * sin(t * 1.1), look: [0.45 + 0.3 * sin(t * 0.9), 0.35 - 1.3 * min(1, loud * 2)] }) },
};
const NAMES = Object.keys(SHAPES);

const shader = /* glsl */ `
precision highp float;
uniform float uTime, uMorph, uLoose, uBall, uPixel, uBlink, uCursor, uZoom, uLoud;
uniform int uFrom, uTo, uFace;
uniform vec2 uAt, uLook;
uniform vec3 uTurn, uSize, uColor, uInk;
uniform vec4 uEyes;
varying vec2 vAt;

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float slab(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
/* A round cone along y: r1 at the bottom, r2 at the top. */
float cone(vec3 p, float low, float high, float r1, float r2) {
  p.y -= low; float h = high - low; float b = (r1 - r2) / h; float a = sqrt(1. - b * b);
  vec2 q = vec2(length(p.xz), p.y); float k = dot(q, vec2(-b, a));
  if (k < 0.) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0., h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}
float hop(float i) { return .2 * abs(sin(uTime * 3.4 + i * 1.05)); }

float shape(int is, vec3 p) {
  if (is == 1) { /* think: thoughts leave it and come back */
    float d = length(p) - .6;
    for (int i = 0; i < 3; i++) {
      float a = uTime * 1.5 + float(i) * 2.094;
      float far = .82 + .16 * sin(uTime * 1.1 + float(i) * 1.7);
      vec3 c = vec3(cos(a) * far, sin(a) * far, .25 * sin(a + float(i)));
      d = melt(d, length(p - c) - (.15 + .05 * float(i)), .32);
    }
    return d;
  }
  if (is == 2) { /* read: an open book, and a page that turns */
    vec3 q = vec3(abs(p.x), p.y, p.z); q.xz *= rot(.36);
    float d = slab(q - vec3(.5, 0., 0.), vec3(.52, .7, .09), .07);
    float turn = smoothstep(.55, 1., fract(uTime * .55)) * 2.42 + .36;
    vec3 g = p; g.xz *= rot(turn);
    return melt(d, slab(g - vec3(.47, 0., 0.), vec3(.46, .62, .035), .03), .06);
  }
  if (is == 3) { /* search: a magnifying glass, with the eyes in it */
    vec3 q = p - vec3(-.16, .18, 0.);
    float ring = length(vec2(length(q.xy) - .6, q.z)) - .13;
    float lens = slab(vec3(length(q.xy), q.z, 0.), vec3(.58, .05, 1.), .04);
    return melt(min(ring, lens), rod(p, vec3(.38, -.36, 0.), vec3(.86, -.84, 0.), .16), .12);
  }
  if (is == 4) { /* draw: a pencil */
    vec3 q = p; q.xy *= rot(.68); q.y -= .04;
    float r = length(q.xz);
    float body = max(r - .29, abs(q.y - .34) - .72); body = length(max(vec2(r - .24, abs(q.y - .34) - .67), 0.)) + min(max(r - .24, abs(q.y - .34) - .67), 0.) - .05;
    body += .035 * smoothstep(.05, .0, abs(q.y - .76));
    return melt(body, cone(q, -1.02, -.38, .035, .27), .05);
  }
  if (is == 5) { /* lay out: blocks that make room for each other */
    float s = .3 * sin(uTime * 2.2);
    float d = slab(p - vec3(-.46, 0., 0.), vec3(.4, .84, .22), .13);
    d = min(d, slab(p - vec3(.46, .44 + s * .5, 0.), vec3(.4, .4 - s * .5, .22), .13));
    return min(d, slab(p - vec3(.46, -.44 + s * .5, 0.), vec3(.4, .4 + s * .5, .22), .13));
  }
  if (is == 6) { /* paint: a drop that drips */
    float d = cone(p, -.24, .92, .62, .05);
    float f = fract(uTime * .7);
    return melt(d, length(p - vec3(0., -.7 - .72 * f * f, 0.)) - .15 * (1. - f * f), .2);
  }
  if (is == 7) return slab(p, vec3(.98, .72, .2), .17); /* run: a terminal */
  if (is == 8) { /* web: a world, and something going round it */
    vec3 q = p; q.xy *= rot(.42); q.yz *= rot(1.2);
    float a = uTime * 1.9;
    float ring = length(vec2(length(q.xy) - 1.02, q.z)) - .045;
    return melt(min(length(p) - .62, ring), length(q - vec3(cos(a) * 1.02, sin(a) * 1.02, 0.)) - .13, .1);
  }
  if (is == 9) { /* team: it is three now */
    float d = 9.;
    for (int i = -1; i < 2; i++) d = melt(d, length(p - vec3(float(i) * .78, hop(float(i)) - .1, i == 0 ? .1 : 0.)) - (i == 0 ? .42 : .35), .1);
    return d;
  }
  if (is == 10) return min(cone(p, -.16, .74, .17, .34), length(p - vec3(0., -.8, 0.)) - .23); /* ask: ! */
  if (is == 11) return melt(rod(p, vec3(-.68, -.02, 0.), vec3(-.22, -.48, 0.), .24), rod(p, vec3(-.22, -.48, 0.), vec3(.68, .56, 0.), .24), .06); /* done: a check */
  if (is == 12) { /* failed: it went flat */
    vec3 q = p - vec3(0., -.5, 0.); float d = (length(q / vec3(1.08, .34, .7)) - 1.) * .34;
    return melt(d, length(p - vec3(0., -.42, 0.)) - .36, .3);
  }
  if (is == 13) { /* listen: headphones, which swell with your voice */
    vec3 q = vec3(abs(p.x), p.y, p.z);
    float band = p.y > 0. ? length(vec2(length(p.xy) - .87, p.z)) - .07 : length(q - vec3(.87, 0., 0.)) - .07;
    float cup = slab(q - vec3(.78 + .03 * uLoud, -.04, 0.), vec3(.15 + .04 * uLoud, .3 + .06 * uLoud, .3), .13);
    return min(length(p) - .64, melt(band, cup, .08));
  }
  return length(p) - .86; /* rest */
}

float body(vec3 p) {
  float d = uFrom == uTo ? shape(uTo, p) : mix(shape(uFrom, p), shape(uTo, p), uMorph);
  d = mix(d, length(p) - .72, uBall); /* Between two shapes it gathers itself. */
  return d + uLoose * sin(p.x * 3.4 + uTime * 2.3) * sin(p.y * 3.1 - uTime * 1.9) * sin(p.z * 3. + uTime * 1.4 + 1.);
}
/* From where it is to where its shape is written. */
vec3 into(vec3 p) {
  p.xy -= uAt; p.xy *= rot(uTurn.z); p.yz *= rot(uTurn.y); p.xz *= rot(uTurn.x);
  return p / uSize;
}
float map(vec3 p) { return body(into(p)) * min(uSize.x, min(uSize.y, uSize.z)); }

float eye(vec2 q, float side) {
  if (uFace == 1) return max(abs(length(q + vec2(0., .55)) - 1.) - .26, -q.y - .15); /* happy */
  if (uFace == 2) return side < 0. ? max(abs(q.x + abs(q.y) * .95 - .45) - .33, abs(q.y) - .95) : max(max(abs(q.x) - .8, abs(q.y + .72) - .22), uCursor);
  if (uFace == 3) return max(min(abs(q.x - q.y), abs(q.x + q.y)) - .3, max(abs(q.x), abs(q.y)) - .8);
  return length(q / vec2(.64, max(.06, 1. - uBlink))) - 1.;
}

void main() {
  vec3 from = vec3(vAt * uZoom, 3.), to = vec3(0., 0., -1.);
  float pace = .74 / (1. + uLoose * 4.);
  float t = 0., near = 9.; bool hit = false;
  for (int i = 0; i < 140; i++) {
    float d = map(from + to * t);
    near = min(near, d);
    if (d < .002) { hit = true; break; }
    t += d * pace;
    if (t > 6.) break;
  }
  /* The edge fades over a pixel, so it is smooth at any size. */
  float there = hit ? 1. : 1. - smoothstep(0., uPixel * 1.5, near);
  if (there <= 0.) { gl_FragColor = vec4(0.); return; }
  vec3 p = from + to * min(t, 4.6); vec2 e = vec2(.004, 0.);
  if (!hit) { t = 3.; p = from + to * t; }
  vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
  if (!hit) n.z = max(n.z, 0.);

  /* One soft light over its left shoulder, a window in the shine, and a rim, so black and white both have form. */
  vec3 light = normalize(vec3(-.5, .85, .7));
  float bright = dot(uColor, vec3(.3, .59, .11));
  float lit = .5 + .5 * dot(n, light);
  vec3 c = uColor * mix(mix(.34, .62, bright), 1.08, smoothstep(.05, .95, lit));
  vec3 bounce = reflect(to, n);
  float shine = smoothstep(.72, .97, dot(bounce, light)) * mix(.62, .5, bright);
  shine *= mix(.3, 1., smoothstep(uEyes.z + uEyes.w * .6, uEyes.z + uEyes.w * 2.4, length(into(p).xy - uEyes.xy))); /* So the eyes are easy to see. */
  float rim = pow(1. - max(n.z, 0.), 2.6) * smoothstep(-.7, .6, n.y) * mix(.5, .12, bright);
  c += (shine + rim) * mix(vec3(1.), uColor, .15);
  c = mix(c, vec3(.0), .12 * (1. - bright) * smoothstep(.2, -.9, n.y));

  vec3 q = into(p);
  vec2 f = q.xy - uEyes.xy;
  if (uTo == 9) { float i = clamp(floor(q.x / .78 + .5), -1., 1.); f.x -= i * .78; f.y -= hop(i) - .1; }
  float side = f.x < 0. ? -1. : 1.;
  f.x -= side * uEyes.z;
  if (n.z > .1) {
    float d = eye((f - uLook * uEyes.w * .32) / uEyes.w, side) * uEyes.w;
    c = mix(uInk, c, smoothstep(-uPixel, uPixel, d));
    if (uFace == 0) c = mix(uColor, c, max(smoothstep(-uPixel, uPixel, length(f - uLook * uEyes.w * .5 - vec2(-.2, .42) * uEyes.w) - uEyes.w * .2), uBlink));
  }
  c = clamp(c, 0., 1.);
  gl_FragColor = vec4(c * there, there);
}`;

const all = new Map();
let renderer;
let scene;
let camera;
let set;

function start() {
  renderer = new WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0, 0);
  camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene = new Scene();
  set = {
    uTime: 0, uMorph: 1, uLoose: 0, uBall: 0, uPixel: 0, uBlink: 0, uCursor: -1, uZoom: 1.4, uLoud: 0, uFrom: 0, uTo: 0, uFace: 0,
    uAt: new Vector2(), uLook: new Vector2(), uTurn: new Vector3(), uSize: new Vector3(1, 1, 1), uColor: new Vector3(), uInk: new Vector3(), uEyes: new Vector4(),
  };
  for (const name in set) set[name] = { value: set[name] };
  scene.add(
    new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: set,
        vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: shader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    ),
  );
}

const rgb = (text) => (text.match(/[\d.]+/g) ?? [0, 0, 0]).slice(0, 3).map((n) => n / (text.startsWith("color(") ? 1 : 255));
const mix = (a, b, by) => a + (b - a) * by;
const ease = (t) => t * t * (3 - 2 * t);
const FLOW = 0.62;
// With reduced motion it holds still, and changes shape at once.
const still = matchMedia("(prefers-reduced-motion: reduce)");

function draw(el, blob, clock) {
  const now = still.matches ? 1 : clock;
  const box = el.getBoundingClientRect();
  const { canvas } = blob;
  // Sizes come from layout, so one that is scaled on a canvas stays sharp enough.
  const side = Math.round(max(el.offsetWidth, box.width) * min(3, devicePixelRatio || 1));
  if (!side || box.bottom < 0 || box.top > innerHeight) return;
  if (canvas.width !== side) canvas.width = canvas.height = side;

  // One change at a time: a new one waits until it has a shape again.
  const wants = SHAPES[el.dataset.is] ? el.dataset.is : "rest";
  let t = still.matches ? 1 : (now - blob.since) / FLOW;
  if (wants !== blob.to && t >= 1) {
    blob.from = blob.to;
    blob.to = wants;
    blob.since = still.matches ? -9 : now;
    t = still.matches ? 1 : 0;
    if (t) blob.from = wants;
  }
  t = min(1, t);
  const by = blob.from === blob.to ? 1 : ease(t);
  const loose = blob.from === blob.to ? 0 : sin(PI * t);
  const a = SHAPES[blob.from];
  const b = SHAPES[blob.to];
  const spent = now - blob.since;
  const speech = sin(now * 1.6) + sin(now * 0.63) > -0.7 ? 0.15 + 0.85 * abs(sin(now * 7.3) * sin(now * 4.1)) : 0;
  blob.loud = still.matches ? 0 : mix(blob.loud ?? 0, el.dataset.loud === undefined ? speech : Number(el.dataset.loud), 0.2);
  const was = a.move(spent + 10, blob.loud);
  const is = b.move(max(0, spent - FLOW * 0.5), blob.loud);
  const both = (name) => mix(was[name] ?? 0, is[name] ?? 0, by);

  // It pulls itself in, then lands a little wide.
  const jelly = blob.from === blob.to ? 0 : 0.13 * sin(PI * 2 * t) + (t >= 1 ? 0.09 * sin((spent - FLOW) * 17) * Math.exp(-(spent - FLOW) * 5) : 0);
  const small = side < 100 ? 0.92 : 1;
  set.uLoud.value = blob.loud;
  set.uTime.value = now + blob.own;
  set.uFrom.value = NAMES.indexOf(blob.from);
  set.uTo.value = NAMES.indexOf(t < 0.02 ? blob.from : blob.to);
  set.uMorph.value = t < 0.02 ? 1 : by;
  set.uLoose.value = 0.025 + 0.11 * loose;
  set.uBall.value = 0.62 * loose;
  set.uZoom.value = 1.42 * small;
  set.uPixel.value = (2 * set.uZoom.value) / side;
  set.uAt.value.set(both("x"), both("y"));
  set.uTurn.value.set(both("turn"), both("tilt"), both("roll") + 0.25 * loose);
  const wide = both("wide") - both("tall") - jelly;
  set.uSize.value.set(1 + wide, 1 - wide, 1 + wide * 0.5);
  set.uEyes.value.set(...b.eyes.map((n, i) => mix(a.eyes[i], n, by) * (i === 3 && side < 100 ? 1.25 : 1)));
  set.uLook.value.set(mix(was.look[0], is.look[0], by), mix(was.look[1], is.look[1], by));
  set.uFace.value = (by < 0.5 ? a : b).face ?? 0;
  const wink = (now + blob.own * 3) % 4.3;
  set.uBlink.value = max(loose > 0.75 ? (loose - 0.75) * 4 : 0, wink < 0.16 ? sin((wink / 0.16) * PI) : 0);
  set.uCursor.value = now % 1 < 0.55 ? -1 : 1;
  const style = getComputedStyle(el);
  set.uColor.value.set(...rgb(style.color));
  set.uInk.value.set(...rgb(style.caretColor));

  const size = renderer.domElement;
  if (size.width < side || size.height < side) renderer.setSize(side, side, false);
  renderer.setViewport(0, 0, side, side);
  renderer.setScissor(0, 0, side, side);
  renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(scene, camera);
  const flat = canvas.getContext("2d");
  flat.clearRect(0, 0, side, side);
  flat.drawImage(size, 0, size.height - side, side, side, 0, 0, side, side);
}

function find() {
  for (const el of document.querySelectorAll(".blob"))
    if (!all.has(el)) {
      const to = SHAPES[el.dataset.is] ? el.dataset.is : "rest";
      all.set(el, { canvas: el.querySelector("canvas"), from: to, to, since: -9, own: all.size * 1.7 });
    }
  for (const el of all.keys()) if (!el.isConnected) all.delete(el);
}

function frame(ms) {
  find();
  for (const [el, blob] of all) draw(el, blob, ms / 1000);
  requestAnimationFrame(frame);
}

try {
  start();
  requestAnimationFrame(frame);
} catch {
  // Without WebGL it is a plain dot.
  document.documentElement.classList.add("no-blobs");
}
