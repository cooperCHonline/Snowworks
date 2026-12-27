// Gemeinsamer Namensraum und Hilfsfunktionen
window.G = {};
G.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
G.lerp = (a, b, t) => a + (b - a) * t;
G.ss = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
G.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
G.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
G.rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
G.pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
G.hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
G.noise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const h = G.hash; return G.lerp(G.lerp(h(ix, iy), h(ix + 1, iy), fx), G.lerp(h(ix, iy + 1), h(ix + 1, iy + 1), fx), fy);
};
G.fbm = (x, y, o = 4) => { let a = .5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * G.noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return r / n; };
G.chf = n => 'CHF ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '’');

// Höhendaten entpacken: base64 -> gzip -> Zickzack -> doppelte Differenzen
G.unpack = async o => {
  const bin = atob(o.d), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const buf = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = o.n, N = n * n, q = new Int32Array(N), out = new Float32Array(N);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const z = buf[k] | (buf[N + k] << 8), d = (z >>> 1) ^ -(z & 1);
    q[k] = d + (i ? q[k - 1] : 0) + (j ? q[k - n] : 0) - (i && j ? q[k - n - 1] : 0);
    out[k] = o.lo + q[k] * o.step;
  }
  return out;
};

// Baut viele eingefärbte Einzelteile zu einem einzigen Netz zusammen
G.Builder = class {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))); return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
    const M = this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    const NM = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), c = new THREE.Color(color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(color, w, h, d, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(color, r1, r2, h, x, y, z, rx, ry, rz, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, ry, rz); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
  mesh(mat = G.mat.solid, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
};
