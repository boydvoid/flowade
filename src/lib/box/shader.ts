// The message box's body and head as one soft shape (design/three/box.js). In CSS pixels, y down.

/** Room around the box for what sticks out of it: left and right, top, bottom. */
export const SIDE = 28;
export const TOP = 130;
export const BOTTOM = 28;
/** The keys it shows at once, and the steps of loudness along its edge. */
export const HITS = 6;
export const VOICE = 40;
/** The part of a character that is measured (./heads.ts): from the middle of its head, how large, and in how many steps. */
export const [LEFT, HIGH, AREA, FINE] = [-40, -58, 80, 160] as const;

export const shader = /* glsl */ `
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
uniform float uReach, uDeep; /* How far what it draws can be from its plain box, and how deep in that box it is flat. */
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

/* Whether nothing can be drawn here, from plain shapes around all there is. */
bool nothing(vec2 p, float d) {
  if (d < uReach) return false;
  if (uFrom == 0 && uTo == 0 ? head(p) < uReach : length(up(p) - vec2(0., 20.)) - 66. < max(uReach, 34.)) return false;
  if (uEar > .02 && length(p - vec2(uHead.x, uBox.y + 30. - uHead.y)) < 70. + uReach) return false;
  return uDrop.z <= .1 || length((p - uDrop.xy) / vec2(1., uDrop.w)) - uDrop.z > uReach;
}

void main() {
  vec2 p = vec2(vAt.x * .5 + .5, .5 - vAt.y * .5) * uCanvas - vec2(${SIDE}., ${TOP}.);
  vec2 half_ = uBox.zw * .5;
  float plain = slab(p - uBox.xy - half_, half_ + uPuff, min(uRound, half_.y + uPuff.y));
  if (nothing(p, plain)) { gl_FragColor = vec4(0.); return; }
  /* Deep in it, away from its face, it is one color, with only the rings going through. */
  if (plain < -uDeep && (abs(p.x - uHead.x) > 110. || p.y > uBox.y + 90.)) {
    gl_FragColor = vec4(clamp(uColor + ripple(p) * .035 * mix(1., -1., step(.5, dot(uColor, vec3(.3, .59, .11)))), 0., 1.), 1.);
    return;
  }
  vec2 e = vec2(.7, 0.);
  float d = whole(p);
  /* Its slope only counts near the edge, and its shadow only outside of it. */
  vec2 slope = vec2(0., 1.);
  if (d > -18. && d < 24.) slope = vec2(whole(p + e.xy) - d, whole(p + e.yx) - d) / .7;
  float edge = d / max(.35, length(slope)); /* In pixels, also where the edge is stretched. */
  float there = 1. - smoothstep(-uPx * .5, uPx * .5, edge);
  float under = there < 1. ? .17 * smoothstep(16., -8., whole(p - vec2(0., 5.))) : 0.;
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
