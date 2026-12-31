// The box you write in, as the agent itself. Its body is drawn here, behind the text: soft edges that
// take your typing as ripples, and a head on the top edge that follows it. components/Alive.html has the
// text and the buttons, and says what happens in el.feel. Everything here is in CSS pixels, y down.
// components/Perch.html is the same body on a panel, with its head in the middle and data-size to draw it smaller.
// Then everything, el.feel too, is in pixels of that size.
// components/Jump.html is the same body under what ⌘K finds. It grows down from its head, which comes up when feel.rises is set.
import { DataTexture, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer } from "./three.js";

const { sin, cos, abs, max, min, exp, PI } = Math;
/** Room around the box for what sticks out of it: left and right, top, bottom. */
const SIDE = 28;
const TOP = 130;
const BOTTOM = 28;
const HITS = 6;
const VOICE = 40;

/**
 * What its head turns into for what it does, as components/Blob.html does. The box itself rises into it: each has its foot under
 * the edge and flows out into it, and none is an object of its own over the box.
 * id: its number in the shader. tight: how much narrower its foot is than the head's, for one with straight sides. eyes: where they are over the edge, how far apart and how big. face: 0 open, 1 happy, 4 a prompt.
 * move: from the seconds it has been at it: how far it goes to the right and up, how it leans, and where it looks.
 */
const SHAPES = {
  think: { id: 1, eyes: [0, 5, 9.6, 8.2], move: (t) => ({ look: [0.8 * sin(t * 0.8), 0.8] }) },
  read: { id: 2, tight: 12, eyes: [0, 19, 16, 7], move: (t) => ({ y: sin(t * 2), look: [((t * 0.7) % 1) * 2 - 1, -0.5] }) },
  search: { id: 3, eyes: [0, 31, 7.4, 7], move: (t) => ({ x: 24 * sin(t * 1.3), y: 3 * sin(t * 2.6), lean: 0.12 * cos(t * 1.3), look: [cos(t * 1.3), -0.5 + 0.4 * sin(t * 2.6)] }) },
  draw: { id: 4, tight: 17, eyes: [5, 31, 6, 5.6], move: (t) => ({ x: 5 * sin(t * 0.9), y: 1.2 * abs(sin(t * 9)), lean: 0.1 * sin(t * 0.9) + 0.07 * sin(t * 9), look: [0.6, 0.9] }) },
  layout: { id: 5, tight: 13, eyes: [-17, 26, 5.8, 5.6], move: (t) => ({ look: [0.9, 0.8 * sin(t * 2.2)] }) },
  paint: { id: 6, eyes: [0, 13, 7.6, 6.8], move: (t) => ({ lean: 0.1 * sin(t * 2.4), look: [0.3 * sin(t * 2.4), -0.9] }) },
  run: { id: 7, tight: 10, face: 4, eyes: [-2, 20, 10, 7.4], move: (t) => ({ y: 1.2 * abs(sin(t * 9)), look: [0, 0] }) },
  web: { id: 8, eyes: [0, 17, 8, 7], move: (t) => ({ y: 1.5 * sin(t * 1.5), lean: 0.05 * sin(t * 0.9), look: [cos(t * 1.9), 0.3 * sin(t * 1.9)] }) },
  team: { id: 9, eyes: [0, 5, 6.6, 5.8], move: () => ({ x: 6, look: [0, 0.3] }) },
  ask: { id: 10, eyes: [0, 41, 5.6, 5.2], move: () => ({ look: [0, 0] }) },
  done: { id: 11, face: 1, tight: 12, eyes: [9, 26, 5, 4.4], move: () => ({ look: [0, 0] }) },
};
/**
 * Whose head it is: the character of the Face in the box, which is its body and what is on top. It is read from there, so a character is only drawn once.
 * UNIT is how large a Face's 16 by 16 is here, and FOOT where the edge of the box is on it. Without an agent it has the round head.
 */
const UNIT = 4.2;
const FOOT = 11.1;
/** The part of it that is measured, from the middle of its head, and how finely. */
const [LEFT, HIGH, AREA, FINE] = [-40, -58, 80, 160];
const ROUND = { is: 0, tight: 0, eyes: [0, 0, 0], sink: 0, map: null };
const heads = new Map();
/** How long it takes from one shape to the next, by way of a ball. */
const FLOW = 0.55;

/**
 * What it can be. rise: how far its head is over the edge. open: how open its eyes are. face: 0 open, 1 happy, 2 none, 3 crosses.
 * ear: whether its headphones are on. work: whether bumps run along its edge. follow: how much its head goes along with the text. lean: how far it tilts its head.
 */
const MOODS = {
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

const shader = /* glsl */ `
precision highp float;
uniform vec2 uCanvas, uLook, uPuff;
uniform vec3 uColor, uInk;
uniform vec4 uBox, uHead, uDrop, uLine;
uniform float uPx, uTime, uRound, uOpen, uEar, uWork, uLive, uVoice[${VOICE}];
uniform vec4 uHits[${HITS}];
uniform int uFace, uFrom, uTo;
uniform sampler2D uWas, uWho;
uniform vec2 uIs, uSink;
uniform float uMeet;
uniform float uMorph, uBall, uTight;
uniform vec4 uEyes, uTone;
varying vec2 vAt;

float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float slab(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/* How loud it was a moment ago. It leaves the head and runs along the edge. */
float voice(float far) {
  float at = clamp(far / 15., 0., float(${VOICE - 2})); int i = int(at);
  return mix(uVoice[i], uVoice[i + 1], smoothstep(0., 1., fract(at)));
}
/* Keys, as rings from where the text is. */
float ripple(vec2 p) {
  float sum = 0.;
  for (int i = 0; i < ${HITS}; i++) {
    vec4 hit = uHits[i];
    if (hit.w == 0.) continue;
    float far = length(p - hit.xy), front = hit.z * 620.;
    sum += hit.w * exp(-hit.z * 5.) * exp(-far * .006) * sin((far - front) * .055) * smoothstep(front + 30., front - 10., far);
  }
  return sum;
}
float body(vec2 p) {
  vec2 middle = uBox.xy + uBox.zw * .5, half_ = uBox.zw * .5 + uPuff;
  float d = slab(p - middle, half_, min(uRound, half_.y));
  float over = smoothstep(uBox.y + 26., uBox.y, p.y);
  d -= uLive * (sin(p.x * .021 + uTime * 1.3) * cos(p.y * .03 - uTime) * 1.3);
  d -= ripple(p) * 3.2;
  float far = abs(p.x - uHead.x);
  d -= over * voice(far) * 13. * smoothstep(uBox.x, uBox.x + 40., p.x) * smoothstep(uBox.x + uBox.z, uBox.x + uBox.z - 40., p.x);
  for (int i = 0; i < 3; i++) {
    float go = fract(uTime * .3 + float(i) * .16), x = uBox.x + uBox.z * go;
    d -= over * uWork * 9. * sin(go * 3.1416) * exp(-pow((p.x - x) / 15., 2.));
  }
  return d;
}
float rod(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
/* A character, from the middle of its head, y down: how far it is to its body, and to what is on top. */
vec2 measured(sampler2D map, vec2 q) {
  vec2 at = (q - vec2(${LEFT}., ${HIGH}.)) / ${AREA}. * ${FINE}. - .5, in_ = clamp(at, vec2(0.), vec2(${FINE - 2}.)), low = floor(in_), part = in_ - low;
  vec2 a = texture2D(map, (low + .5) / ${FINE}.).xy, b = texture2D(map, (low + vec2(1.5, .5)) / ${FINE}.).xy;
  vec2 c = texture2D(map, (low + vec2(.5, 1.5)) / ${FINE}.).xy, d = texture2D(map, (low + 1.5) / ${FINE}.).xy;
  return mix(mix(a, b, part.x), mix(c, d, part.x), part.y) + length(at - in_) * ${AREA / FINE};
}
/* What is on top goes in while the headphones are on, and one that is high up comes down to the box. */
float headOf(sampler2D map, float is, float sink, vec2 q) {
  if (is < .5) return length(q) - 30.;
  q.y -= sink * uEar;
  vec2 far = measured(map, q);
  return melt(far.x, far.y + 26. * uEar, 2.5);
}
float head(vec2 p) {
  /* The head is round, a little wide when it moves quickly. */
  vec2 q = p - vec2(uHead.x, uBox.y + 30. - uHead.y);
  q.x -= q.y * uHead.z;
  q /= vec2(uHead.w, 2. - uHead.w);
  float now = headOf(uWho, uIs.y, uSink.y, q);
  if (uMeet >= 1.) return now;
  return mix(mix(headOf(uWas, uIs.x, uSink.x, q), now, uMeet), length(q) - 20., .7 * sin(uMeet * 3.1416)); /* From one agent to the next it gathers itself. */
}
/* Its shapes, from where its head comes out of the edge, y up. The edge is at 0. */
/* Round at both ends: r1 at the bottom, r2 at the top. */
float cone(vec2 p, float low, float high, float r1, float r2) {
  p.y -= low; p.x = abs(p.x); float h = high - low, b = (r1 - r2) / h, a = sqrt(1. - b * b), k = dot(p, vec2(-b, a));
  if (k < 0.) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0., h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}
/* A slab like a cushion: soft corners, and no crease where its sides meet. */
float pad(vec2 p, vec2 b, float k) { vec2 q = abs(p) - b; return -melt(-q.x, -q.y, k); }
float hop(float i) { return 9. * abs(sin(uTime * 3.4 + i * 1.05)); }
/* Along the pencil, from its point on the box up to its eraser. It leans to the right, as in a hand. */
vec2 pencil(vec2 q) { q -= vec2(-22., -3.); return vec2(q.x * .777 - q.y * .629, q.x * .629 + q.y * .777); }
/* The page that turns: from 1, on the right, to -1. */
float turning() { return cos(smoothstep(.45, 1., fract(uTime * .55)) * 3.1416); }
float leaf(vec2 q) {
  float c = turning(), wide = 18. * abs(c) + 1.4;
  q.x -= sign(c) * wide;
  q.y -= 15. + 8. * (1. - c * c) + abs(q.x + sign(c) * wide) * .3 * abs(c);
  return slab(q, vec2(wide, 21.), 4.);
}
vec2 ring(vec2 q) { q.y -= 15.; return vec2(q.x * .94 + q.y * .342, q.y * .94 - q.x * .342); }
float orbit(vec2 q) {
  vec2 r = vec2(41., 11.); q = ring(q);
  float far = length(q / r); return abs(far * (far - 1.) / max(.001, length(q / (r * r)))) - 2.2;
}
float block() { return 22. + 6. * sin(uTime * 2.2); }
float shape(int is, vec2 q) {
  if (is == 1) { /* think: thoughts come up out of the box, go over its head and back in */
    float d = length(q - vec2(0., -4.)) - 29.;
    for (int i = 0; i < 3; i++) {
      float a = uTime * 1.5 + float(i) * 2.094, far = 37. + 4. * sin(uTime * 1.1 + float(i) * 1.7);
      d = melt(d, length(q - vec2(-cos(a) * far, sin(a) * far)) - (5.5 + 1.6 * float(i)), 19.);
    }
    return d;
  }
  if (is == 2) { /* read: an open book, and a page that turns */
    vec2 g = vec2(abs(q.x), q.y); g.y -= g.x * .3;
    return melt(pad(g - vec2(17.5, 10.), vec2(21., 26.), 8.), leaf(q), 3.);
  }
  if (is == 3) { /* search: a magnifying glass, with its handle in the box */
    return melt(length(q - vec2(0., 31.)) - 23., rod(q, vec2(9., 14.), vec2(17., -10.), 7.5), 9.);
  }
  if (is == 4) { /* draw: a pencil that writes on the box, with its eraser up */
    vec2 g = pencil(q);
    float d = melt(pad(g - vec2(0., 52.5), vec2(14., 27.5), 4.), cone(g, 1., 27., 2., 12.5), 3.);
    d = min(d, pad(g - vec2(0., 73.), vec2(15.5, 8.), 5.));
    return min(d, length(q - vec2(-12., -20.)) - 17.); /* Its foot, in the box: it holds on as it turns into something else. */
  }
  if (is == 5) { /* lay out: blocks that make room for each other */
    float at = block();
    float d = pad(q - vec2(-17., 18.), vec2(15.5, 27.), 9.);
    d = min(d, pad(q - vec2(17., (47. + at + 1.5) * .5), vec2(15.5, (47. - at - 1.5) * .5), 9.));
    return min(d, pad(q - vec2(17., (at - 1.5 - 9.) * .5), vec2(15.5, (at - 1.5 + 9.) * .5), 9.));
  }
  if (is == 6) { /* paint: the box pulls up into a drop, and one leaves its tip and falls back in */
    float f = fract(uTime * .8);
    vec2 one = vec2(30. * f, 46. + 34. * f - 84. * f * f);
    return melt(cone(q, 8., 52., 23., 2.), length(q - one) - 5.5 * smoothstep(0., .2, f), 12.);
  }
  if (is == 7) return pad(q - vec2(0., 14.), vec2(33., 30.), 13.); /* run: a terminal */
  if (is == 8) { /* web: a world that comes up over the edge, and something going round it */
    float a = uTime * 1.9; vec2 g = ring(q) - vec2(cos(a) * 41., -sin(a) * 11.);
    return melt(melt(length(q - vec2(0., 13.)) - 29., orbit(q), 5.), length(g) - 5., 5.);
  }
  if (is == 9) { /* team: it is three now */
    float d = 99.;
    for (int i = -1; i < 2; i++) d = melt(d, length(q - vec2(float(i) * 37., (i == 0 ? 1. : -1.) + hop(float(i)))) - (i == 0 ? 22. : 19.), 9.);
    return d;
  }
  if (is == 10) return melt(cone(q, 21., 41., 6., 13.5), length(q - vec2(0., 1.)) - 9.5, 9.); /* ask: !, with its dot in the box and a neck between them */
  if (is == 11) return melt(rod(q, vec2(-25., 23.), vec2(-6., 5.), 9.), rod(q, vec2(-6., 5.), vec2(23., 43.), 9.), 5.); /* done: a check */
  return length(q - vec2(0., -6.)) - 30.;
}
vec2 up(vec2 p) {
  vec2 q = vec2(p.x - uHead.x, uBox.y - p.y - uHead.y + 24.);
  q.x += q.y * uHead.z;
  return q;
}
/* What comes out of the box: its head, or what that is now. */
float top(vec2 p) {
  if (uFrom == 0 && uTo == 0) return head(p);
  vec2 q = up(p);
  float far = length(q - vec2(0., 20.)) - 66.;
  if (far > 34.) return far;
  float d = mix(uFrom == 0 ? head(p) : shape(uFrom, q), uTo == 0 ? head(p) : shape(uTo, q), uMorph);
  return mix(d, length(q - vec2(0., 10.)) - 24., uBall); /* Between two shapes it gathers itself. */
}
/* Lines in it, where one part is over another. */
float line(float d) { return 1. - smoothstep(.5, .5 + uPx, abs(d)); }
float lines(vec2 q) {
  if (uTo == 2) return max(line(leaf(q)), line(q.x) * step(q.y, 37.));
  if (uTo == 3) return line(length(q - vec2(0., 31.)) - 17.5);
  if (uTo == 4) { vec2 g = pencil(q); return max(line(g.y - 26. + 1.8 * cos(g.x * .67)), max(line(g.y - 60.), line(g.y - 65.))) * step(abs(g.x), 13.5); }
  if (uTo == 8 && ring(q).y < 0.) return line(orbit(q));
  return 0.;
}
float phones(vec2 p) {
  vec2 q = p - vec2(uHead.x, uBox.y + 30. - uHead.y);
  q.x -= q.y * uHead.z;
  q.y += uEyes.y;
  float loud = uVoice[0], r = mix(24., 38., uEar);
  float band = q.y < 0. ? abs(length(q) - r) - 2.8 : length(vec2(abs(q.x) - r, q.y)) - 2.8;
  vec2 cup = vec2(abs(q.x) - r + 2. - loud * 2., q.y + 2.);
  return min(band, slab(cup, vec2(6. + loud * 2.5, 12. + loud * 3.) * uEar + .01, 5.5 * uEar));
}
float whole(vec2 p) {
  float d = melt(body(p), max(top(p), p.y - uBox.y - uBox.w + 4.), 30. - uTight); /* A body can be lower than its head is tall. */
  if (uEar > .02) d = min(d, phones(p));
  if (uDrop.z > .1) d = melt(d, length((p - uDrop.xy) / vec2(1., uDrop.w)) - uDrop.z, 26.);
  return d;
}
/* A prompt, and where you would write. */
float prompt(vec2 q, float side) {
  return side < 0. ? max(abs(q.x + abs(q.y) * .95 - .45) - .33, abs(q.y) - .95) : max(max(abs(q.x) - .8, abs(q.y + .72) - .22), step(.55, fract(uTime * 1.1)));
}
float eye(vec2 q) {
  if (uFace == 1) return q.y > -.2 ? abs(length(q + vec2(0., .2)) - .72) - .24 : length(vec2(abs(q.x) - .72, q.y + .2)) - .24;
  if (uFace == 2) return 1.;
  if (uFace == 3) return max(min(abs(q.x - q.y), abs(q.x + q.y)) - .3, max(abs(q.x), abs(q.y)) - .8);
  return length(q / vec2(.64, max(.07, uOpen))) - 1.;
}

void main() {
  vec2 p = vec2(vAt.x * .5 + .5, .5 - vAt.y * .5) * uCanvas - vec2(${SIDE}., ${TOP}.);
  /* Deep in a large body it is one color, with only the rings going through. */
  if (p.y > uBox.y + 90. && slab(p - uBox.xy - uBox.zw * .5, uBox.zw * .5, uRound) < -50.) {
    gl_FragColor = vec4(clamp(uColor + ripple(p) * .035 * mix(1., -1., step(.5, dot(uColor, vec3(.3, .59, .11)))), 0., 1.), 1.);
    return;
  }
  vec2 e = vec2(.7, 0.);
  float d = whole(p);
  vec2 slope = vec2(whole(p + e.xy) - d, whole(p + e.yx) - d) / .7;
  float edge = d / max(.35, length(slope)); /* In pixels, also where the edge is stretched. */
  float there = 1. - smoothstep(-uPx * .5, uPx * .5, edge);
  float under = .17 * smoothstep(16., -8., whole(p - vec2(0., 5.)));
  if (there <= 0.) { gl_FragColor = vec4(0., 0., 0., under); return; }

  /* Round at the edge and flat in the middle, so the text lies on one color. */
  float in_ = clamp(-d / 17., 0., 1.);
  vec3 n = normalize(vec3(slope.x, -slope.y, 0.) * (1. - in_) + vec3(0., 0., sqrt(max(0., 1. - (1. - in_) * (1. - in_))) + .02));
  vec3 light = normalize(vec3(-.5, .85, .7));
  float bright = dot(uColor, vec3(.3, .59, .11));
  float flat_ = smoothstep(.05, .95, .5 + .5 * light.z), lit = smoothstep(.05, .95, .5 + .5 * dot(n, light));
  float low = mix(mix(.4, .74, bright), .9, uLine.a * bright);
  vec3 c = uColor * mix(low, 1.08, lit) / mix(low, 1.08, flat_);
  float shine = smoothstep(.74, .98, dot(reflect(vec3(0., 0., -1.), n), light)) * mix(.42, .5, bright);
  shine *= smoothstep(12., 24., length((p - vec2(uHead.x + uEyes.x, uBox.y + 21. - uHead.y - uEyes.y)) * vec2(.75, 1.))); /* Not across its face. */
  shine *= 1. - .65 * uEar * smoothstep(30., 60., abs(p.x - uHead.x));
  shine *= 1. - .6 * uLine.a; /* With an outline it is matte. */
  float rim = pow(1. - max(n.z, 0.), 2.6) * smoothstep(-.7, .6, n.y) * mix(.42, .1, bright);
  c += (shine + rim) * mix(vec3(1.), uColor, .15);
  /* A ring you can just see goes through it too. */
  c += ripple(p) * .035 * in_ * mix(1., -1., step(.5, bright));

  /* The color of what it has to say, from its top down into the box, and the lines in its shape. */
  float over = uBox.y - p.y, near_ = smoothstep(88., 58., abs(p.x - uHead.x));
  float tone = uTone.a * smoothstep(64., 34., abs(p.x - uHead.x)) * smoothstep(max(uHead.y - 46., -22.), uHead.y - 25., over);
  if (tone > 0.) c = mix(c, c * uTone.rgb / max(uColor, vec3(.12)), tone);
  if (uTo > 0) c = mix(c, uInk, .42 * lines(up(p)) * near_ * (uTo == 8 ? 1. : smoothstep(-3., 6., over)) * smoothstep(.75, 1., uMorph));

  /* The eyes. */
  vec2 f = p - vec2(uHead.x, uBox.y + 21. - uHead.y);
  f -= vec2(uEyes.x, -uEyes.y);
  if (uTo == 9 && uMorph > .5) { float i = clamp(floor(f.x / 37. + .5), -1., 1.); f.x -= i * 37.; f.y += hop(i) - (i == 0. ? 0. : 2.); }
  f.x -= f.y * uHead.z; f.y = -f.y;
  float side = f.x < uLook.x * 5.2 ? -1. : 1.; f.x -= side * 9.6;
  f.x -= side * uEyes.z;
  f -= uLook * vec2(5.2, 3.6);
  float size = uFace == 1 ? 7.4 : uFace == 3 ? 7. : 8.2;
  size += uEyes.w;
  vec3 ink = mix(uInk, uColor, tone);
  c = mix(ink, c, smoothstep(-uPx * .5, uPx * .5, (uFace == 4 ? prompt(f / size, side) : eye(f / size)) * size * .7));
  float small = 1. + uEyes.w / 8.2;
  if (uFace == 0 && uOpen > .4) c = mix(mix(uColor, uTone.rgb, tone), c, smoothstep(-uPx * .5, uPx * .5, length(f - uLook * vec2(1.9, 3.4) - vec2(-.6, 1.) * small) - 2. * small));

  c = mix(c, uLine.rgb, uLine.a * smoothstep(-1.2 - uPx * .5, -1.2 + uPx * .5, edge));
  c = clamp(c, 0., 1.);
  gl_FragColor = vec4(c * there, there + under * (1. - there));
}`;

/** What three.js calls these. */
const RGBA = 1023;
const FLOAT = 1015;
/** In place of a character, for the round head. */
const nothing = new DataTexture(new Float32Array(4), 1, 1, RGBA, FLOAT);
nothing.needsUpdate = true;

let renderer;
let scene;
let camera;
let set;

function start() {
  renderer = new WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0, 0);
  camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene = new Scene();
  set = {
    uPx: 1, uTime: 0, uRound: 22, uOpen: 1, uEar: 0, uWork: 0, uLive: 1, uFace: 0, uFrom: 0, uTo: 0, uWas: null, uWho: null, uIs: new Vector2(), uSink: new Vector2(), uMeet: 1, uMorph: 1, uBall: 0, uTight: 0, uEyes: new Vector4(), uTone: new Vector4(), uVoice: Array(VOICE).fill(0),
    uCanvas: new Vector2(), uLook: new Vector2(), uPuff: new Vector2(), uColor: new Vector3(), uInk: new Vector3(),
    uBox: new Vector4(), uHead: new Vector4(), uDrop: new Vector4(), uLine: new Vector4(), uHits: Array.from({ length: HITS }, () => new Vector4()),
  };
  for (const name in set) set[name] = { value: set[name] };
  const material = new ShaderMaterial({
    uniforms: set,
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: shader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  scene.add(new Mesh(new PlaneGeometry(2, 2), material));
}

const rgba = (text) => {
  const all = (text.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number);
  const by = text.startsWith("color(") ? 1 : 255;
  return [all[0] / by, all[1] / by, all[2] / by, all[3] ?? 1];
};
const between = (least, value, most) => max(least, min(value, most));
const still = matchMedia("(prefers-reduced-motion: reduce)");

/** Goes to a value like something soft: past it, and back. */
class Spring {
  constructor(at, stiff = 170, slow = 17) {
    Object.assign(this, { at, stiff, slow, speed: 0 });
  }
  to(want, dt) {
    if (still.matches) return (this.at = want);
    for (let left = dt; left > 0; left -= 0.008) {
      const step = min(left, 0.008);
      this.speed += ((want - this.at) * this.stiff - this.speed * this.slow) * step;
      this.at += this.speed * step;
    }
    return this.at;
  }
}

/** How far every point is from a shape: under 0 inside it. `ink` is how much of each point it covers. */
function distances(ink) {
  const far = (inside) => {
    const out = new Float64Array(FINE * FINE);
    for (let i = 0; i < out.length; i++) {
      const cover = inside ? 1 - ink[i] : ink[i];
      out[i] = cover <= 0 ? 1e9 : max(0, 0.5 - cover) ** 2;
    }
    const line = new Float64Array(FINE);
    const at = new Int32Array(FINE);
    const from = new Float64Array(FINE + 1);
    const along = (start, step) => {
      for (let i = 0; i < FINE; i++) line[i] = out[start + i * step];
      let k = 0;
      at[0] = 0;
      from[0] = -Infinity;
      from[1] = Infinity;
      for (let i = 1; i < FINE; i++) {
        let cross;
        while ((cross = (line[i] + i * i - line[at[k]] - at[k] ** 2) / (2 * (i - at[k]))) <= from[k]) k--;
        at[++k] = i;
        from[k] = cross;
        from[k + 1] = Infinity;
      }
      k = 0;
      for (let i = 0; i < FINE; i++) {
        while (from[k + 1] < i) k++;
        out[start + i * step] = (i - at[k]) ** 2 + line[at[k]];
      }
    };
    for (let i = 0; i < FINE; i++) along(i, FINE);
    for (let i = 0; i < FINE; i++) along(i * FINE, 1);
    return out;
  };
  const [out, in_] = [far(false), far(true)];
  let all = Float32Array.from(out, (one, i) => (min(400, Math.sqrt(one)) - min(400, Math.sqrt(in_[i]))) * (AREA / FINE));
  // A little softer than it was drawn, as everything on the box is.
  for (let turn = 0; turn < 3; turn++)
    all = all.map((one, i) => {
      const [x, y] = [i % FINE, Math.floor(i / FINE)];
      if (!x || !y || x === FINE - 1 || y === FINE - 1) return one;
      return (4 * one + 2 * (all[i - 1] + all[i + 1] + all[i - FINE] + all[i + FINE]) + all[i - FINE - 1] + all[i - FINE + 1] + all[i + FINE - 1] + all[i + FINE + 1]) / 16;
    });
  return all;
}

/** The head for the character that is in the box now. */
function headIn(el) {
  const face = el.querySelector(":scope > .face");
  if (!face || !el.dataset.agent) return ROUND;
  // The box says whose it is, and the shape the person picked for it.
  for (const key of ["agent", "body", "top"]) {
    if (el.dataset[key]) face.dataset[key] = el.dataset[key];
    else delete face.dataset[key];
  }
  const key = [el.dataset.agent, el.dataset.body, el.dataset.top].join();
  if (heads.has(key)) return heads.get(key);
  const [body, top, look] = ["body", "top", "look"].map((part) => {
    const { d, transform } = getComputedStyle(face.querySelector(`.face-${part}`));
    return { path: /"(.*)"/.exec(d)?.[1] ?? "", move: new DOMMatrix(transform === "none" ? "" : transform) };
  });
  const eye = look.move.transformPoint({ x: 8, y: 7.4 });
  // Eyes that are low on it would be over the text, so all of it comes up.
  const lift = max(0, (eye.y - 9.6) * UNIT);
  const up = (FOOT - eye.y) * UNIT - 9 + lift;
  const pen = Object.assign(document.createElement("canvas"), { width: FINE, height: FINE }).getContext("2d", { willReadFrequently: true });
  const parts = [body, top].map(({ path, move }) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, FINE, FINE);
    const by = FINE / AREA;
    pen.setTransform(new DOMMatrix([by, 0, 0, by, -LEFT * by, -HIGH * by]).multiply(new DOMMatrix([UNIT, 0, 0, UNIT, -8 * UNIT, -FOOT * UNIT - lift])).multiply(move));
    pen.fill(new Path2D(path));
    const { data } = pen.getImageData(0, 0, FINE, FINE);
    return distances(Float32Array.from({ length: FINE * FINE }, (_, i) => data[i * 4 + 3] / 255));
  });
  const both = new Float32Array(FINE * FINE * 4);
  for (let i = 0; i < FINE * FINE; i++) both.set([parts[0][i], parts[1][i], 0, 1], i * 4);
  const map = new DataTexture(both, FINE, FINE, RGBA, FLOAT);
  map.needsUpdate = true;
  const less = look.move.a;
  const head = { is: 1, tight: 17, eyes: [up, 9.6 * (less - 1), 8.2 * (less - 1)], sink: between(0, up + 1, 20), map };
  heads.set(key, head);
  return head;
}

const all = new Map();

function find() {
  for (const el of document.querySelectorAll(".alive, .perch, .jump"))
    if (!all.has(el)) {
      el.feel ??= {};
      all.set(el, {
        canvas: el.querySelector(":scope > canvas"), middle: el.matches(".perch"), down: el.matches(".jump"), own: all.size * 1.9, was: null, since: 0, voice: Array(VOICE).fill(0), heard: 0, last: 0, busyFor: 0, from: null, to: null, who: null, whoWas: null, metAt: -9, before: -9, morphAt: -9, dripped: 0, tone: new Spring(0, 120, 20), toned: [0, 0, 0],
        x: new Spring(el.matches(".perch") ? 0 : 62, 90, 15), rise: new Spring(20, 210, 15), tall: new Spring(el.offsetHeight, 260, 21), open: new Spring(1, 260, 24), ear: new Spring(0, 200, 17), lean: new Spring(0, 120, 14),
        work: new Spring(0, 60, 15), lookX: new Spring(0, 220, 26), lookY: new Spring(0, 220, 26), wide: new Spring(0, 240, 11), high: new Spring(0, 240, 11),
      });
    }
  for (const el of all.keys()) if (!el.isConnected) all.delete(el);
}

function draw(el, it, now) {
  const { feel } = el;
  const box = el.getBoundingClientRect();
  const size = Number(el.dataset.size) || 1;
  const w = el.offsetWidth / size;
  const h = el.offsetHeight / size;
  // A chat that is closed still has a size.
  if (!w || !el.checkVisibility({ visibilityProperty: true }) || box.bottom < -40 || box.top > innerHeight + TOP) return;
  const scale = min(3, (box.width / w) * (devicePixelRatio || 1));
  const width = Math.round((w + SIDE * 2) * scale);
  const height = Math.round((h + TOP + BOTTOM) * scale);
  const { canvas } = it;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const dt = min(0.05, now - it.last);
  it.last = now;
  const live = still.matches ? 0 : 1;
  // It was just opened, so its head comes up from inside.
  if (feel.rises) {
    Object.assign(it.rise, { at: MOODS.away.rise, speed: 0 });
    it.since = now;
    feel.rises = false;
  }

  // Its mood is what it was told, or what you do.
  const typed = now - (feel.typedAt ?? -99);
  const told = feel.awake && el.dataset.is === "sleep" ? "ready" : (el.dataset.is ?? "rest");
  // Its face is somewhere else, such as on the box in its chat.
  let mood = feel.away ? "away" : MOODS[told] ? told : "rest";
  if (feel.away) feel.typedAt = undefined;
  else if (mood === "rest") {
    if (typed < 0.9) mood = "type";
    else if (feel.focus) mood = "ready";
    else if (now - max(feel.typedAt ?? 0, feel.pointerAt ?? 0, it.since) > 25) mood = "sleep";
  } else if (typed < 0.9 && mood !== "listen" && mood !== "finish") mood = "type";
  if (mood !== it.was) {
    // Waking and settling aren't news, so the time to fall asleep goes on.
    if (mood !== "sleep" && it.was !== "sleep") it.since = now;
    it.moodAt = now;
    it.was = mood;
  }
  const is = MOODS[mood];
  const spent = now - it.moodAt;

  const [cx] = feel.caret ?? [54, 30];
  // On a panel it stays in the middle, and only leans to the text. Its face has to clear the words under it.
  const x = it.middle ? w / 2 + it.x.to((cx - w / 2) * is.follow * 0.3, dt) : it.x.to(between(48, 62 + (cx - 62) * is.follow, max(48, w - 48)), dt);
  const hop = mood === "ask" ? 9 * max(0, sin(spent * 6)) * (spent % 2.6 < 1.05 ? 1 : 0) : mood === "done" ? 14 * abs(sin(spent * 7)) * exp(-spent * 2.2) : 0;
  const sent = now - (feel.sentAt ?? -99);
  // It gulps: down, then up as the message leaves.
  const gulp = sent < 0.6 ? -13 * sin(min(1, sent / 0.28) * PI) : 0;
  const breath = live * sin(now * 1.5 + it.own);
  // The box is under the edge of the screen, and its whole face over it.
  const rise = it.rise.to(is.rise + (feel.tucked ? 16 : 0) + (it.middle && mood !== "sleep" ? (mood === "failed" ? 15 : 6) : 0) + (live && mood === "listen" ? 5 * it.voice[0] : 0) + gulp, dt) + breath * 0.9 + hop * live;

  // How loud it is, a step at a time, so it can run along the edge.
  if (now - it.heard > 0.045) {
    it.heard = now;
    const speech = sin(now * 1.6 + it.own) + sin(now * 0.63) > -0.7 ? 0.12 + 0.88 * abs(sin(now * 9.3) * sin(now * 4.1)) : 0;
    const loud = mood === "listen" && live ? (feel.loud ?? speech) : 0;
    it.voice.unshift(it.voice[0] * 0.45 + loud * 0.55); // Even enough to be one wave.
    it.voice.pop();
  }

  // What its head is now. A panel's stays round when it has something to say, since there is no room over it.
  const wants = (mood === "ask" || (mood === "done" && spent < 1.5)) && !it.middle ? mood : SHAPES[mood] && mood !== "ask" && mood !== "done" ? mood : null;
  // A quick step still stays long enough to be seen, unless there is something to say.
  const least = it.to && /^(think|read|search|draw|layout|paint|run|web|team)$/.test(wants) ? 0.95 : FLOW;
  if (wants !== it.to && now - it.morphAt >= least) Object.assign(it, { from: it.to, to: wants, before: it.morphAt, morphAt: now });
  const gone = still.matches ? 1 : between(0, (now - it.morphAt) / FLOW, 1);
  const morph = gone * gone * (3 - 2 * gone);
  const shape = SHAPES[morph < 0.5 ? it.from : it.to];
  const looks = SHAPES[it.to]?.move((now - it.morphAt) * live).look;
  // It goes from where the last one was.
  const [was, will] = [[it.from, it.before], [it.to, it.morphAt]].map(([name, at]) => ({ x: 0, y: 0, lean: 0, ...SHAPES[name]?.move((now - at) * live) }));
  const moved = (way) => was[way] + (will[way] - was[way]) * morph;
  // Whose head it is. When it is another agent's from now on, one melts into the other.
  const its = headIn(el);
  if (its !== it.who) Object.assign(it, { whoWas: it.who ?? its, who: its, metAt: it.who ? now : -9 });
  const { whoWas: before, who } = it;
  const met = still.matches ? 1 : between(0, (now - it.metAt) / FLOW, 1);
  const meet = met * met * (3 - 2 * met);
  // From its own eyes: over, up, further apart and larger.
  const eyesOf = (name) => {
    const { eyes, face } = SHAPES[name] ?? {};
    return eyes ? [eyes[0], eyes[1] - 3, eyes[2] - 9.6, eyes[3] - (face === 1 ? 7.4 : 8.2)] : [0, ...before.eyes.map((was, i) => was + (who.eyes[i] - was) * meet)];
  };
  const eyes = eyesOf(it.from).map((was, i) => was + (eyesOf(it.to)[i] - was) * morph);
  eyes[1] -= (before.sink + (who.sink - before.sink) * meet) * between(0, it.ear.at, 1) * (it.to ? 0 : 1);
  // Each drop of paint makes a ring in the box.
  const drip = Math.floor((now + it.own) * 0.8 + 0.08); // When the drop is back at the edge.
  if (it.to === "paint" && gone === 1 && drip !== it.dripped && live) (feel.hits ??= []).push({ x: x + 28, y: 4, at: now, push: 0.9 });
  it.dripped = drip;

  // Where it looks: at the text, at the pointer, up at the chat, or around.
  let look = [0.55 * sin(now * 0.7 + it.own), 0.25 * sin(now * 0.43)];
  const near = feel.pointer && now - feel.pointerAt < 2.5;
  if (mood === "type" || (mood === "ready" && !near)) look = [between(-1, (cx - x) / 90, 1), -0.75];
  else if (mood === "listen") look = [0.3 * sin(now * 0.9), it.voice[0] + it.voice[3] > 0.25 ? -0.6 : 0.35];
  else if (mood === "finish") look = [((now * 1.4) % 1) * 2 - 1, -0.8];
  else if (mood === "work") look = [0.7 * sin(now * 0.9), 0.9];
  else if (mood === "ask" || mood === "done" || mood === "failed") look = [0, 0.1];
  else if (near) look = [between(-1, (feel.pointer[0] - x) / 130, 1), between(-1, -(feel.pointer[1] + rise) / 110, 1)];
  if (looks) look = looks;
  if (sent < 0.9) look = [0.8, 0.9];
  const lookX = it.lookX.to(live * look[0], dt);
  const lookY = it.lookY.to(live * look[1], dt);

  const wink = (now + it.own * 3) % 4.3;
  const fast = min(0.2, (feel.pace ?? 0) * 0.02);
  const open = it.open.to(is.open + (mood === "type" ? fast : 0), dt) * (live && wink < 0.15 && !is.face && !shape?.face ? 1 - sin((wink / 0.15) * PI) : 1);

  // A new line pushes its top edge up, and it lands after the text has.
  const tall = it.middle || it.down ? h : it.tall.to(h, dt);
  if (feel.push) {
    it.wide.speed += feel.push[0];
    it.high.speed += feel.push[1];
    feel.push = null;
  }

  const less = 1 + eyes[3] / 8.2;
  const closed = gone < 1 && it.from !== it.to ? 1 - 0.9 * sin(gone * PI) : 1; // It blinks as it changes.
  set.uTime.value = now * live + it.own;
  set.uPx.value = 1 / scale;
  set.uLive.value = live * (mood === "sleep" ? 1.5 : 1);
  set.uCanvas.value.set(width / scale, height / scale);
  set.uBox.value.set(0, h - tall, w, tall);
  set.uRound.value = 22;
  set.uPuff.value.set(between(-6, it.wide.to(0, dt), 8), between(-5, it.high.to(0, dt), 7));
  const lean = between(-0.35, it.x.speed * -0.0011, 0.35) + it.lean.to(is.lean ?? 0, dt) + moved("lean") + (mood === "listen" ? 0.09 * sin(now * 1.1) * live : 0);
  set.uHead.value.set(x + moved("x"), rise + moved("y"), lean, 1 + min(0.14, abs(it.x.speed) * 0.0005) - between(-0.12, it.rise.speed * 0.0007, 0.12));
  set.uLook.value.set(lookX * less, lookY * less);
  set.uOpen.value = open * closed;
  set.uFace.value = shape ? (shape.face ?? 0) : (is.face ?? 0);
  set.uFrom.value = SHAPES[it.from]?.id ?? 0;
  set.uTo.value = SHAPES[it.to]?.id ?? 0;
  set.uWas.value = before.map ?? nothing;
  set.uWho.value = who.map ?? nothing;
  set.uIs.value.set(before.is, who.is);
  set.uSink.value.set(before.sink, who.sink);
  set.uMeet.value = meet;
  set.uMorph.value = morph;
  set.uBall.value = gone < 1 ? 0.75 * sin(gone * PI) : 0;
  // It flows into the box as the head does, a little tighter, so its shape can still be read.
  const tight = (name) => (name ? (SHAPES[name].tight ?? 5) : before.tight + (who.tight - before.tight) * meet);
  set.uTight.value = tight(it.from) * (1 - morph) + tight(it.to) * morph;
  set.uEyes.value.set(eyes[0] - eyes[1] * lean, eyes[1], eyes[2], eyes[3]); // Its eyes lean with it.
  set.uEar.value = between(0, it.ear.to(is.ear ?? 0, dt), 1.15);
  set.uWork.value = live * it.work.to(is.work ?? 0, dt);
  set.uVoice.value = it.voice;
  const hits = (feel.hits ??= []);
  while (hits.length > HITS || (hits.length && now - hits[0].at > 1.1)) hits.shift();
  set.uHits.value.forEach((hit, i) => (hits[i] && live ? hit.set(hits[i].x, hits[i].y, now - hits[i].at, hits[i].push) : hit.set(0, 0, 0, 0)));

  // What you sent goes up as a drop of it, from over the button.
  const go = (sent - 0.16) / 0.5;
  if (live && go > 0 && go < 1) {
    const up = go * go * (3 - 2 * go);
    set.uDrop.value.set(w - 46, h - tall + 14 - 104 * up, 15 * (1 - 0.75 * go * go), 1 + 0.5 * sin(go * PI));
  } else set.uDrop.value.set(0, 0, 0, 1);

  const style = getComputedStyle(canvas);
  set.uColor.value.set(...rgba(style.color).slice(0, 3));
  set.uInk.value.set(...rgba(style.caretColor).slice(0, 3));
  set.uLine.value.set(...rgba(style.outlineColor));
  // The column rule is what it has to say, when there is one.
  const says = style.columnRuleStyle === "solid";
  if (says) it.toned = rgba(style.columnRuleColor).slice(0, 3);
  set.uTone.value.set(...it.toned, between(0, it.tone.to(says ? 1 : 0, dt), 1));

  const sheet = renderer.domElement;
  if (sheet.width < width || sheet.height < height) renderer.setSize(max(sheet.width, width), max(sheet.height, height), false);
  renderer.setViewport(0, 0, width, height);
  renderer.setScissor(0, 0, width, height);
  renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(scene, camera);
  const flat = canvas.getContext("2d");
  flat.clearRect(0, 0, width, height);
  flat.drawImage(sheet, 0, sheet.height - height, width, height, 0, 0, width, height);
}

function frame() {
  find();
  for (const [el, it] of all) draw(el, it, performance.now() / 1000);
  requestAnimationFrame(frame);
}

try {
  start();
  requestAnimationFrame(frame);
} catch {
  // Without WebGL it is a plain box.
  document.documentElement.classList.add("no-body");
}
