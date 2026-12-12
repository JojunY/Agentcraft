// Fixed full-screen silk shader behind the page.
// Readability: the element marked [data-silk-mask] gets a soft dark pool painted
// behind it inside the shader, so text never sits on a bright fold.
// Performance: renders at reduced resolution, only while a [data-silk-window]
// section is on screen, and pauses when the tab is hidden.
// iOS can drop the GL context when the app is backgrounded or memory is short;
// we ask for it back and rebuild the program, instead of leaving a blank canvas.

const canvas = document.getElementById('silk') as HTMLCanvasElement | null;
const gl = canvas?.getContext('webgl', { antialias: false, premultipliedAlpha: false });

if (canvas && gl) {
  document.documentElement.classList.add('has-silk');
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform vec4 box;uniform float dim;
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 p=uv*vec2(r.x/r.y,1.)*2.2;float tt=t*.18;
  for(int i=1;i<6;i++){float fi=float(i);
    p.x+=.55/fi*sin(fi*2.3*p.y+tt+.3*fi+m.x)+.6;
    p.y+=.45/fi*cos(fi*1.9*p.x+tt+.5*fi+m.y)-.4;}
  float v=.5+.5*sin(p.x+p.y);
  float sh=pow(.5+.5*sin(p.x*1.3-p.y*.7+tt*2.),6.);
  vec3 wine=vec3(.25,.06,.18),rust=vec3(.42,.12,.05),apricot=vec3(.95,.45,.22),cream=vec3(1.,.86,.7);
  vec3 deep=vec3(.086,.039,.059),plumdark=vec3(.17,.04,.11);
  vec3 col=mix(wine,rust,smoothstep(.0,.4,v));
  col=mix(col,apricot,smoothstep(.35,.75,v));
  col=mix(col,cream,smoothstep(.75,1.,v));
  col+=sh*.35;
  col*=.75+.25*uv.y;
  // dark pool behind the marked text block
  vec2 q=(gl_FragCoord.xy-box.xy)/max(box.zw,vec2(1.));
  float d=length(q);
  float pool=1.-smoothstep(.5,1.15,d);
  col=mix(col,plumdark+col*.07,pool*.86);
  col=mix(col,deep,dim);
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  let ur: WebGLUniformLocation | null = null, ut = ur, um = ur, ub = ur, ud = ur;
  const setup = () => {
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    ur = U('r'); ut = U('t'); um = U('m'); ub = U('box'); ud = U('dim');
  };
  setup();
  let lost = false;

  const SCALE = window.innerWidth < 700 ? 0.5 : 0.75;
  let k = 1;
  const size = () => {
    k = SCALE * Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * k);
    canvas.height = Math.round(window.innerHeight * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  size();
  // resizing clears the canvas; draw again at once, or it stays blank until the
  // next frame, which with reduced motion only comes on the next scroll
  window.addEventListener('resize', () => { size(); kick(); });

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX / window.innerWidth - 0.5;
    ty = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  const maskEl = document.querySelector('[data-silk-mask]') as HTMLElement | null;
  const windows = Array.from(document.querySelectorAll('[data-silk-window]'));
  let visible = windows.length === 0;
  if (windows.length) {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      visible = seen.size > 0;
      if (visible) kick();
    });
    windows.forEach((w) => io.observe(w));
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  const draw = (now: number) => {
    raf = 0;
    if (lost) return;
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;
    gl.uniform2f(ur, canvas.width, canvas.height);
    gl.uniform1f(ut, reduce ? 12 : now / 1000);
    gl.uniform2f(um, mx * 2, my * 2);
    if (maskEl) {
      const b = maskEl.getBoundingClientRect();
      const cx = (b.left + b.width / 2) * k;
      const cy = (window.innerHeight - (b.top + b.height / 2)) * k;
      const ex = Math.max(70, b.width * 0.14), ey = Math.max(90, b.height * 0.3);
      gl.uniform4f(ub, cx, cy, (b.width / 2 + ex) * k, (b.height / 2 + ey) * k);
    } else {
      gl.uniform4f(ub, -9999, -9999, 1, 1);
    }
    const hero = windows[0] as HTMLElement | undefined;
    const dim = hero ? Math.min(0.6, Math.max(0, window.scrollY / (hero.offsetHeight || 1)) * 0.6) : 0;
    gl.uniform1f(ud, dim);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
  };
  function kick() { if (!raf && !lost) raf = requestAnimationFrame(draw); }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    setup();
    size();
    kick();
  });
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('scroll', () => { if (reduce) kick(); }, { passive: true });
  kick();
}
