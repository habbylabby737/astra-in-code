// Give each played note a pair of moving wings. The same geometry serves all
// eight voicings. World positions keep a note in the place it was played.
import * as T from './three.js';
import { random } from './light.js';

export function echoes(scene, u) {
  const rand = random(479),
    verts = [],
    ring = [];
  for (let i = 0; i < 3400; i++) {
    const phi = rand() * Math.PI * 2,
      s = Math.sin(phi),
      c = Math.cos(phi);
    const wing = s > 0;
    let radius = wing ? 0.39 + 0.29 * (1 + s) * Math.max(0, c) : 0.3 + 0.12 * Math.sin(1.73 * phi);
    radius *= 0.97 + 0.036 * Math.cos(phi * 15);
    const t = i % 5 === 0 ? 0.97 + rand() * 0.03 : Math.sqrt(rand());
    const edge = radius * t,
      scale = wing ? 0.77 : 0.96;
    let x = (wing ? 0.34 : 0.224) + c * edge * scale,
      y = (wing ? 0.06 : -0.08) + s * edge;
    if (i % 20 === 0) {
      x = 0.024 * rand();
      y = rand() * 0.64 - 0.32;
    }
    const sep = Math.max(0.02, Math.abs(x));
    const vein = Math.pow(Math.max(0, Math.cos(Math.atan2(y, sep) * 51)), 18);
    verts.push(
      sep * (i % 2 ? 1 : -1),
      y,
      (0.12 + 0.31 * vein + 0.64 * (t > 0.94)) * rand() + 0.014,
    );
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  for (let i = 0; i < 8; i++) {
    const uniform = {
      pixels: u.pixels,
      age: { value: 0 },
      seed: { value: i },
      color: { value: new T.Color() },
    };
    const b = new T.Points(
      shape,
      new T.ShaderMaterial({
        uniforms: uniform,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
       uniform float pixels,age,seed;
       varying float light;
       void main(){
         float beat=sin(age*(8.+seed*.37)+seed);
         float phase=.37+beat*.84;
         float r=position.x;
         vec3 p=vec3(r*cos(phase),position.y,abs(r)*sin(phase));
         float rise=smoothstep(0.,.53,age);
         float end=smoothstep(3.,5.4,age);
         float x=position.z*94.;
         p*=.29+.19*rise;
         p+=(1.-rise+end)*vec3(cos(x),sin(x),sin(x*1.9))*.65;
         p.x+=sin(age*2.+seed)*age*.23;
         p.y+=.42*age+.097*cos(age*4.+seed)+.24*age*end;
         p.z-=age*.66;
         vec4 v=modelViewMatrix*vec4(p,1.);
         light=position.z*(1.-end)*(.52+.2*beat);
         gl_Position=projectionMatrix*v;
         gl_PointSize=clamp(.029*pixels/max(.01,-v.z),1.98,13.);
       }`,
        fragmentShader: `
        uniform vec3 color;varying float light;
        void main(){vec2 p=gl_PointCoord-.5;
          gl_FragColor=vec4(color*light*(2.15*exp(-dot(p,p)*32.)+.056),1.);
        }`,
      }),
    );
    scene.add(b);
    b.visible = false;
    b.frustumCulled = false;
    ring.push(b);
  }
  let index = 0;
  return {
    play(pos, view, note) {
      const b = ring[index++ % ring.length];
      b.position.copy(pos);
      b.quaternion.copy(view);
      b.material.uniforms.color.value.setHSL((0.06 + note * 0.119) % 1, 0.93, 0.71);
      b.material.uniforms.age.value = 0;
      b.visible = true;
    },
    clear() {
      for (const b of ring) b.visible = false;
    },
    tick(dt) {
      for (const b of ring)
        if (b.visible) {
          const a = b.material.uniforms.age;
          a.value += dt;
          b.visible = a.value < 5.4;
        }
    },
  };
}
