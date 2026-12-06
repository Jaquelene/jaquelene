import {
  color,
  exp,
  Fn,
  mix,
  mx_fractal_noise_float,
  screenUV,
  smoothstep,
  time,
  uniform,
  vec2,
  vec3,
} from "three/tsl";
import { MeshBasicNodeMaterial, QuadMesh, Vector2, WebGPURenderer } from "three/webgpu";

const RESOLUTION = 0.5;
const POINTER_EASE = 0.04;
const PARALLAX = 0.4;
const FLOW = 0.04;
const SCALE = 0.35;
const LAMP = 0.22;
const LAMP_FALLOFF = 9;
const BRIGHTEST = 0.75;
const DIMMEST = 0.45;

const palette = {
  night: color("#1a0e16"),
  plum: color("#3a1240"),
  iris: color("#6b3fd0"),
  rose: color("#e0668f"),
  coral: color("#f0a07a"),
};

export async function bloom(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new WebGPURenderer({ canvas });
  await renderer.init();
  renderer.setPixelRatio(RESOLUTION);

  const aspect = uniform(1);
  const scroll = uniform(0);
  const glow = uniform(1);
  const pointer = uniform(new Vector2(0.5, 0.35));
  const target = new Vector2(0.5, 0.35);

  const material = new MeshBasicNodeMaterial();
  material.colorNode = Fn(() => {
    const point = vec2(screenUV.x.mul(aspect), screenUV.y.add(scroll));
    const toPointer = vec2(pointer.x.mul(aspect), pointer.y.add(scroll)).sub(point);
    const lamp = exp(toPointer.dot(toPointer).mul(-LAMP_FALLOFF)).mul(LAMP);

    const flow = time.mul(FLOW);
    const warp = mx_fractal_noise_float(vec3(point.mul(SCALE), flow));
    const field = mx_fractal_noise_float(vec3(point.mul(SCALE).add(warp), flow.mul(1.5)))
      .mul(0.5)
      .add(0.5);

    const light = mix(palette.plum, palette.iris, smoothstep(0.35, 0.65, field)).toVar();
    light.assign(mix(light, palette.rose, smoothstep(0.55, 0.85, field)));
    const ambient = mix(
      palette.night,
      light,
      glow.mul(BRIGHTEST).mul(smoothstep(0.25, 0.9, field)),
    );
    return ambient.add(palette.coral.mul(lamp));
  })();
  const quad = new QuadMesh(material);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    aspect.value = innerWidth / innerHeight;
  };
  const follow = () => {
    const progress = scrollY / innerHeight;
    scroll.value = progress * PARALLAX;
    glow.value = 1 - Math.min(progress, 1) * (1 - DIMMEST);
  };
  resize();
  follow();
  addEventListener("resize", resize);
  addEventListener("scroll", follow, { passive: true });

  if (still) {
    quad.render(renderer);
    addEventListener("resize", () => quad.render(renderer));
    addEventListener("scroll", () => quad.render(renderer), { passive: true });
    return;
  }

  addEventListener(
    "pointermove",
    (event) => target.set(event.clientX / innerWidth, event.clientY / innerHeight),
    { passive: true },
  );
  await renderer.setAnimationLoop(() => {
    pointer.value.lerp(target, POINTER_EASE);
    quad.render(renderer);
  });
}
