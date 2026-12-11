import * as T from './three.js';
const quadVertex = `varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const filter = `varying vec2 tc;uniform sampler2D light;uniform float first;uniform vec2 size;
void main(){
 vec2 s=size;
 vec3 v=texture2D(light,tc).rgb*.25;
 v+=.125*(texture2D(light,tc+vec2(s.x,s.y)).rgb+texture2D(light,tc+vec2(-s.x,s.y)).rgb+texture2D(light,tc+vec2(s.x,-s.y)).rgb+texture2D(light,tc-s).rgb);
 v+=.0625*(texture2D(light,tc+vec2(2.*s.x,0.)).rgb+texture2D(light,tc-vec2(2.*s.x,0.)).rgb+texture2D(light,tc+vec2(0.,2.*s.y)).rgb+texture2D(light,tc-vec2(0.,2.*s.y)).rgb);
 if(first>.5)v=pow(clamp(v,0.,1.21),vec3(3.7))*smoothstep(.35,.94,max(v.r,max(v.g,v.b)));
 gl_FragColor=vec4(v,1.);
}`;
const grade = `varying vec2 tc;
uniform sampler2D capture,nearGlow,midGlow,farGlow,broad;
uniform vec3 solar;uniform float aspect,timeOfDay;
uniform float send,powered,spin,tick,raySpread;
uniform mat3 toWorld;
uniform vec3 eye;
// Integrate the rotating beam only through visible air, from the lens
// to the first surface. Narrow the interval about its nearest approach.
float beacon(vec2 ndc,float depth){
   if(powered<.001) return 0.;
   vec3 ray=toWorld*vec3(ndc*vec2(aspect,1.)*raySpread,-1.);
   float extent=length(ray)*depth;
   ray=normalize(ray);
   vec3 origin=eye-vec3(-6.4,8.45,-8.2);
   vec3 axis=vec3(-sin(spin),0.,-cos(spin));
   float along=dot(axis,origin), speed=dot(axis,ray);
   vec3 v=origin-axis*along, d=ray-axis*speed;
   float w=dot(d,d), nearest=clamp(-dot(v,d)/max(w,.00001),.0,extent);
   vec3 rad=v+d*nearest;
   if(dot(rad,rad)>42.)return .0;
   float foot=clamp(along+nearest*speed,0.,52.);
   float width=.257+.057*foot;
   float spread=2.32*width/max(.073,sqrt(w)-.042);
   float lo=max(.0,nearest-spread), hi=min(extent,nearest+spread);
   if(hi<lo+.0001) return 0.;
   float stride=(hi-lo)/18., glow=0.;
   for(int j=0;j<18;j++){
     float t=lo+stride*(.5+float(j));
     float stepLength=along+t*speed;
     vec3 q=v+d*t;
     float sigma=.246+.056*max(0.,stepLength);
     float optical=exp(-dot(q,q)/(sigma*sigma));
     float taper=smoothstep(.44,1.46,stepLength)*(1.-smoothstep(12.,54.,stepLength));
     glow+=optical*taper*stride*exp(-.054*max(0.,stepLength))/sigma;
   }
   float facing=pow(max(0.,-speed),12.);
   float energy=(.306+.57*send)*powered;
   return (1.-exp(-glow*.12))*energy*(5.36+1.49*facing);
}
uniform float burst,focus,weather,focal;
uniform sampler2D depth;
float zDepth(vec2 uv){return .064/(1.-texture2D(depth,uv).x*.999854545);}
vec3 tone(vec3 v){
 vec3 top=max(vec3(0.),v-.77);
 return min(vec3(.77),v)+.23*(1.-exp(-top*4.35));
}
void main(){
 vec3 source=clamp(texture2D(capture,tc).rgb,0.,5.);
 if (focal>.0){
   float z=zDepth(tc);
   float blur=clamp(abs(focal-z)/z-.05,0.,1.);
   vec3 scatter=vec3(0.);float sum=0.;
   for(int j=0;j<28;j++){
     float k=float(j)+.5;
     vec2 off=vec2(cos(k*2.4)/aspect,sin(k*2.4))*sqrt(k/28.);
     vec2 sampleUV=tc+off*blur*.015;
     float amount=smoothstep(-.08,.12,abs(focal/zDepth(sampleUV)-1.)-.16*blur);
     vec3 col=clamp(texture2D(capture,sampleUV).rgb,0.,5.);
     float w=amount*(.5+max(col.r,col.b));
     scatter+=col*w;sum+=w;
   }
   source=(scatter+source)/(1.+sum);
 }
 vec3 sharp=texture2D(nearGlow,tc).rgb;
 vec3 mid=texture2D(midGlow,tc).rgb;
 vec3 diffuse=texture2D(farGlow,tc).rgb;
 vec3 warm=texture2D(broad,tc).rgb;
 vec3 bloom=sharp*.105+mid*.24+diffuse*.29+warm*.36;
 vec2 delta=solar.xy-tc;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float shaft=0.;
 if(solar.z>0.){
   for(int i=0;i<12;i++){
     vec2 p=tc+delta*((float(i)+seed)/13.5);
     shaft+=texture2D(midGlow,p).r;
   }
 }
 float dist=length(delta*vec2(aspect,1.));
 vec3 shafts=vec3(1.,.57,.157)*shaft*.026*exp(-dist*3.7)*(1.-timeOfDay);
 vec2 c=tc-.5;
 float vignet=clamp(dot(c,c)*1.48,0.,1.);
 vec3 color=source;
 float beam=beacon(2.*tc-1.,zDepth(tc));
 color+=mix(vec3(.387,.726,1.),vec3(1.,.64,.317),weather)*beam;
 color=max((color-vec3(.235,.199,.165))*vec3(1.144,1.153,1.139)+vec3(.217,.19,.162),vec3(.001));
 color+=bloom*(.60+.44*weather)+shafts*(1.-weather);
 color+=weather*vec3(.011,.038,.049);
 float luminance=dot(color,vec3(.229,.639,.132));
 color=mix(vec3(luminance),color,1.107);
 color=tone(max(color,vec3(.004)))+vec3(.004,.009,.022);
 color*=1.-vignet*(.43+.31*focus);
 color+=.008*(seed-.5);
 color+=vec3(1.,.71,.336)*burst*(1.-vignet);
 gl_FragColor=vec4(color,1.);
}`;
export function lens(renderer, u, offline) {
  const hdr = !!renderer.extensions.get('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const msaa =
    renderer.capabilities.maxSamples >= 4 && (offline || !matchMedia('(pointer:coarse)').matches);
  const target = new T.WebGLRenderTarget(2, 2, { type, samples: msaa ? 4 : 0 });
  target.depthTexture = new T.DepthTexture(2, 2);
  const pyramid = Array.from(
    { length: 6 },
    () => new T.WebGLRenderTarget(2, 2, { type, depthBuffer: false }),
  );
  const mat = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: quadVertex,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
  const reduce = mat(filter, {
    light: { value: null },
    first: { value: 0 },
    size: { value: new T.Vector2() },
  });
  const solar = new T.Vector3(),
    finish = mat(grade, {
      solar: { value: solar },
      eye: { value: new T.Vector3() },
      toWorld: { value: new T.Matrix3() },
      raySpread: { value: 1 },
      powered: u.powered,
      send: u.send,
      spin: u.spin,
      tick: u.tick,
      capture: { value: target.texture },
      aspect: { value: 1 },
      nearGlow: { value: pyramid[0].texture },
      midGlow: { value: pyramid[1].texture },
      farGlow: { value: pyramid[3].texture },
      broad: { value: pyramid[5].texture },
      timeOfDay: u.timeOfDay,
      burst: u.burst,
      focus: u.focus,
      weather: u.weather,
      focal: u.focal,
      depth: { value: target.depthTexture },
    });
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), reduce);
  q.frustumCulled = false;
  function resize(w, h) {
    target.setSize(w, h);
    finish.uniforms.aspect.value = w / h;
    for (let r of pyramid) r.setSize((w = Math.max(2, w >> 1)), (h = Math.max(2, h >> 1)));
  }
  function draw(scene, camera) {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    q.material = reduce;
    let last = target;
    for (let r of pyramid) {
      reduce.uniforms.light.value = last.texture;
      reduce.uniforms.first.value = +(last === target);
      reduce.uniforms.size.value.set(0.976 / last.width, 0.976 / last.height);
      renderer.setRenderTarget(r);
      renderer.render(q, ortho);
      last = r;
    }
    solar.copy(u.sun.value).multiplyScalar(259).add(camera.position).project(camera);
    solar.set(
      0.5 + 0.5 * solar.x,
      0.5 + 0.5 * solar.y,
      solar.z < 1 && Math.abs(solar.x) < 1.18 && Math.abs(solar.y) < 1.1 ? 1 : 0,
    );
    finish.uniforms.eye.value.copy(camera.position);
    finish.uniforms.toWorld.value.setFromMatrix4(camera.matrixWorld);
    finish.uniforms.raySpread.value = 1 / camera.projectionMatrix.elements[5];
    q.material = finish;
    renderer.setRenderTarget(null);
    renderer.render(q, ortho);
  }
  return { resize, draw };
}
