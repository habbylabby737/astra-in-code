import * as T from './three.js';
import { common, random } from './light.js';
const tau = Math.PI * 2;
export function meadow(scene, u) {
  const { sin, cos, pow } = Math,
    r = random(403),
    botanical = random(763003),
    v = [],
    uv = [],
    indices = [];
  const pt = (x, y, z, h, t, b) => {
    v.push(x, y, z);
    uv.push(h, t, b);
    return v.length / 3 - 1;
  };
  // Each bloom has its own aspect, tilt, arch and petal count.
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
    if (Math.hypot(x + 2.3, z - 17.66) < 2.89 || Math.hypot(x + 10.2, z - 18.75) < 1.89) continue;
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
    for (let j = 0; j < 2; j++) {
      const dx = j === 0 ? 0.008 : 0,
        dz = j === 1 ? 0.008 : 0;
      const k = pt(x - dx, y, z - dz, 0, 0, bright);
      pt(x + dx, y, z + dz, 0, 0, bright);
      pt(tx + dx * 0.46, fy, tz + dz * 0.46, 1, 0, bright);
      pt(tx - dx * 0.46, fy, tz - dz * 0.46, 1, 0, bright);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    let width = 0.049 + 0.078 * r(),
      kind = r() > 0.18 ? 1 : 2;
    const petals = 5 + Math.floor(3 * botanical()),
      tilt = botanical() * 1.03,
      cup = 0.19 + botanical() * 0.61,
      arch = 0.19 + 0.36 * botanical();
    // The local y axis is the flower's normal. The outer edge rolls back
    // while a central vein and two ribs catch the evening light.
    function bud(x, y, z, type) {
      const d = x * cos(tilt) - y * sin(tilt),
        h = x * sin(tilt) + y * cos(tilt);
      return pt(
        tx + width * (d * cos(fa) - z * sin(fa)),
        fy + width * h,
        tz + width * (d * sin(fa) + z * cos(fa)),
        1,
        type,
        bright,
      );
    }
    const centre = bud(0, 0.3, 0, 3.1);
    for (let j = 0; j < petals; j++) {
      const a = (tau * j) / petals,
        dx = cos(a),
        dz = sin(a),
        w = 0.28 + botanical() * 0.16;
      const len = 0.87 + botanical() * 0.31,
        curve = cup + 0.06 * botanical();
      const start = bud(0.088 * dx, 0.08, 0.088 * dz, kind + 0.01);
      const fine = Math.abs(x) < 6.4 && z < 12;
      const rows = fine ? 7 : 4,
        cols = fine ? 6 : 3;
      let last;
      for (let row = 1; row <= rows; row++) {
        const t = Math.sin((0.5 * Math.PI * row) / (rows + 0.26)),
          offset = w * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) * (0.5 + 0.64 * t);
        const h = (curve * t + arch * t * t - 0.247 * t ** 4) * len;
        let first;
        for (let col = 0; col <= cols; col++) {
          const side = (col * 2) / cols - 1,
            rib = side ** 2;
          const rad = len * t - 0.128 * rib * t + 0.016 * Math.sin(side * 6.28) * t * t;
          const p = bud(
            dx * rad - dz * side * offset,
            h + rib * offset * 0.29 + 0.021 * t * Math.cos(8 * side),
            dz * rad + dx * side * offset,
            kind + t * 0.78 + 0.064 * rib,
          );
          if (!col) {
            first = p;
            continue;
          }
          if (row === 1) indices.push(start, p - 1, p);
          else {
            const b = last + col - 1;
            indices.push(b, b + 1, p, b, p, p - 1);
          }
        }
        last = first;
      }
      const anther = bud(0.238 * dx, 0.19, 0.238 * dz, 3.72);
      const rim = bud(0.238 * cos(a + tau / petals), 0.19, 0.238 * sin(a + tau / petals), 3.72);
      indices.push(centre, anther, rim);
    }
    for (let j = 0; j < 6; j++) r(); // Preserve the grass seed independently of flower detail.
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('style', new T.Float32BufferAttribute(uv, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `uniform float tick;attribute vec3 style; varying vec3 pos,shade,petalNormal;
  void main(){
   pos=position;shade=style;petalNormal=normal;
   float wind=.16*sin(.83*pos.x+1.32*pos.z+tick*1.3)+.057*sin(3.8*pos.x-1.32*pos.z+tick*2.);
   pos.x+=(.11+wind)*pow(style.x,1.45);pos.y-=.057*style.x*wind;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
      fragmentShader:
        common +
        `varying vec3 shade,petalNormal;
  void main(){
   float e=shade.x,b=shade.z;
   float gust=.5+.5*sin(pos.x*.88+pos.z*2.3+tick*.91);
   vec3 c=mix(vec3(.008,.017,.041),mix(vec3(.017,.156,.135),vec3(.194,.193,.115),b),e);
   c+=vec3(.69,.31,.083)*pow(e,3.)*pow(b,2.)*(.37+gust);
   c+=pow(e,6.)*pow(1.-b,4.)*accent*.54;
   if(shade.y>=1.){
    vec3 n=normalize(petalNormal);
    float light=abs(dot(n,normalize(sun+vec3(.18,.38,.16))));
    float petal=fract(shade.y);
    vec3 tip=shade.y>=2.?mix(vec3(.89,.18,.061),vec3(1.,.72,.23),b):
      mix(mix(accent,vec3(.36,.46,.91),.35),vec3(1.,.91,.83),b);
    float edge=smoothstep(.63,.86,petal);
    c=mix(vec3(.321,.123,.051),tip,smoothstep(.08,.41,petal));
    float stripes=noise2(vec2(petal*10.,shade.z*238.));
    c*=.42+.37*light+.17*gust+.29*edge+.17*stripes;
    c+=tip*pow(1.-abs(dot(n,normalize(cameraPosition-pos))),4.)*.184;
    c+=pow(light,5.)*vec3(.41,.27,.142);
    if(shade.y>3.)c=mix(vec3(1.64,1.12,.26),vec3(.79,.22,.042),petal);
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
