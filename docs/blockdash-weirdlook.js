// The Weird Update's looks (his idea): a realistic, really distracting space behind
// the pages, and buttons that are under water. Realistic on purpose, so these are
// the one place with round things instead of blocky ones.
//
// The space is drawn by the graphics card (one shader on a canvas behind the page).
// The water is two moving pictures of light on a pool floor; where they cross it
// shimmers (the rest is in blockdash.css, under html.weird). Nothing flashes, and
// with Special effects on low it all holds still.
window.BDWeirdLook = (() => {
  "use strict";
  const FPS = 30, SHARP = 0.7; // how sharp the space is: 1 is every dot of the screen

  const SPACE = `
precision highp float;
uniform vec2 R; uniform float T;
float h1(vec3 p){ p=fract(p*.3183099+vec3(.1,.2,.3)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
const vec3 SUN=vec3(-.62,.5,.6);
// stars that come towards you
vec3 stars(vec2 p){ vec3 c=vec3(0.);
  for(int i=0;i<5;i++){ float z=fract(float(i)/5.+T*.035), fade=smoothstep(0.,.25,z)*(1.-smoothstep(.8,1.,z));
    vec2 q=p*mix(16.,1.6,z)+float(i)*31.7, id=floor(q), f=fract(q)-.5; float n=h2(id);
    vec2 o=(vec2(n,fract(n*57.3))-.5)*.5; float d=length(f-o), b=step(.62,fract(n*91.7))*(.4+fract(n*13.1));
    c+=fade*b*(.0022/(d*d+.0012))*(1.-smoothstep(.05,.25,d))*mix(vec3(.65,.78,1.),vec3(1.,.82,.6),fract(n*7.7)); }
  return c; }
// a ball at c, r big: gives its surface (xyz) and how much of this dot it covers
vec4 ball(vec2 p,vec2 c,float r){ vec2 q=(p-c)/r; float d=dot(q,q); return vec4(q,sqrt(max(0.,1.-d)),1.-smoothstep(1.-6./(r*R.y),1.,d)); }
void main(){
  vec2 p=(2.*gl_FragCoord.xy-R)/R.y; float wide=R.x/R.y;
  // glowing clouds, with dark dust in front
  vec3 q=vec3(rot(T*.012)*p*1.1,T*.035); float a=fbm(q+vec3(0,0,3.)), b=fbm(q*1.7+a*2.2), dust=fbm(q*2.6+b*1.6+9.);
  vec3 col=vec3(.006,.008,.02);
  col+=pow(smoothstep(.35,.85,b),1.6)*mix(vec3(.12,.2,.75),vec3(.95,.18,.45),smoothstep(.38,.62,a))*.75;
  col+=pow(smoothstep(.5,.9,a*b*2.6),2.)*vec3(1.,.62,.3)*.35;
  col*=1.-.8*smoothstep(.45,.7,dust);
  col+=stars(p);
  // comets
  for(int i=0;i<2;i++){ float n=float(i), k=T/(3.7+n*1.6)+n*.45, s=h2(vec2(floor(k),n+2.)), f=fract(k);
    vec2 dir=normalize(vec2(i==0?1.:-1.,-.25-.5*s)), at=vec2(i==0?-1.:1.,0.)*(wide+.4)+vec2(0.,1.1-s*1.1)+dir*f*(2.*wide+2.), v=p-at;
    float behind=-dot(v,dir), back=max(0.,behind), side=abs(dot(v,vec2(-dir.y,dir.x)));
    col+=vec3(.55,.8,1.)*(.0009/(dot(v,v)+.0006)+step(0.,behind)*exp(-back*3.2)*exp(-side*side/(.00006+.0016*back))*.9); }
  // a planet with rings goes by
  float k=fract(T/19.+.3); vec2 c=vec2(mix(-wide-1.1,wide+1.1,k),.32+.22*sin(k*7.)); float r=.24+.3*k;
  vec2 g=rot(.42)*(p-c)/r; vec2 e=vec2(g.x,g.y/.27); float rd=length(e);
  float ring=smoothstep(1.32,1.38,rd)*(1.-smoothstep(2.22,2.3,rd))*(.35+.65*noise(vec3(rd*26.,1.,1.)))*(1.-.85*(1.-smoothstep(0.,.05,abs(rd-1.93))));
  vec3 rc=mix(vec3(.93,.8,.6),vec3(.6,.5,.42),noise(vec3(rd*9.,4.,2.)))*ring;
  rc*=1.-.85*(1.-smoothstep(.95,1.05,length(g-dot(g,vec2(.75,-.66))*vec2(.75,-.66))))*step(0.,dot(g,vec2(.75,-.66)));
  vec4 s=ball(p,c,r);
  if(g.y>0.) col=mix(col,rc,ring*.9);
  if(s.w>0.){ vec3 n=s.xyz; n.xy=rot(.42)*n.xy; float w=fbm(vec3(n.x*2.+T*.25,n.y*5.,n.z*2.));
    vec3 m=mix(vec3(.62,.42,.25),vec3(.98,.86,.64),.5+.5*sin(n.y*19.+w*5.)); m=mix(m,vec3(.8,.5,.3),smoothstep(.55,.75,w)*.6);
    float l=max(0.,dot(s.xyz,normalize(SUN))); col=mix(col,m*(l*1.15+.015),s.w); }
  if(g.y<=0.) col=mix(col,rc,ring*.9);
  // a planet with seas and clouds comes the other way, with its moon
  k=fract(T/13.+.62); c=vec2(mix(wide+.9,-wide-.9,k),-.42+.2*sin(k*5.)); r=.46-.2*k;
  float air=length(p-c)/r; col+=vec3(.2,.5,1.)*exp(-max(0.,air-1.)*13.)*.6*max(0.,dot(normalize(vec3(p-c,.3*r)),normalize(SUN))+.25)*step(1.,air);
  float ma=T*.9; vec2 mc=c+r*vec2(1.75*cos(ma),.5*sin(ma));
  for(int i=0;i<2;i++){ // the moon is behind for half its trip
    if((i==0)==(sin(ma)>0.)){ vec4 m=ball(p,mc,r*.23); if(m.w>0.){ float t=fbm(m.xyz*4.+3.), cr=smoothstep(.45,.6,noise(m.xyz*7.));
      col=mix(col,vec3(.72,.7,.67)*(.45+.6*t)*(1.-.35*cr)*(max(0.,dot(m.xyz,normalize(SUN)))*1.2+.01),m.w); } }
    if(i==0){ s=ball(p,c,r); if(s.w>0.){ vec3 n=s.xyz; n.xz=rot(T*.35)*n.xz; float land=fbm(n*2.1+4.), l=max(0.,dot(s.xyz,normalize(SUN)));
      float isl=smoothstep(.5,.53,land); vec3 m=mix(vec3(.02,.1,.3),mix(vec3(.12,.32,.1),vec3(.55,.44,.26),smoothstep(.55,.68,land)),isl);
      m=mix(m,vec3(.95),smoothstep(.78,.9,abs(n.y)+.12*land));
      float cl=smoothstep(.5,.72,fbm(n*3.1+vec3(T*.05,0.,9.))); vec3 hv=normalize(normalize(SUN)+vec3(0,0,1));
      m=mix(m,vec3(1.),cl*.85)*(l*1.2+.01)+(1.-isl)*(1.-cl)*pow(max(0.,dot(s.xyz,hv)),60.)*vec3(1.,.95,.8)*.8;
      m+=vec3(.25,.55,1.)*pow(1.-s.z,3.)*(l+.08); col=mix(col,m,s.w); } } }
  // tumbling rocks
  for(int i=0;i<4;i++){ float n=float(i), z=fract(T/(6.+n*1.7)+n*.27); vec2 at=vec2(cos(n*2.1+.6),sin(n*2.4+.9))*z*z*(wide+.8)*1.1; float rr=.012+.085*z*z;
    vec2 v=(p-at)/rr; if(dot(v,v)<2.2){ float an=T*(.8+n*.3); vec3 d=vec3(rot(an)*v,.4); rr*=.72+.5*noise(vec3(normalize(d.xy)*1.6,n*5.)); vec4 m=ball(p,at,rr);
      if(m.w>0.){ vec3 u=m.xyz; u.xy=rot(an)*u.xy; float t=fbm(u*3.+n*9.); vec3 nn=normalize(m.xyz+(t-.5)*1.1);
        col=mix(col,vec3(.5,.43,.37)*(.4+t)*(max(0.,dot(nn,normalize(SUN)))*1.3+.02),m.w*smoothstep(.03,.15,z)); } } }
  col=1.-exp(-col*1.5); gl_FragColor=vec4(pow(col,vec3(.85)),1.);
}`;

  let canvas = null, frame = 0, last = 0, draw = null, on = false;
  const start = () => {
    canvas = document.createElement("canvas");
    canvas.className = "weird-space";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    if (!gl) return; // no graphics card: just the dark
    const part = (type, code) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    try {
      const prog = gl.createProgram();
      gl.attachShader(prog, part(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"));
      gl.attachShader(prog, part(gl.FRAGMENT_SHADER, SPACE));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(prog, 0, "a");
      gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
      const R = gl.getUniformLocation(prog, "R"), T = gl.getUniformLocation(prog, "T");
      draw = (t) => {
        const w = Math.max(1, Math.round(innerWidth * SHARP)), h = Math.max(1, Math.round(innerHeight * SHARP));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(R, w, h);
        gl.uniform1f(T, t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    } catch (e) { draw = null; console.warn("The Weird Update's space can't be drawn here:", e.message); }
  };
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / FPS - 4) return;
    last = now;
    if (draw) draw(window.BDEffects.calm() ? 8 : 5 + (now / 1000) % 3600);
  };

  // The same space inside a level: fills a w x h picture, cut to fit. False if there's none to draw.
  const paint = (ctx, w, h) => {
    if (!draw || !last) return false;
    const k = Math.min(canvas.width / w, canvas.height / h), sw = w * k, sh = h * k;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, w, h);
    ctx.restore();
    return true;
  };

  // light on a pool floor, a square that joins up with itself on every side
  const SIDE = 192, TAU = Math.PI * 2;
  const water = (deep, lit) => {
    const c = document.createElement("canvas");
    c.width = c.height = SIDE;
    const g = c.getContext("2d"), img = g.createImageData(SIDE, SIDE), t = 23;
    for (let y = 0, k = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++, k += 4) {
      const px = (x / SIDE) * TAU - 250, py = (y / SIDE) * TAU - 250;
      let ix = px, iy = py, sum = 1;
      for (let n = 1; n <= 5; n++) {
        const s = t * (1 - 3.5 / n), ax = px + Math.cos(s - ix) + Math.sin(s + iy), ay = py + Math.sin(s - iy) + Math.cos(s + ix);
        ix = ax; iy = ay;
        sum += 1 / Math.hypot(px / (Math.sin(ix + s) / 0.005), py / (Math.cos(iy + s) / 0.005));
      }
      const light = Math.min(1, Math.abs(1.17 - Math.pow(sum / 5, 1.4)) ** 6 * 1.5);
      for (let j = 0; j < 3; j++) img.data[k + j] = deep[j] + (lit[j] - deep[j]) * light;
      img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return `url(${c.toDataURL()})`;
  };
  const bubbles = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 240;
    const g = c.getContext("2d");
    for (const [x, y, r] of [[30, 40, 9], [92, 150, 5], [150, 70, 13], [205, 190, 7], [60, 205, 11], [182, 128, 4], [118, 24, 5]]) {
      const shine = g.createRadialGradient(x, y, r * 0.55, x, y, r);
      shine.addColorStop(0, "rgba(210,245,255,0.05)");
      shine.addColorStop(0.85, "rgba(215,248,255,0.55)");
      shine.addColorStop(1, "rgba(215,248,255,0)");
      g.fillStyle = shine;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      const spot = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 0.35);
      spot.addColorStop(0, "rgba(255,255,255,0.95)");
      spot.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = spot;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return `url(${c.toDataURL()})`;
  };

  const set = (want) => {
    if (want === on) return;
    on = want;
    const html = document.documentElement;
    if (on && !html.style.getPropertyValue("--sea")) {
      html.style.setProperty("--sea", water([4, 62, 104], [205, 250, 255]));
      html.style.setProperty("--lagoon", water([6, 116, 82], [235, 255, 205]));
      html.style.setProperty("--bubbles", bubbles());
    }
    html.classList.toggle("weird", on);
    if (on) { start(); frame = requestAnimationFrame(tick); } else { cancelAnimationFrame(frame); canvas.remove(); canvas = draw = null; }
  };
  return { set, paint };
})();
