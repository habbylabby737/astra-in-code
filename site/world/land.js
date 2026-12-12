import { relief } from './relief.js';
import * as T from './three.js';
import { random, common } from './light.js';

const pi = Math.PI,
  tau = pi * 2,
  { sin, cos, pow, abs, max, min, exp } = Math;
export const route = (z) => 0.53 * sin(z * 0.28) + 0.018 * z * sin(0.14 * z);
const stoneVert = `
attribute float kind;
varying vec3 pos,normalW;
varying float id;
void main(){
 pos=position;normalW=normal; id=kind;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const stoneFrag =
  common +
  `
varying vec3 normalW;
varying float id;
void main(){
 if(pos.y<-.02)discard;
 vec3 V=normalize(cameraPosition-pos), N=normalize(normalW);
 if(dot(N,V)<0.)N=-N;
 vec2 uv=pos.xz*vec2(1.2,.73)+vec2(.27,.72)*pos.y;
 float dist=distance(pos,cameraPosition);
 float nv=abs(dot(N,V));
 float f=pow(1.-nv,4.);
 float light=max(0.,dot(N,sun+vec3(.12,.32,0.)));
 float env=.5+.5*N.y;
 // Triplanar weights keep vertical faces crisp, even along a seam.
 vec3 blend=pow(abs(N),vec3(4.));blend/=dot(blend,vec3(1.));
 vec3 P=pos*vec3(1.38,1.18,1.27);
 float veins=id>.5?hills(uv*1.45):dot(blend,vec3(hills(P.zy),hills(P.xz),hills(P.xy)));
 if(id<.5){
   float occlusion=0.;
   vec2 s=pos.xz+.139*N.xz;
   if(dist<68.){
    for(int i=0;i<6;i++){
      float a=float(i)*2.39996;
      float reach=.216+.156*float(i);
      vec2 offset=vec2(cos(a),sin(a))*reach;
      float contact=ground(s+offset)-pos.y;
      occlusion+=smoothstep(.04,reach*1.45,contact)*(1.+.65*dot(N.xz,offset)/reach);
    }
    occlusion*=1.-smoothstep(51.,68.,dist);
   }
   float shadow=smoothstep(.08,1.,ground(s+vec2(.1,-.88))-pos.y-.23);
   light*=1.-.74*shadow;
   env*=1.-.128*occlusion;
 }

 vec3 c=vec3(0.);
 if(id<.5){
  float fault=hills(uv*vec2(.38,.082)+.14*veins);
  float stratum=noise2(vec2(pos.y*.99+fault*1.37,uv.x*.18));
  vec3 rock=mix(vec3(.032,.041,.091),vec3(.093,.108,.177),env*veins*1.77);
  rock*=.53+.74*stratum+.39*fault;
  rock+=vec3(.18,.118,.143)*smoothstep(.42,.67,fault)*(.3+.7*stratum);
  rock*=.6+.4*smoothstep(.032,.593,pos.y);
  float moss=smoothstep(.36,.72,N.y+.65*veins-.27)*smoothstep(.05,.52,pos.y);
  rock=mix(rock,mix(vec3(.028,.106,.117),vec3(.138,.194,.092),veins),moss);
  float crag=hills(pos.xz*2.51+pos.y*.65);
  float cliff=smoothstep(.29,.64,crag)*(.53+noise2(uv*36.));
  c=rock*(.46+.76*cliff)+light*vec3(.423,.187,.115)*(.29+.67*veins+.54*cliff);
  c+=vec3(.08,.148,.166)*cliff*env*env;
  c+=vec3(.118,.287,.321)*exp(-abs(pos.y-.056)*12.)*(.61+crag);
  c+=vec3(.265,.135,.123)*pow(env,4.)*f;
  vec2 vertical=abs(N.x)>abs(N.z)?P.zy:P.xy;
  float rockFace=hills(vertical*vec2(2.2,6.4) + .65*fault+.37*veins);
  float strata=noise2(vec2(uv.x*.91+crag,pos.y*5.+uv.x*.69+5.8*fault+veins*2.33));
  strata=mix(strata,.5,smoothstep(16.,85.,dist));
  float shelf=smoothstep(.56,.975,strata)*smoothstep(.13,.39,rockFace);
  float cut=pow(1.-strata,4.)*smoothstep(.15,.46,rockFace);
  c*= (.74+.42*veins)*(.43+.81*rockFace+.28*shelf-.25*cut);
  c+=vec3(.048,.056,.067)*shelf*(.24+light);
  // Fracture ridges formed by mineral bands, with cooler pockets on damp ledges.
  vec2 ridgeUV=vec2(uv.x*1.12-uv.y*.26,pos.y*.87+.095*uv.y);
  float grain=noise2(uv*24.3+fault*5.);
  float shale=abs(2.*hills(ridgeUV*.71+vec2(veins*.67,crag*.45))-1.);
  float slope=smoothstep(.06,.48,shale+.25*stratum);
  c*=.68+.46*slope+.10*grain;
  c+=vec3(.106,.13,.175)*light*shale*shale;
  c+=vec3(.023,.083,.056)*moss*sat(.3+slope)*grain;
  c*=.34+.66*smoothstep(.06,.75,pos.y+.13*crag);
  float cavities=smoothstep(.1,1.26,ground(pos.xz+N.xz*.19)-pos.y);
  c*=.63+.67*env-.28*cavities;
  float chips=noise2(vertical*54.+veins*2.9);
  float cracks=abs(hills(vertical*7.8+rockFace*.52)-.515);
  float fissure=1.-smoothstep(.001,.022+chips*.022,cracks);
  c*=1.+(.37*(chips-.5)-.327*fissure)*(1.-smoothstep(6.,43.,dist));
  c+=vec3(.075,.091,.114)*smoothstep(.56,.64,rockFace)*smoothstep(.29,.88,chips);
  c=mix(c,mix(vec3(.119,.204,.35),vec3(.36,.413,.568),veins)*(.36+.78*env),smoothstep(96.,155.,dist)*smoothstep(13.,44.,pos.y));
  c+=vec3(.102,.127,.117)*smoothstep(.53,.79,veins)*env*(1.-cavities);
  float crags=smoothstep(48.,111.,dist);
  float ridgeline=.39+.37*sin(pos.y*.9+uv.x*.29+veins*5.)+.11*sin(uv.x*5.+pos.y);
  c+=mix(vec3(.042,.084,.12),vec3(.49,.293,.222),light)*crags*(.48+.67*ridgeline);
  c+=vec3(.024,.063,.09)*(1.-crags)*timeOfDay*(.4+.79*light)*(.78+veins);
 }else if(id<1.5){
  float pebble=noise2(uv*23.);
  float limn=hills(uv*vec2(.71,2.1)+.18*veins);
  float grout=pow(.5+.5*sin(uv.y*13.+12.*limn+3.*veins),12.);
  float slab=noise2(floor(uv*2.3));
  c=mix(vec3(.046,.036,.081),vec3(.159,.131,.194),veins*1.35)*(.48+.24*pebble+.47*env);
  c+=vec3(.52,.249,.149)*light*(.36+.48*veins+.33*slab);
  c*=(.72+.21*pebble+.15*noise2(uv*157.))*(.76+.53*limn-.16*grout)*(1.-.49*smoothstep(.65,.84,veins));
  // Offsetting the joints keeps the courses interlocked around each pier.
  vec2 course=vec2(abs(N.z)>.54?pos.x:pos.z,pos.y)*vec2(1.36,2.95);
  course.x+=.5*mod(floor(course.y),2.);
  vec2 seam=abs(fract(course+.018*pebble)-.5);
  float mortar=smoothstep(.415,.49,max(seam.x,seam.y));
  float stones=noise2(floor(course)*.39+.15*limn);
  c*=mix(1.,(.68+.56*stones)*(1.-.42*mortar), (1.-smoothstep(28.,67.,dist))*(1.-abs(N.y)));
  float wet=(1.-smoothstep(.035,.25,pos.y))*(.52+1.2*limn);
  c+=vec3(.51,.29,.26)*wet*f*(.49+.63*veins);
  c+=wet*vec3(.67,.36,.163)*pow(max(0.,dot(normalize(vec3(N.x+.085*(pebble-.5),N.y,N.z+.066*(noise2(uv*9.)-.5))),normalize(V+sun))),216.);
  c+=vec3(1.,.68,.4)*pow(max(0.,dot(normalize(V+sun),N)),60.)*pow(veins,2.);
 }else if(id<2.5){
  c=mix(vec3(.204,.103,.046),vec3(.97,.589,.223),light*.62+.45*f);
  c+=vec3(1.,.784,.33)*pow(max(0.,dot(normalize(V+sun),N)),18.);
  c*=.72+.24*veins+.18*noise2(uv*15.);
  c+=vec3(.245,.127,.074)*pow(.5+.5*sin(pos.y*127.+veins*.9),6.);
 }else if(id<3.5) {
  c=mix(vec3(1.35,.72,.31),accent,.26)*(.94+.28*sin(2.*tick+pos.x+pos.y))+.22*chord;
 }else{
  c=mix(vec3(.016,.052,.087),vec3(.04,.158,.105),env*veins);
  c+=vec3(.65,.279,.062)*light*veins;
 }
 // Cool fill and the moss-lit base keep the piers legible after sunset.
 if(id>.5 && id<1.5){
   float spill=.37+.63*max(0.,dot(N,normalize(vec3(.49,.72,.21))));
   c+=vec3(.063,.113,.22)*spill*(.38+.55*veins)*timeOfDay;
   c+=vec3(.025,.152,.145)*(1.-smoothstep(.016,.17,pos.y))*veins;
 }
 c*=1.-timeOfDay*.30*(1.-step(2.6,id));
 gl_FragColor=vec4(haze(c,pos),1.);
}`;

// Independent loops around the cliffs give the ridges a broken, stepped profile.
export function land(scene, uniforms) {
  let clumps = random(347),
    rnd = random(837),
    verts = [],
    ix = [],
    kinds = [],
    lights = [],
    trees = [],
    cities = [],
    boulders = [];
  const add = (x, y, z, k = 0) => {
    verts.push(x, y, z);
    kinds.push(k);
    return kinds.length - 1;
  };
  const quad = (a, b, c, d) => ix.push(a, b, d, b, c, d);
  function mesh(g, k, x, y, z, rx, ry, rz) {
    g.rotateZ(rz);
    g.rotateX(rx);
    g.rotateY(ry);
    g.translate(x, y, z);
    let p = g.getAttribute('position').array,
      off = kinds.length;
    for (let i = 0; i < p.length; i += 3) add(p[i], p[i + 1], p[i + 2], k);
    if (g.index) for (let n of g.index.array) ix.push(n + off);
    else for (let n = 0; n < p.length / 3; n++) ix.push(n + off);
    g.dispose();
  }
  const box = (k, x, y, z, w, h, l, r = 0, t = 0) =>
    mesh(new T.BoxGeometry(w, h, l), k, x, y, z, t, r, 0);
  const pillar = (k, x, y, z, r1, r2, h, n = 10) =>
    mesh(new T.CylinderGeometry(r1, r2, h, n), k, x, y, z, 0, 0, 0);
  const ring = (k, x, y, z, r, w, yaw = 0, a = tau, roll = 0) =>
    mesh(
      new T.TorusGeometry(r, w, 6, Math.max(32, Math.floor(r * 31)), a),
      k,
      x,
      y,
      z,
      0,
      yaw,
      roll,
    );
  const lamp = (x, y, z, scale) => lights.push([x, y, z, scale]);
  // Join duplicated face vertices on the talus so adjacent planes share light.
  function granite(g) {
    const p = g.getAttribute('position'),
      keys = new Map(),
      faces = [],
      unique = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const key = Math.round(x * 10000) + ',' + Math.round(y * 10000) + ',' + Math.round(z * 10000);
      if (!keys.has(key)) {
        keys.set(key, unique.length / 3);
        unique.push(x, y, z);
      }
      faces.push(keys.get(key));
    }
    g.setIndex(faces);
    g.setAttribute('position', new T.Float32BufferAttribute(unique, 3));
    return g;
  }
  const needle = random(1206);
  function pine(x, y, z, s) {
    const spin = rnd() * tau;
    // Preserve the island layout independently of tree detail.
    for (let i = 0; i < 72; i++) rnd();
    s *= 0.73;
    const detail = x * x + z * z < 2750;
    const layers = detail ? 8 : 4;
    const top = y + s;
    for (let k = 0; k < layers; k++) {
      const a = k / layers,
        radius = s * (0.047 + 0.165 * a);
      const h = top - s * (a * 0.84);
      const centre = add(x, h, z, 4);
      const branches = detail ? 9 : 6;
      for (let i = 0; i < branches; i++) {
        const angle = spin + (tau * i) / branches + 2.42 * k;
        const r = radius * (0.78 + 0.52 * needle());
        const ny = h - s * (0.15 + 0.124 * needle()) * (detail ? 0.85 : 1.15);
        const first = add(x + r * cos(angle), ny, z + r * sin(angle), 4);
        const inner = add(
          x + r * 0.43 * cos(angle + pi / branches),
          ny + 0.071 * s,
          z + r * 0.43 * sin(angle + pi / branches),
          4,
        );
        ix.push(centre, first, inner, centre, inner, i === branches - 1 ? centre + 1 : first + 2);
      }
    }
  }
  function island(x, z, r, h, base = 0, ratio = 1, green = true, detail = 1) {
    let seg = detail === 0 ? 23 : detail === 1 ? 43 : 69;
    let rows = detail === 0 ? 8 : detail === 1 ? 13 : 18;
    const ph = tau * rnd(),
      ph2 = tau * rnd(),
      dx = r * (rnd() - 0.5) * 0.82;
    let offset = kinds.length;
    for (let j = 0; j <= rows; j++) {
      let v = j / rows;
      let radial =
        base > 0
          ? pow(sin(pi * v), 0.559) * (1.53 * v + 0.11)
          : pow(1 - pow(v, 1.6), detail === 0 ? 0.425 : 0.68);
      for (let i = 0; i < seg; i++) {
        let a = (tau * i) / seg,
          s = sin(a),
          c = cos(a);
        let creases =
          sin(5 * a + ph + 0.67 * v) * 0.16 +
          0.078 * cos(12 * a + ph2 + v * 1.2) +
          sin(a * 17 - 0.6 * v) * 0.042 +
          0.17 * cos(a * 3 + ph2);
        let rr =
          r *
          (radial * (0.89 + creases + (rnd() - 0.5) * 0.095 + 0.112 * cos(9 * a + v * 4.8)) +
            0.016 * rnd());
        let px = x + c * rr + dx * v,
          pz = z + s * rr * ratio;
        let py =
          base +
          (base > 0 ? 0 : -1.5) +
          (h + (base > 0 ? 0 : 1.5)) * (v + 0.24 * creases * sin(pi * v) + 0.042 * (rnd() - 0.5));
        const ridge =
          sin(a * 7.13 + ph) * 0.47 + cos(12 * a - ph2 + v * 0.2) * 0.38 + 0.25 * sin(22 * a + ph);
        if (detail === 0 && base === 0) py += h * 0.262 * ridge * pow(sin(pi * v), 0.73);
        if (detail > 0) py += min(r * 0.045, 0.46) * ridge * (1 - v);
        if (v === 1) py = base + h;
        let idx = add(px, py, pz);
        if (j > 0) {
          const prev = idx - seg,
            next = offset + (j - 1) * seg + ((i + 1) % seg);
          quad(prev, idx, next + seg, next);
        }
        if (green && detail > 0 && py > 0.14 && py < base + h - 0.15) {
          // Broken ledges grow out of the actual radial surface.
          if ((v < 0.21 && clumps() < 0.21) || (v > 0.37 && clumps() < 0.056))
            boulders.push([px, py, pz, (0.49 + clumps() * 1.12) * min(1, r / 7), a]);
          if (v > 0.62 && v < 0.98 && detail === 2 && clumps() < 0.074)
            cities.push([px, py, pz, a]);
        }
        if (green && v > 0.78 && rnd() < 0.21 && v < 1 && py > 0.32)
          trees.push([px, py - 0.38, pz, min(3, r * 0.23) * (0.3 + 1.05 * rnd()) + 0.54]);
        if (green && v > 0.7 && v < 0.96 && rnd() < 0.054)
          lamp(px, py + 0.26, pz, 0.18 + rnd() * 0.19);
      }
    }
    return [x + dx, base + h, z];
  }
  // Three continuous mountain ranges. A distant peak can rise behind a nearer
  // saddle. The multi-scale ridges keep the skyline broken under a moving lens.
  for (let layer = 0; layer < 3; layer++) {
    const offset = kinds.length,
      steps = 1152,
      rowCount = 18;
    const key = 18.257 * layer + 1.41;
    for (let j = 0; j <= rowCount; j++) {
      const q = j / rowCount;
      const v = pow(q, 0.914);
      for (let i = 0; i < steps; i++) {
        const theta = (tau * i) / steps,
          a = theta + 0.018 * v * sin(11 * theta + key);
        const drift = sin(4 * a - key) + 0.54 * sin(8 * a + key) + 0.38 * sin(2 * a);
        const summit =
          0.56 +
          0.18 * drift +
          0.095 * sin(14 * a + key) +
          0.17 * sin(7 * a - key) +
          0.076 * sin(37 * a + 0.3 * key);
        const ridge =
          0.048 * sin(83 * a + key + v) +
          0.028 * cos(156 * a + key * 4 - v * 0.4) +
          0.018 * sin(287 * a - v * 2 - key) +
          0.014 * cos(521 * a + key);
        const south = pow(max(0, -sin(theta)), 32);
        const span = 112 + layer * 56;
        const h = (32 + layer * 17) * max(0.067, summit + ridge) * (1 - south * 0.889);
        const radius =
          span +
          26 * v +
          8 * drift -
          6 * sin(17 * a - key + 0.5 * v) +
          ridge * 63 +
          2.6 * cos(38 * a + 4 * v + key);
        const y = -1 + v * (h + 1) + sin(pi * q) * (0.13 * h * sin(a * 39 + key) + 0.2 * h * ridge);
        const idx = add(radius * cos(theta), y, radius * sin(theta));
        if (j > 0) {
          const prev = idx - steps,
            next = offset + (j - 1) * steps + ((i + 1) % steps);
          quad(prev, idx, next + steps, next);
        }
      }
    }
  }
  // Use a different seed for the near islands, independent of the horizon.
  rnd = random(67291);
  for (let n = 0; n < 42; n++) {
    let a = (tau * (n + 0.25)) / 42,
      d = 57 + 44 * rnd();
    if (Math.abs(cos(a)) < 0.28 && sin(a) < 0) continue;
    const r = 6 + rnd() * 14;
    island(
      d * cos(a),
      d * sin(a),
      r,
      (4 + rnd() * 21) * min(1, abs(cos(a)) * 1.4 + 0.05),
      0,
      1,
      true,
      1,
    );
  }
  for (let [x, z, r, h, sy] of [
    [-42, -55, 15, 17, 1.04],
    [-36, -15, 10, 7, 1.07],
    [41, -52, 11, 13, 1.03],
    [28, -15, 8, 7.7, 1.05],
    [-29.5, 6, 10.2, 9, 1.42],
    [26, 6, 7, 5, 1.3],
    [16, 27, 10, 17, 1.4],
    [-11, 36, 12, 7, 0.82],
    [0, 48, 9, 19, 1],
    [-31, 26, 8, 25, 1.2],
  ]) {
    island(x, z, r, h, 0, sy, true, 2);
  }
  for (let j = 0; j < 18; j++) {
    let a = (tau * (j + 0.55)) / 18,
      d = 59 + rnd() * 96;
    if (abs(cos(a)) < 0.44 && sin(a) < 0) continue;
    let x = d * cos(a),
      z = d * sin(a),
      r = 1.5 + 5 * rnd(),
      h = 1.6 * r;
    let podium = island(x, z, r, h, 10 + rnd() * 27, 1, true, 1);
    if (j % 3 === 0) {
      let [cx, y, cz] = podium;
      pillar(1, cx, y + r * 0.36, cz, 0.65, 1.23, r * 1.2);
      pillar(2, cx, y + r * 1.22, cz, 0, 0.76, r * 0.72);
      lamp(cx, y + r * 1.55, cz, 0.9);
    }
  }
  for (let row of trees) pine(...row);
  for (const [x, y, z, size, angle] of boulders) {
    let stone = granite(new T.IcosahedronGeometry(1, x * x + z * z < 2270 && size > 0.64 ? 4 : 1));
    const points = stone.attributes.position;
    for (let n = 0; n < points.count; n++) {
      const a = points.getX(n),
        b = points.getY(n),
        c = points.getZ(n);
      const noise = 0.89 + 0.127 * sin(a * 4.7 + angle * 8) + 0.143 * cos(b * 6.42 + c * 3.2);
      points.setXYZ(n, a * noise + 0.19 * b, b * noise - 0.096 * a, noise * c + 0.12 * a);
    }
    const rockHeight = size * (0.83 + 1.17 * clumps());
    stone.scale(size, rockHeight, size * (0.88 + 0.51 * clumps()));
    mesh(stone, 0, x, y, z, 0.34, angle, clumps() * 0.43);
    if (size > 0.77 && clumps() > 0.42) pine(x, y + rockHeight * 0.48, z, 1.5 + clumps() * 2.2);
  }
  const city = random(2040);
  for (const [x, y, z, a] of cities) {
    const h = 1.06 + 3.06 * clumps(),
      w = 0.21 + 0.26 * clumps();
    const dome = clumps() > 0.44;
    const form = city();
    if (form < 0.18) {
      // Open out wooded headlands between the cliff settlements.
      pine(x, y - 0.56, z, 2.4 + 2 * city());
      continue;
    }
    if (form < 0.57) {
      const tall = 0.39 + h * 0.47,
        heading = pi * 0.25 * Math.floor(city() * 4);
      const roof = 0.37 + city() * 0.56;
      box(1, x, y + 0.052 * tall, z, 2.17 * w, tall * 1.7, w * 3.4, heading);
      for (let side of [-1, 1]) {
        const offset = side * w * 0.91;
        const px = x + sin(heading) * offset,
          pz = z + cos(heading) * offset;
        box(2, px, y + tall + 0.051, pz, w * 2.45, 0.109, w * 2.44, heading, side * 0.67);
        for (let k = 0; k < 2; k++) {
          const windowX = w * ((k - 0.5) * 1.07),
            windowZ = w * side * 1.715;
          const bx = x + cos(heading) * windowX + sin(heading) * windowZ;
          const bz = z - sin(heading) * windowX + cos(heading) * windowZ;
          if (city() > 0.42) {
            box(3, bx, y + tall * 0.55, bz, w * 0.35, 0.149, 0.018, heading);
            lamp(bx, y + tall * 0.54, bz, 0.12 + roof * 0.161);
          }
        }
      }
      continue;
    }
    pillar(1, x, y + h * 0.34, z, w * 0.7, w * 1.31, h * 1.32, 7);
    for (let s of [0.48, 0.78, 1]) pillar(2, x, y + h * s, z, w * 1.04, w * 0.74, 0.095, 7);
    if (dome) mesh(new T.SphereGeometry(w * 0.82, 8, 6), 2, x, y + h, z, 0, 0, 0);
    pillar(2, x, y + h + 0.76 * w, z, 0, w * (dome ? 0.19 : 0.87), w * (dome ? 3.82 : 1.46), 7);
    for (let n = 0; n < 5; n++) {
      let c = n * 1.2566 + a;
      if (city() < 0.21) continue;
      lamp(x + cos(c) * w * 0.932, y + h * 0.844, z + sin(c) * w * 0.932, 0.32 + 0.43 * clumps());
    }
    if (dome) lamp(x, y + h + 2.68 * w, z, 1.14);
  }
  // A viaduct at two scales, each block tapered and individually keyed.
  function viaduct(x, z, yaw, n, span, h) {
    const at = (u) => [x + cos(yaw) * u, z - sin(yaw) * u];
    const R = span * 0.427;
    for (let j = 0; j <= n; j++) {
      let [cx, cz] = at(j * span);
      let size = span * 0.146;
      box(1, cx, h * 0.5 - 0.6, cz, size, h + 1.2, size * 1.3, yaw);
      // Interlocking stone mouldings and a projecting brass band. Keep the
      // faces out of the same plane to avoid shimmer across a distant pier.
      for (const [frac, width, depth, height, metal] of [
        [0, 1.61, 1.86, 0.24, 1],
        [0.17, 1.39, 1.66, 0.14, 1],
        [0.82, 1.44, 1.7, 0.19, 1],
        [0.895, 1.39, 1.68, 0.17, 1],
        [0.95, 1.51, 1.81, 0.092, 2],
        [1, 1.61, 1.92, 0.16, 1],
      ])
        box(metal, cx, h * frac, cz, size * width, size * height, size * depth, yaw);
      let rise = span * 0.57;
      pillar(1, cx, h + rise / 2, cz, size * 0.29, size * 0.6, rise, 8);
      pillar(2, cx, h + rise * 1.28, cz, 0.01, size * 0.348, rise * 0.6);
      lamp(cx, h + rise * 1.58, cz, 0.41);
      // Fluted piers, a stepped foot, cornice and beacon at the waterline.
      for (let face of [-1, 1]) {
        const edge = size * 0.653 * face;
        const ux = cx + sin(yaw) * edge,
          uz = cz + cos(yaw) * edge;
        for (let offset of [-0.38, 0.38]) {
          pillar(
            1,
            ux + cos(yaw) * size * offset,
            h * 0.495,
            uz - sin(yaw) * size * offset,
            size * 0.104,
            size * 0.161,
            h * 0.78,
            8,
          );
        }
        box(2, ux, h * 0.52, uz, 0.116, h * 0.51, 0.082, yaw);
        lamp(ux, h * 0.69, uz, 0.37);
      }
      box(1, cx, h * 0.056, cz, size * 1.52, h * 0.119, size * 1.82, yaw);
      if (j === 0 || j === n) {
        // A circular landing and steps wrap each end of the bridge.
        const radius = span * 0.212,
          deck = h + span * 0.635;
        pillar(1, cx, deck * 0.48, cz, radius * 0.799, radius * 1.26, deck, 24);
        for (const height of [0.043, 0.39, 0.91, 1]) {
          const r = radius * (1.32 - 0.44 * height);
          pillar(1, cx, deck * height, cz, r, r + 0.089, 0.24, 24);
          pillar(2, cx, deck * height + 0.128, cz, r + 0.026, r + 0.026, 0.026, 24);
        }
        for (let q = 0; q < 18; q++) {
          const a = (q * tau) / 18;
          const bx = cx + radius * 0.82 * sin(a),
            bz = cz + radius * 0.82 * cos(a);
          pillar(1, bx, deck + 0.49, bz, 0.052, 0.072, 0.736, 8);
          if (q % 3 === 0) lamp(bx, deck + 0.86, bz, 0.42);
        }
        for (let q = 0; q < 24; q++) {
          const a = yaw + q * 0.209;
          const radiusAt = radius * (1.34 - (0.4 * q) / 24);
          box(
            1,
            cx + cos(a) * radiusAt,
            (deck * q) / 24,
            cz - sin(a) * radiusAt,
            0.78,
            deck / 23,
            0.75,
            a,
          );
        }
      }
      if (j === n) continue;
      let [px, pz] = at((j + 0.5) * span);
      box(1, px, h + span * 0.574, pz, span, span * 0.126, span * 0.23, yaw);
      box(2, px, h + span * 0.657, pz, span, 0.099, span * 0.25, yaw);
      box(1, px, h + span * 0.5, pz, span, 0.16, span * 0.276, yaw);
      for (let q = 0; q < 12; q++) {
        const [lx, lz] = at((j + (q + 0.5) / 12) * span);
        const rise = Math.sqrt(Math.max(0, R * R - (((q - 5.5) * span) / 12) ** 2));
        const fill = span * 0.53 - rise;
        box(1, lx, h + rise + fill * 0.51, lz, span * 0.064, fill, span * 0.149, yaw);
        box(1, lx, h + span * 0.705, lz, 0.105, 0.096 * span, 0.139, yaw);
        if (q % 3 === 1) lamp(lx, h + span * 0.753, lz, 0.43);
      }
      box(2, px, h + span * 0.751, pz, span, 0.08, 0.122, yaw);
      for (let q = 0; q < 22; q++) {
        const a = ((q + 0.5) / 22) * pi;
        const [ax, az] = at((j + 0.5) * span + R * cos(a));
        mesh(
          new T.BoxGeometry(R * 0.219, R * 0.171, span * 0.193),
          1,
          ax,
          h + R * sin(a),
          az,
          0,
          yaw,
          a,
        );
      }
      ring(2, px, h, pz, R * 0.904, 0.075, yaw, pi);
      ring(3, px, h, pz, R * 0.886, 0.023, yaw, pi);
    }
  }
  viaduct(-14, -26, 2.9, 6, 8, 3.12);
  viaduct(16, -37, -0.47, 5, 10.5, 4.7);
  viaduct(-34, 25, 0.136, 4, 8, 4);
  // A sequence of rings marks places along the tide road.
  const gates = [
    [0.13, -11, 3.36, 0.06],
    [-17, 26, 6.5, -0.22],
    [55, -45, 9.25, 0.23],
  ];
  for (let [x, z, r, yaw] of gates) {
    let y = r * 0.93;
    for (let [delta, w, mat] of [
      [0.26, 0.077, 2],
      [0.08, 0.18, 1],
      [-0.115, 0.026, 3],
      [-0.17, 0.017, 2],
      [0.59, 0.033, 2],
    ])
      ring(mat, x, y, z, r + delta, w, yaw);
    for (let i = 0; i < 48; i++) {
      let a = (tau * i) / 48,
        s = sin(a),
        c = cos(a);
      let px = x + c * (r + 0.44) * cos(yaw),
        pz = z - c * (r + 0.44) * sin(yaw),
        py = y + s * (r + 0.44);
      mesh(
        new T.BoxGeometry(i % 6 === 0 ? 0.61 : 0.21, i % 6 === 0 ? 0.083 : 0.028, 0.08),
        i % 3 === 0 ? 3 : 2,
        px,
        py,
        pz,
        0,
        yaw,
        a,
      );
      if (i % 6 === 0) lamp(px, py, pz, 0.33);
    }
  }
  // The footstep mix samples the same low slabs that catch the light.
  const paving = [];
  for (let j = 0; j < 63; j++) {
    let z = 17 - j * 0.97,
      x = route(z);
    let dir = Math.atan(route(z + 0.5) - route(z - 0.5));
    let w = 1.71 + 0.24 * cos(0.21 * z) + 0.36 * rnd();
    if (j > 30 && j % 3 === 0) continue;
    let y = 0.053 + 0.09 * rnd() - 0.086 * Math.min(1, j / 20);
    let depth = 0.823 + 0.12 * rnd(),
      angle = dir * 0.79 + 0.109 * (rnd() - 0.5);
    let path = new T.Shape(),
      hw = w * 0.5,
      hd = depth * 0.5;
    paving.push({ x, z, hw, hd, top: y + 0.006, c: cos(angle), s: sin(angle) });
    path.moveTo(-hw + 0.1, -hd);
    path.lineTo(hw - 0.14, -hd + 0.032);
    path.lineTo(hw, -hd + 0.116);
    path.lineTo(hw, hd - 0.09);
    path.lineTo(hw - 0.083, hd);
    path.lineTo(0.105, hd - 0.038);
    path.lineTo(-hw + 0.16, hd);
    path.lineTo(-hw, hd - 0.121);
    path.lineTo(-hw, -hd + 0.086);
    path.closePath();
    mesh(
      new T.ExtrudeGeometry(path, {
        depth: 0.38,
        bevelThickness: 0.021,
        bevelSize: 0.025,
        bevelSegments: 2,
        steps: 1,
      }),
      1,
      x,
      y - 0.395,
      z,
      -pi / 2,
      angle,
      0,
    );
    if (j % 2 === 1)
      for (let side of [-1, 1])
        box(
          2,
          x + side * (hw - 0.145) * cos(angle),
          y + 0.007,
          z - side * (hw - 0.145) * sin(angle),
          0.011,
          0.009,
          depth - 0.28,
          angle,
        );
    if (j % 3 === 1)
      mesh(new T.TorusGeometry(0.117, 0.009, 5, 24), 2, x, y + 0.01, z, pi / 2, dir, 0);
    if (j % 2 === 1) lamp(x, y + 0.064, z, 0.18);
    if ((j - 4) % 12 === 0 && j > 7)
      for (let sign of [-1, 1]) {
        let px = x + sign * 1.84;
        pillar(1, px, 0.2, z, 0.094, 0.22, 0.73);
        for (let l of [0.04, 0.43, 0.49, 0.62]) pillar(2, px, l, z, 0.159, 0.169, 0.042);
        pillar(2, px, 0.572, z, 0.219, 0.091, 0.093);
        pillar(1, px, 0.65, z, 0.207, 0.169, 0.046);
        for (let k = -1; k <= 1; k++) ring(2, px, 0.97, z, 0.32, 0.016, k * 0.92);
        mesh(new T.OctahedronGeometry(0.128), 3, px, 0.97, z, 0, 0, 0);
        pillar(2, px, 1.347, z, 0.012, 0.055, 0.154);
        lamp(px, 0.98, z, 2.1);
      }
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      let z = 20 - 22 * rnd(),
        x = s * (2.7 + 10 * rnd());
      let r = min(abs(x) - 1.46, 0.73 + rnd() * 3.36);
      island(x, z, r, -0.1 + 0.14 * rnd() + 0.062 * r, 0, 0.86, false, 0);
    }
    for (let i = 0; i < 44; i++) {
      let z = 17 - rnd() * 55,
        x = s * (4 + 23 * rnd());
      island(x, z, 0.24 + 1.14 * rnd(), 0.07 + 0.72 * rnd(), 0, 0.86, false, 0);
    }
  }
  // Talus and conifers break the transition from the drowned city to the ridges.
  const flora = random(783);
  for (const [px, py, pz, size, angle] of boulders) {
    if (size < 0.67) continue;
    if (py < 1.15 && flora() > 0.45) {
      const pebble = new T.IcosahedronGeometry(1, 1);
      pebble.scale(size * 0.47, size * (0.38 + 0.34 * flora()), size * 0.75);
      mesh(
        pebble,
        0,
        px + 0.72 * size * cos(angle),
        0.13,
        pz + 0.72 * size * sin(angle),
        0.65 * flora(),
        angle,
        0.15,
      );
    }
    if (py > 1.62 && flora() < 0.46) {
      for (let i = 0; i < 3; i++)
        pine(
          px + size * (flora() - 0.5),
          py + 0.14 * size,
          pz + size * (flora() - 0.5),
          size * (0.74 + 2.64 * flora()),
        );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('kind', new T.Float32BufferAttribute(kinds, 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  uniforms.topography = { value: relief(verts, ix, kinds) };
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: stoneVert,
      fragmentShader: stoneFrag,
      side: T.DoubleSide,
    }),
  );
  scene.add(m);
  // Sample the shoe's contact patch across the bevel. Water covers
  // the lower stones, and the path beyond the ring has gaps.
  function wetness(x, z, t) {
    const tide =
      0.012 + 0.016 * sin(0.94 * t + 0.38 * z) + 0.009 * sin(1.34 * t - 0.72 * x + 0.52 * z);
    let dry = 0;
    for (const slab of paving) {
      const dz = z - slab.z;
      if (abs(dz) > 1) continue;
      const dx = x - slab.x;
      const edge = min(
        slab.hw - abs(slab.c * dx - slab.s * dz),
        slab.hd - abs(slab.s * dx + slab.c * dz),
      );
      const sole = min(1, max(0, (edge + 0.148) / 0.195));
      const height = min(1, max(0, (slab.top - tide + 0.023) / 0.067));
      dry = max(dry, sole * height);
    }
    return 1 - dry;
  }
  return { lights, wetness };
}

export function glow(scene, uniforms, lights) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lights.flatMap((row) => row.slice(0, 3)),
      3,
    ),
  );
  g.setAttribute(
    'strength',
    new T.Float32BufferAttribute(
      lights.map((row) => row[3]),
      1,
    ),
  );
  let dots = new T.Points(
    g,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `uniform float pixels,tick,weather; attribute float strength;varying float lum;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
    lum=(1.-.96*weather)*(.91+.09*cos(position.x*41.+tick*2.3));
    gl_PointSize=clamp(strength*pixels/max(-v.z,.1),1.8,240.);
    gl_Position.z-=.017;
   }`,
      fragmentShader: `varying float lum;void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(vec3(1.,.55,.172)*lum*(exp(-r*8.4)*.62+exp(-r*46.)*1.34)*smoothstep(.50,.37,r),1.);
   }`,
    }),
  );
  scene.add(dots);
}
