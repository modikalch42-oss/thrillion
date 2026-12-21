/* Thrillion renderer: lit vector paper on WebGL 2.
   Everything on the stage is flat cut-out geometry. Each vertex carries the outward direction of the
   nearest cut edge, so light catches the edges that face it, the way it does on a real paper-cut
   lightbox. What glows is written to the alpha channel, and becomes the bloom and the light shafts. */
var GL = (function () {
  "use strict";
  var gl = null, cv, W = 2, H = 2, S = 2, MAXL = 10;
  var P = {}, fb = {}, ms = 4, quad;
  var F = null;                       // this frame's settings
  var u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);

  /* ---------------------------------------------------------------- shaders */
  var VS_MESH = "#version 300 es\nprecision highp float;" +
    "layout(location=0) in vec2 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;" +
    "uniform vec2 uO;uniform vec2 uV;uniform vec2 uB;out vec2 vV;out vec2 vP;out vec3 vN;out vec4 vC;" +
    "void main(){vP=aP;vV=aP-uO;vN=aN;vC=aC;gl_Position=vec4((vV+uB)*uV,0.,1.);}";
  var NOISE =
    "float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);" +
    "return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}" +
    "float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.125+vn(p*8.2+1.3)*.0625;}" +
    "float dith(){return (h1(gl_FragCoord.xy*.731)-.5)/160.;}";
  var FS_LIT = "#version 300 es\nprecision highp float;in vec2 vV;in vec2 vP;in vec3 vN;in vec4 vC;out vec4 o;" +
    "uniform vec3 uAmb;uniform vec4 uL[" + MAXL + "];uniform vec3 uLC[" + MAXL + "];uniform int uLN;" +
    "uniform vec3 uFog;uniform float uFogK;uniform vec3 uRim;uniform vec2 uSun;uniform float uRimK;uniform float uTruth;" + NOISE +
    "void main(){vec3 alb=vC.rgb;" +
    "if(uTruth<1.){float g=dot(alb,vec3(.3,.59,.11));alb=mix(vec3(.055,.03,.05)+g*vec3(.10,.07,.09),alb,uTruth);}" +
    "vec3 c=alb*uAmb;float e=vN.z*vN.z;vec3 rim=uRim*max(0.,dot(vN.xy,uSun));" +
    "for(int i=0;i<uLN;i++){vec2 d=uL[i].xy-vV;float r=length(d);float a=max(0.,1.-r/uL[i].z);a*=a*uL[i].w;" +
    "c+=alb*uLC[i]*a*1.15;rim+=uLC[i]*a*max(0.,dot(vN.xy,d/(r+.01)))*.9;}" +
    "c+=rim*e*uRimK;" +
    "float g=vn(vP*vec2(1.7,2.3))*.6+vn(vP*vec2(.31,.23))*.4;c*=.9+.2*g;" +
    "c=mix(c,uFog,uFogK);o=vec4(c+dith(),vC.a);}";
  var FS_EMIT = "#version 300 es\nprecision highp float;in vec2 vV;in vec2 vP;in vec3 vN;in vec4 vC;out vec4 o;void main(){o=vC;}";
  // soft light: aN.xy is a -1..1 coordinate, aN.z picks a round glow (0) or a beam (1)
  var FS_SOFT = "#version 300 es\nprecision highp float;in vec2 vV;in vec2 vP;in vec3 vN;in vec4 vC;out vec4 o;" + NOISE +
    "void main(){float a;if(vN.z<.5){float r=length(vN.xy);a=max(0.,1.-r);a=a*a*(1.+a);a*=.6;}" +
    "else{float x=vN.x;a=(1.-x*x);a*=a*smoothstep(-1.,.5,vN.y)*smoothstep(1.,.55,vN.y);a*=.75+.5*vn(vec2(vN.x*5.+vP.x*.01,vN.y*1.5));}" +
    "o=vec4(vC.rgb,vC.a*a+(a>0.?dith():0.));}";
  var VS_FULL = "#version 300 es\nlayout(location=0) in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}";
  var FS_BACK = "#version 300 es\nprecision highp float;in vec2 vU;out vec4 o;uniform vec2 uSize;uniform vec2 uCam;uniform float uT;" +
    "uniform vec3 uTop,uMid,uBot,uSunC,uHotC;uniform vec4 uSunP;uniform vec4 uHot;uniform vec3 uMoon;uniform vec2 uK;uniform float uHor;" + NOISE +
    "void main(){vec2 v=(vU-.5)*uSize;float y=v.y-uHor;" +
    "vec3 c=mix(uBot,uMid,smoothstep(-10.,130.,y));c=mix(c,uTop,smoothstep(90.,330.,y));float em=0.;" +
    // cave wall: broad lumps of stone, seen in the light that falls on them
    "if(uK.x>.001){vec2 q=v+uCam*.12;float n=fbm(q*vec2(.018,.013)+4.);float m=fbm(q*vec2(.05,.035)+n*2.);" +
    "c*=mix(1.,.62+.8*n,uK.x);c+=uMid*uK.x*(smoothstep(.42,.6,m)-.5)*.16;}" +
    // the glow of a fire on that wall
    "if(uHot.w>.001){float d=length((v-uHot.xy)*vec2(1.,1.12))/uHot.z;float g=exp(-d*d*2.2);float n=fbm((v+uCam*.12)*.03);" +
    "c+=uHotC*g*uHot.w*(.72+.56*n);em+=g*uHot.w*.22;}" +
    // stars and a band of them
    "if(uK.y>.001){vec2 q=v+uCam*.03;for(int k=0;k<3;k++){float s=(k==0?9.:k==1?15.:27.);vec2 g=q/s+float(k)*17.;vec2 id=floor(g);float h=h1(id+3.);" +
    "vec2 f=fract(g)-.5-(vec2(h1(id+1.7),h1(id+9.1))-.5)*.7;float r=length(f)*s;float tw=.65+.35*sin(uT*(1.+h*3.)+h*40.);" +
    "float b=step(k==0?.8:.62,h)*smoothstep(k==2?1.7:k==1?1.05:.7,.1,r)*tw*(k==0?.55:.95);c+=vec3(1.,.95,.86)*b*uK.y*smoothstep(-5.,70.,y);em+=b*uK.y*.8;}" +
    "float bd=(q.y-uHor-175.)*.86-(q.x)*.42;float mw=exp(-bd*bd/3600.)*fbm(q*.03+2.);c+=vec3(.42,.42,.78)*mw*uK.y*.62;}" +
    "if(uMoon.z>.001){float d=length(v-uMoon.xy);float disc=smoothstep(17.6,17.,d);float cr=fbm((v-uMoon.xy)*.16+3.);" +
    "c=mix(c,vec3(.98,.95,.84)*(.62+.62*cr),disc*uMoon.z);c+=vec3(.5,.56,.95)*exp(-d*.022)*.3*uMoon.z*(1.-disc);em+=(disc*.12+(1.-disc)*exp(-d*.05)*.12)*uMoon.z;}" +
    "if(uSunP.w>.001){float d=length(v-uSunP.xy);float disc=smoothstep(uSunP.z+.8,uSunP.z-.8,d);" +
    "c+=uSunC*(exp(-d/(uSunP.z*1.6))*.42+exp(-d/(uSunP.z*7.))*.16)*uSunP.w;c=mix(c,min(vec3(1.),uSunC*1.25+.25),disc*min(1.,uSunP.w));" +
    "em+=(disc*.8+exp(-d/(uSunP.z*1.3))*.16)*uSunP.w;}" +
    "o=vec4(c+dith(),clamp(em,0.,1.));}";
  // the lake mirrors whatever has already been drawn above its surface
  var FS_WATER = "#version 300 es\nprecision highp float;in vec2 vV;in vec2 vP;in vec3 vN;in vec4 vC;out vec4 o;uniform sampler2D uTex;uniform vec2 uSize;" +
    "uniform float uLine;uniform float uT;uniform vec3 uTint;uniform vec2 uB;" + NOISE +
    "void main(){float d=uLine-vV.y;float k=d/70.;float w=sin(vP.y*1.1+uT*1.7+sin(vP.x*.05+uT*.6)*2.)*.5+sin(vP.y*.45-uT*1.1+vP.x*.03)*.7;" +
    "vec2 q=vec2(vV.x+w*(.35+k*2.6),uLine+d*1.04+.6+abs(w)*k*2.)+uB;vec4 t=texture(uTex,q/uSize+.5);" +
    "vec3 c=mix(t.rgb,uTint,.2+.42*clamp(k,0.,1.));float gl=smoothstep(.72,.95,vn(vec2(vP.x*.09+uT*.25,vP.y*1.3-uT*.35)));" +
    "c+=vec3(1.,.93,.82)*gl*.2*(1.-clamp(k,0.,1.)*.6);c+=vec3(1.,.95,.9)*smoothstep(1.1,.2,d)*.25;o=vec4(c+dith(),1.);}";
  var FS_BRIGHT = "#version 300 es\nprecision mediump float;in vec2 vU;out vec4 o;uniform sampler2D uTex;void main(){vec4 t=texture(uTex,vU);o=vec4(t.rgb*t.a,1.);}";
  var FS_BLUR = "#version 300 es\nprecision mediump float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uD;" +
    "void main(){vec3 c=texture(uTex,vU).rgb*.227;c+=(texture(uTex,vU+uD*1.385).rgb+texture(uTex,vU-uD*1.385).rgb)*.316;" +
    "c+=(texture(uTex,vU+uD*3.231).rgb+texture(uTex,vU-uD*3.231).rgb)*.0703;o=vec4(c,1.);}";
  var FS_RAYS = "#version 300 es\nprecision mediump float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uC;uniform float uStep;" +
    "void main(){vec2 d=(uC-vU)*uStep;vec3 c=vec3(0.);float w=1.,s=0.;vec2 p=vU;for(int i=0;i<12;i++){c+=texture(uTex,p).rgb*w;s+=w;w*=.93;p+=d;}o=vec4(c/s,1.);}";
  var FS_POST = "#version 300 es\nprecision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex,uB1,uB2,uR;uniform vec2 uSize;" +
    "uniform float uRay,uDark,uVig,uT,uBloom;uniform vec3 uDarkP;uniform vec4 uFlash;" + NOISE +
    "void main(){vec3 c=texture(uTex,vU).rgb;c+=texture(uB1,vU).rgb*.55*uBloom+texture(uB2,vU).rgb*.8*uBloom+texture(uR,vU).rgb*uRay;" +
    "vec2 v=(vU-.5)*uSize;" +
    // the dark closing in as the torch burns down
    "if(uDark>.001){float d=length((v-uDarkP.xy)*vec2(1.,.9));float k=smoothstep(uDarkP.z*.35,uDarkP.z*1.25,d);c=mix(c,c*vec3(.10,.08,.16),k*uDark);}" +
    "vec2 q=vU-.5;c*=1.-uVig*smoothstep(.25,.95,dot(q,q)*2.2);" +
    "c=mix(c,uFlash.rgb,uFlash.a);c=c/(1.+max(vec3(0.),c-.82)*.6);" +
    "c*=.985+.03*h1(gl_FragCoord.xy+fract(uT)*91.);o=vec4(c+(h1(gl_FragCoord.xy+17.)-.5)/255.,1.);}";

  function compile(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), nm = a.name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, a.name); }
    return { p: p, u: u };
  }

  /* ---------------------------------------------------------------- targets */
  function target(w, h) {
    var t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
      .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function freeTargets() {
    Object.keys(fb).forEach(function (k) {
      if (fb[k].t) gl.deleteTexture(fb[k].t);
      if (fb[k].r) gl.deleteRenderbuffer(fb[k].r);
      gl.deleteFramebuffer(fb[k].f);
    });
    fb = {};
  }

  function build() {
    P.lit = compile(VS_MESH, FS_LIT); P.emit = compile(VS_MESH, FS_EMIT); P.soft = compile(VS_MESH, FS_SOFT); P.water = compile(VS_MESH, FS_WATER);
    P.back = compile(VS_FULL, FS_BACK); P.bright = compile(VS_FULL, FS_BRIGHT); P.blur = compile(VS_FULL, FS_BLUR);
    P.rays = compile(VS_FULL, FS_RAYS); P.post = compile(VS_FULL, FS_POST);
    quad = gl.createVertexArray();
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    ms = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  }

  function init(canvas) {
    cv = canvas;
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) return false;
    try { build(); } catch (e) { if (window.console) console.error(e); gl = null; return false; }
    return true;
  }

  function resize(w, h) {
    if (!gl) return;
    w = Math.max(2, w | 0); h = Math.max(2, h | 0);
    if (w === W && h === H && fb.scene) return;
    W = w; H = h; cv.width = w; cv.height = h;
    freeTargets();
    var r = gl.createRenderbuffer(), f = gl.createFramebuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.RGBA8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r);
    fb.ms = { r: r, f: f };
    fb.scene = target(w, h);
    var q = function (n) { return target(Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))); };
    fb.a = q(4); fb.b = q(4); fb.c = q(14); fb.d = q(14); fb.r1 = q(5); fb.r2 = q(5);
  }

  /* ---------------------------------------------------------------- geometry
     Vertices are x, y, nx, ny, e, packed colour. The same layout serves every program. */
  function pack(r, g, b, a) {
    u32[0] = ((Math.max(0, Math.min(1, a)) * 255 | 0) << 24 | (Math.max(0, Math.min(1, b)) * 255 | 0) << 16 |
      (Math.max(0, Math.min(1, g)) * 255 | 0) << 8 | (Math.max(0, Math.min(1, r)) * 255 | 0)) >>> 0;
    return u32[0];
  }
  function Mesh(cap) {
    this.cap = cap || 4096; this.icap = this.cap * 3;
    this.buf = new ArrayBuffer(this.cap * 24);
    this.f = new Float32Array(this.buf); this.u = new Uint32Array(this.buf); this.ix = new Uint32Array(this.icap);
    this.n = 0; this.m = 0;
  }
  Mesh.prototype.grow = function (nv, ni) {
    if (this.n + nv > this.cap) {
      while (this.n + nv > this.cap) this.cap *= 2;
      var nb = new ArrayBuffer(this.cap * 24);
      new Uint32Array(nb).set(this.u); this.buf = nb; this.f = new Float32Array(nb); this.u = new Uint32Array(nb);
    }
    if (this.m + ni > this.icap) { while (this.m + ni > this.icap) this.icap *= 2; var x = new Uint32Array(this.icap); x.set(this.ix); this.ix = x; }
  };
  Mesh.prototype.v = function (x, y, nx, ny, e, c) {
    if (this.n >= this.cap) this.grow(1, 0);
    var o = this.n * 6, f = this.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = nx; f[o + 3] = ny; f[o + 4] = e; this.u[o + 5] = c;
    return this.n++;
  };
  Mesh.prototype.t = function (a, b, c) {
    if (this.m + 3 > this.icap) this.grow(0, 3);
    this.ix[this.m++] = a; this.ix[this.m++] = b; this.ix[this.m++] = c;
  };
  Mesh.prototype.q = function (a, b, c, d) { this.t(a, b, c); this.t(a, c, d); };
  Mesh.prototype.clear = function () { this.n = 0; this.m = 0; };

  function vao(dynamic) {
    var o = { a: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer(), vs: 0, is: 0 };
    gl.bindVertexArray(o.a);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    gl.bindVertexArray(null);
    return o;
  }
  /** Uploads a finished mesh. `marks` are [x, firstIndex] pairs, so only the visible stretch is drawn. */
  function bake(mesh, marks) {
    if (!gl) return null;
    var o = vao();
    gl.bindVertexArray(o.a);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(mesh.buf, 0, mesh.n * 6), gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.ix.subarray(0, mesh.m), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    o.count = mesh.m; o.marks = marks || null;
    return o;
  }

  /** Bakes scenery that was not added strictly left to right: runs of neighbouring triangles are
      sorted along the way, so a frame draws only what is near the camera. */
  function bakeSorted(mesh) {
    if (!gl) return null;
    var f = mesh.f, ix = mesh.ix, seg = [], s0 = 0, lo = 1e9, hi = -1e9, i;
    for (i = 0; i < mesh.m; i += 3) {
      var x = f[ix[i] * 6];
      if (i > s0 && (Math.max(hi, x) - Math.min(lo, x) > 160)) { seg.push([lo, s0, i]); s0 = i; lo = 1e9; hi = -1e9; }
      lo = Math.min(lo, x); hi = Math.max(hi, x);
    }
    if (mesh.m > s0) seg.push([lo, s0, mesh.m]);
    seg.forEach(function (s, k) { s[3] = k; });
    seg.sort(function (a, b) { return a[0] - b[0] || a[3] - b[3]; });
    var out = new Uint32Array(mesh.m), at = 0, marks = [];
    seg.forEach(function (s) { marks.push([s[0], at]); out.set(ix.subarray(s[1], s[2]), at); at += s[2] - s[1]; });
    mesh.ix.set(out);
    var b = bake(mesh, marks); b.pad = 260;
    return b;
  }

  /* ---------------------------------------------------------------- the frame */
  var pool = {};
  function blendLit() { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); }
  function blendEmit() { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  function blendAdd() { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE); }

  function begin(f) {
    F = f; S = f.scale;
    F.vx = 2 * S / W; F.vy = 2 * S / H;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms.f);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    var p = P.back, u = p.u;
    gl.useProgram(p.p);
    gl.uniform2f(u.uSize, W / S, H / S); gl.uniform2f(u.uCam, f.cx, f.cy); gl.uniform1f(u.uT, f.time);
    gl.uniform3fv(u.uTop, f.top); gl.uniform3fv(u.uMid, f.mid); gl.uniform3fv(u.uBot, f.bot);
    gl.uniform3fv(u.uSunC, f.sunC); gl.uniform4fv(u.uSunP, f.sun); gl.uniform3fv(u.uMoon, f.moon);
    gl.uniform4fv(u.uHot, f.hot); gl.uniform3fv(u.uHotC, f.hotC); gl.uniform2f(u.uK, f.wall, f.stars); gl.uniform1f(u.uHor, f.hor);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
  }
  function useLit(o) {
    var u = P.lit.u;
    gl.useProgram(P.lit.p); blendLit();
    gl.uniform2f(u.uO, o.ox, o.oy); gl.uniform2f(u.uV, F.vx, F.vy); gl.uniform2f(u.uB, F.shx || 0, F.shy || 0);
    gl.uniform3fv(u.uAmb, o.amb || F.amb);
    gl.uniform4fv(u.uL, F.L); gl.uniform3fv(u.uLC, F.LC); gl.uniform1i(u.uLN, o.dim ? 0 : F.LN);
    gl.uniform3fv(u.uFog, o.fog || F.fog); gl.uniform1f(u.uFogK, o.fogK || 0);
    gl.uniform3fv(u.uRim, F.rim); gl.uniform2fv(u.uSun, F.sunDir); gl.uniform1f(u.uRimK, o.rimK === undefined ? 1 : o.rimK);
    gl.uniform1f(u.uTruth, o.truth === undefined ? 1 : o.truth);
  }
  function useFlat(p, o) {
    gl.useProgram(p.p);
    gl.uniform2f(p.u.uO, o.ox, o.oy); gl.uniform2f(p.u.uV, F.vx, F.vy); gl.uniform2f(p.u.uB, F.shx || 0, F.shy || 0);
  }
  /** Draws the part of a baked mesh that is in view. kind: lit, emit or soft. */
  function draw(b, o, kind) {
    if (!b || !b.count) return;
    if (kind === "emit") { useFlat(P.emit, o); blendEmit(); } else if (kind === "soft") { useFlat(P.soft, o); blendAdd(); } else useLit(o);
    var a = 0, z = b.count, m = b.marks;
    if (m) {
      var half = W / S / 2 + 90, lo = o.ox - half - (b.pad || 0), hi = o.ox + half, i;
      for (i = 0; i < m.length && m[i][0] < lo; i++) a = m[i][1];
      for (i = m.length - 1; i >= 0 && m[i][0] > hi; i--) z = m[i][1];
      if (z <= a) return;
    }
    gl.bindVertexArray(b.a);
    gl.drawElements(gl.TRIANGLES, z - a, gl.UNSIGNED_INT, a * 4);
  }
  /** Draws and empties a mesh that was rebuilt this frame. */
  function flush(mesh, o, kind) {
    if (!mesh.m) { mesh.clear(); return; }
    // a few buffers in rotation, so the driver never waits for one still in use
    var id = kind || "lit", list = pool[id] || (pool[id] = { k: 0, v: [] });
    var b = list.v[list.k] || (list.v[list.k] = vao());
    list.k = (list.k + 1) % 12;
    if (kind === "emit") { useFlat(P.emit, o); blendEmit(); } else if (kind === "soft") { useFlat(P.soft, o); blendAdd(); } else useLit(o);
    gl.bindVertexArray(b.a);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(mesh.buf, 0, mesh.n * 6), gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.ix.subarray(0, mesh.m), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, mesh.m, gl.UNSIGNED_INT, 0);
    mesh.clear();
  }

  function resolve() {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.scene.f);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  function water(mesh, o, line, tint) {
    resolve();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms.f); gl.viewport(0, 0, W, H);
    var u = P.water.u;
    useFlat(P.water, o); blendLit();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.scene.t);
    gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uSize, W / S, H / S); gl.uniform1f(u.uLine, line); gl.uniform1f(u.uT, F.time); gl.uniform3fv(u.uTint, tint);
    var b = pool.w || (pool.w = vao());
    gl.bindVertexArray(b.a);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(mesh.buf, 0, mesh.n * 6), gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.ix.subarray(0, mesh.m), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, mesh.m, gl.UNSIGNED_INT, 0);
    mesh.clear();
  }

  function pass(p, dst, tex, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
    gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
    gl.useProgram(p.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.t);
    gl.uniform1i(p.u.uTex, 0);
    if (set) set(p.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function end() {
    resolve();
    gl.disable(gl.BLEND); gl.bindVertexArray(quad);
    pass(P.bright, fb.a, fb.scene);
    if (F.ray > 0.01) {
      var c = [F.rayAt[0] * S / W + 0.5, F.rayAt[1] * S / H + 0.5];
      pass(P.rays, fb.r1, fb.a, function (u) { gl.uniform2fv(u.uC, c); gl.uniform1f(u.uStep, 0.012); });
      pass(P.rays, fb.r2, fb.r1, function (u) { gl.uniform2fv(u.uC, c); gl.uniform1f(u.uStep, 0.062); });
    }
    pass(P.blur, fb.b, fb.a, function (u) { gl.uniform2f(u.uD, 1 / fb.a.w, 0); });
    pass(P.blur, fb.a, fb.b, function (u) { gl.uniform2f(u.uD, 0, 1 / fb.a.h); });
    pass(P.blur, fb.c, fb.a, function (u) { gl.uniform2f(u.uD, 1 / fb.c.w, 0); });
    pass(P.blur, fb.d, fb.c, function (u) { gl.uniform2f(u.uD, 0, 1.6 / fb.c.h); });
    pass(P.blur, fb.c, fb.d, function (u) { gl.uniform2f(u.uD, 1.6 / fb.c.w, 0); });
    pass(P.post, null, fb.scene, function (u) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb.a.t); gl.uniform1i(u.uB1, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fb.c.t); gl.uniform1i(u.uB2, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, fb.r2.t); gl.uniform1i(u.uR, 3);
      gl.uniform2f(u.uSize, W / S, H / S); gl.uniform1f(u.uT, F.time); gl.uniform1f(u.uRay, F.ray > 0.01 ? F.ray : 0); gl.uniform1f(u.uBloom, F.bloom);
      gl.uniform1f(u.uDark, F.dark); gl.uniform3fv(u.uDarkP, F.darkAt); gl.uniform1f(u.uVig, F.vig); gl.uniform4fv(u.uFlash, F.flash);
    });
    gl.activeTexture(gl.TEXTURE0);
  }

  return { init: init, resize: resize, rebuild: function () { fb = {}; pool = {}; W = H = 2; build(); }, Mesh: Mesh, pack: pack, bake: bake, bakeSorted: bakeSorted,
    begin: begin, draw: draw, flush: flush, water: water, end: end, MAXL: MAXL, finish: function () { var px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } };
})();
