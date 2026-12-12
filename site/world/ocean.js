import * as T from './three.js';
import { station } from './station.js';
import { sky, surface, simple, texture } from './light.js';
import { meadow } from './meadow.js';
import { orchard } from './orchard.js';
import { lens } from './optics.js';
import { pod, flock } from './pod.js';
import { land, glow } from './land.js';
export const limit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function world(canvas, offline = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: offline,
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.064, 440),
    mirror = camera.clone();
  const target = new T.WebGLRenderTarget(640, 360);
  const waves = Array.from({ length: 5 }, () => new T.Vector4(0, 0, -9, 0));
  const data = {
    weather: 0,
    spin: 0,
    lamps: new T.Vector4(0, 0, 0, 0),
    powered: 1,
    send: 0,
    reply: 0,
    watch: 0,
    film: 0,
    focal: 0,
    growth: 0,
    blossom: 0,
    burst: 0,
    focus: 0,
    tick: 0,
    screen: new T.Vector2(),
    pixels: 820,
    sun: new T.Vector3(0, 0.079, -1).normalize(),
    noiseMap: texture(),
    reflection: target.texture,
    tint: new T.Vector3(0.51, 0.62, 1),
    accent: new T.Vector3(0.36, 0.86, 1),
    gift: new T.Vector3(0, 0, 0),
    chime: 0,
    timeOfDay: 0,
    chord: 0,
    waves,
  };
  const u = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, { value: v }]));
  const optics = lens(renderer, u, offline);
  const shell = new T.Mesh(
    new T.SphereGeometry(360, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      vertexShader: simple,
      fragmentShader: sky,
      depthWrite: false,
    }),
  );
  shell.renderOrder = -5;
  scene.add(shell);
  const water = new T.Mesh(
    new T.PlaneGeometry(550, 550),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: simple,
      fragmentShader: surface,
      side: T.DoubleSide,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  const { lights, wetness } = land(scene, u);
  station(scene, u);
  glow(scene, u, lights);
  meadow(scene, u);
  const tree = orchard(scene, u);
  const whales = pod(scene, u);
  flock(scene, u);
  function resize(w, h) {
    renderer.setSize(w, h, false);
    optics.resize(w, h);
    u.screen.value.set(w, h);
    camera.aspect = w / h;
    camera.fov = 60 + 18 * limit((1.18 - camera.aspect) * 1.36);
    camera.userData.fov = camera.fov;
    camera.updateProjectionMatrix();
    const res = Math.min(offline ? 0.83 : 0.56, 1160 / Math.max(w, h));
    target.setSize(Math.round(w * res), Math.round(h * res));
  }
  function draw(t, x = 0, y = 1.67, z = 12, yaw = 0, pitch = 0.081, roll = 0) {
    u.tick.value = t;
    u.sun.value.set(0, 0.079 - 0.127 * u.timeOfDay.value, -1).normalize();
    whales.move(t);
    tree.update();
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, -yaw, roll, 'YXZ');
    camera.updateMatrixWorld();
    mirror.copy(camera);
    mirror.position.y = -y;
    mirror.rotation.set(-pitch, -yaw, -roll, 'YXZ');
    mirror.updateMatrixWorld();
    water.visible = false;
    u.pixels.value = target.height;
    shell.position.copy(mirror.position);
    renderer.setRenderTarget(target);
    renderer.render(scene, mirror);
    u.pixels.value = canvas.height;
    shell.position.copy(camera.position);
    water.visible = true;
    optics.draw(scene, camera);
  }
  return {
    draw,
    resize,
    tree,
    wetness,
    whales,
    u,
    renderer,
    scene,
    camera,
  };
}
