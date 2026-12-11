// Longitudinal stations of a baleen whale. Width, belly and spine use separate
// profiles. The fore-fins rotate at their roots. Tail thrust travels down the spine.
import * as T from './three.js';
import { common, random } from './light.js';

const { sin, cos, pow, max, min, sqrt, abs, PI } = Math,
  tau = PI * 2;
const stations = [
  [0, 0.012, 0.018, 0.024],
  [0.014, 0.052, 0.032, 0.047],
  [0.05, 0.087, 0.047, 0.064],
  [0.11, 0.108, 0.064, 0.083],
  [0.18, 0.116, 0.087, 0.104],
  [0.245, 0.112, 0.105, 0.119],
  [0.32, 0.112, 0.118, 0.119],
  [0.42, 0.106, 0.123, 0.102],
  [0.5, 0.093, 0.116, 0.084],
  [0.59, 0.075, 0.102, 0.061],
  [0.66, 0.058, 0.083, 0.048],
  [0.72, 0.041, 0.064, 0.043],
  [0.78, 0.029, 0.05, 0.035],
  [0.86, 0.021, 0.04, 0.028],
  [0.94, 0.014, 0.027, 0.019],
  [1, 0.021, 0.013, 0.01],
];
function curve(t, j) {
  let k = 0;
  while (k + 2 < stations.length && t > stations[k + 1][0]) k++;
  const w = (t - stations[k][0]) / (stations[k + 1][0] - stations[k][0]);
  const a = stations[max(0, k - 1)][j],
    b = stations[k][j],
    c = stations[k + 1][j],
    d = stations[min(k + 2, stations.length - 1)][j];
  return b + 0.5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - d + w * (3 * b - a - 3 * c + d)));
}
function shape() {
  let v = [],
    data = [],
    ix = [];
  function grid(m, n, type, fn) {
    let off = v.length / 3;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        let a = j / m,
          b = i / n;
        v.push(...fn(a, b));
        data.push(a, b, type);
        if (i * j > 0) {
          const q = off + j * (n + 1) + i;
          ix.push(q - n - 2, q - 1, q, q - n - 2, q, q - n - 1);
        }
      }
  }
  grid(112, 96, 0, (a, b) => {
    let d = cos(b * tau),
      s = sin(b * tau),
      l = curve(a, 1);
    let y = (d > 0 ? curve(a, 2) : curve(a, 3)) * d;
    let seam = 0.243 - 0.06 * a;
    let mouth = 1 - min(1, max(0, (a - 0.18) * 16));
    const cut = mouth * Math.exp(-(((min(b, 1 - b) - seam) * 235) ** 2));
    let ribs = pow(max(0, -d), 0.36) * 0.0017 * sin(26 * b * tau) * max(0, 1 - 1.86 * a);
    return [a - 0.43, y + ribs + 0.014 * (0.37 - a), s * (l + ribs) * (1 - 0.049 * cut)];
  });
  for (let side of [-1, 1]) {
    grid(48, 18, 1, (u, v) => {
      let a = v * tau;
      let w = pow(sin(PI * u), 0.54) * (0.052 - 0.021 * u);
      return [
        -0.165 + 0.196 * u + w * cos(a) + 0.012 * sin(9 * u),
        -0.015 - 0.126 * u + 0.023 * sin(5 * u) + w * 0.27 * sin(a),
        side * (0.085 + 0.254 * u + 0.012 * cos(a)),
      ];
    });
    grid(42, 18, 2, (u, v) => {
      let a = v * tau,
        b = sqrt(1 - u),
        edge = 0.053 * b * (1 + 0.31 * sin(PI * 1.58 * u));
      return [
        0.553 + 0.092 * u * u - 0.036 * sin(PI * 1.35 * u) + edge * cos(a),
        0.013 * u + 0.015 * sin(a) * b,
        side * (0.216 * u),
      ];
    });
    grid(12, 10, 3, (u, v) => {
      let a = v * tau;
      return [
        0.19 + 0.059 * u + 0.036 * (1 - u) * cos(a),
        0.081 + 0.047 * u,
        0.009 * (1 - u) * sin(a),
      ];
    });
    grid(22, 28, 4, (u, v) => {
      let a = u * PI,
        b = v * tau;
      return [
        -0.222 + 0.01 * cos(a),
        0.001 + 0.0068 * sin(a) * cos(b),
        side * (0.114 + 0.0053 * sin(b) * sin(a)),
      ];
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('traits', new T.Float32BufferAttribute(data, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const whaleVert = `
 attribute vec3 traits;
 uniform float tick,when,chord;
 varying vec3 pos,norm,mark,local;
 void main(){
   vec3 p=position;
   float x=position.x+.43;
   float wave=tick*1.04+when-4.55*x;
   if(traits.z==1.) {
     float b=traits.x*traits.x;
     p.y+=b*(.125*sin(tick*.86+when-2.*x)+.087);
     p.x+=.04*b*cos(wave);
   }
   if(traits.z==2.)p.y+=.058*traits.x*cos(wave);
   float bend=.217*pow(clamp((x-.17)*1.23,0.,1.),2.);
   p.y+=sin(wave)*bend+.024*sin(wave+.7);
   p.z+=.41*bend*cos(.67*wave);
   norm=normalize(mat3(modelMatrix)*normal);
   mark=traits; local=position;
   vec4 world=modelMatrix*vec4(p,1.);
   pos=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const whaleFrag =
  common +
  `
 varying vec3 norm,local,mark;
 void main(){
   vec3 V=normalize(cameraPosition-pos),N=normalize(norm);
   if(dot(N,V)<0.)N=-N;
   float d=dot(N,V),f=pow(1.-d,2.3),day=sat(dot(sun,N));
   float a=mark.x,v=mark.y,kind=mark.z;
   vec2 uv=vec2(local.x*1.16+local.z*.38,local.y+local.z*.152);
   float sea=hills(uv*22.);
   float scar=noise2(uv*316.);
   vec3 base=mix(vec3(.014,.026,.069),vec3(.062,.168,.252),sea);
   base*=.82+.36*scar;
   float belly=smoothstep(.001,.075,-local.y+(sea-.5)*.052);
   float pleat=1.;
   if(kind<.5) {
    float edge=smoothstep(.023,.17,min(v,1.-v)-.203);
    float striation=.5+.5*cos(160.*v+.36*sin(18.*a));
    pleat=1.-.48*pow(striation,4.)*edge*(1.-smoothstep(.27,.52,a));
    belly=max(edge*.8,belly);
   }
   vec3 c=mix(base,vec3(.276,.49,.544)*(.35+.54*sea)*pleat,belly);
   float speckle=noise2(uv*122.+sea*.64);
   float freckles=pow(sat((speckle-.774)*4.58),2.);
   float vein=exp(-abs(sea-.46)*56.)*pow(noise2(uv*11.),2.);
   c+=accent*(.83*freckles+.17*vein)*(.42+chord);
   c+=vec3(.04,.22,.493)*max(0.,N.y);
   c+=vec3(.65,.38,.24)*pow(day,3.)*(.29+.7*sea);
   c+=vec3(.108,.586,.93)*f*(.59+sea);
   c+=vec3(1.,.721,.368)*pow(f,2.)*(.71+day*.69);
   if(kind<.5){
     float mouth=abs(min(v,1.-v)-(.243-.06*a));
     c*=1.-.9*exp(-mouth*435.)*(1.-smoothstep(.18,.24,a));
     float row=local.y+.038*sin(10.*local.x)-.006*sin(43.*local.x);
     float pearls=exp(-abs(row)*296.)*pow(.5+.5*cos(local.x*284.),6.);
     c+=accent*pearls*(1.22+chord);
   }
   if(kind>3.5){
     // Amber iris beneath a curved, sky-reflecting cornea.
     vec2 eye=(local.xy-vec2(-.222,.001))/vec2(.010,.0068);
     float radial=length(eye), theta=atan(eye.y,eye.x);
     float fibre=.76+.22*sin(41.*theta+.2*sin(51.*radial));
     float iris=smoothstep(.23,.38,radial)*(1.-smoothstep(.65,.88,radial));
     c=vec3(.019,.031,.057)+vec3(.96,.51,.115)*fibre*iris;
     c+=vec3(.061,.18,.29)*smoothstep(.03,.6,eye.y);
     c+=vec3(1.8,2.1,2.4)*exp(-sq(length(eye-vec2(-.27,.24))/.152));
     c+=vec3(.96,.77,.55)*exp(-sq(length(eye-vec2(.32,-.37))/.111));
     c+=vec3(.02,.09,.12)*pow(f,3.);
   }
   if(kind>.5&&kind<2.5){
     float bands=pow(.5+.5*cos(76.*v+1.6*sin(a*5.91)+sea*.88),8.);
     float scales=noise2(uv*369.+mark.xy*13.);
     float pearls=pow(sat((noise2(vec2(a*33.,v*14.))-.68)*3.83),2.);
     c*=.74+.196*scales+.163*bands;
     c+=accent*(.15*pow(a,4.)+.21*f+.51*pearls+.20*bands*sea);
   }
   gl_FragColor=vec4(mix(c,haze(c,pos),.52),1.);
 }`;
export function pod(scene, u) {
  const base = shape(),
    members = [];
  for (let [length, phase, i] of [
    [20.6, 0, 0],
    [7.8, 1.52, 1],
    [5.3, 2.27, 2],
    [12, 4, 3],
    [7.4, 5, 4],
  ]) {
    const mat = new T.ShaderMaterial({
      vertexShader: whaleVert,
      fragmentShader: whaleFrag,
      side: T.DoubleSide,
      uniforms: { ...u, when: { value: phase } },
    });
    const body = new T.Mesh(base, mat);
    body.scale.setScalar(length);
    body.frustumCulled = false;
    scene.add(body);
    members.push(body);
  }
  let path = (i, t) => {
    const a = 0.066 * t - 0.353 - i * 0.43;
    let r = 23 + i * 6,
      b = i < 3 ? a : a * 1.21 + PI;
    return new T.Vector3(
      -sin(b) * r,
      15.1 +
        u.timeOfDay.value * 9.8 +
        i * 1.82 +
        sin(b * 2.94 + i * 2.1) * 3.24 +
        0.83 * sin(0.48 * t + i),
      -cos(b) * r - 10 + i * 1.41,
    );
  };
  function move(t) {
    members.forEach((m, i) => {
      const p = path(i, t),
        v = path(i, t + 0.1)
          .sub(p)
          .normalize();
      m.position.copy(p);
      m.rotation.set(
        0.39 * sin(0.4 * t + i) + 0.16,
        Math.atan2(v.z, -v.x),
        -Math.asin(v.y) * 0.74,
        'YZX',
      );
    });
  }
  return { members, move, path };
}

export function flock(scene, u) {
  const s = [],
    d = [],
    rnd = random(521);
  for (let i = 0; i < 182; i++) {
    let r = rnd(),
      x = (rnd() - 0.5) * 122,
      y = 3 + 15 * r,
      z = (rnd() - 0.54) * 110;
    for (let sign of [-1, 1])
      for (let [span, off, c] of [
        [0, 0, 0],
        [0.17, 0.02, 0.05],
        [0.48, -0.095, 0],
        [0, 0.07, 0],
        [0, 0, 0],
        [0.48, -0.095, 0],
      ]) {
        s.push(x, y, z);
        d.push(sign * span, off, c);
      }
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(s, 3));
  g.setAttribute('wing', new T.Float32BufferAttribute(d, 3));
  let birds = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: `attribute vec3 wing;uniform float tick; varying vec3 pos;void main(){
   float phase=position.z+tick*.135;
   pos=position+vec3(11.*sin(phase),.85*cos(1.3*phase)+sin(.67*tick+position.x),4.*cos(phase));
   pos+=vec3(wing.x*.43,wing.z+abs(wing.x)*(.52*sin(8.*tick+position.x)+.23),wing.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
      fragmentShader: common + `void main(){gl_FragColor=vec4(haze(vec3(.044,.056,.123),pos),1.);}`,
    }),
  );
  scene.add(birds);
}
