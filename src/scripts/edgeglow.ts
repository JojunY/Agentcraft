// Screen-edge light modelled on Apple Intelligence.
// Recipe (from the widely used SwiftUI recreations): seven fixed colours
// (#BC82F3 #F5B9EA #8D9FFF #AA6EEE #FF6778 #FFBA71 #C686FF) laid on an angular
// gradient whose stops are re-randomised every 0.25–0.4 s and eased over 0.5–0.8 s,
// drawn as a sharp stroke plus a blurred stroke, with a soft bloom behind.
// Colours are not rotated: they shuffle, which is what keeps it from reading as
// marquee lights. Each layer has its own clock, so they never move in step.
// Agent states ride on top: context widens the light a little, a failed test
// pulls the palette toward red, a pass gives one bright pulse.

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PALETTE = ['#BC82F3', '#F5B9EA', '#8D9FFF', '#AA6EEE', '#FF6778', '#FFBA71', '#C686FF'].map(hex);
const RED = ['#FF6778', '#FF3B30', '#FF6778', '#FF9F7A', '#FF3B6B', '#FF8A4C', '#FF5A5F'].map(hex);

interface Stop { p: number; c: RGB }
interface Layer { from: Stop[]; to: Stop[]; t: number; every: number; dur: number; next: number }

const randomStops = (): Stop[] =>
  PALETTE.map((c) => ({ p: Math.random(), c })).sort((a, b) => a.p - b.p);

const FS = `precision mediump float;
uniform vec2 r;uniform float k;uniform float R;uniform float wmul;uniform float alpha;uniform sampler2D grad;
float stroke(float d,float w,float b){return b<.5?1.-smoothstep(w-.8,w+.8,d):1.-smoothstep(w-b,w+b,d);}
void main(){
  vec2 p=gl_FragCoord.xy/k;vec2 c=r/k*.5;
  vec2 q=abs(p-c)-(c-R);
  float d=max(0.,-(length(max(q,0.))+min(max(q.x,q.y),0.)-R));
  if(d>70.*wmul)discard;
  float u=atan(p.y-c.y,p.x-c.x)/6.2831853+.5;
  vec3 c0=texture2D(grad,vec2(u,.125)).rgb;
  vec3 c1=texture2D(grad,vec2(u,.375)).rgb;
  vec3 c2=texture2D(grad,vec2(u,.625)).rgb;
  float a3=stroke(d,4.*wmul,38.*wmul)*.30;
  float a2=stroke(d,15.*wmul,15.*wmul)*.55;
  float a1=stroke(d,7.*wmul,4.*wmul)*.85;
  float a0=stroke(d,5.*wmul,0.);
  vec3 col=vec3(0.);float A=0.;
  col=c2*a3+col*(1.-a3);A=a3+A*(1.-a3);
  col=c2*a2+col*(1.-a2);A=a2+A*(1.-a2);
  col=c1*a1+col*(1.-a1);A=a1+A*(1.-a1);
  col=c0*a0+col*(1.-a0);A=a0+A*(1.-a0);
  if(A*alpha<.004)discard;
  gl_FragColor=vec4(col/max(A,.0001),A*alpha);
}`;

export interface EdgeGlow {
  show(on: boolean): void;
  role(who: string): void;
  context(totalK: number): void;
  flash(kind: 'fail' | 'pass'): void;
}

export function createEdgeGlow(canvas: HTMLCanvasElement): EdgeGlow | null {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
  if (!gl) return null;
  const mk = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // a 256 x 4 strip holds one gradient row per layer, rebuilt each frame from the stops
  const W = 256, ROWS = 4;
  const pix = new Uint8Array(W * ROWS * 4);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = { r: U('r'), k: U('k'), R: U('R'), wmul: U('wmul'), alpha: U('alpha'), grad: U('grad') };
  gl.uniform1i(u.grad, 0);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = 1, R = 16, scale = 1;
  const size = () => {
    k = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(window.innerWidth * k);
    canvas.height = Math.round(window.innerHeight * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const phone = window.innerWidth < 700;
    R = phone ? 44 : 14; // follow a phone's rounded screen corners
    scale = phone ? 1 : Math.min(1.5, window.innerWidth / 900);
  };
  size();
  window.addEventListener('resize', size);

  // sharp stroke, blurred stroke, bloom: each shuffles on its own clock
  const layers: Layer[] = [
    { every: 0.25, dur: 0.5 }, { every: 0.3, dur: 0.6 }, { every: 0.4, dur: 0.8 },
  ].map((l) => ({ ...l, from: randomStops(), to: randomStops(), t: 0, next: 0 }));

  const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const current = (L: Layer): Stop[] => {
    const e = ease(Math.min(1, L.t / L.dur));
    return L.from.map((s, i) => ({
      p: s.p + (L.to[i].p - s.p) * e,
      c: [0, 1, 2].map((j) => s.c[j] + (L.to[i].c[j] - s.c[j]) * e) as RGB,
    }));
  };
  // colour at x along a sorted stop list, wrapping the last stop round to the first
  const sample = (st: Stop[], x: number, out: number[]) => {
    const n = st.length;
    let i = 0;
    while (i < n && st[i].p <= x) i++;
    const a = st[(i - 1 + n) % n], b = st[i % n];
    const pa = i === 0 ? a.p - 1 : a.p;
    const pb = i === n ? b.p + 1 : b.p;
    const f = pb - pa > 1e-4 ? (x - pa) / (pb - pa) : 0;
    for (let j = 0; j < 3; j++) out[j] = a.c[j] + (b.c[j] - a.c[j]) * f;
  };

  let alpha = 0, alphaT = 0, widthT = 1, width = 1, pulse = 0, red = 0, redT = 0;
  let raf = 0, last = performance.now();
  const tmp = [0, 0, 0];

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // quick in (~0.15 s), quicker out (~0.1 s)
    alpha += (alphaT - alpha) * (reduce ? 1 : 1 - Math.pow(alphaT > alpha ? 1e-9 : 1e-13, dt));
    width += (widthT - width) * (1 - Math.pow(0.02, dt));
    pulse = Math.max(0, pulse - dt * 1.6);
    redT = Math.max(0, redT - dt * 0.7);
    red += (Math.min(1, redT) - red) * (1 - Math.pow(0.001, dt));
    if (!reduce) {
      for (const L of layers) {
        L.t += dt; L.next -= dt;
        if (L.next <= 0) { L.from = current(L); L.to = randomStops(); L.t = 0; L.next = L.every; }
      }
    }
    for (let row = 0; row < ROWS; row++) {
      const st = current(layers[Math.min(row, layers.length - 1)]);
      for (let x = 0; x < W; x++) {
        sample(st, x / W, tmp);
        const o = (row * W + x) * 4;
        const rc = RED[Math.floor((x / W) * RED.length)];
        for (let j = 0; j < 3; j++) pix[o + j] = tmp[j] + (rc[j] - tmp[j]) * red * 0.85;
        pix[o + 3] = 255;
      }
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, pix);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.r, canvas.width, canvas.height);
    gl.uniform1f(u.k, k);
    gl.uniform1f(u.R, R);
    gl.uniform1f(u.wmul, scale * width * (1 + pulse * 0.9));
    gl.uniform1f(u.alpha, Math.min(1, alpha));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const busy = alphaT > 0 || alpha > 0.004;
    if (busy && !document.hidden) raf = requestAnimationFrame(frame);
    else if (!busy) { alpha = 0; gl.clear(gl.COLOR_BUFFER_BIT); }
  };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', kick);

  return {
    show(on) {
      if (on === alphaT > 0) return;
      alphaT = on ? 1 : 0;
      if (on && alpha < 0.05) pulse = 0.8; // arrives with a small bloom, like Siri waking
      kick();
    },
    role(who) { if (who !== 'fail') redT = Math.min(redT, 0.6); kick(); },
    context(total) { widthT = 1 + (total / 200) * 0.9; kick(); },
    flash(kind) {
      if (kind === 'fail') redT = 1.8;
      pulse = kind === 'pass' ? 1 : 0.6;
      kick();
    },
  };
}
