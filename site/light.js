// A small, dependency-free, 3D point renderer. Coordinates are quantized by src/clouds.py.
export const COUNT = 100000;
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 prevXY;
layout(location=1) in vec4 prevZRGB;
layout(location=2) in vec2 nextXY;
layout(location=3) in vec4 nextZRGB;
uniform vec4 clock; // stage width, height, time, interpolation
uniform vec4 info;  // two shape numbers, stillness, export mode
uniform vec4 hand;  // fingertip xy, force, motion phase
uniform vec2 camera;
out vec3 light;
out float size;
float rnd(float x){vec3 p=fract(vec3(x)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec2 turn(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
vec3 place(vec2 xy,float z,float shape,float t,float v){
  vec3 p=vec3((xy-.5)*3.,(z-.5)*3.269);
  if(shape<.5) {p.x+=.019;p.y-=.029;}
  else if(shape<1.5) {p.xy=turn(p.xy,.25*t);p.xy*=1.+.037*sin(t*3.6+length(p.xy));}
  else if(shape<2.5) {p.xy=turn(p.xy,.29*t);p.yz=turn(p.yz,.24*sin(t*.97));}
  else if(shape<3.5) {
      p.xy-=vec2(.03,.118);
      float wing=sign(p.x)*(.32*sin(t*5.)+.17*sin(t*2.1));
      p.xz=turn(p.xz,wing);
      p.xy=turn(p.xy,.11*sin(t*1.7));p.y+=.05*sin(t*2.);
  } else p.xy*=.95;
  p.xz=turn(p.xz,camera.x+.072*sin(t*.735));
  p.yz=turn(p.yz,camera.y+.040*sin(t*1.073));
  p.xy*=4.6/(4.6-p.z*.55);
  return p;
}
void main(){
  float id=float(gl_VertexID),h=rnd(id+13.),k=rnd(id+10231.),j=rnd(id+8.);
  float t=clock.z*(1.-info.z);
  float u=smoothstep(.0+.14*k,.86+.14*k,clock.w);
  vec3 p=mix(place(prevXY,prevZRGB.x,info.x,t,h),place(nextXY,nextZRGB.x,info.y,t,h),u);
  vec3 color=mix(prevZRGB.yzw,nextZRGB.yzw,u);
  float amp=sin(u*3.1415926);
  p.xy=turn(p.xy,amp*(.45+.83*length(p.xy)));
  p.xy+=amp*vec2(sin(id*1.63),cos(id*4.52))*(.16+.26*k);
  float span=min(clock.x*.485,clock.y*.432);
  if(info.w>.5)span=clock.x*.462;
  vec2 pos=p.xy*span;
  pos.y+=clock.y*mix(.044,.0,info.w);
  vec2 offset=pos/span-hand.xy;
  float d=length(offset);
  float falloff=exp(-d*d*4.);
  float push=hand.z*(falloff*.87+.09)*(h*.84+.19);
  float speed=hand.w*1.6;
  pos+=turn(offset/(d+.0001),push*(1.5+.4*k)+.6*sin(speed+k*6.28))*push*span;
  pos+=push*span*vec2(sin(speed+h*23.),cos(speed+k*11.))*.36;
  float photo=mix(step(3.5,info.x),step(3.5,info.y),u);
  pos+=span*mix(.0045,.00155,photo)*vec2(sin(t*1.7+19.*h),cos(t*1.4+17.*k));
  float flicker=.78+.23*sin(h*98.+t*(1.+k*3.));
  float rare=pow(j,155.);
  float s=(.81+1.13*k+rare*2.67)*sqrt(span/283.);
  size=clamp(s*2.79,2.,16.);
  light=pow(max(color,vec3(.0)),vec3(2.02))*(.336+1.89*h*h)*(.38+1.78*rare)*flicker*sqrt(span/317.);
  // Preserve thin dark features when the visitor's own image settles.
  light=mix(light,pow(color,vec3(1.84))*(.277+.38*h+.64*rare)*(.9+.20*flicker)*sqrt(span/317.),photo);
  light*=1.+.55*push;
  gl_Position=vec4(pos*2./clock.xy,0.,1.);
  gl_PointSize=size;
}`;
const pigment = `#version 300 es
precision highp float;
in vec3 light;
in float size;
out vec4 col;
void main(){
  vec2 v=gl_PointCoord*2.-1.;
  float r=dot(v,v);
  float star=exp(-r*10.)+.081*exp(-r*4.);
  if(size>7.)star+=.20*exp(-min(abs(v.x),abs(v.y))*41.)*max(0.,1.-r);
  col=vec4(star*light,1.);
}`;
const plane = `#version 300 es
out vec2 uv;
void main(){
  vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=c;gl_Position=vec4(2.*c-1.,0.,1.);
}`;
const develop = `#version 300 es
precision highp float;
uniform sampler2D base;
uniform vec2 resolution;
uniform float time,portrait;
in vec2 uv;
out vec4 col;
float rnd(vec2 x){vec3 p=fract(x.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){
  vec3 sharp=textureLod(base,uv,0.).rgb;
  vec3 color=sharp*1.51+.67*textureLod(base,uv,1.).rgb+.76*textureLod(base,uv,2.).rgb+.94*textureLod(base,uv,4.).rgb+1.10*textureLod(base,uv,5.).rgb;
  vec3 relief=sharp*1.92+1.26*textureLod(base,uv,1.).rgb+1.59*textureLod(base,uv,2.).rgb+.59*textureLod(base,uv,3.).rgb+.28*textureLod(base,uv,4.).rgb;
  color=mix(color,relief,portrait);
  color=pow(1.-exp(-color*1.18),vec3(mix(.685,.729,portrait)));
  float r=length(uv-.5);
  color+=vec3(.011,.018,.04)+vec3(.016,.034,.062)*exp(-10.*r*r);
  vec2 p=gl_FragCoord.xy/(resolution.y*.036);
  float l=rnd(floor(p));
  float dist=length(fract(p)-.13-.74*vec2(rnd(floor(p)*.9),l));
  color+=vec3(.65,.82,1.)*step(.75,l)*(.61+.26*sin(time*1.6+l*148.))*exp(-dist*dist*666.);
  col=vec4(color,1.);
}`;

export class Sky {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      preserveDrawingBuffer: true,
    }));
    if (!gl) throw Error('WebGL 2 is unavailable');
    function program(a, b) {
      const p = gl.createProgram();
      for (const [type, src] of [
        [gl.VERTEX_SHADER, a],
        [gl.FRAGMENT_SHADER, b],
      ]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    this.draw = program(vertex, pigment);
    this.paint = program(plane, develop);
    this.bindings = {};
    for (const k of ['clock', 'hand', 'info', 'camera'])
      this.bindings[k] = gl.getUniformLocation(this.draw, k);
    for (const k of ['resolution', 'time', 'portrait'])
      this.bindings[k] = gl.getUniformLocation(this.paint, k);
    this.clouds = [];
    this.fbo = gl.createFramebuffer();
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.points = gl.createVertexArray();
  }
  size(w, h) {
    if (this.w === w && this.h === h) return;
    const gl = this.gl;
    this.w = this.canvas.width = w;
    this.h = this.canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('No framebuffer');
  }
  put(id, binary) {
    if (binary.byteLength !== COUNT * 8) throw Error('Incomplete cloud');
    const gl = this.gl;
    this.remove(id);
    const b = (this.clouds[id] = gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, binary, gl.STATIC_DRAW);
  }
  remove(id) {
    if (this.clouds[id]) this.gl.deleteBuffer(this.clouds[id]);
    this.clouds[id] = undefined;
  }
  render(t, from, to, m, hand = [0, 0, 0, 0], camera = [0, 0], still = false, record = false) {
    const { gl, w, h, bindings: u } = this;
    if (!this.clouds[from] || !this.clouds[to]) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.draw);
    gl.bindVertexArray(this.points);
    [from, to].forEach((id, slot) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.clouds[id]);
      gl.enableVertexAttribArray(slot * 2);
      gl.enableVertexAttribArray(slot * 2 + 1);
      gl.vertexAttribPointer(slot * 2, 2, gl.UNSIGNED_SHORT, true, 8, 0);
      gl.vertexAttribPointer(slot * 2 + 1, 4, gl.UNSIGNED_BYTE, true, 8, 4);
    });
    gl.uniform4f(u.clock, w, h, t, m);
    gl.uniform4f(u.info, from, to, still ? 1 : 0, record ? 1 : 0);
    gl.uniform4fv(u.hand, hand);
    gl.uniform2fv(u.camera, camera);
    gl.drawArrays(gl.POINTS, 0, COUNT);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(this.paint);
    gl.uniform2f(u.resolution, w, h);
    gl.uniform1f(u.time, still ? 0 : t);
    gl.uniform1f(u.portrait, (from === 4 ? 1 - m : 0) + (to === 4 ? m : 0));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
