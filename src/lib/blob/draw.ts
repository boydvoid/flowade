// Draws every agent on screen with one Three.js renderer, each into a canvas of its own. It only
// runs while there is one to draw. Loaded when the first one shows (components/blob.tsx).
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from "three";
import { shader } from "./shader";
import { NAMES, SHAPES, type Move, type Shape } from "./shapes";

/** One on screen. Set `wants` and it turns into that. */
export type Drawn = { canvas: HTMLCanvasElement; wants: Shape };
type State = { from: Shape; to: Shape; since: number; own: number };

/** Seconds from one shape to the next. */
const FLOW = 0.62;
/** Smaller than this many pixels, its eyes are drawn larger. */
const SMALL = 100;
const all = new Map<Drawn, State>();
const { sin, max, min, PI } = Math;
const mix = (a: number, b: number, by: number) => a + (b - a) * by;
const still = matchMedia("(prefers-reduced-motion: reduce)");

const set = {
  uTime: { value: 0 },
  uMorph: { value: 1 },
  uLoose: { value: 0 },
  uBall: { value: 0 },
  uPixel: { value: 0 },
  uBlink: { value: 0 },
  uCursor: { value: -1 },
  uZoom: { value: 1.4 },
  uFrom: { value: 0 },
  uTo: { value: 0 },
  uFace: { value: 0 },
  uAt: { value: new Vector2() },
  uLook: { value: new Vector2() },
  uTurn: { value: new Vector3() },
  uSize: { value: new Vector3(1, 1, 1) },
  uColor: { value: new Vector3() },
  uInk: { value: new Vector3() },
  uEyes: { value: new Vector4() },
};

const renderer = new WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0, 0);
renderer.setScissorTest(true);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const scene = new Scene();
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

/** A computed color as three parts from 0 to 1. */
function rgb(text: string): [number, number, number] {
  const [r = 0, g = 0, b = 0] = (text.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  return text.startsWith("color(") ? [r, g, b] : [r / 255, g / 255, b / 255];
}

function draw({ canvas, wants }: Drawn, state: State, clock: number) {
  const box = canvas.getBoundingClientRect();
  const side = Math.round(canvas.offsetWidth * min(3, devicePixelRatio || 1));
  if (!side || box.bottom < 0 || box.right < 0 || box.top > innerHeight || box.left > innerWidth) return;
  if (canvas.width !== side) canvas.width = canvas.height = side;

  const now = still.matches ? 1 : clock;
  if (still.matches) Object.assign(state, { from: wants, to: wants, since: -9 });
  // One change at a time: a new one waits until it has a shape again.
  else if (wants !== state.to && now - state.since >= FLOW) Object.assign(state, { from: state.to, to: wants, since: now });
  const { from, to, since, own } = state;
  const spent = now - since;
  const t = min(1, spent / FLOW);
  const changing = from !== to;
  const by = changing ? t * t * (3 - 2 * t) : 1;
  const loose = changing ? sin(PI * t) : 0;
  const [a, b] = [SHAPES[from], SHAPES[to]];
  const was = a.move(spent + 10);
  const is = b.move(max(0, spent - FLOW * 0.5));
  const both = (name: Exclude<keyof Move, "look">) => mix(was[name] ?? 0, is[name] ?? 0, by);

  // It pulls itself in, then lands a little wide.
  const settle = max(0, spent - FLOW);
  const jelly = changing ? 0.13 * sin(PI * 2 * t) + 0.09 * sin(settle * 17) * Math.exp(-settle * 5) : 0;
  const small = side < SMALL;
  const begun = t >= 0.02;
  set.uTime.value = now + own;
  set.uFrom.value = NAMES.indexOf(from);
  set.uTo.value = NAMES.indexOf(begun ? to : from);
  set.uMorph.value = begun ? by : 1;
  set.uLoose.value = 0.025 + 0.11 * loose;
  set.uBall.value = 0.62 * loose;
  set.uZoom.value = small ? 1.31 : 1.42;
  set.uPixel.value = (2 * set.uZoom.value) / side;
  set.uAt.value.set(both("x"), both("y"));
  set.uTurn.value.set(both("turn"), both("tilt"), both("roll") + 0.25 * loose);
  const wide = both("wide") - both("tall") - jelly;
  set.uSize.value.set(1 + wide, 1 - wide, 1 + wide * 0.5);
  const eye = (i: 0 | 1 | 2 | 3) => mix(a.eyes[i], b.eyes[i], by);
  set.uEyes.value.set(eye(0), eye(1), eye(2), eye(3) * (small ? 1.25 : 1));
  set.uLook.value.set(mix(was.look[0], is.look[0], by), mix(was.look[1], is.look[1], by));
  set.uFace.value = (by < 0.5 ? a : b).face ?? 0;
  const wink = (now + own * 3) % 4.3;
  set.uBlink.value = max(loose > 0.75 ? (loose - 0.75) * 4 : 0, wink < 0.16 ? sin((wink / 0.16) * PI) : 0);
  set.uCursor.value = now % 1 < 0.55 ? -1 : 1;
  const style = getComputedStyle(canvas);
  set.uColor.value.set(...rgb(style.color));
  set.uInk.value.set(...rgb(style.caretColor));

  const sheet = renderer.domElement;
  if (sheet.width < side || sheet.height < side) renderer.setSize(side, side, false);
  renderer.setViewport(0, 0, side, side);
  renderer.setScissor(0, 0, side, side);
  renderer.clear();
  renderer.render(scene, camera);
  const flat = canvas.getContext("2d")!;
  flat.clearRect(0, 0, side, side);
  flat.drawImage(sheet, 0, sheet.height - side, side, side, 0, 0, side, side);
}

let ticking = 0;
const tick = (ms: number) => {
  for (const [one, state] of all) draw(one, state, ms / 1000);
  ticking = all.size ? requestAnimationFrame(tick) : 0;
};

let made = 0;
/** Draws one until the returned function is called. */
export function show(one: Drawn): () => void {
  all.set(one, { from: one.wants, to: one.wants, since: -9, own: (made++ % 7) * 1.7 });
  ticking ||= requestAnimationFrame(tick);
  return () => void all.delete(one);
}
