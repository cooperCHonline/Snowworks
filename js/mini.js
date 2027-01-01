// Grafikstufe wählen und Mini-Grafik für iPhone, iPad und Android.
// Handys brechen ab, wenn ein Spiel zu viel Speicher braucht. Mini baut darum alle Formen mit viel weniger Ecken, speichert sie platzsparend,
// nimmt einfachere Materialien und kleinere Bilder. Auf Handy und Tablet gilt sie immer, am PC nur auf Wunsch
{
  const Q = new URLSearchParams(location.search), les = k => { try { return localStorage.getItem(k); } catch { return null; } }, setz = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } };
  G.mobil = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1); // das iPad meldet sich als Mac mit Fingerbedienung
  const wahl = les('buegellift.gfx'); let s = G.mobil ? 'mini' : ['hoch', 'einfach', 'mini'].includes(wahl) ? wahl : matchMedia('(pointer:coarse)').matches ? 'mini' : (navigator.hardwareConcurrency || 8) <= 3 ? 'einfach' : 'hoch';
  if (Q.has('mini')) s = 'mini'; else if (Q.has('low')) s = 'einfach'; else if (Q.has('hi')) s = 'hoch';
  G.stufe = s; G.low = s !== 'hoch'; G.mini = s === 'mini'; G.stufeSetzen = w => setz('buegellift.gfx', w); G.stufeWeiter = () => { setz('buegellift.gfx', { hoch: 'einfach', einfach: 'mini', mini: 'hoch' }[G.stufe]); };
  // Nach einem Absturz startet das Spiel von selbst neu und ist dann noch sparsamer (0 normal, 1 ohne Schatten, 2 kleinstes Bild)
  G.spar = 0;
  if (G.mini) {
    /* Die Sparstufe gilt nur für diese Sitzung (sessionStorage): Lädt das Handy nach einem Absturz selbst neu, bleibt sie; bei jedem neuen Start beginnt das Spiel wieder mit normaler Grafik */
    const les = k => { try { return sessionStorage.getItem(k); } catch { return null; } }, setz = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { } }; try { localStorage.removeItem('cooper.spar'); localStorage.removeItem('cooper.lebt'); } catch { }
    let sp = Math.min(2, +(les('cooper.spar') || 0)); if (!Q.has('test')) {
      // Die Marke bleibt nur stehen, wenn die Seite mitten im Spiel gestorben ist: beim normalen Verlassen wird sie gelöscht
      if (les('cooper.lebt')) { sp = Math.min(2, sp + 1); setz('cooper.spar', String(sp)); } setz('cooper.lebt', '1');
      addEventListener('pagehide', () => setz('cooper.lebt', null)); document.addEventListener('visibilitychange', () => setz('cooper.lebt', document.hidden ? null : '1')); }
    G.spar = Q.has('spar') ? +Q.get('spar') || 0 : sp;
    G.miniNeustart = () => { if (G.spar > 1) return false; setz('cooper.spar', String(G.spar + 1)); setz('cooper.lebt', null); setTimeout(() => location.reload(), 2600); return true; };
    G.miniDpr = () => Math.min(devicePixelRatio || 1, G.spar > 1 ? .8 : G.spar ? 1 : 1.5, Math.sqrt((G.spar ? 7e5 : 1.1e6) / Math.max(1, innerWidth * innerHeight)));
    G.miniBild = G.spar > 1 ? 256 : 512;
  }

  G.miniThree = T => {
    const C = Math.ceil, mn = Math.min, mx = Math.max, neu = (K, f) => class extends K { constructor(...a) { super(...f(a)); } }, rund = (r, n) => r > 40 ? n : mn(n ?? 32, r < .028 ? 5 : r < .05 ? 7 : r < .22 ? 8 : r < .5 ? 11 : r < 1.2 ? 15 : 18), O = { ...T };
    O.SphereGeometry = neu(T.SphereGeometry, ([r = 1, a = 32, b = 16, ...z]) => r > 40 ? [r, a, b, ...z] : a >= 24 && r > .25 ? [r, C(a * .75), C(b * .75), ...z] /* grosse runde Figuren sieht man von nahem */ : [r, mn(a, mx(6, C(a * .5)), r > .25 ? 14 : 9), mn(b, mx(4, C(b * .5)), r > .25 ? 9 : 6), ...z]);
    O.CylinderGeometry = neu(T.CylinderGeometry, ([a = 1, b = 1, h = 1, n = 32, m = 1, ...z]) => [a, b, h, rund(mx(a, b), n), m, ...z]);
    O.ConeGeometry = neu(T.ConeGeometry, ([r = 1, h = 1, n = 32, ...z]) => [r, h, rund(r, n), ...z]);
    O.TorusGeometry = neu(T.TorusGeometry, ([R = 1, r = .4, a = 12, b = 48, ...z]) => [R, r, mn(a, 4), mn(b, mx(6, mn(14, C(b * .45)))), ...z]);
    O.CapsuleGeometry = neu(T.CapsuleGeometry, ([r = 1, h = 1, a = 4, b = 8, ...z]) => [r, h, mn(a, 2), mn(b, 7), ...z]);
    O.CircleGeometry = neu(T.CircleGeometry, ([r = 1, n = 32, ...z]) => [r, mn(n, 14), ...z]);
    O.RingGeometry = neu(T.RingGeometry, ([a = .5, b = 1, n = 32, ...z]) => [a, b, mn(n, 14), ...z]);
    O.LatheGeometry = neu(T.LatheGeometry, ([p, n = 12, ...z]) => [p, mn(n, mx(6, C(n * .4))), ...z]);
    O.TubeGeometry = neu(T.TubeGeometry, ([p, n = 64, r = 1, a = 8, c]) => [p, mn(n, mx(2, C(n * .34))), r, mn(a, r < .02 ? 3 : r < .06 ? 4 : 6), c]);
    O.ExtrudeGeometry = neu(T.ExtrudeGeometry, ([s, o = {}]) => [s, { ...o, bevelSegments: mn(o.bevelSegments ?? 3, 1), curveSegments: mn(o.curveSegments ?? 12, 4) }]);
    O.ShapeGeometry = neu(T.ShapeGeometry, ([s, n = 12]) => [s, mn(n, 5)]);
    // Glanz weglassen: Standard wird Lambert, das braucht viel weniger Rechenzeit und Programme
    O.MeshStandardMaterial = class extends T.MeshLambertMaterial { constructor(p = {}) { const { roughness, metalness, roughnessMap, metalnessMap, envMapIntensity, normalMap, normalScale, bumpMap, bumpScale, ...q } = p; super(q); this.roughness = roughness; this.metalness = metalness; this.glanz = true; } };
    // Bilder: höchstens 512 Punkte breit oder hoch, ohne Zwischenstufen, wenn sie gross sind
    const klein = (c, M = G.miniBild) => { const w = c.naturalWidth || c.width, h = c.naturalHeight || c.height, g = mx(w, h); if (g <= M) return null; const k = M / g, s = document.createElement('canvas'); s.width = mx(1, Math.round(w * k)); s.height = mx(1, Math.round(h * k)); return s; }, mal = (c, s) => { const x = s.getContext('2d'); x.clearRect(0, 0, s.width, s.height); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); return s; };
    // Das grosse Original wird nur schwach gehalten: braucht es sonst niemand mehr, darf der Browser den Platz freigeben
    O.CanvasTexture = class extends T.CanvasTexture { constructor(c, ...z) { const s = c?.getContext && !c.voll ? klein(c) : null; super(s || c, ...z); if (s) { this._gross = new WeakRef(c); this._klein = s; mal(c, s); } }
      set needsUpdate(v) { const c = v && this._gross?.deref(); if (c?.width > 1) mal(c, this._klein); super.needsUpdate = v; } };
    O.Texture = class extends T.Texture { constructor(q, ...z) { const s = q instanceof HTMLImageElement ? klein(q, G.miniBild * (mx(q.naturalWidth, q.naturalHeight) > 1600 ? 2 : 1)) : null; super(s ? mal(q, s) : q, ...z); } };
    formen(T); return O; };

  const formen = T => {
    const L = G.geo, C = Math.ceil, l0 = L.loft;
    // Kasten mit gebrochenen Kanten: gleich viele Ecken wie ein Würfel (24), nur mehr Dreiecke. Winzige und sehr grosse Teile bleiben einfache Kästen
    const KI = (() => { const id = {}, I = []; let n = 0; const N = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = u; p[(a + 2) % 3] = v; id[a + p.join()] = n++; N.push([a, p]); }
      const tri = (a, b, c) => { const P = q => { const [x, p] = N[q]; return p.map((k, i) => k * (i === x ? 1.2 : 1)); }, A = P(a), B_ = P(b), C_ = P(c), e = [0, 1, 2].map(i => B_[i] - A[i]), f = [0, 1, 2].map(i => C_[i] - A[i]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; I.push(...(m[0] * (A[0] + B_[0] + C_[0]) + m[1] * (A[1] + B_[1] + C_[1]) + m[2] * (A[2] + B_[2] + C_[2]) > 0 ? [a, b, c] : [a, c, b])); }, Z = [-1, 1];
      for (let a = 0; a < 3; a++) for (const s of Z) { const q = (u, v) => { const p = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = u; p[(a + 2) % 3] = v; return id[a + p.join()]; }; tri(q(-1, -1), q(1, -1), q(1, 1)); tri(q(-1, -1), q(1, 1), q(-1, 1)); }
      for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of Z) for (const t of Z) { const q = (f, w) => { const p = [0, 0, 0]; p[a] = s; p[b] = t; p[c] = w; return id[f + p.join()]; }; tri(q(a, -1), q(b, -1), q(b, 1)); tri(q(a, -1), q(b, 1), q(a, 1)); } }
      for (const x of Z) for (const y of Z) for (const z of Z) tri(...[0, 1, 2].map(a => id[a + [x, y, z].join()])); return { N, I }; })();
    L.rbox = (w, h, d, r = .03) => { const m = Math.min(w, h, d), g0 = Math.max(w, h, d); if (r < .012 || m < .045 || g0 > 2.4) return new T.BoxGeometry(w, h, d); const c = Math.min(r * .8, m * .32), H = [w / 2, h / 2, d / 2], P = [], N = []; for (const [a, p] of KI.N) p.forEach((k, i) => { P.push(k * (H[i] - (i === a ? 0 : c))); N.push(i === a ? k : 0); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(KI.I); return g; };
    L.loft = (S, { seg = 18, axis = 'y', sub = 3, hard = false } = {}) => l0(S, { seg: Math.min(seg, Math.max(6, Math.min(14, C(seg * .42)))), axis, sub: S.length > 3 ? 1 : Math.min(sub, 2), hard });
    // Bauteile sammeln mit gemeinsamen Ecken, am Schluss platzsparend ablegen: 24 statt 44 Byte pro Ecke
    const B = G.Builder.prototype, M = G.MBuilder.prototype, v = new T.Vector3(), co = new T.Color(), eu = new T.Euler(), qu = new T.Quaternion(), po = new T.Vector3(), sk = new T.Vector3(), MM = new T.Matrix4(), NM = new T.Matrix3(), I8 = f => Math.max(-127, Math.min(127, Math.round(f * 127))), U8 = f => Math.max(0, Math.min(255, Math.round(f * 255)));
    B.add = function (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      const P = geo.attributes.position, N = geo.attributes.normal, ix = geo.index, X = this.ix ||= [], o = this.p.length / 3; MM.compose(po.set(x, y, z), qu.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), sk.set(sx, sy, sz)).premultiply(this.m); NM.getNormalMatrix(MM); co.set(color); const r = co.r, g = co.g, b = co.b;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(MM); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(r, g, b); }
      if (ix) for (let i = 0, k = geo._stufen?.[0][1] ?? ix.count; i < k; i++) X.push(o + ix.getX(i)); else for (let i = 0; i < P.count; i++) X.push(o + i); return this; };
    const leer = new Float32Array(0), weg = function () { this.array = leer; };
    B.geo = function () {
      if (!this.p.length && this._g) return this._g; const g = new T.BufferGeometry(), n = this.p.length / 3, nn = new Int8Array(n * 4), cc = new Uint8Array(n * 4), X = this.ix || [];
      for (let i = 0; i < n; i++) { const a = i * 3, e = i * 4; nn[e] = I8(this.n[a]); nn[e + 1] = I8(this.n[a + 1]); nn[e + 2] = I8(this.n[a + 2]); cc[e] = U8(this.c[a]); cc[e + 1] = U8(this.c[a + 1]); cc[e + 2] = U8(this.c[a + 2]); cc[e + 3] = 255; }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 4, true)); g.setAttribute('color', new T.BufferAttribute(cc, 4, true));
      if (this.rm) { const rm = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { rm[i * 4] = U8(this.rm[i * 2] ?? .6); rm[i * 4 + 1] = U8(this.rm[i * 2 + 1] ?? 0); } g.setAttribute('rm', new T.BufferAttribute(rm, 4, true)); }
      g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(X) : new Uint16Array(X), 1)); g.computeBoundingSphere(); if (n > 400) { for (const k of ['normal', 'color', 'rm']) g.attributes[k]?.onUpload(weg); g.index.onUpload(weg); } // die Kopie im Spiel braucht es nach dem Hochladen nicht mehr
      this._g = g; this.p = []; this.n = []; this.c = []; this.ix = []; if (this.rm) this.rm = []; return g; };
    M.geo = B.geo; const m0 = M.merge; M.merge = function (o, ...a) { if (!o.p.length && o._g) console.warn('merge nach geo'); const n = this.p.length / 3; m0.call(this, o, ...a); this.ix ||= []; for (const i of o.ix || []) this.ix.push(n + i); return this; };
    // Riesige Netze (Liftmasten, Zäune) in Stücke von 60 m teilen: was hinter der Kamera liegt, wird dann nicht gezeichnet. Die Ecken bleiben gemeinsam
    // Dazu zwei gröbere Fassungen für die Ferne: nahe Ecken mit gleicher Richtung und Farbe werden zu einer. Sie stehen in der gleichen Liste hinten, miniLod wählt den Abschnitt
    const grob = (I, g, z) => { const P = g.attributes.position.array, N = g.attributes.normal.array, F = g.attributes.color?.array, b = g.boundingSphere, x0 = b.center.x - b.radius, y0 = b.center.y - b.radius, z0 = b.center.z - b.radius, m = new Map(), R = [], neu = new Map(); const rep = i => { let q = neu.get(i); if (q !== undefined) return q; const a = i * 3, e = i * 4, nx = N[e], ny = N[e + 1], nz = N[e + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), d = ay >= ax && ay >= az ? ny > 0 ? 0 : 1 : ax > az ? nx > 0 ? 2 : 3 : nz > 0 ? 4 : 5;
      const k = (((Math.round((P[a] - x0) / z) * 8192 + Math.round((P[a + 1] - y0) / z)) * 8192 + Math.round((P[a + 2] - z0) / z)) * 8 + d) * 64 + (F ? (F[e] >> 6) * 16 + (F[e + 1] >> 6) * 4 + (F[e + 2] >> 6) : 0); q = m.get(k); if (q === undefined) m.set(k, q = i); neu.set(i, q); return q; };
      for (let i = 0; i < I.length; i += 3) { const a = rep(I[i]), c = rep(I[i + 1]), d = rep(I[i + 2]); if (a !== c && c !== d && a !== d) R.push(a, c, d); } return R; };
    const stufen = (q, I, g) => { const n = g.attributes.position.count, A = [I]; if (I.length > 1800 && g.boundingSphere.radius < 400) { let l = I.length; for (const z of [.10, .34]) { const G_ = grob(I, g, z); if (G_.length < l * .8) { A.push(G_); l = G_.length; } else A.push(null); } } let s = 0; const st = [], alle = []; for (const a of A) { if (a) { st.push([s, a.length]); s += a.length; alle.push(a); } else st.push(st[st.length - 1]); }
      const D = new (n > 65535 ? Uint32Array : Uint16Array)(s); s = 0; for (const a of alle) { D.set(a, s); s += a.length; } q.setIndex(new T.BufferAttribute(D, 1)); q.index.onUpload(weg); if (st.length > 1) { q._stufen = st; q.setDrawRange(...st[0]); } };
    const teile = m => { const g = m.geometry, ix = g.index, P = g.attributes.position; if (!ix || !P.count || !g.attributes.normal.array.length) return m; if (ix.count < 12000 || g.boundingSphere.radius < 45) { if (!g._stufen && ix.count > 1800) stufen(g, ix.array, g); return m; } const Z = new Map(); for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), k = Math.floor(P.getX(a) / 60) + ',' + Math.floor(P.getZ(a) / 60); if (!Z.has(k)) Z.set(k, []); Z.get(k).push(a, ix.getX(i + 1), ix.getX(i + 2)); }
      const bau = I => { const q = new T.BufferGeometry(), b = new T.Box3(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); for (const i of I) b.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new T.Sphere()); stufen(q, I, q); return q; };
      const [erst, ...rest] = [...Z.values()]; m.geometry = bau(erst); for (const I of rest) { const q = new T.Mesh(bau(I), m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; m.add(q); } return m; };
    B.mesh = function (mat = G.mat.solid, shadow = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return G.beigeAn(teile(m), this); };
    const w0 = L.ball; L.ball = (rx, ry = rx, rz = rx, a = 14, b = 10) => a >= 24 ? w0(rx, ry, rz, a, b) : Math.max(rx, ry, rz) > .25 ? w0(rx, ry, rz, Math.max(a, 22), Math.max(b, 14)) : w0(rx, ry, rz, Math.min(a, 7), Math.min(b, 5));
  };

  // Gleicher Rechentext, gleiches Programm: der Schlüssel entsteht aus dem fertigen Text statt aus der Nummer des Materials
  const HASH = t => { let h = 5381, g = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = h * 33 ^ c; g = g * 31 ^ c; } return (h >>> 0).toString(36) + (g >>> 0).toString(36); };
  G.miniKey = (m, extra) => { if (m._mk) return m._mk; const l = THREE.ShaderLib[{ MeshLambertMaterial: 'lambert', MeshBasicMaterial: 'basic', PointsMaterial: 'points' }[m.type]]; if (!l) return m._mk = m.uuid; try { const s = { uniforms: {}, defines: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; extra(s); return m._mk = HASH(s.vertexShader + s.fragmentShader); } catch { return m._mk = m.uuid; } };

  // Kleines in der Ferne weglassen: was weniger als ein paar Bildpunkte gross wäre, und Einrichtungen in Räumen, wenn man weit weg ist
  if (G.mini) { let liste = [], neu = 0, takt = 0, stand = 0; const c = { v: null, a: null };
  G.miniLod = cam => { if (!G.scene) return; c.v ||= new THREE.Vector3(); c.a ||= new THREE.Vector3(1e9, 0, 0); if (--takt > 0 && c.a.distanceToSquared(cam) < 16) return; takt = 12; c.a.copy(cam);
    if (--neu <= 0) { neu = 15; liste = []; const I = new Set([G.mat.innen, G.mat.zimmer]); G.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && !o.onBeforeRender?.ziel) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); liste.push([o, I.has(o.material) ? 38 : 1e9]); } }); }
    stand++; const geos = []; for (const [o, w] of liste) { const b = o.geometry.boundingSphere; if (!b) continue; const e = o.matrixWorld.elements, r = b.radius * Math.hypot(e[0], e[1], e[2]), d = c.v.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(cam) - r; o.layers.mask = d < 12 || d < w && r / d > .011 ? 1 : 2; const g = o.geometry; if (g._stufen) { if (g._t !== stand) { g._t = stand; g._d = 1e9; geos.push(g); } if (d < g._d) g._d = d; } } for (const g of geos) g.setDrawRange(...g._stufen[g._d < 42 ? 0 : g._d < 120 ? 1 : 2]); }; }

  // Figur für die Ferne: Ecken in ein grobes Raster zusammenlegen, getrennt nach Körperteil und Gelenk
  G.miniGrob = (g, z) => { const A = g.attributes, P = A.position, K = A.sk, M = A.mk, N = P.count, map = new Map(), zu = new Uint16Array(N), erst = [], S = []; for (let i = 0; i < N; i++) { const k = [Math.round(P.getX(i) / z), Math.round(P.getY(i) / z), Math.round(P.getZ(i) / z), K.getW(i), M.getX(i), K.getZ(i) > .5 ? K.getY(i) : K.getX(i)].join(); let q = map.get(k); if (q === undefined) { q = erst.length; map.set(k, q); erst.push(i); S.push([0, 0, 0, 0, 0, 0, 0]); } const s = S[q]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3] += A.normal.getX(i); s[4] += A.normal.getY(i); s[5] += A.normal.getZ(i); s[6]++; zu[i] = q; }
    const n = erst.length, q = new THREE.BufferGeometry(), I = [], X = g.index; for (const k of ['sk', 'mk', 'rm', 'fu']) { const a = A[k], d = new a.array.constructor(n * a.itemSize); erst.forEach((e, i) => { for (let j = 0; j < a.itemSize; j++) d[i * a.itemSize + j] = a.array[e * a.itemSize + j]; }); q.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized)); }
    const p = new Float32Array(n * 3), m = new Float32Array(n * 3); S.forEach((s, i) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; for (let j = 0; j < 3; j++) { p[i * 3 + j] = s[j] / s[6]; m[i * 3 + j] = s[3 + j] / l; } }); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.BufferAttribute(m, 3));
    const da = new Set(); for (let i = 0; i < X.count; i += 3) { const a = zu[X.getX(i)], b = zu[X.getX(i + 1)], d = zu[X.getX(i + 2)]; if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (da.has(k)) continue; da.add(k); I.push(a, b, d); } q.setIndex(I); return q; };
}
