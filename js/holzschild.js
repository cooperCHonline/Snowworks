// Schilder an den Häusern: ein altes Brett mit Baumkante, Schrift eingebrannt, an Ketten, Nägeln oder Pfosten.
// Jedes Brett ist ein wenig anders. Vorderseite +z, Mitte im Nullpunkt
{
  const PI = Math.PI, RAND = .07;
  // Umriss 0..1 in der Breite, -1..1 in der Höhe: oben und unten gewachsene Kante, seitlich gesägt
  const umriss = (r, v) => { const P = [], n = Math.max(14, Math.round(v * 6)), a = r() * 9, b = r() * 9, f = (t, k) => Math.sin(t * v * 1.1 + k) * .5 + Math.sin(t * v * 2.7 + k * 2) * .3 + Math.sin(t * v * 6 + k * 3) * .13;
    for (let i = 0; i <= n; i++) P.push([i / n, 1 - .16 + f(i / n, a) * .13]); for (let i = 1; i < 4; i++) P.push([1 - (i % 2 ? .05 : 0) / v, 1 - i * .5]); for (let i = n; i >= 0; i--) P.push([i / n, -1 + .16 + f(i / n, b) * .13]); for (let i = 3; i > 0; i--) P.push([(i % 2 ? .05 : 0) / v, 1 - i * .5]); P.oben = n + 1; return P; };
  const bild = {}; let schrift;
  const holz = () => bild.p ||= new Promise(f => { const q = new Image(); q.onload = () => f(q); q.onerror = () => f(null); q.src = 'img/altholz.jpg'; });
  const bereit = () => schrift ||= Promise.all([document.fonts?.load ? document.fonts.load('40px Alpin').catch(() => 0) : 0, holz()]);
  const male = (k, P, txt, r0, { farbe, punkt, hoch } = {}, q) => { const x = k.getContext('2d'), W = k.width, H = k.height, r = G.rng(r0), weg = () => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * W, H / 2 - p[1] * H / 2)); x.closePath(); };
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#6d5a48'; x.fillRect(0, 0, W, H);
    if (q) { x.save(); x.translate(W / 2, H / 2); x.rotate(PI / 2); x.drawImage(q, r() * (q.width - 300) | 0, 0, 300, q.height, -H / 2, -W / 2, H, W); x.restore(); }
    x.fillStyle = 'rgba(150,136,118,.42)'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(206,176,134,.22)'; x.fillRect(0, 0, W, H);
    // Kante: Rinde dunkel, gegen innen auslaufend
    x.lineJoin = 'round'; for (const [b, c] of [[.34, 'rgba(58,36,20,.20)'], [.20, 'rgba(52,32,18,.34)'], [.10, 'rgba(44,27,15,.95)']]) { x.strokeStyle = c; x.lineWidth = H * b; weg(); x.stroke(); }
    // Schrift
    const B = '#21120a'; let L = W * (punkt || W / H > 3.2 ? .70 : .84), mx = W / 2; const mal = (zeilen) => { x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let z = H * (zeilen > 1 ? .36 : .60); const T = zeilen > 1 ? txt.split('\n') : [txt]; do { x.font = `${z}px Alpin, Georgia, serif`; z *= .96; } while (Math.max(...T.map(t => x.measureText(t).width)) > L); const m = x.measureText('Kb'), g = z * 1.02; T.forEach((t, i) => { const y = H / 2 + m.actualBoundingBoxAscent / 2 * .92 + (i - (T.length - 1) / 2) * g; x.shadowColor = 'rgba(38,16,4,.85)'; x.shadowBlur = H * .05; x.fillStyle = B; x.fillText(t, mx, y); x.shadowBlur = 0; x.fillStyle = 'rgba(255,236,204,.38)'; x.fillText(t, mx, y + Math.max(1, H * .016)); x.fillStyle = B; x.fillText(t, mx, y); }); return Math.max(...T.map(t => x.measureText(t).width)) / 2; };
    if (punkt) mx += H * .30; const b = mal(txt.split('\n').length);
    if (punkt) { const X = mx - b - H * .42; x.beginPath(); x.arc(X, H / 2, H * .24, 0, 7); x.fillStyle = B; x.fill(); x.beginPath(); x.arc(X, H / 2, H * .195, 0, 7); x.fillStyle = punkt; x.fill(); return; }
    // Kleiner Berg links und rechts, wenn Platz ist
    for (const s of [-1, 1]) { const X = W / 2 + s * (b + (W * .485 - b) / 2), g = Math.min(H * .17, (W * .47 - b) * .34); if (g < H * .08) continue; x.strokeStyle = B; x.lineWidth = H * .030; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(X - g * 1.3, H * .5 + g * .7); x.lineTo(X - g * .35, H * .5 - g * .8); x.lineTo(X + g * .15, H * .5); x.lineTo(X + g * .5, H * .5 - g * .45); x.lineTo(X + g * 1.3, H * .5 + g * .7); x.stroke(); } };

  // art: 'wand' mit Nägeln, 'ketten' hängt um «hang» Meter, 'pfosten' steht um «hang» Meter, 'frei' ohne Halter
  const normal = t => t.length > 2 && t === t.toUpperCase() ? t.replace(/[^\s\-]+/g, a => a[0] + a.slice(1).toLowerCase()) : t;
  G.holzschild = (txt, w, h, { art = 'wand', hang = .35, seed, punkt, dick = RAND, schnee = art !== 'wand', hinten = false } = {}) => { txt = normal(txt); const r0 = seed ?? [...txt].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), r = G.rng(r0), v = w / h, P = umriss(r, v), k = document.createElement('canvas'); k.width = Math.min(1024, Math.max(256, Math.round(w * 260))); k.height = Math.round(k.width / v);
    male(k, P, txt, r0, { punkt }, null); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; bereit().then(([, q]) => { male(k, P, txt, r0, { punkt }, q); t.needsUpdate = true; });
    // Brett aus dem Umriss, die Kante nimmt die Rindenfarbe vom Bildrand
    const S = new THREE.Shape(P.map(p => new THREE.Vector2((p[0] - .5) * w, p[1] * h / 2))), e = new THREE.ExtrudeGeometry(S, { depth: dick, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelOffset: -.012, bevelSegments: 2, steps: 1 }), p = e.attributes.position, u = e.attributes.uv, nn = e.attributes.normal;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i) / w + .5, Y = p.getY(i) / h + .5, back = !hinten && nn.getZ(i) < -.5; u.setXY(i, back ? .5 + (X - .5) * .9 : X, back ? .985 : Y); if (hinten && nn.getZ(i) < -.5) u.setX(i, 1 - X); } e.translate(0, 0, -dick / 2);
    const g = new THREE.Group(), m = new THREE.Mesh(e, G.share(new THREE.MeshStandardMaterial({ map: t, roughness: .86, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .05 }))); m.castShadow = m.receiveShadow = true; g.add(m);
    const B = new G.MBuilder(), f = dick / 2 + .012, ob = X => { const i = G.clamp(X / w + .5, 0, 1) * (P.oben - 1), a = Math.floor(i), q = P[Math.min(a + 1, P.oben - 1)]; return (P[a][1] + (q[1] - P[a][1]) * (i - a)) * h / 2; }, ax = w * .5 - Math.min(.30, w * .12), EI = 0x1e1d1f;
    B.use('metall');
    if (art === 'wand' || art === 'frei') { for (const s of [-1, 1]) for (const y of h > .42 ? [-1, 1] : [0]) B.add(new THREE.SphereGeometry(Math.min(.020, h * .05), 8, 5), EI, s * (w / 2 - Math.min(.09, h * .2)), y * h * .22, f); }
    else if (art === 'ketten') for (const s of [-1, 1]) { const x = s * ax, y = ob(x); B.rbox(EI, .035, .14, .016, x, y - .06, f, .004).rbox(EI, .035, .14, .016, x, y - .06, -f, .004); B.add(new THREE.TorusGeometry(dick / 2 + .008, .008, 5, 14, PI), EI, x, y, 0, 0, PI / 2); const n = Math.max(2, Math.round(hang / .062)); for (let i = 0; i < n; i++) { const c = new THREE.TorusGeometry(.022, .0055, 5, 10); c.scale(.72, 1.35, 1); B.add(c, EI, x, y + dick / 2 + .03 + i * (hang - .02) / n, 0, 0, i % 2 ? PI / 2 : 0); } }
    else if (art === 'pfosten') { for (const s of [-1, 1]) { const x = s * ax; B.use('altholz').rbox(0x8a7a68, .09, h * .7 + hang, .07, x, -hang / 2 - h * .1, -dick / 2 - .035, .012); B.use('metall'); for (const y of [-.14, .16]) B.add(new THREE.SphereGeometry(.018, 8, 5), EI, x, y * h, f); } }
    // Schnee auf der Oberkante
    if (schnee) { const n = 26, q = 6, V = [], I = [], a = r() * 9; for (let i = 0; i <= n; i++) { const s = i / n, X = (s - .5) * w * .97, H = (.030 + .018 * Math.sin(s * v * 1.7 + a) + .010 * Math.sin(s * v * 4 + a)) * Math.pow(Math.sin(Math.PI * G.clamp(s, .001, .999)), .22) * Math.min(1, h / .34), y = ob(X) - .012; for (let j = 0; j <= q; j++) { const b = j / q * PI; V.push(X, y + Math.sin(b) * (H + .012), -Math.cos(b) * (dick / 2 + .022) * (H > .004 ? 1 : .8)); if (i < n && j < q) { const o = i * (q + 1) + j; I.push(o, o + 1, o + q + 1, o + 1, o + q + 2, o + q + 1); } } } const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); c.setIndex(I); c.computeVertexNormals(); B.use('schnee').add(c, 0xf3f6fc); }
    g.add(B.mesh(G.mat.hut)); g.schild = txt; return g; };
}
