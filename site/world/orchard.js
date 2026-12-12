// The tree is dormant until the viewer crosses the gate. It grows from a point
// on the tide, then the lanterns settle into the outline of the written word.
import * as T from './three.js';
import { common, random } from './light.js';

export function orchard(scene, u) {
  const rng = random(10652),
    v = [],
    ids = [],
    geo = [],
    sockets = [],
    starts = [],
    tips = [],
    grain = [],
    leaves = [];
  const { cos, sin, PI } = Math,
    vec = (x, y, z) => new T.Vector3(x, y, z);
  const root = vec(0, 0, -59);
  function branch(a, dir, r, length, n, twist, delay) {
    const q = dir.clone().normalize();
    const f = vec(0, 0, 1).cross(q).normalize(),
      g = q.clone().cross(f);
    let x = a.clone();
    const main = r > 0.15;
    const sides = main ? 14 : 6;
    const steps = main ? 16 : 5;
    for (let j = 0; j <= steps; j++) {
      let t = j / steps;
      x.copy(a).addScaledVector(q, t * length);
      x.y += Math.sin(t * PI) * length * (0.17 - 0.059 * n);
      x.x += Math.sin(t * PI) * length * 0.097 * sin(twist);
      // Spiral flutes run continuously along the wood, including submerged roots.
      x.x += r * 0.31 * sin(t * PI) * sin(6 * t + twist);
      x.z += r * 0.43 * sin(t * PI) * cos(9 * t + twist);
      if (r > 0.5 && n === 0) x.y -= t * t * 0.68;
      for (let k = 0; k < sides; k++) {
        let angle = (k * PI * 2) / sides + t * (main ? 1.36 : 0.46);
        let radius =
          r *
          (1 - t * 0.54) *
          (1 + 0.095 * cos(5 * angle - t * 3) + 0.042 * cos(7 * angle + 2 * t + twist));
        if (n === 5) radius *= 1 + 0.85 * Math.exp(-6 * t);
        let y = x
          .clone()
          .addScaledVector(f, cos(angle) * radius)
          .addScaledVector(g, sin(angle) * radius);
        grain.push(cos(angle - 0.96 * t) * r, sin(angle - 0.96 * t) * r, t * length);
        const index = v.length / 3;
        v.push(...y.toArray());
        // Each new limb starts at the completed tip of its parent.
        // The two cross sections of a fork share an anchor during growth.
        sockets.push(a.x, a.y, a.z);
        geo.push(delay + t * 0.054);
        if (j > 0) {
          const next = index + 1 - (k === sides - 1 ? sides : 0);
          ids.push(index - sides, index, next, index - sides, next, next - sides);
        }
      }
    }
    if (n > 0) {
      const b = n === 5 ? 6 : 3;
      for (let i = 0; i < b; i++) {
        const ang = twist + (6.28318 * (i + rng() * 0.2)) / b,
          tilt = n === 5 ? 0.61 + 0.53 * rng() : 0.85 + rng() * 0.75;
        const delta = vec(cos(ang) * sin(tilt), cos(tilt) + 0.14, sin(ang) * sin(tilt));
        delta.addScaledVector(q, n > 3 ? 0.27 : 0.76);
        branch(
          x,
          delta,
          0.56 * r,
          length * (0.58 + 0.31 * rng()),
          n - 1,
          ang + 0.6,
          delay + 0.132 + 0.012 * sin(ang * 11),
        );
      }
    } else {
      const fall = 1.5 + rng() * 3.71;
      for (let j = 0; j < 71; j++) {
        const age = rng();
        let swing = age * 0.32;
        const w = (1 - age) * 1.6 + 0.19;
        starts.push(delay + 0.13 + 0.07 * age);
        tips.push(x.x, x.y, x.z);
        leaves.push(
          x.x + w * (rng() - 0.5) + swing,
          x.y + 0.42 - fall * age * age,
          x.z + w * (rng() - 0.5),
          rng(),
        );
      }
    }
  }
  branch(root, vec(-0.21, 1, 0.04), 0.73, 4.5, 5, 2, 0);
  for (let j = 0; j < 13; j++) {
    const a = j * 2.41;
    branch(vec(0, -0.037, -59), vec(cos(a), -0.05, sin(a)), 0.59, 1 + rng() * 2.4, 0, a, 0.04);
  }
  const tree = new T.BufferGeometry();
  tree.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  tree.setAttribute('wood', new T.Float32BufferAttribute(grain, 3));
  tree.setAttribute('delay', new T.Float32BufferAttribute(geo, 1));
  tree.setAttribute('socket', new T.Float32BufferAttribute(sockets, 3));
  tree.setIndex(ids);
  tree.computeVertexNormals();
  const trunk = new T.Mesh(
    tree,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 wood,socket; varying vec3 growthAxis; attribute float delay;uniform float growth;varying vec3 pos,n;varying float reveal;
    void main(){
      reveal=smoothstep(delay,delay+.081,growth);
      pos=mix(socket,position,reveal);
      float bow=sin(reveal*3.14159);
      pos.y+=length(position-socket)*bow*.135;
      n=normal;growthAxis=wood;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
      fragmentShader:
        common +
        `varying vec3 n,growthAxis; varying float reveal; void main(){
     if(pos.y<0.||reveal<.01)discard;
     vec3 V=normalize(cameraPosition-pos);
     vec3 N=normalize(n); if(dot(N,V)<0.)N=-N;
     float rim=1.-abs(dot(N,V));
     vec2 g=growthAxis.xy+growthAxis.z*vec2(.047,-.023);
     vec2 ripple=vec2(noise2(6.*g+.57*growthAxis.z),noise2(7.*g-.34*growthAxis.z));
     float bark=hills(g*16.+ripple*.62);
     float veins=sin(g.x*81.+g.y*54.+7.*ripple.y+2.7*bark);
     float depth=smoothstep(.05,.6,pos.y);
     float soft=.5+.5*dot(N,normalize(vec3(-1.,.84,.32)));
     vec3 wood=mix(vec3(.027,.012,.034),vec3(.296,.094,.073),.65*bark+.095*veins);
     vec3 rgb=wood*(.43+.69*soft)+pow(rim,2.)*vec3(1.,.56,.275)*(.11+bark*.44)+accent*1.2*(1.-reveal);
     rgb+=mix(tint,accent,.44)*(.084+.17*bark)*max(0.,N.y)*smoothstep(1.,7.,pos.y);
     float amber=smoothstep(.89,.994,veins)*smoothstep(.38,.69,bark);
     rgb+=vec3(.95,.45,.14)*amber*(.14+.86*pow(.5+.5*sin(pos.y*1.6-tick*1.74+ripple.x*3.),2.));
     rgb*=.25+.75*depth;
     rgb+=accent*.318*exp(-17.*abs(pos.y-.062));
     gl_FragColor=vec4(mix(rgb,haze(rgb,pos),.29),1.);
   }`,
    }),
  );
  trunk.frustumCulled = false;
  scene.add(trunk);
  const cloud = new T.BufferGeometry(),
    coords = [],
    phase = [];
  for (let i = 0; i < leaves.length; i += 4) {
    coords.push(...leaves.slice(i, i + 3));
    phase.push(leaves[i + 3]);
  }
  cloud.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  cloud.setAttribute('phase', new T.Float32BufferAttribute(phase, 1));
  cloud.setAttribute('tip', new T.Float32BufferAttribute(tips, 3));
  cloud.setAttribute('startTime', new T.Float32BufferAttribute(starts, 1));
  const message = new T.BufferAttribute(new Float32Array(coords.length), 3);
  cloud.setAttribute('message', message);
  const lanterns = new T.Points(
    cloud,
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float tick,pixels,growth,blossom,chord;
   attribute vec3 message,tip; attribute float phase,startTime;
   varying float power,entropy,formed;
   void main(){
    float angle=position.z*2.62+tick*.85+phase*.58;
    float a=phase*39.89;
    vec3 home=position+.204*vec3(sin(angle),.74*sin(a+.66*tick),cos(angle+position.x));
    float progress=smoothstep(startTime,min(1.082,startTime+.125+.059*phase),growth);
    home=mix(tip,home,progress);
    home.y+=.54*sin(3.14159*progress);
    float send=smoothstep(phase*.68,.78+.22*phase,blossom);
    if(phase<.64)send=0.;
    // At the instrument the distant lettering lines up with the rim.
    // Settle the points into the opening as the listener comes ashore.
    float returning=smoothstep(-10.,7.9,cameraPosition.z)*(1.-smoothstep(2.9,8.,abs(cameraPosition.y)));
    vec3 inscription=message;
    inscription.xy=mix(message.xy,vec2(message.x*.92,6.07+(message.y-16.8)*.88),returning);
    vec3 p=mix(home,inscription,send);
    p+=sin(3.14159*send)*vec3(4.3*cos(a),3.+3.4*sin(3.*a),6.4*sin(a+position.z));
    p+=.032*vec3(sin(tick+a),cos(tick+a),0.)*send;
    vec4 eye=viewMatrix*vec4(p,1.);
    power=progress*(.46+.41*sin(angle*1.49+a)+.43*chord);
    power*=1.+1.31*sin(3.14159*progress);
    power*=1.-returning*(.43*send+.57*(1.-send));
    entropy=phase;formed=send;
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(((.16+.22*pow(phase,7.)+.29*pow(1.-phase,4.)))*(1.-.58*send)*pixels/max(1.,-eye.z),2.65,33.);
   }`,
      fragmentShader: `uniform vec3 accent,tint;varying float power,entropy,formed;
    void main(){
      float r=length(gl_PointCoord-.5);
      vec3 c=mix(tint,accent,smoothstep(.14,.82,entropy));
      c=mix(c,vec3(1.,.65,.25),step(.89,entropy));
      float f=.095+.67*pow(1.-entropy,6.)+.78*pow(entropy,8.);
      c=mix(c,vec3(1.,.87,.63),formed*.89);
      gl_FragColor=vec4(c*power*(exp(-r*r*39.)+.238*exp(-r*7.))*(f+1.31*formed),1.);
    }`,
    }),
  );
  lanterns.frustumCulled = false;
  scene.add(lanterns);
  function setWord(text, seed) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.width = 1600;
    canvas.height = 350;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'white';
    ctx.textBaseline = 'middle';
    ctx.font = '246px Instrument, Georgia, serif';
    const w = Math.min(1470, ctx.measureText(text).width);
    ctx.fillText(text, 800, 159, 1470);
    const buf = ctx.getImageData(0, 0, 1600, 350).data;
    const indices = [];
    for (let i = 3; i < buf.length; i += 4) if (buf[i] > 128) indices.push(i >> 2);
    if (!indices.length) return false;
    const randomize = random(seed);
    const ratio = Math.min(0.0286, 16.2 / (w + 19));
    for (let k = 0; k < message.count; k++) {
      const i = indices[Math.floor(indices.length * randomize())];
      message.setXYZ(
        k,
        ((i % 1600) - 800) * ratio,
        16.8 - (Math.floor(i / 1600) - 164) * ratio,
        -52 + (randomize() - 0.5) * 0.22,
      );
    }
    message.needsUpdate = true;
    return true;
  }
  // A generous trunk and crown target covers the lanterns between branches.
  const crown = new T.Sphere(vec(0, 8.2, -59), 5.47);
  const trunkBox = new T.Box3(vec(-1.92, 0, -60), vec(1.26, 5.8, -58));
  return {
    setWord,
    hit(ray) {
      return ray.intersectsSphere(crown) || ray.intersectsBox(trunkBox);
    },
    update() {
      const show = u.growth.value > 0.003;
      trunk.visible = show;
      lanterns.visible = show && u.growth.value > 0.69;
    },
  };
}
