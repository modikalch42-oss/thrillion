/* Thrillion renderer: WebGL2 at the stage resolution (CSS scales the canvas up with crisp pixels).
   Rock layers are shaded per pixel from height maps; sprites, glows and light shafts are batched. */
var GFX = (function () {
  "use strict";
  var gl, W = 320, H = 180, progs = {}, atlasTex, silTex, A, quadBuf, idxBuf, vao;
  var MAXQ = 6000, FLOATS = 9;
  var verts = new Float32Array(MAXQ * 4 * FLOATS), nq = 0, mode = "sprite";
  var U = {};
  var frameState = null;

  var COMMON = [
    "#define MAXL 16",
    "uniform vec2 uRes;",
    "uniform vec2 uCam;",
    "uniform vec4 uL[MAXL];",
    "uniform vec3 uLC[MAXL];",
    "uniform int uNL;",
    "uniform vec3 uAmbCave;",
    "uniform vec3 uAmbDay;",
    "uniform float uMouth;",
    "uniform float uTime;",
    "uniform float uFlash;",
    "uniform vec3 uFlashCol;",
    "float bayer4(vec2 p) {",
    "  int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));",
    "  int i = y * 4 + x;",
    "  float m = 0.0;",
    "  if (i == 0) m = 0.0; else if (i == 1) m = 8.0; else if (i == 2) m = 2.0; else if (i == 3) m = 10.0;",
    "  else if (i == 4) m = 12.0; else if (i == 5) m = 4.0; else if (i == 6) m = 14.0; else if (i == 7) m = 6.0;",
    "  else if (i == 8) m = 3.0; else if (i == 9) m = 11.0; else if (i == 10) m = 1.0; else if (i == 11) m = 9.0;",
    "  else if (i == 12) m = 15.0; else if (i == 13) m = 7.0; else if (i == 14) m = 13.0; else m = 5.0;",
    "  return (m + 0.5) / 16.0;",
    "}",
    "float dayAt(float wx) { return smoothstep(4800.0, uMouth + 120.0, wx); }",
    "vec3 lights(vec2 sp, float depth, out float lv) {",
    "  vec3 c = vec3(0.0); lv = 0.0;",
    "  for (int i = 0; i < MAXL; i++) {",
    "    if (i >= uNL) break;",
    "    vec2 d = sp - uL[i].xy;",
    "    float dist = sqrt(dot(d, d) + depth * depth);",
    "    float f = clamp(1.0 - dist / uL[i].z, 0.0, 1.0);",
    "    f = f * f * uL[i].w;",
    "    c += uLC[i] * f; lv += f;",
    "  }",
    "  return c;",
    "}",
    "vec3 shade(vec3 base, vec2 sp, float depth, float wx) {",
    "  float day = dayAt(wx);",
    "  vec3 amb = mix(uAmbCave, uAmbDay, day);",
    "  float lv; vec3 lc = lights(sp, depth, lv);",
    "  float q = floor(lv * 3.0 + 0.5 + (bayer4(sp) - 0.5) * 0.42) / 3.0;",
    "  q = min(q, 1.67);",
    "  vec3 tint = lv > 0.0001 ? lc / lv : vec3(1.0);",
    "  float gain = mix(1.35, 0.5, day);",
    "  vec3 c = base * amb + base * tint * q * gain + tint * q * 0.035 * (1.0 - day);",
    "  c = min(c, base * 2.1 + 0.1);",
    "  return c + uFlashCol * uFlash;",
    "}"
  ].join("\n");

  var FULL_VS = "#version 300 es\nin vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }";

  var LAYER_FS = "#version 300 es\nprecision highp float; precision highp int;\n" + COMMON + "\n" + [
    "uniform highp sampler2D uSil;",
    "uniform int uLayer;",
    "uniform int uRows;",
    "uniform float uX0;",
    "uniform vec2 uOff;",
    "uniform vec3 uBaseCave;",
    "uniform vec3 uBaseDay;",
    "uniform vec3 uFog;",
    "uniform vec3 uFogDay;",
    "uniform float uFogK;",
    "uniform float uDepth;",
    "uniform float uParX;",
    "out vec4 o;",
    "vec4 sil(float lx) {",
    "  int i = int(lx - uX0);",
    "  i = clamp(i, 0, uRows * 2048 - 1);",
    "  return texelFetch(uSil, ivec2(i - (i / 2048) * 2048, uLayer * uRows + i / 2048), 0);",
    "}",
    "float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
    "float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }",
    "void main() {",
    "  vec2 sp = floor(gl_FragCoord.xy);",
    "  float lx = sp.x + uOff.x;",
    "  float ly = sp.y + uOff.y;",
    "  vec4 s = sil(lx);",
    "  bool below = ly <= s.r;",
    "  bool above = ly >= s.g;",
    "  if (!below && !above) discard;",
    "  float wx = uCam.x + sp.x;",
    "  float day = dayAt(wx);",
    "  vec3 base = mix(uBaseCave, uBaseDay, day);",
    "  float edge = below ? (s.r - ly) : (ly - s.g);",
    "  if (s.r > 9.0e5) edge = 99.0;",
    "  float n = vn(vec2(lx * 0.03, ly * 0.07));",
    "  base *= n > 0.66 ? 1.045 : (n < 0.28 ? 0.965 : 1.0);",
    "  float strata = step(0.94, fract(ly * 0.07 + vn(vec2(lx * 0.01, ly * 0.025)) * 1.3));",
    "  base *= 1.0 - strata * (uLayer == 0 ? 0.0 : 0.1) * (1.0 - day * 0.7);",
    "  bool grass = s.b > 2.5;",
    "  float rimK = uLayer == 3 ? 1.9 : 1.4;",
    "  if (below && edge < 1.0 && s.r < 9.0e5) {",
    "    base = grass ? vec3(0.62, 0.86, 0.42) : s.b > 1.5 ? vec3(0.5, 0.92, 0.95) : s.b > 0.5 ? vec3(0.52, 0.76, 0.38) : base * rimK + 0.02;",
    "  } else if (below && edge < 2.0 && uLayer == 3 && !grass && s.r < 9.0e5) {",
    "    base *= 1.3;",
    "  } else if (below && edge < 3.0 && grass && s.r < 9.0e5) {",
    "    base = vec3(0.42, 0.7, 0.32);",
    "  } else if (below && grass) {",
    "    base = mix(base, vec3(0.62, 0.46, 0.34), 0.6);",
    "  } else if (above && edge < 1.0) {",
    "    base *= 1.3;",
    "  } else if (above && uLayer == 3) {",
    "    base *= edge < 4.0 ? 1.08 : 0.95;",
    "  }",
    "  vec3 col = shade(base, sp, uDepth, wx);",
    "  col = mix(col, mix(uFog, uFogDay, day), uFogK);",
    "  if (s.a > 0.0 && above && edge < 3.0) col = mix(col, vec3(1.0, 0.95, 0.82), 0.45);",
    "  if (s.a > 0.84 && above) col = mix(col, vec3(1.0, 0.96, 0.86), 0.75);",
    "  o = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var SKY_FS = "#version 300 es\nprecision highp float;\n" + COMMON + "\n" + [
    "uniform vec2 uSun;",
    "uniform float uHill;",
    "out vec4 o;",
    "float h1(float x) { return fract(sin(x * 91.17) * 43758.5); }",
    "float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }",
    "void main() {",
    "  vec2 sp = floor(gl_FragCoord.xy);",
    "  float t = clamp((sp.y - uHill) / max(1.0, uRes.y - uHill), 0.0, 1.0);",
    "  float b = bayer4(sp);",
    "  vec3 top = vec3(0.47, 0.69, 0.93), hor = vec3(1.0, 0.91, 0.78);",
    "  float tq = floor(t * 6.0 + 0.5 + (b - 0.5) * 0.45) / 6.0;",
    "  vec3 c = mix(hor, top, tq);",
    "  float d = length(sp - uSun);",
    "  if (d < 15.0) c = vec3(1.0, 0.99, 0.93);",
    "  else if (d < 21.0 + b * 3.0) c = mix(c, vec3(1.0, 0.97, 0.86), 0.75);",
    "  else if (d < 42.0 + b * 8.0) c = mix(c, vec3(1.0, 0.94, 0.8), 0.35);",
    "  float wx = uCam.x * 0.08 + sp.x;",
    "  float h2 = uHill + 30.0 + n1(wx * 0.012) * 26.0 + n1(wx * 0.05) * 6.0;",
    "  if (sp.y < h2) c = mix(vec3(0.62, 0.78, 0.86), c, 0.35);",
    "  float wx3 = uCam.x * 0.16 + sp.x;",
    "  float h3 = uHill + 10.0 + n1(wx3 * 0.02 + 7.0) * 22.0;",
    "  if (sp.y < h3) c = vec3(0.52, 0.72, 0.62);",
    "  o = vec4(c, 1.0);",
    "}"
  ].join("\n");

  var SPRITE_VS = "#version 300 es\nin vec2 aPos; in vec2 aUV; in vec4 aCol; in float aLit;\nuniform vec2 uRes; uniform float uAtlas;\n" +
    "out vec2 vUV; out vec4 vCol; out float vLit;\n" +
    "void main(){ vUV = aUV / uAtlas; vCol = aCol; vLit = aLit; gl_Position = vec4(aPos / uRes * 2.0 - 1.0, 0.0, 1.0); }";

  var SPRITE_FS = "#version 300 es\nprecision highp float;\n" + COMMON + "\n" + [
    "uniform sampler2D uTex;",
    "uniform float uFlat;",
    "in vec2 vUV; in vec4 vCol; in float vLit;",
    "out vec4 o;",
    "void main() {",
    "  vec4 t = texture(uTex, vUV);",
    "  if (t.a < 0.5) discard;",
    "  vec2 sp = floor(gl_FragCoord.xy);",
    "  if (uFlat < 0.5 && vCol.a < 0.999 && bayer4(sp) >= vCol.a) discard;",
    "  vec3 c = t.rgb * vCol.rgb;",
    "  if (vLit > 0.5) c = shade(c, sp, 5.0, uCam.x + sp.x);",
    "  o = vec4(c, uFlat > 0.5 ? vCol.a : 1.0);",
    "}"
  ].join("\n");

  var GLOW_VS = "#version 300 es\nin vec2 aPos; in vec2 aUV; in vec4 aCol; in float aLit;\nuniform vec2 uRes;\n" +
    "out vec2 vUV; out vec4 vCol; out float vKind;\n" +
    "void main(){ vUV = aUV; vCol = aCol; vKind = aLit; gl_Position = vec4(aPos / uRes * 2.0 - 1.0, 0.0, 1.0); }";

  var GLOW_FS = "#version 300 es\nprecision highp float;\n" + COMMON + "\n" + [
    "in vec2 vUV; in vec4 vCol; in float vKind;",
    "out vec4 o;",
    "void main() {",
    "  vec2 sp = floor(gl_FragCoord.xy);",
    "  float th = bayer4(sp) - 0.5;",
    "  float q;",
    "  if (vKind < 0.5) {",
    "    float a = clamp(1.0 - length(vUV), 0.0, 1.0);",
    "    q = floor(a * 3.0 + 0.25 + th * 0.4) / 6.0;",
    "  } else if (vKind < 1.5) {",
    "    float a = (1.0 - abs(vUV.x)) * (1.0 - vUV.y * 0.55);",
    "    q = floor(a * 2.0 + 0.3 + th * 0.35) / 2.0;",
    "  } else {",
    "    float bw = max(vKind - 2.0, 0.004);",
    "    float a = clamp(1.0 - abs(length(vUV) - (1.0 - bw)) / bw, 0.0, 1.0);",
    "    q = floor(a * 2.0 + 0.3 + th * 0.35) / 2.0;",
    "  }",
    "  if (q <= 0.0) discard;",
    "  o = vec4(vCol.rgb * vCol.a * q, 1.0);",
    "}"
  ].join("\n");

  /* The finished frame goes through one last pass: colour grading for the part of the cave you are in,
     a stepped vignette, and water that mirrors the scene above it with a slow ripple. */
  var POST_FS = "#version 300 es\nprecision highp float;\n" + [
    "uniform sampler2D uScene;",
    "uniform vec2 uRes;",
    "uniform float uTime;",
    "uniform vec3 uGrade;",
    "uniform vec3 uLift;",
    "uniform float uVig;",
    "uniform vec4 uWater;",
    "uniform vec3 uWaterCol;",
    "out vec4 o;",
    "float bayer(vec2 p) { vec2 m = mod(p, 2.0); return (m.x + m.y * 2.0 == 0.0 ? 0.0 : m.x + m.y * 2.0 == 3.0 ? 0.25 : m.x == 1.0 ? 0.5 : 0.75); }",
    "vec3 at(vec2 p) { return texelFetch(uScene, ivec2(clamp(p, vec2(0.0), uRes - 1.0)), 0).rgb; }",
    "void main() {",
    "  vec2 sp = floor(gl_FragCoord.xy);",
    "  vec3 c = at(sp);",
    "  if (uWater.w > 0.0 && sp.x >= uWater.x && sp.x < uWater.y) {",
    "    float u = (sp.x - uWater.x) / (uWater.y - uWater.x);",
    "    float bottom = uWater.z - uWater.w * pow(sin(3.14159 * u), 0.6);",
    "    if (sp.y < uWater.z && sp.y >= bottom) {",
    "      float d = uWater.z - sp.y;",
    "      float wob = floor(sin(sp.y * 0.8 + uTime * 2.6) * (0.5 + d * 0.05) + 0.5);",
    "      vec3 r = at(vec2(sp.x + wob, uWater.z + d + 1.0));",
    "      c = mix(uWaterCol, r, clamp(0.66 - d * 0.011, 0.3, 0.66));",
    "      float glint = step(0.986, fract(sin(floor((sp.x + uTime * 5.0) / 3.0) * 12.9898 + floor(d / 2.0) * 78.233) * 43758.5453));",
    "      c += glint * 0.14 * step(d, 12.0);",
    "      if (d < 1.0) c = mix(c, vec3(0.78, 0.86, 1.0), 0.3);",
    "    }",
    "  }",
    "  c = c * uGrade + uLift;",
    "  vec2 q = (sp + 0.5) / uRes - 0.5;",
    "  float v = length(q * vec2(1.6, 1.25));",
    "  float vq = floor(clamp((v - 0.52) * 2.2, 0.0, 1.0) * 3.0 + bayer(sp) * 0.7) / 3.0;",
    "  c *= 1.0 - vq * uVig;",
    "  o = vec4(c, 1.0);",
    "}"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + "\n" + src.split("\n").map(function (l, i) { return (i + 1) + ": " + l; }).join("\n"));
    return s;
  }
  function program(vs, fs, attribs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attribs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, "");
      u[name] = gl.getUniformLocation(p, info.name);
    }
    return { p: p, u: u };
  }

  function init(canvas, art) {
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    if (!gl) return false;
    A = art;
    progs.layer = program(FULL_VS, LAYER_FS, ["aPos"]);
    progs.sky = program(FULL_VS, SKY_FS, ["aPos"]);
    progs.sprite = program(SPRITE_VS, SPRITE_FS, ["aPos", "aUV", "aCol", "aLit"]);
    progs.glow = program(GLOW_VS, GLOW_FS, ["aPos", "aUV", "aCol", "aLit"]);
    progs.post = program(FULL_VS, POST_FS, ["aPos"]);
    // full-screen triangle
    var tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    progs.tri = gl.createVertexArray();
    gl.bindVertexArray(progs.tri);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // sprite batch
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
    var st = FLOATS * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, st, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, st, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 32);
    var idx = new Uint16Array(MAXQ * 6);
    for (var q = 0; q < MAXQ; q++) {
      idx[q * 6] = q * 4; idx[q * 6 + 1] = q * 4 + 1; idx[q * 6 + 2] = q * 4 + 2;
      idx[q * 6 + 3] = q * 4; idx[q * 6 + 4] = q * 4 + 2; idx[q * 6 + 5] = q * 4 + 3;
    }
    idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    // textures
    atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art.canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    silTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, silTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WORLD.ROWW, WORLD.ROWS * WORLD.LAYERS.length, 0, gl.RGBA, gl.FLOAT, WORLD.SIL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    return true;
  }

  function resize(w, h) {
    W = w; H = h;
    gl.viewport(0, 0, W, H);
  }

  /* The frame is drawn into this target first, then finished by the post pass. */
  var fbo = null, fboTex = null, fboW = 0, fboH = 0;
  function target() {
    if (fbo && fboW === W && fboH === H) return;
    if (!fbo) { fbo = gl.createFramebuffer(); fboTex = gl.createTexture(); }
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    fboW = W; fboH = H;
  }

  /** Per-frame values shared by every program: camera, lights, ambient, flash. */
  function begin(f) {
    target();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W, H);
    frameState = f;
    nq = 0;
  }

  /** Finishes the frame: grade {grade, lift, vig} and an optional pool {water: [x0, x1, line, depth], waterCol}. */
  function end(p) {
    flush();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    var pr = progs.post;
    gl.useProgram(pr.p);
    gl.uniform2f(pr.u.uRes, W, H);
    gl.uniform1f(pr.u.uTime, frameState.time);
    gl.uniform3fv(pr.u.uGrade, p.grade || [1, 1, 1]);
    gl.uniform3fv(pr.u.uLift, p.lift || [0, 0, 0]);
    gl.uniform1f(pr.u.uVig, p.vig || 0);
    gl.uniform4fv(pr.u.uWater, p.water || [0, 0, 0, 0]);
    gl.uniform3fv(pr.u.uWaterCol, p.waterCol || [0.1, 0.14, 0.26]);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(pr.u.uScene, 2);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(progs.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
  }

  function common(pr) {
    var f = frameState, u = pr.u;
    gl.uniform2f(u.uRes, W, H);
    gl.uniform2f(u.uCam, f.camX, f.camY);
    if (u.uL) {
      var L = new Float32Array(64), C = new Float32Array(48), n = Math.min(16, f.lights.length);
      for (var i = 0; i < n; i++) {
        var l = f.lights[i];
        L[i * 4] = l.sx; L[i * 4 + 1] = l.sy; L[i * 4 + 2] = l.r; L[i * 4 + 3] = l.k;
        C[i * 3] = l.c[0]; C[i * 3 + 1] = l.c[1]; C[i * 3 + 2] = l.c[2];
      }
      gl.uniform4fv(u.uL, L);
      gl.uniform3fv(u.uLC, C);
      gl.uniform1i(u.uNL, n);
    }
    if (u.uAmbCave) gl.uniform3fv(u.uAmbCave, f.ambCave);
    if (u.uAmbDay) gl.uniform3fv(u.uAmbDay, f.ambDay);
    if (u.uMouth) gl.uniform1f(u.uMouth, WORLD.MOUTH);
    if (u.uTime) gl.uniform1f(u.uTime, f.time);
    if (u.uFlash) gl.uniform1f(u.uFlash, f.flash || 0);
    if (u.uFlashCol) gl.uniform3fv(u.uFlashCol, f.flashCol || [1, 1, 1]);
  }

  function sky(sunX, sunY, hill) {
    flush();
    var pr = progs.sky;
    gl.useProgram(pr.p);
    common(pr);
    gl.uniform2f(pr.u.uSun, sunX, sunY);
    gl.uniform1f(pr.u.uHill, hill);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(progs.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function layer(l, offX, offY, cols) {
    flush();
    var pr = progs.layer, L = WORLD.LAYERS[l];
    gl.useProgram(pr.p);
    common(pr);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, silTex);
    gl.uniform1i(pr.u.uSil, 1);
    gl.uniform1i(pr.u.uLayer, l);
    gl.uniform1i(pr.u.uRows, WORLD.ROWS);
    gl.uniform1f(pr.u.uX0, WORLD.X0);
    gl.uniform2f(pr.u.uOff, offX, offY);
    gl.uniform3fv(pr.u.uBaseCave, cols.cave);
    gl.uniform3fv(pr.u.uBaseDay, cols.day);
    gl.uniform3fv(pr.u.uFog, cols.fog);
    gl.uniform3fv(pr.u.uFogDay, cols.fogDay);
    gl.uniform1f(pr.u.uFogK, L.fog);
    gl.uniform1f(pr.u.uDepth, L.depth);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(progs.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------------------------------------------------------------- batched quads */
  function push(x0, y0, x1, y1, u0, v0, u1, v1, c, lit) {
    if (nq >= MAXQ) return;
    var o = nq * 4 * FLOATS;
    var r = c[0], g = c[1], b = c[2], a = c[3] === undefined ? 1 : c[3];
    verts.set([x0, y0, u0, v1, r, g, b, a, lit, x1, y0, u1, v1, r, g, b, a, lit, x1, y1, u1, v0, r, g, b, a, lit, x0, y1, u0, v0, r, g, b, a, lit], o);
    nq++;
  }

  var WHITE = [1, 1, 1, 1];
  /** A sprite with its anchor at screen pixel (x, y); y grows upward. */
  /** Options: lit, col, flip, scale; flat blends col's alpha smoothly instead of dithering it;
   *  clipY hides the part of the sprite below that screen row. */
  function sprite(name, x, y, o) {
    o = o || {};
    var m = o.flat ? "alpha" : "sprite";
    if (mode !== m) setMode(m);
    var s = A.S[name];
    if (!s) return;
    var sc = o.scale || 1, flip = o.flip;
    var ax = flip ? s.w - s.ax : s.ax;
    var x0 = Math.round(x) - ax * sc, y0 = Math.round(y) - (s.h - s.ay) * sc;
    var x1 = x0 + s.w * sc, y1 = y0 + s.h * sc, vb = s.y + s.h;
    if (o.clipY !== undefined && o.clipY > y0) {
      var cut = Math.ceil((Math.round(o.clipY) - y0) / sc);
      if (cut >= s.h) return;
      y0 += cut * sc; vb -= cut;
    }
    if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) return;
    var u0 = s.x, u1 = s.x + s.w;
    if (flip) { var t = u0; u0 = u1; u1 = t; }
    push(x0, y0, x1, y1, u0, s.y, u1, vb, o.col || WHITE, o.lit ? 1 : 0);
  }
  function rect(x, y, w, h, col) {
    if (mode !== "sprite") setMode("sprite");
    var s = A.S.px;
    push(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h), s.x, s.y, s.x + 1, s.y + 1, col, 0);
  }
  function text(str, x, y, col, o) {
    if (mode !== "sprite") setMode("sprite");
    o = o || {};
    var sc = o.scale || 1, w = A.textWidth(str) * sc;
    var cx = Math.round(o.center ? x - w / 2 : x), cy = Math.round(y);
    if (o.shadow !== false) {
      var sh = o.shadowCol || [0.1, 0.07, 0.14, 1];
      textRun(str, cx + sc, cy - sc, sh, sc);
      textRun(str, cx, cy - sc, sh, sc);
      textRun(str, cx + sc, cy, sh, sc);
    }
    textRun(str, cx, cy, col, sc);
    return w;
  }
  function textRun(str, x, y, col, sc) {
    var H9 = 9;
    for (var i = 0; i < str.length; i++) {
      var g = A.glyphs[str[i]] || A.glyphs["?"];
      if (!g) { x += 4 * sc; continue; }
      push(x, y - H9 * sc, x + g.w * sc, y, g.x, g.y, g.x + g.w, g.y + g.h, col, 0);
      x += g.adv * sc;
    }
  }

  function flush() {
    if (!nq) return;
    var pr = mode === "glow" ? progs.glow : progs.sprite;
    gl.useProgram(pr.p);
    common(pr);
    if (mode === "glow") {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
    } else {
      if (mode === "alpha") { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      else gl.disable(gl.BLEND);
      gl.uniform1f(pr.u.uFlat, mode === "alpha" ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(pr.u.uTex, 0);
      gl.uniform1f(pr.u.uAtlas, A.size);
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, nq * 4 * FLOATS));
    gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0);
    nq = 0;
  }

  function setMode(m) {
    if (m !== mode) { flush(); mode = m; }
  }

  /** A soft dithered glow centred on (x, y). */
  function glow(x, y, r, col, k) {
    setMode("glow");
    push(Math.round(x - r), Math.round(y - r), Math.round(x + r), Math.round(y + r), -1, 1, 1, -1, [col[0], col[1], col[2], k], 0);
  }
  /** A shaft of light from (x0, y0) at the top to (x1, y1) at the bottom, w wide. */
  function ray(x0, y0, x1, y1, w, col, k) {
    setMode("glow");
    if (nq >= MAXQ) return;
    var o = nq * 4 * FLOATS, h = w / 2;
    verts.set([
      x1 - h, y1, -1, 1, col[0], col[1], col[2], k, 1,
      x1 + h, y1, 1, 1, col[0], col[1], col[2], k, 1,
      x0 + h * 0.5, y0, 1, 0, col[0], col[1], col[2], k, 1,
      x0 - h * 0.5, y0, -1, 0, col[0], col[1], col[2], k, 1], o);
    nq++;
  }
  /** A beam at any angle, w0 wide at (x0, y0) where it is brightest and w1 wide at (x1, y1). */
  function beam(x0, y0, x1, y1, w0, w1, col, k) {
    setMode("glow");
    if (nq >= MAXQ) return;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    var a = w0 / 2, b = w1 / 2, o = nq * 4 * FLOATS;
    verts.set([
      x1 - nx * b, y1 - ny * b, -1, 1, col[0], col[1], col[2], k, 1,
      x1 + nx * b, y1 + ny * b, 1, 1, col[0], col[1], col[2], k, 1,
      x0 + nx * a, y0 + ny * a, 1, 0, col[0], col[1], col[2], k, 1,
      x0 - nx * a, y0 - ny * a, -1, 0, col[0], col[1], col[2], k, 1], o);
    nq++;
  }
  /** A ring of light of radius r, about px pixels thick. */
  function ring(x, y, r, px, col, k) {
    if (r < 2) return;
    setMode("glow");
    push(Math.round(x - r), Math.round(y - r), Math.round(x + r), Math.round(y + r), -1, 1, 1, -1, [col[0], col[1], col[2], k], 2 + Math.min(0.45, Math.max(0.004, px / 2 / r)));
  }
  function sprites() { setMode("sprite"); }

  return {
    init: init, resize: resize, begin: begin, end: end, sky: sky, layer: layer, sprite: sprite, rect: rect, text: text,
    glow: glow, ray: ray, beam: beam, ring: ring, sprites: sprites, flush: flush,
    size: function () { return [W, H]; }
  };
})();
