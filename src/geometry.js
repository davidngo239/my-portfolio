import { BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Vector3, Color } from 'three';

// Tapered curves make continuous silhouettes instead of stacks of ellipsoids.
export function taperedCurve(points, radii, segments = 32, sides = 8) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, p = curve.getPointAt(t);
    const u = t * (radii.length - 1), j = Math.min(Math.floor(u), radii.length - 2);
    const r = radii[j] + (radii[j + 1] - radii[j]) * (u - j);
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2;
      const v = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r);
      positions.push(v.x, v.y, v.z);
      if (i < segments && k < sides) { const n = i * (sides + 1) + k; indices.push(n, n + sides + 1, n + 1, n + 1, n + sides + 1, n + sides + 2); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export function headGeometry() {
  const positions = [], colors = [], indices = [];
  const rows = 72, columns = 96;
  const skin = new Color('#deb39b'), blush = new Color('#cc8b81');
  for (let i = 0; i <= rows; i++) {
    const v = i / rows, y = Math.cos(v * Math.PI) * 0.64;
    const jaw = y < -0.15 ? 1 - (-y - 0.15) * 0.42 : 1;
    const radius = Math.sin(v * Math.PI);
    for (let j = 0; j <= columns; j++) {
      const a = j / columns * Math.PI * 2;
      const x = Math.sin(a) * 0.47 * radius * jaw;
      let z = Math.cos(a) * 0.405 * radius;
      if (Math.cos(a) > 0) {
        const front = Math.pow(Math.cos(a), 5);
        const gauss = (cx, cy, sx, sy) => Math.exp(-(((x-cx)/sx)**2) - ((y-cy)/sy)**2);
        z += front * (0.10 * gauss(0, -0.02, 0.08, 0.22) + 0.09 * gauss(0, -0.13, 0.10, 0.075));
        z -= 0.035 * (gauss(-0.20, 0.065, 0.12, 0.09) + gauss(0.20, 0.065, 0.12, 0.09));
        z += 0.035 * (gauss(-0.25, -0.12, 0.12, 0.14) + gauss(0.25, -0.12, 0.12, 0.14));
        z += 0.025 * gauss(0, -0.31, 0.19, 0.08);
      }
      positions.push(x, y, z);
      const blushAmount = Math.max(0, Math.cos(a)) * Math.exp(-(((Math.abs(x)-0.27)/0.15)**2) - ((y+0.12)/0.13)**2) * 0.4;
      const c = skin.clone().lerp(blush, blushAmount);
      colors.push(c.r, c.g, c.b);
      if (i < rows && j < columns) { const n = i * (columns + 1) + j; indices.push(n, n + columns + 1, n + 1, n + 1, n + columns + 1, n + columns + 2); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export function leafGeometry() {
  const positions = [], indices = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, width = Math.sin(Math.PI * t) ** 0.8 * 0.17;
    for (let k = 0; k <= 6; k++) {
      const side = k / 3 - 1;
      positions.push(side * width, t * 0.52, Math.sin(t * Math.PI) * 0.045 + Math.abs(side) * width * 0.3);
      if (i < 20 && k < 6) { const n = i * 7 + k; indices.push(n, n+1, n+7, n+1, n+8, n+7); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}
