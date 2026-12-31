// Rettungsdecke: rote Wolldecke mit weissen Streifen und Schweizerkreuz (Bild img/decke.webp), weich über die liegende Person gelegt.
// Dieselbe Decke liegt am Unfallort, auf dem Schlitten und im Film auf der Trage. Kopf bei -z, Füsse bei +z
{
  const PI = Math.PI; let M = null; const mat = () => M ||= (() => { const t = G.bildTex('decke.webp'); return G.share(new THREE.MeshStandardMaterial({ map: t, roughness: .96, metalness: 0, side: THREE.DoubleSide, ...(G.mini ? {} : { bumpMap: t, bumpScale: 3 }) })); })();
  // H = [z, halbe Breite, Höhe] über der Person. saum = wie weit der Rand auf dem Boden ausläuft, y = Boden, um = umgeschlagener Rand am Hals
  G.wolldecke = (H, { saum = .10, y = .02, bein = .06, falte = 1 } = {}) => {
    const z0 = H[0][0], z1 = H.at(-1)[0], n = G.mini ? 34 : 54, m = G.mini ? 30 : 46, P = [], U = [], I = [], { sin, cos } = Math;
    const quer = z => { let k = 0; while (k < H.length - 2 && z > H[k + 1][0]) k++; const a = H[k], b = H[k + 1], t = G.clamp((z - a[0]) / (b[0] - a[0]), 0, 1), e = t * t * (3 - 2 * t); return [G.lerp(a[1], b[1], e), G.lerp(a[2], b[2], e)]; };
    for (let j = 0; j <= n; j++) { const v = j / n, z = G.lerp(z0, z1, v), [w, h] = quer(z), beine = G.ss(.12, .42, z) * (1 - G.ss(.98, 1.08, z)); for (let i = 0; i <= m; i++) { const u = i / m, s = u * 2 - 1, q = Math.abs(s), k = .80, si = Math.sign(s);
      let x, hy; if (q < k) { const a = q / k * PI / 2, r = sin(a); x = si * w * r; hy = Math.pow(cos(a), .62) * (h - y); hy -= beine * bein * Math.exp(-((x / .055) ** 2)); hy += beine * .012 * Math.exp(-(((Math.abs(x) - .12) / .06) ** 2)); } else { const a = (q - k) / (1 - k); x = si * (w + a * saum * (1 + .35 * sin(z * 9 + si * 1.7))); hy = 0; }
      const rand = G.ss(.45, .85, q), f = falte * ((sin(z * 13 + s * 3.1) * .5 + sin(z * 23 - s * 6 + 1.3) * .32) * (.004 + .016 * rand)); hy = Math.max(hy + Math.abs(f) * (q < k ? .8 : 1.3) + (q >= k ? .006 + .010 * Math.max(0, sin(z * 16 + si)) : 0), .004); x += si * f * (q < k ? 1 : .6);
      P.push(x, y + hy, z + sin(s * 5) * .010 + rand * sin(s * 11) * .012); U.push(.5 - s * .5, 1 - v); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const k = j * (m + 1) + i; I.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat()); o.castShadow = o.receiveShadow = true; o.quer = quer; return o; };
  // Zusammengelegt und festgeschnallt, wenn der Schlitten leer ist
  G.deckeGefaltet = (y = .20) => { const g = new THREE.Group(), n = 5; for (let k = 0; k < n; k++) { const w = .27 - (k % 2) * .008, L_ = .30 - (k % 3) * .006, q = new THREE.BoxGeometry(w * 2, .034, L_ * 2, 8, 1, 8), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x) / w, Math.abs(z) / L_); p.setY(i, p.getY(i) * (1 - .55 * e ** 6) + Math.sin(x * 9 + z * 7 + k * 2) * .003); uv.setXY(i, .5 + x * .85, .5 + z * .62 + (Math.abs(p.getY(i)) < .012 ? .0 : 0)); } q.computeVertexNormals(); const m = new THREE.Mesh(q, mat()); m.position.y = y + .017 + k * .033; m.castShadow = m.receiveShadow = true; g.add(m); } g.oben = y + n * .033; return g; };
}
