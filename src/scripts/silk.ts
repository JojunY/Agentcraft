// Fixed full-screen silk shader behind the page.
// Readability: the element marked [data-silk-mask] gets a soft dark pool painted
// behind it inside the shader, so text never sits on a bright fold.
// Performance: renders at reduced resolution, only while a [data-silk-window]
// section is on screen, and pauses when the tab is hidden.

const canvas = document.getElementById('silk') as HTMLCanvasElement | null;
const gl = canvas?.getContext('webgl', { antialias: false, premultipliedAlpha: false });

if (canvas && gl) {
  document.documentElement.classList.add('has-silk');
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform vec4 box;uniform float dim;
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 p=uv*vec2(r.x/r.y,1.)*2.1;float tt=t*.16;
  for(int i=1;i<6;i++){float fi=float(i);
    p.x+=.55/fi*sin(fi*2.3*p.y+tt+.3*fi+m.x)+.6;
    p.y+=.45/fi*cos(fi*1.9*p.x+tt+.5*fi+m.y)-.4;}
  float v=.5+.5*sin(p.x+p.y);
  float sh=pow(.5+.5*sin(p.x*1.3-p.y*.7+tt*2.),6.);
  vec3 deep=vec3(.086,.039,.059),plum=vec3(.27,.07,.16),rust=vec3(.55,.18,.08),apricot=vec3(1.,.54,.3),cream=vec3(1.,.9,.78),lilac=vec3(.62,.5,.85);
  vec3 col=mix(deep,plum,smoothstep(.0,.35,v));
  col=mix(col,rust,smoothstep(.3,.6,v));
  col=mix(col,apricot,smoothstep(.55,.85,v));
  col=mix(col,cream,smoothstep(.86,1.,v));
  col=mix(col,lilac,.35*smoothstep(.2,.0,abs(v-.42)));
  col+=sh*.28*vec3(1.,.85,.75);
  col*=.72+.28*uv.y;
  // dark pool behind the marked text block
  vec2 q=(gl_FragCoord.xy-box.xy)/max(box.zw,vec2(1.));
  float d=length(q);
  float pool=1.-smoothstep(.45,1.2,d);
  col=mix(col,deep*1.05+col*.06,pool*.94);
  col=mix(col,deep,dim);
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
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
  const ur = U('r'), ut = U('t'), um = U('m'), ub = U('box'), ud = U('dim');

  const SCALE = window.innerWidth < 700 ? 0.45 : 0.6;
  let k = 1;
  const size = () => {
    k = SCALE * Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * k);
    canvas.height = Math.round(window.innerHeight * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  size();
  window.addEventListener('resize', size);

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
  function kick() { if (!raf) raf = requestAnimationFrame(draw); }
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('scroll', () => { if (reduce) kick(); }, { passive: true });
  kick();
}
