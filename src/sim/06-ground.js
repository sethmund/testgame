// The ground, as the rules see it. 0 nothing can stand there, 1 Highland ground, 2 the mound, 3 Lowland ground, 4 marsh, 5 rock, 6 water
const GRID =
    "5z5o0m3z3z3z3z3j4z4a5z5o0m3z3z3z3z3j4z4a5z5n0m3z3z3z3z3k4z4a5s1a5t0m3z3z3z3z3k4z4a5r1c5r0m3z3z3z3z3l4z4a5r1c5r0l3z3z3z3z3m4z4a5r1c5s0k3z3z3z3z3m4z4a5r1c5s0j3z3z3z3z3n4z4a5r1d5r0i3z3z3z3z3o4z4a5n1i5p0i3z3z3z3z3p4z4a5j1q5l0i3z3z3z3z3p4z4a5f1y5g0i3z3z3z3z3q4z4a5f1z5f0i3z3z3z3z3q4z4a5d1m6c1m5f0i3j0e3z3z3z3z4z4b5b1l6h1l5f0h3h0j3z3z3z3w4z4b5a1k6q1f5f0h3f0o3h0f3z3z3z3e4z4b1j6u1e5f0h3a0z0h3z3z3z3d4z4b1i6w1e5f0z0q3z3z3z3c4z4b1h6y1d5h0z0o3z3z3z3d4z4a1g6z1e5h0z0o3z3z3z3c4z4a1g6z1e5i0z0n3z3z3z3c4z4a1g6z6a1d5j0z0n3z3z3z3b4z4a1f6z6b1d5j0o2f0t3z3z3z3a4z4a1e6z6d1d5i0m2m0p3z3z3z4z4a1c6z6g1c5i0l2v0i3z3z3y4z4a6z6k1b5h0k2y0h3z3z3y4z4a6z6l1b5e0h2z2e0h3z3z3x4z4a6z6m1a5e0e2z2h0i3z3z3w4z4a1b6z6k1a5d0d2z2k0h3z3z3w4z4a1d6z6j1a5c0c2z2m0h3z3z3v4z4a1e6z6i1b5a0c2z2o0g3z3z3v4z4a1e6z6j1a0c2z2p0g3z3z3v4z4a1f6z6j0b2z2r0g3z3z3u4z4a1g6z6i0b2z2s0f3z3z3u4z4a5b1f6z6j2z2s0g3z3z3t4z4a5b1f6z6q2z2m0g3z3z3s4z4a5c1e6z6w2z2g0h3z3z3r4z4a5c1e6z6h0b2a6p2z2d0h3z3z3q4z4a5c1e6z6h0b2h6l2z2b0h3z3z3p4z4a5c1f6z6g0b2m6j2y0h3z3z3i6j4x5c1f6z6e1b0b2q6i2w0h3z3z3c6r4u5c1g6z6d1a5a0b2t6i2u0g3z3z6v4t5c1i6z6a1a5b0b2w6h2s0h3z3v6y4t5c1j6y1b5b0c2x6i2p0f6f3z3o6z6b4t5c1l6u1d5c0c2z6i2m0a6p3z3h6z6d4t5c1m6t1c5d0e2z2a6j2f6w3z3b6z6g4t5d1m6r1d5d0f2z2b6z6o3t6z6k4t5e1m6q1c5f0e2z2e6z6q3k6z3g4b6d4v5j1i6o1d5f0e2z2i6z6z6s3l4z4b5k1i6m1d5g0e2z2r0g3g6z6r3o4z4c5l1h6l1d5h0e2z2r0g3k6z6k3r4z4c5n1f6d1d6c1d5j0d2z2r0g3m6z6f3u4z4c5o1f6c1k5i0f2z2q0g3p6z3x4z4c5p1r5j0f2z2q0g3t6s3z3b4z4b5q1q5j0g2z2p0g3z6g3z3i4z4a5r1o5k0g2z2o0h3z3z3p4z4a5t1l5k0g2z2p0h3z3z3p4z4a5z5d1a5l0f2z2q0g3z3z3q4z4a5z5p0g2z2p0h3z3z3q4z4a5z5o0g2z2p0i3z3z3q4z4a5z5o0k2z2k0i3z3z3r4z4a5z5n0n2z2i0i3z3z3r4z4a5z5k0r2z2g0i3z3z3s4z4a5z5j0d5d0l2z2e0j3z3z3s4z4a5z5j0d5e0l2z2b0k3z3z3t4z4a5z5l0c5e0l2x0m3z3z3t4z4b5z5l0c5e0l2v0n3z3z3u4z4b5z5m0c5c0n2s0o3z3z3v4z4b5z5n0a5d0o2o0p3z3z3w4z4c5z5s0z0r3z3z3y4z4c5z5r0z0q3z3z3z3a4z4c5z5r0z0p3z3z3z3c4z4b5z5q0z0o3z3z3z3f4z4a5z5q0o3b0w3z3z3z3g4z4a5z5p0q3b0g3d0i3z3z3z3i4z4a5z5p0r3o0c3z3z3z3l4z4a5z5p0r3z3z3z3z3d4z4a5z5p0r3z3z3z3z3d4z4a5z5p0r3z3z3z3z3d4z4a5z5p0r3z3z3z3z3d4z4a5z5p0q3z3z3z3z3e4z4a5z5p0n3z3z3z3z3h4z4a5z5p0m3z3z3z3z3i4z4a5z5p0m3z3z3z3z3i4z4a5z5p0l3z3z3z3z3j4z4a5z5p0l3z3z3z3z3j4z4a5z5p0l3z3z3z3z3j4z4a5z5p0l3z3z3z3z3j4z4a5z5p0m3z3z3z3z3i4z4a5z5p0m3z3z3z3z3i4z4a".replace(
      /(\d)([a-z])/g,
      (_, c, n) => c.repeat(n.charCodeAt(0) - 96),
    ),
  RIV = [
    [320, 283.8, 14.0],
    [360, 288.7, 15.1],
    [400, 294.2, 15.3],
    [440, 301.2, 15.5],
    [480, 310.7, 15.8],
    [520, 323.0, 16.0],
    [560, 337.1, 16.2],
    [600, 352.0, 16.4],
    [640, 366.1, 16.7],
    [680, 376.5, 16.9],
    [720, 380.0, 22.0],
    [760, 375.3, 29.1],
    [800, 369.0, 33.4],
    [840, 369.5, 37.6],
    [880, 378.5, 41.9],
    [920, 391.0, 44.7],
    [960, 401.9, 46.0],
    [1000, 408.7, 47.3],
    [1040, 410.5, 48.7],
    [1080, 406.2, 50.0],
    [1120, 396.8, 51.3],
    [1160, 384.0, 52.7],
    [1200, 369.8, 54.0],
    [1240, 356.9, 55.3],
    [1280, 348.4, 56.7],
    [1320, 345.9, 58.0],
    [1360, 348.1, 59.3],
    [1400, 353.6, 60.7],
    [1440, 360.9, 62.0],
  ],
  CRK = [
    [
      [884, 363],
      [896, 346],
      [904, 328],
      [902, 305],
      [919, 288],
      [925, 266],
      [916, 235],
      [939, 216],
      [954, 194],
      [959, 166],
      [970, 140],
      [991, 116],
      [1012, 90],
      [1006, 53],
      [1022, 23],
      [1038, -7],
      [1038, -7],
    ],
    [
      [1088, 384],
      [1094, 364],
      [1097, 342],
      [1103, 322],
      [1118, 301],
      [1130, 281],
      [1133, 254],
      [1142, 228],
      [1173, 211],
      [1169, 177],
      [1188, 153],
      [1191, 120],
      [1190, 83],
      [1215, 58],
      [1239, 30],
      [1248, -5],
      [1248, -5],
    ],
    [
      [950, 418],
      [956, 434],
      [964, 449],
      [979, 461],
      [989, 478],
      [983, 503],
      [986, 526],
      [1009, 539],
      [1012, 563],
      [1021, 586],
      [1050, 598],
      [1068, 619],
      [1072, 648],
      [1076, 678],
      [1091, 703],
      [1110, 726],
      [1110, 726],
    ],
    [
      [1164, 405],
      [1170, 421],
      [1168, 442],
      [1175, 458],
      [1199, 470],
      [1201, 491],
      [1207, 512],
      [1231, 527],
      [1246, 545],
      [1248, 572],
      [1246, 601],
      [1251, 629],
      [1272, 650],
      [1294, 670],
      [1300, 702],
      [1322, 724],
      [1322, 724],
    ],
    [
      [1134, 263],
      [1136, 249],
      [1147, 238],
      [1166, 230],
      [1171, 214],
      [1171, 192],
      [1177, 172],
      [1190, 154],
      [1207, 139],
      [1225, 122],
      [1238, 100],
      [1249, 73],
      [1282, 65],
      [1304, 45],
      [1321, 18],
      [1344, -4],
      [1344, -4],
    ],
    [
      [981, 520],
      [982, 532],
      [983, 546],
      [990, 559],
      [1008, 565],
      [1028, 568],
      [1040, 580],
      [1046, 602],
      [1066, 609],
      [1088, 619],
      [1092, 649],
      [1112, 667],
      [1140, 675],
      [1162, 691],
      [1185, 711],
      [1211, 727],
      [1211, 727],
    ],
    [
      [1338, 332],
      [1369, 320],
      [1401, 300],
      [1432, 264],
      [1464, 230],
      [1495, 212],
      [1527, 182],
      [1558, 139],
      [1566, 130],
    ],
    [
      [1372, 340],
      [1399, 336],
      [1426, 316],
      [1452, 299],
      [1479, 296],
      [1506, 281],
      [1533, 266],
      [1559, 248],
      [1566, 241],
    ],
    [
      [1400, 354],
      [1423, 354],
      [1446, 355],
      [1469, 348],
      [1492, 344],
      [1514, 332],
      [1537, 328],
      [1560, 339],
      [1566, 340],
    ],
    [
      [1396, 357],
      [1419, 361],
      [1443, 378],
      [1466, 392],
      [1490, 389],
      [1513, 400],
      [1537, 420],
      [1560, 435],
      [1566, 440],
    ],
    [
      [1364, 360],
      [1392, 373],
      [1420, 398],
      [1448, 424],
      [1475, 458],
      [1503, 479],
      [1531, 503],
      [1559, 550],
      [1566, 563],
    ],
    [
      [1330, 360],
      [1363, 376],
      [1395, 412],
      [1428, 459],
      [1460, 500],
      [1493, 549],
      [1525, 593],
      [1558, 638],
      [1566, 654],
    ],
    [
      [1432, 264],
      [1451, 249],
      [1469, 234],
      [1488, 206],
      [1506, 172],
      [1524, 139],
      [1543, 100],
      [1561, 68],
      [1566, 62],
    ],
    [
      [1459, 299],
      [1474, 290],
      [1488, 272],
      [1503, 264],
      [1518, 250],
      [1533, 233],
      [1548, 216],
      [1562, 187],
      [1566, 179],
    ],
    [
      [1466, 392],
      [1480, 397],
      [1494, 415],
      [1508, 428],
      [1521, 443],
      [1535, 458],
      [1549, 468],
      [1563, 491],
      [1566, 499],
    ],
    [
      [1462, 442],
      [1476, 452],
      [1490, 468],
      [1505, 491],
      [1519, 516],
      [1534, 551],
      [1548, 580],
      [1562, 599],
      [1566, 606],
    ],
    [
      [1480, 346],
      [1492, 352],
      [1504, 350],
      [1516, 352],
      [1528, 362],
      [1539, 368],
      [1551, 380],
      [1563, 389],
      [1566, 388],
    ],
  ],
  GW8 = 195,
  GH8 = 90,
  MOUND = [556, 356, 274];
/* the Highlands are a ledge round the lake. How far it is from the water, how wide the ledge is there, and where the rock starts */
const HW = 48,
  SHORE = (() => {
    const wet = [],
      a = new Float32Array(HW * GH8);
    for (let j = 0; j < GH8; j++) for (let i = 0; i < 41; i++) if (GRID[j * GW8 + i] === "6") wet.push([i, j]);
    for (let j = 0; j < GH8; j++)
      for (let i = 0; i < HW; i++) {
        let d = 1e9;
        for (const [u, v] of wet) d = Math.min(d, (u - i) ** 2 + (v - j) ** 2);
        a[j * HW + i] = Math.sqrt(d) * 8 - 4;
      }
    return a;
  })(),
  shoreD = (x, y) => {
    const u = Math.max(0, Math.min(HW - 1.001, x / 8 - 0.5)),
      v = Math.max(0, Math.min(GH8 - 1.001, y / 8 - 0.5)),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      q = (m, n) => SHORE[n * HW + m];
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  },
  wave9 = (x, y) => Math.sin(x * 0.045 + y * 0.021) * 0.5 + Math.sin(x * 0.019 - y * 0.052 + 2) * 0.5,
  // from the dam to the falls it is left as it was
  byDam = (x, y) => x > 306 && y > 222 && y < 352,
  ledgeW = (x, y) => Math.min(84 + 12 * wave9(x, y), Math.max(40, shoreD(x, y) + Math.min(y - 20, 700 - y))),
  ss9 = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  // the height of the ground up here, given what the hill was
  ledge = (x, y, h) => {
    if (x > 430) return h;
    const d = shoreD(x, y);
    if (d < 1 && x < 318) return h;
    const k = 1 - ss9(314, 338, x),
      dam = 1 - ss9(306, 322, x) * ss9(216, 240, y) * (1 - ss9(346, 372, y)),
      w = ledgeW(x, y),
      flat = Math.min(h, 137 + Math.min(d, w) * 0.045),
      // the south side is cut down low, so that anybody can see over it
      s = ss9(300, 372, y) * (1 - ss9(392, 428, x)),
      cap = 158 + 9 * wave9(x * 1.7, y * 1.7),
      far = 232 + 16 * wave9(x * 1.3, y),
      // the shoulder between the lake and the city comes down toward the falls
      e = ss9(280, 312, x) * (1 - ss9(392, 428, x)),
      high = far + (cap + 34 * (1 - ss9(110, 205, y)) - far) * e,
      top = h + (Math.min(h, high + (cap - high) * s) - h) * (1 - ss9(392, 428, x)),
      on = flat + (top - flat) * ss9(w, w + 20, d),
      to = top + (on - top) * k;
    return top + (to - top) * dam;
  };
const cell = (x, y) => {
  const i = (x / 8) | 0,
    j = (y / 8) | 0;
  if (i < 0 || j < 0 || i >= GW8 || j >= GH8 || x < 0 || y < 0) return 0;
  const g = +GRID[j * GW8 + i];
  if (x > 318 || g === 6 || byDam(x, y)) return g;
  const d = shoreD(x, y);
  return d < ledgeW(x, y) - 3 ? 1 : 5;
};
const segD = (x, y, a, b) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
  return Math.hypot(a[0] + u * t - x, a[1] + v * t - y);
};
const rivAt = (x) => {
  const t = Math.max(0, Math.min(RIV.length - 1.001, (x - 320) / 40)),
    i = t | 0,
    f = t - i,
    a = RIV[i],
    b = RIV[i + 1];
  return { y: a[1] + (b[1] - a[1]) * f, w: a[2] + (b[2] - a[2]) * f, a: Math.atan2(b[1] - a[1], 40) };
};
// how far to the water's edge
// from the bank of the river itself. Less than nothing is in it
const riverD = (x, y) => {
  let d = 1e9;
  for (let i = 0; i + 1 < RIV.length; i++)
    d = Math.min(d, segD(x, y, RIV[i], RIV[i + 1]) - (RIV[i][2] + RIV[i + 1][2]) / 4);
  return d;
};
const waterD = (x, y) => {
  let d = 1e9;
  for (let i = 0; i + 1 < RIV.length; i++)
    d = Math.min(d, segD(x, y, RIV[i], RIV[i + 1]) - (RIV[i][2] + RIV[i + 1][2]) / 4);
  if (x > 860)
    for (const c of CRK) for (let i = 0; i + 1 < c.length; i++) d = Math.min(d, segD(x, y, c[i], c[i + 1]) - 2);
  return d;
};
// half its length and half its depth, on the ground
const FOOT = {
    mine: [16, 17],
    far: [15, 9],
    bath: [12, 9],
    mkt: [19, 13],
    hall: [15, 11],
    cist: [7.6, 7.6],
    hearth: [12, 8],
    levee: [19, 4.5],
    smoke: [9, 7],
    cabin: [13.5, 6],
    barr: [18.5, 7.5],
    stilt: [8.8, 7.5],
    works: [19, 10],
    gran: [16, 9],
    grave: [16, 10],
    saw: [17, 9],
    yard: [21, 11],
    store: [16, 9],
    yd0: [21, 11],
    yd1: [21, 11],
    st0: [16, 9],
    st2: [16, 9],
    w0: [5, 5],
    w1: [5, 5],
    w2: [5, 5],
  },
  RP = 29,
  PATCH = 4 * RP * RP,
  REACH = 86,
  ONFOOT = 0.2;
const meadow = (x, y) => Math.hypot(x - MOUND[0], y - MOUND[1]) < MOUND[2] + 74;
const corner = (q, [u, v]) => {
  const c = Math.cos(q.a || 0),
    s = Math.sin(q.a || 0);
  return [
    [-u, -v],
    [u, -v],
    [u, v],
    [-u, v],
  ].map(([a, b]) => [q.x + a * c - b * s, q.y + a * s + b * c]);
};
