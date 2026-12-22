import * as THREE from 'three';
import { CASHIERS } from '@/data/market';
import { loadStreet } from './street';
import { loadDetailLevels } from './detail';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildCashier, type Cashier } from './characters';
import type { Kit } from './kit';

type Marks = { sign?: HTMLImageElement; badge?: HTMLImageElement };
async function imageAsset(name: string) {
  const im = new Image();
  im.src = name.startsWith('/') ? name : '/market/' + name;
  try {
    await im.decode();
    return im;
  } catch {
    return undefined;
  }
}

export async function loadPeople() {
  const loader = new GLTFLoader();
  const [[woman, man, veg, orchard, grips, leyla, potato], sign, badge, flash, levels, street] = await Promise.all([
    Promise.all(
      // potato.glb: Poly Haven "Sweet Potato" scan (CC0), recoloured to a Tovuz potato in Blender.
      ['aysel', 'murad', 'xiyar', 'fruit', 'grips', 'leyla', 'potato'].map(async (id) => {
        try {
          const version = id === 'grips' ? '?v=460e10a4' : id === 'aysel' || id === 'murad' ? '?v=walk1' : id === 'potato' ? '?v=2' : '';
          const gltf = await loader.loadAsync('/market/' + id + '.glb' + version);
          gltf.scene.animations = gltf.animations;
          return gltf.scene;
        } catch {
          console.warn('Model yüklənmədi', id);
          return undefined;
        }
      }),
    ),
    imageAsset('megastore.jpg'),
    imageAsset('emblem.png'),
    imageAsset('/brand/crew/qiz-1.webp'),
    loadDetailLevels(),
    loadStreet(),
  ]);
  if (leyla) leyla.userData.cut = 'blazer';
  const fruit = new Map<string, THREE.Mesh>();
  for (const scan of [orchard, potato]) {
    scan?.traverse((m) => {
      if (m instanceof THREE.Mesh) fruit.set(m.name, m);
    });
  }
  let cucumber: THREE.Mesh | undefined;
  veg?.traverse((n) => {
    if (n instanceof THREE.Mesh) cucumber = n;
  });
  return { woman, man, leyla, cucumber, fruit, grips, flash, levels, street, marks: { sign, badge } };
}

// Both patches are projected in the garment's bind pose. They deform with the skinned fabric.
function uniformPrint(k: Kit, marks: Marks, name: string) {
  return k.canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = '#fffdf8';
      c.fillRect(0, 0, 512, 512);
      if (marks.sign) c.drawImage(marks.sign, 116, 195, 610, 206, 10, 16, 492, 154);
      else {
        c.fillStyle = '#c51b29';
        c.font = 'bold 70px Arial';
        c.fillText('MEGASTORE', 20, 115, 480);
      }
      if (marks.badge) c.drawImage(marks.badge, 130, 60, 291, 350, 12, 274, 148, 210);
      c.fillStyle = '#153638';
      c.font = 'bold 84px Arial';
      c.fillText(name, 174, 408, 315);
      c.fillStyle = '#d9212d';
      c.fillRect(177, 428, 314, 10);
    },
    false,
  );
}

export function attendant(k: Kit, model: THREE.Group | undefined, role: 1 | 2 | 3, marks: Marks = {}): Cashier {
  if (!model) return buildCashier(k, { talk: false });
  const group = new THREE.Group(),
    person = SkeletonUtils.clone(model);
  group.add(person);
  const bones = new Map<string, THREE.Bone>();
  const tailored = model.userData.cut === 'blazer';
  const produce = role === 3;
  const print = uniformPrint(k, marks, produce ? 'NİGAR' : CASHIERS[role as 1 | 2].toLocaleUpperCase('az'));
  person.traverse((o) => {
    if (o instanceof THREE.Bone) bones.set(o.name, o);
    if (o instanceof THREE.SkinnedMesh) {
      o.castShadow = false;
      o.frustumCulled = false;
      const mat = (o.material as THREE.MeshStandardMaterial).clone();
      mat.envMap = k.env;
      mat.envMapIntensity = 0.28;
      mat.roughness = 0.83;
      mat.addEventListener('dispose', () => print.dispose());
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.staffPrint = { value: print };
        shader.vertexShader =
          'varying vec3 vBody;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBody=position;');
        shader.fragmentShader =
          'uniform sampler2D staffPrint; varying vec3 vBody;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
          vec3 p=vBody;
          // Mask the original knit or pinstripe material in bind space. Keep the
          // photographed hair, blouse, hands and wrinkles intact as the arms move.
          float w=abs(p.x);
          bool front=p.z>-.02;
          float neck=${tailored ? '1.407' : '1.308'};
          float waist=${tailored ? '.814' : '.778'};
          float t=(p.y-waist)/(neck-waist);
          vec3 base=diffuseColor.rgb;
          bool cloth=${
            tailored
              ? 'p.y>.813 && p.y<1.406 && base.r<.18 && base.g>base.r*.82 && base.b>base.r*.78 && (p.y<1.352 || w>.096)'
              : 'p.y>.752 && p.y<1.345 && base.r>base.g*1.35 && base.g>base.b*2.3'
          };
          if(cloth){
            float folds=${tailored ? 'clamp(pow(max(.001,base.g)*31.,.59),.18,1.8)' : 'clamp(base.r*1.42,.22,1.35)'};
            vec3 wine=${produce ? 'vec3(.006,.128,.087)' : 'vec3(.41,.008,.024)'};
            vec3 satin=wine*.53;
            vec3 gold=vec3(.93,.55,.123);
            vec3 fabric=wine;
            float lapel=(t-.562)*.17;
            if(w<.18){
              if(front){
                if(t>.56 && w<lapel) fabric=vec3(.97,.926,.816);
                else if(t>.53 && w<lapel+min(.052,(t-.53)*.245) && abs(t-.85+w*.54)>.007){
                  fabric=satin;
                  if(w<lapel+.003) fabric=gold;
                }
                if(t<.56 && abs(p.x+.013)<.0025)fabric=satin;
                if(t>.233 && t<.26 && w>.047 && w<.16) fabric=satin;
                for(int i=0;i<3;i++){
                  float d=length(vec2(p.x,(t-.183-float(i)*.153)*(neck-waist)));
                  if(d<.009)fabric=d<.0067?gold:vec3(.055,.022,.009);
                }
              }
              vec2 uv=front?vec2((p.x-.102)/.112+.5,(t-.693)*(neck-waist)/.05+.5)
                           :vec2(-p.x/.249+.5,(t-.624)*(neck-waist)/.084+.5);
              if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
                vec2 page=vec2(uv.x,front?.5*uv.y:.64+.36*uv.y);
                fabric=pow(texture2D(staffPrint,page).rgb,vec3(2.2));
                if(min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))<.018) fabric=gold;
              }
            }else if(w>.265 && t<.35){
              float hem=p.y-.58*w;
              float cuff=${tailored ? '.693' : '.607'};
              if(hem<cuff+.079)fabric=satin;
              if(abs(hem-cuff-.059)<.004)fabric=gold;
            }
            diffuseColor.rgb=fabric*folds;
          }else if(p.y<.8 && w<.246 && base.b>base.r) diffuseColor.rgb*=vec3(.29,.26,.225);`,
          );
      };
      mat.customProgramCacheKey = () => 'megastore-staff-' + role;
      o.material = mat;
    }
  });
  const head = bones.get('Head'),
    spine = bones.get('Spine');
  if (!head || !spine) return buildCashier(k, { talk: false });
  const base = head.quaternion.clone(),
    rest = spine.quaternion.clone();
  // Keep the original hair silhouette. No detached cap mesh.
  if (produce) group.scale.setScalar(1.045);
  else if (!tailored) group.scale.setScalar(1.025);
  group.updateMatrixWorld(true);
  const V = THREE.Vector3;
  const zero = new V(),
    worldToBody = new THREE.Matrix4(),
    worldQ = new THREE.Quaternion();
  const dir = new V(),
    elbow = new V(),
    pole = new V(),
    target = new V(),
    shoulder = new V(),
    diff = new V();
  const up = new V(0, 1, 0),
    rotate = new THREE.Quaternion(),
    inverse = new THREE.Quaternion();
  const angles = new THREE.Euler();
  const hands = ['Left', 'Right'].flatMap((label, i) => {
    const a = bones.get(label + 'Arm'),
      b = bones.get(label + 'ForeArm'),
      palm = bones.get(label + 'Hand');
    if (!a || !b || !palm) return [];
    const upper = a.getWorldPosition(new V()).distanceTo(b.getWorldPosition(zero)) / group.scale.y;
    const lower = b.getWorldPosition(new V()).distanceTo(palm.getWorldPosition(zero)) / group.scale.y;
    return [{ a, b, palm, upper, lower, left: i === 0 }];
  });
  function point(bone: THREE.Bone, d: THREE.Vector3, roll = 0) {
    bone.parent!.getWorldQuaternion(inverse).invert();
    dir.copy(d).normalize().applyQuaternion(worldQ).applyQuaternion(inverse);
    bone.quaternion.setFromUnitVectors(up, dir);
    if (roll) bone.quaternion.multiply(rotate.setFromAxisAngle(up, roll));
    bone.updateWorldMatrix(false, false);
  }
  let wave = 0,
    motion = 0;
  return {
    group,
    wave() {
      wave = 1;
    },
    say() {},
    update(dt, t, player, scan) {
      if (!group.visible) return;
      const phase = t * 1.3 + role * 2.21;
      wave = Math.max(0, wave - dt);
      motion += (Math.sin(Math.PI * scan) - motion) * (1 - Math.exp(-dt * 14));
      const reach = motion;
      const idle = Math.pow(Math.max(0, Math.sin(phase * 0.66)), 5);
      const tap = idle * (0.5 + 0.5 * Math.sin(phase * 9));
      const greet = Math.sin(wave * Math.PI);
      group.updateWorldMatrix(true, false);
      worldToBody.copy(group.matrixWorld).invert();
      group.getWorldQuaternion(worldQ);
      const customer = diff.copy(player).applyMatrix4(worldToBody);
      const nearby = customer.lengthSq() < 9 && customer.z > 0;
      const look = nearby ? THREE.MathUtils.clamp(Math.atan2(customer.x, customer.z), -0.53, 0.53) : -0.24 * idle;
      spine.quaternion
        .copy(rest)
        .multiply(
          rotate.setFromEuler(
            angles.set(0.026 * Math.sin(phase) + 0.095 * reach, 0.022 * Math.sin(phase * 0.75) - 0.09 * reach, 0),
          ),
        );
      head.quaternion
        .copy(base)
        .multiply(
          rotate.setFromEuler(
            angles.set(
              (nearby ? 0.032 : 0.128) + idle * 0.12 + reach * 0.26,
              look * (1 - reach) + 0.035 * Math.sin(phase),
              0.016 * Math.cos(phase),
            ),
          ),
        );
      for (const { a, b, palm, upper, lower, left } of hands) {
        const sign = left ? 1 : -1;
        // Wrist targets are in metres relative to the employee, at the scanner/keypad or worktop.
        if (produce) {
          target.set(left ? 0.155 : -0.14, 0.938 + (left ? 0.048 * reach : 0), left ? 0.354 + 0.069 * reach : 0.358);
        } else if (left) {
          target.set(0.202 - 0.198 * reach, 0.996 + 0.1 * reach + 0.14 * greet, 0.333 + 0.08 * reach);
        } else {
          target.set(
            -0.226 + 0.059 * idle - 0.045 * reach,
            1.108 + 0.012 * tap + 0.045 * reach,
            0.373 + 0.039 * idle + 0.059 * reach,
          );
        }
        target.multiplyScalar(1 / group.scale.y);
        a.getWorldPosition(shoulder).applyMatrix4(worldToBody);
        diff.subVectors(target, shoulder);
        const d = THREE.MathUtils.clamp(diff.length(), Math.abs(upper - lower) + 0.002, upper + lower - 0.001);
        diff.normalize();
        const along = (upper * upper - lower * lower + d * d) / (2 * d);
        const height = Math.sqrt(Math.max(0, upper * upper - along * along));
        pole.set(0.55 * sign, -1, -0.4);
        pole.addScaledVector(diff, -pole.dot(diff)).normalize();
        elbow.copy(shoulder).addScaledVector(diff, along).addScaledVector(pole, height);
        target.copy(shoulder).addScaledVector(diff, d);
        point(a, dir.subVectors(elbow, shoulder));
        point(b, dir.subVectors(target, elbow));
        point(
          palm,
          dir.set(-sign * (left ? 0.18 + 0.32 * reach : 0.23), -0.035 + (left ? greet * 0.38 : tap * 0.043), 1),
          sign * 0.88,
        );
      }
    },
  };
}
