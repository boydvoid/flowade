// Every shape as a distance from its surface, so any of them can melt into any other. The order
// of the numbers in shape() is the order of SHAPES. The eyes are painted on whatever is in front.
export const shader = /* glsl */ `
precision highp float;
uniform float uTime, uMorph, uLoose, uBall, uPixel, uBlink, uCursor, uZoom;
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
