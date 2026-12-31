// Draws the message box as the agent itself: its body, and a head that follows the text
// (design/components/Alive.html, design/three/box.js). One Three.js renderer draws every box on
// screen, each into a canvas of its own. Loaded when the first one shows (components/box.tsx).
// Under what ⌘K finds it is larger, and grows down from its head (components/panels/jump.tsx).
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from "three";
import type { Character } from "@shared/characters";
import type { Feel, Mood } from "./feel";
import { EMPTY, headFor, ROUND, type Head } from "./heads";
import { BOTTOM, HITS, shader, SIDE, TOP, VOICE } from "./shader";
import { FLOW, LEAST, SHAPES } from "./shapes";

const { sin, abs, max, min, exp, PI } = Math;

/**
 * rise: how far its head is over the edge. open: how open its eyes are. face: 0 open, 1 happy, 2 none, 3 crosses. ear: whether its
 * headphones are on. work: whether bumps run along its edge. follow: how much its head goes along with the text.
 * lean: how far it tilts its head.
 */
type Pose = { rise: number; open: number; follow: number; ear?: number; work?: number; face?: number; lean?: number };
const POSES: Record<Mood | "ready" | "type" | "away", Pose> = {
  rest: { rise: 20, open: 1, follow: 0 },
  sleep: { rise: 12, open: 0.08, follow: 0 },
  ready: { rise: 28, open: 1.08, follow: 0.4 },
  type: { rise: 27, open: 1.12, follow: 0.4 },
  listen: { rise: 46, open: 1.08, follow: 0.12, ear: 1 },
  finish: { rise: 27, open: 0.8, follow: 0.4 },
  work: { rise: 24, open: 0.85, follow: 0, work: 1 },
  think: { rise: 24, open: 1, follow: 0 },
  read: { rise: 24, open: 1, follow: 0 },
  search: { rise: 24, open: 1.1, follow: 0 },
  draw: { rise: 24, open: 1, follow: 0 },
  layout: { rise: 24, open: 1, follow: 0 },
  paint: { rise: 24, open: 1, follow: 0 },
  run: { rise: 24, open: 1, follow: 0, work: 1 },
  web: { rise: 24, open: 1, follow: 0 },
  team: { rise: 24, open: 1, follow: 0 },
  ask: { rise: 34, open: 1.25, follow: 0 },
  done: { rise: 32, open: 1, follow: 0, face: 1 },
  failed: { rise: 13, open: 1, follow: 0, face: 3 },
  lost: { rise: 21, open: 0.72, follow: 0.4, lean: -0.24 },
  away: { rise: -42, open: 1, follow: 0, face: 2 },
};

type Form = keyof typeof SHAPES;
/** Its eyes in a shape, from where they are on its own head: over, up, further apart and larger. */
function eyesOf(form: Form | null, own: Head["eyes"]): [number, number, number, number] {
  if (!form) return [0, ...own];
  const { eyes, face } = SHAPES[form];
  return [eyes[0], eyes[1] - 3, eyes[2] - 9.6, eyes[3] - (face === 1 ? 7.4 : 8.2)];
}
/** How much higher its head is while the box is put away, so its whole face is over the edge. */
const TUCKED = 16;
const moveOf = (form: Form | null, t: number) => ({ x: 0, y: 0, lean: 0, ...(form && SHAPES[form].move(t)) });
/** How much narrower a shape's foot is than the head's. */
const tightOf = (form: Form | null, own: number) => (form ? (SHAPES[form].tight ?? 5) : own);

const still = matchMedia("(prefers-reduced-motion: reduce)");
const between = (least: number, value: number, most: number) => max(least, min(value, most));

/** Goes to a value like something soft: past it, and back. */
class Spring {
  speed = 0;
  constructor(
    public at: number,
    private stiff: number,
    private slow: number,
  ) {}
  to(want: number, dt: number): number {
    if (still.matches) {
      this.speed = 0;
      return (this.at = want);
    }
    for (let left = dt; left > 0; left -= 0.008) {
      const step = min(left, 0.008);
      this.speed += ((want - this.at) * this.stiff - this.speed * this.slow) * step;
      this.at += this.speed * step;
    }
    return this.at;
  }
}

/** One on screen: the box, the canvas behind it, and what happens to it. With `down` it grows down, and its head comes up from inside as it opens. */
export type Drawn = { box: HTMLElement; canvas: HTMLCanvasElement; feel: Feel; down?: boolean; /** Whose head it has. Without one it is round. */ who?: Character | null };
const fresh = (tall: number, down: boolean) => ({
  own: (made++ % 7) * 1.9,
  was: null as keyof typeof POSES | null,
  since: 0,
  moodAt: 0,
  voice: Array<number>(VOICE).fill(0),
  heard: 0,
  last: 0,
  /** What its head was and is now, since when, and since when it was the one before. */
  from: null as Form | null,
  to: null as Form | null,
  morphAt: -9,
  before: -9,
  dripped: 0,
  /** The head of its agent, that of the one before, and since when. */
  who: null as Head | null,
  whoWas: ROUND,
  metAt: -9,
  tone: new Spring(0, 120, 20),
  toned: [0, 0, 0] as [number, number, number],
  /** Its size and colors changed since it was last drawn. */
  sized: true,
  worn: "",
  wornAt: -9,
  colors: { body: [0, 0, 0, 1], ink: [0, 0, 0, 1], line: [0, 0, 0, 0], tone: null } as Colors,
  tucked: false,
  /** When it was last looked at, drawn or not. */
  seen: 0,
  x: new Spring(62, 90, 15),
  rise: new Spring(down ? POSES.away.rise : 20, 210, 15),
  tall: new Spring(tall, 260, 21),
  open: new Spring(1, 260, 24),
  ear: new Spring(0, 200, 17),
  lean: new Spring(0, 120, 14),
  work: new Spring(0, 60, 15),
  lookX: new Spring(0, 220, 26),
  lookY: new Spring(0, 220, 26),
  wide: new Spring(0, 240, 11),
  high: new Spring(0, 240, 11),
});
let made = 0;
type Color = [number, number, number, number];
type Colors = { body: Color; ink: Color; line: Color; tone: Color | null };
type State = ReturnType<typeof fresh>;
const all = new Map<Drawn, State>();

const set = {
  uPx: { value: 1 },
  uTime: { value: 0 },
  uRound: { value: 22 },
  uOpen: { value: 1 },
  uEar: { value: 0 },
  uWork: { value: 0 },
  uLive: { value: 1 },
  uFace: { value: 0 },
  uFrom: { value: 0 },
  uTo: { value: 0 },
  uMorph: { value: 1 },
  uBall: { value: 0 },
  uTight: { value: 0 },
  uWas: { value: EMPTY },
  uWho: { value: EMPTY },
  uIs: { value: new Vector2() },
  uSink: { value: new Vector2() },
  uMeet: { value: 1 },
  uReach: { value: 0 },
  uDeep: { value: 0 },
  uEyes: { value: new Vector4() },
  uTone: { value: new Vector4() },
  uVoice: { value: Array<number>(VOICE).fill(0) },
  uCanvas: { value: new Vector2() },
  uLook: { value: new Vector2() },
  uPuff: { value: new Vector2() },
  uColor: { value: new Vector3() },
  uInk: { value: new Vector3() },
  uBox: { value: new Vector4() },
  uHead: { value: new Vector4() },
  uDrop: { value: new Vector4() },
  uLine: { value: new Vector4() },
  uHits: { value: Array.from({ length: HITS }, () => new Vector4()) },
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

/** A computed color as four parts from 0 to 1. */
function rgba(text: string): [number, number, number, number] {
  const [r = 0, g = 0, b = 0, a = 1] = (text.match(/[\d.]+/g) ?? []).map(Number);
  return text.startsWith("color(") ? [r, g, b, a] : [r / 255, g / 255, b / 255, a];
}

let pointer: { x: number; y: number; at: number } | null = null;
const onPointer = (event: PointerEvent) => {
  pointer = { x: event.clientX, y: event.clientY, at: performance.now() / 1000 };
  wake();
};

/** Reads its colors, and says whether they are others than before. */
function wear(canvas: HTMLCanvasElement, it: State): boolean {
  const style = getComputedStyle(canvas);
  // The column rule is the color of what it has to say, when there is one.
  const tone = style.columnRuleStyle === "solid" ? style.columnRuleColor : "";
  const worn = [style.color, style.caretColor, style.outlineColor, tone].join("|");
  if (worn === it.worn) return false;
  it.worn = worn;
  it.colors = { body: rgba(style.color), ink: rgba(style.caretColor), line: rgba(style.outlineColor), tone: tone ? rgba(tone) : null };
  return true;
}

/** Frames a second: while something happens or it works, and while it only breathes. Fewer show beside a video. */
const [QUICK, CALM] = [60, 30];
/** How often one that is still is looked at, a second. */
const LOOKS = 12;
/** How sharp it is at most while it moves, in pixels to one of the page's. */
const MOVING = 1.5;
/** When it blinks, in seconds since the last time. */
const winkOf = (it: State, now: number) => (now + it.own * 3) % 4.3;

/** How many frames a second it needs now. None when it would look the same. */
function paceOf({ feel, down, box }: Drawn, it: State, mood: keyof typeof POSES, now: number): number {
  const recent = mood !== it.was || it.sized || now - max(it.moodAt, it.morphAt, it.metAt, it.wornAt, feel.typedAt, feel.sentAt, feel.sees?.at ?? -99) < 1.5;
  if (recent || feel.push || mood === "type" || mood === "listen" || mood === "finish") return QUICK;
  if (!down && box.offsetHeight !== Math.round(it.tall.at)) return QUICK;
  if (mood === "sleep" || still.matches) return 0;
  if (mood === "ask" || mood === "work" || (it.to && mood !== "done")) return QUICK;
  if (winkOf(it, now) < 0.2) return QUICK;
  return pointer && now - pointer.at < 1 ? QUICK : CALM;
}

/** Its mood is what it was told, or what the person does. */
function moodOf({ is, typedAt, focus, awake, away }: Feel, it: State, now: number): keyof typeof POSES {
  const typing = now - typedAt < 0.9;
  if (away) return "away";
  if (is === "sleep") return awake ? "ready" : is;
  if (is !== "rest") return typing && is !== "listen" && is !== "finish" ? "type" : is;
  if (typing) return "type";
  if (focus) return "ready";
  return now - max(typedAt, pointer?.at ?? 0, it.since) > 25 ? "sleep" : "rest";
}

/** Draws it when it is time to, and says how many frames a second it needs. */
function draw(one: Drawn, it: State, now: number): number {
  const { canvas, feel } = one;
  const mood = moodOf(feel, it, now);
  if (it.tucked !== !!feel.tucked) {
    it.tucked = !!feel.tucked;
    it.sized = true;
  }
  // When it is another agent's from now on, one head melts into the other.
  const head = headFor(one.who);
  if (head !== it.who) {
    it.whoWas = it.who ?? head;
    it.metAt = it.who ? now : -9;
    it.who = head;
  }
  const pace = paceOf(one, it, mood, now);
  // A little early is on time, since a screen's frames don't come exactly.
  if (now - it.seen < 1 / (pace || LOOKS) - 0.0025) return pace;
  it.seen = now;
  const worn = wear(canvas, it);
  if (worn) it.wornAt = now;
  if (!worn && !pace) return pace;
  // One that isn't on screen is only looked at now and then.
  if (!paint(one, it, now, mood)) return 0;
  return worn ? QUICK : pace;
}

function paint({ box: el, canvas, feel, down }: Drawn, it: State, now: number, mood: keyof typeof POSES): boolean {
  const sent = now - feel.sentAt;
  const box = el.getBoundingClientRect();
  // From here on everything is in pixels of its own size.
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || box.bottom < -40 || box.top > innerHeight + TOP || box.right < 0 || box.left > innerWidth) return false;
  const by = box.width / w || 1;
  const sharp = min(3, by * (devicePixelRatio || 1));
  const scale = it.to || /^(type|listen|finish|work)$/.test(mood) ? min(sharp, MOVING) : sharp;
  const width = Math.round((w + SIDE * 2) * scale);
  const height = Math.round((h + TOP + BOTTOM) * scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const dt = min(0.05, now - it.last);
  it.last = now;
  it.sized = false;
  const live = still.matches ? 0 : 1;

  if (mood !== it.was) {
    // Waking and settling aren't news, so the time to fall asleep goes on.
    if (mood !== "sleep" && it.was !== "sleep") it.since = now;
    it.moodAt = now;
    it.was = mood;
  }
  const pose = POSES[mood];
  const spent = now - it.moodAt;

  const [cx] = feel.caret;
  // On a panel it stays in the middle.
  const x = it.x.to(between(48, 62 + (cx - 62) * pose.follow, max(48, w - 48)), dt);
  const hop = mood === "ask" ? 9 * max(0, sin(spent * 6)) * (spent % 2.6 < 1.05 ? 1 : 0) : mood === "done" ? 14 * abs(sin(spent * 7)) * exp(-spent * 2.2) : 0;
  // It gulps: down, then up as the message leaves.
  const gulp = sent < 0.6 ? -13 * sin(min(1, sent / 0.28) * PI) : 0;
  const breath = live * sin(now * 1.5 + it.own);
  const rise = it.rise.to(pose.rise + (it.tucked ? TUCKED : 0) + (live && mood === "listen" ? 5 * it.voice[0]! : 0) + gulp, dt) + breath * 0.9 + hop * live;

  // How loud it is, a step at a time, so it can run along the edge.
  if (now - it.heard > 0.045) {
    it.heard = now;
    const loud = mood === "listen" && live ? feel.loud : 0;
    it.voice.unshift(it.voice[0]! * 0.45 + loud * 0.55); // Even enough to be one wave.
    it.voice.pop();
  }

  // What its head is now. A panel's stays round when it has something to say, since there is no room over it.
  const says = mood === "ask" || mood === "done";
  const wants: Form | null = says ? (mood === "ask" || spent < 1.5 ? mood : null) : mood in SHAPES ? (mood as Form) : null;
  // A quick step still stays long enough to be seen, unless there is something to say.
  if (wants !== it.to && now - it.morphAt >= (it.to && wants && !says ? LEAST : FLOW)) {
    it.from = it.to;
    it.to = wants;
    it.before = it.morphAt;
    it.morphAt = now;
  }
  const gone = live ? between(0, (now - it.morphAt) / FLOW, 1) : 1;
  const morph = gone * gone * (3 - 2 * gone);
  const form = morph < 0.5 ? it.from : it.to;
  // It goes from where the last one was.
  const [leaves, comes] = [moveOf(it.from, (now - it.before) * live), moveOf(it.to, (now - it.morphAt) * live)];
  const moved = (way: "x" | "y" | "lean") => leaves[way] + (comes[way] - leaves[way]) * morph;
  const { whoWas: before } = it;
  const who = it.who ?? ROUND;
  const met = live ? between(0, (now - it.metAt) / FLOW, 1) : 1;
  const meet = met * met * (3 - 2 * met);
  const meeting = (was: number, is: number) => was + (is - was) * meet;
  const own: Head["eyes"] = [meeting(before.eyes[0], who.eyes[0]), meeting(before.eyes[1], who.eyes[1]), meeting(before.eyes[2], who.eyes[2])];
  const [eyesWere, eyesWill] = [eyesOf(it.from, own), eyesOf(it.to, own)];
  // One that is high up comes down to the box while the headphones are on.
  const sunk = it.to ? 0 : meeting(before.sink, who.sink) * between(0, it.ear.at, 1);
  const eyeAt = (i: 0 | 1 | 2 | 3) => eyesWere[i] + (eyesWill[i] - eyesWere[i]) * morph - (i === 1 ? sunk : 0);
  // Each drop of paint makes a ring in the box, when it is back at the edge.
  const drip = Math.floor((now + it.own) * 0.8 + 0.08);
  if (it.to === "paint" && gone === 1 && drip !== it.dripped && live) feel.hits.push({ x: x + 28, y: 4, at: now, push: 0.9 });
  it.dripped = drip;

  // Where it looks: at the text, at the pointer, up at the chat, or around.
  let look = [0.55 * sin(now * 0.7 + it.own), 0.25 * sin(now * 0.43)];
  const { sees } = feel;
  const near =
    sees && now - sees.at < 2.5 && sees.at > (pointer?.at ?? 0) ? [sees.x, sees.y] : pointer && now - pointer.at < 2.5 ? [(pointer.x - box.left) / by, (pointer.y - box.top) / by] : null;
  if (mood === "type" || (mood === "ready" && !near)) look = [between(-1, (cx - x) / 90, 1), -0.75];
  else if (mood === "listen") look = [0.3 * sin(now * 0.9), it.voice[0]! + it.voice[3]! > 0.25 ? -0.6 : 0.35];
  else if (mood === "finish") look = [((now * 1.4) % 1) * 2 - 1, -0.8];
  else if (mood === "work") look = [0.7 * sin(now * 0.9), 0.9];
  else if (mood === "ask" || mood === "done" || mood === "failed") look = [0, 0.1];
  else if (near) look = [between(-1, (near[0]! - x) / 130, 1), between(-1, -(near[1]! + rise) / 110, 1)];
  if (it.to) look = SHAPES[it.to].move((now - it.morphAt) * live).look;
  if (sent < 0.9) look = [0.8, 0.9];
  const lookX = it.lookX.to(live * look[0]!, dt);
  const lookY = it.lookY.to(live * look[1]!, dt);

  const wink = winkOf(it, now);
  const quick = min(0.2, feel.pace * 0.02);
  const open = it.open.to(pose.open + (mood === "type" ? quick : 0), dt) * (live && wink < 0.15 && !pose.face && !(form && SHAPES[form].face) ? 1 - sin((wink / 0.15) * PI) : 1);

  // A new line pushes its top edge up, and it lands after the text has.
  const tall = down ? h : it.tall.to(h, dt);
  if (feel.push) {
    it.wide.speed += feel.push[0];
    it.high.speed += feel.push[1];
    feel.push = null;
  }

  set.uTime.value = now * live + it.own;
  set.uPx.value = 1 / scale;
  set.uLive.value = live * (mood === "sleep" ? 1.5 : 1);
  set.uCanvas.value.set(width / scale, height / scale);
  set.uBox.value.set(0, h - tall, w, tall);
  set.uPuff.value.set(between(-6, it.wide.to(0, dt), 8), between(-5, it.high.to(0, dt), 7));
  const lean = between(-0.35, it.x.speed * -0.0011, 0.35) + it.lean.to(pose.lean ?? 0, dt) + moved("lean") + (mood === "listen" ? 0.09 * sin(now * 1.1) * live : 0);
  set.uHead.value.set(x + moved("x"), rise + moved("y"), lean, 1 + min(0.14, abs(it.x.speed) * 0.0005) - between(-0.12, it.rise.speed * 0.0007, 0.12));
  const less = 1 + eyeAt(3) / 8.2;
  set.uLook.value.set(lookX * less, lookY * less);
  // It blinks as it changes.
  set.uOpen.value = open * (gone < 1 && it.from !== it.to ? 1 - 0.9 * sin(gone * PI) : 1);
  set.uFace.value = (form ? SHAPES[form].face : pose.face) ?? 0;
  set.uFrom.value = it.from ? SHAPES[it.from].id : 0;
  set.uTo.value = it.to ? SHAPES[it.to].id : 0;
  set.uMorph.value = morph;
  set.uBall.value = gone < 1 ? 0.75 * sin(gone * PI) : 0;
  // It flows into the box as the head does, a little tighter, so its shape can still be read.
  const tight = meeting(before.tight, who.tight);
  set.uTight.value = tightOf(it.from, tight) * (1 - morph) + tightOf(it.to, tight) * morph;
  set.uWas.value = before.map;
  set.uWho.value = who.map;
  set.uIs.value.set(before.is, who.is);
  set.uSink.value.set(before.sink, who.sink);
  set.uMeet.value = meet;
  // Its eyes lean with it.
  set.uEyes.value.set(eyeAt(0) - eyeAt(1) * lean, eyeAt(1), eyeAt(2), eyeAt(3));
  set.uEar.value = between(0, it.ear.to(pose.ear ?? 0, dt), 1.15);
  set.uWork.value = live * it.work.to(pose.work ?? 0, dt);
  set.uVoice.value = it.voice;
  const { hits } = feel;
  while (hits.length > HITS || (hits[0] && now - hits[0].at > 1.1)) hits.shift();
  set.uHits.value.forEach((to, i) => {
    const hit = hits[i];
    if (hit && live) to.set(hit.x, hit.y, now - hit.at, hit.push);
    else to.set(0, 0, 0, 0);
  });

  // What the person sent goes up as a drop of it, from over the button.
  const go = (sent - 0.16) / 0.5;
  if (live && go > 0 && go < 1) {
    const up = go * go * (3 - 2 * go);
    set.uDrop.value.set(w - 46, h - tall + 14 - 104 * up, 15 * (1 - 0.75 * go * go), 1 + 0.5 * sin(go * PI));
  } else set.uDrop.value.set(0, 0, 0, 1);

  const { body, ink, line, tone } = it.colors;
  set.uColor.value.set(body[0], body[1], body[2]);
  set.uInk.value.set(ink[0], ink[1], ink[2]);
  set.uLine.value.set(...line);
  if (tone) it.toned = [tone[0], tone[1], tone[2]];
  set.uTone.value.set(...it.toned, between(0, it.tone.to(tone ? 1 : 0, dt), 1));

  // How far the edge can go in and out by itself, so the shader can leave out what is far from it.
  const waves = 1.3 * set.uLive.value + 3.2 * set.uHits.value.reduce((sum, hit) => sum + abs(hit.w) * exp(-hit.z * 5), 0);
  const out = waves + 13 * max(...it.voice) + 9 * abs(set.uWork.value) * (w > 150 ? 1.3 : 3);
  set.uReach.value = out + 36;
  set.uDeep.value = waves + 18;
  // Nothing is drawn higher than this over the box.
  const head = set.uHead.value.y + (it.from || it.to ? 62 : who.is || before.is ? 34 : 5) + (set.uEar.value > 0.02 ? 12 : 0);
  const drop = set.uDrop.value;
  const high = max(out + max(0, set.uPuff.value.y) + tall - h, head, drop.z ? drop.z * drop.w - drop.y : 0) + 22;
  const cut = Math.floor(max(0, TOP - high) * scale);

  const sheet = renderer.domElement;
  if (sheet.width < width || sheet.height < height) renderer.setSize(max(sheet.width, width), max(sheet.height, height), false);
  renderer.setViewport(0, 0, width, height);
  renderer.setScissor(0, 0, width, height - cut);
  renderer.clear();
  renderer.render(scene, camera);
  const flat = canvas.getContext("2d")!;
  flat.clearRect(0, 0, width, height);
  flat.drawImage(sheet, 0, sheet.height - height + cut, width, height - cut, 0, cut, width, height - cut);
  return true;
}

let ticking = 0;
let waiting = 0;
const tick = (ms: number) => {
  ticking = 0;
  let pace = 0;
  for (const [one, state] of all) pace = max(pace, draw(one, state, ms / 1000));
  if (!all.size) return;
  // While all are still the page can rest. What they are told meanwhile is seen at the next look.
  if (pace) ticking = requestAnimationFrame(tick);
  else waiting = window.setTimeout(wake, 1000 / LOOKS - 2);
};
/** Looks at them again with the next frame, as something may have happened. */
function wake() {
  clearTimeout(waiting);
  if (all.size) ticking ||= requestAnimationFrame(tick);
}
const WAKES = ["keydown", "input", "pointerdown", "focusin", "focusout"] as const;

const sizes = new ResizeObserver((entries) => {
  for (const [one, state] of all) if (entries.some((entry) => entry.target === one.box)) state.sized = true;
  wake();
});
const onScreen = () => {
  // Its canvas has as many pixels as the screen, which can be another one now.
  for (const state of all.values()) state.sized = true;
  wake();
};

/** Draws one until the returned function is called. */
export function show(one: Drawn): () => void {
  if (!all.size) {
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener("resize", onScreen);
    for (const name of WAKES) addEventListener(name, wake, { capture: true, passive: true });
  }
  const state = fresh(one.box.offsetHeight, !!one.down);
  state.since = performance.now() / 1000;
  all.set(one, state);
  sizes.observe(one.box);
  wake();
  return () => {
    all.delete(one);
    sizes.unobserve(one.box);
    if (all.size) return;
    clearTimeout(waiting);
    removeEventListener("pointermove", onPointer);
    removeEventListener("resize", onScreen);
    for (const name of WAKES) removeEventListener(name, wake, { capture: true });
  };
}
