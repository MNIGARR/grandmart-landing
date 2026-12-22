import * as THREE from 'three';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Kit } from './kit';
import { outfits } from '../journey';
import { buildCashier } from './characters';

export function player(k: Kit, model: THREE.Group | undefined, female: boolean) {
  const root = new THREE.Group();
  const hips = female ? .9 : .97;
  const person = model ? SkeletonUtils.clone(model) : buildCashier(k, { talk: false }).group;
  person.position.y = -hips;
  root.add(person);
  const shirt = new THREE.Color(), stripe = new THREE.Color(), denim = new THREE.Color();
  const bones = new Map<string, THREE.Bone>();
  person.traverse((o) => {
    if (o instanceof THREE.Bone) bones.set(o.name, o);
    if (!(o instanceof THREE.SkinnedMesh)) return;
    o.frustumCulled = false;
    o.castShadow = true;
    const fabric = (o.material as THREE.MeshStandardMaterial).clone();
    fabric.roughness = .82;
    fabric.customProgramCacheKey = () => 'player-' + (female ? 'knit' : 'tee');
    fabric.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { shirt: { value: shirt }, stripe: { value: stripe }, denim: { value: denim } });
      shader.vertexShader = 'varying vec3 cloth;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\ncloth=position;');
      shader.fragmentShader = 'varying vec3 cloth; uniform vec3 shirt, stripe, denim;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          vec3 base=diffuseColor.rgb;
          float h=cloth.y;
          if(${female ? 'h>.76 && h<1.34 && base.g>base.b*2.3 && base.r>base.g*1.35'
                        : 'h>.884 && h<1.48 && base.r<.26 && abs(base.b-base.r)<.06'}){
            float band = abs(h - ${female ? '1.11' : '1.24'});
            vec3 knit = (band < .026 || abs(band-.05)<.006) ? stripe : shirt;
            diffuseColor.rgb=knit*clamp(base.r*${female ? '1.48' : '10.4'},.21,1.62);
          } else if(h>.115 && h<${female ? '.86' : '.99'} && base.b>base.r*1.12){
            diffuseColor.rgb=denim*clamp(base.b*4.9,.22,1.68);
          }`);
    };
    o.material = fabric;
  });
  const clip = model?.animations.find((c) => c.name === 'walk');
  const mixer = new THREE.AnimationMixer(person);
  const walk = clip && mixer.clipAction(clip).play();
  const head = bones.get('Head'), rest = head?.quaternion.clone();
  const phone = k.add(new THREE.Group(), 0, 0, 0, root);
  k.box(.083, .16, .013, k.mat('#17262b'), 0, 0, 0, phone);
  k.box(.073, .149, .004, k.basic('#98dfff'), 0, 0, -.006, phone);
  const fob = k.add(new THREE.Group(), 0, 0, 0, root);
  const gold = k.mat('#ffbb41', { metalness: .52 });
  k.add(new THREE.Mesh(new THREE.TorusGeometry(.031, .005, 8, 18), gold), 0, 0, 0, fob);
  k.box(.045, .079, .021, k.mat('#24242b'), 0, -.059, 0, fob);
  k.box(.014, .09, .012, gold, .033, -.061, 0, fob).rotation.z = .27;
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();
  function aim(name: string, x: number, y: number, z: number, roll: number) {
    const b = bones.get(name);
    if (!b) return;
    b.parent!.getWorldQuaternion(q).invert();
    dir.set(x, y, z).normalize().applyQuaternion(root.quaternion).applyQuaternion(q);
    b.quaternion.setFromUnitVectors(up, dir).multiply(q.setFromAxisAngle(up, roll));
    b.updateWorldMatrix(false, false);
  }
  return {
    root, hips, fob,
    pose(outfit: number, stride: number, weight: number, phoneUp: boolean, reach: number, sit: number, time: number) {
      const look = outfits[outfit];
      shirt.copy(k.srgb(look?.shirt ?? '#886888'));
      stripe.copy(k.srgb(look?.stripe ?? '#886888'));
      denim.copy(k.srgb(look?.jeans ?? '#473b59'));
      if (walk) {
        walk.setEffectiveWeight(weight);
        walk.time = stride % walk.getClip().duration;
        mixer.update(0);
      }
      if (head && rest) {
        head.quaternion.copy(rest);
        head.rotateX(phoneUp ? .42 : .04 + .22 * reach + Math.sin(time * 1.3) * .023);
      }
      const swing = weight * Math.sin(stride * 2 * Math.PI) * .36;
      aim('LeftArm', .21, -1, -.1 - swing, .22);
      aim('LeftForeArm', -.01, -1, .24 - swing, .4);
      aim('RightArm', -.17, -1, phoneUp ? .73 : .08 + swing + reach, -.25);
      aim('RightForeArm', .17, phoneUp ? .74 : -1 + reach, .2 + swing + reach + Number(phoneUp) * .52, -.63);
      phone.visible = phoneUp;
      if (phoneUp) {
        bones.get('RightHand')?.getWorldPosition(phone.position);
        root.worldToLocal(phone.position);
        phone.position.add(dir.set(.018, .065, .045));
        phone.rotation.set(-.28, -.2, 0);
      }
      if (fob.visible) {
        bones.get('LeftHand')?.getWorldPosition(fob.position);
        root.worldToLocal(fob.position);
        fob.position.add(dir.set(.008, -.087, .038));
        fob.rotation.x = .18 * Math.sin(time * 4) + swing;
      }
      if (!weight) {
        for (const side of ['Left', 'Right']) {
          aim(side + 'UpLeg', 0, -1 + sit, sit, 0);
          aim(side + 'Leg', 0, -1, -.06, 0);
        }
      }
    },
  };
}
