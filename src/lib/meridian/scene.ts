import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { voyage } from "./voyage";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { approach, framing } from "./camera";
export type View = {
  mode: number;
  broad: boolean;
  paused: boolean;
  fluid: boolean;
  event: number;
  jumps: number;
};
export function mountScene(
  cv: HTMLCanvasElement,
  space: HTMLCanvasElement,
  url: string,
  consoleSize: (width: number, height: number) => void,
  onError: () => void,
  onLoaded: () => void,
  destination: (name: string) => void,
  onArrival: (deck: number) => void,
  onEvent: (event: number) => void,
  visit: (deck: number) => void,
) {
  const c = cv.getContext("2d")!,
    pi = Math.PI,
    T = 2 * pi,
    S = Math.sin,
    C = Math.cos;
  let mode = 0,
    broad = true,
    stop = false,
    fluid = false,
    t = 0,
    last = 0,
    entered = 0,
    arrival = 0;
  let disposed = false,
    raf = 0,
    loaded = false,
    dirty = true,
    sequence = 0;
  let seed = 73,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function surface(w: number, h: number) {
    let v = document.createElement("canvas");
    v.width = w;
    v.height = h;
    return v.getContext("2d")!;
  }
  function dot(x: number, y: number, k: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, k, 0, T);
    c.fill();
  }

  const renderer = new THREE.WebGLRenderer({
      canvas: space,
      alpha: true,
      antialias: true,
    }),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(32, 1, 0.001, 500);
  const model = new THREE.Group();
  scene.add(model);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    url,
    (g) => {
      if (disposed) {
        release(g.scene);
        return;
      }
      model.add(g.scene);
      loaded = true;
      onLoaded();
      invalidate();
    },
    undefined,
    () => {
      if (!disposed) onError();
    },
  );

  const key = new THREE.DirectionalLight(0xffebcf, 4.4);
  key.position.set(-4, 6, 0.55);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb5d6ff, 3);
  rim.position.set(1, 3, -4);
  scene.add(rim, new THREE.HemisphereLight(0xc0d7ff, 0x65687b, 0.65));
  const stars = Array.from({ length: 2900 }, () => [r(), r(), r(), r()]),
    windows = [0, 3.53, 0.8, 6.26, 8.34],
    dust = surface(1600, 900);
  for (let j = 0; j < 15500; j++) {
    let x = r() * 1600,
      y = 500 - 220 * S(x / 840 - 1) + (r() + r() + r() - 1.5) * 230;
    dust.fillStyle = "rgba(230,208,176," + r() * 0.35 + ")";
    dust.fillRect(x, y, r() * 1.9, r() * 1.6);
  }
  function glow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    R: number,
    color: string,
  ) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  // Tint the hull with local starlight, leaving the cabin lighting neutral.
  const rimColors = [0xb5d6ff, 0x86cdff, 0xff916c, 0x81efea, 0x97ddff].map(
    (color) => new THREE.Color(color),
  );
  const keyColors = [0xffebcf, 0xffd1a1, 0xf0c0aa, 0xc9efff, 0xa3c5dc].map(
    (color) => new THREE.Color(color),
  );
  const route = voyage(
    url.slice(0, url.lastIndexOf("/models/")),
    destination,
    invalidate,
  );
  let jumps = 0;
  function sky(
    w: number,
    h: number,
    speed: number,
    distance: number,
    vpX: number,
    vpY: number,
    turn: number,
  ) {
    c.fillStyle = "#05070a";
    c.fillRect(0, 0, w, h);
    c.save();
    if (route.paint(c, w, h, t, distance)) {
      glow(c, w * 0.87, h * 0.53, w * 0.64, "#a1895f95");
      glow(c, w * 0.38, h * 0.7, w * 0.6, "#2a455944");
      c.save();
      c.globalCompositeOperation = "lighter";
      let sunX = w * (0.88 + 0.04 * S(t * 0.04)),
        sunY = h * 0.52;
      glow(c, sunX, sunY, w * 0.22, "#ffe3a650");
      glow(c, sunX, sunY, w * 0.074, "#fae1ab7a");
      c.save();
      c.translate(sunX, sunY);
      c.scale(1, 0.026);
      glow(c, 0, 0, w * 0.3, "#ffefc569");
      c.restore();
      for (let j = 1; j < 13; j++) {
        c.beginPath();
        c.ellipse(
          w * 1.38,
          h * 1.28,
          w * (0.27 + j * 0.1),
          h * (0.38 + j * 0.115),
          -0.24,
          0,
          T,
        );
        c.lineWidth = 0.6;
        c.strokeStyle = "rgba(244,222,185," + (0.032 + 0.029 * S(j * 15)) + ")";
        c.stroke();
      }
      c.drawImage(
        dust.canvas,
        -w * 0.1 + w * 0.08 * S(t * 0.03),
        h * 0.03 * C(t * 0.04),
        w * 1.2,
        h,
      );
      c.restore();
    }
    c.restore();
    c.save();
    c.globalCompositeOperation = "lighter";
    const flare = Math.max(speed * 0.6, turn * turn * 0.14);
    if (flare > 0.001)
      glow(
        c,
        vpX,
        vpY,
        w * (0.2 + 0.12 * speed),
        "rgba(118,183,255," + flare + ")",
      );
    for (let [a, b, f, k] of stars) {
      let v = 0.001 + f ** 10 * 0.034,
        x = ((((a - t * v) % 1) + 1) % 1) * w,
        y = ((b + t * v * 0.46) % 1) * h;
      if (speed > 0.001) {
        // The vanishing point follows the ship's live 3D bow axis.
        c.globalAlpha = 1;
        const dx = x - vpX,
          dy = y - vpY;
        const depth = (k + distance * (1.6 + f * 2)) % 1;
        const travel = depth * depth * 2.1;
        const length = speed * (0.028 + 0.24 * f) * travel;
        c.strokeStyle =
          "rgba(180,215,255," + speed * 0.76 * Math.sin(depth * Math.PI) + ")";
        c.lineWidth = 0.45 + f * 0.92;
        c.beginPath();
        c.moveTo(vpX + dx * travel, vpY + dy * travel);
        c.lineTo(
          vpX + dx * (travel + length),
          vpY + dy * (travel + length),
        );
        c.stroke();
      }
      c.globalAlpha = 1 - speed;
      c.fillStyle = "rgba(245,236,217," + (0.17 + 0.74 * k * k) + ")";
      let size = 0.29 + f * f * 0.98;
      c.fillRect(x, y, size + v * w * 0.032, size);
      if (k > 0.984 && f > 0.72) glow(c, x, y, 6, "#e7ecff72");
    }
    c.restore();
  }
  // Only the monitor image is a texture. The desks, racks, and enclosure are geometry.
  const screen = surface(112, 48);
  const framePixels = screen.createImageData(112, 48);
  const monitor = new THREE.CanvasTexture(screen.canvas);
  monitor.colorSpace = THREE.SRGBColorSpace;
  monitor.magFilter = THREE.NearestFilter;
  function drawMonitor() {
    const block = stop
      ? 1
      : [8, 4, 2, 1, 1, 1, 1, 1][Math.floor((t - entered) * 1.4) % 8];
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 112; x++) {
        const u = x - (x % block),
          v = y - (y % block);
        const value =
          3 +
          S(u * 0.072 + t) +
          C(v * 0.172 + u * 0.032) +
          S(u * 0.112 + v * 0.148 + t * 0.5);
        const offset = 4 * (112 * y + x);
        framePixels.data[offset] = value * 16;
        framePixels.data[offset + 1] = value * 36;
        framePixels.data[offset + 2] = value * 46;
        framePixels.data[offset + 3] = 255;
      }
    screen.putImageData(framePixels, 0, 0);
    screen.fillStyle = "#f3c083";
    screen.fillRect(0, 47, 112 * ((t * 0.175) % 1), 1);
    monitor.needsUpdate = true;
  }
  const orb = new THREE.SphereGeometry(1, 14, 10),
    cube = new THREE.BoxGeometry(),
    materials = new Map<
      THREE.ColorRepresentation,
      THREE.MeshStandardMaterial
    >();
  function part(
    parent: THREE.Object3D,
    color: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo: THREE.BufferGeometry = orb,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({ color, roughness: 0.76 }),
      );
    let o = new THREE.Mesh(geo, materials.get(color)!);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  function bird(parent: THREE.Object3D, j: number) {
    const b = new THREE.Group();
    parent.add(b);
    let [coat, breast, tail] = [
      ["#407798", "#ff9c41", "#233b50"],
      ["#977d61", "#df5922", "#4d392a"],
      ["#1a3734", "#ffe57e", "#1b2926"],
      ["#8a3032", "#f24730", "#462732"],
    ][j % 4];
    part(b, coat, 0, 0, 0, 21, 13, 12).rotation.z = 0.21;
    part(b, breast, 6, -3, 0, 15, 11, 10);
    let head = new THREE.Group();
    b.add(head);
    head.position.set(14, 11, 0);
    part(head, coat, 0, 0, 0, 11, 10, 10);
    part(head, breast, 5, -5, 0, 7, 5, 8);
    let beak = part(
      head,
      "#ddaa56",
      13,
      0,
      0,
      3,
      11,
      3,
      new THREE.ConeGeometry(1, 1, 7),
    );
    beak.rotation.z = -pi / 2;
    let wings = [];
    for (let s of [-1, 1]) {
      part(head, "#11151b", 4, 2, 9 * s, 2.1, 2.1, 1.5);
      part(head, "#ffffff", 4.6, 2.7, 10.3 * s, 0.65, 0.65, 0.5);
      part(b, tail, -24, -5, s * 3, 17, 2.4, 4).rotation.z = 0.22;
      part(b, "#553524", 1, -15, 4 * s, 1, 6, 1, cube);
      part(b, "#553524", 3, -18, 4 * s, 5, 1, 1);
      let wing = new THREE.Group();
      b.add(wing);
      wing.position.set(2, 5, s * 7);
      wings.push(wing);
      part(wing, coat, -5, 0, s * 9, 14, 3.8, 11);
      for (let n = 0; n < 6; n++) {
        let feather = part(
          wing,
          n === 4 ? "#dfd6b4" : tail,
          -14 + n * 4,
          0,
          s * (14 + n * 1.9),
          3.6,
          1.4,
          13 + n,
        );
        feather.rotation.y = -s * (0.5 - 0.05 * n);
      }
    }
    return { b, head, wings };
  }
  const decks: Array<(u: number) => void> = [],
    objects: THREE.Group[] = [];
  function batch(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    limit: number,
  ) {
    let mesh = new THREE.InstancedMesh(
        geometry,
        new THREE.MeshStandardMaterial({ roughness: 0.82 }),
        limit,
      ),
      o = new THREE.Object3D(),
      n = 0;
    parent.add(mesh);
    mesh.count = 0;
    return (
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      d: number,
      rx: number,
      ry: number,
      rz: number,
      col: THREE.ColorRepresentation,
    ) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.set(a, b, d);
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      mesh.setColorAt(n++, new THREE.Color(col));
      mesh.count = n;
    };
  }
  // A room spans 1.38 m across its front. Move the back wall inboard
  // while keeping the front edge registered to the model's sill.
  function buildDeck(i: number) {
    let room = new THREE.Group();
    model.add(room);
    objects[i - 1] = room;
    room.position.set(windows[i], 0, 1.574);
    room.scale.set(0.0000895, 0.0000895, 0.0002685);
    let block = batch(room, cube, 440);
    block(0, 0, -3, 624, 360, 8, 0, 0, 0, 0x536362);
    for (let s of [-1, 1]) {
      block(s * 307, 0, 121, 12, 350, 250, 0, 0, 0, 0x394546);
      block(0, s * 170, 121, 624, 9, 250, 0, 0, 0, 0x514d41);
      for (let k = 0; k < 5; k++) {
        block(s * 291, 0, 25 + k * 51, 17, 342, 11, 0, 0, 0, 0x242b30);
        block(0, 158, 25 + k * 51, 595, 10, 12, 0, 0, 0, 0x242b30);
      }
    }
    for (let j = -5; j <= 5; j++) {
      block(j * 55, 0, 4, 52, 330, 4, 0, 0, 0, i === 2 ? 0x20272d : 0x61746c);
      block(j * 55, -160, 120, 52, 4, 239, 0, 0, 0, 0x847157);
    }
    for (let x of [-180, 0, 180]) {
      let strip = new THREE.Mesh(
        cube,
        new THREE.MeshBasicMaterial({ color: 0xfff1cd }),
      );
      strip.position.set(x, 149, 126);
      strip.scale.set(124, 5, 9);
      room.add(strip);
    }
    const light = new THREE.PointLight(0xfff2d4, 0.007, 0.088, 1.85);
    light.position.set(0, 123, 135);
    room.add(light);
    const fill = new THREE.PointLight(0xffe6c0, 0.004, 0.09, 1.75);
    fill.position.set(-100, 80, 232);
    room.add(fill);
    let flock: ReturnType<typeof bird>[] = [],
      plants = new THREE.Group();
    room.add(plants);
    plants.position.y = -150;
    if (i === 2) {
      let screen = new THREE.Mesh(
        new THREE.PlaneGeometry(380, 199),
        new THREE.MeshBasicMaterial({ map: monitor }),
      );
      room.add(screen);
      screen.position.set(0, 20, 35);
      for (let s of [-1, 1])
        for (let j = 0; j < 12; j++) {
          block(s * 230, j * 22 - 125, 116, 61, 19, 120, 0, 0, 0, 0x26313e);
          for (let k = 0; k < 6; k++)
            block(
              s * 230 - 19 + k * 7,
              j * 22 - 125,
              178,
              4,
              4,
              4,
              0,
              0,
              0,
              k % 3 ? 0x93bad3 : 0xfec370,
            );
        }
      for (let k = -2; k <= 2; k++) {
        block(k * 70, -133, 155, 12, 54, 14, 0, 0, 0, 0x28333b);
        block(k * 70, -105, 155, 67, 7, 55, 0.25, 0, 0, 0x394246);
        block(k * 70, -100, 155, 55, 3, 38, 0.25, 0, 0, 0x256584);
      }
    } else {
      const ball = batch(room, new THREE.SphereGeometry(1, 7, 5), 2200);
      let leaves = batch(plants, new THREE.SphereGeometry(1, 6, 4), 3100);
      for (let k = 0; k < 148; k++) {
        let z = 10 + r() * 213,
          x = (k % 2 ? 1 : -1) * (50 + r() * 213) + 26 * S(z * 0.028),
          h = (26 + r() * 103) * (1.16 - z / 470) * (i === 1 ? 0.54 : 1),
          hue = 0.19 + r() * 0.21;
        for (let l = 0; l < 14; l++) {
          let v = l / 14;
          leaves(
            x + 8 * S(l * 2),
            h * v,
            z + 4 * C(l),
            9 + 8 * r(),
            1.7,
            4 + r() * 4,
            0.3,
            l,
            0.94 * S(l * 2 + k),
            new THREE.Color().setHSL(hue, 0.48, 0.038 + 0.11 * v),
          );
        }
        if (i === 3 && k % 4 !== 0) {
          let col = ["#da605e", "#efac37", "#a28ddc", "#fff2ce", "#ec90be"][
            Math.floor(Math.abs(x) / 52) % 5
          ];
          for (let j = 0; j < 7; j++)
            leaves(
              x + 5 * C((j * T) / 7),
              h + 5 * S((j * T) / 7),
              z + 3,
              4,
              3,
              2,
              0,
              0,
              (j * T) / 7,
              col,
            );
          leaves(x, h, z + 5, 3, 3, 2, 0, 0, 0, 0xf8a553);
        }
      }
      for (let side of [-1, 1]) {
        let X = side * 193;
        block(X, -48, 60, 16, 230, 19, 0, 0, side * 0.17, 0x533923);
        for (let j = 0; j < 14; j++) {
          let x = X + r() * 147 - 74,
            y = 54 + r() * 78,
            z = 26 + r() * 74;
          let v = new THREE.Vector3(x - X, y - 12, z - 60),
            m = new THREE.Euler().setFromQuaternion(
              new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(0, 1, 0),
                v.clone().normalize(),
              ),
            );
          block(
            (X + x) / 2,
            (y + 12) / 2,
            (60 + z) / 2,
            6,
            v.length(),
            6,
            m.x,
            m.y,
            m.z,
            0x583622,
          );
          for (let k = 0; k < 77; k++) {
            let a = r() * T,
              l = r() * 58;
            ball(
              x + C(a) * l,
              y + S(a) * l * 0.57,
              z + r() * 37,
              3 + 6 * r(),
              2 + r() * 3,
              4,
              a,
              0,
              a,
              i === 3 && side < 0
                ? new THREE.Color().setHSL(0.953, 0.55, 0.27 + r() * 0.38)
                : new THREE.Color().setHSL(
                    0.2 + r() * 0.14,
                    0.5,
                    0.05 + r() * 0.14,
                  ),
            );
          }
        }
      }
    }
    if (i === 3) {
      for (const side of [-1, 1]) {
        block(side * 161, -149, 130, 206, 19, 205, 0, 0, 0, 0x583b28);
        block(side * 57, -133, 130, 7, 33, 205, 0, 0, 0, 0xb47b47);
        for (let row = 0; row < 4; row++)
          block(side * 161, -130, 32 + row * 61, 214, 17, 4, 0, 0, 0, 0x70442e);
      }
    }
    if (i === 1) {
      for (let [x, y, z, l] of [
        [-162, -26, 129, 198],
        [164, -54, 163, 182],
        [-36, 93, 77, 146],
      ]) {
        block(x, y, z, l, 6, 7, 0, 0, 0, 0x72452a);
        for (let s of [-1, 1])
          block(
            x + s * (l / 2 - 6),
            (157 + y) / 2,
            z,
            1.6,
            157 - y,
            1.6,
            0,
            0,
            0,
            0x343531,
          );
      }
      for (let j = 0; j < 7; j++) flock.push(bird(room, j));
    }
    decks[i] = (u) => {
      if (i === 2 && (stop || t - lastScreenUpdate > 1 / 12)) {
        drawMonitor();
        lastScreenUpdate = t;
      }
      plants.rotation.z = 0.009 * S(t);
      plants.scale.y =
        i === 1 || stop
          ? 1
          : 0.6 + 0.4 * Math.min(1, Math.max(0, t - entered - 1) / 4);
      flock.forEach(({ b, head, wings }, j) => {
        let p = t * (0.62 + j * 0.041) + j * 2.43,
          fly = j > 3,
          scale = [1.23, 0.92, 1.1, 0.83, 0.86, 0.63, 0.66][j];
        let [x, y, z] = fly
          ? [185 * C(p), 34 + 48 * S(2 * p) + j * 2, 84 + 61 * S(p)]
          : [
              [-152, -23, 129],
              [121, -51, 163],
              [187, -51, 163],
              [-32, 96, 77],
            ][j];
        b.position.set(x, y + (fly ? 0 : 18 * scale), z);
        b.scale.set(scale, scale, scale / 3);
        b.rotation.y = fly
          ? Math.atan2(-61 * C(p), -185 * S(p))
          : j % 2
            ? pi - 0.2
            : 0.17;
        b.rotation.z = fly ? 0.17 * C(2 * p) : 0.07 * S(t * 2 + j);
        head.rotation.y = 0.58 * S(t * 2.1 + j);
        head.rotation.z = 0.17 * C(t * 3 + j);
        wings.forEach((wing, k) => {
          let s = k ? 1 : -1;
          wing.rotation.order = "YXZ";
          wing.rotation.y = fly ? 0 : -s * 0.74;
          wing.rotation.x = fly ? s * 1.05 * S(16 * t + j) : s * 0.35;
          wing.scale.z = fly ? 1 : 0.54;
        });
      });
    };
  }
  let eventType = 0,
    start = 0,
    next = 70 + Math.random() * 110,
    lastScreenUpdate = -1;
  let generated = false;
  const cloud = surface(768, 432),
    pixels = cloud.createImageData(768, 432),
    field = Float32Array.from({ length: 65536 }, () => r());
  function noise(x: number, y: number) {
    let i = Math.floor(x),
      j = Math.floor(y),
      n = i + 256 * j,
      a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    return (
      (field[n & 65535] * (1 - a) + field[(n + 1) & 65535] * a) * (1 - b) +
      (field[(n + 256) & 65535] * (1 - a) + field[(n + 257) & 65535] * a) * b
    );
  }
  function fb(x: number, y: number) {
    let sum = 0,
      m = 0.52;
    for (let i = 0; i < 7; i++) {
      sum += m * noise(x, y);
      let u = x;
      x = x * 1.72 - y * 1.12 + 31;
      y = u * 1.12 + y * 1.72;
      m *= 0.53;
    }
    return sum;
  }
  function generateCloud() {
    for (let y = 0; y < 432; y++)
      for (let x = 0; x < 768; x++) {
        let u = x / 150,
          v = y / 150,
          a = fb(u, v),
          b = fb(1.3 * u + a * 2, v + 2 * a),
          k = Math.exp(-((v + 0.36 * u - 2.2 + 0.83 * (a - 0.5)) ** 2) * 1.9),
          f = Math.max(0, b - 0.28) * k * 1.75;
        let ridge = Math.pow(Math.max(0, 1 - Math.abs(a - 0.56) * 5), 4) * k;
        pixels.data.set(
          [
            f * (55 + 166 * a) + ridge * 28,
            f * (210 - 68 * a) + ridge * 38,
            f * (268 - 122 * a) + ridge * 56,
            255,
          ],
          4 * (x + 768 * y),
        );
      }
    cloud.putImageData(pixels, 0, 0);
    generated = true;
  }
  function encounter(w: number, h: number) {
    if (!eventType && t > next && mode === 0) {
      eventType = 1 + Math.floor(Math.random() * 2);
      start = t;
    }
    if (!eventType) return;
    let p = (t - start) / (eventType === 1 ? 62 : 17);
    if (p >= 1) {
      eventType = 0;
      next = t + 120 + Math.random() * 210;
      return;
    }
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = Math.min(1, 4 * p, 4 * (1 - p));
    if (eventType === 1) {
      if (!generated) generateCloud();
      c.drawImage(cloud.canvas, -w * p * 0.64, -h * 0.17, w * 1.64, h * 1.38);
      c.globalAlpha *= 0.42;
      c.drawImage(cloud.canvas, -w * p * 0.94, -h * 0.42, w * 2, h * 1.6);
    } else {
      c.translate(w * (1.26 - p * 1.62), h * (0.11 + 0.39 * p));
      c.rotate(-0.33);
      for (let j = 0; j < 45; j++) {
        let [a, b, f] = stars[j];
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(
          80,
          (a - 0.5) * 9,
          100 + 220 * f,
          (b - 0.5) * 46 + 16,
        );
        c.strokeStyle = "rgba(151,206,242," + (0.012 + 0.026 * a) + ")";
        c.lineWidth = 1 + 4 * a;
        c.stroke();
      }
      glow(c, 0, 0, 28, "#a1cdfaaa");
      glow(c, 0, 0, 7, "white");
      dot(0, 0, 1.6, "white");
    }
    c.restore();
  }
  const tideScene = new THREE.Scene(),
    tideCam = new THREE.Camera(),
    tide = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, ratio: { value: 1 } },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
varying vec2 v;uniform float clock,ratio;
void main(){
vec2 p=(v-.5)*vec2(ratio,1.);float t=clock*.17;
vec2 q=p*4.;
for(int i=1;i<7;i++){float k=float(i);q+=.52/k*vec2(sin(k*q.y+t+cos(q.x+k)),cos(k*q.x-t+sin(q.y-k)));}
float f=sin(q.y*3.+cos(q.x*2.-t))+sin(q.x*2.4+t);
float l=pow(.5+.5*cos(f*3.5),14.);
vec3 a=mix(vec3(.007,.027,.053),vec3(.035,.34,.34),smoothstep(-1.8,1.8,f));
a+=vec3(.25,.56,.45)*l*.55+vec3(.24,.08,.27)*max(.0,-f*.55);
a*=.46+.62*v.y;
gl_FragColor=vec4(a,1.);}
`,
    });
  tideScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tide));

  let wide = 1,
    W = 0,
    H = 0,
    aspect = 1,
    active = 0,
    z = 0,
    previous = -1;
  // Render the distant observation ports as tiny lights until the actual bay is visible.
  const marker = surface(64, 64);
  glow(marker, 32, 32, 32, "white");
  glow(marker, 32, 32, 18, "white");
  const map = new THREE.CanvasTexture(marker.canvas);
  const lights = windows.slice(1).map((x, j) => {
    const lamp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        color: [0xffdea9, 0x9ed8ff, 0xc9e6bd, 0x8bf3e3][j],
      }),
    );
    lamp.position.set(x, 0, j === 3 ? 1.619 : 1.646);
    model.add(lamp);
    return lamp;
  });
  const drive = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0x93c9ff,
    }),
  );
  drive.position.set(-9.59, 0, 0);
  drive.scale.set(3.7, 3.7, 1);
  model.add(drive);

  // 3D axial thrust plume anchored directly to the stern drive cluster (-X) so
  // the exhaust line stays strictly collinear with the thrusters at every attitude.
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(-9.52, 0, 0);
  model.add(plumeGroup);
  const plumeVertex = `
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;
varying vec3 vAxisView;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = -mv.xyz;
  vNormalView = normalize(normalMatrix * normal);
  vAxisView = normalize((modelViewMatrix * vec4(-1.0, 0.0, 0.0, 0.0)).xyz);
  gl_Position = projectionMatrix * mv;
}`;
  const plumeFragment = `
uniform vec3 color;
uniform float opacity;
uniform float clock;
uniform float edgePower;
uniform float axialPower;
uniform float coreBoost;
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;
varying vec3 vAxisView;
void main() {
  vec3 viewDir = normalize(vViewPos);
  float sinTheta = max(0.2, length(cross(normalize(vAxisView), viewDir)));
  float facing = abs(dot(normalize(vNormalView), viewDir)) / sinTheta;
  float edge = pow(clamp(facing, 0.0, 1.0), edgePower);
  float axial = smoothstep(0.0, 0.045, vUv.y) * pow(1.0 - vUv.y, axialPower);
  float pulse = 0.95 + 0.05 * sin(clock * 11.0 - vUv.y * 16.0);
  float alpha = edge * axial * opacity * pulse;
  vec3 tint = mix(color, vec3(1.0), coreBoost * pow(1.0 - vUv.y, 2.8));
  gl_FragColor = vec4(tint, alpha);
}`;
  const plumeUniforms = {
    clock: { value: 0 },
    color: { value: new THREE.Color(0x9fd4ff) },
  };
  const plumeMaterials: Array<{
    material: THREE.ShaderMaterial;
    baseOpacity: number;
  }> = [];
  function addJet(
    radiusBase: number,
    radiusTip: number,
    length: number,
    baseOpacity: number,
    edgePower: number,
    axialPower: number,
    coreBoost: number,
    y = 0,
    z = 0,
  ) {
    const geo = new THREE.CylinderGeometry(
      radiusTip,
      radiusBase,
      length,
      20,
      1,
      true,
    );
    geo.translate(0, length / 2, 0);
    geo.rotateZ(pi / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        color: plumeUniforms.color,
        clock: plumeUniforms.clock,
        opacity: { value: baseOpacity },
        edgePower: { value: edgePower },
        axialPower: { value: axialPower },
        coreBoost: { value: coreBoost },
      },
      vertexShader: plumeVertex,
      fragmentShader: plumeFragment,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0, y, z);
    plumeGroup.add(mesh);
    plumeMaterials.push({ material, baseOpacity });
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 3;
    addJet(0.32, 0.06, 3.6, 0.58, 1.35, 1.85, 0.72, S(a) * 0.83, -C(a) * 0.83);
  }
  addJet(0.56, 0.05, 13.5, 0.62, 1.55, 2.0, 0.65);
  addJet(1.16, 0.22, 23.0, 0.34, 1.95, 2.25, 0.2);

  const center = new THREE.Vector3(),
    cruiseEuler = new THREE.Euler(),
    cruiseQuat = new THREE.Quaternion(),
    warpQuat = new THREE.Quaternion(),
    warpForward = new THREE.Vector3(),
    warpSide = new THREE.Vector3(),
    warpUp = new THREE.Vector3(),
    warpUpHint = new THREE.Vector3(-0.18, 0.96, 0.22).normalize(),
    warpBasis = new THREE.Matrix4(),
    liveForward = new THREE.Vector3(),
    plumeBlue = new THREE.Color(0x9fd4ff),
    plumeAmber = new THREE.Color(0xffb56b),
    plumeWarp = new THREE.Color(0xc8e8ff);
  function frame(now: number) {
    raf = 0;
    if (disposed || document.hidden) return;
    if (!stop) raf = requestAnimationFrame(frame);
    let dt = Math.min(0.08, (now - last) / 1000);
    if (!dirty && !active && !mode && !warping && dt < 0.025) return;
    dirty = false;
    last = now;
    if (!stop) t += dt;
    [active, z] = approach(active, z, mode, dt, stop);
    let w = cv.clientWidth,
      h = cv.clientHeight,
      { narrow: m, range: near } = framing(w, h, active === 4);
    if (!w || !h) return;
    if (W !== w || H !== h) {
      W = w;
      H = h;
      aspect = w / h;
      let d = Math.min(devicePixelRatio, m ? 1.25 : 1.65);
      cv.width = w * d;
      cv.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      renderer.setPixelRatio(d);
      renderer.setSize(w, h, false);
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    let u = z * z * (3 - 2 * z);
    wide += ((broad ? 1 : 0) - wide) * (stop ? 1 : Math.min(1, dt * 4));
    let speed = 0,
      distance = 0,
      turn = 0;
    if (fluid) {
      warping = false;
      key.intensity = 4.4;
    } else {
      ({ speed, distance, turn } = route.step(
        dt,
        stop,
        !mode && !z && !eventType,
      ));
      warping = speed > 0 || turn > 0;
      const region = route.sector(),
        nextRegion = (region + 1) % rimColors.length;
      rim.color.copy(rimColors[region]).lerp(rimColors[nextRegion], distance);
      key.color.copy(keyColors[region]).lerp(keyColors[nextRegion], distance);
      key.intensity =
        4.4 -
        2.4 * (region === 4 ? 1 - distance : nextRegion === 4 ? distance : 0);
    }

    // Orient the ship before painting the sky so the warp vanishing point matches
    // the exact 3D heading of the bow and thrusters at every frame.
    let terminal = active === 4;
    cruiseEuler.set(
      0.22 * (1 - u) + 0.09,
      0.44 * (1 - u) + 0.06 + 0.045 * S(t * 0.17),
      (0.26 + 0.04 * S(t * 0.11)) * (1 - u) + 0.025,
    );
    if (terminal)
      cruiseEuler.set(
        cruiseEuler.x * (1 - u),
        cruiseEuler.y * (1 - u),
        cruiseEuler.z * (1 - u),
      );
    cruiseQuat.setFromEuler(cruiseEuler);
    const tanHalfFov = Math.tan((cam.fov * pi) / 360);
    const vpU = m ? 0.82 : 0.88,
      vpV = m ? 0.25 : 0.34;
    warpForward
      .set((vpU * 2 - 1) * tanHalfFov * aspect, (1 - vpV * 2) * tanHalfFov, -1)
      .normalize();
    warpSide.crossVectors(warpForward, warpUpHint).normalize();
    warpUp.crossVectors(warpSide, warpForward).normalize();
    warpBasis.makeBasis(warpForward, warpUp, warpSide);
    warpQuat.setFromRotationMatrix(warpBasis);
    const align = turn * (1 - u);
    model.quaternion.copy(cruiseQuat).slerp(warpQuat, align);

    liveForward.set(1, 0, 0).applyQuaternion(model.quaternion);
    const vz = Math.max(0.25, -liveForward.z);
    const vpX =
      speed > 0.001
        ? w * (0.5 + liveForward.x / vz / (2 * tanHalfFov * aspect))
        : w * vpU;
    const vpY =
      speed > 0.001
        ? h * (0.5 - liveForward.y / vz / (2 * tanHalfFov))
        : h * vpV;

    if (!fluid) {
      sky(w, h, speed, distance, vpX, vpY, turn);
      if (!speed && !turn) encounter(w, h);
    }
    if (route.sector() === 4 && !fluid && !z) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const p = (t * 0.003) % 1;
      for (let j = 0; j < 3; j++) {
        const x = w * (1.1 - p * 1.2 + j * 0.024),
          y = h * (0.17 + p * 0.17 + j * 0.018);
        glow(c, x, y, 6, "#a1e9ecaa");
        dot(x, y, 1, "#ddffff");
      }
      c.restore();
    }
    if (previous !== active) {
      entered = t;
      previous = active;
    }
    if (active > 0 && active < 4) {
      if (!decks[active]) buildDeck(active);
      decks[active](u);
    }
    const arrived = z === 1 ? active : 0;
    if (arrived !== reported) {
      reported = arrived;
      onArrival(arrived);
    }
    if (eventType !== reportedEvent) {
      reportedEvent = eventType;
      onEvent(eventType);
    }
    if (!loaded) return;
    key.intensity *= 1 - 0.5 * u;
    rim.intensity = 3 - 2.1 * u;
    center
      .set(windows[active], 0, terminal ? 1.6043 : 1.642)
      .applyQuaternion(model.quaternion);
    let dist = Math.max(34, 18 / (m ? 0.52 : 0.32) / aspect);

    dist *= (1 + wide * (m ? 0.84 : 1.3)) * (1 - 0.14 * align);
    let range = dist * Math.pow(near / dist, u);
    const nearPlane = Math.max(0.008, range * 0.095);
    if (cam.near !== nearPlane) {
      cam.near = nearPlane;
      cam.updateProjectionMatrix();
    }
    let sx = m ? 0.5 : 0.68,
      sy = m ? 0.638 : 0.493;
    if (terminal) {
      sx += (0.5 - sx) * u;
      sy += (0.5 - sy) * u;
    }
    let lock = 1 - (1 - u) ** 5;
    let drift = !terminal && active ? 0.011 * S(t * 0.53) * u : 0;
    cam.position.set(
      center.x * lock - (sx - 0.5) * range * 0.573 * aspect,
      center.y * lock + (sy - 0.5) * range * 0.573,
      center.z * lock + range,
    );
    cam.position.x += drift;
    cam.rotation.y = Math.atan2(drift, range);
    objects.forEach(
      (room, j) => (room.visible = range < 2 && j + 1 === active),
    );

    for (const light of lights) {
      const size = Math.max(0.05, (range * 4.5) / h);
      light.scale.set(size, size * 0.68, 1);
      light.material.opacity = THREE.MathUtils.smoothstep(range, 1.5, 4);
    }
    let ready = terminal && mode === 4 && z === 1;
    const screenWidth = ready ? (0.1277 * h) / (0.573 * range) : 0;
    if (lastWidth !== screenWidth) {
      lastWidth = screenWidth;
      consoleSize(screenWidth, (screenWidth * 0.0828) / 0.1277);
    }
    if (fluid) {
      tide.uniforms.clock.value = t - arrival;
      tide.uniforms.ratio.value = aspect;
      renderer.render(tideScene, tideCam);
      renderer.autoClear = false;
      renderer.clearDepth();
    }
    const plumeAlpha = Math.max(0, 1 - u * 2.5);
    plumeGroup.visible = !fluid && plumeAlpha > 0.001;
    if (plumeGroup.visible) {
      const region = route.sector(),
        nextRegion = (region + 1) % rimColors.length;
      const amberWeight =
        region === 4 ? 1 - distance : nextRegion === 4 ? distance : 0;
      plumeUniforms.clock.value = t;
      plumeUniforms.color.value
        .copy(plumeBlue)
        .lerp(plumeAmber, amberWeight)
        .lerp(plumeWarp, speed * 0.65);
      plumeGroup.scale.set(
        1 + 0.35 * turn + 1.15 * speed,
        1 + 0.14 * speed,
        1 + 0.14 * speed,
      );
      const boost = 1 + 0.25 * turn + 0.65 * speed;
      for (const { material, baseOpacity } of plumeMaterials) {
        material.uniforms.opacity.value = Math.min(
          1,
          baseOpacity * plumeAlpha * boost,
        );
      }
      drive.material.color.copy(plumeUniforms.color.value);
    }
    drive.material.opacity =
      (1 - u) * Math.min(1, 0.64 + 0.2 * turn + 0.32 * speed);
    const driveSize = 3.7 * (1 + 0.15 * turn + 0.3 * speed);
    drive.scale.set(driveSize, driveSize, 1);
    renderer.render(scene, cam);
    renderer.autoClear = true;
  }

  function invalidate() {
    dirty = true;
    if (!disposed && !raf && !document.hidden)
      raf = requestAnimationFrame(frame);
  }
  let lastWidth = 0,
    reported = 0,
    reportedEvent = 0,
    warping = false;
  const hitPoint = new THREE.Vector3();
  function pick(event: PointerEvent | MouseEvent) {
    if (mode || z || !loaded) return 0;
    const rect = space.getBoundingClientRect();
    let best = 0,
      distance = 18;
    lights.forEach((lamp, j) => {
      lamp.getWorldPosition(hitPoint).project(cam);
      const d = Math.hypot(
        rect.left + ((hitPoint.x + 1) * rect.width) / 2 - event.clientX,
        rect.top + ((1 - hitPoint.y) * rect.height) / 2 - event.clientY,
      );
      if (d < distance) {
        distance = d;
        best = j + 1;
      }
    });
    return best;
  }
  space.onclick = (e) => {
    const deck = pick(e);
    if (deck) visit(deck);
  };
  space.onpointermove = (e) => (space.style.cursor = pick(e) ? "pointer" : "");
  const observer = new ResizeObserver(invalidate);
  observer.observe(cv);
  document.addEventListener("visibilitychange", invalidate);
  space.addEventListener("webglcontextlost", onError);
  function release(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
        obj.geometry.dispose();
        for (const material of [obj.material].flat()) {
          material.map?.dispose();
          material.dispose();
        }
      }
    });
  }
  return {
    update(view: View) {
      if (view.fluid && !fluid) {
        arrival = t;
        eventType = 0;
      }
      if (view.jumps !== jumps) {
        jumps = view.jumps;
        eventType = 0;
        route.depart();
      }
      mode = view.mode;
      broad = view.broad;
      fluid = view.fluid;
      stop = view.paused;
      if (sequence !== view.event) {
        sequence = view.event;
        eventType = sequence % 3;
        start = t - (eventType === 1 ? 18 : 6);
        next = t + 120;
      }
      invalidate();
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(raf);
      space.onclick = space.onpointermove = null;
      monitor.dispose();
      route.destroy();
      observer.disconnect();
      document.removeEventListener("visibilitychange", invalidate);
      space.removeEventListener("webglcontextlost", onError);
      release(scene);
      release(tideScene);
      renderer.dispose();
    },
  };
}
