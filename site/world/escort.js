// The missing point has a second life in the live shot. Its two wings grow
// out of the star and carry the viewer back to the tree.
import * as T from './three.js';
import { random } from './light.js';
import { route } from './land.js';

export function escort(scene, u) {
  const scatter = random(63195),
    v = [],
    ink = [];
  const { sin, cos, PI, pow } = Math;
  for (let i = 0; i < 6300; i++) {
    const sign = i % 2 ? -1 : 1;
    const r = scatter(),
      s = scatter(),
      w = scatter();
    if (i < 420) {
      const a = s * 2 * PI;
      v.push(cos(a) * r * 0.082, sin(a) * r * 0.088, w * 0.084);
      ink.push(1.68, 0.72, 0.21);
    } else {
      // Sweep the wings away from the thorax. The ragged trailing edge
      // follows a different curve from the long pointed upper wing.
      const top = i < 4150;
      const angle = top ? -0.32 + 1.27 * s : -1.27 + 1.13 * s;
      const curve = top ? 0.55 + 0.525 * s : 0.61 + 0.09 * cos(4.6 * s);
      const peak = pow(Math.max(0, sin(PI * s)), top ? 0.34 : 0.61);
      const bound =
        curve * (0.336 + 0.85 * peak) +
        0.14 * pow(0.5 + 0.5 * cos(13 * PI * s), 2) * (!top ? 1 : 0.16);
      const t = i % 6 === 0 ? 0.982 + 0.018 * r : Math.sqrt(r);
      const x = t * bound * cos(angle);
      v.push(sign * x, t * bound * sin(angle), w * 0.018);
      const vein = pow(0.5 + 0.5 * cos(54 * s + 2 * t), 12);
      const light = (0.024 + 0.39 * vein + 0.44 * Number(t > 0.962)) * w;
      ink.push(light * (0.44 + t * 0.86), light * (0.56 + 0.21 * t), light * (1.42 - t * 1.12));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(ink, 3));
  const clock = { value: 0 },
    expand = { value: 0 };
  const point = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { age: clock, pixels: u.pixels, expand },
      vertexShader: `attribute vec3 color; uniform float age,pixels,expand;varying vec3 glow;
   void main(){
     float flap=.47+.785*sin(11.*age+.67*sin(2.77*age));
     vec3 q=position;
     float wing=step(.125,length(q.xy));
     q.y+=.048*cos(q.x*8.+age*11.)*wing;
     q.z+=abs(q.x)*sin(flap);
     q.x*=cos(flap);
     q*=mix(1.,expand,wing);
     vec4 v=modelViewMatrix*vec4(q,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(.018*pixels/max(.1,-v.z),1.8,9.);
     glow=color*(1.-wing*(1.-expand))*(.42+.14*sin(age*7.));
   }`,
      fragmentShader: `varying vec3 glow;
     void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(glow*exp(-dot(p,p)*18.),1.);}`,
    }),
  );
  const root = new T.Group();
  // The star trail is additive. A translucent membrane gives the wings a
  // silhouette even against the sun. Both passes use the same hinge motion.
  const xyz = [],
    tex = [],
    triangles = [];
  for (const side of [-1, 1])
    for (const fore of [true, false]) {
      const offset = xyz.length / 3;
      for (let i = 0; i <= 72; i++) {
        const s = i / 72;
        const angle = fore ? -0.32 + 1.27 * s : -1.27 + 1.13 * s;
        const curve = fore ? 0.55 + 0.525 * s : 0.61 + 0.09 * cos(4.6 * s);
        const peak = pow(Math.max(0, sin(PI * s)), fore ? 0.34 : 0.61);
        const bound =
          curve * (0.336 + 0.85 * peak) +
          0.14 * pow(0.5 + 0.5 * cos(13 * PI * s), 2) * (!fore ? 1 : 0.16);
        for (let j = 0; j <= 7; j++) {
          const t = j / 7;
          xyz.push(side * t * bound * cos(angle), t * bound * sin(angle), fore ? -0.011 : -0.027);
          tex.push(t, s);
          if (j * i) {
            const k = offset + i * 8 + j;
            triangles.push(k - 9, k - 8, k, k - 9, k, k - 1);
          }
        }
      }
    }
  const sheet = new T.BufferGeometry();
  sheet.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  sheet.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
  sheet.setIndex(triangles);
  const wings = new T.Mesh(
    sheet,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { age: clock, expand },
      vertexShader: `uniform float age,expand;varying vec2 wing;
    void main(){
      wing=uv;
      float flap=.47+.785*sin(11.*age+.67*sin(2.77*age));
      vec3 q=position;
      q.y+=.048*cos(q.x*8.+age*11.)*smoothstep(.04,.12,length(q.xy));
      q.z+=abs(q.x)*sin(flap);
      q.x*=cos(flap);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q*expand,1.);
    }`,
      fragmentShader: `varying vec2 wing;uniform float age,expand;
    void main(){
      float t=wing.x;
      float veins=pow(.5+.5*cos(54.*wing.y+2.*t),4.);
      float opal=.5+.5*sin(12.*t+5.*wing.y-2.*age);
      vec3 c=mix(vec3(.081,.044,.24),vec3(.043,.69,.94),opal*.93)*(.97-.74*veins);
      c=mix(c,vec3(.027,.014,.075),smoothstep(.63,.95,t));
      c+=vec3(1.,.51,.15)*smoothstep(.922,1.,t);
      gl_FragColor=vec4(c,.963*expand);
    }`,
    }),
  );
  wings.renderOrder = 2;
  point.renderOrder = 3;
  root.add(wings, point);
  scene.add(root);
  root.visible = false;
  // A short trail, stored in world space, traces the actual route.
  const history = [],
    tail = new T.BufferGeometry(),
    position = new T.BufferAttribute(new Float32Array(108 * 3), 3);
  tail.setAttribute('position', position);
  const dust = new T.Points(
    tail,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { age: clock, pixels: u.pixels },
      vertexShader: `uniform float age,pixels;varying float power;void main(){
     float d=float(gl_VertexID)/108.;
     power=(1.-d)*(.48+.37*sin(d*967.+age*6.));
     vec3 p=position+.111*d*vec3(sin(467.*d),cos(733.*d)-2.,sin(d*280.));
     vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
     gl_PointSize=clamp(pixels*.026*(1.-d)/max(.1,-q.z),1.6,9.);
   }`,
      fragmentShader: `varying float power;void main(){
     vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(vec3(1.,.63,.14)*power*exp(-dot(p,p)*15.),1.);
   }`,
    }),
  );
  dust.frustumCulled = false;
  dust.visible = false;
  scene.add(dust);
  const target = new T.Vector3(),
    test = new T.Sphere(root.position, 0.72);
  let age = 0;
  function clear() {
    age = 0;
    history.length = 0;
    root.visible = dust.visible = false;
  }
  return {
    clear,
    hit(ray) {
      return root.visible && ray.intersectsSphere(test);
    },
    tick(dt, z, enabled, aspect) {
      if (!enabled) {
        if (root.visible) clear();
        return;
      }
      age += dt;
      const close = Math.min(1, Math.max(0, (-z - 18) / 12));
      const height = 1.12 + 0.19 * sin(age * 2.91) + 0.081 * cos(age * 4.5) + close * 1.6;
      const reach = Math.min(1.13, aspect * 1.23);
      const ahead = z - 4.03 - 0.68 * sin(age * 1.04) - 5.4 * close;
      target.set(
        route(ahead) * Math.min(1, aspect) +
          reach * (0.89 * sin(age * 1.18) + 0.27 * cos(age * 0.77)),
        height,
        ahead,
      );
      if (age < 2.1) {
        let t = age / 2.1;
        target.x += reach * 0.79 * (1 - t);
        target.y += 1.43 * sin(t * PI);
      }
      // Keep the first invitation inside the narrower portrait frustum.
      if (age < 4 && aspect < 0.82)
        target.x = Math.min(
          0.56 * (z - ahead) * aspect,
          Math.max(-0.56 * (z - ahead) * aspect, target.x),
        );
      if (history.length === 0) root.position.copy(target);
      root.position.lerp(target, 1 - Math.exp(-dt * 6.9));
      root.rotation.set(0.28 * cos(2.4 * age), 0.36 * sin(1.47 * age), -0.23 * cos(age * 1.36));
      root.scale.setScalar(0.385 + 0.162 * close + 0.144 * Math.exp(-age));
      root.visible = dust.visible = true;
      history.unshift(root.position.clone());
      while (history.length > 41) history.pop();
      for (let i = 0; i < 108; i++) {
        const d = ((history.length - 1) * i) / 108,
          q = Math.floor(d);
        const a = history[q],
          b = history[q + 1] || a;
        position.setXYZ(
          i,
          a.x + (b.x - a.x) * (d - q),
          a.y + (b.y - a.y) * (d - q),
          a.z + (b.z - a.z) * (d - q),
        );
      }
      position.needsUpdate = true;
      expand.value = Math.min(1, age / 0.93);
      clock.value = age;
    },
  };
}
