// WebGL2：把筆觸疊成畫，再打上顏料厚度與畫布紋理
(() => {
  const HEAD = `#version 300 es
precision highp float;
uniform vec4 cam;   // xyz, 焦距
uniform vec4 view;  // 長寬比, 地平線位移, 俯仰, 側傾
uniform float time;
`;
  const PROJ = `
vec3 toView(vec3 p){ p-=cam.xyz; float c=cos(view.z), s=sin(view.z); return vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); }
vec4 toClip(vec2 xy, float z){ vec2 q=xy*cam.w/z; float c=cos(view.w), s=sin(view.w); q=mat2(c,s,-s,c)*q; q.y+=view.y; return vec4(q.x/view.x,q.y,0.,1.); }
`;
  const strokeVS = HEAD + PROJ + `
layout(location=0) in vec2 q;
layout(location=1) in vec3 pos;
layout(location=2) in vec4 shape;
layout(location=3) in vec4 m;
layout(location=4) in vec3 col;
uniform int kind; uniform float px, drift, wipe;
out vec2 uv; out vec4 tint; out float ink;
void main(){
  uv=vec2(q.x*.5+.5,(q.y*.5+.5+m.y)/4.);
  ink=kind==4?1.:0.;
  if(kind==4) uv=(vec2(mod(m.y,8.),floor(m.y/8.))+vec2(q.x*.5+.5,.5-q.y*.5))/8.; // 字元與星星：8×8 的圖集
  float c=cos(m.x), s=sin(m.x); mat2 R=mat2(c,s,-s,c);
  if(kind==3){
    float on=smoothstep(m.z,m.z+.2,wipe);
    vec2 p=pos.xy*vec2(view.x,1.)+R*(vec2((q.x+1.)*on-1.,q.y*(.3+.7*on))*shape.zw);
    gl_Position=on<.01?vec4(2,2,2,1):vec4(p.x/view.x,p.y,0,1); tint=vec4(col,1); return;
  }
  vec3 w=pos;
  if(kind==1){ float r=m.z; w.x=mod(w.x+drift+r,2.*r)-r; }
  vec3 v=toView(w);
  if(v.z<.35){ gl_Position=vec4(2,2,2,1); tint=vec4(0); return; }
  vec2 half_=max(shape.zw, vec2(1.7,.75)*px*v.z/cam.w);
  if(kind==1) half_*=1.+.05*sin(time*.5+m.w*40.);
  vec2 l=R*(q*half_)+shape.xy;
  vec3 c3=col;
  if(kind==0 && v.z<700.){
    float gust=sin(time*1.3+pos.x*.35+pos.z*.22)+.5*sin(time*2.3+m.w*30.);
    l.x+=(q.x+1.)*.5*m.z*gust*(half_.x*2.2);
    // 雲影緩緩掃過草地
    float n=sin(pos.x*.045-time*.06)+sin(pos.z*.06+pos.x*.02+time*.035)+sin(pos.x*.09+pos.z*.03-time*.045);
    c3*=mix(vec3(.7,.76,.88),vec3(1.05,1.03,.98),smoothstep(-1.1,.3,n));
  }
  gl_Position=toClip(v.xy+l,v.z);
  tint=vec4(c3,smoothstep(.35,1.4,v.z)*(kind==2||kind==4?1.-m.z:1.)); // 動物層的 m.z 是透明度（塵土用）
}`;
  const strokeFS = `#version 300 es
precision mediump float;
uniform sampler2D tex; in vec2 uv; in vec4 tint; in float ink; out vec4 o;
void main(){ vec4 t=texture(tex,uv); float a=smoothstep(.12,.62,t.a)*tint.a; if(a<.01) discard; o=vec4(tint.rgb*mix(.8+.4*t.r,.2+.85*t.r,ink),a); }`;

  const quadVS = `#version 300 es
layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q*.5+.5; gl_Position=vec4(q,0,1); }`;
  const skyFS = HEAD + `
uniform vec4 sky[5]; uniform vec4 land[5]; in vec2 uv; out vec4 o;
vec3 ramp(vec4 g[5], float x){ vec3 c=g[0].rgb; for(int i=1;i<5;i++) c=mix(c,g[i].rgb,clamp((x-g[i-1].a)/(g[i].a-g[i-1].a),0.,1.)); return c; }
void main(){
  vec2 p=(uv*2.-1.)*vec2(view.x,1.); p.y-=view.y; float c=cos(view.w), s=sin(view.w); p=mat2(c,-s,s,c)*p;
  float e=tan(atan(p.y/cam.w)+view.z);
  o=vec4(e>0.?ramp(sky,e):ramp(land,-e),1);
}`;
  const spriteVS = HEAD + PROJ + `
layout(location=0) in vec2 q; uniform vec3 at; uniform vec2 size, pivot; uniform float rot; out vec2 uv;
void main(){
  uv=vec2(q.x*.5+.5,.5-q.y*.5); vec3 v=toView(at); if(v.z<.3){ gl_Position=vec4(2,2,2,1); return; }
  vec2 l=q*size-pivot; float c=cos(rot), s=sin(rot); l=mat2(c,s,-s,c)*l+pivot; gl_Position=toClip(v.xy+l,v.z);
}`;
  const spriteFS = `#version 300 es
precision mediump float;
uniform sampler2D tex; uniform float gain, fade; in vec2 uv; out vec4 o; void main(){ vec4 t=texture(tex,uv); o=vec4(t.rgb*gain,t.a)*fade; }`;

  const postFS = HEAD + `
uniform sampler2D tex; uniform vec2 res; uniform float rush, fill; in vec2 uv; out vec4 o;
float L(vec2 p){ return dot(texture(tex,p).rgb,vec3(.3,.55,.15)); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec3 c=texture(tex,uv).rgb;
  if(rush>.002){ // 起飛時由中心向外拖曳
    vec2 d=(uv-vec2(.5,.5+view.y*.5)); float w=1.; float far=dot(d,d)*4.;
    for(int i=1;i<9;i++){ c+=texture(tex,uv-d*rush*min(far,1.)*float(i)/8.).rgb; w+=1.; } c/=w;
  }
  vec2 e=vec2(1.1)/res*max(1.,res.y/900.);
  vec2 g=vec2(L(uv+vec2(e.x,0))-L(uv-vec2(e.x,0)), L(uv+vec2(0,e.y))-L(uv-vec2(0,e.y)));
  vec3 n=normalize(vec3(-g*2.1,1.)), l=normalize(vec3(-.5,.62,.75));
  float k=1.-rush*2.;
  float diff=clamp(dot(n,l)/l.z,.55,1.5);
  c*=mix(1.,diff,.6*max(k,0.));
  c+=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),60.)*.05*max(k,0.)*smoothstep(.02,.1,length(g));
  c=mix(c,vec3(1.,.965,.89),fill);
  // 畫布經緯線
  vec2 f=gl_FragCoord.xy*(900./max(res.y,900.));
  c*=1.+.022*sin(f.x*1.9+sin(f.y*.6)*.4)*sin(f.y*1.9)+(hash(gl_FragCoord.xy)-.5)*.022;
  vec2 v=uv-.5; c*=1.-dot(v,v)*.42;
  c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.1);
  o=vec4(c,1);
}`;

  P.Renderer = class {
    constructor(canvas) {
      const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('WebGL2 unavailable');
      this.canvas = canvas;
      this.ps = { stroke: this.program(strokeVS, strokeFS), sky: this.program(quadVS, skyFS), sprite: this.program(spriteVS, spriteFS), post: this.program(quadVS, postFS) };
      this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const b = P.brushTexture();
      this.brush = this.texture(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, b.w, b.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, b.data));
      this.target = gl.createTexture(); this.fbo = gl.createFramebuffer();
      gl.enable(gl.BLEND);
    }
    program(vs, fs) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    }
    texture(upload) {
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); upload(); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    image(cv) {
      const gl = this.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const t = this.texture(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t;
    }
    layer(data, old) {
      const gl = this.gl, b = old ? old.b : gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return { b, n: data.length / P.STRIDE };
    }
    resize(w, h) {
      const gl = this.gl; this.canvas.width = w; this.canvas.height = h; this.w = w; this.h = h;
      gl.bindTexture(gl.TEXTURE_2D, this.target); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.target, 0);
    }
    use(name) {
      const gl = this.gl, s = this.ps[name], c = this.cam; gl.useProgram(s.p);
      if (s.u.cam) gl.uniform4f(s.u.cam, c.x, c.y, c.z, P.FOCAL);
      if (s.u.view) gl.uniform4f(s.u.view, this.w / this.h, c.shift, c.pitch, c.roll);
      if (s.u.time) gl.uniform1f(s.u.time, this.time);
      return s.u;
    }
    begin(cam, time, sky, land) {
      const gl = this.gl; this.cam = cam; this.time = time;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.w, this.h);
      const u = this.use('sky'), f = s => new Float32Array(s.flatMap(([p, c]) => [...c, p]));
      gl.uniform4fv(u.sky, f(sky)); gl.uniform4fv(u.land, f(land));
      gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
    }
    strokes(layer, kind = 0, o = {}) {
      const gl = this.gl, from = o.from || 0, n = (o.to ?? layer.n) - from; if (n <= 0) return;
      const u = this.use('stroke'); gl.uniform1i(u.kind, kind); gl.uniform1f(u.px, 2 / this.h);
      gl.uniform1f(u.drift, o.drift || 0); gl.uniform1f(u.wipe, o.wipe || 0);
      gl.bindTexture(gl.TEXTURE_2D, o.tex || this.brush); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, layer.b); const st = P.STRIDE * 4;
      [[1, 3, 0], [2, 4, 3], [3, 4, 7], [4, 3, 11]].forEach(([i, k, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, st, from * st + off * 4); gl.vertexAttribDivisor(i, 1); });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    }
    dynamic(data, count, slot = 'dyn') {
      const gl = this.gl; const d = this[slot] ||= { b: gl.createBuffer(), n: 0 };
      gl.bindBuffer(gl.ARRAY_BUFFER, d.b); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * P.STRIDE), gl.DYNAMIC_DRAW);
      d.n = count; return d;
    }
    sprite(tex, at, size, rot = 0, pivot = [0, 0], gain = 1, fade = 1) {
      const gl = this.gl, u = this.use('sprite'); gl.bindTexture(gl.TEXTURE_2D, tex); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform3f(u.at, ...at); gl.uniform2f(u.size, ...size); gl.uniform2f(u.pivot, ...pivot); gl.uniform1f(u.rot, rot); gl.uniform1f(u.gain, gain); gl.uniform1f(u.fade, fade);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    finish(rush, fill) {
      const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
      const u = this.use('post'); gl.bindTexture(gl.TEXTURE_2D, this.target);
      gl.uniform2f(u.res, this.w, this.h); gl.uniform1f(u.rush, rush); gl.uniform1f(u.fill, fill);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
    }
  };
})();
