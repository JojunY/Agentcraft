// Edge light in the manner of Apple Intelligence: a soft band of colour that
// enters from the bottom edge, runs up both sides and breathes, never a ring
// chasing itself. The band carries the site's silk flowing inside it, and its
// hue leans toward whoever is acting. Failure and success send a ripple inward.

type RGB = [number, number, number];
const ROLE: Record<string, [RGB, RGB]> = {
  you: [[1, 0.94, 0.88], [1, 0.6, 0.4]],
  model: [[0.78, 0.66, 1], [0.45, 0.4, 1]],
  tool: [[1, 0.55, 0.3], [1, 0.35, 0.45]],
  fail: [[1, 0.33, 0.3], [0.8, 0.1, 0.2]],
  pass: [[0.66, 0.92, 0.74], [0.4, 0.85, 0.9]],
  verify: [[0.66, 0.92, 0.74], [0.4, 0.85, 0.9]],
  '': [[0.74, 0.51, 0.95], [1, 0.73, 0.44]],
};

const FS = `precision mediump float;
uniform vec2 r;uniform float t;uniform float k;
uniform vec3 c1;uniform vec3 c2;uniform float th;uniform float alpha;uniform float intro;
uniform float wave;uniform vec3 wcol;
float hash(float n){return fract(sin(n)*43758.5453);}
float noise(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
vec3 spectrum(float u){
  vec3 a=vec3(.74,.51,.95),b=vec3(.96,.73,.92),c=vec3(.55,.62,1.),d=vec3(1.,.40,.47),e=vec3(1.,.73,.44);
  u=fract(u)*5.;
  if(u<1.)return mix(a,b,u);if(u<2.)return mix(b,c,u-1.);if(u<3.)return mix(c,d,u-2.);if(u<4.)return mix(d,e,u-3.);return mix(e,a,u-4.);
}
void main(){
  vec2 p=gl_FragCoord.xy/k;vec2 S=r/k;vec2 c=S*.5;float R=22.;
  vec2 q=abs(p-c)-(c-R);
  float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-R;
  float d=max(0.,-sd);
  float a=atan(p.y-c.y,p.x-c.x);
  float u=a/6.2831853+.5;
  float fromBottom=abs(mod(a+4.712389,6.2831853)-3.1415926)/3.1415926;
  float reveal=smoothstep(fromBottom-.18,fromBottom+.02,intro*1.2);
  float w=th*(.5+.65*noise(u*9.+t*.35)+.3*sin(u*18.85-t*.9));
  w=max(w,3.);
  float glow=exp(-d/w);
  float core=exp(-d/(w*.14))*.6;
  vec2 f=vec2(u*14.,d/w*1.2);
  for(int i=1;i<4;i++){float fi=float(i);f.x+=.4/fi*sin(fi*1.7*f.y+t*.6+fi);f.y+=.35/fi*cos(fi*1.3*f.x-t*.5);}
  float v=.5+.5*sin(f.x+f.y);
  vec3 role=mix(c1,c2,v);
  vec3 col=mix(spectrum(u+t*.03+v*.15),role,.6);
  col+=core*.35;
  float A=(glow*.85+core)*reveal;
  if(wave>=0.){
    float D=wave*150.;
    float fade=(1.-wave)*(1.-wave);
    float rip=exp(-abs(d-D)/(34.+wave*40.))*fade*.75;
    col=mix(col,wcol,clamp(rip*1.4+.7*fade*glow,0.,1.));
    A=max(A,rip*.7);
  }
  A*=alpha;
  if(A<.004)discard;
  gl_FragColor=vec4(col,A);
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
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = { r: U('r'), t: U('t'), k: U('k'), c1: U('c1'), c2: U('c2'), th: U('th'), alpha: U('alpha'), intro: U('intro'), wave: U('wave'), wcol: U('wcol') };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = 1;
  const size = () => {
    k = 0.5 * Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * k);
    canvas.height = Math.round(window.innerHeight * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  size();
  window.addEventListener('resize', size);

  const c1: RGB = [...ROLE[''][0]] as RGB, c2: RGB = [...ROLE[''][1]] as RGB;
  let t1: RGB = ROLE[''][0], t2: RGB = ROLE[''][1];
  let th = 16, thT = 16, alpha = 0, alphaT = 0, intro = 0;
  let wave = -1, wcol: RGB = [1, 0.3, 0.3];
  let raf = 0, last = performance.now(), clock = 0;

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += reduce ? 0 : dt;
    const e = reduce ? 1 : 1 - Math.pow(0.02, dt);
    for (let i = 0; i < 3; i++) { c1[i] += (t1[i] - c1[i]) * e; c2[i] += (t2[i] - c2[i]) * e; }
    th += (thT - th) * e;
    alpha += (alphaT - alpha) * (reduce ? 1 : 1 - Math.pow(0.05, dt));
    if (alphaT > 0) intro = reduce ? 1 : Math.min(1, intro + dt / 1.1);
    if (wave >= 0) { wave += dt / 1.1; if (wave >= 1) wave = -1; }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.r, canvas.width, canvas.height);
    gl.uniform1f(u.t, clock);
    gl.uniform1f(u.k, k);
    gl.uniform3fv(u.c1, c1);
    gl.uniform3fv(u.c2, c2);
    gl.uniform1f(u.th, th);
    gl.uniform1f(u.alpha, alpha);
    gl.uniform1f(u.intro, intro);
    gl.uniform1f(u.wave, reduce ? -1 : wave);
    gl.uniform3fv(u.wcol, wcol);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const busy = alphaT > 0 || alpha > 0.004;
    if (busy && !document.hidden) raf = requestAnimationFrame(frame);
    else if (!busy) { intro = 0; gl.clear(gl.COLOR_BUFFER_BIT); }
  };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', kick);

  return {
    show(on) { if (on === alphaT > 0) return; alphaT = on ? 1 : 0; kick(); },
    role(who) { const p = ROLE[who] || ROLE['']; t1 = p[0]; t2 = p[1]; kick(); },
    context(total) { thT = 16 + (total / 200) * 80; kick(); },
    flash(kind) { wave = 0; wcol = kind === 'fail' ? [1, 0.3, 0.28] : [0.66, 0.95, 0.76]; kick(); },
  };
}
