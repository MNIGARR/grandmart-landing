import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Kit } from './kit';

// Rear and front axle, tyre radius, half track. Models are in metres with the nose towards +Z.
const axles = {
  sedan: [-1.36, 1.526, 0.353, 0.91],
  cross: [-1.425, 1.389, 0.374, 0.946],
  hatch: [-1.337, 1.16, 0.329, 0.88],
};
type Model = keyof typeof axles;
export async function loadCars() {
  const loader = new GLTFLoader();
  return Promise.all(
    (Object.keys(axles) as Model[]).map(async (id) => {
      try {
        const gltf = await loader.loadAsync('/market/' + id + '.glb');
        const body = gltf.scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
        const paint = body.material.map!;
        body.material.dispose();
        return { id, geometry: body.geometry, paint };
      } catch {
        return undefined;
      }
    }),
  );
}

// Generate the alloy rims in wheel space on the original tyre surfaces. This keeps the
// one-piece scan intact. Wheel angle follows distance, including at a variable frame rate.
export function carFinish(paint: THREE.Texture, city: THREE.Texture, model: Model, tint: number) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      body: { value: paint },
      city: { value: city },
      axle: { value: new THREE.Vector4(...axles[model]) },
      spin: { value: 0 },
      tint: { value: new THREE.Color(tint) },
    },
    vertexShader: `
      varying vec3 p, n, world;
      varying vec2 tex;
      void main() {
        p=position;
        tex=uv;
        n=mat3(modelMatrix)*normal;
        vec4 w=modelMatrix*vec4(p,1.);
        world=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }
    `,
    fragmentShader: `
      uniform sampler2D body,city;
      uniform vec4 axle;
      uniform vec3 tint;
      uniform float spin;
      varying vec3 p,n,world;
      varying vec2 tex;
      void main() {
        vec3 N=normalize(n), V=normalize(cameraPosition-world);
        vec3 ray=reflect(-V,N);
        vec3 albedo=texture2D(body,tex).rgb;
        float value=max(max(albedo.r, albedo.g), albedo.b);
        vec3 colour=albedo*mix(vec3(1.),tint,smoothstep(.31,.84,value));
        vec3 light=normalize(vec3(.45,.8,-.42));
        float glare=pow(max(dot(ray,light),0.),95.);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec2 reflected=vec2(.5+.42*ray.x-.021*(world.x-10.),.1+.91*ray.y);
        vec3 image=texture2D(city,clamp(reflected,0.,1.),1.8).rgb;
        vec3 sky=mix(image,vec3(.69,.83,.98),smoothstep(.47,.94,ray.y));
        sky=mix(vec3(.32,.30,.27),sky,smoothstep(-.12,.06,ray.y));
        float glass=smoothstep(.87,1.11,p.y)*(1.-smoothstep(.16,.36,value));
        float varnish=(.09+.36*rim+.31*glass)*smoothstep(.26,.87,p.y);
        colour*=.79+.33*max(dot(N,light),0.)+.09*N.y;
        colour=mix(colour,sky,min(.72,varnish))+vec3(1.,.95,.82)*glare*.52;
        float r=axle.z;
        vec2 hub=vec2(p.y-r,p.z-(p.z<0.?axle.x:axle.y))/r;
        float d=length(hub);
        if(abs(p.x)>axle.w-.125 && d<.99) {
          float a=atan(hub.y,hub.x)-spin;
          float spoke=smoothstep(.66,.85,cos(10.*a-1.45*d));
          float ring=smoothstep(.575,.62,d)*(1.-smoothstep(.65,.69,d));
          float steel=.49+.28*hub.x+.17*cos(a*10.+.9);
          float metal=max(max(spoke,ring),1.-smoothstep(.12,.18,d));
          vec3 alloy=mix(vec3(.098,.104,.119)+vec3(.08*d),vec3(.92,.96,1.)*steel,metal);
          vec3 tyre=vec3(.095,.098,.105)+.034*hub.x;
          vec3 wheel=mix(alloy,tyre,smoothstep(.65,.69,d));
          colour=mix(colour,wheel,1.-smoothstep(.81,.99,d));
        }
        colour*=.56+.44*smoothstep(0.,.43,p.y);
        gl_FragColor=vec4(colour,1.);
      }
    `,
  });
  return m;
}

export function traffic(
  k: Kit,
  road: THREE.Group,
  city: THREE.Texture,
  cars: Awaited<ReturnType<typeof loadCars>>,
) {
  const shadow = k.basic('#140f13', {
    map: k.canvasTex(256, 128, (g) => {
      g.fillStyle = 'black';
      g.filter = 'blur(8px)';
      g.fillRect(23, 18, 210, 92);
      g.fillRect(39, 27, 178, 74);
      g.filter = 'blur(3px)';
      for (const x of [73, 199])
        for (const y of [15, 96]) {
          g.beginPath();
          g.ellipse(x, y, 18, 7, 0, 0, Math.PI * 2);
          g.fill();
        }
    }),
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    toneMapped: false,
  });
  const models = cars.filter((a) => !!a);
  const fleet: { group: THREE.Group; body: THREE.ShaderMaterial; base: number; lane: number; radius: number }[] =
    [];
  // Keep even the shortest headway over two seconds. The two streams have different
  // periods. All wraps are far outside the view of the doorway.
  const loop = 104;
  const colours = [0xffffff, 0xffffff, 0xffffff, 0xa6bad1];
  if (models.length)
    for (let lane = 0; lane < 2; lane++)
      for (let i = 0; i < 4; i++) {
        const slot = (i + lane * 2) % 4;
        const car = models[(slot === 3 ? 0 : slot) % models.length];
        const group = k.add(new THREE.Group(), 0, -0.125, lane ? 10.35 : 6.62, road);
        const body = carFinish(car.paint, city, car.id, colours[slot]);
        body.addEventListener('dispose', () => car.paint.dispose());
        const shell = k.add(new THREE.Mesh(car.geometry, body), 0, 0, 0, group);
        shell.rotation.y = lane ? Math.PI / 2 : -Math.PI / 2;
        const shadowMesh = k.add(
          new THREE.Mesh(new THREE.PlaneGeometry(car.id === 'hatch' ? 5.12 : 5.86, 2.83), shadow),
          -0.22,
          0.009,
          0.13,
          group,
        );
        shadowMesh.rotation.x = -Math.PI / 2;
        fleet.push({ group, body, base: [0, 24, 54, 77][i] + (lane ? 14 : 0), lane, radius: axles[car.id][2] });
      }
  return (time: number, eye: THREE.Vector3, visible: boolean) => {
    let level = 0,
      pan = 0;
    for (const { group, body, base, lane, radius } of fleet) {
      const speed = lane ? 9.25 : 7.94;
      const distance = time * speed;
      const x = (((distance + base + loop / 2) % loop) - loop / 2) * (lane ? 1 : -1);
      const dx = eye.x - road.position.x - x;
      const dz = road.position.z + group.position.z - eye.z;
      const gain = 1 / (1 + 0.076 * (dx * dx + dz * dz));
      level += gain;
      pan += gain * THREE.MathUtils.clamp(dx * 0.14, -1, 1);
      if (!visible) continue;
      group.visible = Math.abs(x) < 31;
      if (!group.visible) continue;
      group.position.x = x;
      body.uniforms.spin.value = (distance / radius) % (2 * Math.PI);
    }
    return { level, pan: pan / (level + 0.001) };
  };
}
