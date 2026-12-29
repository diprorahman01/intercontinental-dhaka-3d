import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer();
    this.onloadend();
  }
};
const wood = 0x493028,
  cream = 0xeee2cd,
  white = 0xfffaf0,
  gold = 0xc39550,
  light = 0xffdfa0,
  black = 0x20262b,
  green = 0x174e43,
  glass = 0x376179;
let groups, scene, accent;
function add(g, x, y, z, c, ry = 0, rz = 0, rx = 0) {
  g.rotateX(rx);
  g.rotateZ(rz);
  g.rotateY(ry);
  g.translate(x, y, z);
  (groups[c] ??= []).push(g.index ? g.toNonIndexed() : g);
}
function b(x, y, z, w, h, d, c, r = 0, a = 0) {
  add(
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    x,
    y,
    z,
    c,
    a,
  );
}
// Rounded, subdivided fabric. The edge falloff lets the quilt fold over the mattress.
function textile(x, y, z, w, h, d, color, kind, angle = 0) {
  const pillow = kind === "pillow",
    runner = kind === "runner";
  const g = new T.BoxGeometry(w, h, d, pillow ? 30 : 90, 8, pillow ? 15 : 44);
  const pos = g.attributes.position;
  const radius = Math.min(h * 0.46, d * 0.42, 0.091);
  const bounds = new T.Vector3(w / 2 - radius, h / 2 - radius, d / 2 - radius);
  const low = bounds.clone().negate();
  for (let i = 0; i < pos.count; i++) {
    const raw = new T.Vector3().fromBufferAttribute(pos, i);
    const q = raw.clone().clamp(low, bounds);
    const v = raw.sub(q).normalize().multiplyScalar(radius).add(q);
    const a = v.x,
      b = v.z + z,
      u = (2 * a) / w,
      t = (2 * v.z) / d;
    const crease =
      0.006 * Math.sin(26 * a + 3 * Math.sin(b * 5)) +
      0.004 * Math.sin(37 * b + 8 * a) +
      0.009 * Math.sin(9 * a + 7 * b);
    if (pillow) {
      v.y *= 1 - 0.31 * (u * u + t * t);
      v.z *= 1 - 0.26 * u * u;
      v.z += crease * 0.7;
      v.y += crease;
    } else {
      v.y +=
        crease +
        0.012 * Math.cos(4 * a + b * 3) -
        0.33 * Math.pow(Math.abs(u), 13);
      if (!runner) v.y -= 0.29 * Math.pow(Math.max(0, t), 9);
      v.x += crease * Math.abs(u);
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  add(g, x, y, z, color, angle);
}
function cyl(x, y, z, r, h, c, top = r) {
  add(new T.CylinderGeometry(top, r, h, 20), x, y, z, c);
}
function ball(x, y, z, w, h, d, c, a = 0, t = 0) {
  add(new T.SphereGeometry(1, 10, 6).scale(w, h, d), x, y, z, c, a, t);
}
function plant(x, z, k = 1) {
  cyl(x, 0.29 * k, z, 0.21 * k, 0.58 * k, wood, 0.3 * k);
  for (let j = 0; j < 12; j++)
    ball(
      x,
      1 * k,
      z,
      0.12 * k,
      (0.52 + (j % 3) * 0.12) * k,
      0.05 * k,
      [0x315d35, 0x537842, 0x779853][j % 3],
      j * 2,
      0.23 + (j % 5) * 0.18,
    );
}
function palm(x, z) {
  cyl(x, 2.6, z, 0.19, 5.2, 0x664937, 0.11);
  for (let j = 0; j < 13; j++) {
    let a = j * 2.4;
    for (let t = 1; t <= 7; t++) {
      let r = t * 0.36;
      ball(
        x + Math.cos(a) * r,
        5.1 + 0.5 * Math.sin(t * 0.56) + (j % 3) * 0.35 - r * 0.16,
        z - Math.sin(a) * r,
        0.4,
        0.09,
        0.13 + 0.15 * Math.sin(t * 0.43),
        [0x315c36, 0x436634, 0x6b8337][j % 3],
        a,
        0.7 - 0.21 * t,
      );
    }
  }
}
function lamp(x, z, y = 0.65) {
  cyl(x, y + 0.24, z, 0.025, 0.48, gold);
  cyl(x, y + 0.02, z, 0.15, 0.04, gold);
  cyl(x, y + 0.5, z, 0.23, 0.32, light, 0.17);
}
function sofa(x, z, w = 2) {
  b(x, 0.21, z, w, 0.34, 0.83, wood, 0.05);
  b(x, 0.42, z, w, 0.19, 0.88, cream, 0.08);
  b(x, 0.73, z - 0.38, w, 0.7, 0.19, accent, 0.09);
  for (let s of [-1, 1]) {
    b(x + s * (w / 2 - 0.09), 0.53, z, 0.18, 0.43, 0.9, accent, 0.08);
    b(x + s * w * 0.27, 0.7, z - 0.17, 0.38, 0.43, 0.18, gold, 0.08, s * 0.23);
  }
}
function table(x, z, r = 0.6) {
  cyl(x, 0.36, z, 0.16, 0.7, gold);
  cyl(x, 0.71, z, r, 0.07, wood);
  cyl(x, 0.755, z, r * 0.97, 0.02, cream);
  cyl(x, 0.88, z, 0.085, 0.25, gold, 0.045);
  for (let i = 0; i < 6; i++)
    ball(
      x + 0.09 * Math.cos(i),
      1.05,
      z + 0.09 * Math.sin(i),
      0.08,
      0.08,
      0.08,
      white,
    );
}
function chandelier(x, z, y) {
  cyl(x, y + 0.45, z, 0.025, 0.9, gold);
  for (let k = 1; k <= 3; k++) {
    add(new T.TorusGeometry(k * 0.27, 0.023, 8, 48), x, y - 0.23 + k * 0.14, z, gold, 0, 0, Math.PI / 2);
    for (let i = 0; i < 24; i++)
      cyl(
        x + k * 0.27 * Math.cos((i * Math.PI) / 12),
        y - 0.38 + k * 0.14,
        z + k * 0.27 * Math.sin((i * Math.PI) / 12),
        0.028,
        0.25,
        light,
      );
  }
}
function shell(w, d, h, out = false) {
  b(0, -0.12, 0, w, 0.24, d, out ? 0xb9a587 : cream);
  if (out) {
    skyline();
    for (let i = -8; i <= 8; i += 4) for (let s of [-1, 1]) palm(i, s * 9);
    return;
  }
  b(0, h + 0.1, 0, w, 0.2, d, 0xe6d2b4);
  for (let s of [-1, 1]) {
    b(0, h / 2, (s * d) / 2, w, h, 0.14, s === 1 ? 0xb99474 : cream);
    b((s * w) / 2, h / 2, 0, 0.14, h, d, s === 1 ? 0x91bbce : 0xb8987e);
    for (let y of [0.12, h - 0.15]) {
      b(0, y, s * (d / 2 - 0.09), w, 0.1, 0.09, y < 1 ? wood : light);
      b(s * (w / 2 - 0.09), y, 0, 0.09, 0.1, d, y < 1 ? wood : light);
    }
    for (let z = -d / 2; z < d / 2; z += 1.2)
      b(s * (w / 2 - 0.12), h / 2, z, 0.09, h, 0.065, wood);
  }
  for (let x = -w / 2 + 1; x < w / 2; x += 2)
    for (let z = -d / 2 + 1; z < d / 2; z += 2)
      cyl(x, h - 0.022, z, 0.094, 0.04, light);
  for (let i = 0; i < d; i++) {
    b(0, 0.001, i - d / 2, w, 0.003, 0.015, 0x897969);
  }
  for (let i = 0; i < w; i++) b(i - w / 2, 0.001, 0, 0.015, 0.003, d, 0x897969);
}
function skyline() {
  for (let n = 0; n < 92; n++) {
    const a = n * 2.4,
      r = 58 + (n % 13),
      h = 3 + ((n * 37) % 17);
    b(
      r * Math.cos(a),
      h / 2,
      r * Math.sin(a),
      4 + (n % 5),
      h,
      5,
      [0x817e71, 0x878e90, 0xbab3a1][n % 3],
    );
    for (let k = 1; k < h; k += 2)
      b(
        r * Math.cos(a),
        k,
        r * Math.sin(a),
        4.12 + (n % 5),
        0.44,
        5.1,
        0x52606b,
      );
  }
}
function exterior() {
  skyline();
  for (let s of [-1, 1])
    for (let j = 0; j < 18; j++) {
      const x = s * (9 + j * 1.48);
      b(x, 0.24, 9.57, 1.49, 0.48, 0.75, cream);
      for (let k = 0; k < 4; k++)
        ball(
          x - 0.52 + 0.35 * k,
          0.72,
          9.57,
          0.36,
          0.37,
          0.32,
          [0x47673b, 0x345e39, 0x6a8535][(j + k) % 3],
        );
      b(x, 0.32, 9.96, 1.25, 0.047, 0.04, light);
    }
  for (let j = 0; j < 28; j++)
    b(j * 2.4 - 32, 0.006, 15, 0.018, 0.006, 12.9, 0x47423b);

  b(0, -0.25, 0, 155, 0.45, 155, 0x456443);
  b(0, -0.04, 15, 68, 0.08, 13, 0x676566);
  b(0, 15, -7, 51, 30, 14, cream);
  for (let s of [-1, 1]) {
    for (let j = -12; j <= 12; j++) {
      let x = j * 1.94;
      b(x - 0.97, 16, s * 7.3 - 7, 0.28, 28, 0.8, 0xd6bf98);
      for (let i = 0; i < 9; i++) {
        let y = 3 + i * 2.98,
          c =
            (j * 3 + i * 7) % 9 === 0
              ? light
              : [glass, 0x29465a, 0x578397][Math.abs(j + i) % 3];
        const shape = new T.Shape();
        shape.moveTo(-0.73, 0);
        shape.lineTo(0.73, 0);
        shape.lineTo(0.73, 1.68);
        shape.absarc(0, 1.68, 0.73, 0, Math.PI);
        shape.closePath();
        add(
          new T.ShapeGeometry(shape, 7),
          x,
          y,
          s * 7.06 - 7,
          c,
          s < 0 ? Math.PI : 0,
        );
        b(x, y + 0.1, s * 7.26 - 7, 1.62, 0.19, 0.59, cream);
        b(x, y + 1, s * 7.1 - 7, 0.055, 1.85, 0.06, gold);
        b(x, y + 0.71, s * 7.11 - 7, 1.5, 0.05, 0.07, black);
      }
    }
    b(s * 25.2, 15, -7, 1, 30, 15, 0xd1b38a);
    for (let j = -5; j <= 5; j += 2)
      b(s * 25.8, 15, j - 7, 0.28, 30, 0.4, cream);
    for (let j = 0; j < 5; j++) {
      palm(s * (10 + j * 4.4), 6 + (j % 2) * 2);
      palm(s * (12 + j * 6), 23);
      ball(s * (11 + j * 4), 0.45, 8, 2.4, 0.76, 1.2, 0x254c29);
    }
    for (let j = 0; j < 10; j++) {
      cyl(s * 7, 0.4, 1 + j * 1.4, 0.09, 0.8, black);
      cyl(s * 7, 0.83, 1 + j * 1.4, 0.1, 0.2, light);
    }
    for (let z of [1, 7.5]) {
      cyl(s * 5.6, 1.95, z, 0.29, 3.9, cream);
      cyl(s * 5.6, 3.6, z, 0.34, 0.18, gold);
    }
  }
  b(0, 0.025, 5, 17, 0.05, 10, 0xbfae97);
  b(0, 1.54, 0.1, 49, 3, 0.15, glass);
  for (let i = -12; i <= 12; i++) b(i * 2, 1.5, 0.22, 0.13, 3, 0.2, gold);
  b(0, 3.87, 4, 14, 0.42, 9, cream);
  b(0, 3.8, 8.52, 14, 0.12, 0.07, gold);
  for (let i = -6; i <= 6; i++) b(i, 3.64, 4, 0.075, 0.035, 8, light);
  b(0, 1.52, 0.31, 4.5, 3, 0.1, black);
}
function room(i) {
  let w = [0, 0, 8, 9, 10, 12, 14][i],
    l = w / 2;
  shell(w, 10, 3.45);
  b(0, 0.016, -1, w - 0.4, 0.026, 7.5, 0x79594b);
  const x = i > 4 ? -2 : -0.55;
  b(x, 1.55, -4.82, 4.5, 3.1, 0.19, wood);
  b(x, 1.64, -4.69, 2.86, 2.46, 0.08, light);
  for (let j = -2; j <= 2; j++)
    for (let k = 0; k < 4; k++)
      b(
        x + j * 0.53,
        0.84 + 0.52 * k,
        -4.6,
        0.527,
        0.517,
        0.16,
        0xbca387,
        0.045,
      );
  b(x, 0.28, -3.25, 2.45, 0.48, 2.68, wood, 0.08);
  b(x, 0.62, -3.25, 2.47, 0.38, 2.65, white, 0.14);
  textile(x, 0.812, -2.99, 2.77, 0.2, 2.4, white, "quilt");
  textile(x, 0.94, -2.45, 2.78, 0.052, 0.61, accent, "runner");
  for (let s of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      textile(
        x + s * 0.56,
        1.04 + j * 0.17,
        -4.06 - j * 0.19,
        1.05,
        0.28,
        0.63,
        white,
        "pillow",
        s * 0.06,
      );
    b(x + s * 1.7, 0.36, -4.13, 0.8, 0.68, 0.74, wood, 0.04);
    lamp(x + s * 1.7, -4.13, 0.7);
  }
  b(x, 0.3, -1.45, 1.9, 0.49, 0.54, accent, 0.11);
  b(x, 1.52, 1.28, 3.2, 3.04, 0.16, wood);
  b(x, 1.61, 1.16, 1.89, 1.06, 0.1, black);
  b(x, 0.55, 1, 2.7, 0.16, 0.55, gold);
  for (let s of [-1, 1])
    for (let j = 0; j < 13; j++)
      cyl(
        l - 0.28,
        1.7,
        s * (4.75 - j * 0.12),
        0.11,
        3.4,
        j % 2 ? 0xb69a78 : 0xe0c5a3,
      );
  sofa(l - 1.52, -3.75, i === 2 ? 1.26 : 2);
  table(l - 1.48, -2.48, 0.42);
  b(l - 0.68, 0.78, 0.18, 1.07, 0.1, 2, wood);
  for (let z of [-0.67, 0.98]) b(l - 0.68, 0.39, z, 1, 0.78, 0.09, wood);
  lamp(l - 0.7, 0.85, 0.84);
  sofa(l - 1.65, 0.17, 0.82);
  if (i >= 4) {
    sofa(l - 2.1, 2.14, 2.7);
    table(l - 2, 3.52);
    chandelier(l - 2, 3, 2.65);
  }
  if (i >= 5) {
    b(0.22, 1.72, -3.15, 0.17, 3.44, 3.6, wood);
    b(0.22, 1.72, 2, 0.17, 3.44, 4.5, wood);
  }
  if (i === 6) {
    table(2, -2.6, 1);
    for (let z of [-3.35, -1.85])
      for (let x of [1, 3]) cyl(x, 0.26, z, 0.33, 0.49, accent);
  }
  // Bath behind media wall with open entry on right
  b(-l + 1.86, 1.7, 1.53, 3.72, 3.4, 0.13, 0xb59373);
  b(-l + 3.68, 1.7, 4.31, 0.12, 3.4, 1.32, cream);
  b(-l + 1.8, 0.04, 3.25, 3.58, 0.07, 3.3, 0xb8b6af);
  b(-l + 0.86, 0.34, 3.26, 1.3, 0.65, 2.28, white, 0.24);
  ball(-l + 0.86, 0.66, 3.26, 0.51, 0.05, 0.97, 0x8dc3c5);
  b(-l + 2.62, 0.49, 4.55, 1.75, 0.87, 0.76, wood);
  b(-l + 2.62, 0.95, 4.55, 1.83, 0.09, 0.81, white);
  cyl(-l + 2.62, 1.06, 4.5, 0.32, 0.15, cream);
  b(-l + 2.62, 1.89, 4.88, 1.59, 1.4, 0.06, light);
  b(-l + 2.62, 1.89, 4.82, 1.46, 1.27, 0.05, 0x75898c);
  cyl(-l + 0.39, 1.56, 4.54, 0.03, 2, gold);
  cyl(-l + 0.39, 2.55, 4.54, 0.22, 0.06, gold);
  b(-l + 0.42, 1.46, -0.1, 0.78, 2.92, 2.2, wood);
  for (let z of [-0.2, 0]) b(-l + 0.84, 1.48, z, 0.06, 0.62, 0.045, gold);
  plant(l - 0.63, 4.32);
  // Decorative cushions, stitched runner, reading lights and bedside drawers.
  for (let side of [-1, 1]) {
    textile(
      x + side * 0.41,
      1.21,
      -3.63,
      0.71,
      0.54,
      0.23,
      accent,
      "pillow",
      side * 0.1,
    );

    for (let h of [0.25, 0.5]) {
      b(x + side * 1.7, h, -3.752, 0.73, 0.22, 0.03, 0x714737, 0.012);
      b(x + side * 1.7, h, -3.722, 0.22, 0.024, 0.04, gold);
    }
  }
  for (let j = 0; j < 16; j++)
    b(-l + 0.105, 1.65, -3.72 + j * 0.13, 0.035, 2.96, 0.035, wood);
  b(-l + 0.15, 1.84, -2.77, 0.08, 1.39, 1.23, gold);
  b(-l + 0.2, 1.84, -2.77, 0.05, 1.31, 1.15, cream);
  for (let j = 0; j < 7; j++)
    ball(
      -l + 0.25,
      1.77 + 0.21 * Math.sin(j),
      -3.21 + j * 0.14,
      0.025,
      0.27,
      0.095,
      j % 2 ? accent : gold,
    );
  for (let j = 0; j < 3; j++)
    cyl(-l + 3.13 + j * 0.1, 1.1, 4.56, 0.043, 0.21, green);

  chandelier(x, -0.85, 3.10);
}
function venue(i) {
  shell(20, 20, 6, i === 7 || i === 11);
  if (i === 1) {
    for (let j = -1; j <= 1; j++) {
      b(j * 3, 0.6, -5, 2.9, 1.2, 1.2, wood, 0.07);
      b(j * 3, 0.58, -4.39, 2.76, 1, 0.12, cream, 0.05);
      b(j * 3, 1.22, -5, 2.96, 0.09, 1.28, gold);
      b(j * 3, 1.43, -5, 0.55, 0.36, 0.08, black);
      lamp(j * 3 + 0.94, -5, 1.26);
      b(j * 3, 2.97, -7, 2.97, 5.94, 0.18, wood);
      for (let k = -6; k <= 6; k++)
        b(j * 3 + k * 0.22, 3, -6.89, 0.035, 5.9, 0.07, gold);
      chandelier(j * 4, -2, 4.7);
    }
    for (let s of [-1, 1]) {
      for (let j = -4; j < 5; j++) {
        b(s * 5.8, 0.013, j * 2, 5, 0.024, 1.94, 0x262426);
        b(s * 2.84, 0.02, j * 2, 0.12, 0.035, 2, gold);
      }
      for (let z of [-5, 1, 6]) {
        cyl(s * 6, 3, z, 0.35, 6, cream);
        cyl(s * 6, 0.25, z, 0.4, 0.5, gold);
        plant(s * 5.1, z, 1.45);
      }
      b(s * 5, 0.04, 3.44, 4.5, 0.04, 3.45, 0x9d6345);
      sofa(s * 5, 2.57, 3);
      table(s * 5, 4.06);
    }
  } else if (i === 7) {
    b(0, 0.05, 0, 9, 0.09, 15, white);
    b(0, 0.11, 0, 8.6, 0.04, 14.6, 0x168caa);
    for (let j = -14; j < 15; j++)
      b(0, 0.134, j * 0.5, 8.54, 0.006, 0.025, 0x74d6ce);
    for (let s of [-1, 1])
      for (let z = -6; z <= 6; z += 3) {
        b(s * 6, 0.29, z, 1.23, 0.41, 2.36, cream, 0.09);
        b(s * 6, 0.55, z - 0.72, 1.2, 0.55, 0.68, green, 0.08);
        cyl(s * 7.5, 1.32, z, 0.04, 2.64, wood);
        cyl(s * 7.5, 2.64, z, 1.46, 0.66, cream, 0.05);
      }
  } else if (i === 9) {
    for (let s of [-1, 1]) {
      b(s * 1.6, 0.44, 0, 1.4, 0.84, 3, wood);
      b(s * 1.6, 0.94, 0, 1.5, 0.22, 3.1, cream, 0.1);
      b(s * 1.6, 1.1, 0.75, 1.54, 0.12, 0.9, green);
      ball(s * 1.6, 1.15, -1, 0.5, 0.14, 0.32, white);
      plant(s * 3, -2, 2);
    }
    for (let j = -8; j <= 8; j++) {
      b(j, 2.8, -4, 0.87, 5.6, 0.23, wood);
      cyl(j, 0.35, -3.5, 0.12, 0.7, light);
    }
  } else if (i === 10) {
    for (let j = -3; j <= 3; j++) {
      b(j * 2, 0.2, -2, 1.3, 0.35, 3, black, 0.09);
      for (let s of [-1, 1])
        cyl(j * 2 + s * 0.59, 0.82, -3, 0.055, 1.56, black);
      b(j * 2, 1.5, -3, 1.34, 0.6, 0.23, black);
      b(j * 2, 1.5, -2.86, 0.67, 0.36, 0.04, glass);
      b(j * 2, 0.5, 3, 1.45, 0.15, 0.58, wood);
      for (let s of [-1, 1]) cyl(j * 2 + s * 0.56, 0.25, 3, 0.065, 0.5, black);
      for (let k = -1; k <= 1; k++) {
        cyl(j * 2 + k * 0.45, 0.77, 3, 0.034, 0.38, gold);
        for (let y of [0.64, 0.92])
          cyl(j * 2 + k * 0.45, y, 3, 0.12, 0.12, black);
      }
    }
  } else {
    if (i === 11) {
      b(0, 0.01, 0, 19, 0.02, 18, 0x527847);
      b(0, 0.04, 0, 3, 0.04, 18, cream);
      for (let j = -8; j <= 8; j++)
        for (let s of [-1, 1]) {
          plant(s * 2, j);
          ball(s * 2, 1.47, j, 0.23, 0.21, 0.21, 0xd56179);
        }
    }
    if (i === 12) {
      b(0, 0.31, -8, 14, 0.62, 3, wood);
      b(0, 2.75, -9, 13, 4.5, 0.23, green);
      for (let j = -6; j <= 6; j++) b(j, 2.7, -8.83, 0.06, 4.45, 0.1, gold);
    }
    for (let x of [-6, -2.3, 2.3, 6])
      for (let z of [-4, 0, 4]) {
        if (i === 11 && Math.abs(x) < 3) continue;
        table(x, z, 1);
        for (let j = 0; j < 6; j++) {
          let a = (j * Math.PI) / 3,
            xx = x + 1.29 * Math.cos(a),
            zz = z + 1.29 * Math.sin(a);
          cyl(xx, 0.23, zz, 0.29, 0.47, accent);
          b(
            xx + 0.26 * Math.cos(a),
            0.69,
            zz + 0.26 * Math.sin(a),
            0.1,
            0.61,
            0.52,
            accent,
            0.045,
            -a,
          );
        }
        if (i !== 11) chandelier(x, z, 4.6);
      }
  }
}
for (let i = 0; i < 13; i++) {
  groups = {};
  scene = new T.Scene();
  accent =
    [green, 0x933f29, 0x80624b, 0x24565a, 0x786554, 0x73504b, 0x304544][i] ||
    green;
  if (!i) exterior();
  else if (i >= 2 && i <= 6) room(i);
  else venue(i);
  for (let [key, list] of Object.entries(groups)) {
    const c = Number(key),
      mat = new T.MeshStandardMaterial({
        color: c,
        roughness: c === gold ? 0.32 : 0.74,
        metalness: c === gold ? 0.45 : 0,
        emissive: c === light ? 0xffc678 : c === 0x91bbce ? 0x577f92 : 0,
      });
    scene.add(new T.Mesh(mergeGeometries(list), mat));
  }
  writeFileSync(
    "public/" + i + ".glb",
    Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true })),
  );
}
