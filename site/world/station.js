// Number 63, the last watch. A pair of windings, four struck lamps and the
// Fresnel barrel share the pulse that drives the score and the distant reply.
import * as T from './three.js';
import { common, random } from './light.js';
const tau = 2 * Math.PI;
export const TX = -6.4,
  TZ = -8.2,
  TY = 8.45,
  Z = 6.52;
export const keys = [-0.495, -0.165, 0.165, 0.495];
const metal =
  common +
  `
uniform vec4 lamps;
uniform float send, powered, spin;
varying vec3 n;
varying float material,id,occlude;
void main() {
  vec3 V=normalize(cameraPosition-pos),N=normalize(n);
  if(dot(N,V)<0.)N=-N;
  vec3 R=reflect(-V,N);
  float f=pow(max(0.,1.-abs(dot(N,V))),3.);
  float t=material;
  vec3 light=vec3(1.,.46,.119);
  vec3 ice=vec3(.16,.73,1.);
  vec3 color=vec3(0.);
  float key=id<-.5 ? 0. : id <.5?lamps.x:id<1.5?lamps.y:id<2.5?lamps.z:lamps.w;
  float dist=distance(pos,cameraPosition);
  vec2 p=vec2(.95*pos.x-.6*pos.z,pos.y+.53*pos.z+.21*pos.x);
  vec2 q=p*vec2(19.,21.);
  float small=hills(q+.6*hills(2.*q));
  float patina=hills(p*6.1+.15*small);
  float groove=noise2(vec2(p.x*58.,(pos.y+.024*p.x)*816.));
  N=normalize(N+.039*vec3(small-.44,.55-groove,.52-small));
  float top=dot(N,vec3(.26,.8,-.5))*.5+.5;
  float wet=pow(max(0.,dot(N,normalize(V+vec3(-.1,.7,-1.)))),58.);
  float soft=.5+.5*R.y;
  vec3 env=mix(vec3(.045,.062,.081),vec3(.27,.45,.61),soft*soft);
  env+=vec3(.35,.76,1.)*exp(-sq((R.x+.63)/.12))*smoothstep(-.45,.53,R.y);
  env+=vec3(.39,.75,.98)*exp(-sq((R.y-.67)/.091));
  env+=vec3(1.,.60,.205)*(1.18*exp(-sq((R.y-.112)/.114))+.51*exp(-sq((R.x-.42)/.127)));
  env+=vec3(.93,.85,.74)*exp(-sq((R.x+.32)/.024))*.59;
  vec3 pulse=vec3(0.);
  if(pos.z>4.9){
   for(int i=0;i<4;i++){
    float a=lamps[i];
    vec3 d=vec3(-.495+.33*float(i),1.236,6.52)-pos;
    float m=length(d);
    vec3 L=d/max(.0001,m);
    float w=pow(max(0.,dot(R,L)),7.);
    pulse+=mix(ice,light,step(0.,a))*(abs(a)+.019)*(.044+.34*w+.158*max(0.,dot(N,L)))/(.7+11.*m*m);
   }
  }
  if (t<.5) {
    // Marine bronze. Bands of light graze circular turn marks in the surface.
    vec3 bronze=mix(vec3(.58,.26,.094),vec3(.97,.672,.33),patina);
    color=(.086+.13*top)*bronze+env*bronze*(.29+.32*small+.32*f);
    color*=.67+.36*groove+.22*small;
    color=mix(color,vec3(.057,.238,.211)*(.68+top),smoothstep(.57,.85,patina+.146*small)*.85);
    color+=wet*vec3(.71,.57,.34)+pulse*1.92;
  } else if(t<1.5) {
    color=vec3(.024,.036,.056)*(.65+top)+env*(.068+.33*f+.04*small)+pulse*1.41;
    color+=vec3(.088,.053,.03)*smoothstep(.47,.86,small);
  } else if(t<2.5) {
    // Smoked quartz with an optically bright core and a cool reflected rim.
    vec3 col=mix(ice,light,step(0.,key));
    float line=pow(max(0.,dot(N,V)),6.);
    float phase=3.*pos.y+id*3.;
    float glass=exp(-sq((R.x-.72)/.081))*smoothstep(-.71,.71,R.z);
    color=vec3(.024,.081,.107)+env*(.092+.71*f+.22*glass);
    color+=col*(.06+.51*abs(key))*pow(1.-abs(N.y),2.)*line;
    color+=col*abs(key)*(.81+1.71*line+.54*sin(phase));
    color+=vec3(.7,.83,1.)*(glass*.42+.11*smoothstep(.6,.9,patina));
    color+=pulse*.39;
  } else if(t<3.5) {
    // Salt-stained masonry.
    vec2 a=vec2(atan(pos.x+6.4,pos.z+8.2)*3.18,pos.y*3.82);
    a.x+=mod(floor(a.y),2.)*.5;
    vec2 b=abs(fract(a+.024*small)-.5);
    float mortar=smoothstep(.432,.497,max(b.x,b.y));
    color=mix(vec3(.21,.251,.268),vec3(.58,.50,.399),noise2(floor(a)*.8));
    color*=(.47+.41*top+.25*small)*(1.-.53*mortar)*(.57+.69*patina);
    color*=mix(vec3(1.),vec3(.46,.62,.77),timeOfDay);
    color+=max(0.,dot(N,sun))*vec3(.67,.4,.14);
    color+=vec3(.172,.245,.27)*wet;
    color*=.52+.48*smoothstep(.0,1.22,pos.y);
  } else if(t<4.5) {
    float angle=atan(pos.x+6.4,pos.z+8.2);
    if(pos.y>7.6){
      float barrel=smoothstep(.02,.98,.5+.5*cos(2.*(angle-spin)));
      float heat=exp(-sq((pos.y-8.45)/.433));
      float prisms=.54+.46*pow(abs(dot(N,V)),4.);
      float depth=.72+.28*cos((pos.y-8.45)*108.7);
      float focus=.41+1.45*pow(max(0.,cos(angle-spin)),8.);
      color=mix(vec3(.474,.126,.031),vec3(1.83,1.16,.456),sat(.31*barrel+.31*prisms+.39*heat));
      color*= (.57+focus*.69+abs(send)*.53)*(.38+.63*depth);
      color+=vec3(1.43,.812,.379)*pow(heat*prisms,3.)+env*(.094+.46*f);
      color*=.79+.36*small;
    }else{
      float glass=.8+.2*sin(angle*73.+pos.y);
      color=light*(.49+.62*powered+1.01*abs(send))*glass*(.37+.61*small)+env*.177;
    }
    color=mix(.067*env,color,max(powered,abs(send)));
    if(powered<.11 && send<.1)color*=vec3(.24,.67,1.);
    if(pos.z<0. && weather<.42)color=mix(color,vec3(.18,.76,1.16)*max(color.r,color.g),1.-smoothstep(.02,.42,weather));
  } else if(t<5.5) {
    vec2 st=vec2(pos.x*1.71,pos.z*16.+.48*noise2(p*29.));
    color=mix(vec3(.037,.029,.038),vec3(.34,.143,.047),hills(st*4.))*(.49+.44*top);
    color+=.052*env+pulse*1.76;
  } else if(t<6.5) {
    color=mix(vec3(.038,.141,.152),vec3(.183,.113,.093),patina)*(.5+.6*top)+env*(.16+.33*f);
    color+=pulse;
  } else if(t>7.5) {
    color=mix(vec3(.032,.043,.08),vec3(.207,.24,.296),patina)*(.436+top*.76)*(.23+.87*small+.19*groove);
    color+=pow(f,1.32)*env*.123+wet*.16;
    color+=vec3(.039,.186,.21)*exp(-abs(pos.y-.04)*12.)*(.53+small);
  } else {
    color=mix(ice,light,step(0.,key))*(.28+abs(key)*2.9)+pulse;
  }
  if(pos.z<0. && (t<3.5 || t>4.5))color=mix(color,color*vec3(.24,.40,.62),weather);
  color*=occlude;
  if(any(isnan(color)))color=env*.22;
  gl_FragColor=vec4(mix(color,haze(color,pos),smoothstep(2.,45.,dist)*.82),1.);
}`;
export function station(scene, u) {
  const { PI, sin, cos } = Math,
    seed = random(338),
    verts = [],
    normals = [],
    details = [],
    ix = [];
  let key = -1;
  function add(geom, mat, x, y, z, rx = 0, ry = 0, rz = 0, ao = 1) {
    if (rx) geom.rotateX(rx);
    if (rz) geom.rotateZ(rz);
    if (ry) geom.rotateY(ry);
    geom.translate(x, y, z);
    const start = verts.length / 3;
    for (let v of geom.attributes.position.array) verts.push(v);
    for (let v of geom.attributes.normal.array) normals.push(v);
    for (let j = 0; j < geom.attributes.position.count; j++) details.push(mat, key, ao);
    if (geom.index) for (let k of geom.index.array) ix.push(start + k);
    else for (let j = start; j < verts.length / 3; j++) ix.push(j);
    geom.dispose();
  }
  const box = (k, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, oc = 1) =>
    add(new T.BoxGeometry(w, h, d), k, x, y, z, rx, ry, rz, oc);
  const cylinder = (k, x, y, z, rt, rb, h, n = 48, rx = 0, rz = 0) =>
    add(new T.CylinderGeometry(rt, rb, h, n), k, x, y, z, rx, 0, rz);
  const ring = (k, x, y, z, r, w, n = 64, ax = PI / 2, rot = 0) =>
    add(new T.TorusGeometry(r, w, 9, n), k, x, y, z, ax, rot);
  const dome = (k, x, y, z, w, h, d) => {
    const g = new T.SphereGeometry(1, 40, 20);
    g.scale(w, h, d);
    add(g, k, x, y, z);
  };
  const pier = (k, y, rt, rb, h) => cylinder(k, TX, y, TZ, rt, rb, h, 64);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 1.42 + seed() * 1.09;
    const g = new T.DodecahedronGeometry(0.396 + seed() * 0.64, 1);
    g.scale(1.39, 0.47 + seed() * 0.63, 1.17);
    const att = g.attributes.position;
    for (let j = 0; j < att.count; j++) {
      const d =
        1 + 0.204 * sin(att.getX(j) * 5.91 + a) * cos(att.getY(j) * 7.16 - a + att.getZ(j) * 4.01);
      att.setXYZ(j, att.getX(j) * d, att.getY(j) * d, att.getZ(j) * d);
    }
    g.computeVertexNormals();
    add(g, 8, TX + sin(a) * r, 0.03 + seed() * 0.42, TZ + cos(a) * r, a, 0.32 * a, seed());
  }
  pier(3, 0.66, 1.82, 2.28, 1.59);
  pier(1, 1.47, 1.82, 1.86, 0.19);
  pier(3, 4.28, 1.04, 1.61, 5.56);
  for (let [h, r] of [
    [1.62, 1.626],
    [2.3, 1.56],
    [6.22, 1.15],
    [6.47, 1.134],
    [6.78, 1.13],
    [7, 1.24],
  ]) {
    ring(1, TX, h, TZ, r, 0.076);
    ring(0, TX, h + 0.057, TZ, r + 0.039, 0.018);
  }
  pier(1, 7.15, 1.687, 1.105, 0.308);
  pier(6, 7.33, 1.76, 1.76, 0.147);
  pier(0, 7.43, 1.79, 1.79, 0.065);
  pier(1, 7.55, 1.03, 1.13, 0.37);
  for (let i = 0; i < 20; i++) {
    let a = (i * tau) / 20,
      dx = sin(a),
      dz = cos(a);
    cylinder(1, TX + 1.61 * dx, 7.773, TZ + 1.61 * dz, 0.026, 0.039, 0.72, 8);
    if (i % 2 === 0) box(1, TX + 1.306 * dx, 6.87, TZ + 1.306 * dz, 0.138, 0.946, 0.135, 0.857, a);
    if (i % 2 === 0) cylinder(1, TX + 0.946 * dx, TY, TZ + 0.946 * dz, 0.043, 0.052, 1.69, 10);
  }
  for (let a of [7.79, 8.11]) ring(0, TX, a, TZ, 1.61, 0.028);
  for (let i = 0; i < 7; i++) {
    const a = 0.41 + i * 1.99,
      h = 2.13 + i * 0.646;
    const r = 1.63 - (h - 1.5) * 0.104;
    const x = TX + sin(a) * r,
      z = TZ + cos(a) * r;
    box(1, x, h, z, 0.379, 0.61, 0.111, 0, a);
    box(4, x + sin(a) * 0.063, h, z + cos(a) * 0.063, 0.218, 0.47, 0.039, 0, a);
    // Deep splayed reveals, narrow mullions, eyebrow and sill.
    for (let side of [-1, 1])
      box(
        6,
        x + sin(a) * 0.074 + cos(a) * 0.138 * side,
        h,
        z + cos(a) * 0.074 - sin(a) * 0.138 * side,
        0.056,
        0.555,
        0.135,
        0,
        a,
      );
    for (let offset of [-0.081, 0.077])
      box(1, x + sin(a) * 0.096, h + offset, z + cos(a) * 0.096, 0.242, 0.015, 0.036, 0, a);
    box(1, x + sin(a) * 0.094, h, z + cos(a) * 0.094, 0.018, 0.47, 0.028, 0, a);
    box(0, x + sin(a) * 0.082, h + 0.304, z + cos(a) * 0.082, 0.43, 0.053, 0.181, 0, a);
    box(0, x + sin(a) * 0.064, h - 0.303, z + cos(a) * 0.064, 0.435, 0.062, 0.19, 0, a);
  }
  pier(4, TY, 0.616, 0.616, 1.31);
  for (let i = -11; i <= 11; i++) {
    const y = TY + i * 0.057;
    ring(i % 6 === 0 ? 0 : 4, TX, y, TZ, 0.65 - 0.0038 * Math.abs(i), 0.047);
  }
  pier(1, 9.23, 1.21, 1.082, 0.167);
  pier(6, 9.68, 0.09, 1.22, 0.75);
  for (let i = 0; i < 17; i++) ring(0, TX, 9.255 + 0.046 * i, TZ, 1.212 - i * 0.069, 0.014);
  pier(0, 10.49, 0.012, 0.095, 1.165);
  dome(0, TX, 10.22, TZ, 0.135, 0.148, 0.135);
  box(0, TX, 10.75, TZ, 0.57, 0.025, 0.021);
  // A rotating mechanism with grooved collars, enamel feet and struck keys.
  box(5, 0, 0.74, Z, 1.57, 0.148, 0.609);
  box(1, 0, 0.842, Z, 1.659, 0.062, 0.68);
  box(0, 0, 0.879, Z, 1.688, 0.031, 0.689);
  box(5, 0, 0.935, Z, 1.573, 0.104, 0.621);
  box(1, 0, 0.997, Z, 1.579, 0.026, 0.623);
  for (let x of [-0.618, 0.618]) {
    cylinder(1, x, 0.425, Z, 0.054, 0.085, 0.704, 16);
    cylinder(0, x, 0.29, Z, 0.114, 0.177, 0.13);
    for (let y of [0.21, 0.352, 0.611, 0.69]) ring(0, x, y, Z, 0.091, 0.011);
  }
  for (let s of [-1, 1]) {
    cylinder(0, s * 0.73, 1.062, Z, 0.041, 0.077, 0.212);
    dome(0, s * 0.73, 1.189, Z, 0.059, 0.06, 0.059);
    for (let z of [Z - 0.28, Z + 0.28]) cylinder(0, s * 0.751, 1.012, z, 0.018, 0.018, 0.013, 12);
  }
  for (let j = 0; j < 98; j++) {
    box(0, (j - 48.5) * 0.0158, 0.947, Z + 0.312, 0.0029, j % 5 === 0 ? 0.043 : 0.017, 0.005);
  }
  for (let i = 0; i < 4; i++) {
    key = i;
    let x = keys[i],
      h = [0.257, 0.38, 0.304, 0.519][i];
    cylinder(1, x, 1.043, Z, 0.117, 0.137, 0.064);
    cylinder(0, x, 1.082, Z, 0.095, 0.118, 0.041);
    for (let a of [1.027, 1.065, 1.093, 1.114]) ring(0, x, a, Z, 0.111 - (a - 1.06) * 0.26, 0.0097);
    cylinder(2, x, 1.116 + h / 2, Z, 0.083, 0.083, h, 80);
    dome(2, x, 1.116 + h, Z, 0.083, 0.081, 0.083);
    ring(0, x, 1.106 + h, Z, 0.085, 0.006);
    for (let s of [-1, 1])
      cylinder(0, x + s * 0.091, 1.102 + 0.5 * h, Z, 0.005, 0.008, h + 0.047, 10);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      cylinder(0, x + 0.106 * sin(a), 1.101, Z + 0.106 * cos(a), 0.005, 0.006, 0.017, 7);
    }
    for (let j = 0; j < 6; j++) ring(0, x, 1.134 + j * 0.011, Z, 0.088, 0.0025);
    cylinder(0, x, 1.211 + h, Z, 0.012, 0.029, 0.054, 32);
    dome(0, x, 1.251 + h, Z, 0.024, 0.024, 0.024);
    cylinder(0, x, 1.024, Z + 0.206, 0.096, 0.102, 0.042);
    cylinder(1, x, 1.055, Z + 0.206, 0.077, 0.088, 0.035);
    ring(7, x, 1.077, Z + 0.206, 0.066, 0.0037, 40);
    for (let n = 0; n < i + 1; n++)
      box(0, x + (n - i / 2) * 0.018, 1.074, Z + 0.206, 0.006, 0.012, 0.038);
    const pitch = 1.112 + h * 0.69;
    for (let j = 0; j < 3; j++) ring(0, x, pitch + j * 0.012, Z, 0.086, 0.0025);
  }
  const g = new T.BufferGeometry();
  for (let [attr, v] of [
    ['position', verts],
    ['normal', normals],
    ['detail', details],
  ])
    g.setAttribute(attr, new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec3 detail;
    varying float id,material,occlude;
    varying vec3 n,pos;
    void main(){
     pos=position;n=normal; material=detail.x;id=detail.y;occlude=detail.z;
     gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
      fragmentShader: metal,
    }),
  );
  scene.add(m);
  rainstorm(scene, u);
  call(scene, u);
}

function rainstorm(scene, u) {
  const waterDrops = new T.BufferGeometry(),
    vertices = [],
    r = random(3432);
  for (let i = 0; i < 4100; i++) {
    const x = r() * 42 - 21,
      y = r() * 22,
      z = r() * 42 - 21;
    vertices.push(x, y, z, x, y, z);
  }
  waterDrops.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const rain = new T.LineSegments(
    waterDrops,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float tick,weather; varying float strength;
 void main(){
  float t=tick+position.x*3.; float seed=fract(52.934*fract(position.x*.277+position.y*.587));
  float end=float(gl_VertexID%2);
  vec3 p=mod(position+vec3(-2.66*t,-t*(8.+2.*seed),0.),vec3(42.,22.,42.))-vec3(21.,11.,21.);
  p+=vec3(.067,.21,0.)*end*(.32+.83*seed);
  float range=length(p);strength=weather*(.035+.154*seed)*end*smoothstep(.68,3.,range)*(1.-smoothstep(8.,19.,range));
  gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
 }`,
      fragmentShader: `varying float strength;void main(){gl_FragColor=vec4(vec3(.62,.814,.91)*strength,1.);}`,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
}

// The return signal is an actual group of lights in the mist. Seen in
// reverse in the reflected pass, and on the animal when the front clears.
export function call(scene, u) {
  const quad = new T.PlaneGeometry(18, 9);
  const m = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform vec4 lamps;uniform float watch,film;
   void main(){
   vec2 q=(st-.5)*vec2(18.,9.);
   vec3 color=vec3(0.);
   for(int i=0;i<4;i++){
    float v=float(i);
    vec2 d=q-vec2((v-1.5)*1.72,.32*sin(1.75*v));
    float r=length(d);
    color+=max(0.,-lamps[i])*vec3(.224,.77,1.)*(.36*exp(-r*1.41)+2.77*exp(-r*r*23.)+.2*exp(-abs(d.y)*27.-abs(d.x)*.72));
   }
   gl_FragColor=vec4(color*film*(1.-smoothstep(9.68,10.11,watch)),1.);
   }`,
    }),
  );
  m.position.set(6.7, 5.36, -18);
  scene.add(m);
}
