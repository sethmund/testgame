import * as THREE from "three";

const wait = document.getElementById("wait");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const W = 1560,
  D = 720,
  UP = 25; // the map is 1280 by 720; UP is how far one step of height lifts the ground
const INK = 0x1f2b3a,
  BLACK = 0x0c1119;
let seed = 21;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const between = (a, b) => a + rnd() * (b - a);
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function start() {
  const map = await (await fetch("map/map.json?v=0000000")).json();
  const extra = { spots: map.spots };
  map.b0 = map.b;
  map.b = [];
  const texs = await Promise.all(
    ["map/ground-1.jpg?v=0000000", "map/ground-2.jpg?v=0000000", "map/ground-3.jpg?v=0000000"].map((f) => new THREE.TextureLoader().loadAsync(f)),
  );
  await Promise.race([
    Promise.all([
      document.fonts.load("italic 90px 'IM Fell English'", "A"),
      document.fonts.load("90px 'IM Fell English'", "A"),
    ]).catch(() => 0),
    new Promise((ok) => setTimeout(ok, 2500)),
  ]);

  /* ---- heights and where people can walk ---- */
  const zs = new Uint16Array(bytes(map.z).buffer),
    gw = map.w,
    gh = map.h;
  const lin = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a))),
    sm9 = (a, b, v) => {
      const t = lin(a, b, v);
      return t * t * (3 - 2 * t);
    };
  const DROP = [15, 24],
    lowFall = (x) => DROP[1] * (1 - lin(790, 1340, x)),
    fallAt = (x) => DROP[0] * (1 - lin(400, 770, x)) + lowFall(x),
    Zf = new Float32Array(gw * gh);
  {
    const c = W / gw,
      rv = (x) => {
        const t = Math.max(0, Math.min(map.river.length - 1.001, x / 8)),
          i = Math.floor(t),
          a = map.river[i],
          b = map.river[i + 1],
          f = t - i;
        return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      },
      dist = new Float32Array(gw * gh).fill(1e4),
      N = gw * gh;
    for (let i = 0; i < N; i++) Zf[i] = UP * (map.lo + (zs[i] / 65535) * (map.hi - map.lo));
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i,
          x = i * c;
        if (x > 334 && x < 620 && Zf[k] > 66 && Math.abs(j * c - rv(x)[0]) > 30) dist[k] = 0;
      }
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i;
        let d = dist[k];
        if (i) d = Math.min(d, dist[k - 1] + c);
        if (j) {
          d = Math.min(d, dist[k - gw] + c);
          if (i) d = Math.min(d, dist[k - gw - 1] + c * 1.414);
          if (i < gw - 1) d = Math.min(d, dist[k - gw + 1] + c * 1.414);
        }
        dist[k] = d;
      }
    for (let j = gh - 1; j >= 0; j--)
      for (let i = gw - 1; i >= 0; i--) {
        const k = j * gw + i;
        let d = dist[k];
        if (i < gw - 1) d = Math.min(d, dist[k + 1] + c);
        if (j < gh - 1) {
          d = Math.min(d, dist[k + gw] + c);
          if (i < gw - 1) d = Math.min(d, dist[k + gw + 1] + c * 1.414);
          if (i) d = Math.min(d, dist[k + gw - 1] + c * 1.414);
        }
        dist[k] = d;
      }
    const hs = (i, j) => {
        const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        return v - Math.floor(v);
      },
      n2 = (x, y) => {
        const i = Math.floor(x),
          j = Math.floor(y),
          u = x - i,
          v = y - j,
          a = u * u * (3 - 2 * u),
          b = v * v * (3 - 2 * v);
        return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b;
      };
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i,
          x = i * c,
          y = j * c,
          h = Zf[k];
        let f = 0;
        if (x > 340 && x < 760 && dist[k] < 150) {
          const [ry, w] = rv(x),
            n = n2(x * 0.021 + 3, y * 0.021),
            near = Math.pow(1 - lin(0, 78 + n * 62, dist[k]), 1.7),
            knob = n2(x * 0.045, y * 0.045 + 7);
          f =
            (13 + 19 * n + 7 * knob * lin(0, 40, dist[k])) *
            near *
            sm9(26, x < 440 ? 84 : 70, Math.abs(y - ry) - w / 2) *
            sm9(27, 37, h) *
            (1 - sm9(70, 130, h)) *
            sm9(340, 366, x);
        }
        Zf[k] = ledge(x, y, h + f + fallAt(x)) / UP;
      }
  }
  const zAt = (i, j) => Zf[Math.max(0, Math.min(gh - 1, j)) * gw + Math.max(0, Math.min(gw - 1, i))];
  map.high += DROP[0] + DROP[1];
  map.mid += DROP[0] + DROP[1];
  const ground = (x, y) => {
    const u = (x / W) * gw - 0.5,
      v = (y / D) * gh - 0.5,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    return (
      UP * ((zAt(i, j) * (1 - a) + zAt(i + 1, j) * a) * (1 - b) + (zAt(i, j + 1) * (1 - a) + zAt(i + 1, j + 1) * a) * b)
    );
  };
  const river = (x) => {
    const t = Math.max(0, Math.min(map.river.length - 1.001, x / 8)),
      i = Math.floor(t),
      a = map.river[i],
      b = map.river[i + 1],
      f = t - i;
    return { y: a[1] + (b[1] - a[1]) * f, w: a[2] + (b[2] - a[2]) * f, a: Math.atan2(b[1] - a[1], 8) };
  };
  /* a spot beside the river: x along it, off to one side */
  const beside = (x, off) => {
    const r = river(x),
      n = r.a + Math.PI / 2;
    return [x + Math.cos(n) * off, r.y + Math.sin(n) * off];
  };

  /* ---- the stage ---- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe6e7);
  const gl = new THREE.WebGLRenderer({ antialias: true });
  gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  document.body.prepend(gl.domElement);
  gl.domElement.setAttribute("aria-label", "A 3D inked model of the canyon. Drag to turn it, pinch or scroll to zoom.");
  gl.domElement.setAttribute("role", "img");
  const cam = new THREE.PerspectiveCamera(26, 1, 10, 9000);
  /* the camera. One finger (or the left button) slides the map. Two fingers pinch, twist and tilt it (or the wheel and the right button) */
  const orbit = (() => {
    const T = new THREE.Vector3(),
      hear = { start: [], change: [] },
      el = gl.domElement,
      ray = new THREE.Raycaster(),
      v2 = new THREE.Vector2(),
      was = new THREE.Vector3(),
      wasT = new THREE.Vector3(),
      hit = new THREE.Vector3(),
      pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      pts = new Map();
    let az = 0,
      tilt = 0.8,
      dist = 1000,
      vx = 0,
      vz = 0,
      held = 0,
      tip = null;
    const say2 = (k) => hear[k].forEach((f) => f()),
      floor = (x) => {
        const k = (a, b) => {
          const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        return (
          (map.high - DROP[0] - DROP[1]) * (1 - k(318, 372)) +
          (map.mid - DROP[0] - DROP[1]) * k(318, 372) * (1 - k(700, 830)) +
          fallAt(x)
        );
      };
    const read = () => {
        const d = cam.position.clone().sub(T);
        dist = d.length();
        az = Math.atan2(d.x, d.z);
        tilt = Math.asin(Math.max(-1, Math.min(1, d.y / dist)));
      },
      write = () => {
        T.x = Math.max(20, Math.min(W - 20, T.x));
        T.z = Math.max(20, Math.min(D - 20, T.z));
        cam.position.set(
          T.x + Math.sin(az) * Math.cos(tilt) * dist,
          T.y + Math.sin(tilt) * dist,
          T.z + Math.cos(az) * Math.cos(tilt) * dist,
        );
        cam.lookAt(T);
        cam.updateMatrixWorld();
        was.copy(cam.position);
        wasT.copy(T);
        say2("change");
      };
    const at = (x, y) => {
      pl.constant = -T.y;
      ray.setFromCamera(v2.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
      return ray.ray.intersectPlane(pl, hit) && hit.distanceTo(cam.position) < dist * 4 ? hit.clone() : null;
    };
    const zoomAt = (x, y, k) => {
      const a = at(x, y);
      dist = Math.max(130, Math.min(5400, dist * k));
      write();
      const b = a && at(x, y);
      if (b) {
        T.x += a.x - b.x;
        T.z += a.z - b.z;
        write();
      }
    };
    const two = () => {
      const [a, b] = [...pts.values()];
      return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        a: Math.atan2(b.y - a.y, b.x - a.x),
      };
    };
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      if (!pts.size) say2("start");
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, turn: e.button === 2 || e.shiftKey });
      vx = vz = 0;
      tip = pts.size === 2 ? two() : null;
      read();
    });
    el.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const x0 = p.x,
        y0 = p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 1) {
        if (p.turn) {
          az -= (p.x - x0) * 0.006;
          tilt = Math.max(0.24, Math.min(1.42, tilt + (p.y - y0) * 0.005));
          write();
          return;
        }
        const a = at(x0, y0),
          b = at(p.x, p.y);
        if (a && b) {
          vx = vx * 0.4 + (a.x - b.x) * 0.6;
          vz = vz * 0.4 + (a.z - b.z) * 0.6;
          T.x += a.x - b.x;
          T.z += a.z - b.z;
          write();
        }
        held = performance.now();
      } else if (pts.size === 2) {
        const n = two(),
          o = tip || n;
        let da = n.a - o.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        az += da - (n.x - o.x) * 0.0035;
        tilt = Math.max(0.24, Math.min(1.42, tilt + (n.y - o.y) * 0.005));
        zoomAt(n.x, n.y, o.d / n.d);
        tip = n;
      }
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      tip = null;
      if (pts.size || performance.now() - held > 60) vx = vz = 0;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        say2("start");
        read();
        zoomAt(e.clientX, e.clientY, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022));
      },
      { passive: false },
    );
    return {
      target: T,
      addEventListener: (k, f) => hear[k].push(f),
      read,
      get az() {
        return az;
      },
      get tilt() {
        return tilt;
      },
      get dist() {
        return dist;
      },
      update(flying) {
        if (flying || cam.position.distanceToSquared(was) > 0.01 || T.distanceToSquared(wasT) > 0.01) {
          read();
          cam.lookAt(T);
          was.copy(cam.position);
          wasT.copy(T);
          if (flying) return;
        }
        let go2 = false;
        if (!pts.size && Math.abs(vx) + Math.abs(vz) > 0.05) {
          T.x += vx;
          T.z += vz;
          vx *= 0.92;
          vz *= 0.92;
          go2 = true;
        }
        const f = floor(T.x) - T.y;
        if (Math.abs(f) > 0.4 && !flown) {
          T.y += f * 0.12;
          go2 = true;
        }
        if (go2) write();
      },
    };
  })();
  let flown = true;

  /* ---- the ground: the inked map, lifted ---- */
  for (const t of texs) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = gl.capabilities.getMaxAnisotropy();
  }
  const gm = new THREE.MeshBasicMaterial(),
    swaps = [],
    inColor = new THREE.Group(),
    inInk = new THREE.Group();
  const gone = new THREE.Group();
  inInk.add(gone);
  scene.add(inColor, inInk); // what changes between the two styles
  {
    const g = new THREE.BufferGeometry(),
      nx = gw,
      ny = gh,
      pos = new Float32Array(nx * ny * 3),
      uv = new Float32Array(nx * ny * 2),
      idx = new Uint32Array((nx - 1) * (ny - 1) * 6);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          x = (i / (nx - 1)) * W,
          y = (j / (ny - 1)) * D;
        pos.set([x, ground(x, y), y], k * 3);
        uv.set([x / W, 1 - y / D], k * 2);
      }
    let q = 0;
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i,
          b = a + 1,
          c = a + nx,
          d = c + 1;
        idx.set([a, c, b, b, c, d], q);
        q += 6;
      }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    gm.map = texs[0];
    swaps.push((ink) => {});
    scene.add(new THREE.Mesh(g, gm));
  }

  /* ---- the cut sides: layers of rock, the way a geologist draws them ---- */
  const BASE = -74,
    TOP = 332;
  {
    const strata = (plain) => {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1456;
      const x = c.getContext("2d"),
        S = c.height / (TOP - BASE),
        Y = (h) => (TOP - h) * S,
        wob = (u, k) =>
          Math.sin((u / 1024) * Math.PI * 2 * 2 + k) * 7 + Math.sin((u / 1024) * Math.PI * 2 * 5 + k * 2) * 3;
      const beds = [
        [290, "#d3d5db", "dash"],
        [226, "#c0c3cd", "brick"],
        [168, "#c9cbd3", "plain"],
        [118, "#bfc2cc", "dash"],
        [72, "#d3d8da", "brick"],
        [44, "#c4cbce", "plain"],
        [22, "#d9d6c4", "dots"],
        [2, "#b9c3c8", "dash"],
        [-20, "#d5d9d8", "brick"],
        [-46, "#a9b2b9", "slant"],
      ];
      beds.forEach(([h, col], n) => {
        x.fillStyle = plain ? ["#f0f1ea", "#e6e8e0"][n % 2] : col;
        x.beginPath();
        x.moveTo(0, c.height);
        for (let u = 0; u <= 1024; u += 8) x.lineTo(u, n ? Y(h) + wob(u, n) : 0);
        x.lineTo(1024, c.height);
        x.fill();
      });
      x.strokeStyle = x.fillStyle = "#1f2b3a";
      beds.forEach(([h, , kind], n) => {
        const y0 = n ? Y(h) : 0,
          y1 = n + 1 < beds.length ? Y(beds[n + 1][0]) : c.height;
        if (n) {
          x.lineWidth = 3;
          x.beginPath();
          for (let u = 0; u <= 1024; u += 8) x.lineTo(u, y0 + wob(u, n));
          x.stroke();
        }
        x.lineWidth = 1.5;
        x.globalAlpha = 0.72;
        if (kind === "brick") {
          const rh = 22;
          for (let y = y0 + rh, r = 0; y < y1 + 6; y += rh, r++) {
            x.beginPath();
            for (let u = 0; u <= 1024; u += 8) x.lineTo(u, y + wob(u, n));
            x.stroke();
            for (let u = (r % 2) * 32; u < 1024; u += 64) {
              x.beginPath();
              x.moveTo(u, y - rh + wob(u, n));
              x.lineTo(u, y + wob(u, n));
              x.stroke();
            }
          }
        }
        if (kind === "dash")
          for (let y = y0 + 16, r = 0; y < y1 - 4; y += 15, r++)
            for (let u = (r % 3) * 19; u < 1024; u += 58) {
              x.beginPath();
              x.moveTo(u, y + wob(u, n));
              x.lineTo(u + 30, y + wob(u + 30, n));
              x.stroke();
            }
        if (kind === "dots")
          for (let k = 0; k < 900; k++) {
            const u = rnd() * 1024,
              y = between(y0 + 8, y1 - 3) + wob(u, n);
            x.fillRect(u, y, 2.6, 2.6);
          }
        if (kind === "slant")
          for (let u = -40; u < 1064; u += 17) {
            x.beginPath();
            x.moveTo(u, c.height);
            x.lineTo(u + 46, y0 + 6 + wob(u, n));
            x.stroke();
          }
        if (kind === "plain")
          for (let k = 0; k < 70; k++) {
            const u = rnd() * 990,
              y = between(y0 + 12, y1 - 6);
            x.beginPath();
            x.moveTo(u, y + wob(u, n));
            x.lineTo(u + between(10, 40), y + wob(u, n));
            x.stroke();
          }
        x.globalAlpha = 1;
      });
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    };
    const t = strata(0),
      keep = seed,
      tInk = strata(1);
    seed = keep;
    const side = (fx, n, len, tint) => {
      const p = [],
        uv = [],
        ix = [],
        line = [];
      for (let i = 0; i <= n; i++) {
        const [x, y] = fx(i / n),
          h = ground(x, y),
          u = (i / n) * (len / 300);
        p.push(x, h, y, x, BASE, y);
        uv.push(u, (h - BASE) / (TOP - BASE), u, 0);
        line.push(x, h + 0.4, y);
        if (i < n) {
          const a = i * 2;
          ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      const sm = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: tint });
      swaps.push((ink) => {
        sm.map = ink ? tInk : t;
      });
      scene.add(new THREE.Mesh(g, sm));
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
      scene.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: INK })));
    };
    side((t2) => [t2 * W, D], 500, W, 0xffffff);
    side((t2) => [t2 * W, 0], 500, W, 0xffffff);
    side((t2) => [W, t2 * D], 300, D, 0xdde2e6);
    side((t2) => [0, t2 * D], 300, D, 0xdde2e6);
  }

  /* ---- everything built: flat coloured faces and inked edges, all in one mesh ---- */
  const triC = [],
    colC = [],
    fineC = [];
  let tri = [],
    col = [];
  const tri0 = tri,
    col0 = col,
    edge = [],
    C = new THREE.Color();
  const face = (pts, c) => {
    C.set(c);
    for (let i = 1; i < pts.length - 1; i++)
      for (const p of [pts[0], pts[i], pts[i + 1]]) {
        tri.push(...p);
        col.push(C.r, C.g, C.b);
      }
  };
  let nowYr = 1,
    fine = [];
  let pen = edge; // fine strokes fade when seen from far off, or they would clog to black
  const seg = (a, b) => pen.push(...a, ...b),
    thin = (f) => {
      const was = pen;
      if (!making) pen = fine;
      f();
      pen = was;
    };
  let making = 0;
  // in ink, paint goes back to paper: only water and fire keep a color
  const KEEP = new Set([
    0xdfc476, 0xf0e2b2, 0xeee0c2, 0x4b545f, 0x8a5a3c, 0xe0763a, 0x8d959c, 0x6f7780, 0xa3abb1, 0x767e87, 0xf4f7f8,
    0xfbfdfd, 0xeef3f5, 0xe2e8eb, 0xcdc8bd, 0xa49e93, 0xc3bfb6, 0x99948a, 0xd6d0c2, 0xaaa395, 0xb4aea2, 0x8a8371,
  ]);
  const paperize = (c) => {
    const out = [],
      T0 = new THREE.Color();
    for (let i = 0; i < c.length; i += 3) {
      T0.setRGB(c[i], c[i + 1], c[i + 2]);
      const k = T0.getHex(),
        R = k >> 16,
        G = (k >> 8) & 255,
        B = k & 255,
        l = (R * 0.3 + G * 0.59 + B * 0.11) / 255;
      if (l > 0.3 && !KEEP.has(k)) {
        if (B > R * 1.7) T0.set(0x9cc6d8);
        else {
          const v = 0.73 + 0.27 * Math.min(1, l * 1.08);
          T0.setRGB(0.958 * v, 0.965 * v, 0.94 * v, THREE.SRGBColorSpace);
        }
      }
      out.push(T0.r, T0.g, T0.b);
    }
    return out;
  };
  const kit = (f, tint) => {
    const was = [tri, col, pen],
      t = [],
      c = [],
      e = [],
      sm = smokes.length;
    tri = t;
    col = c;
    pen = e;
    making = 1;
    f();
    making = 0;
    smokes.length = sm;
    [tri, col, pen] = was;
    const g = new THREE.BufferGeometry(),
      l = new THREE.BufferGeometry(),
      all = new THREE.Group();
    g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(paperize(c), 3));
    l.setAttribute("position", new THREE.Float32BufferAttribute(e, 3));
    all.add(
      new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          color: tint || 0xffffff,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 2,
        }),
      ),
      new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: tint ? 0x286688 : INK })),
    );
    return all;
  };
  const loop = (pts) => pts.forEach((p, i) => seg(p, pts[(i + 1) % pts.length]));
  /* local to map: u along, v across, h up */
  const place = (x, y, a, h0) => (u, h, v) => [
    x + Math.cos(a) * u - Math.sin(a) * v,
    h0 + h,
    y + Math.sin(a) * u + Math.cos(a) * v,
  ];
  const box = (P, u0, u1, h0, h1, v0, v1, tones, ink = true) => {
    const q = (u, h, v) => P(u, h, v),
      top = [q(u0, h1, v0), q(u1, h1, v0), q(u1, h1, v1), q(u0, h1, v1)],
      bot = [q(u0, h0, v0), q(u1, h0, v0), q(u1, h0, v1), q(u0, h0, v1)];
    face(top, tones[0]);
    face([bot[3], bot[2], top[2], top[3]], tones[1]);
    face([bot[1], bot[0], top[0], top[1]], tones[2]);
    face([bot[2], bot[1], top[1], top[2]], tones[2]);
    face([bot[0], bot[3], top[3], top[0]], tones[1]);
    if (ink) {
      loop(top);
      loop(bot);
      for (let i = 0; i < 4; i++) seg(top[i], bot[i]);
    }
  };
  const fineInk = new THREE.LineBasicMaterial({ color: INK, transparent: true });
  /* ---- the buildings. Each level builds with what it has: stone up top, planks and scrap in the middle, straw below ---- */
  const windows = (P, u0, u1, v, h, n, w = 2.4, t = 3) => {
    for (let i = 0; i < n; i++) {
      const u = u0 + ((u1 - u0) * (i + 0.5)) / n;
      face([P(u - w / 2, h, v), P(u + w / 2, h, v), P(u + w / 2, h + t, v), P(u - w / 2, h + t, v)], INK);
    }
  };
  const planks = (P, u0, u1, v, h0, h1, gap) => {
    thin(() => {
      for (let u = u0 + gap; u < u1 - 0.5; u += gap) seg(P(u, h0, v), P(u, h1, v));
    });
  };
  const gable = (P, u, v, h, rise, o, lit, dim, end) => {
    const A = P(-u - o, h - 0.6, -v - o),
      B = P(u + o, h - 0.6, -v - o),
      E = P(u + o, h - 0.6, v + o),
      F = P(-u - o, h - 0.6, v + o),
      R0 = P(-u - o, h + rise, 0),
      R1 = P(u + o, h + rise, 0);
    face([F, E, R1, R0], lit);
    face([B, A, R0, R1], dim);
    face([P(-u, h, v), P(-u, h, -v), P(-u, h + rise - 0.5, 0)], end);
    face([P(u, h, -v), P(u, h, v), P(u, h + rise - 0.5, 0)], end);
    loop([F, E, R1, R0]);
    loop([A, B, R1, R0]);
  };
  const a2 = (a, b, f, d) => a.map((v, k) => v + (b[k] - v) * f + (k === 1 ? d : 0)),
    planks2 = (P, x, v, h) =>
      thin(() => {
        for (let y = -v + 1; y < v; y += 1.6)
          seg(P(x, 0, y), P(x, h * Math.sqrt(Math.max(0, 1 - (y / v / 1.12) ** 2)), y));
      });
  // a thin wash on the ground, and whatever is under it still shows
  let shade9 = null;
  const shadow = (P, u, v, k) => {
    if (!shade9) return;
    const e = Math.min(2.4, k * 0.45),
      n = Math.max(1, Math.round(u / 5)),
      m = Math.max(1, Math.round(v / 5)),
      at = (i, j) => {
        const q = P(-u + (2 * u * i) / n + e, 0, -v + (2 * v * j) / m + e);
        return [q[0], ground(q[0], q[2]) + 0.35, q[2]];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, j + 1),
          d = at(i, j + 1);
        shade9.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
  };
  const smokes = [];
  let gnatGo = null;
  const stack = (P, u, v, h0, h1, r, smoke = 1) => {
    box(P, u - r, u + r, h0, h1, v - r, v + r, [INK, 0xa9b0b4, 0x828b92]);
    for (let h = h0 + 3; h < h1; h += 3.4) {
      seg(P(u - r, h, v + r), P(u + r, h, v + r));
      seg(P(u + r, h, v - r), P(u + r, h, v + r));
    }
    box(P, u - r - 0.7, u + r + 0.7, h1 - 1.6, h1, v - r - 0.7, v + r + 0.7, [INK, 0xc3c9cc, 0x9aa2a7]);
    if (smoke) smokes.push({ p: P(u, h1, v), r, y: nowYr });
  };
  const RUST = [
    [0xc98a68, 0x9d6850],
    [0xb9ac98, 0x8c8272],
    [0x9fb0b5, 0x788a91],
    [0xd2b98c, 0xa38d68],
    [0xb5705a, 0x8a5343],
  ];
  const make = {
    stone(P) {
      const u = between(6.6, 8),
        v = 5.6,
        h = between(8.5, 10.5);
      shadow(P, u, v, 3);
      box(P, -u, u, -9, h, -v, v, [0xd9dee0, 0xdfe4e5, 0xaab4ba]);
      for (let y = 2; y < h; y += 2.6) {
        seg(P(-u, y, v + 0.05), P(u, y, v + 0.05));
        for (let x = -u + (((y / 2.6) | 0) % 2) * 1.8; x < u; x += 3.6)
          seg(P(x, y - 2.6 < 0 ? 0 : y - 2.6, v + 0.05), P(x, y, v + 0.05));
      }
      gable(P, u, v, h, 5.6, 1, 0x7f95a6, 0x586b7c, 0xc3cbd0);
      windows(P, -1.6, 1.6, v + 0.15, 0, 1, 3, 5.8);
      stack(P, u - 2, -1.5, h, h + 9, 1.1, 0);
    },
    barrack(P) {
      const u = 18,
        v = 6.6,
        h = 17;
      shadow(P, u, v, 5);
      box(P, -u, u, -7, h, -v, v, [0xd9d2c2, 0xe2dccd, 0xb3aa99]);
      planks(P, -u, u, v + 0.1, 0, h, 1.9);
      seg(P(-u, 8.6, v + 0.2), P(u, 8.6, v + 0.2));
      windows(P, -u, u, v + 0.25, 11, 9, 1.9, 3);
      windows(P, -u, u, v + 0.25, 3.2, 7, 1.9, 2.8);
      gable(P, u, v, h, 6, 1.3, 0xb5705a, 0x8a5343, 0xcfc6b4);
      // the outside stair and the long landing
      box(P, -u + 3, u, 8, 8.8, v, v + 3.6, [0xcbb893, 0x9d8b6b, 0x9d8b6b]);
      for (let x = -u + 3; x <= u; x += 6.6) seg(P(x, 0, v + 3.5), P(x, 11.6, v + 3.5));
      seg(P(-u + 3, 11.6, v + 3.5), P(u, 11.6, v + 3.5));
      for (const k of [2, 3.6]) seg(P(-u - 6, 0, v + k), P(-u + 3, 8.4, v + k));
      for (let k = 0; k < 8; k++) seg(P(-u - 6 + k * 1.15, k * 1.07, v + 2), P(-u - 6 + k * 1.15, k * 1.07, v + 3.6));
      for (const x of [-10, 9]) stack(P, x, -2, h, h + 9.5, 1, x > 0);
    },
    shack(P) {
      const u = between(3.6, 5.2),
        v = between(3.2, 4.3),
        h = between(5.2, 7),
        [lit, dim] = RUST[(rnd() * 5) | 0],
        wall = [0xc9bda6, 0xd8cdb6, 0xb8b5ac][(rnd() * 3) | 0];
      shadow(P, u, v, 2.2);
      const lean = between(-0.5, 0.5),
        Q = (a, b, c) => P(a + (lean * b) / 6, b, c);
      box(Q, -u, u, -7, h, -v, v, [wall, wall, 0x978c78]);
      planks(Q, -u, u, v + 0.1, 0, h, 1.25);
      windows(Q, -u * 0.7, u * 0.15, v + 0.2, 0, 1, 2, 4.4);
      if (rnd() < 0.6) windows(Q, u * 0.3, u * 0.9, v + 0.2, 2.4, 1, 1.5, 1.6);
      const r = between(1.6, 3),
        T = (h0) => [
          Q(-u - 1, h0, v + 1.3),
          Q(u + 1, h0, v + 1.3),
          Q(u + 1, h0 + r, -v - 1),
          Q(-u - 1, h0 + r, -v - 1),
        ],
        t = T(h);
      face([Q(-u, h, v), Q(-u, h, -v), Q(-u, h + r, -v)], 0x978c78);
      face([Q(u, h, v), Q(u, h, -v), Q(u, h + r, -v)], 0x978c78);
      face([Q(-u, h - 1, -v), Q(u, h - 1, -v), Q(u, h + r, -v), Q(-u, h + r, -v)], 0x978c78);
      face(t, lit);
      loop(t);
      for (let k = 1; k < 5; k++) {
        const a = k / 5,
          m = (p, q) => p.map((x, i) => x + (q[i] - x) * a);
        seg(m(t[0], t[1]), m(t[3], t[2]));
      }
      if (rnd() < 0.42) {
        // someone has built another on top
        const w = u * 0.66,
          b = h + r * 0.45,
          h2 = b + 4.6;
        box(Q, -w, w, b - 1, h2, -v * 0.8, v * 0.5, [wall, 0xcfc4ae, 0x8f8572]);
        planks(Q, -w, w, v * 0.5 + 0.1, b + 0.6, h2, 1.2);
        windows(Q, -w, w, v * 0.5 + 0.2, b + 1.8, 1, 1.5, 1.7);
        const s = [
          Q(-w - 0.8, h2, v * 0.5 + 0.9),
          Q(w + 0.8, h2, v * 0.5 + 0.9),
          Q(w + 0.8, h2 + 1.6, -v * 0.8 - 0.8),
          Q(-w - 0.8, h2 + 1.6, -v * 0.8 - 0.8),
        ];
        face(s, dim);
        loop(s);
        for (const k of [-0.5, 0.5]) seg(Q(u + 1.6 + k, 0, v), Q(w + k * 0.9 + 1, b + 1.4, v * 0.55));
      } else if (rnd() < 0.6) box(Q, u * 0.4, u * 0.4 + 0.9, h, h + r + 3.6, -1.4, -0.5, [INK, 0x4a5560, 0x2f3a46]);
    },
    smelt(P) {
      shadow(P, 17, 12, 6);
      box(P, -16, 5, -8, 15, -10, 10, [0xb9bfc2, 0xcdd2d3, 0x8f989e]);
      gable((a, b, c) => P(a - 5.5, b, c), 10.5, 10, 15, 7, 1.2, 0x7b7f88, 0x565c68, 0xb4babd);
      for (const x of [-12, -5.5, 1]) {
        face(
          [P(x - 2.3, 0, 10.15), P(x + 2.3, 0, 10.15), P(x + 2.3, 7, 10.15), P(x, 9, 10.15), P(x - 2.3, 7, 10.15)],
          INK,
        );
        face([P(x - 1.5, 0, 10.3), P(x + 1.5, 0, 10.3), P(x + 1.5, 4, 10.3), P(x - 1.5, 4, 10.3)], 0xe0763a);
      }
      // the furnace, a fat tapering tower
      const ring = (h, r) =>
          Array.from({ length: 8 }, (_, i) =>
            P(12 + Math.cos((i + 0.5) * 0.7854) * r, h, Math.sin((i + 0.5) * 0.7854) * r),
          ),
        rs = [
          [-8, 8],
          [0, 8],
          [12, 6.4],
          [24, 5],
          [25.5, 5.8],
          [27.5, 5.8],
        ].map(([h, r]) => ring(h, r)),
        tone = [0xc3c8ca, 0xa8afb3, 0x868f95, 0x868f95, 0x9aa2a7, 0xb9bfc2, 0xd3d7d8, 0xd3d7d8];
      for (let k = 0; k < rs.length - 1; k++)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          face([rs[k][i], rs[k][j], rs[k + 1][j], rs[k + 1][i]], tone[i]);
          seg(rs[k + 1][i], rs[k + 1][j]);
          seg(rs[k][i], rs[k + 1][i]);
        }
      face(rs[5], INK);
      smokes.push({ p: P(12, 27, 0), r: 4.2, y: nowYr });
      stack(P, -11, -6, 15, 38, 1.9);
      for (const [x, y, r] of [
        [-20, 13, 4],
        [20, 12, 4.6],
      ])
        heap(P, x, y, r, 0x4c5059, 0x33373f);
    },
    forge(P) {
      shadow(P, 13, 9, 5);
      box(P, -12, 12, -7, 1, -8, 8, [0xc9c4b8, 0xb2ac9f, 0x9d978a]);
      box(P, -12, -1, 1, 12, -8, 8, [0xc3b59c, 0xd2c5ac, 0x9b8e77]);
      planks(P, -12, -1, 8.1, 1, 12, 1.8);
      windows(P, -9, -4, 8.2, 1, 1, 3.4, 6.6);
      for (const [x, y] of [
        [11, 7],
        [11, -7],
        [4, 7],
      ])
        box(P, x - 0.6, x + 0.6, 1, 12, y - 0.6, y + 0.6, [INK, 0x8d7d62, 0x6d5f49]);
      gable(P, 12, 8, 12, 6.4, 1.4, 0xc08a5f, 0x8d6243, 0xc3b59c);
      box(P, 2, 7, 1, 6, -6, -1, [0xe0763a, 0x9aa2a7, 0x79828a]);
      stack(P, 4.5, -3.5, 12, 30, 1.7);
      box(P, 7, 10, 1, 3.4, 2, 4, [0x39434e, INK, INK]);
      heap(P, 17, 6, 3.4, 0x8b6a55, 0x64493a);
    },
    works(P) {
      shadow(P, 19, 9, 6);
      box(P, -19, 19, -7, 11, -9, 9, [0xcfc8b9, 0xddd6c7, 0xa39c8d]);
      planks(P, -19, 19, 9.1, 0, 11, 2.1);
      windows(P, -19, 19, 9.25, 4.6, 6, 3.4, 3.6);
      windows(P, -3, 3, 9.35, 0, 1, 5, 8.4);
      for (let k = 0; k < 4; k++) {
        const a = -19 + k * 9.5,
          b = a + 9.5,
          l = [P(a, 11, 9.8), P(a, 11, -9.8), P(b, 17.5, -9.8), P(b, 17.5, 9.8)];
        face(l, 0x9fb0b5);
        loop(l);
        const e = [P(b, 11, 9.8), P(b, 17.5, 9.8), P(b, 17.5, -9.8), P(b, 11, -9.8)];
        face(e, 0xe9efef);
        loop(e);
        for (let y = -5; y < 9; y += 5) seg(P(b, 11, y), P(b, 17.5, y));
        for (const y of [9, -9]) face([P(a, 11, y), P(b, 11, y), P(b, 17.3, y)], 0xcfc8b9);
      }
      stack(P, -15, -6, 11, 29, 1.6);
      for (let k = 0; k < 7; k++)
        box(P, 21, 24.5, 0.2 + k * 0.9, 0.9 + k * 0.9, -7, 7, [0xd9bf8c, 0xb39a69, 0xb39a69], k === 6);
    },
    farm(P) {
      const u = between(7, 8.6),
        v = 5.6,
        h = 7.4;
      shadow(P, u, v, 3);
      box(P, -u, u, -6, h, -v, v, [0xf0ece0, 0xf4f0e4, 0xcfc9b8]);
      gable(P, u, v, h, 7.6, 1.8, 0xd9bd74, 0xab9150, 0xe4dfcf);
      windows(P, -2, 2, v + 0.15, 0, 1, 2.8, 5.4);
      windows(P, u * 0.4, u, v + 0.15, 3, 1, 2, 2);
      windows(P, -u, -u * 0.4, v + 0.15, 3, 1, 2, 2);
      for (let k = -u; k <= u; k += 1.6) seg(P(k, h - 0.4, v + 1.8), P(k * 0.98, h + 2.4, v * 0.68));
      stack(P, u - 1.6, 0, h + 4, h + 11, 0.9, rnd() < 0.5);
    },
    barn(P) {
      const u = 13,
        v = 8.6,
        h = 11;
      shadow(P, u, v, 5);
      box(P, -u, u, -6, h, -v, v, [0xa5563f, 0xb4614a, 0x7f3f2e]);
      planks(P, -u, u, v + 0.1, 0, h, 1.7);
      gable(P, u, v, h, 9.5, 1.6, 0xcdb27c, 0x9c8453, 0x94492f);
      windows(P, -3.6, 3.6, v + 0.2, 0, 1, 7, 8.4);
      const d = [P(-3.5, 0, v + 0.35), P(3.5, 0, v + 0.35), P(3.5, 8.4, v + 0.35), P(-3.5, 8.4, v + 0.35)];
      loop(d);
      for (const [x, y, r] of [
        [19, 5, 4.2],
        [18, -5, 3.6],
      ])
        heap(P, x, y, r, 0xe3cb82, 0xb99d55, 1.5);
    },
    sick(P) {
      const u = 9,
        v = 6.4,
        h = 9;
      shadow(P, u, v, 3);
      box(P, -u, u, -6, h, -v, v, [0xe9ebe4, 0xf2f3ee, 0xc3c8ca]);
      gable(P, u, v, h, 6.6, 1.2, 0xe4e6e0, 0xaab1b6, 0xe9ebe4);
      windows(P, -1.6, 1.6, v + 0.15, 0, 1, 3, 6);
      windows(P, -u, -3, v + 0.15, 3.4, 2, 1.7, 2.6);
      windows(P, 3, u, v + 0.15, 3.4, 2, 1.7, 2.6);
      stack(P, u - 2, -2, h, h + 9, 1);
    },
    slag(P) {
      heap(P, -3, 0, 9, 0x8b8f96, 0x5c626b, 0.8);
      heap(P, 7, 2, 6, 0x8b8f96, 0x5c626b, 0.8);
      for (const v of [-8.5, 8.5]) for (let u = -12; u < 13; u += 4) seg(P(u, 0, v), P(u, 5, v));
      for (const v of [-8.5, 8.5]) for (const h of [2, 4.4]) seg(P(-12, h, v), P(12, h, v));
    },
    cist(P) {
      const ring = (h, r) =>
          Array.from({ length: 12 }, (_, i) => P(Math.cos(i * 0.5236) * r, h, Math.sin(i * 0.5236) * r)),
        a = ring(-4, 7),
        b = ring(6, 7),
        c = ring(6, 5.7),
        w = ring(4.6, 5.7);
      shadow(P, 6, 6, 3);
      for (let i = 0; i < 12; i++) {
        const j = (i + 1) % 12;
        face([a[i], a[j], b[j], b[i]], i < 6 ? 0xdfe4e5 : 0xb4babd);
        face([b[i], b[j], c[j], c[i]], 0xf0f1ea);
        face([c[i], c[j], w[j], w[i]], 0xaab1b6);
        seg(b[i], b[j]);
        seg(c[i], c[j]);
        if (i % 2) seg(a[i], b[i]);
      }
      face(w, 0x4d8aa8);
    },
    gran(P) {
      const u = 11,
        v = 7.4;
      shadow(P, u, v, 6);
      for (const x of [-9, 0, 9])
        for (const y of [-6, 6]) box(P, x - 0.8, x + 0.8, -5, 8, y - 0.8, y + 0.8, [0xc9a978, 0xc9a978, 0xa4875b]);
      box(P, -u, u, 8, 18, -v, v, [0xcfc6b4, 0xe2dccd, 0xb3aa99]);
      planks(P, -u, u, v + 0.1, 8, 18, 1.8);
      windows(P, -2, 2, v + 0.2, 9, 1, 3.4, 6.4);
      gable(P, u, v, 18, 8, 1.8, 0xd9bd74, 0xab9150, 0xcfc6b4);
      for (const k of [-1.2, 1.2]) seg(P(k, 0, v + 5), P(k, 9, v));
      for (let k = 0; k < 6; k++) seg(P(-1.2, k * 1.5, v + 5 - k * 0.83), P(1.2, k * 1.5, v + 5 - k * 0.83));
    },
    /* Highlands: poured in slabs, square to nothing but itself, with slits for windows and snow on top */
    block(P) {
      const u = 8.6,
        v = 6.4,
        h = between(13, 19),
        g = [0xf4f7f8, 0x8d959c, 0x6f7780];
      shadow(P, u, v, 4);
      box(P, -u, u, -10, h, -v, v, g);
      for (let x = -u; x <= u + 0.1; x += u / 2)
        box(P, x - 0.8, x + 0.8, -10, h + 1.6, v, v + 2, [0xf4f7f8, 0xa3abb1, 0x767e87]);
      for (let k = 0; k < 4; k++) {
        const x = -u + (k + 0.5) * (u / 2);
        face(
          [
            P(x - 0.55, 3, v + 0.12),
            P(x + 0.55, 3, v + 0.12),
            P(x + 0.55, h - 2.5, v + 0.12),
            P(x - 0.55, h - 2.5, v + 0.12),
          ],
          INK,
        );
      }
      box(P, -u - 0.8, u + 0.8, h, h + 1.9, -v - 0.8, v + 0.8, [0xfbfdfd, 0xeef3f5, 0xe2e8eb]);
      thin(() => {
        for (let x = -u; x < u; x += 1.3) seg(P(x, h, v + 0.9), P(x, h - between(0.8, 3.4), v + 0.9));
      });
      box(P, -u + 1, -u + 3, h, h + 7, -3, -1, [INK, 0x8d959c, 0x6f7780]);
      if (rnd() < 0.3) smokes.push({ p: P(-u + 2, h + 7, -2), r: 0.9, y: nowYr });
    },
    hall(P) {
      shadow(P, 18, 11, 8);
      const slab = (u0, u1, h0, h1, v0, v1) => {
        box(P, u0, u1, h0, h1, v0, v1, [0xf4f7f8, 0x8d959c, 0x6f7780]);
        box(P, u0 - 0.7, u1 + 0.7, h1, h1 + 1.8, v0 - 0.7, v1 + 0.7, [0xfbfdfd, 0xeef3f5, 0xe2e8eb]);
        for (let x = u0 + 2; x < u1 - 1; x += 3.2)
          face(
            [
              P(x - 0.6, h0 + (h0 < 0 ? 14 : 3), v1 + 0.12),
              P(x + 0.6, h0 + (h0 < 0 ? 14 : 3), v1 + 0.12),
              P(x + 0.6, h1 - 2.4, v1 + 0.12),
              P(x - 0.6, h1 - 2.4, v1 + 0.12),
            ],
            INK,
          );
      };
      slab(-18, 18, -10, 13, -10, 10);
      slab(-13, 9, 13, 25, -9, 6);
      slab(-9, 1, 25, 44, -8, 2);
      face([P(-3, -1, 10.2), P(3, -1, 10.2), P(3, 9, 10.2), P(-3, 9, 10.2)], INK);
      for (const x of [-17, 17]) box(P, x - 1.4, x + 1.4, -10, 17, 10, 13.5, [0xf4f7f8, 0xa3abb1, 0x767e87]);
    },
    /* Midlands: one floor on another, none of them quite over the last */
    tall(P) {
      const n = 3 + ((rnd() * 3) | 0),
        w = [
          [0xcdc8bd, 0xa49e93],
          [0xc3bfb6, 0x99948a],
          [0xd6d0c2, 0xaaa395],
        ][(rnd() * 3) | 0];
      let u = between(5.4, 6.6),
        v = between(4.8, 5.6),
        cx = 0,
        cy = 0,
        h = -9;
      shadow(P, u, v, 6);
      for (let k = 0; k < n; k++) {
        const t = k ? h + 6.2 : 6.4,
          o = k ? 0.5 : 0;
        box(P, cx - u - o, cx + u + o, h, t, cy - v - o, cy + v + o, [w[0], w[0], w[1]]);
        for (let i = 0; i < 4; i++) {
          const x = cx - u + ((i + 0.5) * u) / 2,
            lit = rnd() < 0.24;
          face(
            [
              P(x - 0.8, t - 4.3, cy + v + o + 0.12),
              P(x + 0.8, t - 4.3, cy + v + o + 0.12),
              P(x + 0.8, t - 1.6, cy + v + o + 0.12),
              P(x - 0.8, t - 1.6, cy + v + o + 0.12),
            ],
            lit ? 0xe0763a : INK,
          );
          face(
            [
              P(x + 0.8, t - 4.3, cy - v - o - 0.12),
              P(x - 0.8, t - 4.3, cy - v - o - 0.12),
              P(x - 0.8, t - 1.6, cy - v - o - 0.12),
              P(x + 0.8, t - 1.6, cy - v - o - 0.12),
            ],
            rnd() < 0.2 ? 0xe0763a : INK,
          );
          {
            const z = cy - v + ((i + 0.5) * v) / 2;
            face(
              [
                P(cx - u - o - 0.12, t - 4.3, z + 0.7),
                P(cx - u - o - 0.12, t - 4.3, z - 0.7),
                P(cx - u - o - 0.12, t - 1.6, z - 0.7),
                P(cx - u - o - 0.12, t - 1.6, z + 0.7),
              ],
              INK,
            );
          }
          if (rnd() < 0.5) {
            const z = cy - v + ((i + 0.5) * v) / 2;
            face(
              [
                P(cx + u + o + 0.12, t - 4.3, z - 0.7),
                P(cx + u + o + 0.12, t - 4.3, z + 0.7),
                P(cx + u + o + 0.12, t - 1.6, z + 0.7),
                P(cx + u + o + 0.12, t - 1.6, z - 0.7),
              ],
              INK,
            );
          }
        }
        if (k && rnd() < 0.5) {
          const s = rnd() < 0.5 ? 1 : -1,
            x = cx + s * (u + 2);
          box(P, x - 1.6, x + 1.6, t - 5, t - 0.6, cy - 2, cy + 2.4, [0xb9b3a6, w[0], w[1]]);
        }
        h = t;
        cx += between(-0.8, 0.8);
        cy += between(-0.5, 0.5);
        u *= between(0.94, 1.02);
      }
      const s = [
        P(cx - u - 1, h, cy + v + 1.2),
        P(cx + u + 1, h, cy + v + 1.2),
        P(cx + u + 1, h + 3, cy - v - 1),
        P(cx - u - 1, h + 3, cy - v - 1),
      ];
      face(s, 0xb4aea2);
      loop(s);
      face([P(cx - u, h, cy + v), P(cx - u, h, cy - v), P(cx - u, h + 2.8, cy - v)], w[1]);
      face([P(cx + u, h, cy + v), P(cx + u, h, cy - v), P(cx + u, h + 2.8, cy - v)], w[1]);
      stack(P, cx - u + 1.6, cy - 1, h, h + 8, 0.9, rnd() < 0.4);
      if (rnd() < 0.5) box(P, cx + 1, cx + 4.4, h + 1, h + 5, cy - 2, cy + 1, [0xb4aea2, w[0], w[1]]);
    },
    /* Lowlands: over the water, since it is coming anyway */
    stilt(P) {
      const u = 6.4,
        v = 5;
      for (const x of [-6, 0, 6])
        for (const y of [-5, 5])
          (seg(P(x, -6, y), P(x, 9, y)),
            box(P, x - 0.45, x + 0.45, -6, 9, y - 0.45, y + 0.45, [0xc9a978, 0xc9a978, 0xa4875b], false));
      box(P, -u - 2, u + 2, 9, 10, -v - 1.6, v + 3.4, [0xe2cda3, 0xb39a69, 0xb39a69]);
      const Q2 = (a, b, c) => P(a, b + 10, c);
      box(Q2, -u, u, 0, 6, -v, v, [0xf0ece0, 0xf4f0e4, 0xcfc9b8]);
      gable(Q2, u, v, 6, 6.6, 1.6, 0xd9bd74, 0xab9150, 0xe4dfcf);
      windows(Q2, -1.4, 1.4, v + 0.15, 0, 1, 2.4, 4.6);
      for (const k of [-1, 1]) seg(P(k, 0, v + 9), P(k, 10, v + 3.4));
      for (let k = 0; k < 6; k++) seg(P(-1, k * 1.7, v + 9 - k * 0.95), P(1, k * 1.7, v + 9 - k * 0.95));
      const b = [P(9, 1, 6), P(12, 1.4, 9), P(12.6, 1.4, 14), P(9, 1, 16), P(7.4, 1.4, 12)];
      face(b, 0xcfc6b4);
      loop(b);
    },
    /* Lowlands: round, low, and thatched almost to the grass */
    round(P) {
      const R = 7.2,
        n = 14,
        rg = (h, r) =>
          Array.from({ length: n }, (_, i) => P(Math.cos((i / n) * 6.28319) * r, h, Math.sin((i / n) * 6.28319) * r)),
        lo2 = rg(-3, R),
        hi2 = rg(4.6, R),
        ev = rg(3.4, R + 3),
        t1 = rg(10, R * 0.52),
        top = P(0, 15.4, 0);
      shadow(P, 8, 8, 3);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          lit = i > 1 && i < 9;
        face([lo2[i], lo2[j], hi2[j], hi2[i]], lit ? 0xf4f0e4 : 0xcfc9b8);
        face([ev[i], ev[j], t1[j], t1[i]], lit ? 0xe8dba9 : 0xc9b87c);
        face([t1[i], t1[j], top], lit ? 0xefe4bb : 0xd2c38c);
        seg(ev[i], ev[j]);
        thin(() => {
          for (const f of [0, 0.5]) {
            const a = ev[i].map((v, k) => v + (ev[j][k] - v) * f),
              b = t1[i].map((v, k) => v + (t1[j][k] - v) * f);
            seg(a, b);
          }
          seg(a2(ev[i], ev[j], 0.3, -1.1), a2(ev[i], ev[j], 0.3, 0));
        });
        if (i % 2) seg(t1[i], t1[(i + 2) % n]);
      }
      const d = 0.24,
        D1 = [
          P(Math.sin(-d) * (R + 0.15), -1, Math.cos(d) * (R + 0.15)),
          P(Math.sin(d) * (R + 0.15), -1, Math.cos(d) * (R + 0.15)),
          P(Math.sin(d) * (R + 0.15), 4.2, Math.cos(d) * (R + 0.15)),
          P(Math.sin(-d) * (R + 0.15), 4.2, Math.cos(d) * (R + 0.15)),
        ];
      face(D1, INK);
      for (const a of [-1, 0, 1]) seg(top, P(a * 0.8, 17.6, a * 0.5));
      if (rnd() < 0.5) smokes.push({ p: P(0, 15, 0), r: 0.8, y: nowYr });
    },
    long(P) {
      // a barn with a back like a boat turned over
      const u = 15,
        v = 6.4,
        n = 9,
        arc = Array.from({ length: n }, (_, i) => {
          const a = (i / (n - 1)) * Math.PI;
          return [Math.cos(a) * -v * 1.12, Math.sin(a) * 11.5];
        }),
        sag = (x) => 1 - 0.12 * Math.cos((x / u) * 1.57) + 0.06,
        X = [-u, -u / 2, 0, u / 2, u];
      shadow(P, 15, 8, 4);
      for (let k = 0; k < 4; k++)
        for (let i = 0; i + 1 < n; i++) {
          const q = [
            [X[k], i],
            [X[k + 1], i],
            [X[k + 1], i + 1],
            [X[k], i + 1],
          ].map(([x, j]) => P(x, arc[j][1] * sag(x) - 0.4, arc[j][0]));
          face(q, i > 4 ? 0xe8dba9 : i > 2 ? 0xefe4bb : 0xc9b87c);
          thin(() => {
            for (let f = 0; f < 1; f += 0.2) seg(a2(q[0], q[1], f, 0), a2(q[3], q[2], f, 0));
          });
          if (i === 3 || i === 4) {
          }
        }
      for (const s of [-1, 1]) {
        const e = arc.map(([z, h]) => P(s * u, h * sag(u) - 0.4, z));
        face(e, 0xe4dfcf);
        for (let i = 0; i + 1 < n; i++) seg(e[i], e[i + 1]);
        planks2(P, s * u, v, 10);
      }
      for (const i of [0, n - 1]) seg(P(-u, arc[i][1], arc[i][0]), P(u, arc[i][1], arc[i][0]));
      for (let k = 0; k < 4; k++) seg(P(X[k], 11.5 * sag(X[k]) - 0.3, 0), P(X[k + 1], 11.5 * sag(X[k + 1]) - 0.3, 0));
      face([P(u + 0.15, -1, -2.4), P(u + 0.15, -1, 2.4), P(u + 0.15, 6.4, 2.1), P(u + 0.15, 6.4, -2.1)], INK);
    },
    mine(P) {
      // the hill was cut back to a square face, propped, and a hole driven in
      const nR = 7,
        rim9 = Array.from({ length: nR + 1 }, (_, i) => {
          const t = (i / nR) * 2 - 1;
          return [t * (16 + between(-0.6, 0.6)), 27 - 9 * Math.abs(t) ** 3 + between(-2.6, 2.6), -1 - Math.abs(t) ** 2 * 5 + between(-0.5, 0.5)];
        }),
        back9 = rim9.map(([v, h]) => [v * 1.12, h + between(4, 9), -24]),
        R9 = ([v, h, u]) => P(u, h, v),
        F9 = ([v, , u]) => P(u, -14, v);
      for (let i = 0; i < nR; i++) {
        const a = rim9[i],
          b = rim9[i + 1],
          c = back9[i],
          d = back9[i + 1];
        face([F9(a), F9(b), R9(b), R9(a)], i % 3 === 1 ? 0xc9c7d0 : 0xaeabb8);
        face([R9(a), R9(b), R9(d), R9(c)], i % 2 ? 0x9a97a5 : 0x8b8896);
        seg(R9(a), R9(b));
      }
      for (const i of [0, nR]) {
        face([F9(rim9[i]), R9(rim9[i]), R9(back9[i]), F9(back9[i])], 0x8b8896);
        seg(R9(rim9[i]), F9(rim9[i]));
        seg(R9(rim9[i]), R9(back9[i]));
      }
      for (let k = 0; k < 40; k++) {
        const y = between(-11, 11),
          h = between(3, 21);
        seg(P(-0.8, h, y), P(-0.8, h - between(1, 3.4), y + between(-1.6, 1.6)));
      }
      face([P(-0.6, -4, -6.4), P(-0.6, -4, 6.4), P(-0.6, 13.6, 5.6), P(-0.6, 13.6, -5.6)], BLACK);
      for (const [k, s] of [
        [0, 1],
        [-1, 0.86],
      ]) {
        const f = k * 4;
        for (const y of [-7.2 * s, 5.6 * s])
          box(P, f - 1, f + 1.4, -4, 14 * s, y, y + 1.7, [0xc9a978, 0xa4875b, 0xc0a070]);
        box(P, f - 1.2, f + 1.7, 14 * s, 14 * s + 2.4, -8.8 * s, 8.8 * s, [0xd6b987, 0xa4875b, 0xc0a070]);
      }
      const g = (u) => {
        const [x, , z] = P(u, 0, 0);
        return (ground(x, z) - P.h) / P.big;
      };
      for (const s of [-1.9, 1.9])
        for (let u = -1; u < 14; u += 3) seg(P(u, g(u) + 0.9, s), P(u + 3, g(u + 3) + 0.9, s));
      for (let u = 0; u < 15; u += 2) seg(P(u, g(u) + 0.7, -3), P(u, g(u) + 0.7, 3));
      const c = g(8) + 1.6;
      box(P, 5, 11.4, c, c + 4.2, -2.5, 2.5, [0xb5835a, 0x6f7880, 0x565f68]);
      for (let k = 0; k < 6; k++)
        heap((a, b, d) => P(a, b + c + 3.6, d), 6.2 + (k % 3) * 2, k < 3 ? -1 : 1, 1.3, 0xa8674a, 0x774532);
      for (const [u, y, r] of [
        [4, 14, 5.4],
        [9, 18, 3.6],
        [5, -14, 4.6],
      ]) {
        const [x, , z] = P(u, 0, y);
        heap((a, b, d) => P(a, b + (ground(x, z) - P.h) / P.big, d), u, y, r, 0x9c7467, 0x6f4f47);
      }
    },
  };
  function heap(P, u, v, r, lit, dim, tall = 0.95) {
    const n = 7,
      b = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.283,
          k = r * between(0.85, 1.15);
        return P(u + Math.cos(a) * k, -0.6, v + Math.sin(a) * k);
      }),
      t = P(u, r * tall, v);
    b.forEach((p, i) => {
      const q = b[(i + 1) % n];
      face([p, q, t], i < 3 ? lit : dim);
      seg(p, q);
      if (i % 2) seg(p, t);
    });
  }
  const inPoly = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  };
  /* ================= the canyon at three times: year 1, year 5, year 10 ================= */
  let st = 1;
  const G = [0, 1, 2, 3].map(() => new THREE.Group()),
    ONLY = [0, 1, 2, 3].map(() => new THREE.Group()),
    UNTIL = [0, 1, 2, 3].map(() => new THREE.Group());
  for (const g of [...G, ...ONLY, ...UNTIL]) scene.add(g);
  const layer = (grp, f) => {
    const L = { t: [], c: [], e: [], f: [] },
      was = [tri, col, pen, fine];
    tri = L.t;
    col = L.c;
    pen = L.e;
    fine = L.f;
    f(L);
    [tri, col, pen, fine] = was;
    const geo = (p) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
        return g;
      },
      g = geo(L.t);
    g.setAttribute("color", new THREE.Float32BufferAttribute(paperize(L.c), 3));
    L.g = [g, geo(L.e), geo(L.f)];
    grp.add(
      new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 2,
        }),
      ),
      new THREE.LineSegments(L.g[1], new THREE.LineBasicMaterial({ color: INK })),
      new THREE.LineSegments(L.g[2], fineInk),
    );
    return L;
  };
  const cur = () => [tri.length, pen.length, fine.length];
  const nodes = map.nodes.map(([x, y, h]) => ({
    x,
    y,
    h: h != null ? h + fallAt(x) : ground(x, y),
    up: h != null,
    to: [],
  }));
  map.b.forEach((b) => {
    b.r0 = b.r;
    b.r = 0;
  });
  const rw = river(371),
    WX = beside(371, -27);
  for (const yr of [1, 2, 3]) {
    nowYr = yr;
    const L = layer(G[yr], () => {
      for (const b of map.b) {
        if (b.yr !== yr || (b.k === "shack" && Math.hypot(b.x - WX[0], b.y - WX[1]) < 27)) continue;
        const big = b.k === "mine" ? 1.4 : 1,
          h = b.k === "mine" ? ground(b.x + Math.cos(b.a) * 9, b.y + Math.sin(b.a) * 9) : ground(b.x, b.y),
          P1 = place(b.x, b.y, b.a + (b.k === "mine" ? 0 : Math.PI), h),
          P = (u, k, v) => P1(u * big, k * big, v * big);
        P.h = h;
        P.big = big;
        const a = cur();
        if (/shack|tall|barrack|stilt/.test(b.k)) {
          const u = { shack: 4.2, tall: 5.4, barrack: 16 }[b.k],
            v = { shack: 3.4, tall: 4.6, barrack: 6 }[b.k];
          for (const [x, y] of [
            [-u, -v],
            [u, -v],
            [u, v],
            [-u, v],
          ]) {
            const q = P(x, 0, y),
              g = ground(q[0], q[2]);
            if (g < h - 6)
              box((c, k, d) => P(x + c, k, y + d), -0.5, 0.5, g - h - 1, -5, -0.5, 0.5, [0xc9a978, 0xc9a978, 0xa4875b]);
          }
        }
        make[b.k](P);
        b.r = [a, cur()];
      }
      for (const [x, y] of map.bridges)
        if (y === yr) {
          const r = river(x),
            L2 = r.w / 2 + 9,
            h = Math.max(ground(...beside(x, L2)), ground(...beside(x, -L2))) + 1.6,
            P = place(x, r.y, r.a, h);
          box(P, -4.4, 4.4, 0, 1.6, -L2, L2, [0xe2cda3, 0xb39a69, 0xb39a69]);
          thin(() => {
            for (let v = -L2; v <= L2; v += 2.2) seg(P(-4.4, 1.7, v), P(4.4, 1.7, v));
          });
          for (const s of [-4.4, 4.4]) {
            seg(P(s, 6, -L2), P(s, 6, L2));
            for (let v = -L2; v <= L2 + 0.1; v += L2 / 3) seg(P(s, -14, v), P(s, 6, v));
          }
        }
      // logs over the slow water, no rail and no hurry
      for (const [, y, i, j] of map.logs)
        if (y === yr) {
          const a = nodes[i],
            b = nodes[j],
            L2 = Math.hypot(b.x - a.x, b.y - a.y),
            P = place(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), 0);
          for (let k = 0; k < 4; k++) {
            const c = (k + 0.5) * (L2 / 4);
            for (const s of [-2, 0, 2])
              heap(
                (u, h, v) => P(u, ground(...((q) => [q[0], q[2]])(P(c, 0, s))) - 3 + h, v),
                c,
                s,
                2.4,
                0xc3c8ca,
                0x868f95,
                1.3,
              );
          }
          for (const s of [-1.7, 0, 1.7]) {
            const h = (a.h + b.h) / 2 - 1;
            box(P, 0, L2, h - 1.3, h, s - 0.7, s + 0.7, [0xecd9b0, 0xd9bf8c, 0xa98a5c]);
          }
          a.h = b.h = (a.h + b.h) / 2 - 1;
        }
      if (yr === 1) {
        thin(() => {
          for (const [x, y] of map.reeds)
            for (let k = 0; k < 3; k++) {
              const a = between(-2.5, 2.5),
                b = between(-2.5, 2.5),
                h = ground(x + a, y + b);
              seg([x + a, h, y + b], [x + a + between(-0.9, 0.9), h + between(5, 10), y + b]);
            }
        });
        for (const [i, j] of map.stairs) {
          const a = nodes[i],
            b = nodes[j],
            L2 = Math.hypot(b.x - a.x, b.y - a.y),
            P = place(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), 0),
            at = (t) => a.h + (b.h - a.h) * t;
          for (const s of [-2.6, 2.6]) {
            const w = [P(0, at(0) - 1.4, s), P(L2, at(1) - 1.4, s), P(L2, at(1), s), P(0, at(0), s)];
            face(w, 0xa4875b);
            loop(w);
            seg(P(0, at(0) + 4.4, s), P(L2, at(1) + 4.4, s));
            for (let u = 0; u <= L2; u += 6) {
              const h = at(u / L2),
                [x, , z] = P(u, 0, s);
              seg(P(u, h, s), P(u, h + 4.4, s));
              seg(P(u, h, s), P(u, Math.min(h, ground(x, z)), s));
            }
          }
          face(
            [P(0, at(0) - 0.3, -2.6), P(L2, at(1) - 0.3, -2.6), P(L2, at(1) - 0.3, 2.6), P(0, at(0) - 0.3, 2.6)],
            0xdcc498,
          );
          thin(() => {
            for (let u = 0; u < L2; u += 1.7) seg(P(u, at(u / L2), -2.6), P(u, at(u / L2), 2.6));
          });
        }
      }
      // haystacks, and a pole with a bucket on the end of it over every hamlet's well
      for (const b of map.b)
        if (b.k === "long" && b.yr === yr) {
          let k = 0;
          for (let t = 0; t < 60 && k < 4; t++) {
            const a = rnd() * 6.28,
              d = between(24, 50),
              x = b.x + Math.cos(a) * d,
              y = b.y + Math.sin(a) * d;
            if (
              map.b.some((q) => Math.hypot(q.x - x, q.y - y) < q.r0 + 6) ||
              map.f.some((f) => inPoly(f.poly, x, y)) ||
              Math.abs(river(x).y - y) < 30 ||
              y < 14 ||
              y > 706 ||
              x > 1330
            )
              continue;
            const h = ground(x, y),
              r = between(3.4, 5);
            if (k++ === 3) {
              const p = [x, h, y];
              heap(place(x, y, 0, h), 0, 0, 2.4, 0xc3c8ca, 0x868f95, 0.9);
              seg([x + 7, h, y], [x + 7, h + 12, y]);
              seg([x + 13, h + 8, y], [x, h + 15, y]);
              seg([x, h + 15, y], [x, h + 3, y]);
            } else {
              heap(place(x, y, 0, h), 0, 0, r, 0xe8dba9, 0xc9b87c, 1.7);
              seg([x, h + r * 1.6, y], [x, h + r * 1.7 + 3, y]);
            }
          }
        }
      // what the works throw in the river, and washing hung between the tenements
      for (const b of map.b)
        if (b.yr === yr && /smelt|works|forge/.test(b.k)) {
          const r = river(b.x),
            n = b.y > r.y ? 1 : -1,
            P = place(b.x, r.y, r.a + 1e-6, 0),
            g = (v) => {
              const [x, , y] = P(6, 0, v);
              return ground(x, y);
            },
            v0 = n * (Math.abs(b.y - r.y) - 9),
            v1 = n * (r.w / 2 - 1);
          for (let k = 0; k < 6; k++) {
            const a = v0 + ((v1 - v0) * k) / 6,
              c = v0 + ((v1 - v0) * (k + 1)) / 6;
            const q = [P(4.6, g(a) + 0.9, a), P(7.4, g(a) + 0.9, a), P(7.4, g(c) + 0.9, c), P(4.6, g(c) + 0.9, c)];
            face(q, 0x8a8371);
            seg(q[0], q[3]);
            seg(q[1], q[2]);
          }
        }
      const T3 = map.b.filter((b) => b.k === "tall" && b.yr <= yr);
      for (let i = 0; i < T3.length; i++)
        for (let j = 0; j < i; j++) {
          const a = T3[i],
            b = T3[j],
            d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 34 || Math.max(a.yr, b.yr) !== yr) continue;
          const h = Math.min(ground(a.x, a.y), ground(b.x, b.y)) + between(12, 17),
            q = (t) => [a.x + (b.x - a.x) * t, h - Math.sin(t * Math.PI) * 1.8, a.y + (b.y - a.y) * t];
          for (let k = 2; k < 8; k++) seg(q(k / 10), q((k + 1) / 10));
          for (let k = 3; k < 8; k++)
            if (rnd() < 0.75) {
              const c = q(k / 10),
                e = q(k / 10 + 0.055),
                l = between(1.8, 3);
              const w = [c, e, [e[0], e[1] - l, e[2]], [c[0], c[1] - l, c[2]]];
              face(w, 0xf4f0e4);
              loop(w);
            }
        }
      if (yr === 3)
        for (let k = 0; k < 60; k++) {
          const x = between(380, 730),
            s = rnd() < 0.5 ? 1 : -1,
            [X, Y] = beside(x, s * between(24, 90));
          if (ground(X, Y) < map.mid + 14)
            heap(place(X, Y, 0, ground(X, Y)), 0, 0, between(1.2, 2.8), 0x767e87, 0x4b535c, 0.6);
        }
    });
    for (const b of map.b) if (b.r && b.yr === yr) b.L = L;
  }
  const fell = (b) => {
    b.r[0].forEach((a, k) => {
      const p = b.L.g[k].attributes.position;
      p.array.fill(0, a, b.r[1][k]);
      p.needsUpdate = true;
    });
  }; // pull one building out of the ones drawn together

  /* the dam: logs, then a crib of timber and rubble, then stone. Never more than the lip of the falls needs */
  const TOPS = [0, map.high + 1.5, map.high + 6.5, map.high + 14];
  for (const s3 of [1, 2, 3])
    layer(ONLY[s3], () => {
      const r = river(336),
        P = place(336, r.y, r.a, 0),
        PF = P,
        top = TOPS[s3],
        lo = map.high - 16,
        st2 = [0xf0f3f2, 0xd9e0e1, 0xb9c2c6],
        w = [5, 7, 9][s3 - 1];
      if (s3 === 1) {
        box(P, -4, 1.5, lo, top - 1.2, -22, 22, [0xd9bf8c, 0xb99b6a, 0xa98a5c]);
        for (let k = 0; k < 3; k++)
          for (const e of [-1, 1])
            box(
              P,
              -4.6 + k * 2.7,
              -1.9 + k * 2.7,
              top - 3.4 - k * 2.4,
              top - 0.4 - k * 2.4,
              e < 0 ? -26 - (k % 2) * 3 : 5.6,
              e < 0 ? -5.6 : 26 + ((k + 1) % 2) * 3,
              [0xecd9b0, 0xd9bf8c, 0xc9a978],
            );
        for (const v of [-13, 13])
          for (const u of [-2, 5])
            box(P, u - 0.7, u + 0.7, lo, top + 3, v - 0.7, v + 0.7, [0xecd9b0, 0xd9bf8c, 0xa98a5c]);
        for (const v of [-27, -20, 20, 28]) heap((a, b, c) => P(a, b + top - 8, c), 6, v, 4.6, 0xc3c8ca, 0x868f95, 0.8);
      }
      if (s3 === 2) {
        box(P, -5, 5, lo, top, -34, 34, [0xe2cda3, 0xcfb98e, 0xa98a5c]);
        for (let v = -34; v <= 34; v += 6.8)
          if (Math.abs(v) > 8) box(P, 5, 6.4, lo, top + 1.4, v - 0.9, v + 0.9, [0xecd9b0, 0xd9bf8c, 0xa98a5c]);
        for (let h = lo + 4; h < top; h += 4) {
          seg(P(5.1, h, -34), P(5.1, h, 34));
        }
        thin(() => {
          for (let k = 0; k < 120; k++) {
            const v = between(-33, 33),
              h = between(lo, top - 1);
            seg(P(5.1, h, v), P(5.1, h + between(-1, 1), v + between(0.8, 2)));
          }
        });
        for (let v = -34; v <= 34; v += 8.5) seg(P(5, top, v), P(5, top + 4, v));
        seg(P(5, top + 4, -34), P(5, top + 4, 34));
      }
      if (s3 === 3) {
        const F2 = (h) => 6 + (top - h) * 0.12;
        const q = (h, v) => P(F2(h), h, v);
        face([P(-6, top, -42), P(6, top, -42), P(6, top, 42), P(-6, top, 42)], st2[0]);
        face([q(top, -42), q(top, 42), q(lo, 42), q(lo, -42)], st2[1]);
        face([P(-6, top, -42), P(-6, top, 42), P(-6, lo, 42), P(-6, lo, -42)], st2[2]);
        loop([P(-6, top, -42), P(6, top, -42), P(6, top, 42), P(-6, top, 42)]);
        for (let h = lo + 5, n = 0; h < top - 1; h += 4.6, n++) {
          seg(P(F2(h) + 0.2, h, -42), P(F2(h) + 0.2, h, 42));
          for (let v = -42 + (n % 2) * 5; v < 42; v += 10)
            seg(P(F2(h) + 0.2, h, v), P(F2(h + 4.6) + 0.2, Math.min(top, h + 4.6), v));
        }
        for (const v of [-34, -19, 19, 34]) box(P, 5, 11, lo, top - 4, v - 2.4, v + 2.4, st2);
        for (const u of [-5.6, 5.6]) {
          seg(P(u, top + 4, -42), P(u, top + 4, 42));
          for (let v = -42; v <= 42; v += 7) seg(P(u, top, v), P(u, top + 4, v));
        }
        for (const s of [-1, 1]) box(P, -7, 7, top, top + 8, s * 11 - 2, s * 11 + 2, st2);
        box(P, -4, 4, top + 5, top + 7.4, -9, 9, [0xb5705a, 0x8a5343, 0x8a5343]);
      }
      // the falls: down the bare rock, in one piece
      const first = top - [0.9, 3, 5][s3 - 1],
        U0 = s3 === 3 ? 6.9 : s3 === 2 ? 6.7 : 3.4,
        raw = [];
      for (let u = U0; u <= 28; u += 0.8) {
        let h = -99;
        for (const v of [-w, -w / 2, 0, w / 2, w]) {
          const [x, , y] = PF(u, 0, v);
          h = Math.max(h, ground(x, y));
        }
        raw.push([
          u,
          Math.min(
            first,
            Math.max(h + 1.1, map.mid - 5, s3 === 3 && u < 11 ? Math.max(lo - 1, top - (u - 6.35) / 0.12) : -99),
          ),
        ]);
      }
      raw[0][1] = first;
      for (let k = 1; k < raw.length; k++) raw[k][1] = Math.min(raw[k][1], raw[k - 1][1]);
      for (let n = 0; n < 3; n++)
        for (let k = raw.length - 2; k > 0; k--)
          raw[k][1] = Math.max(raw[k][1], (raw[k - 1][1] + raw[k][1] * 2 + raw[k + 1][1]) / 4);
      const wide = (k) => w * (1 + 0.16 * (k / raw.length) ** 2),
        at9 = (k, f, up) => PF(raw[k][0], raw[k][1] + up, f * wide(k)),
        N9 = raw.length - 1;
      for (let k = 0; k < N9; k++) {
        face([at9(k, -1, 0), at9(k, 1, 0), at9(k + 1, 1, 0), at9(k + 1, -1, 0)], 0x4d8aa8);
        for (const e of [-1, 1]) seg(at9(k, e, 0.1), at9(k + 1, e, 0.1));
      }
      {
        const q = [P(-7, first + 0.3, -w), P(-7, first + 0.3, w), at9(0, 1, 0), at9(0, -1, 0)];
        face(q, 0x4d8aa8);
        seg(q[0], q[3]);
        seg(q[1], q[2]);
      }
      for (let m = 0; m < 7; m++) {
        const f0 = -0.84 + m * 0.28 + between(-0.05, 0.05),
          th = between(0.02, 0.055);
        let k = (rnd() * 5) | 0;
        while (k < N9 - 2) {
          const n = 7 + ((rnd() * 13) | 0),
            e = Math.min(N9, k + n);
          for (let q = k; q < e; q++) {
            const a = th * Math.sin(((q - k) / (e - k)) * Math.PI) + 0.004,
              b = th * Math.sin(((q + 1 - k) / (e - k)) * Math.PI) + 0.004;
            face(
              [at9(q, f0 - a, 0.35), at9(q, f0 + a, 0.35), at9(q + 1, f0 + b, 0.35), at9(q + 1, f0 - b, 0.35)],
              0xfbfdfd,
            );
          }
          k = e + 2 + ((rnd() * 5) | 0);
        }
      }
      for (let k = 0; k < 9; k++) {
        const v = (k - 4) * w * 0.3,
          c = PF(27 + between(-2, 3), map.mid - 5, v);
        heap((a, b, d) => [c[0] + a, c[1] + b, c[2] + d], 0, 0, between(2, 3.4), 0xfbfdfd, 0xe2e8eb, 0.9);
      }
    });
  /* a wheel at the foot of the falls, fed by a flume off the rock */
  const wheel = new THREE.Group();
  layer(new THREE.Group(), () => {
    const P = place(335, river(335).y, river(335).a, 0),
      g0 = map.mid - 1,
      V = -27,
      HH = g0 + 17,
      R = 17,
      wood = [0xe6cfa3, 0xd9bf8c, 0xa98a5c];
    for (const u of [30, 42]) {
      for (const k of [-1, 1]) {
        const q = [P(u, g0 - 3, V + k * 11), P(u, HH + 2, V + k), P(u, HH + 2, V - k), P(u, g0 - 3, V + k * 8.4)];
        face(q, 0xd9bf8c);
        loop(q);
      }
      box(P, u - 1, u + 1, HH - 2, HH + 2.4, V - 2.4, V + 2.4, wood);
    }
    const a = [11, map.high - 17, -7],
      b = [36, HH + R + 3, V + 5],
      mix = (t) => a.map((x, i) => x + (b[i] - x) * t),
      dx = b[0] - a[0],
      dv = b[2] - a[2],
      l = Math.hypot(dx, dv),
      nx = (-dv / l) * 2.6,
      nv = (dx / l) * 2.6;
    const e = (t, s, h) => {
      const [u, y, v] = mix(t);
      return P(u + nx * s, y + h, v + nv * s);
    };
    face([e(0, -1, 0.8), e(1, -1, 0.8), e(1, 1, 0.8), e(0, 1, 0.8)], 0x4d8aa8);
    for (const s of [-1, 1]) {
      const q = [e(0, s, -1), e(1, s, -1), e(1, s, 2.4), e(0, s, 2.4)];
      face(q, 0xe6cfa3);
      loop(q);
    }
    for (const t of [0.35, 0.7, 0.98])
      for (const s of [-1, 1]) {
        const p = e(t, s, -1);
        seg(p, [p[0], ground(p[0], p[2]), p[2]]);
      }
    const f = [
      P(33, b[1] + 0.8, V + 5),
      P(39, b[1] + 0.8, V + 5),
      P(39, HH + R * 0.7, V + 11),
      P(33, HH + R * 0.7, V + 11),
    ];
    face(f, 0x4d8aa8);
    loop(f);
    box(P, 44, 54, g0 - 4, g0 + 12, V - 7, V + 7, [0xcfc8b9, 0xddd6c7, 0xa39c8d]);
    {
      const Q2 = (u, h, v) => P(49 + v, g0 + h, V + u);
      gable(Q2, 7, 5, 12, 6, 1.2, 0xc4c9c9, 0x9aa2a7, 0xddd6c7);
    }
    const spin = kit(() => {
      const n = 18,
        W2 = 3.6,
        q = (i, rr, u) => [u, Math.cos((i / n) * 6.28319) * rr, Math.sin((i / n) * 6.28319) * rr];
      for (let i = 0; i < n; i++) {
        for (const u of [-W2, W2]) {
          face([q(i, R, u), q(i + 1, R, u), q(i + 1, R - 3, u), q(i, R - 3, u)], 0xe6cfa3);
          seg(q(i, R, u), q(i + 1, R, u));
          seg(q(i, R - 3, u), q(i + 1, R - 3, u));
        }
        const b2 = [q(i, R, -W2), q(i, R, W2), q(i + 0.45, R - 3.4, W2), q(i + 0.45, R - 3.4, -W2)];
        face(b2, 0xc9a978);
        loop(b2);
      }
      for (let i = 0; i < 8; i++)
        for (const u of [-W2, W2]) {
          const t = (i / 8) * 6.28319,
            c = Math.cos(t),
            d = Math.sin(t),
            z = [
              [u, c * 1.5 - d * 0.7, d * 1.5 + c * 0.7],
              [u, c * 1.5 + d * 0.7, d * 1.5 - c * 0.7],
              [u, c * (R - 3) + d * 0.7, d * (R - 3) - c * 0.7],
              [u, c * (R - 3) - d * 0.7, d * (R - 3) + c * 0.7],
            ];
          face(z, 0xd9bf8c);
          loop(z);
        }
    });
    wheel.position.set(...P(36, HH, V));
    wheel.rotation.y = -river(335).a;
    wheel.add(spin);
    wheel.userData.spin = spin;
  });
  /*  */ /* stock lies about in the open, where it can be counted */
  const logs = (x, y, a, n) => {
    const P = place(x, y, a, ground(x, y));
    let row = 6,
      k = 0,
      h = 0;
    while (k < n && row > 0) {
      for (let i = 0; i < row && k < n; i++, k++) {
        const v = (i - (row - 1) / 2) * 2.5;
        box(P, -9, 9, h, h + 2.2, v - 1.1, v + 1.1, [0xd9bf8c, 0xc9a978, 0xecd9b0]);
      }
      row--;
      h += 2.2;
    }
  };
  /* ---- ink style: trees and crops as the signs a mapmaker draws, cut out and stood on the sheet ---- */
  let SIGNS;
  const turn = []; // everything that faces the reader
  {
    const sign = (w, h, draw) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d");
      x.lineCap = x.lineJoin = "round";
      x.strokeStyle = x.fillStyle = "#1b2432";
      draw(x, w, h);
      const d = x.getImageData(0, 0, w, h),
        D2 = d.data;
      for (let i = 0; i < D2.length; i += 4)
        if (!D2[i + 3]) {
          D2[i] = 27;
          D2[i + 1] = 36;
          D2[i + 2] = 50;
        }
      x.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const paper = "#f6f6f0";
    const leafy = () =>
      sign(256, 320, (x) => {
        // a scalloped crown, shaded on the right
        x.lineWidth = 11;
        x.beginPath();
        x.moveTo(122, 312);
        x.quadraticCurveTo(126, 250, 118, 200);
        x.moveTo(138, 312);
        x.quadraticCurveTo(134, 250, 142, 200);
        x.stroke();
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(98, 313);
        x.lineTo(164, 313);
        x.stroke();
        const n = 11,
          P = Array.from({ length: n }, (_, i) => {
            const a = (i / n) * 6.283 + rnd() * 0.2,
              k = between(0.88, 1.06);
            return [128 + Math.cos(a) * 92 * k, 122 + Math.sin(a) * 88 * k];
          });
        const crown = () => {
          x.beginPath();
          P.forEach(([a, b], i) => {
            const [c, d] = P[(i + 1) % n],
              mx = (a + c) / 2,
              my = (b + d) / 2;
            if (!i) x.moveTo(a, b);
            x.quadraticCurveTo(mx + (mx - 128) * 0.42, my + (my - 122) * 0.42, c, d);
          });
          x.closePath();
        };
        crown();
        x.fillStyle = paper;
        x.fill();
        x.save();
        crown();
        x.clip();
        x.lineWidth = 6;
        for (let k = 0; k < 17; k++) {
          const y = 26 + k * 12.5,
            e = Math.sqrt(Math.max(0, 1 - ((y - 122) / 104) ** 2));
          x.beginPath();
          x.moveTo(128 + e * between(28, 52), y);
          x.lineTo(250, y + 13);
          x.stroke();
        }
        x.lineWidth = 7;
        for (const [a, b] of [
          [84, 92],
          [104, 150],
          [140, 74],
          [72, 134],
        ]) {
          x.beginPath();
          x.arc(a, b, between(13, 18), 0.3, 2.7);
          x.stroke();
        }
        x.restore();
        crown();
        x.lineWidth = 11;
        x.stroke();
      });
    const piny = () =>
      sign(192, 320, (x) => {
        x.lineWidth = 12;
        x.beginPath();
        x.moveTo(96, 314);
        x.lineTo(96, 250);
        x.stroke();
        const L = [[96, 10]],
          R = [];
        for (let k = 1; k <= 5; k++) {
          const w = 16 + k * 13.5,
            y = 12 + k * 50;
          L.push([96 - w, y + between(-4, 4)]);
          if (k < 5) L.push([96 - w * 0.48, y - 7]);
          R.unshift([96 + w, y + between(-4, 4)]);
          if (k < 5) R.unshift([96 + w * 0.48, y - 7]);
        }
        const path = () => {
          x.beginPath();
          [...L, ...R.sort((a, b) => b[1] - a[1])].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
          x.closePath();
        };
        path();
        x.fillStyle = paper;
        x.fill();
        x.save();
        path();
        x.clip();
        x.lineWidth = 6;
        for (let y = 24; y < 280; y += 12) {
          x.beginPath();
          x.moveTo(100 + between(0, 5), y);
          x.lineTo(190, y + 26);
          x.stroke();
        }
        x.restore();
        path();
        x.lineWidth = 10;
        x.stroke();
      });
    const wheat = () =>
      sign(96, 128, (x) => {
        x.lineWidth = 5;
        x.beginPath();
        x.moveTo(48, 126);
        x.quadraticCurveTo(50, 70, 48, 10);
        x.stroke();
        x.lineWidth = 5.5;
        for (let y = 20; y < 74; y += 17) {
          x.beginPath();
          x.moveTo(22, y);
          x.lineTo(48, y + 18);
          x.lineTo(74, y);
          x.stroke();
        }
      });
    const greens = () =>
      sign(128, 96, (x) => {
        x.lineWidth = 9;
        x.fillStyle = paper;
        x.beginPath();
        x.moveTo(12, 90);
        x.bezierCurveTo(0, 40, 34, 18, 50, 38);
        x.bezierCurveTo(56, 4, 94, 8, 88, 40);
        x.bezierCurveTo(118, 28, 124, 70, 114, 90);
        x.closePath();
        x.fill();
        x.stroke();
        x.lineWidth = 6;
        x.beginPath();
        x.moveTo(64, 88);
        x.lineTo(66, 48);
        x.moveTo(64, 74);
        x.lineTo(42, 58);
        x.moveTo(64, 74);
        x.lineTo(90, 58);
        x.stroke();
      });
    const crisp = (m) => {
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <alphatest_fragment>",
          "diffuseColor.a = clamp((diffuseColor.a - .30) / max(fwidth(diffuseColor.a), .06) + .5, 0., 1.); if (diffuseColor.a < .04) discard;",
        );
      };
      return m;
    };
    const stand = (tex2, spots, w, h, vary, into) => {
      const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
        m = new THREE.InstancedMesh(
          g,
          crisp(
            new THREE.MeshBasicMaterial({ map: tex2, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide }),
          ),
          spots.length,
        );
      m.frustumCulled = false;
      (into || inInk).add(m);
      const q9 = { m, at: spots.map(([a, b]) => [a, ground(a, b) - 0.3, b, 1 + between(-vary, vary)]) };
      turn.push(q9);
      return q9;
    };
    const bare = () =>
      sign(160, 320, (x) => {
        x.lineWidth = 11;
        x.beginPath();
        x.moveTo(80, 316);
        x.lineTo(80, 16);
        x.stroke();
        for (let y = 60, k = 0; y < 270; y += 24, k++) {
          const l = 18 + k * 5.5,
            s = k % 2 ? 1 : -1;
          x.lineWidth = 6;
          x.beginPath();
          x.moveTo(80, y);
          x.lineTo(80 + s * l, y + 12);
          x.moveTo(80 + s * l * 0.6, y + 7);
          x.lineTo(80 + s * l * 0.8, y - 6);
          x.stroke();
          x.strokeStyle = "#f6f6f0";
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(80 + s * 6, y - 5);
          x.lineTo(80 + s * l, y + 5);
          x.stroke();
          x.strokeStyle = "#1b2432";
        }
      });
    SIGNS = { stand, leafy, piny, wheat };
    for (const u of [1, 2, 3]) {
      const l = [[], [], [], [], [], []];
      map.trees.forEach((t, i) => t[3] === u && l[t[2] === 2 ? 5 : t[2] ? 3 + (i % 2) : i % 3].push(t));
      l.forEach(
        (q, i) =>
          q.length &&
          stand(
            i < 3 ? leafy() : i < 5 ? piny() : bare(),
            q,
            i < 3 ? 17 : i < 5 ? 13.5 : 9,
            i < 3 ? 21.2 : i < 5 ? 22.5 : 20,
            0.18,
            UNTIL[u],
          ),
      );
    }
    const bush = () =>
      sign(128, 96, (x) => {
        x.lineWidth = 9;
        x.fillStyle = "#e3e8d6";
        x.beginPath();
        x.moveTo(8, 92);
        x.bezierCurveTo(-4, 58, 22, 40, 34, 48);
        x.bezierCurveTo(38, 12, 84, 10, 88, 44);
        x.bezierCurveTo(112, 36, 132, 66, 118, 92);
        x.closePath();
        x.fill();
        x.stroke();
        x.lineWidth = 5;
        for (const [a, b] of [
          [74, 62],
          [88, 72],
          [98, 82],
          [60, 78],
        ]) {
          x.beginPath();
          x.moveTo(a, b);
          x.lineTo(a + 14, b + 7);
          x.stroke();
        }
      });
    for (const yr of [1, 2, 3]) {
      const w = [],
        c = [],
        o = [],
        b = [];
      for (const f of map.f) {
        if (f.yr !== yr) continue;
        (f.k === "wheat" ? w : f.k === "green" ? c : o).push(...f.c);
        const P = f.poly,
          n = P.length,
          gap = (f.x | 0) % n;
        for (let i = 0; i < n; i++) {
          if (i === gap) continue;
          const [a, d] = P[i],
            [e, g] = P[(i + 1) % n],
            L = Math.hypot(e - a, g - d);
          for (let t = 0; t < L; t += 6.2) b.push([a + ((e - a) * t) / L, d + ((g - d) * t) / L]);
        }
      }
      if (w.length) stand(wheat(), w, 5.4, 8, 0.16, G[yr]);
      if (c.length) stand(greens(), c, 6.6, 5, 0.14, G[yr]);
      if (o.length) stand(leafy(), o, 11, 13, 0.1, G[yr]);
      if (b.length) stand(bush(), b, 9, 7, 0.24, G[yr]);
    }
  }

  /* ---- lettering, laid on the ground and turned to the reader ---- */
  const letters = [];
  const letter = (text, x, y, size, o = {}) => {
    const c = document.createElement("canvas"),
      X = c.getContext("2d"),
      px = 84,
      font = `${o.up ? "" : "italic "}${px}px 'IM Fell English',Georgia,serif`;
    X.font = font;
    if ("letterSpacing" in X) X.letterSpacing = `${(o.gap || 0) * px}px`;
    const lines = text.split("|"),
      w = Math.max(...lines.map((l) => X.measureText(l).width)) + 50;
    c.width = Math.ceil(w);
    c.height = px * 1.12 * lines.length + 26;
    X.font = font;
    if ("letterSpacing" in X) X.letterSpacing = `${(o.gap || 0) * px}px`;
    X.textAlign = "center";
    X.textBaseline = "middle";
    X.lineJoin = "round";
    lines.forEach((l, i) => {
      const yy2 = 13 + px * 1.12 * (i + 0.5),
        xx2 = c.width / 2 + ((o.gap || 0) * px) / 2;
      X.strokeStyle = o.on || "rgba(238,240,233,.92)";
      X.lineWidth = 16;
      X.strokeText(l, xx2, yy2);
      X.fillStyle = o.ink || "#1b2432";
      X.fillText(l, xx2, yy2);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const k = size / px,
      W2 = c.width * k,
      H2 = c.height * k,
      g = new THREE.PlaneGeometry(1, 1, Math.max(4, Math.ceil(W2 / 8)), 4),
      uv = g.attributes.uv,
      m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -6,
        }),
      );
    m.frustumCulled = false;
    m.renderOrder = 1;
    gone.add(m);
    letters.push((a) => {
      const p = g.attributes.position,
        ca = Math.cos(a),
        sa = Math.sin(a);
      for (let i = 0; i < p.count; i++) {
        const u = (uv.getX(i) - 0.5) * W2,
          v = (0.5 - uv.getY(i)) * H2,
          X1 = x + ca * u - sa * v,
          Y1 = y + sa * u + ca * v;
        p.setXYZ(i, X1, ground(Math.max(1, Math.min(W - 1, X1)), Math.max(1, Math.min(D - 1, Y1))) + 0.9, Y1);
      }
      p.needsUpdate = true;
    });
  };
  let faced = 9,
    tilted = 9,
    lettered = 9;
  const face2 = () => {
    // signs turn with the reader; lettering turns a quarter at a time
    const dx = cam.position.x - orbit.target.x,
      dz = cam.position.z - orbit.target.z,
      az = Math.atan2(dx, dz),
      el = Math.atan2(cam.position.y - orbit.target.y, Math.hypot(dx, dz));
    if (Math.abs(az - faced) > 0.02 || Math.abs(el - tilted) > 0.03) {
      faced = az;
      tilted = el;
      Q.setFromEuler(new THREE.Euler(-el * 0.55, az, 0, "YXZ"));
      for (const { m, at } of turn) {
        at.forEach(([a, b, c, s], i) => m.setMatrixAt(i, M.compose(mid.set(a, b, c), Q, sc.set(s, s, s))));
        m.instanceMatrix.needsUpdate = true;
      }
    }
    const q4 = Math.round(az / (Math.PI / 4)) * (Math.PI / 4);
    if (q4 !== lettered && !fly) {
      lettered = q4;
      letters.forEach((f) => f(-q4));
    }
  };

  /* ---- smoke, straight up: there is no wind down here ---- */
  const dirtU = { value: 0 },
    timeU = { value: 0 };
  const grime = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDirt = dirtU;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 gP;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ngP = position;");
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uDirt; varying vec3 gP; float g2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }",
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      { float c = smoothstep(345., 390., gP.x) * (1. - smoothstep(725., 760., gP.x)) * uDirt, k = floor((gP.x + gP.z) * .9), run = g2(vec2(k, floor(gP.x * .04))), drip = step(.45, run) * step(fract(gP.y * .045 + run), .62);
        diffuseColor.rgb *= 1. - c * (.30 + .20 * drip * (1. - smoothstep(.12, .4, fwidth(gP.x)))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1., .93, .80), c * .8); }`,
        );
    };
  };
  for (const g of [...G, ...ONLY, ...UNTIL])
    g.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh && o.material.vertexColors && !o.material.map) grime(o.material);
    });
  /* smoke is drawn like everything else: hatched. The worse the fires, the blacker the hatching */
  const inkSmoke = new THREE.ShaderMaterial({
    uniforms: { uDirt: dirtU, uPx: { value: gl.getPixelRatio() } },
    vertexShader:
      "attribute float soot; varying vec3 n; varying float s; varying float y0; void main() { s = soot; mat4 m = modelViewMatrix * instanceMatrix; n = normalize(mat3(m) * normal); vec4 q = instanceMatrix * vec4(position, 1.); y0 = q.y; gl_Position = projectionMatrix * modelViewMatrix * q; }",
    fragmentShader: `uniform float uDirt, uPx; varying vec3 n; varying float s, y0; void main() { float d = s * uDirt, l = dot(normalize(n), normalize(vec3(-.5, .75, .45))) * .5 + .5; vec2 f = gl_FragCoord.xy / uPx;
      vec3 c = mix(vec3(.955, .96, .935), mix(vec3(.30, .30, .315), vec3(.56, .55, .54), l), smoothstep(.05, .85, d)); float a = abs(fract((f.x + f.y) / 5.) - .5) * 2., b = abs(fract((f.x - f.y) / 5.) - .5) * 2.;
      c = mix(c, vec3(.106, .141, .196), step(1. - (.62 - l) * 1.5 * (.35 + d), a) * step(l, .62)); c = mix(c, vec3(.08, .1, .14), step(1. - (.85 - l) * 1.1 * d, b) * step(.3, d)); gl_FragColor = vec4(c, 1.); }`,
  });
  const SMAX = 64,
    PUFF = 9,
    puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), inkSmoke, SMAX * PUFF),
    puffo = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
      SMAX * PUFF,
    );
  {
    const a = new Float32Array(SMAX * PUFF);
    smokes.forEach((s, i) =>
      a.fill(s.p[0] > 345 && s.p[0] < 760 ? (s.r > 1.6 ? 1 : 0.62) : 0.12, i * PUFF, i * PUFF + PUFF),
    );
    puffs.geometry.setAttribute("soot", new THREE.InstancedBufferAttribute(a, 1));
  }
  puffs.frustumCulled = puffo.frustumCulled = false;
  scene.add(puffs, puffo);
  /* what does not leave: two thin sheets of it, hung between the canyon walls, all broken strokes */
  const lid = [
    [92, 0],
    [108, 3.7],
  ].map(([y, k]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(470, 640).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uDirt: dirtU, uT: timeU, k: { value: k } },
        vertexShader:
          "varying vec2 q; void main() { vec4 w = modelMatrix * vec4(position, 1.); q = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: `uniform float uDirt, uT, k; varying vec2 q; float h2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      void main() { float e = smoothstep(345., 430., q.x) * (1. - smoothstep(660., 790., q.x)), b = vn(q * vec2(.010, .022) + k + uT * .012) * .65 + vn(q * vec2(.03, .06) - k) * .35, d = smoothstep(.40, .74, b) * e * smoothstep(.35, 1., uDirt);
        float y = q.y + sin(q.x * .045 + k) * 5. + vn(q * .04) * 8., fy = fwidth(y), nearby = smoothstep(.10, .42, fy), g = abs(fract(y / 6.) - .5) * 6., far = 1. - smoothstep(1.1, 2.4, fy), l = (1. - smoothstep(fy * .5, fy * (1. + d), 3. - g)) * step(.3, vn(vec2(q.x * .035, floor(y / 7.) * 3.1))) * far;
        float a = (d * .26 + l * d * .5) * mix(.35, 1., nearby); if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.36, .33, .30), vec3(.106, .141, .196), l), a); }`,
      }),
    );
    m.position.set(565, y, 330);
    m.renderOrder = 4;
    m.visible = false;
    scene.add(m);
    return m;
  });

  /* ---- the river moving: short strokes of white ---- */
  const FLOW = 90,
    flow = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xeaf5f7 }),
      FLOW,
    );
  const drops = Array.from({ length: FLOW }, () => ({
    x: between(372, W - 4),
    o: between(-0.36, 0.36),
    s: between(5, 10),
    l: between(7, 17),
  }));
  scene.add(flow);

  const SIZE = {
    barrack: [19, 9],
    block: [9.6, 8.4],
    hall: [19, 13],
    tall: [7.2, 6.4],
    stilt: [8.6, 8],
    shack: [5, 4.4],
    smelt: [19, 11],
    forge: [13, 9],
    works: [21, 10],
    round: [9, 9],
    long: [16, 8],
    mine: [17, 17],
    sick: [10, 7.4],
    slag: [13, 9.4],
    cist: [7.4, 7.4],
    gran: [12, 9],
  };
  const solid = map.b
    .filter((b) => b.r)
    .map((b) => ({ yr: b.yr, kind: b.k, src: b, x: b.x, y: b.y, a: b.a, s: SIZE[b.k], soft: b.k === "shack" }));
  /* ================= paths. Nobody lays them: they are where people have walked =================
     wear is kept on a fine grid and drawn by the ground itself. Everybody picks their own way, and trodden ground is easier going, so they fall in behind each other */
  const GW = 260,
    GH = 120,
    CW = 6,
    base0 = bytes(map.g6).map((v, q) => (((q % 260) * 6 + 3) < 332 && v === 2 && cell((q % 260) * 6 + 3, ((q / 260) | 0) * 6 + 3) === 1 ? 0 : v)),
    WW = 520,
    WH = 240,
    WC = 3,
    wear = new Float32Array(WW * WH),
    wear8 = new Uint8Array(WW * WH);
  const wearTex = new THREE.DataTexture(wear8, WW, WH, THREE.RedFormat);
  wearTex.minFilter = wearTex.magFilter = THREE.LinearFilter;
  wearTex.needsUpdate = true;
  /* ================= filth =================
     muck is what people leave, soot is what the fires leave. Both are kept in one map that the ground draws in ink; dirtU says how bad it is now */
  const muck8 = new Uint8Array(WW * WH * 4),
    muckTex = new THREE.DataTexture(muck8, WW, WH, THREE.RGBAFormat);
  muckTex.minFilter = muckTex.magFilter = THREE.LinearFilter;
  let seed6 = 77;
  const r6 = () => (seed6 = (seed6 * 1664525 + 1013904223) >>> 0) / 4294967296,
    b6 = (a, b) => a + r6() * (b - a);
  const foul = (n) => {
    const m = new Float32Array(WW * WH),
      t = new Float32Array(WW * WH),
      blot = (A, x, y, R, k) => {
        for (let j = Math.max(0, ((y - R) / WC) | 0); j < Math.min(WH, (y + R) / WC); j++)
          for (let i = Math.max(0, ((x - R) / WC) | 0); i < Math.min(WW, (x + R) / WC); i++) {
            const d = Math.hypot(i * WC - x, j * WC - y) / R;
            if (d < 1) A[j * WW + i] = Math.min(1, A[j * WW + i] + k * (1 - d) ** 1.4);
          }
      };
    seed6 = 77;
    for (const b of solid) {
      if (/shack|tall|barrack|stilt/.test(b.k)) {
        blot(m, b.x + b6(-5, 5), b.y + b6(-5, 5), b.k === "shack" ? 13 : 19, b.k === "shack" ? 0.34 : 0.5);
        if (r6() < (b.k === "shack" ? 0.2 : 0.75)) {
          const R = river(b.x),
            e = R.y + Math.sign(b.y - R.y) * R.w * 0.6,
            x1 = b.x + b6(4, 22),
            L = Math.abs(e - b.y);
          if (L < 95)
            for (let k = 0; k <= L; k += 2) {
              const f = k / L,
                x = b.x + (x1 - b.x) * f * f + Math.sin(f * 7 + b.x) * 3,
                y = b.y + (e - b.y) * f;
              blot(m, x, y, 4.4, 0.42);
            }
        }
      }
      if (/smelt|forge|works/.test(b.k)) {
        blot(t, b.x, b.y, b.k === "smelt" ? 78 : 56, 0.8);
        blot(m, b.x, b.y, 24, 0.2);
      }
      if (/round|long/.test(b.k)) blot(m, b.x + 9, b.y + 6, 9, 0.35);
    }
    // the banks below the city
    for (let x = 520; x < W; x += 3) {
      const R = river(x),
        k = Math.min(1, (x - 520) / 160) * (x > 1330 ? Math.max(0.25, 1 - (x - 1330) / 160) : 1) * (n - 0.6) * 0.105;
      for (const q of [-1, 1]) blot(m, x, R.y + q * R.w * 0.62, b6(6, x > 760 ? 15 : 11), k);
    }
    for (let i = 0; i < m.length; i++) {
      muck8[i * 4] = m[i] * 255;
      muck8[i * 4 + 1] = t[i] * 255;
      const x = (i % WW) * WC,
        y = ((i / WW) | 0) * WC,
        R = river(x);
      muck8[i * 4 + 2] = 255 * Math.max(0, Math.min(1, (R.w * 0.5 + 1 - Math.abs(y - R.y) * Math.cos(R.a)) / 3));
    }
    muckTex.needsUpdate = true;
  };
  foul(1);
  const LAKE = map.lake.map((q) => Uint8Array.from(atob(q), (c) => c.charCodeAt(0))),
    lakeAt = (n, i, j) => (i < 175 ? (LAKE[n][j * 175 + i] - 155) / 2.5 : 60);
  const FW = 780,
    FH = 360,
    fieldT = (() => {
      const a = new Float32Array(FW * FH * 4),
        c = W / FW;
      for (let j = 0; j < FH; j++)
        for (let i = 0; i < FW; i++) {
          const k = (j * FW + i) * 4,
            x = (i + 0.5) * c,
            y = (j + 0.5) * c,
            R = river(x),
            nar = x > 1376 ? 1 - 0.8 * lin(1350, 1440, x) : 1;
          a[k] = x < 337 ? lakeAt(0, i, j) : Math.min(60, Math.abs(y - R.y) * Math.cos(R.a) - (R.w / 2) * nar);
          a[k + 1] = 60;
          a[k + 2] = x > 940 && typeof bogV === "function" ? bogV(x, y) : 0;
        }
      for (const C of map.creeks)
        for (let q = 0; q + 1 < C.length; q++) {
          const [ax, ay, aw] = C[q],
            [bx, by, bw] = C[q + 1],
            B = 34,
            u = bx - ax,
            v = by - ay,
            l2 = u * u + v * v || 1;
          for (
            let j = Math.max(0, ((Math.min(ay, by) - B) / c) | 0);
            j <= Math.min(FH - 1, (Math.max(ay, by) + B) / c);
            j++
          )
            for (
              let i = Math.max(0, ((Math.min(ax, bx) - B) / c) | 0);
              i <= Math.min(FW - 1, (Math.max(ax, bx) + B) / c);
              i++
            ) {
              const x = (i + 0.5) * c,
                y = (j + 0.5) * c,
                t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / l2)),
                d = Math.hypot(ax + u * t - x, ay + v * t - y) - (aw + (bw - aw) * t) / 2,
                k = (j * FW + i) * 4 + 1;
              if (d < a[k]) a[k] = d;
            }
        }
      // gravel, where the river goes slow round the inside of a bend, and three long bars it has not made up its mind about
      for (const [x0, o, L, w] of [
        [1052, -0.5, 62, 9],
        [868, 0.5, 40, 6],
        [1290, 0.5, 58, 9],
        [946, 0.12, 30, 4.2],
        [1168, -0.1, 38, 5],
        [1236, 0.16, 20, 3.4],
      ])
        for (let i = ((x0 - L - 8) / c) | 0; i < (x0 + L + 8) / c; i++) {
          const x = (i + 0.5) * c,
            R = river(x),
            u = (x - x0) / L,
            cy = R.y + o * R.w;
          for (let j = Math.max(0, ((cy - w - 12) / c) | 0); j < (cy + w + 12) / c; j++) {
            const y = (j + 0.5) * c,
              h = w * Math.sqrt(Math.max(0, 1 - u * u)) * (1 + 0.28 * Math.sin(x * 0.13)),
              d = h - Math.abs(y - cy) * Math.cos(R.a),
              k = (j * FW + i) * 4;
            if (d > -6 && Math.abs(u) < 1) {
              a[k + 3] = Math.max(a[k + 3], d);
              a[k] = Math.max(a[k], d);
            }
          }
        }
      const H = new Uint16Array(a.length);
      for (let i = 0; i < a.length; i++) H[i] = THREE.DataUtils.toHalfFloat(a[i]);
      const t = new THREE.DataTexture(H, FW, FH, THREE.RGBAFormat, THREE.HalfFloatType);
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    })(),
    riseU = { value: 0 },
    bogU = { value: 0.4 },
    lowU = { value: 0 };
  const okD = new Uint8Array(195 * 90 * 4),
    okT = new THREE.DataTexture(okD, 195, 90, THREE.RGBAFormat),
    okU = { value: 0 };
  okT.minFilter = okT.magFilter = THREE.LinearFilter;
  okT.needsUpdate = true;
  const siltU = { value: 0 },
    levelU = { value: -9 },
    // x: what people leave in the river. y: what the works leave. z: how far it has got into the fields
    polU = { value: new THREE.Vector3() },
    polTo = new THREE.Vector3();
  /* what is in the water, everywhere there is any. It goes in at the bank by whatever let it out, mixes across on the way down, and thins out in the marsh.
     r: what people and sawmills leave. g: what the works leave */
  const NA = 306,
    NO = 16,
    foulD = new Uint8Array(FW * FH * 4),
    foulT = new THREE.DataTexture(foulD, FW, FH, THREE.RGBAFormat),
    flowU = { value: 0 };
  foulT.minFilter = foulT.magFilter = THREE.LinearFilter;
  const wetR = [],
    wetC = [],
    wetM = [],
    CL = map.creeks.map((C) => {
      const a = [0];
      for (let k = 1; k < C.length; k++) a.push(a[k - 1] + Math.hypot(C[k][0] - C[k - 1][0], C[k][1] - C[k - 1][1]));
      return a;
    });
  const along = (C, A, x, y) => {
    let d = 1e9,
      s = 0;
    for (let q = 0; q + 1 < C.length; q++) {
      const u = C[q + 1][0] - C[q][0],
        v = C[q + 1][1] - C[q][1],
        t = Math.max(0, Math.min(1, ((x - C[q][0]) * u + (y - C[q][1]) * v) / (u * u + v * v || 1))),
        e = Math.hypot(C[q][0] + u * t - x, C[q][1] + v * t - y);
      if (e < d) {
        d = e;
        s = A[q] + t * (A[q + 1] - A[q]);
      }
    }
    return [d, s];
  };
  {
    const c = W / FW;
    for (let j = 0; j < FH; j++)
      for (let i = (338 / c) | 0; i < FW; i++) {
        const x = (i + 0.5) * c,
          y = (j + 0.5) * c,
          R = river(x),
          k = j * FW + i,
          o = ((y - R.y) * Math.cos(R.a)) / (R.w / 2);
        if (Math.abs(o) < 1 + 12 / R.w) wetR.push(k, Math.min(NA - 1, ((x - 338) / 4) | 0), Math.max(0, Math.min(NO - 1, ((o + 1) / 2) * NO)) | 0);
        if (x > 1180) {
          const d = Math.max(0, Math.abs(y - R.y) - R.w / 2);
          wetM.push(k, Math.exp(-d / 150) * lin(1180, 1380, x) * (1 - 0.35 * lin(1400, 1560, x)));
        }
      }
    map.creeks.forEach((C, q) => {
      const xs = C.map((p) => p[0]),
        ys = C.map((p) => p[1]);
      for (let j = Math.max(0, ((Math.min(...ys) - 9) / c) | 0); j < Math.min(FH, (Math.max(...ys) + 9) / c); j++)
        for (let i = Math.max(0, ((Math.min(...xs) - 9) / c) | 0); i < Math.min(FW, (Math.max(...xs) + 9) / c); i++) {
          const [d, s] = along(C, CL[q], (i + 0.5) * c, (j + 0.5) * c);
          if (d < 9) wetC.push(j * FW + i, q, s);
        }
    });
  }
  let sigF = "";
  const foulNow = (S, first) => {
    const mk = murk(S),
      cn = cinder(S),
      shacks = placed.shack || [],
      huts = placed.hut || [],
      sig = [Math.round(mk * 25), Math.round(cn * 25), S.pv, shacks.length, huts.length, S.land.length].join();
    if (sig === sigF && !first) return;
    sigF = sig;
    const src = new Float32Array(NA * NO * 2),
      hot = new Float32Array(NA * NO * 2);
    const let9 = (x, y, a, b) => {
      if (x < 342 || x > 1300) return;
      const R = river(x),
        off = Math.abs(y - R.y) - R.w / 2,
        k = Math.exp(-Math.max(0, off - 16) / 42),
        side = y < R.y ? 0 : NO - 1,
        i0 = ((x - 338) / 4) | 0;
      for (let d = -2; d <= 3; d++)
        for (let e = 0; e < 4; e++) {
          const i = i0 + d;
          if (i < 0 || i >= NA) continue;
          const q = (i * NO + Math.abs(side - e)) * 2;
          src[q] += a * k;
          src[q + 1] += b * k;
        }
    };
    for (const p of S.P) {
      if (p.k === "works") let9(p.x, p.y, 1, 1.4);
      else if (p.k === "saw") let9(p.x, p.y, 0.8, 0);
      else if (p.k === "barr") let9(p.x, p.y, 0.5, 0);
      else if (p.k === "bath" || p.k === "mkt" || p.k === "smoke") let9(p.x, p.y, 0.3, 0);
      else if (p.k === "stilt") let9(p.x, p.y, 0.12, 0);
    }
    for (const b of shacks) let9(b.x, b.y, 0.3, 0);
    for (const b of huts) let9(b.x, b.y, 0.06, 0);
    // down the river, a step at a time. What mixes in stays in. What is still in a lump sinks in a couple of hundred feet
    const C = new Float32Array(NA * NO * 2),
      a = new Float32Array(NO * 2),
      b = new Float32Array(NO * 2),
      h = new Float32Array(NO * 2);
    for (let i = 0; i < NA; i++) {
      for (let q = 0; q < NO * 2; q++) {
        a[q] += src[i * NO * 2 + q];
        h[q] = h[q] * 0.955 + src[i * NO * 2 + q];
      }
      for (const v of [a, h]) {
        for (let o = 0; o < NO; o++) for (const s of [0, 1]) b[o * 2 + s] = v[o * 2 + s] * 0.5 + 0.25 * (v[Math.max(0, o - 1) * 2 + s] + v[Math.min(NO - 1, o + 1) * 2 + s]);
        v.set(b);
      }
      C.set(a, i * NO * 2);
      hot.set(h, i * NO * 2);
    }
    const sum = [0, 0],
      E = ((780 - 338) / 4) | 0;
    for (let o = 0; o < NO; o++) for (const s of [0, 1]) sum[s] += C[(E * NO + o) * 2 + s] / NO;
    const k0 = sum[0] > 0 ? mk / sum[0] : 0,
      k1 = sum[1] > 0 ? cn / sum[1] : 0,
      V = new Float32Array(NA * NO * 2);
    for (let q = 0; q < NA * NO; q++) {
      V[q * 2] = 1 - Math.exp(-(2.3 * C[q * 2] * k0 + hot[q * 2] * (0.16 + 0.4 * mk)));
      V[q * 2 + 1] = 1 - Math.exp(-(1.2 * C[q * 2 + 1] * k1 + hot[q * 2 + 1] * (0.05 + 0.2 * cn)));
    }
    // the streams have their own: who lives along them, and what is grown there
    const own = map.creeks.map((c, q) => {
      if (c[0][0] > 1320) return null;
      const L = [];
      const put = (x, y, w) => {
        const [d, s] = along(c, CL[q], x, y);
        if (d < 46) L.push([s, w * (1 - d / 60)]);
      };
      for (const p of S.P) if (p.x > 760) put(p.x, p.y, p.k === "stilt" ? 0.3 : BUILD[p.k]?.home ? 0.3 : p.k === "gran" ? 0.05 : 0.1);
      for (const b of huts) put(b.x, b.y, 0.15);
      for (const p of S.land) if (p.s === "f" || p.s === "x") put(p.x, p.y, 0.14);
      const n = Math.ceil(CL[q][CL[q].length - 1] / 4) + 2,
        A = new Float32Array(n);
      for (const [s, w] of L) for (let i = 0; i < n; i++) A[i] += w / (1 + Math.exp((i * 4 - s) / 7));
      return A.map((v) => 0.85 * (1 - Math.exp(-v * (1.5 + 2.5 * mk))));
    });
    const at = (x, s) => {
      const i = Math.max(0, Math.min(NA - 1, ((x - 338) / 4) | 0));
      let v = 0;
      for (let o = 0; o < NO; o++) v += V[(i * NO + o) * 2 + s] / NO;
      return v;
    };
    const m0 = at(1380, 0),
      m1 = at(1380, 1);
    foulD.fill(0);
    const up = (k, r, g) => {
      const q = k * 4;
      if (r * 255 > foulD[q]) foulD[q] = r * 255;
      if (g * 255 > foulD[q + 1]) foulD[q + 1] = g * 255;
    };
    for (let q = 0; q < wetM.length; q += 2) up(wetM[q], m0 * wetM[q + 1], m1 * wetM[q + 1]);
    for (let q = 0; q < wetC.length; q += 3) {
      const c = wetC[q + 1],
        s = wetC[q + 2],
        x = map.creeks[c][0][0];
      if (own[c]) {
        const e = c < 4 ? Math.exp(-s / 16) : 0;
        up(wetC[q], Math.max(own[c][(s / 4) | 0], at(x, 0) * e), at(x, 1) * e);
      } else {
        const e = 1 - (0.3 * s) / CL[c][CL[c].length - 1];
        up(wetC[q], m0 * e, m1 * e);
      }
    }
    for (let q = 0; q < wetR.length; q += 3) {
      const v = (wetR[q + 1] * NO + wetR[q + 2]) * 2,
        x = 338 + wetR[q + 1] * 4,
        e = 1 - 0.3 * lin(1400, 1560, x);
      up(wetR[q], V[v] * e, V[v + 1] * e);
    }
    foulT.needsUpdate = true;
  };
  let cellH = null;
  gm.onBeforeCompile = (sh) => {
    sh.uniforms.wearMap = { value: wearTex };
    sh.uniforms.uSilt = siltU;
    sh.uniforms.muckMap = { value: muckTex };
    sh.uniforms.uDirt = dirtU;
    sh.uniforms.uTime = flowU;
    sh.uniforms.uFoulT = { value: foulT };
    sh.uniforms.uField = { value: fieldT };
    sh.uniforms.okMap = { value: okT };
    sh.uniforms.uOk = okU;
    sh.uniforms.uRise = riseU;
    sh.uniforms.uBog = bogU;
    sh.uniforms.uLow = lowU;
    sh.uniforms.uPol = polU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float gH; varying vec3 gP3, gN3;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ngH = position.y; gP3 = position; gN3 = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      uniform sampler2D wearMap, muckMap, uField, okMap, uFoulT; uniform float uOk; uniform float uRise, uBog, uLow, uSilt, uDirt, uTime; uniform vec3 uPol; varying float gH; varying vec3 gP3, gN3;
      float h2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      float WQ = 0.;
      { vec2 q = gP3.xz; float lk = 1. - step(337., q.x), rise9 = uRise * (1. - lk); vec4 F = texture2D(uField, q / vec2(1560., 720.)); float px = fwidth(q.x) + fwidth(q.y), near = 1. - smoothstep(.7, 2.6, px), n1 = vn(q * .06) - .5, n2 = vn(q * .21) - .5, low = smoothstep(770., 840., q.x);
        float wob = n1 * 2.6 + n2 * 1.3;
        // how far inside the water this is, from the nearest edge, whichever water it is
        float river = -(F.r + wob * max(mix(.25, 1., low), .8 * lk)) + rise9 * mix(.42, .3, low) - uLow * mix(2.6 * low, 5., lk), stream = -(F.g + n1 * 1.2 + n2 * .8) + rise9 * .3 - uLow * 1.3 * smoothstep(-2., 6., F.g + 6.);
        if (lk < .5 && q.x < 358. && gH > 46.) river = -60.; float d = max(river, stream), depth = -1.25 + 24. * (1. - clamp((q.x - 790.) / 550., 0., 1.)) + rise9 - gH + n1 * 1.1 + n2 * .5;
        if (rise9 > .05) d = max(d, min(depth * 7., 40.) * low + (low - 1.) * 40.);
        float thr = 1. - uBog, bog = F.b + n2 * .05 - thr, pond = (F.b - thr - .17 + (vn(q * vec2(.021, .026) + 3.) - .5) * .75 + n2 * .06) * 58.; if (F.b > .01) d = max(d, min(pond, bog * 200.));
        float aa = max(px * .7, .12), in1 = smoothstep(-aa, aa, d); vec3 ink = vec3(.0108, .0176, .0319), blue = vec3(.035, .13, .22);
        // up on the ledge: snow, trodden thin, and not much drawn on it
        if (q.x < 424.) { float fl = (1. - smoothstep(.10, .26, 1. - normalize(gN3).y)) * (1. - smoothstep(300., 326., q.x)) + (1. - smoothstep(.16, .34, 1. - normalize(gN3).y)) * smoothstep(300., 326., q.x) * (1. - smoothstep(330., 420., q.x)) * step(140., gH); vec3 sn = mix(vec3(.80, .815, .80), vec3(.90, .91, .895), smoothstep(.25, .7, vn(q * .035))); sn = mix(sn, ink, step(.93, h2(floor(q * .5))) * (1. - smoothstep(.10, .10 + px * .3, length((fract(q * .5) - .5) * vec2(.5, 1.6)))) * .5 * near); diffuseColor.rgb = mix(diffuseColor.rgb, sn, clamp(fl, 0., 1.)); }
        // the marsh itself: wet ground, combed one way, thinning out to nothing at its edge
        if (F.b > .01 && bog > -.03) { float row = floor(q.y / 3.7), fy = fract(q.y / 3.7), h = h2(vec2(row, 3.)), seg = (q.x + h * 40.) / 17., run = step(.30 - clamp(bog, 0., .2) * 1.2, h2(vec2(floor(seg), row)) - .32) * smoothstep(0., .08, fract(seg)) * (1. - smoothstep(.82, .92, fract(seg)));
          float w = clamp(bog * 7., 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47, .60, .60), w * .34); float l = (1. - smoothstep(.075, .075 + px * .30, abs(fy - .5))) * run * w; diffuseColor.rgb = mix(diffuseColor.rgb, blue, l * mix(.35, .85, near)); }
        // gravel
        if (F.a > .1 && rise9 < 2.) { vec2 gc = floor(q * .95); float gr = h2(gc), s = step(.62, gr) * (1. - smoothstep(.13 + gr * .12, .19 + gr * .12 + px * .5, length(fract(q * .95) - vec2(.35 + .3 * h2(gc + 9.), .35 + .3 * h2(gc + 4.))))) * near; diffuseColor.rgb = mix(mix(vec3(.80, .77, .66), vec3(.62, .60, .52), n2 + .5), ink, s * .55); }
        // what it has left on the banks below the city, and what will not grow there
        if (uPol.z > .01 && q.x > 770. && F.r > -2.) { float w = vn(q * .045 + 5.), k = (1. - smoothstep(10. + 30. * uPol.z, 26. + 62. * uPol.z, F.r + (w - .5) * 34.)) * smoothstep(770., 850., q.x) * smoothstep(0., .25, uPol.z); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.47, .40, .24), vec3(.33, .30, .22), w), k * .62);
          vec2 g = floor(q * .32); float h = h2(g + 31.); vec2 o = fract(q * .32) - vec2(.3 + .4 * h2(g + 2.), .3 + .4 * h2(g + 6.)); diffuseColor.rgb = mix(diffuseColor.rgb, ink, step(.66, h) * k * near * (1. - smoothstep(.05, .05 + px * .32, min(abs(o.x + o.y * .5) + step(.22, abs(o.y)), abs(o.x - o.y * .6) + step(.16, abs(o.y)))))); }
        if (in1 > 0.) { float deep = smoothstep(1., 22., d + n1 * 6.); vec3 c = mix(vec3(.40, .575, .665), vec3(.265, .425, .525), deep), hi = vec3(.62, .75, .80);
          c = mix(c, hi, smoothstep(.62, .74, vn(q * vec2(.05, .16) + vec2(-uTime * .04, 0.))) * .22);
          // lines that follow the bank in, broken where the ink ran out
          float e = d + n2 * 1.3 + n1 * 1.4; for (int i = 0; i < 6; i++) { float L = i == 0 ? 3.2 : i == 1 ? 7. : i == 2 ? 12. : i == 3 ? 18.5 : i == 4 ? 28. : 41., a2 = max(px * .55, .17), run = smoothstep(.30 + .07 * float(i), .42 + .07 * float(i), vn(q * .055 + float(i) * 7.7)); c = mix(c, blue, (1. - smoothstep(a2, a2 * 2.4, abs(e - L))) * run * max(.16, .66 - .12 * float(i)) * mix(.4, 1., near)); }
          // whatever is in it here
          vec2 P9 = texture2D(uFoulT, q / vec2(1560., 720.)).rg;
          if (P9.r + P9.g > .01) { float drift = vn(q * vec2(.022, .17) + vec2(-uTime * .22, n1 * 2.)), curl = vn(q * vec2(.06, .30) + vec2(-uTime * .30, 9.));
            float m9 = clamp(P9.r * (.78 + .5 * drift) , 0., 1.); c = mix(c, mix(vec3(.235, .20, .075), vec3(.125, .115, .05), curl), clamp(m9 * 1.02, 0., .94));
            float s9 = P9.g * smoothstep(.50, .64, vn(q * vec2(.016, .24) + vec2(-uTime * .20, 21.))); c = mix(c, vec3(.035, .036, .042), s9 * .78);
            // the lines on it thicken, and things go by
            c = mix(c, ink, smoothstep(.70, .76, curl) * m9 * .5 * mix(.4, 1., near));
            if (river > 0.) { vec2 f9 = vec2(q.x - uTime * 7., q.y) * .17, i9 = floor(f9); float h9 = h2(i9 + 3.); vec2 o9 = fract(f9) - vec2(.25 + .5 * h2(i9 + 8.), .25 + .5 * h2(i9 + 5.)); float l9 = length(o9 * vec2(.7, 1.5)); float on9 = step(1. - .42 * m9 * smoothstep(.15, .5, m9), h9);
            c = mix(c, vec3(.60, .56, .36), on9 * (1. - smoothstep(.10, .10 + px * .2, l9))); c = mix(c, ink, on9 * (1. - smoothstep(.02, .02 + px * .17, abs(l9 - .13))) * .9); } }
          c = mix(c, blue, (1. - smoothstep(.3, 2.3, d)) * .62);
          diffuseColor.rgb = mix(diffuseColor.rgb, c, in1); WQ = in1; }
        float gw = length(vec2(dFdx(d), dFdy(d))) / max(px * .7, .001), d0 = abs(d) / clamp(gw, .12, 1.), w0 = max(px * .75, mix(.75, .45, smoothstep(2., -2., F.g) * step(river, 0.))), brk = max(smoothstep(.18, .3, vn(q * .09 + 11.)), .55); diffuseColor.rgb = mix(diffuseColor.rgb, ink, (1. - smoothstep(w0, w0 + max(px, .35), d0)) * brk * (F.b > .01 && river < -3. && stream < -3. ? .8 : 1.)); }
      if (uOk > .01) { vec4 okC9 = texture2D(okMap, gP3.xz / vec2(1560., 720.)); float w9 = (vn(gP3.xz * .16) - .5) * .12, ok9 = okC9.r + w9, e9 = smoothstep(.42, .58, ok9), l9 = 1. - smoothstep(.05, .13, abs(ok9 - .5)), dry9 = smoothstep(.4, .6, okC9.g + w9), sour9 = smoothstep(.4, .6, okC9.b + w9); vec3 base9 = diffuseColor.rgb;
        vec3 good9 = mix(vec3(.62, .98, .56), vec3(1.02, .86, .30), dry9); good9 = mix(good9, vec3(.66, .55, .42), sour9); vec3 no9 = mix(vec3(.62, .62, .64), vec3(.66, .55, .42), sour9 * (1. - WQ));
        diffuseColor.rgb = mix(base9, base9 * mix(no9, good9, e9), uOk); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .06, .04), l9 * uOk * .5); }
      { vec3 n = normalize(gN3); float st = 1. - n.y, k = smoothstep(.26, .50, st) * (1. - smoothstep(470., 500., gP3.x)); if (k > .01) {
        float cold = 1. - smoothstep(300., 345., gP3.x), lum = clamp(.60 + .30 * n.x - .34 * n.z + .16 * n.y, 0., 1.), u = (abs(n.x) > abs(n.z) * .8 ? gP3.z : gP3.x) + (vn(gP3.xz * .07) - .5) * 9. + gP3.y * .05, y = gP3.y, crag = vn(vec2(u * .13, y * .035)), fine = vn(vec2(u * .6, y * .12));
        vec3 rock = mix(vec3(.50, .515, .53), vec3(.90, .905, .885), smoothstep(.15, .95, lum * .72 + crag * .42 - .06)); rock = mix(rock, vec3(.95, .96, .965), cold * smoothstep(.5, .75, crag) * .5);
        rock = mix(rock, vec3(.80, .82, .72), (1. - smoothstep(3., 26., y)) * .55);
        // cracks run down and wander, and break off. Beds run across, a few of them, never quite level
        float f = abs(n.x) > abs(n.z) * .8 ? fwidth(gP3.z) : fwidth(gP3.x); f += fwidth(gP3.y) * .05; float px = 1. - smoothstep(.35, 1.5, f), c1 = abs(fract(u * .21 + crag * 1.7) - .5) / .21, run = step(.40, vn(vec2(floor(u * .21 + crag * 1.7) * 3.1, y * .055)));
        float c2 = abs(fract(u * .62 + crag * 2.3 + fine * .5) - .5) / .62, run2 = step(.60 + lum * .22, vn(vec2(floor(u * .62 + crag * 2.3 + fine * .5) * 1.7, y * .12 + 4.)));
        float bed = y * .048 + (vn(vec2(u * .022, 2.)) - .5) * .42 + (fine - .5) * .05, fb = fwidth(y) * .048, b1 = abs(fract(bed) - .5), runb = step(.60, vn(vec2(u * .06, floor(bed) * 5.3))) * (1. - cold * .8);
        vec3 pen = vec3(.0108, .0176, .0319), rk = pow(rock, vec3(2.2)); rk = mix(rk, pen, (1. - smoothstep(.30, .30 + f * 1.3, c1)) * run * .72 * mix(.35, 1., px)); rk = mix(rk, pen, (1. - smoothstep(.16, .16 + f * 1.3, c2)) * run2 * .55 * px); rk = mix(rk, pen, (1. - smoothstep(.012, .012 + fb * 1.4, b1)) * runb * .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, rk, k); } }
      { vec2 sp = vec2(vMapUv.x * 1560., (1. - vMapUv.y) * 720.); float wash = smoothstep(800., 840., sp.x) * smoothstep(-1.2, .6, uSilt) * (1. - smoothstep(-.5, .35, gH - (uSilt - 1.25) + (vn(sp * .11) - .5) * 1.2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .50, .37), wash * smoothstep(-.9, -.3, gH) * (.34 + .26 * vn(sp * .05))); diffuseColor.rgb *= 1. - wash * .3 * step(.86, h2(floor(sp * .9))); }
      { vec2 mp = vec2(vMapUv.x * 1560., (1. - vMapUv.y) * 720.); float w = texture2D(wearMap, vec2(vMapUv.x, 1. - vMapUv.y)).r;
        float lo = smoothstep(735., 800., mp.x), hi = 1. - smoothstep(330., 350., mp.x), md = 1. - lo - hi, n = vn(mp * .3) * .55 + vn(mp * .95) * .45, e = w + (n - .5) * mix(.16, .2, lo), th = mix(.17, .15, lo), aa = fwidth(e) * .8 + .008;
        float on = smoothstep(th, th + aa, e), rim = smoothstep(th - .03 - aa, th - .005, e) * (1. - smoothstep(th + .012, th + .035 + aa, e));
        vec3 mud = mix(vec3(.83, .815, .785), vec3(.60, .575, .545), smoothstep(.3, 1., w)), dust = mix(vec3(.945, .925, .85), vec3(.80, .755, .66), smoothstep(.2, .85, w)), slush = mix(vec3(.86, .885, .905), vec3(.60, .64, .68), smoothstep(.2, .9, w));
        vec3 way = pow(mud * md + dust * lo + slush * hi, vec3(2.2)), inkc = pow(vec3(.106, .141, .196), vec3(2.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, way, on * mix(.93, .85, lo) * (1. - WQ));
        on *= 1. - WQ; rim *= 1. - WQ; w *= 1. - WQ; float grit = step(.80, h2(floor(mp * 1.15))) * on * smoothstep(.35, .9, w) * mix(.5, .14, lo); diffuseColor.rgb = mix(diffuseColor.rgb, inkc, grit * .6);
        diffuseColor.rgb = mix(diffuseColor.rgb, inkc, rim * (md * .8 + hi * .55 + lo * .75 * step(.47, vn(mp * .55 + 9.))));
        float trace = step(.74, h2(floor(mp * .8))) * smoothstep(.035, .13, w) * (1. - on); diffuseColor.rgb = mix(diffuseColor.rgb, inkc, trace * .4);
        vec3 mk = texture2D(muckMap, vec2(vMapUv.x, 1. - vMapUv.y)).rgb; float far = 1. - smoothstep(.5, 2.2, fwidth(mp.x));
        // the river, from the first house down to the reeds. It is never quite the same color twice
        float water = WQ * texture2D(uFoulT, mp / vec2(1560., 720.)).r * .45, lum = dot(diffuseColor.rgb, vec3(.3, .55, .15));
        float slick = vn(vec2(mp.x * .035 - uTime * .22, mp.y * .22)), k2 = water * smoothstep(0., .8, uDirt);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.60, .47, .20), vec3(.33, .30, .13), slick) * (.32 + lum * 1.35), k2);
        float scum = abs(slick - .56); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .66, .42), k2 * uDirt * (1. - smoothstep(.0, .035, scum)) * .8 * far);
        diffuseColor.rgb = mix(diffuseColor.rgb, inkc, k2 * uDirt * smoothstep(.66, .72, slick) * .55);
        // soot: it comes down on everything, in dots, and closer together near the fires
        float s1 = mk.g * uDirt; diffuseColor.rgb *= 1. - s1 * .30 * (1. - WQ); diffuseColor.rgb = mix(diffuseColor.rgb, inkc, step(1. - s1 * .30, h2(floor(mp * 1.4))) * .62 * far * (1. - WQ));
        // and what gets thrown out of the door
        float v = mk.r * smoothstep(0., .9, uDirt) * 1.25 + (vn(mp * .34) - .5) * .30 + (vn(mp * 1.1) - .5) * .16, aa2 = fwidth(v) + .01, st = smoothstep(.27, .27 + aa2, v) * (1. - WQ);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.42, .32, .15), vec3(.19, .135, .06), smoothstep(.3, .85, v)), st * .86);
        diffuseColor.rgb = mix(diffuseColor.rgb, inkc, smoothstep(.27 - aa2, .27, v) * (1. - smoothstep(.29, .29 + aa2 * 1.5, v)) * .75 * far * (1. - WQ) + st * step(.83, h2(floor(mp * 1.7))) * .55 * far); }`,
      );
  };
  const tread = (x, y, k) => {
    // feet at x, y, for this much of a step
    const u = x / WC - 0.5,
      v = y / WC - 0.5,
      i0 = Math.round(u),
      j0 = Math.round(v);
    for (let j = j0 - 1; j <= j0 + 1; j++)
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        if (i < 0 || j < 0 || i >= WW || j >= WH) continue;
        const d = (i - u) ** 2 + (j - v) ** 2,
          q = j * WW + i;
        wear[q] = Math.min(1, wear[q] + k * Math.exp(-d * 0.9));
      }
  };
  const fade = (dt) => {
    const k = Math.exp(-dt / 180);
    if (!cellH) {
      cellH = new Float32Array(wear.length);
      for (let j = 0; j < WH; j++)
        for (let i = 0; i < WW; i++)
          cellH[j * WW + i] = i * WC < 820 ? 1e6 : ground(i * WC + 1.5, j * WC + 1.5) - lowFall(i * WC);
    }
    const k2 = Math.exp(-dt / 16),
      L = levelU.value;
    for (let i = 0; i < wear.length; i++) wear[i] *= cellH[i] < L ? k2 : k;
  };
  const showWear = () => {
    for (let i = 0; i < wear.length; i++) wear8[i] = wear[i] * 255;
    wearTex.needsUpdate = true;
  };
  /* the ground as somebody on foot sees it, for each of the three times */
  const toil = new Float32Array(GW * GH);
  const block = (x, y, a, u, v, c) => {
    const R = Math.hypot(u, v) + 4,
      ca = Math.cos(a),
      sa = Math.sin(a);
    for (let j = Math.max(0, ((y - R) / CW) | 0); j <= Math.min(GH - 1, (y + R) / CW); j++)
      for (let i = Math.max(0, ((x - R) / CW) | 0); i <= Math.min(GW - 1, (x + R) / CW); i++) {
        const p = i * CW + 3 - x,
          q = j * CW + 3 - y;
        if (Math.abs(p * ca + q * sa) < u + 1 && Math.abs(-p * sa + q * ca) < v + 1)
          toil[j * GW + i] = Math.max(toil[j * GW + i], c);
      }
  };
  let deepAt = () => 0;
  const lay = (y) => {
    for (let q = 0; q < toil.length; q++) toil[q] = [1, 1e6, 1e6, 2.6, 7][base0[q]];
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < GW; i++) {
        const x = i * CW + 3,
          z = j * CW + 3,
          g = Math.hypot(ground(x + 3, z) - ground(x - 3, z), ground(x, z + 3) - ground(x, z - 3)) / 6;
        toil[j * GW + i] *= 1 + g * 5;
      }
    for (let j = 0; j < GH; j++)
      for (let i = 130; i < GW; i++) {
        const w = deepAt(i * CW + 3, j * CW + 3);
        if (w > 0.3 && toil[j * GW + i] < 1e5) toil[j * GW + i] *= 1 + w * 1.5;
      }
    for (const f of map.f)
      if (f.yr <= y) {
        const R = 110;
        for (let j = Math.max(0, ((f.y - R) / CW) | 0); j <= Math.min(GH - 1, (f.y + R) / CW); j++)
          for (let i = Math.max(0, ((f.x - R) / CW) | 0); i <= Math.min(GW - 1, (f.x + R) / CW); i++)
            if (inPoly(f.poly, i * CW + 3, j * CW + 3)) toil[j * GW + i] = Math.max(toil[j * GW + i], 9);
      }
    for (const b of solid) if (!(b.yr > y)) block(b.x, b.y, b.a, b.s[0], b.s[1], b.soft ? 16 : 60);
  };
  /* ways that are not ground: over the dam, down the steps, across the bridges */
  let bridgeN = 1;
  const pt = (i) => nodes[i],
    LINKS = [];
  {
    const S0 = map.stairs;
    LINKS.push({ yr: 1, p: [...map.dm.map(pt)] }, { yr: 1, p: [pt(S0[0][0]), ...S0.map((q) => pt(q[1]))] });
    for (const [i, j, up, yr] of map.edges)
      if (up && !map.dm.includes(i) && !map.stairs.some((q) => q[0] === i && q[1] === j) && nodes[i].up && nodes[j].up)
        LINKS.push({ yr, p: [pt(i), pt(j)] });
  }
  const cellOf = (x, y) => {
    const i0 = Math.max(0, Math.min(GW - 1, (x / CW) | 0)),
      j0 = Math.max(0, Math.min(GH - 1, (y / CW) | 0));
    let b = -1,
      bd = 1e9;
    for (let r = 0; r < 7 && b < 0; r++)
      for (let j = Math.max(0, j0 - r); j <= Math.min(GH - 1, j0 + r); j++)
        for (let i = Math.max(0, i0 - r); i <= Math.min(GW - 1, i0 + r); i++) {
          const q = j * GW + i,
            d = (i - i0) ** 2 + (j - j0) ** 2 + (base0[q] ? 3 : 0);
          if (toil[q] < 12 && d < bd) {
            bd = d;
            b = q;
          }
        }
    return b < 0 ? j0 * GW + i0 : b;
  };
  let hop = new Map();
  const link = (y) => {
    hop = new Map();
    for (const l of LINKS) {
      if (l.yr > y) continue;
      const a = cellOf(l.p[0].x, l.p[0].y),
        b = cellOf(l.p[l.p.length - 1].x, l.p[l.p.length - 1].y);
      let L = 0;
      for (let i = 1; i < l.p.length; i++) L += Math.hypot(l.p[i].x - l.p[i - 1].x, l.p[i].y - l.p[i - 1].y);
      (hop.get(a) || hop.set(a, []).get(a)).push([b, (L * 0.4) / CW, l.p]);
      (hop.get(b) || hop.set(b, []).get(b)).push([a, (L * 0.4) / CW, [...l.p].reverse()]);
    }
  };
  const gs = new Float32Array(GW * GH),
    from = new Int32Array(GW * GH),
    seen = new Int32Array(GW * GH),
    heapK = new Float32Array(60000),
    heapV = new Int32Array(60000);
  let run = 0;
  const DIR = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.42],
    [-1, 1, 1.42],
    [1, -1, 1.42],
    [-1, -1, 1.42],
  ];
  const walkTo = (x0, y0, x1, y1) => {
    const s = cellOf(x0, y0),
      e = cellOf(x1, y1),
      via = new Map();
    let n = 0;
    run++;
    const push = (k, v) => {
        if (n > 59990) return;
        let i = n++;
        while (i) {
          const p = (i - 1) >> 1;
          if (heapK[p] <= k) break;
          heapK[i] = heapK[p];
          heapV[i] = heapV[p];
          i = p;
        }
        heapK[i] = k;
        heapV[i] = v;
      },
      pop = () => {
        const v = heapV[0],
          k = heapK[--n],
          w = heapV[n];
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= n) break;
          if (c + 1 < n && heapK[c + 1] < heapK[c]) c++;
          if (heapK[c] >= k) break;
          heapK[i] = heapK[c];
          heapV[i] = heapV[c];
          i = c;
        }
        heapK[i] = k;
        heapV[i] = w;
        return v;
      };
    const ex = e % GW,
      ey = (e / GW) | 0,
      H = (q) => 0.33 * Math.hypot((q % GW) - ex, ((q / GW) | 0) - ey);
    gs[s] = 0;
    seen[s] = run;
    from[s] = -1;
    push(H(s), s);
    const shut = new Set();
    let ok = false;
    while (n) {
      const q = pop();
      if (q === e) {
        ok = true;
        break;
      }
      if (shut.has(q)) continue;
      shut.add(q);
      const i = q % GW,
        j = (q / GW) | 0,
        g = gs[q];
      const go2 = (t, c, l) => {
        if (seen[t] !== run || g + c < gs[t] - 1e-4) {
          gs[t] = g + c;
          seen[t] = run;
          from[t] = q;
          if (l) via.set(t, l);
          else via.delete(t);
          push(g + c + H(t), t);
        }
      };
      for (const [di, dj, L] of DIR) {
        const a = i + di,
          b = j + dj;
        if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
        const t = b * GW + a,
          c = toil[t];
        if (c > 1e5) continue;
        go2(t, L * c * (1 - 0.62 * Math.min(1, 1.5 * wear[(b * 2 + 1) * WW + a * 2 + 1])));
      }
      const h = hop.get(q);
      if (h) for (const [t, c, l] of h) go2(t, c, l);
    }
    if (!ok) return null;
    const out = [];
    let q = e,
      seg0 = [];
    const flush = () => {
      for (let k = 0; k < 2; k++)
        for (let i = 1; i + 1 < seg0.length; i++)
          seg0[i] = {
            x: (seg0[i - 1].x + seg0[i].x * 2 + seg0[i + 1].x) / 4,
            y: (seg0[i - 1].y + seg0[i].y * 2 + seg0[i + 1].y) / 4,
          };
      out.push(...seg0);
      seg0 = [];
    };
    while (q >= 0) {
      seg0.push({ x: (q % GW) * CW + 3 + between(-0.9, 0.9), y: ((q / GW) | 0) * CW + 3 + between(-0.9, 0.9) });
      const l = via.get(q);
      if (l) {
        flush();
        for (let i = l.length - 1; i >= 0; i--) out.push(l[i]);
      }
      q = from[q];
    }
    flush();
    return out.reverse();
  };

  /* ---- people. Black, thin, and jointed like people. They keep to the paths ---- */
  const TALL = 12.5;
  let people = [];
  const doorOf = (b) => {
    const a = b.a + (b.k === "mine" ? 0 : Math.PI / 2 + Math.PI),
      r = b.r0 ?? 8;
    return { x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r };
  };

  /* ---- heaps. Nobody decided to put them there ---- */
  const HP = [],
    HK = 170;
  {
    seed6 = 5;
    const free = (x, y, k) =>
      !solid.some((o) => o.yr <= 3 && Math.hypot(o.x - x, o.y - y) < o.s[1] * 0.72 + k) &&
      Math.abs(river(x).y - y) > river(x).w * 0.5 + k * 0.6;
    const near = Array.from({ length: 160 }, () => {
        const x = b6(376, 736);
        return { x, y: river(x).y + (r6() < 0.5 ? -1 : 1) * b6(18, 104), yr: 1 };
      }),
      hot = [420, 520, 610].map((x, i) => ({ x, y: river(x).y + (i % 2 ? 58 : -58), k: "smelt", yr: 1 }));
    for (const b of hot)
      for (let k = 0, n = 0; k < 90 && n < (b.k === "smelt" ? 5 : 3); k++) {
        const a = r6() * 6.28,
          d = b6(20, 34),
          x = b.x + Math.cos(a) * d,
          y = b.y + Math.sin(a) * d;
        if (free(x, y, 5)) {
          HP.push({ x, y, r: b6(4.6, 7.4), slag: 1, yr: b.yr });
          n++;
        }
      }
    for (let k = 0; k < 2600 && HP.length < HK; k++) {
      const low = r6() < 0.1,
        b = near[(r6() * near.length) | 0],
        x = low ? b6(760, 1010) : b.x + b6(-17, 17),
        y = low ? river(x).y + (r6() < 0.5 ? -1 : 1) * (river(x).w * 0.55 + b6(3, 9)) : b.y + b6(-17, 17),
        r = b6(1.7, 3.9);
      if (!low && (x < 372 || x > 742)) continue;
      if (free(x, y, r * 0.8) && !HP.some((h) => Math.hypot(h.x - x, h.y - y) < h.r + r))
        HP.push({ x, y, r, slag: 0, yr: low ? 3 : b.yr });
    }
  }
  const moundG = (() => {
    const g = new THREE.SphereGeometry(1, 9, 4, 0, 6.2832, 0, 1.5708),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.2 * Math.sin(x * 7 + z * 5) * Math.cos(z * 6 + y * 4);
      p.setXYZ(i, x * k, y * 0.62 * k - 0.05, z * k);
    }
    return g.toNonIndexed();
  })();
  {
    const n = moundG.attributes.position.count,
      c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) {
      const v = [1, 0.8, 0.62, 0.9][(i * 7) % 4];
      for (let k = 0; k < 9; k++) c[i * 3 + k] = v;
    }
    moundG.setAttribute("color", new THREE.BufferAttribute(c, 3));
  }
  const bitsG = (() => {
    const p = [];
    seed6 = 9;
    for (let i = 0; i < 9; i++) {
      const a = r6() * 6.28,
        d = r6() * 0.75,
        h = 0.62 * Math.sqrt(1 - d * d),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        l = b6(0.25, 0.6);
      p.push(x, h - 0.1, z, x + b6(-0.4, 0.4), h + l * 0.7, z + b6(-0.4, 0.4));
    }
    for (let i = 0; i < 16; i++) {
      const a = r6() * 6.28,
        d = b6(0.95, 1.7),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      p.push(x, 0.1, z, x + b6(-0.18, 0.18), 0.16, z + b6(-0.18, 0.18));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  })();
  const mounds = new THREE.InstancedMesh(moundG, new THREE.MeshBasicMaterial({ vertexColors: true }), HK),
    moundo = new THREE.InstancedMesh(moundG, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), HK),
    bitsB = [];
  HP.forEach((h, i) =>
    mounds.setColorAt(i, new THREE.Color(h.slag ? 0x5b5c62 : [0x8a7048, 0x6f5a3c, 0x7d7458][i % 3])),
  );
  const bits = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: INK }));
  mounds.frustumCulled = moundo.frustumCulled = bits.frustumCulled = false;
  scene.add(mounds, moundo, bits);
  const heaps = () => {
    const M = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      sc = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      src = bitsG.attributes.position,
      out = [];
    HP.forEach((h, i) => {
      const k = h.yr > st ? 0 : Math.max(0, Math.min(1, dirtU.value * 1.7 - (h.slag ? 0.1 : ((i * 37) % 100) / 110))),
        r = h.r * Math.sqrt(k),
        y = ground(h.x, h.y);
      q.setFromAxisAngle(up, i);
      M.compose(v.set(h.x, y, h.y), q, sc.set(r + 1e-4, r + 1e-4, r + 1e-4));
      mounds.setMatrixAt(i, M);
      M.compose(v.set(h.x, y - 0.2, h.y), q, sc.set(r ? r + 0.4 : 1e-4, r ? r + 0.45 : 1e-4, r ? r + 0.4 : 1e-4));
      moundo.setMatrixAt(i, M);
      if (r > 0.6 && !h.slag) {
        M.compose(v.set(h.x, y, h.y), q, sc.set(r, r, r));
        for (let j = 0; j < src.count; j++) {
          v.fromBufferAttribute(src, j).applyMatrix4(M);
          out.push(v.x, v.y, v.z);
        }
      }
    });
    mounds.instanceMatrix.needsUpdate = moundo.instanceMatrix.needsUpdate = true;
    bits.geometry.dispose();
    bits.geometry = new THREE.BufferGeometry();
    bits.geometry.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  };
  /* how it is being kept: 0 every day, 1 when it is bad, 2 nobody */
  let kept = 1,
    dirtTo = 0;
  const setDirt = (k, now) => {
    kept = k;
    dirtTo = [
      [0, 0.02, 0.1, 0.18],
      [0, 0.08, 0.42, 0.68],
      [0, 0.22, 0.75, 1],
    ][k][st];
    if (now) {
      dirtU.value = dirtTo;
      grown6 = -1;
    }
  };
  let grown6 = -1;
  // the water goes at a walk, and slower still when the years are going past quickly
  const calm = () => (typeof SPEEDS === "undefined" || slow ? 0.5 : SPEEDS[sp] >= 12 ? 0.2 : SPEEDS[sp] >= 4 ? 0.32 : 0.5);
  const spread = (dt, t) => {
    timeU.value = t;
    flowU.value += dt * calm();
    const g = dirtTo - dirtU.value;
    if (Math.abs(g) > 0.002) dirtU.value += Math.sign(g) * Math.min(Math.abs(g), dt * 0.16);
    if (Math.abs(dirtU.value - grown6) > 0.02 || (Math.abs(g) <= 0.002 && grown6 !== dirtU.value)) {
      grown6 = dirtU.value;
      heaps();
      lid.forEach((m) => (m.visible = dirtU.value > 0.36));
    }
    uF.uFoul.value = Math.min(1, dirtU.value);
  };

  /* ================= the water coming up =================
     one sheet of water, clipped by the ground under it. In the city it rises inside its cut. Below, there is nothing to hold it */
  const LOW = -1.25,
    BRIM = [0, 1.3, 9.2],
    X0F = 348,
    X1F = W,
    NXF = 150;
  let wet = 0,
    rise = 0,
    silt = 0,
    cellG = null;
  const hTex = (() => {
    const d = new Uint16Array(gw * gh);
    for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(UP * Zf[i]);
    const t = new THREE.DataTexture(d, gw, gh, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  })();
  const levelAt = (x) => {
    const k = Math.max(0, Math.min(1, (x - 780) / 90));
    return Math.max(ground(x, river(x).y) + 0.3 + rise * (0.62 - 0.3 * k), x > 760 ? LOW + lowFall(x) + rise : -99);
  };
  const uF = { hMap: { value: hTex }, uT: { value: 0 }, uFoul: { value: 0 } },
    sheetG = new THREE.PlaneGeometry(1, 1, NXF, 1),
    water = new THREE.Mesh(
      sheetG,
      new THREE.ShaderMaterial({
        uniforms: uF,
        side: THREE.DoubleSide,
        transparent: true,
        vertexShader:
          "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `uniform sampler2D hMap; uniform float uT, uFoul; varying vec3 p;
      float h2(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x * 7.13); }
      float vn(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      float line(float v, float w) { float a = fwidth(v) + 1e-4; return 1. - smoothstep(w * a, (w + 1.) * a, abs(v)); }
      void main() {
        float d = p.y - texture2D(hMap, vec2(p.x / ${W}., p.z / ${D}.)).r + (vn(p.xz * .11) - .5) * .5; if (d < 0.) discard;
        vec3 c = mix(mix(vec3(.70, .80, .83), vec3(.72, .67, .56), uFoul), mix(vec3(.50, .66, .73), vec3(.55, .50, .41), uFoul), smoothstep(.5, 8., d));
        vec3 ink = vec3(.106, .141, .196), blue = vec3(.20, .42, .54); float far = 1. - smoothstep(.02, .09, fwidth(p.x) * .05);
        for (int i = 1; i < 5; i++) c = mix(c, blue, line(d - float(i * i) * .42, .35) * (.62 - .1 * float(i)) * far);
        float s = vn(vec2(p.x * .05 - uT * .55, p.z * .55)); c = mix(c, vec3(.95, .97, .97), smoothstep(.76, .80, s) * smoothstep(.8, 2., d) * .8);
        c = mix(c, ink, line(d, 1.5)); gl_FragColor = vec4(c, .96); }`,
      }),
    );
  water.frustumCulled = false;
  water.visible = false;
  water.renderOrder = 1;
  scene.add(water);
  const NS = 90,
    stripG = new THREE.PlaneGeometry(1, 1, NS, 1),
    strip = new THREE.Mesh(stripG, water.material);
  strip.frustumCulled = false;
  strip.visible = false;
  strip.renderOrder = 1;
  scene.add(strip);
  const XE = 872;
  const skirt = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: 0x7f9ba3, side: THREE.DoubleSide }),
  );
  skirt.frustumCulled = false;
  skirt.visible = false;
  scene.add(skirt);
  const setWater = () => {
    const a = sheetG.attributes.position;
    for (let i = 0; i <= NXF; i++) {
      const x = X0F + ((X1F - X0F) * i) / NXF,
        y = LOW + lowFall(x) + rise;
      a.setXYZ(i, x, y, 0);
      a.setXYZ(i + NXF + 1, x, y, D);
    }
    a.needsUpdate = true;
    const b = stripG.attributes.position;
    for (let i = 0; i <= NS; i++) {
      const x = 372 + ((XE - 372) * i) / NS,
        y = levelAt(x),
        R = river(x),
        h = R.w / 2 + 11 + 14 * Math.max(0, Math.min(1, (x - 740) / 60));
      const A8 = beside(x, -h),
        B8 = beside(x, h);
      const g0 = ground(x, R.y),
        q8 = R.w * 0.36,
        gA = ground(...beside(x, -q8)),
        gB = ground(...beside(x, q8)),
        sl = Math.max(-0.3, Math.min(0.3, (gB - gA) / (2 * q8))) * Math.max(0, 1 - rise / 6),
        up8 = Math.max(0, Math.max(gA, gB, g0) - Math.abs(sl) * q8 - g0) * 0.8;
      b.setXYZ(i, A8[0], y + up8 - sl * h, A8[1]);
      b.setXYZ(i + NS + 1, B8[0], y + up8 + sl * h, B8[1]);
    }
    b.needsUpdate = true;
    const p = [],
      L = levelAt(W - 1);
    const quad = (x0, y0, x1, y1) => {
      const g0 = Math.min(L, ground(x0, y0)),
        g1 = Math.min(L, ground(x1, y1));
      p.push(x0, L, y0, x0, g0, y0, x1, L, y1, x1, L, y1, x0, g0, y0, x1, g1, y1);
    };
    for (let y = 0; y < D; y += 8) quad(W, y, W, y + 8);
    for (let x = 860; x < W; x += 10) {
      quad(x, 0, x + 10, 0);
      quad(x, D, x + 10, D);
    }
    skirt.geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    skirt.geometry.attributes.position.needsUpdate = true;
    water.visible = strip.visible = false;
    skirt.visible = rise > 0.05;
    riseU.value = rise;
    siltU.value = silt;
    levelU.value = LOW + rise;
  };
  /* rain. It falls straight, because there is no wind down here either */
  const DROPS = 1500,
    rainG = new THREE.BufferGeometry(),
    rainP = new Float32Array(DROPS * 6),
    rainD = Array.from({ length: DROPS }, () => [rnd() * 2 - 1, rnd(), rnd() * 2 - 1, between(0.75, 1.25)]);
  rainG.setAttribute("position", new THREE.BufferAttribute(rainP, 3));
  const rain = new THREE.LineSegments(
    rainG,
    new THREE.LineBasicMaterial({ color: 0x3d4c5c, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  const dull = document.getElementById("dull");
  const weather = (dt, t) => {
    uF.uT.value = t;
    const to = BRIM[wet],
      gap = to - rise;
    if (Math.abs(gap) > 0.01) {
      rise += Math.sign(gap) * Math.min(Math.abs(gap), dt * (gap > 0 ? 0.62 : 0.85));
      silt = Math.max(silt, wet === 2 || rise > 3 ? rise : 0);
      setWater();
      if (Math.abs(BRIM[wet] - rise) < 0.02) lay(st);
    }
    {
      const b = typeof S !== "undefined" && S && S.bog != null ? S.bog : 0.4,
        // the lake on the map stands where they say it does
        l = typeof S !== "undefined" && S ? Math.max(S.sky === "drought" ? 1 : 0, S.sg ? lev9(S, "drought") * 0.35 : 0) : 0;
      bogU.value += (b - bogU.value) * Math.min(1, dt * 1.2);
      lowU.value += (l - lowU.value) * Math.min(1, dt * 0.5);
      if (typeof S !== "undefined" && S && S.filth != null) polTo.set(murk(S), cinder(S), Math.min(1, ((S.sour || 0) + (S.slag || 0)) / 0.3));
      polU.value.lerp(polTo, Math.min(1, dt * 0.7));
    }
    if (rain.visible) {
      const R = Math.max(130, Math.min(900, cam.position.distanceTo(orbit.target) * 0.42)),
        cx = orbit.target.x,
        cz = orbit.target.z,
        H = R * 0.9,
        len = R * 0.045;
      rainD.forEach((d, i) => {
        d[1] -= (dt * d[3] * 300) / H;
        if (d[1] < 0) {
          d[1] += 1;
          d[0] = rnd() * 2 - 1;
          d[2] = rnd() * 2 - 1;
        }
        const x = cx + d[0] * R,
          y = d[1] * H + orbit.target.y,
          z = cz + d[2] * R;
        rainP.set([x, y, z, x, y + len * d[3], z], i * 6);
      });
      rainG.attributes.position.needsUpdate = true;
    }
  };
  const drowned = (x, y) =>
    rise > 0.05 && x > 350
      ? Math.max(
          0,
          (x < 872 && Math.abs(y - river(x).y) < river(x).w / 2 + 11 ? levelAt(x) : LOW + lowFall(x) + rise) -
            ground(x, y),
        )
      : 0;
  deepAt = drowned;
  const LIMBS = 14,
    N = 190,
    rod = new THREE.CylinderGeometry(1, 1, 1, 7),
    black = new THREE.MeshBasicMaterial({ color: BLACK });
  const limbs = new THREE.InstancedMesh(rod, black, N * LIMBS + 8),
    balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), black, N * 4),
    shades = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.28, depthWrite: false }),
      N,
    );
  for (const m of [limbs, balls, shades, flow, puffs, puffo]) m.frustumCulled = false;
  scene.add(shades, limbs, balls);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UPV = new THREE.Vector3(0, 1, 0),
    dir = new THREE.Vector3(),
    mid = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    I0 = new THREE.Quaternion();
  let li = 0,
    bi = 0;
  const limb = (a, b, r) => {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = dir.length() || 0.01;
    Q.setFromUnitVectors(UPV, dir.multiplyScalar(1 / L));
    limbs.setMatrixAt(
      li++,
      M.compose(mid.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, sc.set(r, L + r * 0.7, r)),
    );
  };
  const ball = (p, x, y, z) => balls.setMatrixAt(bi++, M.compose(mid.set(...p), I0, sc.set(x, y ?? x, z ?? x)));

  /* one body. f is forward, s sideways, u up, all as shares of its height */
  function draw(p, i, h) {
    const T = TALL * p.s * (p.small ? 0.66 : 1),
      ca = Math.cos(p.a),
      sa = Math.sin(p.a),
      at = (f, u, s) => [p.x + (ca * f - sa * s) * T, h + u * T, p.py + (sa * f + ca * s) * T];
    const go = p.go || 0,
      w = p.ph,
      r = 0.031 * T,
      bend = p.do === "kneel";
    const hip = bend ? 0.27 : 0.49 - 0.012 * go * Math.abs(Math.sin(w)),
      lean = bend ? 0.13 : p.do === "hoe" ? 0.17 + 0.05 * Math.sin(w) : p.load ? 0.11 : 0.035 * go,
      sh = hip + (bend ? 0.27 : 0.315);
    for (const s of [-1, 1]) {
      const k = Math.sin(w + (s > 0 ? Math.PI : 0)) * go,
        lift = Math.max(0, Math.cos(w + (s > 0 ? Math.PI : 0))) * go;
      let knee, foot;
      if (bend) {
        knee = at(0.13, 0.03, s * 0.06);
        foot = at(-0.13, 0.03, s * 0.06);
      } else {
        knee = at(k * 0.13 + 0.03 + lift * 0.05, hip * 0.52 + lift * 0.03, s * 0.055);
        foot = at(k * 0.21 - lift * 0.02, 0.02 + lift * 0.07, s * 0.055);
      }
      const top = at(0, hip, s * 0.045);
      limb(top, knee, r * 1.12);
      limb(knee, foot, r * 0.95);
      const S = at(lean, sh - 0.01, s * 0.105);
      let el, hand;
      if (bend) {
        el = at(lean + 0.1, sh - 0.14, s * 0.1);
        hand = at(lean + 0.17, sh - 0.02, s * 0.035);
      } else if (p.do === "hoe") {
        const k2 = Math.sin(w);
        el = at(lean + 0.12, sh - 0.13 + k2 * 0.05, s * 0.1);
        hand = at(lean + 0.24 + (s > 0 ? 0.07 : 0), sh - 0.2 + k2 * 0.12 - (s > 0 ? 0.07 : 0), 0.01);
        if (s > 0) {
          const e2 = at(lean + 0.52, 0.03 + Math.max(0, k2) * 0.34, 0);
          limb(at(lean + 0.1, sh - 0.08 + k2 * 0.12, 0), e2, r * 0.55);
          limb(e2, at(lean + 0.45, Math.max(0, k2) * 0.34 - 0.02, 0), r * 0.9);
        }
      } else if (p.do === "bear") {
        el = at(0.03, sh - 0.16, s * 0.13);
        hand = at(0.1, sh - 0.29, s * 0.12);
      } else if (p.load && s > 0) {
        el = at(lean + 0.07, sh - 0.1, 0.14);
        hand = at(lean - 0.02, sh + 0.03, 0.09);
      } else {
        el = at(lean - k * 0.09, sh - 0.155, s * 0.135);
        hand = at(lean - k * 0.17 + 0.03, sh - 0.3, s * 0.13);
      }
      limb(S, el, r * 0.86);
      limb(el, hand, r * 0.74);
    }
    limb(at(0, hip - 0.01, 0), at(lean, sh, 0), r * 1.75);
    limb(at(lean, sh - 0.01, -0.105), at(lean, sh - 0.01, 0.105), r * 1.05);
    limb(at(lean, sh, 0), at(lean * 1.35 + (bend ? 0.04 : 0), sh + 0.07, 0), r * 0.9);
    ball(at(lean * 1.5 + (bend ? 0.06 : 0.012), sh + (bend ? 0.115 : 0.13), 0), T * 0.062, T * 0.076, T * 0.062);
    if (p.load) ball(at(lean - 0.13, sh - 0.04, 0.02), T * 0.115, T * 0.13, T * 0.115);
    shades.setMatrixAt(
      i,
      M.compose(mid.set(p.x + T * 0.1, h + 0.5, p.py + T * 0.08), I0, sc.set(T * 0.2, 1, T * 0.13)),
    );
  }

  const bearX = { x: 640 };
  window.__orb = orbit;
  window.__cam = cam;
  window.__step = (d) => step(d, (window.__tt = (window.__tt || 40) + d));
  window.__burn = async (y, T) => {
    setYear(y);
    const t0 = performance.now();
    for (let t = 0; t < T; t += 0.12) {
      step(0.12, t);
      if (((t / 0.12) | 0) % 400 === 0) await new Promise((ok) => setTimeout(ok, 0));
    }
    showWear();
    const c = document.createElement("canvas");
    c.width = WW;
    c.height = WH;
    const x = c.getContext("2d"),
      d = x.createImageData(WW, WH);
    for (let i = 0; i < wear.length; i++) {
      d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = wear8[i];
      d.data[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return [c.toDataURL("image/png"), Math.round(performance.now() - t0), people.length];
  };
  let fadeT = 0,
    showT = 0;
  function step(dt, t) {
    for (let k = 0; k < 2 && toWalk.length; k++) {
      const p = toWalk.shift();
      if (!p.to) continue;
      p.path = route(p.at, p.to) || [p.at, p.at];
      p.k = 0;
      p.t = 0;
      p.idle = 0;
      if (p.fresh6 == null) {
        p.fresh6 = 1;
        if (p.job !== "come") p.k = (rnd() * Math.max(1, p.path.length - 1)) | 0;
      }
    }
    weather(dt, t);
    spread(dt, t);
    fadeT += dt;
    if (fadeT > 1) {
      fade(fadeT);
      fadeT = 0;
    }
    showT += dt;
    if (showT > 0.6) {
      showWear();
      showT = 0;
    }
    wheel.userData.spin.rotation.x += dt * 0.62;
    li = bi = 0;
    // the stretcher, slowly, up the far bank to the edge of the Midlands and back round
    bearX.x -= dt * 5;
    if (bearX.x < 400) bearX.x = 690;
    const bs = -1,
      [bx, by] = beside(bearX.x, bs * (river(bearX.x).w / 2 + 14)),
      [cx, cy] = beside(bearX.x - 6, bs * (river(bearX.x - 6).w / 2 + 14)),
      ba = Math.atan2(cy - by, cx - bx);
    people.forEach((p, i) => {
      p.go = 0;
      if (p.do === "walk") {
        if (!p.path) {
          p.path = [p.at, p.at];
          p.k = 0;
          p.t = 0;
          p.idle = 1;
        }
        const a = p.path[p.k],
          b = p.path[p.k + 1];
        if (p.idle) {
        } else if (p.wait > 0) p.wait -= dt;
        else if (!b) {
          p.at = p.path[p.path.length - 1];
          p.wait = between(0.5, 5);
          send(p);
        } else {
          const L = Math.hypot(b.x - a.x, b.y - a.y) || 0.1;
          let slow = 1;
          for (const o of people)
            if (o !== p && o.do === "walk" && Math.abs(o.side - p.side) < 1.3) {
              const ex = o.x - p.x,
                ey = o.py - p.py;
              if (Math.abs(ex) > 8 || Math.abs(ey) > 8) continue;
              const f = ex * Math.cos(p.a) + ey * Math.sin(p.a),
                l = Math.abs(ey * Math.cos(p.a) - ex * Math.sin(p.a));
              if (f > 0.3 && l < 2 && Math.cos(o.a - p.a) > 0.5) slow = Math.min(slow, f < 4 ? 0.3 : 0.75);
            }
          const dw = drowned(p.x, p.py);
          if (dw > 0.5) slow *= Math.max(0.45, 1 - dw * 0.09);
          p.t += (p.v * slow * (p.load ? 0.8 : 1) * dt) / L;
          p.go = 1;
          let da = Math.atan2(b.y - a.y, b.x - a.x) - p.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          p.a += da * Math.min(1, dt * 7);
          if (p.t >= 1) {
            p.k++;
            p.t = 0;
          }
        }
        const c = p.path[p.k],
          d = p.path[p.k + 1] || c,
          t2 = p.t; // keep to the right
        p.x = c.x + (d.x - c.x) * t2 - Math.sin(p.a) * p.side;
        p.py = c.y + (d.y - c.y) * t2 + Math.cos(p.a) * p.side;
        p.h =
          c.up && d.up
            ? c.h + (d.h - c.h) * t2
            : c.up || d.up
              ? Math.max(
                  ground(p.x, p.py),
                  (c.up ? c.h : ground(c.x, c.y)) * (1 - t2) + (d.up ? d.h : ground(d.x, d.y)) * t2,
                )
              : null;
        if (p.go && p.h == null && !(p.x < 336 && Math.abs(ground(p.x, p.py) - map.high + 3) < 0.4))
          tread(p.x, p.py, dt * p.v * 0.0115);
      } else if (p.do === "bear") {
        const f = p.i < 2 ? 9.5 : -9.5,
          s = p.i % 2 ? 3 : -3;
        p.a = ba;
        p.x = bx + Math.cos(ba) * f - Math.sin(ba) * s;
        p.py = by + Math.sin(ba) * f + Math.cos(ba) * s;
        p.go = 0.62;
      } else if (p.do === "hoe") p.ph += dt * 2.4;
      p.ph += dt * (p.go ? 0.9 * (p.do === "bear" ? 6 : p.v) * (p.small ? 1.3 : 1) : 0);
      draw(p, i, p.h ?? ground(p.x, p.py));
    });
    gnatGo?.(t);
    smokes.forEach((s, i) => {
      if (i >= SMAX) return;
      for (let k = 0; k < PUFF; k++) {
        const u = (t * 0.075 + k / PUFF + i * 0.37) % 1,
          r = (s.y > st ? 0 : 1) * s.r * (0.75 + u * 1.9) * Math.min(1, (1 - u) * 5) * (1 + dirtU.value * 0.35) + 0.01,
          x = s.p[0] + Math.sin(k * 2.4 + i) * s.r * u * 1.2,
          z = s.p[2] + Math.cos(k * 3.1 + i) * s.r * u;
        M.compose(mid.set(x, s.p[1] + u * (15 + dirtU.value * 17) * Math.sqrt(s.r), z), I0, sc.set(r, r * 0.9, r));
        puffs.setMatrixAt(i * PUFF + k, M);
        M.compose(mid, I0, s.y > st ? sc.set(0, 0, 0) : sc.set(r + 0.4, r * 0.9 + 0.4, r + 0.4));
        puffo.setMatrixAt(i * PUFF + k, M);
      }
    });
    puffs.instanceMatrix.needsUpdate = puffo.instanceMatrix.needsUpdate = true;
    if (bearing) {
      const bh = ground(bx, by) + TALL * 0.52,
        e = (f, u, s) => [bx + Math.cos(ba) * f - Math.sin(ba) * s, bh + u, by + Math.sin(ba) * f + Math.cos(ba) * s];
      limb(e(-13, 0, -2.2), e(13, 0, -2.2), 0.4);
      limb(e(-13, 0, 2.2), e(13, 0, 2.2), 0.4);
      limb(e(-6.4, 1.2, 0), e(5.2, 1.2, 0), 1.5);
      limb(e(-6, 1.2, -0.8), e(-7.6, 1.1, -0.9), 0.6);
      ball(e(7.4, 1.5, 0), 1.25);
    }
    shades.count = people.length;
    limbs.count = li;
    balls.count = bi;
    rills.forEach((d, i) => {
      d.t = ((((d.t + (d.s * dt * calm()) / d.L) % 0.96) + 0.96) % 0.96) + 0.02;
      const C = map.creeks[d.c],
        f = d.t * (C.length - 1),
        k = Math.floor(f),
        a = C[k],
        b = C[Math.min(C.length - 1, k + 1)],
        u = f - k,
        x = a[0] + (b[0] - a[0]) * u,
        y = a[1] + (b[1] - a[1]) * u;
      Q.setFromAxisAngle(UPV, -Math.atan2(b[1] - a[1], b[0] - a[0]));
      rillM.setMatrixAt(i, M.compose(mid.set(x, ground(x, y) + 0.5, y), Q, sc.set(d.l, 1, 0.5)));
    });
    rillM.instanceMatrix.needsUpdate = true;
    drops.forEach((d, i) => {
      d.x += d.s * dt * calm();
      if (d.x > W - 4) d.x = 372;
      const r = river(d.x),
        y = r.y + d.o * r.w,
        near = d.x < 374;
      Q.setFromAxisAngle(UPV, -r.a);
      flow.setMatrixAt(
        i,
        M.compose(mid.set(d.x, ground(d.x, y) + 0.5, y), Q, sc.set(near ? 0.01 : d.l, 1, near ? 0.01 : 0.75)),
      );
    });
    for (const m of [limbs, balls, shades, flow]) m.instanceMatrix.needsUpdate = true;
  }

  /* ---- where to look from ---- */
  const tall = () => innerHeight > innerWidth * 1.15;
  // on a phone held upright the canyon runs away from you, so that all of it fits
  const VIEWS = {
    all: () =>
      tall()
        ? { at: [735, 48, 362], az: 77, el: 43, d: 3080 * Math.max(1, 0.47 / (innerWidth / innerHeight)) }
        : {
            at: [905, 30, 372],
            az: 13,
            el: 50,
            d: 2620 * Math.max(1, 1.72 / ((innerWidth - (innerWidth >= 900 ? 330 : 0)) / innerHeight)),
          },
    high: () =>
      tall() ? { at: [206, 131, 186], az: 36, el: 42, d: 860 } : { at: [196, 131, 196], az: 44, el: 37, d: 640 },
    mid: () => ({ at: [540, 74, 342], az: 72, el: 27, d: tall() ? 660 : 540 }),
    low: () =>
      tall() ? { at: [1080, 12, 410], az: 58, el: 36, d: 1420 } : { at: [1120, 10, 420], az: 26, el: 32, d: 1040 },
  };
  const eye = (v) => {
    const az = (v.az * Math.PI) / 180,
      el = (v.el * Math.PI) / 180;
    return [
      new THREE.Vector3(...v.at),
      new THREE.Vector3(
        v.at[0] + Math.sin(az) * Math.cos(el) * v.d,
        v.at[1] + Math.sin(el) * v.d,
        v.at[2] + Math.cos(az) * Math.cos(el) * v.d,
      ),
    ];
  };
  let fly = null,
    dirty = 3,
    style = "ink";
  const dressIn = (k) => {
    style = k;
    const ink = k === "ink";
    swaps.forEach((f) => f(ink));
    inInk.visible = ink;
    inColor.visible = !ink;
    scene.background.set(ink ? 0xe9ebe4 : 0xdfe6e7);
    dirty = 3;
  };
  let padTo = [1, 14],
    padNow = [1, 14];
  const press = (k) => {
    shown = k;
  };
  let shown = "all";
  const look = (k, now) => {
    press(k);
    flown = true;
    const [t, p] = eye(VIEWS[k]());
    if (now || still.matches) {
      orbit.target.copy(t);
      cam.position.copy(p);
      fly = null;
    } else fly = { t0: orbit.target.clone(), p0: cam.position.clone(), t, p, k: 0 };
    dirty = 3;
  };
  orbit.addEventListener("start", () => {
    fly = null;
    flown = false;
    window.onMapMove?.();
  });
  orbit.addEventListener("change", () => (dirty = 3));
  let size = "";
  const fit = () => {
    gl.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    innerWidth >= 900
      ? cam.setViewOffset(innerWidth, innerHeight, -205, 0, innerWidth, innerHeight)
      : cam.clearViewOffset();
    dirty = 3;
    const k = tall() ? "t" : "w";
    if (k !== size) {
      size = k;
      if (shown) look(shown, 1);
    }
  };
  /* ================= the canyon, as the simulation has it =================
     sim counts go in, buildings, fields, woods and people come out. Nothing here decides anything */
  const dry = (x, y) => {
    const c = cell(x, y);
    return c === 3 && waterD(x, y) > 5;
  };
  // a random stream for every thing, so the same town comes back in the same places
  const seeded = (k) => {
    let h = 2166136261;
    for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return () => {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
    };
  };
  make.cabin = (P) => {
    const u = 13,
      v = 5,
      h = 6.4;
    box(P, -u, u, -26, 0, -v, v, [0xb4bdb0, 0xaab1b6, 0x8d959c]);
    shadow(P, u, v, 3);
    box(P, -u, u, -8, h, -v, v, [0xe2cda3, 0xcfb98e, 0xa98a5c]);
    for (let y = 1.4; y < h; y += 1.5) thin(() => seg(P(-u, y, v + 0.1), P(u, y, v + 0.1)));
    gable(P, u, v, h, 6.4, 1.4, 0xf4f7f8, 0xdfe6ea, 0xb99f72);
    for (let k = 0; k < 5; k++) {
      const x = -10.4 + k * 5.2;
      windows(P, x - 1.2, x + 0.4, v + 0.15, 0, 1, 1.7, 4.2);
    }
    for (const x of [-7, 1, 9]) stack(P, x, -1.4, h + 2, h + 10, 0.8, x === 1);
  };
  make.turf = (P) => {
    const n = 9,
      R = 6.4,
      g = (h, r) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 6.283;
          return P(Math.cos(a) * r * 1.25, h, Math.sin(a) * r);
        }),
      a = g(-3, R),
      b = g(3.2, R * 0.72),
      t = P(0, 5.2, 0);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face([a[i], a[j], b[j], b[i]], i < 5 ? 0xdfe4dc : 0xb4bdb0);
      face([b[i], b[j], t], 0xf4f7f8);
      seg(a[i], b[i]);
      seg(b[i], b[j]);
      seg(a[i], a[j]);
    }
    face([P(-1.4, -0.5, R * 0.93), P(1.4, -0.5, R * 0.93), P(1.1, 3, R * 0.8), P(-1.1, 3, R * 0.8)], INK);
    if (rnd() < 0.3) stack(P, 1.6, -0.6, 4, 8.6, 0.6);
  };
  make.gran2 = 0;
  make.tall2 = (P) => {
    const s = rnd;
    make.tall((a, b, c) => P(a - 7.6, b, c));
    make.tall((a, b, c) => P(a + 7, b, c));
  };
  make.well = (P) => {
    for (let i = 0; i < 8; i++) {
      const q = (k, h, r) => P(Math.cos(k * 0.785) * r, h, Math.sin(k * 0.785) * r);
      face([q(i, -2, 2.6), q(i + 1, -2, 2.6), q(i + 1, 2.4, 2.6), q(i, 2.4, 2.6)], 0xdfe4e5);
      face([q(i, 2.4, 2.6), q(i + 1, 2.4, 2.6), P(0, 2.2, 0)], 0x4d8aa8);
      seg(q(i, 2.4, 2.6), q(i + 1, 2.4, 2.6));
      if (i % 2) seg(q(i, 0, 2.6), q(i, 2.4, 2.6));
    }
    seg(P(-3.4, 0, 0), P(-3.4, 7, 0));
    seg(P(-3.4, 7, 0), P(3, 9.4, 0));
    seg(P(2, 9, 0), P(2, 3, 0));
    const H2 = (a, b, c) => P(a + 5, b, c + 5);
    box(H2, -1.6, 1.6, -2, 5, -1.6, 1.6, [0xb39a69, 0xe2cda3, 0xc9a978]);
  };
  delete make.gran2;
  make.camp = (P) => {
    box(P, -5, 5, -3, 5, -4, 4, [0xe2cda3, 0xcfb98e, 0xa98a5c]);
    gable(P, 5, 4, 5, 4.6, 1, 0xcdb27c, 0x9c8453, 0xb99f72);
    windows(P, -1, 1, 4.1, 0, 1, 2, 3.6);
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 3 - k; j++)
        box(P, 7, 17, k * 2, k * 2 + 1.9, -3 + j * 2.1 + k, -1.2 + j * 2.1 + k, [0xd9bf8c, 0xc9a978, 0xecd9b0]);
  };
  make.mill = (P) => {
    const n = 12,
      R = 9,
      q = (i, r, u) => P(Math.cos((i / n) * 6.283) * r, 5 + Math.sin((i / n) * 6.283) * r, u);
    for (let i = 0; i < n; i++) {
      for (const u of [-1.6, 1.6]) {
        face([q(i, R, u), q(i + 1, R, u), q(i + 1, R - 1.8, u), q(i, R - 1.8, u)], 0xe6cfa3);
        seg(q(i, R, u), q(i + 1, R, u));
        if (i % 2) seg(q(i, R, u), P(0, 5, u));
      }
      const b = [q(i, R, -1.6), q(i, R, 1.6), q(i + 0.4, R - 2.6, 1.6), q(i + 0.4, R - 2.6, -1.6)];
      face(b, 0xc9a978);
      loop(b);
    }
  };
  {
    const pale = [0xe9ebe4, 0xf2f3ee, 0xc3c8ca],
      brick = [0xb98a6a, 0xc79a78, 0x8c6449],
      wood = [0xe2cda3, 0xcfb98e, 0xa98a5c];
    make.san = (P) => {
      const v = 7.5;
      shadow(P, 14, v, 6);
      box(P, -14, 14, -7, 9, -v, v, pale);
      for (const s of [-1, 1]) {
        const Q = (a, b, c) => P(a + s * 9, b, c);
        gable(Q, 5, v, 9, 4.5, 1, 0xe4e6e0, 0xaab1b6, 0xe9ebe4);
      }
      box(P, -4.5, 4.5, -7, 16, -v - 0.6, v + 0.8, pale);
      gable(P, 4.5, v + 0.8, 16, 5, 1, 0xe4e6e0, 0xaab1b6, 0xe9ebe4);
      windows(P, -13, -5.5, v + 0.15, 1.6, 4, 1.2, 5);
      windows(P, 5.5, 13, v + 0.15, 1.6, 4, 1.2, 5);
      windows(P, -1.6, 1.6, v + 1, 0, 1, 2.6, 5);
      windows(P, -3.4, 3.4, v + 1, 9, 3, 1.2, 3.6);
      stack(P, 11, -4, 10, 19, 1);
    };
    make.bath = (P) => {
      const u = 11,
        v = 8,
        h = 7,
        n = 7,
        a = (i, y) => {
          const t = (i / n) * 3.1416;
          return P(-u + ((1 - Math.cos(t)) / 2) * 2 * u, h + Math.sin(t) * 6.6, y);
        };
      shadow(P, u, v, 5);
      box(P, -u, u, -7, h, -v, v, brick);
      for (let i = 0; i < n; i++) {
        face([a(i, v), a(i + 1, v), a(i + 1, -v), a(i, -v)], i < n / 2 ? 0xe6ecee : 0xaab7bd);
        seg(a(i, v), a(i + 1, v));
        seg(a(i, -v), a(i + 1, -v));
        if (i) thin(() => seg(a(i, v), a(i, -v)));
      }
      for (const y of [v, -v])
        face(
          Array.from({ length: n + 1 }, (_, i) => a(i, y)),
          0xc79a78,
        );
      windows(P, -9.5, 9.5, v + 0.15, 0.6, 5, 2, 4.6);
      stack(P, 7, -5, 9, 20, 1.3);
      stack(P, -7, -5, 9, 17, 1.1);
    };
    make.mkt = (P) => {
      const u = 18,
        v = 12,
        h = 8;
      shadow(P, u, v, 5);
      for (let x = -17; x <= 17; x += 6.8)
        for (const y of [-11, 0, 11]) box(P, x - 0.7, x + 0.7, -7, h, y - 0.7, y + 0.7, wood);
      for (let k = 0; k < 9; k++) {
        const x = -14.5 + (k % 5) * 7 + (k > 4 ? 3 : 0),
          y = k > 4 ? -5 : 6;
        box(P, x - 2.2, x + 2.2, -3, 2.4, y - 1.5, y + 1.5, [
          [0xe3cb82, 0xf0ece0, 0xb4614a][k % 3],
          0xd9bf8c,
          0xb39a69,
        ]);
      }
      for (const [c0, c1, s] of [
        [0xf4f7f8, 0xdfe6ea, 1],
        [0xdfe6ea, 0xaab7bd, -1],
      ]) {
        const l = [P(-u - 1, h - 1, s * (v + 2)), P(u + 1, h - 1, s * (v + 2)), P(u + 1, 16, 0), P(-u - 1, 16, 0)];
        face(l, s > 0 ? c0 : c1);
        loop(l);
        thin(() => {
          for (let x = -u; x <= u; x += 3.6) seg(P(x, h - 1, s * (v + 2)), P(x, 16, 0));
        });
      }
      box(P, -9, 9, 14, 18, -3, 3, wood);
      gable(P, 9, 3, 18, 3.4, 1, 0xf4f7f8, 0xdfe6ea, 0xb99f72);
    };
    make.cistern = (P) => {
      const n = 14,
        q = (i, h, R) => P(Math.cos(i * 0.4488) * R, h, Math.sin(i * 0.4488) * R);
      shadow(P, 6.5, 6.5, 3);
      for (let i = 0; i < n; i++) {
        face([q(i, -7, 7), q(i + 1, -7, 7), q(i + 1, 7, 7), q(i, 7, 7)], i < 7 ? 0xdfe4e5 : 0xb4babd);
        face([q(i, 7, 7.6), q(i + 1, 7, 7.6), P(0, 11, 0)], i < 7 ? 0xf4f7f8 : 0xdfe6ea);
        seg(q(i, 7, 7.6), q(i + 1, 7, 7.6));
        if (i % 2) {
          seg(q(i, -2, 7), q(i, 7, 7));
          seg(q(i, 7, 7.6), P(0, 11, 0));
        }
      }
      box(P, -1.4, 1.4, 9.6, 13, -1.4, 1.4, wood);
    };
    make.hearth = (P) => {
      const u = 11,
        v = 7;
      shadow(P, u, v, 5);
      box(P, -u, u, -9, 7, -v, v, [0xdfe4e5, 0xc3c8ca, 0x8d959c]);
      gable(P, u, v, 7, 7, 1.4, 0xf4f7f8, 0xdfe6ea, 0xb4babd);
      windows(P, -9, -3, v + 0.15, 2, 2, 1.4, 3);
      windows(P, 3, 9, v + 0.15, 2, 2, 1.4, 3);
      windows(P, -1.8, 1.8, v + 0.15, 0, 1, 3, 5);
      box(P, -3, 3, 9, 22, -2.6, 2.6, [0xc3c8ca, 0xaab1b6, 0x6f7780]);
      smokes.push({ p: P(0, 22, 0), r: 1.7, y: nowYr });
    };
    make.levee = (P) => {
      const u = 19,
        a = 4,
        b = 1.8,
        h = 6;
      shadow(P, u, a, 2);
      const F2 = [P(-u, -3, a), P(u, -3, a), P(u, h, b), P(-u, h, b)],
        B2 = [P(-u, -3, -a), P(u, -3, -a), P(u, h, -b), P(-u, h, -b)],
        T2 = [P(-u, h, b), P(u, h, b), P(u, h, -b), P(-u, h, -b)];
      face(F2, 0xcfd3d0);
      face(B2, 0xaab1b6);
      face(T2, 0xf4f5ef);
      [F2, B2, T2].forEach(loop);
      for (const s of [-1, 1]) {
        const E = [P(s * u, -3, a), P(s * u, h, b), P(s * u, h, -b), P(s * u, -3, -a)];
        face(E, 0xb4babd);
        loop(E);
      }
      thin(() => {
        for (const [k, w] of [
          [0, 3.2],
          [3, 2.5],
        ]) {
          for (const s of [1, -1]) seg(P(-u, k, s * w), P(u, k, s * w));
        }
        for (let x = -u + 3; x < u; x += 5) for (const s of [1, -1]) seg(P(x, 0, s * 3.2), P(x, 3, s * 2.5));
      });
    };
    make.smokeh = (P) => {
      const u = 8,
        v = 5.6,
        h = 8;
      shadow(P, u, v, 4);
      box(P, -u, u, -4, h, -v, v, [0xc9a978, 0xb39a69, 0x8c7449]);
      planks(P, -u, u, v + 0.1, 0, h, 1.8);
      windows(P, -1.6, 1.6, v + 0.2, 0, 1, 2.8, 5);
      gable(P, u, v, h, 6, 1.4, 0xcdb27c, 0x9c8453, 0xb39a69);
      box(P, -u + 2, u - 2, 12, 14.6, -1.4, 1.4, [0xcdb27c, 0x9c8453, 0x8c7449]);
      for (const x of [-4, 0, 4]) smokes.push({ p: P(x, 14.6, 0), r: 0.8, y: nowYr });
    };
    const extr = (P, poly, v0, v1, front, side, hat) => {
      const n = poly.length;
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % n],
          up = p[0] - q[0];
        face([P(p[0], p[1], v0), P(q[0], q[1], v0), P(q[0], q[1], v1), P(p[0], p[1], v1)], side(up, (p[1] + q[1]) / 2));
      });
      const F = poly.map((p) => P(p[0], p[1], v1)),
        B = poly.map((p) => P(p[0], p[1], v0));
      face(F, front);
      face(B, front);
      loop(F);
      loop(B);
      if (hat) hat();
    };
    const log9 = (P, u, h, r, v0, v1) => {
      const n = 12,
        c = Array.from({ length: n }, (_, i) => [
          u + Math.cos((i * 6.2832) / n) * r,
          h + Math.sin((i * 6.2832) / n) * r,
        ]);
      extr(P, c, v0, v1, 0xeee0c2, (up, m) => (m > h + r * 0.3 ? 0xf6f5ee : m > h - r * 0.2 ? 0xe2ddd0 : 0xb9b5a8));
      for (const k of [0, 3, 6]) seg(P(...c[k], v0), P(...c[k], v1));
      thin(() => {
        const q = Array.from({ length: 9 }, (_, i) =>
          P(u + Math.cos(i * 0.698) * r * 0.5, h + Math.sin(i * 0.698) * r * 0.5, v1 + 0.1),
        );
        loop(q);
        for (let j = 0; j < 4; j++) {
          const t = 0.35 + j * 0.45,
            x = u + Math.cos(t) * r * 1.01,
            y = h + Math.sin(t) * r * 1.01,
            a = v0 + ((j * 37) % 10) * 0.5,
            b = a + 5 + ((j * 13) % 6);
          seg(P(x, y, a), P(x, y, Math.min(v1 - 1, b)));
        }
        for (let j = 0; j < 7; j++) {
          const t = 0.05 + j * 0.07,
            x = u + Math.cos(t) * r * 1.01,
            y = h + Math.sin(t) * r * 1.01;
          seg(P(x, y, v0 + ((j * 5) % 4)), P(x, y, v1 - 2 - ((j * 7) % 6)));
        }
      });
    };
    make._log = log9;
    const post = (P, u, v, h0, h1, w = 0.8) =>
      box(P, u - w, u + w, h0, h1, v - w, v + w, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
    const skirt = (P, u, v) => {
      for (const s of [-1, 1]) {
        face([P(-u, 0.3, s * v), P(u, 0.3, s * v), P(u, -14, s * v), P(-u, -14, s * v)], 0xc3c5c0);
        face([P(s * u, 0.3, -v), P(s * u, 0.3, v), P(s * u, -14, v), P(s * u, -14, -v)], 0xc3c5c0);
      }
    };
    /* what is in it, a piece at a time */
    make.yard = (P) => {
      const u = 21,
        v = 11,
        n = P.q?.n ?? 7,
        g = [P(-u, 0.4, v), P(u, 0.4, v), P(u, 0.4, -v), P(-u, 0.4, -v)];
      skirt(P, u, v);
      face(g, 0xe6dfcc);
      loop(g);
      thin(() => {
        for (let i = 0; i < 16; i++) {
          const x = -19 + ((i * 17) % 38),
            y = -9 + ((i * 7) % 18);
          seg(P(x, 0.5, y), P(x + 2.4, 0.5, y + 0.5));
        }
      });
      for (const s of [-1, 1]) for (const w of [-6, 6]) post(P, s * 19.4, w, -4, 13);
      let k = n;
      [5, 4, 3].forEach((m, q) => {
        for (let i = 0; i < m && k > 0; i++, k--) log9(P, (i - (4 - q) / 2) * 7.3, 4 + q * 6.35, 3.6, -9.5, 9.5);
      });
    };
    make.store = (P) => {
      const u = 16,
        v = 9,
        h = 15,
        n = P.q?.n ?? 6;
      shadow(P, u, v, 4);
      skirt(P, u, v);
      const g = [P(-u, 0.4, v), P(u, 0.4, v), P(u, 0.4, -v), P(-u, 0.4, -v)];
      face(g, 0xf4f5f0);
      loop(g);
      box(P, -u, u, 0.4, 8, -v, -v + 1, [0xf4f5f0, 0xeceee9, 0xaab1b6]);
      thin(() => {
        for (let x = -15; x < 16; x += 3) seg(P(x, 1, -v + 1.1), P(x, 8, -v + 1.1));
      });
      for (const x of [-15.2, 15.2]) {
        post(P, x, v - 1.6, 0.4, h + 6);
        post(P, x, -v + 1, 0.4, h + 3);
      }
      let k = n;
      [4, 3, 2, 1].forEach((m, q) => {
        for (let i = 0; i < m && k > 0; i++, k--) {
          const c = (i - (m - 1) / 2) * 7.2,
            y = 0.6 + q * 3.7;
          extr(
            P,
            [
              [c - 3.4, y],
              [c + 3.4, y],
              [c + 2.4, y + 3.6],
              [c - 2.4, y + 3.6],
            ],
            -6,
            7,
            0x4b545f,
            (up, d) => (d > y + 3 ? 0x8d959c : 0x6f7780),
          );
        }
      });
      const R = [
          P(-u - 1.6, h + 7, v - 1),
          P(u + 1.6, h + 7, v - 1),
          P(u + 1.6, h + 3, -v - 1),
          P(-u - 1.6, h + 3, -v - 1),
        ],
        E = [R[0], R[1], P(u + 1.6, h + 5.6, v - 1), P(-u - 1.6, h + 5.6, v - 1)];
      face(E, 0xaab1b6);
      loop(E);
      face(R, 0xc9cfd1);
      loop(R);
      thin(() => {
        for (let x = -u; x <= u; x += 2.6) seg(P(x, h + 7, v - 1), P(x, h + 3, -v - 1));
      });
    };
    const sack = (P, c, y, z0, z1, bad) => {
      extr(
        P,
        [
          [c - 4.4, y],
          [c + 4.4, y],
          [c + 5, y + 2.6],
          [c + 3.6, y + 5.6],
          [c - 3.6, y + 5.6],
          [c - 5, y + 2.6],
        ],
        z0,
        z1,
        bad ? 0xa3abb1 : 0xdfc476,
        (up, m) => (bad ? (m > y + 4 ? 0xc3bfb6 : 0x8d959c) : m > y + 4 ? 0xf0e2b2 : 0xdfc476),
      );
      thin(() => {
        seg(P(c - 2.6, y + 1.4, z1 + 0.2), P(c - 1.6, y + 4, z1 + 0.2));
        seg(P(c + 1, y + 1.2, z1 + 0.2), P(c + 3, y + 1.6, z1 + 0.2));
      });
    };
    make.gran = (P) => {
      const u = 16,
        v = 9,
        b = 4,
        h = 24,
        n = P.q?.n ?? 5,
        g = P.q?.g ?? 0,
        o = P.q?.o ?? 0;
      shadow(P, u, v, 5);
      for (const x of [-14, 0, 14]) for (const y of [-7, 7]) post(P, x, y, -10, b, 1);
      box(P, -u, u, b - 1, b + 0.6, -v, v, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
      box(P, -u, u, b, h, -v, -v + 1, [0xdfe2de, 0x4b545f, 0xaab1b6]);
      for (const s of [-1, 1]) {
        const w = [P(s * u, b, -v), P(s * u, b, v), P(s * u, h, v), P(s * u, h, -v)];
        face(w, s > 0 ? 0xe2ddd0 : 0xc3c5c0);
        loop(w);
        thin(() => {
          for (let y = b + 2.4; y < h; y += 2.4) seg(P(s * u * 1.005, y, -v), P(s * u * 1.005, y, v));
        });
      }
      let k = 0;
      for (let q = 0; q < 3; q++)
        for (let i = 0; i < 3 && k < n; i++, k++) sack(P, (i - 1) * 10, b + 0.8 + q * 6.2, -7, 6.5, k < g);
      for (const x of [-u + 0.6, -5, 5, u - 0.6]) post(P, x, v - 0.6, b, h, 0.7);
      for (let i = 0; i < o; i++) sack(P, -12 + (i % 3) * 11 + (i > 2 ? 5 : 0), i > 2 ? 5.6 : 0, 12, 19, i < o * 0.6);
      gable(P, u, v, h, 6, 1.4, 0xf4f7f8, 0xdfe6ea, 0xe2ddd0);
      thin(() => {
        for (let x = -u; x <= u; x += 2.7) seg(P(x, h + 0.1, v + 1.2), P(x, h + 3.6, 5));
      });
    };
    make.oreheap = (P) => {
      const n = P.q?.n ?? 6;
      let k = n;
      [5, 4, 3, 2].forEach((m, q) => {
        for (let i = 0; i < m && k > 0; i++, k--) {
          const c = (i - (m - 1) / 2) * 4.6 + ((i * 7 + q * 3) % 3) * 0.4,
            y = q * 3.1,
            z = ((i * 5 + q) % 3) - 1;
          extr(
            P,
            [
              [c - 2.6, y],
              [c + 2.4, y],
              [c + 2.9, y + 2],
              [c + 0.6, y + 3.9],
              [c - 2.2, y + 2.8],
            ],
            z - 2.6,
            z + 2.6,
            [0x8d959c, 0xa3abb1, 0x767e87][(i + q) % 3],
            (up, d) => (d > y + 2 ? 0xa3abb1 : 0x6f7780),
          );
        }
      });
    };
    // boards, in bundles, with sticks between them so that they dry
    make.lumb = (P) => {
      const u = 21,
        v = 11,
        n = P.q?.n ?? 7,
        g = [P(-u, 0.4, v), P(u, 0.4, v), P(u, 0.4, -v), P(-u, 0.4, -v)];
      skirt(P, u, v);
      face(g, 0xe6dfcc);
      loop(g);
      let k = n;
      for (let q = 0; q < 4 && k > 0; q++)
        for (let i = 0; i < 3 && k > 0; i++, k--) {
          const x = (i - 1) * 13.4,
            h = 1 + q * 4.3;
          for (const s of [-6, 6])
            box(P, x - 5.4, x + 5.4, h - 0.6, h, s - 0.5, s + 0.5, [0xc9a978, 0xa4875b, 0x8c7449]);
          box(P, x - 5.8, x + 5.8, h, h + 3.6, -9.4, 9.4, [0xf0e2b2, 0xdfc476, 0xc9a978]);
          thin(() => {
            for (const y of [1.2, 2.4]) {
              seg(P(x - 5.8, h + y, 9.5), P(x + 5.8, h + y, 9.5));
              seg(P(x + 5.9, h + y, -9.4), P(x + 5.9, h + y, 9.4));
            }
            for (let j = -4; j < 6; j += 2.9) {
              seg(P(x + j, h, 9.5), P(x + j, h + 3.6, 9.5));
              if (q === 3 || k <= 3) seg(P(x + j, h + 3.7, -9.4), P(x + j, h + 3.7, 9.4));
            }
          });
        }
    };
    // an open shed on posts, a bench down the middle, and what is waiting beside it
    make.saw = (P) => {
      const n = P.q?.n ?? 4,
        u = 11,
        v = 8,
        h = 10,
        O = (a, b, c) => P(a - 5, b, c);
      shadow(O, u, v, 5);
      face([O(-u, 0.3, v), O(u, 0.3, v), O(u, 0.3, -v), O(-u, 0.3, -v)], 0xe6dfcc);
      for (const x of [-10, 0, 10]) for (const y of [-7, 7]) post(O, x, y, -8, h, 0.8);
      box(O, -u, u, 0.4, h, -v, -v + 0.8, [0xe2cda3, 0xcfb98e, 0xa98a5c]);
      planks(O, -u, u, -v + 0.9, 0.6, h, 1.8);
      box(O, -9, 9, 2.4, 3.6, -1.6, 1.6, [0xe2cda3, 0xc9a978, 0xa4875b]);
      {
        const c = Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * 3.1416;
          return O(2 + Math.cos(a) * 3.8, 3.6 + Math.sin(a) * 3.8, 0);
        });
        face(c, 0x4b545f);
        loop(c);
      }
      log9(O, -5, 5.2, 1.6, -1.2, 1.2);
      gable(O, u, v, h, 6.4, 1.6, 0xcdb27c, 0x9c8453, 0xb99f72);
      let k = n;
      [3, 2, 1].forEach((m, q) => {
        for (let i = 0; i < m && k > 0; i++, k--) log9(P, 11.5 + (i - (m - 1) / 2) * 4.6, 2.3 + q * 4, 2.2, -8, 8);
      });
    };
    make.grave = (P) => {
      const u = 16,
        v = 10,
        n = P.q?.n ?? 6;
      for (const s of [-1, 1]) {
        for (let x = -u; x <= u; x += 4)
          box(P, x - 0.4, x + 0.4, -3, 3.4, s * v - 0.4, s * v + 0.4, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
        seg(P(-u, 2.4, s * v), P(u, 2.4, s * v));
        for (let y = -v; y <= v; y += 5)
          box(P, s * u - 0.4, s * u + 0.4, -3, 3.4, y - 0.4, y + 0.4, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
        seg(P(s * u, 2.4, -v), P(s * u, 2.4, v));
      }
      for (let k = 0; k < n; k++) {
        const x = -13 + (k % 6) * 5.2,
          y = -6.4 + ((k / 6) | 0) * 6,
          h = 5 + ((k * 7) % 3),
          Q9 = (a, b, c) => P(x + a, b, y + c);
        if (k % 3 === 1) {
          box(Q9, -0.45, 0.45, -1, h + 1, -0.35, 0.35, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
          box(Q9, -1.7, 1.7, h - 2, h - 1.1, -0.35, 0.35, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
        } else box(Q9, -1.5, 1.5, -1, h - 1, -0.45, 0.45, [0xf4f5f0, 0xdfe4e5, 0xaab1b6]);
        thin(() => {
          seg(Q9(-1.6, 0.3, 1), Q9(-1.6, 0.3, 4));
          seg(Q9(1.6, 0.3, 1), Q9(1.6, 0.3, 4));
          seg(Q9(-1.6, 0.3, 4), Q9(1.6, 0.3, 4));
        });
      }
    };
    make.pyre = (P) => {
      shadow(P, 7, 6, 2);
      for (let q = 0; q < 4; q++)
        for (const s of [-1, 0, 1]) {
          const w = 7 - q * 0.8;
          q % 2
            ? box(P, s * 3.4 - 1, s * 3.4 + 1, q * 2, q * 2 + 2, -w, w, [0xe2cda3, 0xc9a978, 0xa4875b])
            : box(P, -w, w, q * 2, q * 2 + 2, s * 3.4 - 1, s * 3.4 + 1, [0xe2cda3, 0xc9a978, 0xa4875b]);
        }
      smokes.push({ p: P(0, 9, 0), r: 1.7, y: nowYr });
    };
    make.meet = (P) => {
      const u = 14,
        v = 9,
        h = 11;
      shadow(P, u, v, 6);
      box(P, -u, u, -7, h, -v, v, [0xcfc8b9, 0xddd6c7, 0xa39c8d]);
      gable(P, u, v, h, 10, 1.6, 0xcdb27c, 0x9c8453, 0xcfc8b9);
      windows(P, -12, -4, v + 0.15, 3, 3, 1.4, 6);
      windows(P, 4, 12, v + 0.15, 3, 3, 1.4, 6);
      windows(P, -2.6, 2.6, v + 0.2, 0, 1, 4.4, 7.4);
      box(P, -3, 3, 17, 27, -3, 3, wood);
      windows(P, -2, 2, 3.1, 20, 1, 2.6, 4);
      const T = [P(-4, 27, 4), P(4, 27, 4), P(4, 27, -4), P(-4, 27, -4)],
        t = P(0, 36, 0);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        face([T[i], T[j], t], i < 2 ? 0xdfe6ea : 0xaab7bd);
        seg(T[i], t);
        seg(T[i], T[j]);
      }
    };
  }
  Object.assign(SIZE, {
    saw: [17, 9],
    lumb: [21, 11],
    grave: [16, 10],
    pyre: [8, 8],
    yard: [21, 11],
    store: [16, 9],
    gran: [16, 9],
    oreheap: [9, 5],
    cistern: [7.6, 7.6],
    hearth: [12, 8],
    levee: [19, 4.5],
    smokeh: [9, 7],
    san: [15, 9],
    bath: [12, 9],
    mkt: [19, 13],
    meet: [15, 11],
    cabin: [13.6, 6],
    turf: [8, 7],
    camp: [10, 6],
    mill: [9, 2],
    tall2: [15, 7],
    well: [5, 5],
  });
  /* what people put up without asking: close to the work, thinner the further off, wherever nobody has built */
  const clash = (q, f, gap) => solid.some((b) => over8(q, f, b, b.s, gap)),
    free8 = (q, f, z) => {
      for (const [a, b] of [[0, 0], ...corner(q, f).map(([X, Y]) => [X - q.x, Y - q.y])])
        if (cell(q.x + a, q.y + b) !== z + 1) return false;
      return true;
    };
  const FIND = {
    pyre(R, S) {
      for (let t = 0; t < 400; t++) {
        const x = 800 + R() * (80 + t),
          y = river(x).y + (R() < 0.5 ? -1 : 1) * (60 + R() * (60 + t * 0.5)),
          q = { x, y, a: 0.4 };
        if (
          free8(q, [9, 9], 2) &&
          dry(x, y) &&
          !clash(q, [14, 14], 2) &&
          !S.land.some((p) => p.s !== "o" && Math.hypot(p.x - x, p.y - y) < RP + 14)
        )
          return q;
      }
      return null;
    },
    shack(R, S) {
      const J = S.P.filter((p) => p.k === "works");
      for (let t = 0; t < 140; t++) {
        const o = J.length ? J[(R() * J.length) | 0] : { x: 398, y: 270 },
          d = 17 + (R() + R()) * R() * (56 + t * 0.7),
          a = R() * 6.283,
          q = { x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, a: R() * 6.283 };
        if (free8(q, SIZE.shack, 1) && !clash(q, SIZE.shack, -0.2)) return q;
      }
      return null;
    },
    turf(R, S) {
      const J = S.P.filter((p) => p.k === "mine");
      for (let t = 0; t < 140; t++) {
        const o = J[(R() * J.length) | 0];
        if (!o) return null;
        const d = 20 + R() * (30 + t * 0.6),
          a = R() * 6.283,
          q = { x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, a: R() * 6.283 };
        if (free8(q, [6, 5], 0) && !clash(q, SIZE.turf, 0.5)) return q;
      }
      return null;
    },
    // huts in rings, a ring to a farm, with the middle left open
    hut(R, S, i) {
      const J = S.land.filter((p) => p.s !== "o");
      for (let t = 0; t < 160; t++) {
        const o = J[(R() * J.length) | 0];
        if (!o) return null;
        const g = seeded("ring" + o.x + o.y + ((t / 60) | 0)),
          A = g() * 6.283,
          D2 = RP + 27,
          cx = o.x + Math.cos(A) * D2,
          cy = o.y + Math.sin(A) * D2,
          k = (R() * 7) | 0,
          a = k * 0.898 + A,
          q = { x: cx + Math.cos(a) * 19, y: cy + Math.sin(a) * 19, a: a + 1.57 };
        if (
          cell(cx, cy) !== 3 ||
          !dry(q.x, q.y) ||
          S.land.some((p) => p.s !== "o" && Math.hypot(p.x - q.x, p.y - q.y) < RP + 6)
        )
          continue;
        if (!clash(q, [6.6, 6.6], 0.4)) return q;
      }
      return null;
    },
  };
  const LEVELG = [0, 1, 2, 3].map(() => ({ g: new THREE.Group(), list: [], dirty: 0 }));
  LEVELG.forEach((l) => scene.add(l.g));
  const inkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true }),
    wallM = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
    });
  grime(wallM);
  let placed = {};
  const ZOF = {
    saw: 3,
    lumb: 3,
    grave: 3,
    pyre: 2,
    yard: 3,
    store: 3,
    gran: 3,
    oreheap: 3,
    mine: 0,
    cabin: 0,
    turf: 0,
    sick: 0,
    cistern: 0,
    hearth: 0,
    levee: 2,
    smokeh: 2,
    san: 1,
    bath: 1,
    mkt: 1,
    meet: 1,
    smelt: 1,
    works: 1,
    forge: 1,
    barrack: 1,
    tall: 1,
    shack: 1,
    mill: 1,
    tall2: 1,
    well: 1,
    stilt: 2,
    round: 2,
    gran: 2,
    camp: 2,
  };
  const bake = (kind, q) => {
    const was = [tri, col, pen, fine, seed],
      sm = smokes.length;
    tri = [];
    col = [];
    pen = [];
    fine = [];
    seed = (q.x * 7919 + q.y * 104729) >>> 0;
    const big = kind === "mine" ? 1.4 : 1,
      h =
        kind === "mine"
          ? ground(q.x + Math.cos(q.a) * 9, q.y + Math.sin(q.a) * 9)
          : kind === "yard" || kind === "lumb" || kind === "store"
            ? Math.max(...corner(q, SIZE[kind]).map(([a, b]) => ground(a, b)), ground(q.x, q.y))
            : ground(q.x, q.y),
      P1 = place(q.x, q.y, q.a + (kind === "mine" ? 0 : Math.PI), h),
      P = (u, k, v) => P1(u * big, k * big, v * big);
    P.h = h;
    P.big = big;
    P.q = q;
    shade9 = [];
    make[kind](P);
    const o = {
      g: new Float32Array(shade9),
      p: new Float32Array(tri),
      c: new Float32Array(paperize(col)),
      e: new Float32Array(pen),
      f: new Float32Array(fine),
      s: smokes.splice(sm),
    };
    shade9 = null;
    [tri, col, pen, fine, seed] = was;
    return o;
  };
  const add = (key, kind, q) => {
    const b = {
      x: q.x,
      y: q.y,
      a: q.a || 0,
      id: q.id,
      side: q.side,
      kind,
      k: kind,
      s: kind === "round" ? [7.4, 7.4] : SIZE[kind],
      soft: kind === "shack" || kind === "round",
      m: bake(kind, q),
    };
    b.R = Math.hypot(...b.s);
    const A = b.a + (kind === "mine" ? 0 : -Math.PI / 2 + Math.PI * 0),
      r = b.s[1] + 4;
    b.door = { x: b.x + Math.cos(A) * r, y: b.y + Math.sin(A) * r };
    solid.push(b);
    (placed[key] ??= []).push(b);
    const L = LEVELG[ZOF[kind]];
    L.list.push(b);
    L.dirty = 1;
    return b;
  };
  const drop = (key, one) => {
    const b = one || placed[key].pop();
    if (one) placed[key].splice(placed[key].indexOf(one), 1);
    solid.splice(solid.indexOf(b), 1);
    const L = LEVELG[ZOF[b.kind]];
    L.list.splice(L.list.indexOf(b), 1);
    L.dirty = 1;
  };
  const shadeM = new THREE.MeshBasicMaterial({
    color: INK,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const commit = () => {
    let any = 0;
    for (const L of LEVELG) {
      if (!L.dirty) continue;
      L.dirty = 0;
      if (L !== LEVELG[3]) any = 1;
      for (const o of [...L.g.children]) {
        o.geometry.dispose();
        L.g.remove(o);
      }
      const join = (k) => {
          let n = 0;
          for (const b of L.list) n += b.m[k].length;
          const a = new Float32Array(n);
          n = 0;
          for (const b of L.list) {
            a.set(b.m[k], n);
            n += b.m[k].length;
          }
          return new THREE.BufferAttribute(a, 3);
        },
        G2 = (a) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", a);
          return g;
        },
        g = G2(join("p"));
      g.setAttribute("color", join("c"));
      L.g.add(
        new THREE.Mesh(G2(join("g")), shadeM),
        new THREE.Mesh(g, wallM),
        new THREE.LineSegments(G2(join("e")), inkLine),
        new THREE.LineSegments(G2(join("f")), fineInk),
      );
    }
    if (any) {
      smokes.length = 0;
      for (const L of LEVELG) for (const b of L.list) smokes.push(...b.m.s);
      if (smokes.length > SMAX) {
        smokes.sort((a, b) => b.r - a.r);
        smokes.length = SMAX;
      }
      const so = puffs.geometry.attributes.soot;
      smokes.forEach((s, i) => {
        s.y = 0;
        so.array.fill(s.p[0] > 345 && s.p[0] < 760 ? (s.r > 1.6 ? 1 : 0.62) : 0.12, i * PUFF, i * PUFF + PUFF);
      });
      so.needsUpdate = true;
      puffs.count = puffo.count = smokes.length * PUFF;
    }
    return any;
  };

  /* the woods, a tree at a time. A tree is there until somebody cuts it or builds on it */
  const lone = [],
    h9 = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    clump = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return (h9(i, j) * (1 - a) + h9(i + 1, j) * a) * (1 - b) + (h9(i, j + 1) * (1 - a) + h9(i + 1, j + 1) * a) * b;
    };
  const treesAt = [];
  {
    const R = seeded("woods"),
      far = (x, y, g) => {
        for (const [a, b] of treesAt)
          if (Math.abs(a - x) < g && Math.abs(b - y) < g && Math.hypot(a - x, b - y) < g) return false;
        return true;
      };
    for (let t = 0; t < 16000 && treesAt.length < 1120; t++) {
      const x = 352 + R() * 1010,
        y = 8 + R() * (D - 16),
        m = Math.hypot(x - MOUND[0], y - MOUND[1]) - MOUND[2] - 74,
        n = clump(x * 0.013, y * 0.013) * 0.7 + clump(x * 0.04 + 9, y * 0.04) * 0.3;
      if (m < R() * 34 - 6 || !dry(x, y) || !far(x, y, 12.5 + (n < 0.42 ? 9 : 0) + R() * 3) || (n < 0.4 && R() < 0.75))
        continue;
      treesAt.push([x, y]);
    }
    // a few that nobody got round to, out in the grass and up on the mound
    for (let t = 0; t < 900 && lone.length < 74; t++) {
      const x = 392 + R() * 560,
        y = 12 + R() * (D - 24),
        c = cell(x, y);
      if (
        (c !== 3 && c !== 2 && !(c === 0 && ground(x, y) < map.mid - 2)) ||
        waterD(x, y) < 9 ||
        (c === 2 && R() < 0.72) ||
        !meadow(x, y) ||
        clump(x * 0.02 + 4, y * 0.02) < 0.5 ||
        !far(x, y, 15)
      )
        continue;
      lone.push([x, y]);
      treesAt.push([x, y]);
    }
  }
  const T5 = [0, 1, 2].map((m) =>
    SIGNS.stand(
      [SIGNS.leafy(), SIGNS.leafy(), SIGNS.piny()][m],
      treesAt.filter((_, i) => i % 3 === m),
      17,
      21,
      0.3,
      scene,
    ),
  );
  T5.forEach((t) => (t.s0 = t.at.map((a) => a[3])));
  const CMAX = 1500,
    C5 = SIGNS.stand(
      SIGNS.wheat(),
      Array.from({ length: CMAX }, () => [-400, 100]),
      6,
      9,
      0.16,
      scene,
    ),
    fieldG = new THREE.Group(),
    siteG = new THREE.Group();
  scene.add(fieldG, siteG);
  {
    const R = seeded("scree"),
      g = new THREE.Group();
    scene.add(g);
    layer(g, () => {
      for (let k = 0, n = 0; k < 4000 && n < 120; k++) {
        const foot = n < 96,
          x = foot ? 345 + R() * 150 : 420 + R() * 520,
          y = 10 + R() * (D - 20),
          h = ground(x, y);
        if (
          Math.abs(y - river(x).y) < (foot ? 44 : 30) ||
          waterD(x, y) < 12 ||
          (foot
            ? !(cell(x + 15, y) !== 0 && cell(x + 15, y) !== 5 && cell(x - 10, y) === 0 && h < map.mid + 20)
            : cell(x, y) !== 3)
        )
          continue;
        const r = (2 + R() * R() * 6) * (foot ? 1 : 0.5),
          c = 6,
          a0 = R() * 6,
          P = Array.from({ length: c }, (_, i) => {
            const a = a0 + (i / c) * 6.283,
              q = r * (0.75 + R() * 0.45);
            return [x + Math.cos(a) * q, h - 1, y + Math.sin(a) * q];
          }),
          T2 = P.map((p) => [x + (p[0] - x) * 0.55, h + r * (0.45 + R() * 0.3), y + (p[2] - y) * 0.55]);
        P.forEach((p, i) => {
          const j = (i + 1) % c;
          face([p, P[j], T2[j], T2[i]], i < 3 ? 0xf0f1ea : 0xaab1b6);
          seg(p, P[j]);
          seg(T2[i], T2[j]);
          if (i % 2) seg(p, T2[i]);
        });
        face(T2, 0xf4f5ef);
        n++;
      }
    });
  }
  // the foothills, in short strokes that run the way water would
  {
    const R = seeded("foothill"),
      g = new THREE.Group();
    scene.add(g);
    layer(g, () => {
      for (let k = 0, n = 0; k < 30000 && n < 1150; k++) {
        let x = 346 + R() * 330,
          y = 14 + R() * (D - 28);
        if (cell(x, y) !== 2 || waterD(x, y) < 24) continue;
        const e = 3,
          gx = (ground(x + e, y) - ground(x - e, y)) / (2 * e),
          gy = (ground(x, y + e) - ground(x, y - e)) / (2 * e),
          s = Math.hypot(gx, gy);
        if (s < 0.13 || R() > (s - 0.09) * 4.2) continue;
        n++;
        const L = 3 + R() * 4 + s * 7,
          m = 3;
        let a = [x, ground(x, y) + 0.5, y];
        for (let q = 0; q < m; q++) {
          x -= (gx / s) * (L / m) + (R() - 0.5) * 0.7;
          y -= (gy / s) * (L / m) + (R() - 0.5) * 0.7;
          const b = [x, ground(x, y) + 0.5, y];
          s > 0.4 && R() < 0.4 ? seg(a, b) : thin(() => seg(a, b));
          a = b;
        }
      }
    });
  }
  const edgeOf = (p) => {
      const R = seeded("e" + p.x + p.y),
        a = R() * 6,
        b = R() * 6;
      return (t) => RP * (0.93 + 0.05 * Math.sin(t * 3 + a) + 0.04 * Math.sin(t * 5 + b));
    },
    wellAt = (x, y, h = 0.8) => [x, ground(x, y) + h, y];
  const landNow = (S) => {
    T5.forEach((t) =>
      t.at.forEach((a, i) => {
        let on = 1;
        for (const p of S.land) {
          const d = Math.hypot(p.x - a[0], p.y - a[2]);
          if (
            d < RP + 3 &&
            (p.s === "f" || p.s === "o" || (p.s === "x" ? (i * 0.618) % 1 > p.v : d < 12 || i % 5 < 2))
          ) {
            on = 0;
            break;
          }
        }
        if (on)
          for (const b of solid)
            if (
              Math.hypot(b.x - a[0], b.y - a[2]) < b.R + 4 ||
              (ZOF[b.kind] === 3 && Math.hypot(b.x + Math.sin(b.a) * 34 - a[0], b.y - Math.cos(b.a) * 34 - a[2]) < 31)
            ) {
              on = 0;
              break;
            }
        a[3] = on ? t.s0[i] : 0;
      }),
    );
    let n = 0;
    for (const o of [...fieldG.children]) {
      o.geometry.dispose();
      fieldG.remove(o);
    }
    layer(fieldG, () => {
      for (const p of S.land) {
        const E = edgeOf(p),
          R = seeded("s" + p.x + p.y),
          N = 26;
        if (p.s === "f") {
          const pt = (k, f, h) => {
            const t = (k / N) * 6.2832,
              d = E(t) * f;
            return wellAt(p.x + Math.cos(t) * d, p.y + Math.sin(t) * d, h);
          };
          for (let k = 0; k < N; k++) {
            face([pt(k, 0, 0.7), pt(k + 1, 0.5, 0.7), pt(k, 0.5, 0.7)], 0xf0e2b4);
            face([pt(k, 0.5, 0.7), pt(k + 1, 0.5, 0.7), pt(k + 1, 1, 0.7), pt(k, 1, 0.7)], 0xf0e2b4);
            seg(pt(k, 1, 1), pt(k + 1, 1, 1));
          }
          const A = R() * 3.14,
            c = Math.cos(A),
            s = Math.sin(A);
          for (let v = -RP; v < RP; v += 6.4) {
            const w = Math.sqrt(Math.max(0, (RP * 0.86) ** 2 - v * v));
            if (w < 4) continue;
            thin(() => {
              for (let u = -w; u < w; u += 7) {
                const u2 = Math.min(w, u + 7),
                  b = v + 3.2;
                seg(
                  wellAt(p.x + u * c - b * s, p.y + u * s + b * c, 1),
                  wellAt(p.x + u2 * c - b * s, p.y + u2 * s + b * c, 1),
                );
              }
            });
            for (let u = -w + 2; u < w && n < CMAX; u += 7) {
              const x = p.x + u * c - v * s,
                y = p.y + u * s + v * c;
              C5.at[n++] = [x, ground(x, y), y, p.wet ? 1 : 0.72];
            }
          }
        } else
          for (let k = 0; k < (p.s === "t" ? 6 : 13); k++) {
            const a = R() * 6.283,
              d = Math.sqrt(R()) * RP * (p.s === "t" ? 0.6 : 0.95),
              x = p.x + Math.cos(a) * d,
              y = p.y + Math.sin(a) * d;
            if (p.s !== "x" || R() > p.v)
              box(place(x, y, R() * 6, ground(x, y)), -1.1, 1.1, -1, 2.2, -1.1, 1.1, [0xecd9b0, 0xc9a978, 0xa4875b]);
          }
      }
    });
    for (; n < CMAX; n++) C5.at[n][3] = 0;
    faced = 9;
  };
  // what is marked out with pegs and string, waiting for hands
  const pegs = (S) => {
    for (const o of [...siteG.children]) {
      o.geometry.dispose();
      siteG.remove(o);
    }
    layer(siteG, () => {
      for (const o of S.q) {
        const f = FOOT[o.k],
          C6 = f
            ? corner(o.at, f)
            : Array.from({ length: 10 }, (_, k) => [
                o.at.x + Math.cos(k * 0.628) * RP,
                o.at.y + Math.sin(k * 0.628) * RP,
              ]);
        C6.forEach(([x, y], i) => {
          const [X, Y] = C6[(i + 1) % C6.length],
            h = ground(x, y);
          seg([x, h - 1, y], [x, h + 6 + o.p * 6, y]);
          seg([x, h + 4, y], [X, ground(X, Y) + 4, Y]);
          if (o.p > 0.3) seg([x, h + 6 + o.p * 6, y], [X, ground(X, Y) + 6 + o.p * 6, Y]);
          if (o.p > 0.6) seg([x, h + 1, y], [X, ground(X, Y) + 6 + o.p * 6, Y]);
        });
      }
    });
    dirty = 3;
  };

  /* people: about one drawn for every eight there are, up to what a phone will put up with */
  const pick = (a) => a[(rnd() * a.length) | 0],
    roadIn = { x: 1000, y: 712 },
    route = (s, e) => walkTo(s.x, s.y, e.x, e.y);
  // a fence of sticks across each stream, for the fish
  const WEIRS = [0, 1, 2, 3].map((q) => {
      const C = map.creeks[q],
        a = C[14],
        b = C[12];
      return { x: a[0] + 5, y: a[1] + 5, at: a, r: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }),
    weirG = new THREE.Group();
  scene.add(weirG);
  let weirK = "";
  const weirs = (S) => {
    const n = S.ppl.reduce((k, p) => k + (p.z === 2 ? 1 : 0), 0),
      key = [0, 1, 2, 3].map((q) => (S.first == null && n > 8 + q * 22 ? (S.fi[q] > 0.18 ? 1 : 2) : 0)).join("");
    if (key === weirK) return;
    weirK = key;
    for (const o of [...weirG.children]) {
      o.geometry.dispose();
      weirG.remove(o);
    }
    layer(weirG, () => {
      WEIRS.forEach((w, q) => {
        if (key[q] === "0") return;
        const P = place(w.at[0], w.at[1], w.r, ground(w.at[0], w.at[1]));
        for (const s of [-1, 1])
          for (let k = 0; k <= 5; k++) {
            if (key[q] === "2" && k % 2) continue;
            const u = -7 + k * 1.5,
              v = s * (6.4 - k * 1.12);
            box(P, u - 0.35, u + 0.35, -1, 4.4 + (k % 2), v - 0.35, v + 0.35, [0xe2cda3, 0xc9a978, 0xa4875b]);
            if (k) seg(P(u, 3, v), P(u - 1.5, 3, v + s * 1.12));
          }
        if (key[q] === "1") {
          const Q9 = place(w.at[0] + 13, w.at[1] + 9, 0.5, ground(w.at[0] + 13, w.at[1] + 9));
          for (const x of [-6, 6]) box(Q9, x - 0.5, x + 0.5, -1, 8, -0.5, 0.5, [0xe2cda3, 0xc9a978, 0xa4875b]);
          seg(Q9(-6, 7.4, 0), Q9(6, 7.4, 0));
          for (let k = -4; k <= 4; k += 2)
            face(
              [Q9(k - 0.7, 7.2, 0), Q9(k + 0.7, 7.2, 0), Q9(k + 0.9, 4.6, 0), Q9(k, 3.6, 0), Q9(k - 0.9, 4.6, 0)],
              0x8d959c,
            );
        }
      });
    });
    dirty = 3;
  };
  // what each camp has cut and nobody has come for
  const campG = new THREE.Group();
  scene.add(campG);
  let campK = "";
  const camps9 = (S) => {
    const L = S.land.filter((p) => p.s === "t"),
      n = L.length ? Math.min(10, Math.ceil((S.Rw[2] / (L.length * 30 + 10)) * 10 - 0.05)) : 0,
      key = n + ":" + L.map((p) => p.x + "," + p.y).join(" ");
    if (key === campK) return;
    campK = key;
    for (const o of [...campG.children]) {
      o.geometry.dispose();
      campG.remove(o);
    }
    if (n > 0)
      layer(campG, () => {
        for (const p of L) {
          const P = place(p.x + 2, p.y + 17, 0.12, ground(p.x + 2, p.y + 17));
          let k = n;
          [4, 3, 2, 1].forEach((m, q) => {
            for (let i = 0; i < m && k > 0; i++, k--) make._log(P, (i - (m - 1) / 2) * 4.8, 2.4 + q * 4.1, 2.3, -9, 9);
          });
        }
      });
    dirty = 3;
  };
  // strokes on the streams
  const rills = [];
  map.creeks.forEach((C, c) => {
    let L = 0;
    for (let k = 1; k < C.length; k++) L += Math.hypot(C[k][0] - C[k - 1][0], C[k][1] - C[k - 1][1]);
    for (let i = 0; i < Math.round(L / 34); i++)
      rills.push({ c, L, t: rnd(), s: 3 + rnd() * 2.5, l: 2.6 + rnd() * 2.6 });
  });
  const rillM = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xeaf5f7 }),
    rills.length,
  );
  rillM.frustumCulled = false;
  scene.add(rillM);
  let doors = {};
  const doorsNow = (S) => {
    doors = { road: [roadIn] };
    for (const b of solid) (doors[b.kind] ??= []).push(b.door);
    doors.field = S.land
      .filter((p) => p.s !== "o")
      .map((p) => {
        const a = p.x % 6;
        return { x: p.x + Math.cos(a) * RP, y: p.y + Math.sin(a) * RP };
      });
    if (S.fi) for (let q = 0; q < 4; q++) if (S.fi[q] > 0.2 && S.land.length > q) doors.field.push(WEIRS[q]);
  };
  const HOMES = [
      ["cabin", "turf"],
      ["shack", "shack", "barrack", "tall2", "mkt", "san", "bath"],
      ["round", "stilt"],
    ],
    JOBS = [
      [["mine"], HOMES[0]],
      [["smelt", "forge", "works", "saw"], HOMES[1]],
      [["field", "field", "gran"], HOMES[2]],
    ],
    CARRY = [
      [["mine"], ["smelt", "forge", "works"]],
      [
        ["gran", "field"],
        ["barrack", "tall2", "shack"],
      ],
      [["field"], ["saw", "saw", "works"]],
      [
        ["saw", "lumb"],
        ["cabin", "round", "stilt", "barrack"],
      ],
      [
        ["gran", "field"],
        ["cabin", "turf"],
      ],
      [
        ["works", "smelt"],
        ["field", "round", "stilt"],
      ],
    ];
  const FROM9 = [
    [0, 0],
    [3, 5],
    [1, 2, 4],
  ]; // who carries what
  const at6 = (l) => {
    const k = l.filter((n) => doors[n] && doors[n].length);
    return k.length ? pick(doors[pick(k)]) : null;
  };
  let toWalk = [];
  const go6 = (p) => {
    p.leg++;
    const J = p.job === "carry" ? CARRY[p.c] : p.job === "come" ? [["road"], HOMES[p.z]] : JOBS[p.z],
      to = at6(J[p.leg % 2]) || at6(HOMES[p.z]) || p.at;
    if (p.job === "come" && p.leg > 1) {
      p.job = "work";
    }
    p.load = p.job === "come" || (p.job === "carry" && p.leg % 2 === 1);
    p.to = to;
    p.path = [p.at, p.at];
    p.k = 0;
    p.t = 0;
    p.idle = 1;
    toWalk.push(p);
  };
  // every level keeps its own people on the road, however many come in at the bottom
  const send = go6;
  const crowd = (S) => {
    const c = count(S),
      want = Math.min(innerWidth < 900 ? 100 : 140, Math.round(8 + c.n * 0.13)),
      raw = c.z.map((v) => (v < 3 ? 0 : Math.max(0.2, v / Math.max(1, c.n)))),
      sum = raw.reduce((a, b) => a + b, 0) || 1;
    doorsNow(S);
    for (const z of [0, 1, 2]) {
      const q = Math.min(Math.round((want * raw[z]) / sum), Math.max(2, Math.round(c.z[z] * 0.4)));
      let live = 0;
      for (const p of people) if (p.do === "walk" && p.z === z) live++;
      for (let i = live; i < q; i++) {
        const carry = rnd() < 0.2,
          p = {
            do: "walk",
            z,
            job: carry ? "carry" : "work",
            c: pick(FROM9[z]),
            leg: rnd() < 0.5 ? 0 : 1,
            v: between(7, 13),
            side: between(-1.4, 2.6),
            small: !carry && rnd() < 0.28,
            s: between(0.9, 1.08),
            ph: rnd() * 7,
            wait: 0,
            a: rnd() * 6.28,
            x: 0,
            py: 0,
          };
        p.at = at6(HOMES[z]) || at6(JOBS[z][0]) || roadIn;
        p.x = p.at.x;
        p.py = p.at.y;
        go6(p);
        people.push(p);
      }
      if (live > q + 3) {
        let n = live - q;
        people = people.filter((p) => p.do !== "walk" || p.z !== z || p.job === "come" || n-- <= 0);
      }
    }
    const bear = !!(S.out && S.out.told);
    if (bear !== !!people.some((p) => p.do === "bear")) {
      people = people.filter((p) => p.do !== "bear");
      if (bear) for (let i = 0; i < 4; i++) people.push({ do: "bear", i, s: 1, ph: rnd() * 7, a: 0, x: 0, py: 0 });
    }
    bearing = bear;
  };
  const arrivals = (n, z) => {
    for (let i = 0; i < Math.min(9, n); i++) {
      const p = {
        do: "walk",
        z,
        job: "come",
        leg: 0,
        v: between(8, 11),
        side: between(-2, 2),
        small: rnd() < 0.35,
        s: between(0.9, 1.05),
        ph: rnd() * 7,
        wait: i * 0.9,
        a: -1.5,
        x: roadIn.x,
        py: roadIn.y,
        at: roadIn,
      };
      go6(p);
      people.push(p);
    }
  };

  /* bring the paper up to date with the sim. Cheap when nothing changed */
  let sigL = "",
    sigP = -1,
    sigQ = "",
    roadCut = 0,
    lakeS = 0,
    came0 = -1;
  const KIND8 = (S, p) =>
    p.k === "works"
      ? ["smelt", "works", "forge"][p.id % 3]
      : p.k === "barr"
        ? has(S, "stack") || p.id % 4 === 3
          ? "tall2"
          : "barrack"
        : p.k === "far"
          ? "san"
          : p.k === "hall"
            ? "meet"
            : KY.includes(p.k)
              ? "lumb"
              : KS.includes(p.k)
                ? "store"
                : p.k === "cist"
                  ? "cistern"
                  : p.k === "smoke"
                    ? "smokeh"
                    : p.k[0] === "w"
                      ? "well"
                      : p.k;
  /* what is in the yards, and in what order it went in */
  const fillOf = (S) => {
    const o = {},
      one = (k, amt, cap, m) =>
        S.P.filter((p) => p.k === k).forEach((p, i) => {
          o[p.id] = { n: Math.max(0, Math.min(m, Math.ceil(((amt - i * cap) / cap) * m - 0.02))) };
        });
    for (const z of [0, 1, 2]) {
      one(KY[z], S.Tz[z], 40, 12);
      one(KS[z], S.Iz[z], 20, 10);
    }
    S.P.forEach((p) => {
      if (p.k === "grave") o[p.id] = { n: Math.min(18, Math.ceil((p.dead || 0) / 13)) };
    });
    {
      const M = S.P.filter((p) => p.k === "saw"),
        cap = capR(S, 1) / Math.max(1, M.length);
      M.forEach((p) => {
        o[p.id] = { n: Math.min(6, Math.ceil((S.Rw[1] / Math.max(1, M.length) / cap) * 6 - 0.02)) };
      });
    }
    const g = S.P.filter((p) => p.k === "gran"),
      room = 210 * sound(S);
    one("gran", S.fd[2], room, 9);
    const bad = Math.min(0.6, (S.gray || 0) / Math.max(1, S.fd[2] + (S.gray || 0)));
    let left = Math.round(g.reduce((a, p) => a + o[p.id].n, 0) * bad),
      out = Math.max(0, Math.min(5, Math.ceil((S.fd[2] - dryRoom(S)) / Math.max(20, S.ppl.length * 0.08))));
    for (const p of g) {
      o[p.id].g = Math.min(left, o[p.id].n);
      left -= o[p.id].g;
      o[p.id].o = 0;
    }
    if (g.length && S.fd[2] > dryRoom(S) + 8) o[g[g.length - 1].id].o = out;
    return o;
  };
  let heap9 = -1;
  const goods = (S) => {
    const o = fillOf(S);
    for (const b of [...(placed.P || [])]) {
      const f = o[b.id];
      if (!f) continue;
      const key = [f.n, f.g || 0, f.o || 0].join();
      if (b.fill !== key) {
        const p = S.P.find((q) => q.id === b.id);
        drop("P", b);
        const q = add("P", KIND8(S, p), { ...p, ...f });
        q.s = FOOT[p.k];
        q.R = Math.hypot(...q.s);
        q.fill = key;
      }
    }
    const m = S.P.filter((p) => p.k === "mine"),
      n = Math.ceil(((Math.min(60, S.om || 0) / 60) * 14) / Math.max(1, Math.min(3, m.length)) - 0.05),
      sg = m.length + ":" + n;
    if (sg !== heap9) {
      heap9 = sg;
      while ((placed.ore || []).length) drop("ore");
      if (n > 0)
        for (const p of m.slice(0, 3)) {
          const x = p.x + Math.cos(p.a) * 25 - Math.sin(p.a) * 13,
            y = p.y + Math.sin(p.a) * 25 + Math.cos(p.a) * 13;
          if (cell(x, y) === 1) add("ore", "oreheap", { x, y, a: 1.6, id: "o" + p.id, n });
        }
    }
  };
  const sync = (S, first) => {
    const c = count(S);
    measure(S);
    let moved = 0;
    if (S.pv !== sigP || first) {
      sigP = S.pv;
      moved = 1;
      const have = new Map((placed.P ??= []).map((b) => [b.id, b])),
        now = new Set(S.P.map((p) => p.id));
      for (const b of [...placed.P])
        if (!now.has(b.id)) {
          for (const m of (placed.mill || []).filter((m) => m.id === b.id)) drop("mill", m);
          drop("P", b);
        }
      for (const p of S.P)
        if (!have.has(p.id)) {
          const k = KIND8(S, p),
            b = add("P", k, p);
          b.s = FOOT[p.k];
          b.R = Math.hypot(...b.s);
          for (const key of ["shack", "turf", "hut"])
            for (const q of [...(placed[key] || [])]) if (over8(q, q.s, p, FOOT[p.k], 0)) drop(key, q);
          if (p.k === "works" || p.k === "saw") {
            const s = p.y < river(p.x).y ? -1 : 1,
              [x, y] = beside(p.x, s * (river(p.x).w / 2 - 1));
            add("mill", "mill", { x, y, a: river(p.x).a, id: p.id });
          }
        }
    }
    const sig = S.land.map((p) => p.s + p.x + "," + p.y + (p.s === "x" ? Math.ceil(p.v * 6) : "")).join(" ");
    if (sig !== sigL || first) {
      for (const q of [...(placed.hut || [])])
        if (S.land.some((p) => p.s !== "o" && Math.hypot(p.x - q.x, p.y - q.y) < RP + 5)) drop("hut", q);
      const camps = S.land.filter((p) => p.s === "t");
      for (const b of [...(placed.camp || [])]) if (!camps.some((p) => p.x === b.x && p.y === b.y)) drop("camp", b);
      for (const p of camps)
        if (!(placed.camp || []).some((b) => b.x === p.x && b.y === p.y))
          add("camp", "camp", { x: p.x, y: p.y, a: 0.4 });
    }
    {
      const n = c.n > 420 ? 3 : c.n > 130 ? 2 : 1;
      if (n > bridgeN || first) {
        bridgeN = n;
        G[2].visible = n > 1;
        G[3].visible = n > 2;
        link(n);
      }
    }
    let made = 0;
    for (const [key, kind, n] of [
      ["pyre", "pyre", S.pol.dead === 1 && S.ash > 0 ? 1 : 0],
      ["shack", "shack", Math.min(120, S.first != null ? 0 : Math.round(S.shk[1] / 4.5))],
      ["turf", "turf", Math.min(34, Math.round(S.shk[0] / 6))],
      ["hut", "round", Math.min(80, Math.round(S.shk[2] / 6))],
    ]) {
      const L = (placed[key] ??= []);
      while (L.length > n) drop(key);
      if (moved) full[key] = 0;
      while (L.length < n && !(full[key] > S.t) && (first || made < 14)) {
        const q = FIND[key](seeded(key + L.length + "x" + S.pv), S, L.length);
        if (!q) {
          full[key] = S.t + 40;
          break;
        }
        add(key, kind, q);
        made++;
      }
    }
    goods(S);
    iron9(S);
    weirs(S);
    camps9(S);
    if (commit() || moved || first || sig !== sigL) {
      sigL = sig;
      landNow(S);
      foul(2);
      lay(3);
      link(bridgeN);
      grown6 = -1;
    }
    const sq = S.q.map((o) => o.k + o.at.x + ((o.p * 4) | 0)).join();
    if (sq !== sigQ || first) {
      sigQ = sq;
      pegs(S);
    }
    const d6 = S.dam < 1.9 ? 1 : S.dam < 3 ? 2 : 3;
    if (d6 !== lakeS) {
      lakeS = d6;
      {
        const H = fieldT.image.data;
        for (let j = 0; j < 360; j++)
          for (let i = 0; i < 168; i++) H[(j * 780 + i) * 4] = THREE.DataUtils.toHalfFloat(lakeAt(d6 - 1, i, j));
        fieldT.needsUpdate = true;
      }
      gm.map = texs[d6 - 1];
      for (const k of [1, 2, 3]) ONLY[k].visible = k === d6;
      map.crest.forEach((i) => (nodes[i].h = TOPS[d6]));
    }
    foulNow(S, first);
    dirtTo = Math.max(0, Math.min(1, (S.filth || 0) * 0.62 + Math.min(1, c.n / 2600) * 0.28));
    if (first) {
      dirtU.value = dirtTo;
    }
    crowd(S);
    if (!first && came0 >= 0 && S.tally.came > came0) arrivals(S.tally.came - came0, 2);
    came0 = S.tally.came;
    const k = S.t % 24,
      fast9 = typeof sp !== "undefined" && !slow && SPEEDS[sp] >= 12,
      w =
        S.sky === "drought"
          ? 0
          : fast9 && S.sky !== "flood"
            ? 0
            : S.sky === "flood" && k >= 9 && k < 14
              ? 2
              : k >= 7 && k < 14
                ? 1
                : 0;
    {
      const v = w > 0 && !still.matches && !fast9;
      if (rain.visible !== v) {
        rain.visible = v;
      }
      const o = fast9 ? 0 : [0, 0.09, 0.17][w];
      if (dull.style.opacity !== String(o)) dull.style.opacity = o;
    }
    if (w !== wet) {
      wet = w;
      if (first || still.matches) {
        rise = BRIM[w];
        setWater();
      }
    }
    if (!roadCut) {
      roadCut = 1;
      const p = walkTo(roadIn.x, roadIn.y, 868, river(868).y + 42);
      if (p) roadP = p;
    }
    for (const p of roadP) for (let q = 0; q < 2; q++) tread(p.x, p.y, 0.3);
    showWear();
    dirty = 3;
  };
  /* the gnats, as far up as they have got */
  {
    const N9 = 15,
      D9 = 6,
      sp = [];
    const q = seeded("gnats");
    for (let t = 0; t < 9000 && sp.length < N9; t++) {
      const x = 800 + q() * 580,
        y = 30 + q() * 680,
        c = cell(x, y);
      if ((c === 3 || c === 4) && waterD(x, y) < 20 + q() * 190 && !sp.some((o) => Math.hypot(o[0] - x, o[1] - y) < 95))
        sp.push([x, y, q() * 6.3]);
    }
    const a = new Float32Array(sp.length * D9 * 3).fill(-999),
      g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    const pt = new THREE.Points(g, new THREE.PointsMaterial({ color: INK, size: 2, sizeAttenuation: false }));
    pt.frustumCulled = false;
    scene.add(pt);
    let T9 = 0;
    gnatGo = (t) => {
      if (typeof S === "undefined" || !S || (t - T9 < 0.05 && T9)) return;
      T9 = t;
      pt.material.size = Math.min(2, devicePixelRatio || 1) * (orbit.dist > 1000 ? 1.05 : orbit.dist > 520 ? 1.5 : 2.1);
      sp.forEach(([x, y, f], i) => {
        const q9 = thick(S, x, y),
          k = q9 < 0.3 ? 0 : Math.round(D9 * Math.min(1, q9 * 1.3)),
          h = ground(x, y) + 11 + Math.sin(t * 0.7 + f) * 2;
        for (let j = 0; j < D9; j++) {
          const e = (i * D9 + j) * 3,
            u = t * (1.1 + (j % 5) * 0.35) + j * 2.4 + f;
          if (j >= k) {
            a[e + 1] = -999;
            continue;
          }
          a[e] = x + Math.sin(u) * (5 + (j % 4) * 3);
          a[e + 1] = h + Math.sin(u * 1.7 + j) * 5.5;
          a[e + 2] = y + Math.cos(u * 0.8 + j) * (5 + (j % 3) * 3.4);
        }
      });
      g.attributes.position.needsUpdate = true;
    };
  }
  /* the three great pieces of iron work, as far as they have got. What is not looked after goes brown, and then goes missing */
  const ironG = new THREE.Group();
  scene.add(ironG);
  let ironK = "",
    railP = null,
    railK = "";
  const RUST5 = 0x8a5a3c,
    IRON5 = 0x4b545f,
    smooth9 = (P) => {
      const o = [];
      let left = 0;
      for (let k = 1; k < P.length; k++) {
        const a = P[k - 1],
          b = P[k],
          l = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6;
        for (; left < l; left += 6) o.push([a.x + ((b.x - a.x) * left) / l, a.y + ((b.y - a.y) * left) / l]);
        left -= l;
      }
      for (let q = 0; q < 5; q++)
        for (let k = 1; k < o.length - 1; k++) {
          o[k] = [(o[k - 1][0] + o[k][0] * 2 + o[k + 1][0]) / 4, (o[k - 1][1] + o[k][1] * 2 + o[k + 1][1]) / 4];
        }
      return o;
    };
  const iron9 = (S) => {
    const M = S.P.find((p) => p.k === "mine"),
      W9 = S.P.filter((p) => p.k === "works").sort((a, b) => a.x - b.x)[0],
      rk = M && W9 ? [M.id, W9.id].join() : "";
    const key =
      S.pj.map((p) => [Math.ceil(p.v * 24), p.v > 0 ? Math.floor(p.r * 5) : 5].join()).join(" ") +
      (S.pj[0].v > 0 ? rk : "");
    if (key === ironK) return;
    ironK = key;
    for (const o of [...ironG.children]) {
      o.geometry.dispose();
      ironG.remove(o);
    }
    if (S.pj[0].v > 0 && rk && rk !== railK) {
      const d = (p) => ((placed.P || []).find((b) => b.id === p.id) || {}).door || p,
        a = d(M),
        b = d(W9);
      const w = walkTo(a.x, a.y, b.x, b.y);
      railK = rk;
      railP = w && w.length > 1 ? smooth9(w) : null;
    }
    const gone = (r, i) => r < 0.6 && (i * 0.618) % 1 > r + 0.25,
      tone = (r, i) => ((i * 0.382) % 1 > r * 1.25 - 0.1 ? RUST5 : IRON5);
    layer(ironG, () => {
      const [A, B, C] = S.pj;
      if (A.v > 0 && railP) {
        const n = railP.length - 1,
          to = Math.ceil(n * A.v);
        const up9 = railP.map(([x, y]) => {
          const R = river(x),
            wet = x > 372 && Math.abs(y - R.y) < R.w / 2 + 9;
          return wet
            ? Math.max(ground(x, y), ground(...beside(x, R.w / 2 + 12)), ground(...beside(x, -R.w / 2 - 12))) + 4
            : ground(x, y) + 0.6;
        });
        for (let q = 0; q < 12; q++)
          for (let k = 1; k < n; k++) up9[k] = Math.max(up9[k], (up9[k - 1] + up9[k + 1]) / 2);
        for (let k = 0; k < n; k++) {
          const [x, y] = railP[k],
            [X, Y] = railP[k + 1],
            h = up9[k],
            H = up9[k + 1],
            deep = h - ground(x, y),
            a = Math.atan2(Y - y, X - x),
            nx = -Math.sin(a),
            ny = Math.cos(a);
          if (k >= to) {
            if (k % 3 === 0) {
              seg([x, h, y], [x, h + 6, y]);
              if (k + 3 < n) {
                const [x3, y3] = railP[k + 3];
                thin(() => seg([x, h + 5, y], [x3, ground(x3, y3) + 5.6, y3]));
              }
            }
            continue;
          }
          if (gone(A.r, k)) continue;
          if (deep > 3 && k % 2 === 0)
            for (const s of [-1, 1])
              box(
                place(x, y, a, h),
                -0.7,
                0.7,
                -deep - 3,
                0,
                s * 3.4 - 0.7,
                s * 3.4 + 0.7,
                [0xf4f1e6, 0xe2ddd0, 0xb9b5a8],
              );
          box(place(x, y, a, h), -1, 1, -1.4, 0.7, -4.6, 4.6, [0xe2cda3, 0xc9a978, 0xa4875b]);
          for (const s of [-1, 1]) {
            const w = 2.7 * s,
              g = 0.65,
              q = (px, ph, py, o, up) => [px + nx * (w + o), ph + up, py + ny * (w + o)],
              T = tone(A.r, k);
            face([q(x, h, y, -g, 2.2), q(X, H, Y, -g, 2.2), q(X, H, Y, g, 2.2), q(x, h, y, g, 2.2)], T);
            face([q(x, h, y, g, 0.6), q(X, H, Y, g, 0.6), q(X, H, Y, g, 2.2), q(x, h, y, g, 2.2)], T);
            face([q(x, h, y, -g, 0.6), q(X, H, Y, -g, 0.6), q(X, H, Y, -g, 2.2), q(x, h, y, -g, 2.2)], T);
            seg(q(x, h, y, 0, 2.3), q(X, H, Y, 0, 2.3));
          }
        }
      }
      if (B.v > 0) {
        const x0 = 392,
          x1 = 742,
          d = 7,
          n = Math.round((x1 - x0) / d),
          to = Math.ceil(n * B.v),
          side = S.P.filter((p) => p.k === "works" && p.y > river(p.x).y).length > S.B.works / 2 ? -1 : 1,
          at = (k) => {
            const x = x0 + k * d,
              [X, Y] = beside(x, side * (river(x).w / 2 + 8));
            return [X, Math.max(ground(X, Y), levelAt(x)), Y];
          },
          H = [];
        for (let k = 0; k <= n; k++) H.push(at(k));
        for (let q = 0; q < 6; q++)
          for (let k = 1; k < n; k++) H[k][1] = Math.max(H[k][1], (H[k - 1][1] + H[k + 1][1]) / 2);
        for (let k = 0; k < n; k++) {
          const a = H[k],
            b = H[k + 1],
            g = ground(a[0], a[2]);
          if (k >= to) {
            if (k % 2 === 0) {
              seg([a[0], g, a[2]], [a[0], g + 7, a[2]]);
              if (k + 2 <= n)
                thin(() => seg([a[0], g + 6, a[2]], [H[k + 2][0], ground(H[k + 2][0], H[k + 2][2]) + 6, H[k + 2][2]]));
            }
            continue;
          }
          if (k % 2 === 0) {
            const P = place(a[0], a[2], Math.atan2(b[2] - a[2], b[0] - a[0]), a[1]);
            box(P, -0.8, 0.8, g - a[1] - 2, 7, -3.4, -1.9, [0xe2cda3, 0xc9a978, 0xa4875b]);
            box(P, -0.8, 0.8, g - a[1] - 2, 7, 1.9, 3.4, [0xe2cda3, 0xc9a978, 0xa4875b]);
            box(P, -0.9, 0.9, 5.6, 7, -4, 4, [0xecd9b0, 0xd9bf8c, 0xb39a69]);
          }
          if (gone(B.r, k)) continue;
          const t = Math.atan2(b[2] - a[2], b[0] - a[0]),
            nx = -Math.sin(t),
            ny = Math.cos(t),
            c = (p, i) => {
              const u = i * 0.7854;
              return [p[0] + nx * Math.cos(u) * 2.3, p[1] + 9.2 + Math.sin(u) * 2.3, p[2] + ny * Math.cos(u) * 2.3];
            },
            T = tone(B.r, k);
          for (let i = 0; i < 8; i++)
            face([c(a, i), c(b, i), c(b, i + 1), c(a, i + 1)], T === RUST5 ? RUST5 : i < 4 ? 0x8d959c : IRON5);
          seg(c(a, 2), c(b, 2));
          seg(c(a, 0), c(b, 0));
          seg(c(a, 4), c(b, 4));
          if (k % 2) for (let i = 0; i < 8; i++) seg(c(a, i), c(a, i + 1));
        }
      }
      if (C.v > 0) {
        const xs = [900, 968, 1036, 1104, 1172, 1240],
          to = Math.ceil(xs.length * C.v);
        xs.forEach((x, i) => {
          const R = river(x),
            w = Math.min(R.w / 2 + 5, 46),
            h = LOW + lowFall(x) + 0.5,
            P = place(x, R.y, R.a + Math.PI / 2, h);
          if (i >= to) {
            for (const s of [-1, 1]) seg(P(s * w, -2, 0), P(s * w, 12, 0));
            thin(() => seg(P(-w, 9, 0), P(w, 9, 0)));
            return;
          }
          const m = Math.max(2, Math.round((w * 2) / 13)),
            st = (w * 2) / m;
          for (let k = 0; k <= m; k++)
            box(P, -w + k * st - 1.1, -w + k * st + 1.1, -14, 15, -1.6, 1.6, [0xf4f1e6, 0xe2ddd0, 0xb9b5a8]);
          box(P, -w - 3, w + 3, 13, 15.6, -2.6, 2.6, [0xecd9b0, 0xd9bf8c, 0xb39a69]);
          for (let k = 0; k < m; k++) {
            const j = i * 9 + k;
            if (gone(C.r, j)) continue;
            const up = C.r < 0.45 ? 1 + (j % 4) : 3.5,
              T = tone(C.r, j);
            box(P, -w + k * st + 1.4, -w + (k + 1) * st - 1.4, up - 5, up + 5.5, -0.6, 0.6, [T, T, T]);
            seg(P(-w + (k + 0.5) * st, up + 5.5, 0), P(-w + (k + 0.5) * st, 18.5, 0));
          }
        });
      }
    });
    dirty = 3;
  };
  let roadP = [],
    bearing = false,
    full = {};
  const reset = () => {
    for (const k in placed) while (placed[k].length) drop(k);
    placed = {};
    full = {};
    heap9 = -1;
    ironK = "";
    railK = "";
    weirK = "";
    campK = "";
    people = [];
    toWalk = [];
    sigL = "";
    sigP = -1;
    sigQ = "";
    came0 = -1;
    wear.fill(0);
    lakeS = 0;
    wet = 0;
    rise = 0;
    silt = 0;
    setWater();
  };
  /* the thing in your hand, and where it would go */
  const markG = new THREE.Group(),
    reachG = new THREE.Group();
  scene.add(markG, reachG);
  const wipe = (g) => {
    for (const o of [...g.children]) {
      g.remove(o);
      o.traverse((q) => q.geometry?.dispose());
    }
    dirty = 3;
  };
  const ribbon = (g, L, color, wd = 1.3, h = 1.6) => {
    const p = [];
    for (const E of L)
      for (let k = 1; k < E.length; k++) {
        const o = wellAt(...E[k - 1], h),
          q = wellAt(...E[k], h),
          dx = q[0] - o[0],
          dy = q[2] - o[2],
          l = Math.hypot(dx, dy) || 1,
          nx = (-dy / l) * wd,
          ny = (dx / l) * wd;
        p.push(
          o[0] - nx,
          o[1],
          o[2] - ny,
          o[0] + nx,
          o[1],
          o[2] + ny,
          q[0] + nx,
          q[1],
          q[2] + ny,
          o[0] - nx,
          o[1],
          o[2] - ny,
          q[0] + nx,
          q[1],
          q[2] + ny,
          q[0] - nx,
          q[1],
          q[2] - ny,
        );
      }
    if (!p.length) return;
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.Mesh(
      b,
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: g !== reachG }),
    );
    m.renderOrder = 3;
    g.add(m);
  };
  const round8 = (x, y, r) =>
    Array.from({ length: 41 }, (_, k) => [x + Math.cos(k * 0.15708) * r, y + Math.sin(k * 0.15708) * r]);
  let held6 = null;
  const ghost = (S, k, at, bad) => {
    wipe(markG);
    held6 = at;
    if (!at) return;
    const col8 = bad ? 0xa8261c : 0x286688;
    if (!FOOT[k]) ribbon(markG, [round8(at.x, at.y, RP)], col8, 1.7);
    else {
      const c = corner(at, FOOT[k]);
      ribbon(markG, [[...c, c[0]]], col8, 1.3);
      const kind = KIND8(S, { k, id: S.pid + 1 }),
        h = kind === "mine" ? ground(at.x + Math.cos(at.a) * 9, at.y + Math.sin(at.a) * 9) : ground(at.x, at.y);
      markG.add(
        kit(
          () => {
            const b = kind === "mine" ? 1.4 : 1,
              P1 = place(at.x, at.y, at.a + (kind === "mine" ? 0 : Math.PI), h),
              P = (u, q, v) => P1(u * b, q * b, v * b);
            P.h = h;
            P.big = b;
            make[kind](P);
          },
          bad ? 0xf0b8ae : 0xb9dcec,
        ),
      );
    }
    if (k[0] === "w" && k.length === 2) ribbon(markG, [round8(at.x, at.y, REACH)], 0x286688, 0.9);
    if (k === "works") ribbon(markG, [round8(at.x, at.y, EXCL)], 0xa8261c, 1.5);
    const R9 = { bath: BATHR, mkt: MKTR }[k];
    if (R9) ribbon(markG, [round8(at.x, at.y, R9)], 0x286688, 0.9);
    if (k === "far") ribbon(markG, [round8(at.x, at.y, NEARS)], 0xa8261c, 0.9);
  };
  // the ground round every works where nothing can stand, in one outline
  const zone = (S, k) => {
    if (!BREATHE[k]) return;
    const J = S.P.filter((p) => p.k === "works"),
      L = [];
    for (const j of J) {
      let E = [];
      for (let q = 0; q <= 60; q++) {
        const x = j.x + Math.cos(q * 0.10472) * EXCL,
          y = j.y + Math.sin(q * 0.10472) * EXCL;
        if (
          x > 2 &&
          y > 2 &&
          x < W - 2 &&
          y < D - 2 &&
          (cell(x, y) === 2 || cell(x, y) === 6) &&
          !J.some((o) => o !== j && Math.hypot(o.x - x, o.y - y) < EXCL - 0.5)
        )
          E.push([x, y]);
        else {
          if (E.length > 1) L.push(E);
          E = [];
        }
      }
      if (E.length > 1) L.push(E);
    }
    ribbon(reachG, L, 0xa8261c, 2, 2);
  };
  // a quarter of the day from the work, all the way round
  const reach = (S, z, r) => {
    wipe(reachG);
    if (z == null) return;
    const J = jobsOf(S, z),
      L = [];
    for (const j of J) {
      let E = [];
      for (let k = 0; k <= 96; k++) {
        const x = j.x + Math.cos(k * 0.06545) * r,
          y = j.y + Math.sin(k * 0.06545) * r,
          on =
            k % 4 !== 3 &&
            x > 2 &&
            y > 2 &&
            x < W - 2 &&
            y < D - 2 &&
            cell(x, y) > 0 &&
            cell(x, y) < 4 &&
            !J.some((q) => q !== j && Math.hypot(q.x - x, q.y - y) < r - 0.5);
        if (on) E.push([x, y]);
        else {
          if (E.length > 1) L.push(E);
          E = [];
        }
      }
      if (E.length > 1) L.push(E);
    }
    ribbon(reachG, L, 0xa8261c, 1.4, 2);
  };
  const showAt = (x, y, go) => {
    if (x < 335 && (go || orbit.target.x > 400)) {
      const [T1, P1] = eye({
        ...VIEWS.high(),
        at: [x + (innerWidth >= 900 ? 0 : 26), ground(x, y) - 10, y + (innerWidth >= 900 ? 0 : 36)],
        el: 50,
        d: 560,
      });
      flown = true;
      fly = { t0: orbit.target.clone(), p0: cam.position.clone(), t: T1, p: P1, k: 0 };
      if (still.matches) {
        orbit.target.copy(T1);
        cam.position.copy(P1);
        fly = null;
      }
      window.onMapMove?.();
      dirty = 3;
      return;
    }
    const p = toScreen(x, y),
      top = 130,
      bot = innerHeight * 0.5,
      l = innerWidth >= 900 ? 460 : 40;
    if (!go && p[0] > l && p[0] < innerWidth - 40 && p[1] > top && p[1] < bot && orbit.dist < 900) return;
    const q = new THREE.Vector3(x, ground(x, y), y),
      off = cam.position.clone().sub(orbit.target),
      d = go ? 520 : Math.min(off.length(), 620),
      n = off.clone().setLength(d),
      low = innerWidth >= 900 ? 0 : 0.13 * d,
      a = Math.atan2(off.x, off.z),
      t = q.clone().add(new THREE.Vector3(Math.sin(a) * low, 0, Math.cos(a) * low));
    flown = true;
    fly = { t0: orbit.target.clone(), p0: cam.position.clone(), t, p: t.clone().add(n), k: 0 };
    if (still.matches) {
      orbit.target.copy(t);
      cam.position.copy(fly.p);
      fly = null;
    }
    window.onMapMove?.();
    dirty = 3;
  };
  {
    let d0 = null,
      drag = null;
    const el = gl.domElement;
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target !== el || !held6 || !e.isPrimary) return;
        const p = toScreen(held6.x, held6.y);
        if (Math.hypot(p[0] - e.clientX, p[1] - 8 - e.clientY) < 38) {
          drag = [p[0] - e.clientX, p[1] - e.clientY];
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true,
    );
    document.addEventListener(
      "pointermove",
      (e) => {
        if (!drag) return;
        e.stopPropagation();
        const q = hit6(e.clientX + drag[0], e.clientY + drag[1]);
        if (q) window.onMapDrag?.(q.x, q.y);
      },
      true,
    );
    for (const n of ["pointerup", "pointercancel"])
      document.addEventListener(
        n,
        (e) => {
          if (drag) {
            drag = null;
            d0 = null;
            e.stopPropagation();
          }
        },
        true,
      );
    el.addEventListener("pointerdown", (e) => {
      d0 = e.isPrimary ? [e.clientX, e.clientY] : null;
    });
    el.addEventListener("pointerup", (e) => {
      if (!d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8) return;
      const q = hit6(e.clientX, e.clientY);
      let b = null,
        bd = 24;
      for (const p of placed.P || []) {
        const s = toScreen(p.x, p.y),
          d = Math.hypot(s[0] - e.clientX, s[1] - 7 - e.clientY);
        if (d < bd) {
          bd = d;
          b = p.id;
        }
      }
      if (q) window.onMapTap?.(q.x, q.y, b);
    });
  }
  const offX = () => (innerWidth >= 900 ? -205 : 0),
    hit6 = (px, py) => {
      const a = new THREE.Vector3((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5)
          .unproject(cam)
          .sub(cam.position)
          .normalize(),
        q = cam.position.clone();
      for (let k = 0; k < 5000; k++) {
        q.addScaledVector(a, 1.6);
        if (q.x > 0 && q.x < W && q.z > 0 && q.z < D && q.y <= ground(q.x, q.z)) return { x: q.x, y: q.z };
      }
      return null;
    };
  const v3 = new THREE.Vector3(),
    toScreen = (x, y) => {
      v3.set(x, ground(x, y), y).project(cam);
      return [((v3.x + 1) / 2) * innerWidth, ((1 - v3.y) / 2) * innerHeight];
    };

  st = 3;
  for (const g of UNTIL) g.visible = false;
  UNTIL[3].visible = true;
  dressIn("ink");
  look("all", 1);
  cam.zoom = 1;
  size = tall() ? "t" : "w";
  fit();
  addEventListener("resize", fit);
  let last = performance.now(),
    clockT = 40,
    slowFor = 0,
    half = 0,
    skip = 0,
    ratio = Math.min(2, devicePixelRatio || 1),
    run6 = 1;
  function frame(now) {
    if (half && (skip ^= 1)) return requestAnimationFrame(frame);
    if (!document.hidden && now - last < 400) {
      slowFor = Math.max(0, slowFor + (now - last > (half ? 46 : 26) ? 1 : -1));
      if (slowFor > 40) {
        slowFor = 0;
        if (!half) half = 1;
        else if (ratio > 1.5) {
          ratio = Math.max(1.5, ratio - 0.25);
          gl.setPixelRatio(ratio);
          fit();
        }
      }
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (fly) {
      fly.k = Math.min(1, fly.k + dt / 1.5);
      const e = fly.k < 0.5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2;
      orbit.target.lerpVectors(fly.t0, fly.t, e);
      cam.position.lerpVectors(fly.p0, fly.p, e);
      if (fly.k >= 1) fly = null;
      dirty = 3;
    }
    orbit.update(!!fly);
    const g = ground(cam.position.x, cam.position.z) + 12;
    if (cam.position.x > 0 && cam.position.x < W && cam.position.z > 0 && cam.position.z < D && cam.position.y < g)
      cam.position.y = g;
    if (!still.matches && run6) {
      step(dt, (clockT += dt));
      dirty = Math.max(1, dirty);
    }
    if (dirty > 0) {
      dirty--;
      face2();
      gl.render(scene, cam);
      const d = cam.position.distanceTo(orbit.target) * Math.min(1, innerWidth / innerHeight + 0.45);
      fineInk.opacity = Math.max(0, Math.min(0.85, (1650 - d) / 1150));
      inkLine.opacity = Math.max(0.5, Math.min(1, 1.6 - d / 1900));
    }
    requestAnimationFrame(frame);
  }
  window.MAP = {
    allow: (f) => {
      if (!f) {
        okU.value = 0;
        dirty = 3;
        return;
      }
      okD.set(f);
      okT.needsUpdate = true;
      okU.value = 0.8;
      dirty = 3;
    },
    dbg: () => people,
    get waiting() {
      return toWalk.length;
    },
    get raining() {
      return rain.visible;
    },
    sync,
    reset,
    look: (k, now) => look(k, now),
    ghost,
    reach,
    zone,
    showAt,
    run: (v) => {
      run6 = v;
      dirty = 3;
    },
    toScreen,
    get dist() {
      return orbit.dist;
    },
    get placed() {
      return placed;
    },
    get people() {
      return people.length;
    },
    step,
  };
  requestAnimationFrame(frame);
  wait.remove();
  window.mapReady?.();
}
start().catch((e) => {
  const w = document.getElementById("wait");
  if (w) w.textContent = "The map needs 3D graphics, and this browser did not provide them. The Book still works.";
  console.error(e);
  window.mapFailed?.();
});
