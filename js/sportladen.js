// Skiverleih innen als Sportgeschäft: Wände voll Ski, Schuhe, Kleider und Helme, Puppen am Fenster, Skiinsel, Theke, Lichtbänder.
// Alle Bilder stehen in img/laden.webp (2048 x 2816): oben Wand A (Ski, Schuhe), Mitte Wand B (Kleider, Helme), unten Puppen mit Durchsicht, Schatten, Holz, Weiss
{
  G.ladenRaum = [-9.2, 1.2, 64.2, 72]; /* kein Schnee im Laden, siehe snow.js leer() */
  const PI = Math.PI, DK = 0x1b2026, EI = 0xb87a3c, BW = 2048, BH = 2816, L = G.geo; let zu, durch, glas, ort, lager;
  const A = [0, 0, 2048, 1146], B = [0, 1154, 2048, 1150], SCHUHE = [1032, 190, 1000, 950], KLEID = [4, 1360, 1010, 940], HOLZ = [1206, 2310, 836, 460], LICHT = [1210, 2794, 6, 6], SCHATTEN = [820, 2400, 320, 320], BRILLE = [1034, 1690, 640, 128], REGAL = [1034, 1326, 966, 330], PUPPE = [[4, 186], [202, 175], [389, 184], [585, 182]];
  const stoff = haus => { if (zu) return void lager.auch(haus); const map = new THREE.Texture(), hell = s => { s.uniforms.uNight = G.U.uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(1., 1.12, uNight);'); }; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = G.mini ? 2 : 8;
    const i = new Image(); i.onload = () => { map.image = i; map.needsUpdate = true; zu.visible = durch.visible = true; }; lager = G.bildSpaeter(() => { i.src = `img/laden${G.mini ? '_m' : ''}.webp`; }).auch(haus);
    zu = G.share(new THREE.MeshBasicMaterial({ map, vertexColors: true, visible: false }), hell); durch = G.share(new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, visible: false }), hell);
    glas = G.share(new THREE.MeshStandardMaterial({ color: 0x9fb6c4, roughness: .04, metalness: .1, transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide })); };
  // Bilderbogen: Vierecke mit Ausschnitt [x, y, b, h] in Pixeln. Ecken: unten links, unten rechts, oben rechts, oben links
  const bogen = () => { const P = [], U = [], C = [], I = []; return { viereck(e, q, c = 1, c2 = c) { const n = P.length / 3, u = q[0] / BW, v = 1 - (q[1] + q[3]) / BH, a = q[2] / BW, b = q[3] / BH; for (const p of e) P.push(...p); U.push(u, v, u + a, v, u + a, v + b, u, v + b); for (const f of [c, c, c2, c2]) C.push(...(Array.isArray(f) ? f : [f, f, f])); I.push(n, n + 1, n + 2, n, n + 2, n + 3); return this; },
    /* stehend, Blickrichtung ry (0 = nach vorn, +z) */ wand(x, y, z, b, h, ry, q, c) { const s = Math.sin(ry), k = Math.cos(ry), l = -b / 2, r = b / 2, p = (t, o) => [x + t * k, y + o, z - t * s]; return this.viereck([p(l, 0), p(r, 0), p(r, h), p(l, h)], q, c); },
    mesh(m, o = 0) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const e = new THREE.Mesh(g, m); e.renderOrder = o; return e; } }; };

  // w, d: Aussenmass, H: Dachhöhe, x0, x1: Glasfront, z: Vorderseite. T: Baukasten des Hauses
  G.sportladen = (g, { B: M, H, w, d, x1, tx }) => {
    stoff(g); const Q = bogen(), D = bogen(), z = d / 2, l = -w / 2 + .20, r = w / 2 - .20, hi = -z + .30, vo = z - .14, F = .32, m = 0, WH = 2.98;
    // Rückwand und Seiten mit Ware, darüber Holz bis unters Dach
    Q.wand((l + m) / 2, F, hi, m - l, WH, 0, A).wand((m + r) / 2, F, hi, r - m, WH, 0, B);
    const dt = vo - hi, za = vo - 2.35, zb = hi + 5.25; Q.wand(l, F, (vo + za) / 2, vo - za, WH, PI / 2, SCHUHE).wand(l, F, (za + hi) / 2, za - hi, WH, PI / 2, B); Q.wand(r, F, (hi + zb) / 2, zb - hi, WH, -PI / 2, A).wand(r, F, (zb + vo) / 2, vo - zb, WH, -PI / 2, KLEID);
    const n = 8, y = F + WH; for (let i = 0; i < n; i++) { const a = G.lerp(l, r, i / n), b = G.lerp(l, r, (i + 1) / n), q = [HOLZ[0] + (i % 2) * 418, HOLZ[1], 418, HOLZ[3]]; Q.viereck([[a, y, hi], [b, y, hi], [b, H(b) - .02, hi], [a, H(a) - .02, hi]], q, .92, .70); }
    for (const [x, s] of [[l, 1], [r, -1]]) for (let i = 0; i < 4; i++) { const a = G.lerp(s > 0 ? vo : hi, s > 0 ? hi : vo, i / 4), b = G.lerp(s > 0 ? vo : hi, s > 0 ? hi : vo, (i + 1) / 4); Q.viereck([[x, y, a], [x, y, b], [x, H(x) - .02, b], [x, H(x) - .02, a]], HOLZ, .86, .72); }
    M.use('holz'); for (const [x, zz] of [[l + .05, hi + .05], [m, hi + .03], [r - .05, hi + .05], [l + .03, za], [r - .03, zb]]) M.rbox(EI, .16, WH + .02, .16, x, F + WH / 2, zz, .01); M.use('lack').rbox(DK, r - l, .07, .10, 0, y, hi + .04, .01); for (const s of [l, r]) M.rbox(DK, .10, .07, dt, s, y, (hi + vo) / 2, .01);
    // Boden: Eichendielen, zum Fenster hin heller
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = G.lerp(l, r, i / 6), b = G.lerp(l, r, (i + 1) / 6), e = G.lerp(vo, hi, j / 4), f = G.lerp(vo, hi, (j + 1) / 4), c = .74 - j * .05; Q.viereck([[a, F, e], [b, F, e], [b, F, f], [a, F, f]], HOLZ, [c, c * .95, c * .9], [c - .05, (c - .05) * .95, (c - .05) * .9]); }
    const schatten = (x, zz, b, t, c = 1) => D.viereck([[x - b / 2, F + .012, zz + t / 2], [x + b / 2, F + .012, zz + t / 2], [x + b / 2, F + .012, zz - t / 2], [x - b / 2, F + .012, zz - t / 2]], SCHATTEN, c);
    // Kasten aus Eiche mit Bild vorn
    const kasten = (x, zz, b, h, t, q, c = 1) => { schatten(x, zz, b + .5, t + .7); M.use('holz').rbox(EI, b, h, t, x, F + h / 2, zz, .015); M.use('lack').rbox(DK, b + .02, .08, t + .02, x, F + .04, zz, .01); if (q) Q.wand(x, F + .09, zz + t / 2 + .006, b - .05, h - .13, 0, q, c); };
    // Fenster: vier Puppen auf flachen Podesten, dazwischen freie Sicht in den Laden
    for (const [x, k, zz] of [[l + .85, 0, 2.95], [l + 1.95, 1, 3.15], [x1 - 1.75, 2, 3.15], [x1 - .70, 3, 2.95]]) { const [px, pb] = PUPPE[k], h = 1.72; schatten(x, zz, 1.3, 1.2); M.use('holz').rbox(EI, .95, .16, .80, x, F + .08, zz, .02); D.wand(x, F + .165, zz + .02, h * pb / 504, h, 0, [px, 2308, pb, 504]); }
    // Tisch mit Skibrillen, dahinter Schuhregal, Skiinsel, Theke
    schatten(-1.25, 2.1, 2.5, 1.5); M.use('holz').rbox(EI, 1.95, .07, .85, -1.25, F + .78, 2.1, .02); M.use('lack'); for (const s of [-1, 1]) for (const q of [-1, 1]) M.rbox(DK, .05, .76, .05, -1.25 + s * .90, F + .38, 2.1 + q * .36, .006); Q.wand(-1.25, F + .815, 2.12, 1.75, .36, 0, BRILLE); M.use('holz').rbox(EI, 1.79, .40, .30, -1.25, F + 1.015, 1.96, .015); for (let i = 0; i < 5; i++) M.use('matt').rbox([0xb3241c, 0x1f4f9c, 0x20242a, 0xece8de, 0xd9691c][i], .24, .07, .20, -1.95 + i * .35, F + 1.25, 1.96, .03);
    kasten(1.35, -.10, 2.05, 1.62, .50, SCHUHE); Q.wand(1.35, F + 1.62, -.10, 1.55, .53, 0, REGAL); M.use('holz').rbox(EI, 1.6, .55, .20, 1.35, F + 1.895, -.205, .01);
    { const x = -3.45, zz = .15; schatten(x, zz, 2.7, 1.5); M.use('holz').rbox(EI, 2.3, .14, 1.0, x, F + .07, zz, .02); M.use('lack'); for (const s of [-1, 1]) M.rbox(DK, .06, 1.25, .06, x + s * 1.08, F + .76, zz - .12, .008); M.rbox(DK, 2.2, .06, .06, x, F + 1.32, zz - .12, .008); const nn = G.mini ? 5 : 7; for (let i = 0; i < nn; i++) G.skiPaar(M, x - .92 + i * 1.84 / (nn - 1), F + .14, zz + .16, 0, -.17, 0, i * 3 + 1, .96 + (i * 5 % 3) * .03); }
    kasten(-1.45, -2.15, 2.5, 1.02, .70); M.use('holz'); for (let i = 0; i < 25; i++) M.rbox(i % 2 ? 0x9a6230 : 0xb87a3c, .07, .84, .03, -2.65 + i * .10, F + .52, -1.79, .006); M.use('stein').rbox(0x2a2f35, 2.66, .06, .84, -1.45, F + 1.05, -2.13, .01); M.use('lack').push(-1.0, F + 1.30, -2.15, .25).rbox(DK, .46, .32, .03, 0, 0, 0, .01).rbox(DK, .05, .16, .05, 0, -.19, 0, .01).pop(); M.rbox(0xe9ebec, .16, .06, .22, -1.75, F + 1.11, -1.95, .015);
    // Bank zum Schuhe anprobieren
    schatten(3.6, 1.2, 1.2, 2.4); M.use('matt').rbox(0x3a4550, .55, .12, 1.9, 3.6, F + .46, 1.2, .04); M.use('holz'); for (const s of [-.75, .75]) M.rbox(EI, .45, .40, .08, 3.6, F + .20, 1.2 + s, .01);
    // Drei lange Lichtbänder an dünnen Seilen
    for (const x of [-3.5, -.6, 2.1]) { const yy = 3.62; M.use('lack').rbox(DK, .09, .07, 5.4, x, yy + .04, .1, .01); for (const q of [-2.2, 2.4]) M.cyl(DK, .006, .006, H(x) - yy, x, (H(x) + yy) / 2, q, 0, 0, 0, 4); const e = [[x - .04, yy, -2.6], [x + .04, yy, -2.6], [x + .04, yy, 2.8], [x - .04, yy, 2.8]]; Q.viereck(e, LICHT, [2.2, 2.0, 1.7]); Q.viereck([[x - .046, yy, 2.81], [x + .046, yy, 2.81], [x + .046, yy + .05, 2.81], [x - .046, yy + .05, 2.81]], LICHT, [2.2, 2.0, 1.7]); }
    // Glastüre: Blick auf die Skiwand weiter hinten, unten ein Stück Boden
    Q.wand(tx, .90, z + .178, .92, 1.50, 0, [120, 60, 640, 1043], .72).wand(tx, .60, z + .178, .92, .30, 0, HOLZ, [.42, .38, .34]); M.use('chrom').cyl(0xc9ced2, .018, .018, .70, tx + .38, 1.35, z + .24, 0, 0, 0, 10);
    g.add(Q.mesh(zu), D.mesh(durch, 1)); ort = g; return glas;
  };
  // Verkäuferin, drei Kunden: stehen still im Laden, nur bei Tag
  G.sportladenLeute = () => { if (!ort) return []; ort.updateMatrixWorld(true); const r = G.rng(417), F = .32, V = (x, z) => ort.localToWorld(new THREE.Vector3(x, F, z)); return [[-1.7, -2.85, 0, 1, 0], [-1.15, -1.25, PI, 0, 0], [-2.75, 1.35, PI + .25, 0, 0], [.35, 1.0, PI - .5, .72, 0]].slice(0, G.low ? 3 : 4).map(([x, z, a, s], i) => ({ fix: 1, pos: V(x, z), yaw: a + ort.rotation.y, look: i ? G.look(r) : G.uniform(0x1d2630, 0xffc933, 0x1d2630, 0x1d2630), size: s || 1, pose: 0, phase: i * 1.7, amp: 0, id: 330 + i, tisch: 1, traegt: false, skis: false, sp: 0, wave: 0 })); };
}
