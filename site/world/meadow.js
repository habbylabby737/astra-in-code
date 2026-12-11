import * as T from './three.js';
import { common, random } from './light.js';
const tau = Math.PI * 2;
export function meadow(scene, u) {
  const { sin, cos, pow } = Math,
    r = random(403),
    v = [],
    uv = [],
    indices = [];
  const pt = (x, y, z, h, t, b) => {
    v.push(x, y, z);
    uv.push(h, t, b);
    return v.length / 3 - 1;
  };
  // Dense tufts, leaves, and six folded petals per bloom. Each stem is anchored.
  for (let i = 0; i < 3760; i++) {
    let x = (1.58 + r() * 10) * (i % 2 ? 1 : -1),
      z = 19 - 19 * r();
    const habitat = (sin(z * 1.21) + sin(x * 4 + z) + cos(x * 2.2 - z * 0.82)) * 0.13 + 0.56;
    if (
      z < 1.03 + 1.46 * sin(x * 1.62) + r() * 1.7 ||
      habitat < 0.31 ||
      Math.abs(x) < 1.96 + 0.29 * sin(z * 1.4)
    )
      continue;
    const y = -0.036;
    const size = 0.41 + habitat * 0.51 + 0.27 * r();
    let bright = r();
    for (let j = 0; j < 8; j++) {
      let a = r() * tau,
        dx = cos(a),
        dz = sin(a),
        off = 0.25 * r();
      const h = size * (0.27 + 0.67 * r()),
        w = 0.009 + 0.028 * r(),
        b = 0.08 + 0.39 * r();
      let px = x + off * dx,
        pz = z + off * dz;
      const k = pt(px - dz * w, y, pz + dx * w, 0, 0, bright);
      pt(px + dz * w, y, pz - dx * w, 0, 0, bright);
      pt(
        px + dx * b * 0.29 - dz * w * 0.7,
        y + h * 0.68,
        pz + dz * b * 0.29 + dx * w * 0.7,
        0.55,
        0,
        bright,
      );
      pt(
        px + dx * b * 0.29 + dz * w * 0.7,
        y + h * 0.68,
        pz + dz * b * 0.29 - dx * w * 0.7,
        0.55,
        0,
        bright,
      );
      pt(px + dx * b, y + h, pz + dz * b, 1, 0, bright);
      indices.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
    if (r() > 0.3) continue;
    const h = size * (0.69 + 0.45 * r()),
      stem = r() * 0.18,
      fa = r() * 6.28,
      tx = x + stem * cos(fa),
      tz = z + stem * sin(fa),
      fy = y + h;
    let k = pt(x - 0.014, y, z, 0, 0, bright);
    pt(x + 0.014, y, z, 0, 0, bright);
    pt(tx, fy, tz, 1, 1, bright);
    indices.push(k, k + 1, k + 2);
    let width = 0.038 + 0.07 * r(),
      kind = r() > 0.18 ? 1 : 2;
    for (let j = 0; j < 6; j++) {
      let a = fa + (tau * j) / 6,
        dx = cos(a) * width,
        dz = sin(a) * width,
        b = 0.29 + 0.63 * r();
      const i = pt(tx, fy, tz, 1, kind, bright);
      pt(
        tx + dx * 0.78 + dz * 0.42,
        fy + width * b,
        tz + dz * 0.78 - dx * 0.42,
        1,
        kind + 0.34,
        bright,
      );
      pt(tx + dx * 1.07, fy + width * (0.21 + b), tz + dz * 1.07, 1, kind + 0.81, bright);
      pt(
        tx + dx * 0.78 - dz * 0.42,
        fy + width * b,
        tz + dz * 0.78 + dx * 0.42,
        1,
        kind + 0.34,
        bright,
      );
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('style', new T.Float32BufferAttribute(uv, 3));
  g.setIndex(indices);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `uniform float tick;attribute vec3 style; varying vec3 pos,shade;
  void main(){
   pos=position;shade=style;
   float wind=.16*sin(.83*pos.x+1.32*pos.z+tick*1.3)+.057*sin(3.8*pos.x-1.32*pos.z+tick*2.);
   pos.x+=(.11+wind)*pow(style.x,1.45);pos.y-=.057*style.x*wind;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
      fragmentShader:
        common +
        `varying vec3 shade;
  void main(){
   float e=shade.x,b=shade.z;
   float gust=.5+.5*sin(pos.x*.88+pos.z*2.3+tick*.91);
   vec3 c=mix(vec3(.008,.017,.041),mix(vec3(.017,.156,.135),vec3(.194,.193,.115),b),e);
   c+=vec3(.69,.31,.083)*pow(e,3.)*pow(b,2.)*(.37+gust);
   c+=pow(e,6.)*pow(1.-b,4.)*accent*.54;
   if(shade.y>=1.){
    vec3 tip=shade.y>=2.?vec3(1.,.499,.176):mix(accent,vec3(1.,.84,.68),b);
    c=tip*(.74+.52*gust+.29*b-.45*fract(shade.y));
   }
   gl_FragColor=vec4(haze(c,pos),1.);
  }`,
    }),
  );
  scene.add(m);
  const p = [];
  for (let i = 0; i < 2220; i++) p.push(43 * (r() - 0.5), 10 * pow(r(), 2.5), 18 - 60 * r());
  let pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  let sparks = new T.Points(
    pg,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float tick,pixels,chord;varying float glow;
    void main(){
     float t=tick*.52+position.x*5.4;
     vec3 p=position+.25*vec3(cos(t+position.z),sin(1.4*t+position.z)+1.,cos(t*2.43));
     p.y+=chord*.97;
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     glow=(.3+.7*sin(.41*position.z+t*2.1))*(1.-smoothstep(20.,42.,-v.z));
     gl_PointSize=clamp((.073+chord*.08)*pixels/max(.2,-v.z),1.95,46.);
    }`,
      fragmentShader: `varying float glow;void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(vec3(1.,.702,.367)*max(0.,glow)*(exp(-r*8.)+.73*exp(-r*r*140.)),1.);
   }`,
    }),
  );
  scene.add(sparks);
}
