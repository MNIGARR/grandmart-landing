import * as THREE from 'three';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from './kit';
import type { detailKit } from './market';
import type { createDetailLevels } from './detail';
import type { loadPeople } from './staff';
import type { Point } from '../navigation';

// Parallel to the shelf. The second line is kept clear for passing a trolley.
export const aisles = [
  { start: -7.22, end: 2.55, edge: 6.9, vertical: false, offset: 12.8, color: '#598598' },
  { start: -15.92, end: -11.96, edge: 8.7, vertical: false, offset: 1.1, color: '#ac5434' },
  { start: 2.65, end: 8.36, edge: 15.5, vertical: true, offset: 6.3, color: '#657d54' },
] as const;
const smooth = THREE.MathUtils.smoothstep;
const pi = Math.PI;

// Distance drives both the root and the animation. Slow down to look at products
// and turn in place at the ends instead of sliding in a frozen walk pose.
export function customerPath(aisle: (typeof aisles)[number]) {
  const { start, end, vertical, edge } = aisle;
  const sections = Math.ceil((end - start) / 4);
  const span = (end - start) / sections,
    walkTime = span / 0.99 + 0.4;
  const duration = walkTime + 5.6;
  let clock = aisle.offset,
    side = 0.93,
    avoid = 0;
  const pose = { x: 0, z: 0, yaw: 0, step: 0, speed: 0, reach: 0, study: 0, look: 0 };
  function move(dt: number, player: Point, cart?: Point) {
    clock += dt;
    const trip = Math.floor(clock / duration) % (sections * 2);
    const forward = trip < sections;
    const dir = forward ? 1 : -1;
    const sec = forward ? trip : 2 * sections - 1 - trip;
    const t = clock % duration;
    const u = Math.min(t, walkTime);
    const ramp = 0.4;
    const distance =
      u < ramp
        ? (0.5 * u * u) / ramp
        : u > walkTime - ramp
          ? walkTime - ramp - (0.5 * (walkTime - u) ** 2) / ramp
          : u - ramp * 0.5;
    const position = start + sec * span + (forward ? 0 : span) + dir * 0.99 * distance;
    const approaching = (point: Point) => {
      const lateral = vertical ? edge - point.x : point.z - edge;
      const along = Math.abs((vertical ? point.z : point.x) - position);
      return along < 1.92 && lateral > 0.05 && lateral < 1.55;
    };
    if (approaching(player) || (cart && approaching(cart))) avoid = 0.72;
    else avoid = Math.max(0, avoid - dt);
    const wait = t - walkTime;
    const browsing = smooth(wait, -0.16, 0.57) * (1 - smooth(wait, 4.81, 5.6));
    side += THREE.MathUtils.clamp((avoid ? 1.982 : 0.88 - 0.346 * browsing) - side, -dt * 1.18, dt * 1.18);
    pose.x = vertical ? edge - side : position;
    pose.z = vertical ? position : edge + side;
    const over = wait > 4.81 && (forward ? sec === sections - 1 : sec === 0);
    const angle = vertical ? pi / 2 : pi;
    pose.yaw = angle - ((over ? -dir : dir) * (1 - browsing) * pi) / 2;
    pose.step += Math.max(0, Math.min(1, t / ramp, (walkTime - t) / ramp)) * dt * 0.763;
    pose.speed = smooth(Math.min(t, walkTime - t), 0, ramp);
    pose.look = browsing;
    pose.study = smooth(wait, 1.7, 2.42) * (1 - smooth(wait, 3.51, 4.18));
    pose.reach = (1 - smooth(side, 0.56, 0.9)) * smooth(wait, 0.7, 1.51) * (1 - smooth(wait, 4.16, 4.77));
    return pose;
  }
  return move;
}

// Bake the basket ribs and their colours once. All customers share one draw per basket.
function handBasket(k: Kit, source: THREE.Group) {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (geo: THREE.BufferGeometry, colour: THREE.Color) => {
    const n = geo.attributes.position.count,
      data = new Float32Array(3 * n);
    for (let j = 0; j < n; j++) colour.toArray(data, j * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
    parts.push(geo);
  };
  for (const rib of source.children) {
    if (!(rib instanceof THREE.Mesh)) continue;
    rib.updateMatrix();
    paint(rib.geometry.clone().applyMatrix4(rib.matrix), rib.material.color);
  }
  paint(new THREE.BoxGeometry(0.108, 0.245, 0.092).translate(0.108, 0.133, 0.056), k.srgb('#f2dcbf'));
  paint(new THREE.BoxGeometry(0.1085, 0.066, 0.093).translate(0.108, 0.188, 0.056), k.srgb('#30577b'));
  paint(new THREE.CylinderGeometry(0.043, 0.044, 0.225, 10).translate(-0.082, 0.119, -0.022), k.srgb('#782f1e'));
  paint(new THREE.CylinderGeometry(0.021, 0.043, 0.062, 10).translate(-0.082, 0.261, -0.022), k.srgb('#bd8c32'));
  for (let i = 0; i < 3; i++)
    paint(
      new THREE.SphereGeometry(0.051, 8, 6).translate(0.045 - i * 0.084, 0.062, 0.092),
      k.srgb(i === 1 ? '#c9b145' : '#a3421d'),
    );
  const body = BufferGeometryUtils.mergeBufferGeometries(parts);
  body.translate(0, -0.4, 0).rotateY(pi / 2);
  parts.forEach((p) => p.dispose());
  return new THREE.Mesh(body, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

export function customers(
  k: Kit,
  models: Awaited<ReturnType<typeof loadPeople>>,
  detail: ReturnType<typeof createDetailLevels>,
  props: ReturnType<typeof detailKit>,
  occluded: (eye: THREE.Vector3, bounds: THREE.Box3) => boolean,
) {
  const basket = handBasket(k, props.basket);
  const up = new THREE.Vector3(0, 1, 0),
    dir = new THREE.Vector3(),
    rotation = new THREE.Quaternion(),
    inverse = new THREE.Quaternion();
  const bounds = new THREE.Sphere(new THREE.Vector3(), 1.12);
  const box = new THREE.Box3();
  const shoppers = aisles.flatMap((aisle, i) => {
    const female = i === 1;
    const source = female ? models.woman : models.man;
    const clip = source?.animations.find((a) => a.name === 'walk');
    if (!source || !clip) return [];
    const group = new THREE.Group(),
      person = SkeletonUtils.clone(source);
    group.scale.setScalar([1, 0.978, 0.952][i]);
    if (i === 2) person.scale.x *= 1.09;
    group.add(person);
    k.S.add(group);
    const bones = new Map<string, THREE.Bone>();
    const color = k.srgb(aisle.color);
    person.traverse((node) => {
      if (node instanceof THREE.Bone) bones.set(node.name, node);
      if (!(node instanceof THREE.SkinnedMesh)) return;
      node.frustumCulled = false;
      const mat = (node.material as THREE.MeshStandardMaterial).clone();
      mat.roughness = 0.88;
      mat.metalness = 0;
      mat.customProgramCacheKey = () => (female ? 'customer-knit' : 'customer-tee');
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.shirt = { value: color };
        shader.vertexShader =
          'varying vec3 garment;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n garment=position;');
        shader.fragmentShader =
          'uniform vec3 shirt;varying vec3 garment;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
          vec3 base=diffuseColor.rgb;
          if(${female ? 'garment.y>.76 && garment.y<1.34 && base.g>base.b*2.3 && base.r>base.g*1.35' : 'garment.y>.884 && garment.y<1.48 && base.r<.26 && abs(base.b-base.r)<.06'}){
            diffuseColor.rgb=shirt*clamp(base.r*${female ? '1.48' : '10.4'},.21,1.62);
          }`,
          );
      };
      node.material = mat;
    });
    const reach = bones.get('RightArm')!,
      fore = bones.get('RightForeArm')!,
      right = bones.get('RightHand')!;
    const carry = bones.get('LeftArm')!,
      lower = bones.get('LeftForeArm')!,
      hand = bones.get('LeftHand')!;
    const head = bones.get('Head')!,
      rest = head.quaternion.clone();
    const bag = basket.clone();
    const pack = new THREE.Group();
    const shade = k.mat(female ? '#b52f21' : '#1e6c69');
    k.box(0.064, 0.124, 0.063, shade, 0, 0, 0, pack, false);
    k.box(0.066, 0.051, 0.065, k.mat('#ffe6bc'), 0, 0.008, 0, pack, false);
    group.add(bag, pack);
    props.shadow(group, 0, 0.007, 0, 0.85, 0.76);
    const action = new THREE.AnimationMixer(person);
    const walk = action.clipAction(clip).play();
    const move = customerPath(aisle);
    const lod = detail.person(group, female ? 'casual-woman' : 'casual-man');
    const wrist = new THREE.Vector3();
    let time = 0,
      lastPose = -1;
    function aim(bone: THREE.Bone, x: number, y: number, z: number, roll: number) {
      bone.parent!.getWorldQuaternion(inverse).invert();
      dir.set(x, y, z).normalize().applyQuaternion(group.quaternion).applyQuaternion(inverse);
      bone.quaternion.setFromUnitVectors(up, dir).multiply(rotation.setFromAxisAngle(up, roll));
      bone.updateWorldMatrix(false, false);
    }
    return [
      (dt: number, frustum: THREE.Frustum, eye: THREE.Vector3, player: Point, cart?: Point) => {
        const p = move(dt, player, cart);
        bounds.center.set(p.x, 0.91, p.z);
        const d2 = eye.distanceToSquared(bounds.center);
        time += dt;
        group.visible = d2 < 26 * 26 && frustum.intersectsSphere(bounds);
        if (group.visible && d2 > 9) {
          box.min.set(p.x - 0.71, 0, p.z - 0.71);
          box.max.set(p.x + 0.71, 1.89, p.z + 0.71);
          group.visible = !occluded(eye, box);
        }
        if (!group.visible) {
          lastPose = -1;
          return;
        }
        lod(d2);
        group.position.set(p.x, 0, p.z);
        group.rotation.y = p.yaw;
        // Keep root motion at display speed. A distant skeleton only occupies a few pixels.
        if (d2 > 144 && time - lastPose < 1 / 24) return;
        lastPose = time;
        walk.setEffectiveWeight(p.speed);
        walk.time = p.step % clip.duration;
        action.update(0);
        const swing = Math.sin(p.step * 2 * pi) * p.speed;
        head.quaternion.copy(rest).multiply(rotation.setFromAxisAngle(up, 0.1 * Math.sin(1.7 * time) + 0.19 * p.study));
        head.rotateX(0.071 + 0.124 * p.look + 0.23 * p.study);
        aim(carry, 0.32, -1, -0.11 - 0.135 * swing, 0.22);
        aim(lower, 0.29, -1, 0.32 - 0.13 * swing, 0.34);
        aim(hand, 0.06, -1, 0.11, 0.66);
        hand.getWorldPosition(wrist);
        group.worldToLocal(wrist);
        bag.position.copy(wrist);
        bag.position.y -= 0.084;
        bag.position.z += 0.014;
        bag.rotation.x = 0.052 * swing;
        const a = p.reach,
          b = p.study * a;
        aim(reach, -0.12, -1 + 0.47 * a - 0.18 * b, 0.29 * swing + 0.87 * a - 0.31 * b, -0.26);
        aim(fore, 0.08 + 0.54 * b, -1 + 1.17 * a + 1.08 * b, 0.21 + 0.32 * swing + 0.78 * a - 0.16 * b, -0.63);
        aim(right, 0.03 + 0.8 * b, -1 + 0.95 * a + 0.33 * b, 0.24 + 0.88 * a, -0.86);
        pack.visible = a > 0.96 && p.study > 0.033;
        if (pack.visible) {
          right.getWorldPosition(wrist);
          group.worldToLocal(wrist);
          pack.position.copy(wrist);
          pack.position.z += 0.073;
          pack.position.x += 0.059;
          pack.rotation.set(-0.32 * b, -0.54 * b, 0.1);
        }
      },
    ];
  });
  return (dt: number, frustum: THREE.Frustum, eye: THREE.Vector3, player: Point, cart?: Point) => {
    for (const update of shoppers) update(dt, frustum, eye, player, cart);
  };
}
