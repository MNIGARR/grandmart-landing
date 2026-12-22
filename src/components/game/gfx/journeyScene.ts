import * as THREE from 'three';
import { type Journey, type Phase, roadX, routeLength } from '../journey';
import { createKit, type Kit } from './kit';
import type { loadPeople } from './staff';
import type { Sfx } from './sfx';
import { player } from './player';
import { bedroom } from './bedroom';
import { avenue } from './avenue';

const { smoothstep: ease } = THREE.MathUtils;
const pi = Math.PI;

export function journeyScene(base: Kit, models: Awaited<ReturnType<typeof loadPeople>>, trip: Journey, sound: Sfx) {
  const { R, lite, env } = base;
  function stage(sky: string, outside: boolean) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sky);
    scene.add(new THREE.HemisphereLight(outside ? 0xfffcf5 : 0xffefd8, 0xdbbaa9, .95));
    const sun = new THREE.DirectionalLight(outside ? 0xfff3de : 0xffe7c0, 1.48);
    sun.position.set(-2.8, 3.35, 2.15);
    sun.castShadow = !outside;
    Object.assign(sun.shadow.camera, { near: .1, far: 14, left: -5, right: 5, top: 4, bottom: -4 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .018;
    scene.add(sun);
    if (outside) scene.fog = new THREE.Fog('#b7d2ee', 22, 87);
    return createKit(R, scene, env, lite);
  }
  const home = stage('#eed5b0', false);
  const city = stage('#b7d2ee', true);
  const room = bedroom(home, models.street.city);
  const street = avenue(city, models);
  const actor = player(home, models.woman ?? models.man, !!models.woman);
  const { root, hips } = actor;
  const camera = new THREE.PerspectiveCamera(49, 1, .032, 105);
  const focus = new THREE.Vector3(), at = new THREE.Vector3(), eye = new THREE.Vector3();
  const shade = home.canvasTex(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, '#151217ac'); fade.addColorStop(1, '#15121700');
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.98, .59),
    home.basic('white', { map: shade, transparent: true, depthWrite: false }));
  shadow.rotation.x = -pi / 2;
  let prev: Phase | undefined, clock = 0, outside = false, paused = false;
  let lastView = trip.snapshot(), lastAspect = 0, lastWidth = 0;
  function draw(dt: number, reduce: boolean) {
    trip.tick(dt, reduce);
    const view = trip.snapshot();
    const { phase, overlay, outfit } = view;
    const aspect = R.domElement.clientWidth / Math.max(1, R.domElement.clientHeight);
    if (overlay && view === lastView && lastAspect === aspect && lastWidth === R.domElement.width) return;
    lastView = view;
    lastAspect = aspect;
    lastWidth = R.domElement.width;
    const u = trip.fraction;
    const change = phase !== prev;
    if (change) {
      if (phase === 'keys' || phase === 'route') sound.pick();
      if (phase === 'dressed') sound.rustle();
      if (phase === 'car' || phase === 'leaving' || phase === 'entering') sound.door(true);
      if (phase === 'arrived') sound.win();
    }
    if (phase === 'street') outside = true;
    const scene = (outside ? city : home).S;
    if (root.parent !== scene) scene.add(root, shadow);
    if (paused !== !!overlay || change) {
      paused = !!overlay;
      sound.ambience(paused || !outside, false);
    }
    if (outside) sound.traffic(.09 + trip.speed / 36, 0, true);
    if (!paused && !reduce) clock += dt;
    const portrait = aspect < 1;
    camera.aspect = aspect;
    camera.fov = portrait ? 66 : 49;
    camera.updateProjectionMatrix();
    let stride = 0, weight = 0, reach = 0, sit = 0;
    let clothes = outfit;
    root.visible = true;
    root.rotation.set(0, 0, 0, 'YXZ');
    function walk(t: number, metres: number) {
      stride = t * metres * .77;
      weight = ease(Math.min(t, 1 - t), 0, .12);
    }
    if (!outside) {
      const wake = phase === 'sleep' ? 0 : phase === 'rising' ? u : 1;
      const stand = ease(wake, .57, 1);
      const approach = phase === 'approaching' ? u : ['sleep', 'rising', 'room'].includes(phase) ? 0 : 1;
      const collect = phase === 'collecting' ? u : ['keys', 'leaving'].includes(phase) ? 1 : 0;
      const exit = phase === 'leaving' ? u : 0;
      const open = ease(approach, .51, 1) * (1 - ease(collect, 0, .32));
      room(ease(wake, .03, .45), open, collect >= .8, ease(exit, .24, .76));
      if (approach < 1) clothes = -1;
      const sitUp = ease(wake, .02, .51);
      sit = sitUp * (1 - stand);
      root.position.set(
        -1.27 + .59 * ease(wake, .23, .66) + .31 * stand + 1.3 * approach +
        1.52 * Math.min(1, collect / .68) + .99 * Math.min(1, exit / .56),
        .815 - .092 * sit + (hips - .815) * stand,
        -.82 + .66 * stand - .2 * approach - .71 * Math.min(1, collect / .68) - .88 * ease(exit, .48, 1),
      );
      root.rotation.x = -pi / 2 * (1 - sitUp) + .19 * Math.sin(stand * pi);
      root.rotation.y = (pi / 2) * ease(wake, .26, .68) - 1.38 * stand;
      if (phase === 'approaching') {
        walk(u, 1.32);
        root.rotation.y = 1.72 * ease(u, 0, .15) * (1 - ease(u, .77, 1));
      }
      if (collect > 0) {
        const t = Math.min(1, collect / .68);
        walk(t, 1.7);
        reach = ease(collect, .6, .8) * (1 - ease(collect, .8, 1));
        root.rotation.y = 2 * ease(collect, 0, .12) + 1.14 * ease(collect, .52, .67) - 3 * ease(collect, .82, 1);
        root.rotation.x = reach * .18;
      }
      if (exit) {
        walk(exit, 1.92);
        root.rotation.y = 1.57 * (1 + ease(exit, .4, .63));
      }
      const x = root.position.x;
      eye.set(1.03, 2.05, portrait ? 2.36 : 2.72);
      at.set(x + (portrait ? 0 : .24), .83, -.44);
      eye.lerp(new THREE.Vector3(portrait ? -.08 : .32, 2.14, portrait ? .84 : .89), 1 - stand);
      at.lerp(new THREE.Vector3(-1.3, .82, -.92), 1 - stand);
      eye.x += 1.13 * approach + 1.15 * collect;
      eye.z -= .46 * approach + .44 * collect;
      eye.y -= .61 * approach;
      at.z -= .42 * collect;
      if (phase === 'wardrobe' && !portrait) at.x = x - .39;
    } else {
      const m = trip.distance, end = -routeLength;
      const x = roadX(m) + trip.offset;
      const bend = roadX(m + 1) - roadX(m);
      street.drive(m, trip.controls.has('brake') || m > routeLength - 17);
      street.car.position.set(x, 0, -m);
      street.car.rotation.y = -Math.atan(bend) - trip.steering * .13 * Math.min(1, trip.speed / 3);
      root.visible = false;
      if (phase === 'street' || phase === 'boarding') {
        const t = phase === 'street' ? 0 : u;
        root.visible = t < .83;
        root.position.set(-2.95 + 2.14 * t, hips - .39 * ease(t, .59, .95), 1.05 - 1.25 * t);
        root.rotation.y = t ? 2.12 : -.29;
        root.rotation.x = .39 * ease(t, .59, .9);
        walk(t, 2.43);
        eye.set(-5.45, 2.14, portrait ? 6.5 : 4.38);
        at.set(-1.01, .85, .18);
      } else if (phase === 'entrance' || phase === 'entering' || phase === 'exiting' || phase === 'inside') {
        const t = phase === 'exiting' ? u : 1;
        const p = phase === 'entering' ? u : phase === 'inside' ? 1 : 0;
        root.visible = t > .15;
        root.position.set(-.89 - .75 * ease(t, 0, .41) + 1.64 * ease(p, .05, .68),
          hips - .34 * (1 - ease(t, 0, .39)), end - .24 - 2.13 * t - 4.31 * p);
        root.rotation.y = pi - .46 * Math.sin(p * pi);
        walk(t < 1 ? t : p, t < 1 ? 2.44 : 4.81);
        street.open(ease(p, .44, .86));
        eye.set(-3.25 + 3.25 * p, 1.88, end + (portrait ? 2.1 : 1.75) - 6.1 * p);
        at.set(-.64 * (1 - p), 1.91 - p * .79, end - 4.75 - p * 2.5);
      } else {
        const distance = portrait ? 8.2 : 7.38;
        eye.set(x - bend * distance, 2.8, -m + distance);
        at.set(x + bend * 4, .95 + ease(m, routeLength - 14, routeLength) * .74, -m - 3.5);
      }
    }
    actor.fob.visible = ['keys', 'leaving', 'street', 'boarding'].includes(phase);
    if (root.visible) actor.pose(clothes, stride, weight, overlay === 'phone', reach, sit, clock);
    shadow.visible = root.visible && !['sleep', 'rising'].includes(phase);
    shadow.position.set(root.position.x, .018, root.position.z);
    const snap = reduce || !prev || (phase === 'street' && change) || phase === 'driving';
    const blend = snap ? 1 : 1 - Math.exp(-dt * 6);
    camera.position.lerp(eye, blend);
    focus.lerp(at, blend);
    camera.lookAt(focus);
    prev = phase;
    R.info.reset();
    R.shadowMap.needsUpdate = !outside && (change || !['room', 'wardrobe', 'dressed', 'keys', 'sleep'].includes(phase));
    R.clear();
    R.render(scene, camera);
  }

  function dispose() {
    sound.traffic(0, 0, false);
    sound.ambience(true, false);
    // The market owns the loaded meshes and their maps. Only release journey resources.
    const cars = models.street.cars;
    for (const scene of [home.S, city.S]) scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight && o.shadow.map instanceof THREE.WebGLRenderTarget) o.shadow.map.dispose();
      if (!(o instanceof THREE.Mesh)) return;
      if (o instanceof THREE.SkinnedMesh) o.skeleton.boneTexture?.dispose();
      else if (!cars.some((c) => c?.geometry === o.geometry)) o.geometry.dispose();
      const material = o.material as THREE.MeshStandardMaterial;
      const map = material.map;
      if (map && !(o instanceof THREE.SkinnedMesh) && map !== models.street.city && !cars.some((c) => c?.paint === map))
        map.dispose();
      material.dispose();
    });
  }
  return { draw, dispose };
}
