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
  // The peduncle opens into a single crescent. Every ring is connected
  // across the two lobes, with a small notch at the trailing edge.
  [0.881, 0.024, 0.035, 0.026],
  [0.899, 0.036, 0.028, 0.021],
  [0.916, 0.092, 0.021, 0.017],
  [0.931, 0.16, 0.017, 0.016],
  [0.952, 0.212, 0.014, 0.013],
  [0.961, 0.218, 0.012, 0.011],
  [0.971, 0.206, 0.009, 0.009],
  [0.986, 0.109, 0.005, 0.005],
  [1, 0.00001, 0.00015, 0.00015],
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
  grid(244, 154, 0, (a, b) => {
    let d = cos(b * tau),
      s = sin(b * tau),
      l = curve(a, 1);
    let y = (d > 0 ? curve(a, 2) : curve(a, 3)) * d;
    let seam = 0.243 - 0.06 * a;
    let mouth = 1 - min(1, max(0, (a - 0.18) * 16));
    const cut = mouth * Math.exp(-(((min(b, 1 - b) - seam) * 235) ** 2));
    let ribs = pow(max(0, -d), 0.36) * 0.0017 * sin(26 * b * tau) * max(0, 1 - 1.86 * a);
    const z = s * (l + ribs) * (1 - 0.049 * cut);
    const span = abs(z) / 0.218,
      sweep = span * span * (0.112 + 0.031 * span) - 0.026 * sin(PI * span);
    const spread = T.MathUtils.smoothstep(a, 0.881, 0.959);
    const h = y + ribs + 0.014 * (0.37 - a);
    const socket = Math.hypot((a - 0.208) / 0.01, (h - 0.001) / 0.0068);
    return [
      a - 0.43 + sweep - spread * 0.028 * Math.exp(-span * 20),
      h + 0.009 * span + 0.011 * spread,
      z +
        Math.sign(z) *
          (0.002 * Math.exp(-(((socket - 1.61) * 2.38) ** 2)) -
            0.0052 * Math.exp(-((socket * 1.21) ** 2))),
    ];
  });
  for (let side of [-1, 1]) {
    grid(82, 64, 1, (u, v) => {
      let a = v * tau;
      let w = pow(sin(PI * u), 0.54) * (0.063 - 0.032 * u) + 0.029 * Math.exp(-((u / 0.22) ** 2));
      return [
        -0.157 + 0.188 * u + w * cos(a) + 0.012 * sin(9 * u),
        -0.028 - 0.151 * u + 0.023 * sin(5 * u) + w * (0.27 + 0.39 * Math.exp(-u * 5.7)) * sin(a),
        side * (0.061 + 0.28 * u + 0.02 * cos(a) * (1 - u)),
      ];
    });
    grid(24, 24, 3, (u, v) => {
      let a = v * tau;
      return [
        0.19 + 0.062 * (1 - cos(u * 1.57)) + 0.043 * (1 - u) ** 1.44 * cos(a),
        0.072 + 0.055 * sin(u * 1.57),
        0.012 * (1 - u) * sin(a),
      ];
    });
    grid(48, 64, 4, (u, v) => {
      let a = u * PI,
        b = v * tau;
      return [
        -0.222 + 0.01 * cos(a),
        0.001 + 0.0068 * sin(a) * cos(b),
        side * (0.1154 + 0.00434 * sin(b) * sin(a)),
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
 uniform float tick,when,chord, watch;
 varying vec3 pos,norm,mark,local;
 void main(){
   vec3 p=position;
   float x=position.x+.43;
   float wave=tick*1.04+when-4.55*x;
   if(traits.z==1.) {
     float b=traits.x*traits.x;
     p.y+=b*((.096*sin(tick*.86+when-2.*x)+.082)*(1.-.86*smoothstep(35.,37.6,watch)*(1.-smoothstep(41.86,43.9,watch))));
     p.x+=.04*b*cos(wave);
   }
   if(traits.z==0. && traits.x>.88){
      float flex=abs(p.z)/.218;
      p.y+=.056*flex*flex*cos(wave);
   }
   float bend=.217*pow(clamp((x-.17)*1.23,0.,1.),2.);
   p.y+=sin(wave)*bend+.024*sin(wave+.7);
   p.z+=.41*bend*cos(.67*wave);
   vec3 surface=normal;
   // Carry the normal with the displacement gradient of the spine.
   float slope=.657*max(0.,x-.17)*sin(wave)-4.55*bend*cos(wave);
   surface.x-=.81*surface.y*slope;
   if(traits.z==1.)surface.z-=surface.y*sign(p.z)*(.128+.42*traits.x)*sin(tick*.86+when-2.*x);
   norm=normalize(mat3(modelMatrix)*surface);
   mark=traits; local=position;
   vec4 world=modelMatrix*vec4(p,1.);
   pos=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const whaleFrag =
  common +
  `
 uniform vec4 lamps;
 varying vec3 norm,local,mark;
 // A feathered disk stays round even where the skin stretches in a close-up.
 float dotField(vec2 point, float salt) {
   vec2 cell=floor(point);
   vec3 rand=texture2D(noiseMap,(cell+vec2(.5+salt,.5))/256.).xyz;
   vec2 offset=fract(point)-.5-(rand.xy-.5)*.55;
   float width=.032+.082*rand.g;
   return smoothstep(.65,.95,rand.z)*exp(-dot(offset,offset)/sq(width));
 }
 void main(){
   vec3 V=normalize(cameraPosition-pos),N=normalize(norm);
   if(dot(N,V)<0.)N=-N;
   float d=dot(N,V),f=pow(1.-d,2.3),day=sat(dot(sun,N));
   float a=mark.x,v=mark.y,kind=mark.z;
   vec2 uv=vec2(local.x*1.16+local.z*.38,local.y+local.z*.152);
   float sea=hills(uv*22.);
   vec2 around=(local.xy-vec2(-.222,.001))/vec2(.010,.0068);
   float rEye=length(around);
   // Open the orbital socket under the cornea. The aperture must clear
   // the bright iris when viewed from either side, even on a moving head.
   if(kind<.5 && rEye<.966)discard;
   float lid=1.-.96*exp(-sq((watch-42.88)/(watch<42.88?.097:.192)));
   float crease=hills(around*vec2(1.36,3.7)+1.98);
   float grain=hills(around*13.22+crease*.29);
   float wrinkle=sin(rEye*18.-6.61*crease)+.31*sin(rEye*63.+grain);
   float lidShape=.766*sqrt(sat(1.-sq(around.x)))+.044;
   float lineId=around.y+.092*around.x+.186*(1.-around.x*around.x)*(1.-lid);
   float cut=abs(lineId)-lid*lidShape;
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
   vec2 skinUV=uv*75.+vec2(.31*sea,.25*scar);
   float freckles=dotField(skinUV,1.)+.52*dotField(rot*skinUV*1.68,92.);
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
     float pearls=exp(-abs(row)*296.)*pow(.5+.5*cos(local.x*284.),6.)*(1.-smoothstep(.81,.912,a));
     c+=accent*pearls*(1.22+chord);
     for(int j=0;j<4;j++){
       vec2 q=local.xy-vec2(-.158+.067*float(j),.043+.009*sin(float(j)*1.75));
       float rad=length(q);
       vec3 key=accent*(.18+1.35*max(-lamps[j],0.));
       c+=key*(exp(-rad*54.)+2.5*exp(-sq(rad/.0063)));
       c+=key*exp(-sq((rad-.012)/.003))*(.37+.2*scar);
     }
   }
   if (kind<.5 && a>.886) {
      float lobes=abs(local.z)/.218;
      float dorsal=pow(.5+.5*cos(abs(local.z)*316.+a*9.+sea*1.8),5.);
      c+=accent*(.21*dorsal+.29*freckles+.14*lobes+.13*f)*smoothstep(.006,.097,abs(local.z));
      c/=1.+smoothstep(.886,.954,a)*.32*c;
   }
   if(kind<.5 && rEye<15.){
     float detail=1.-smoothstep(3.,14.,rEye);
     c*=1.-.48*detail;
     c+=vec3(.047,.109,.146)*detail*grain;
     c*=1.+detail*((grain-.476)*.54+.113*wrinkle+.24*(crease-.59));
     c+=vec3(.25,.415,.517)*detail*pow(noise2(around*78.),11.)*.155;
     c+=vec3(.12,.32,.4)*pow(sat(.72*grain+.48*crease),4.)*detail;
     c+=vec3(.48,.321,.159)*exp(-abs(rEye-1.03)*2.7)*.29;
     c*=1.-.62*exp(-sq((rEye-1.04)/.318));
     c+=vec3(.124,.205,.208)*(.41+grain)*exp(-sq((rEye-1.37)/.187));
   }
   if(kind>3.5){
     // Amber iris beneath a curved, sky-reflecting cornea.
     float glance=.206*(1.-smoothstep(41.24,41.62,watch))+.031*sin(tick*3.71);
     vec2 eye=around+vec2(glance,-.021+.055*sin(tick*2.9));
     float radial=length(eye),theta=atan(eye.y,eye.x);
     float curl=theta+.026*sin(5.*theta+radial*3.)+.013*sin(12.*theta-radial*4.);
     float fibre=.56+.212*sin(61.*curl+.46*sin(31.*radial))+.19*sin(139.*curl+.09*sin(44.*radial))+.19*noise2(eye*80.);
     float pupil=.279+.14*smoothstep(41.,42.3,watch)-.13*smoothstep(42.97,44.45,watch);
     fibre+=.336*exp(-sq((radial-pupil-.051)/.055));
     float iris=smoothstep(pupil,pupil+.05,radial)*(1.-smoothstep(.52,.81,radial));
     c=vec3(.009,.017,.048)+vec3(.91,.457,.103)*fibre*iris;
     c+=vec3(.056,.159,.228)*smoothstep(.03,.6,eye.y);
     // The coast bends across the wet cornea. Four windows are reflected below it.
     vec2 glint=around-vec2(-.248+.051*(watch-43.),.182);
     vec2 g=glint+vec2(.0,.41*glint.x*glint.x);
     float horizon=exp(-sq((g.y-.12)/.104)-sq(g.x/.54));
     float hills=1.-smoothstep(.024,.038,.19*noise2(g*vec2(16.,.223))-.05-g.y);
     c+=vec3(.54,.72,.89)*horizon*hills;
     float reflected=exp(-sq(g.x/.047))*smoothstep(.005,.042,g.y)*(1.-smoothstep(.149,.183,g.y));
     c+=vec3(1.57,1.07,.618)*reflected;
     c+=vec3(.78,.58,.43)*exp(-sq((g.y-.097)/.013)-sq(g.x/.32));
     for(int j=0;j<4;j++){
       float dx=eye.x-.05-.062*float(j);
       c+=vec3(.64,.89,1.)*exp(-sq(dx/.016)-sq((eye.y+.22+.016*float(j))/.034));
     }
     c*=1.-.61*smoothstep(.04,.56,around.y);
     c+=vec3(.26,.36,.4)*exp(-sq((cut+.052)/.026))*(.89-.6*step(0.,around.y));
     vec3 skin=vec3(.051,.106,.152)*(.33+.61*grain+.28*wrinkle);
     skin+=vec3(.21,.326,.391)*exp(-sq((cut-.07)/.043))*(.32+grain);
     c=mix(c,skin,smoothstep(-.046,.011,cut));
     c*=1.-.74*exp(-sq(cut/.026));
     c=mix(c,(vec3(.026,.077,.109)+grain*.081)*(.91+.21*wrinkle),.82*smoothstep(.74,.985,rEye));
     c+=vec3(.13,.216,.28)*exp(-sq((lineId+.133)/.069))*(1.-lid);
   }
   if(kind>.5&&kind<2.5){
     float bands=pow(.5+.5*cos(76.*v+1.6*sin(a*5.91)+sea*.88),8.);
     float scales=noise2(uv*369.+mark.xy*13.);
     float pearls=dotField(vec2(a*27.,v*11.),38.);
     c*=.74+.196*scales+.163*bands;
     c+=accent*(.15*pow(a,4.)+.21*f+.51*pearls+.20*bands*sea);
     float join=1.-smoothstep(.17,.49,a);
     vec3 flank=mix(base,vec3(.132,.249,.336)*(.51+.54*sea),belly);
     flank+=vec3(.024,.103,.204)*sea+accent*.27*freckles;
     c=mix(c,flank,join*.97);
     float root = 1.-smoothstep(.105,.198,abs(local.z));
     vec3 shoulder=flank+vec3(.037,.046,.066)*sea;
     c=mix(c,shoulder,root*.67);
     c*=.91+.09*smoothstep(.12,.31,a);
   }
   // The shoulder and the fin share one patch of skin in model space.
   // It crosses the moving joint before the long pleats fan out.
   if(kind<1.5){
     vec2 joint=(local.xy-vec2(-.127,-.038))/vec2(.089,.064);
     float area=1.-smoothstep(.78,1.24,length(joint));
     float reach=1.-smoothstep(.122,.155,abs(local.z));
     vec2 st=local.xy*36.+vec2(1.1,3.);
     float leather=hills(st)+.22*hills(st*14.);
     vec3 cuff=vec3(.013,.068,.127)+vec3(.057,.114,.168)*leather;
     cuff+=accent*(.065*pow(leather,3.)+.23*dotField(st*3.,85.));
     cuff+=vec3(.027,.066,.077)*smoothstep(.02,.092,-local.y);
     c=mix(c,cuff,reach*area);
   }
   c=mix(c,haze(c,pos),.52);
   float surfacing=1.-smoothstep(33.,36.89,watch);
   c=mix(c,vec3(.144,.25,.344)+sea*vec3(.083,.106,.111),.88*surfacing*weather);
   gl_FragColor=vec4(c,1.);
 }`;
export function visitor(t) {
  return new T.Vector3(
    4.51 - 1.416 * (t - 38.2),
    10.61 + 0.54 * (t - 38) + 0.53 * sin(0.64 * t),
    -18.3 + 0.61 * (t - 38.2),
  );
}
export function eye(t) {
  const bend = 0.217 * ((0.208 - 0.17) * 1.23) ** 2,
    wave = t * 1.04 - 4.55 * 0.208;
  return visitor(t).add(
    new T.Vector3(
      -0.222,
      0.001 + sin(wave) * bend + 0.024 * sin(wave + 0.7),
      0.11974 + 0.41 * bend * cos(0.67 * wave),
    ).multiplyScalar(31),
  );
}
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
    body.userData.length = length;
  }
  // In the station current the singer turns broadside to listen. Ease
  // back into the migrating pod as the visitor sets out. The scene,
  // reflections, the flying camera and the ears all use the same path.
  let company = 0,
    attention = 0,
    gallery = 0,
    approach = 0;
  const bank = new T.Quaternion(),
    pose = new T.Euler();
  function listen(station, tower, calling, dt, still, together = 0) {
    const damp = (rate) => (still ? 1 : 1 - Math.exp(-dt * rate));
    company += ((station ? together : 0) - company) * damp(station ? 1.5 : 0.97);
    attention += ((station || tower ? 1 : 0) - attention) * damp(station || tower ? 1.13 : 0.83);
    gallery += ((tower ? 1 : 0) - gallery) * damp(1.54);
    approach += ((calling ? 1 : 0) - approach) * damp(calling ? 1.48 : 0.61);
  }
  function reset() {
    company = attention = gallery = approach = 0;
  }
  let path = (i, t, cruise = false) => {
    const a = 0.066 * t - 0.353 - i * 0.43;
    let r = 23 + i * 6,
      b = i < 3 ? a : a * 1.21 + PI;
    const p = new T.Vector3(
      -sin(b) * r,
      15.1 +
        u.timeOfDay.value * 9.8 +
        i * 1.82 +
        sin(b * 2.94 + i * 2.1) * 3.24 +
        0.83 * sin(0.48 * t + i),
      -cos(b) * r - 10 + i * 1.41,
    );
    // Two smaller whales leave the migration path and settle at different
    // depths around the caller. Listen to where each harmony comes from.
    if (!cruise && !u.film.value && company > 0.0001 && (i === 1 || i === 2)) {
      const right = i === 2;
      const target = new T.Vector3(
        (right ? 7.34 : -6.6) + 1.34 * sin(t * 0.23 + i),
        (right ? 7.56 : 6.69) + 0.54 * cos(t * 0.78 + i) + 0.62 * u.reply.value,
        (right ? -34 : -32) + 1.65 * sin(t * 0.33 + i),
      );
      return p.lerp(target, T.MathUtils.smootherstep(company, right ? 0.09 : 0, right ? 1 : 0.87));
    }
    if (i || cruise || u.film.value || attention < 0.0001) return p;
    const note = u.reply.value;
    const heave = 0.85 * sin(0.61 * t) + 0.4 * cos(0.31 * t);
    const toward = approach * (1.8 + 0.56 * sin(t * 0.35)) + 0.43 * note;
    const perch = new T.Vector3(
      2.7 + 2.35 * sin(0.226 * t + 1.7) - 2.32 * gallery,
      11.95 + heave + 0.58 * company + 1.4 * gallery - 0.69 * toward + 0.75 * u.chime.value,
      -27.6 - 4.9 * gallery + 1.23 * toward + 2.09 * cos(0.37 * t),
    );
    return p.lerp(perch, T.MathUtils.smootherstep(attention, 0, 1));
  };
  function move(t) {
    members.forEach((m, i) => {
      if (u.film.value && u.watch.value < 54.3) {
        m.visible = i === 0 && u.watch.value >= 33.0;
        if (!m.visible) return;
        m.position.copy(visitor(u.watch.value));
        m.rotation.set(0, 0, 0);
        m.scale.setScalar(31);
        return;
      }
      m.visible = true;
      m.scale.setScalar(m.userData.length);
      const p = path(i, t),
        v = path(i, t + 0.1, true)
          .sub(path(i, t, true))
          .normalize();
      m.position.copy(p);
      m.rotation.set(
        0.39 * sin(0.4 * t + i) + 0.16,
        Math.atan2(v.z, -v.x),
        -Math.asin(v.y) * 0.74,
        'YZX',
      );
      if ((i === 1 || i === 2) && company > 0.0001 && !u.film.value) {
        pose.set(
          0.19 * cos(0.655 * t + i),
          (i === 1 ? 2.77 : 0.21) + 0.32 * cos(t * 0.28 + i),
          0.17 * sin(t * 0.49 + i),
          'YZX',
        );
        m.quaternion.slerp(bank.setFromEuler(pose), T.MathUtils.smootherstep(company, 0, 0.9));
      }
      if (!i && attention > 0.0001 && !u.film.value) {
        pose.set(
          0.19 * sin(0.57 * t) + 0.26 * u.chime.value,
          0.355 + 0.284 * cos(t * 0.237) + 0.28 * approach,
          0.041 + 0.124 * cos(0.54 * t) + 0.084 * approach - 0.172 * u.chime.value,
          'YZX',
        );
        m.quaternion.slerp(bank.setFromEuler(pose), T.MathUtils.smootherstep(attention, 0, 1));
      }
    });
  }
  return { members, move, path, listen, reset };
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
    // The gulls pass the camera during flight. Articulate the elbow,
    // wrist and individual primary feathers even on the smaller birds.
    const tri = (...pts) => {
      for (const point of pts) {
        s.push(x, y, z);
        d.push(...point);
      }
    };
    const breast = [0, 0.044, -0.036],
      beak = [0, -0.152, 0.009],
      tail = [0, 0.194, 0.016];
    for (const side of [-1, 1]) {
      const root = [0.039 * side, 0.041, 0.021];
      tri(beak, breast, root, root, breast, tail, tail, [side * 0.056, 0.194, 0.019], breast);
      tri(beak, [0, -0.066, 0.035], root, root, [0, -0.066, 0.035], tail);
      let last;
      for (let k = 0; k <= 9; k++) {
        const u = k / 9;
        const edge = 0.043 * Math.sin(3.71 * u) - 0.064 * u * u;
        const rise = 0.113 * Math.sin(u * 3.39) - 0.038 * u * u;
        const cord = 0.092 * (1 - u ** 4) + 0.026 * Math.sin(u * 6.18);
        const l = [side * u * 0.452, -edge - 0.046, rise];
        const r = [l[0], l[1] + cord, rise - 0.012];
        if (k > 0) tri(last[0], l, r, last[0], r, last[1]);
        if (k > 4) tri(last[1], r, [l[0] + side * 0.061, r[1] + 0.046, rise - 0.035]);
        last = [l, r];
      }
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
      vertexShader: `attribute vec3 wing;uniform float tick,watch; varying vec3 pos;varying float plumage;void main(){
   float phase=position.z+tick*.135;
   pos=position+vec3(11.*sin(phase),.85*cos(1.3*phase)+sin(.67*tick+position.x),4.*cos(phase));
   pos.y-=smoothstep(32.,35.5,watch)*(1.-smoothstep(43.,44.5,watch))*max(pos.y-2.,0.)*.84;
   float p=abs(wing.x);
   float beat=sin(6.23*tick+position.x-1.8*p)*smoothstep(.18,.52,sin(tick*1.13+position.z));
   float bank=.38*sin(phase-.37);
   vec2 forward=normalize(vec2(11.*cos(phase),-4.*sin(phase)));
   vec2 axis=vec2(-forward.y,forward.x);
   float avoid=1.-smoothstep(1.,6.,distance(pos,cameraPosition));
   pos.y+=2.82*avoid;
   pos.xz+=(axis*wing.x-forward*wing.y)*.63;
   pos.y+=.63*(wing.z+wing.x*bank+p*.61*beat);
   plumage=.22+1.2*p+wing.z;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
      fragmentShader:
        common +
        `varying float plumage;void main(){vec3 sand=mix(vec3(.334,.32,.336),vec3(.054,.066,.12),smoothstep(.22,.72,plumage));gl_FragColor=vec4(haze(sand*(1.-.61*weather),pos),1.);}`,
    }),
  );
  scene.add(birds);
}
