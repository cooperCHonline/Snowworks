// Menschen: ein weiches Modell mit 18 Gelenken, Bewegungen werden pro Person berechnet
{
  const L = G.geo, BN = 18, TW = 64, ROWS = 340;
  // Farben: 0 Jacke 1 Akzent 2 Hose 3 Helm 4 Haut 5 Haare 6 Brillenglas 7 Schuhe | fest: 8 schwarz 9 grau 10 weiss 11 Lippen 12 Wangen 13 rot
  const HIP = [0, .93, 0], CH = [0, 1.06, 0], HD = [0, 1.50, 0], SX = .192, SY = 1.395, EX = .232, EY = 1.135, WX = .25, WY = .875, LX = .10, LY = .90, KY = .51, AY = .10, L1 = LY - KY, L2 = KY - AY;
  const ss = G.ss, build = hi => {
    const P = [], N = [], K = [], Mk = [], RM = [], seg = hi ? 12 : 7, sub = hi ? 2 : 1, v = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3();
    const add = (g, part, bone, { mk = 0, rm = [.82, 0], t } = {}) => { if (g.index) g = g.toNonIndexed(); m4.identity(); if (t) m4.compose(new THREE.Vector3(...(t.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t.r || [0, 0, 0]))), new THREE.Vector3(...(t.s || [1, 1, 1]))); m3.getNormalMatrix(m4); const A = g.attributes; for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m4); n.fromBufferAttribute(A.normal, i).applyMatrix3(m3).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); const b = typeof bone === 'function' ? bone(v) : Array.isArray(bone) ? bone : [bone, bone, 0]; K.push(b[0], b[1], b[2], typeof part === 'function' ? part(v) : part); Mk.push(mk); RM.push(...rm); } };
    const loft = (S, o) => L.loft(S, { seg, sub, ...o }), ball = (a, b, c) => L.ball(a, b, c, hi ? 12 : 7, hi ? 8 : 5);
    const torso = q => [0, 1, ss(.97, 1.18, q.y)];
    // Jacke mit Schulterpasse, Saum, Kragen
    add(loft([[.765, 0, 0, .185, .14, 2.3], [.78, 0, 0, .204, .158, 2.3], [.86, 0, .002, .196, .152, 2.3], [.97, 0, .004, .172, .132, 2.3], [1.08, 0, .006, .18, .134, 2.4], [1.22, 0, .006, .202, .142, 2.5], [1.33, 0, 0, .205, .136, 2.5], [1.41, 0, -.006, .175, .115, 2.3], [1.455, 0, -.008, .11, .092, 2.1], [1.48, 0, -.006, .082, .082, 2]]), q => q.y > 1.265 ? 1 : 0, torso);
    add(loft([[1.43, 0, -.004, .092, .088], [1.47, 0, 0, .092, .092], [1.508, 0, .006, .084, .09], [1.512, 0, .006, .070, .077], [1.48, 0, .004, .060, .064]]), 1, 1);
    if (hi) {
      add(loft([[.768, 0, 0, .203, .157, 2.3], [.785, 0, 0, .209, .163, 2.3], [.812, 0, 0, .203, .158, 2.3]], { sub: 2 }), 1, 0);
      for (let y = .80; y < 1.46; y += .05) { const z = .143 + .012 * ss(.95, .82, y) + .006 * ss(1.0, 1.2, y) - .055 * ss(1.33, 1.47, y) - .008 * Math.exp(-((y - .98) ** 2) / .006); add(new THREE.BoxGeometry(.012, .048, .01), 8, torso({ y }), { t: { p: [0, y, z], r: [y > 1.36 ? -.5 : 0, 0, 0] }, rm: [.4, .2] }); }
      for (const s of [-1, 1]) add(L.rbox(.075, .012, .012, .005, 1), 8, 1, { t: { p: [s * .105, 1.045, .127], r: [0, s * .42, s * -.5] } });
      add(L.rbox(.05, .07, .006, .004, 1), 10, 0, { t: { p: [.088, .93, .147], r: [-.06, .3, .1] }, rm: [.3, 0] }); // Tageskarte
      add(L.tube([[-.095, 1.44, -.05], [-.075, 1.47, -.105], [0, 1.475, -.128], [.075, 1.47, -.105], [.095, 1.44, -.05]], .034, 14, 8), 0, 1); // Kapuze
    }
    for (const s of [-1, 1]) {
      const U = s < 0 ? 3 : 5, F = U + 1, T = s < 0 ? 7 : 9, Sh = T + 1, Ft = s < 0 ? 11 : 12, Sk = s < 0 ? 13 : 14, Po = s < 0 ? 15 : 16;
      const arm = q => q.y > 1.3 ? [U, 1, ss(1.36, 1.47, q.y) * ss(s * .215, s * .15, q.x) * .9] : [U, F, ss(1.20, 1.07, q.y)];
      add(loft([[1.462, s * .168, -.004, .03, .035], [1.44, s * .182, -.004, .066, .068], [1.395, s * .196, -.004, .074, .076], [1.30, s * .208, -.002, .066, .07], [1.19, s * .224, .002, .06, .063], [1.135, s * .232, .004, .058, .061], [1.06, s * .238, .006, .057, .059], [.96, s * .245, .008, .05, .053], [.925, s * .247, .008, .053, .056], [.915, s * .247, .008, .046, .048]]), 0, arm);
      if (hi) add(loft([[1.155, s * .215, .0, .063, .066], [1.165, s * .226, 0, .0635, .0665], [1.115, s * .234, .003, .0615, .0645], [1.105, s * .234, .003, .059, .062]], { sub: 1 }), 1, arm);
      add(loft([[.945, s * .247, .008, .04, .044], [.925, s * .248, .008, .05, .054], [.90, s * .249, .01, .046, .05], [.86, s * .25, .014, .043, .054, 2.4], [.81, s * .249, .018, .038, .05, 2.4], [.785, s * .247, .02, .024, .034]]), 8, F, { rm: [.6, 0] });
      add(L.ball(.017, .032, .017, 8, 6), 8, F, { t: { p: [s * .222, .868, .052], r: [-.5, 0, s * -.35] }, rm: [.6, 0] });
      // Bein, Skischuh
      const leg = q => q.y > .8 ? [T, 0, ss(.80, .96, q.y)] : [T, Sh, ss(.585, .435, q.y)];
      add(loft([[.965, s * .062, 0, .085, .11, 2.2], [.90, s * .088, 0, .096, .114, 2.2], [.80, s * .098, .0, .095, .108], [.66, s * .10, .004, .084, .094], [.53, s * .10, .01, .076, .086], [.48, s * .10, .008, .073, .082], [.36, s * .10, -.002, .072, .08], [.24, s * .10, .0, .082, .096, 2.2], [.20, s * .10, .004, .086, .102, 2.2], [.195, s * .10, .004, .07, .088, 2.2]]), 2, leg);
      if (hi) { add(L.rbox(.012, .3, .05, .005, 1), 1, leg({ y: .7 }), { t: { p: [s * .186, .70, 0], r: [0, 0, s * .05] } }); add(L.rbox(.09, .11, .022, .01, 1), 8, [T, Sh, .5], { t: { p: [s * .10, .515, .088] } }); }
      add(loft([[.27, s * .10, -.012, .062, .07, 2.3], [.22, s * .10, -.006, .068, .078, 2.4], [.13, s * .10, .0, .062, .078, 2.6], [.09, s * .10, .004, .058, .08, 2.6]]), 7, q => [Sh, Ft, ss(.17, .11, q.y)], { rm: [.35, 0] });
      add(loft([[-.115, s * .10, .062, .045, .045, 3], [-.10, s * .10, .065, .056, .056, 3.4], [0, s * .10, .065, .054, .058, 3.4], [.09, s * .10, .056, .056, .048, 3.4], [.165, s * .10, .045, .052, .036, 3.2], [.185, s * .10, .036, .034, .022, 3]], { axis: 'z' }), 7, Ft, { rm: [.35, 0] });
      if (hi) for (const [y, z, b] of [[.232, .076, Sh], [.175, .078, Sh], [.108, .088, Ft]]) add(L.rbox(.075, .016, .018, .005, 1), 9, b, { t: { p: [s * .112, y, z], r: [b === Ft ? -.7 : 0, 0, s * .12] }, rm: [.3, .7] });
      // Ski: tailliert, mit aufgebogener Schaufel und Bindung
      const sk = [[-.74, .034, 0], [-.70, .043, .006], [-.35, .039, .012], [0, .034, .016], [.4, .040, .012], [.68, .049, .012], [.77, .049, .030], [.86, .038, .082], [.90, .012, .118]].map(([z, w, y]) => [z + .06, s * .10, y + .004, w, .0085, 3.4]);
      add(loft(sk, { axis: 'z', seg: hi ? 10 : 6 }), q => Math.abs(q.z - .06) > .42 ? 3 : 1, Sk, { mk: 4, rm: [.25, 0] }); add(L.rbox(.058, .035, .09, .012, 1), 8, Sk, { mk: 4, t: { p: [s * .10, .038, .195] }, rm: [.4, 0] }); add(L.rbox(.06, .07, .08, .014, 1), 8, Sk, { mk: 4, t: { p: [s * .10, .05, -.155] }, rm: [.4, 0] });
      // Stock
      add(new THREE.CylinderGeometry(.0085, .006, 1.02, hi ? 7 : 4), 9, Po, { mk: 4, t: { p: [s * .25, .42, .02] }, rm: [.3, .7] }); add(L.lathe([[.012, -.09], [.017, -.07], [.0145, 0], [.018, .035], [.010, .05]], hi ? 8 : 5), 8, Po, { mk: 4, t: { p: [s * .25, .885, .02] } }); add(L.lathe([[.006, .02], [.012, .015], [.045, 0], [.044, -.006], [.006, -.004]], hi ? 12 : 6), 8, Po, { mk: 4, t: { p: [s * .25, .0, .02] } });
    }
    // Kopf
    add(loft([[1.46, 0, -.008, .052, .055], [1.515, 0, -.004, .054, .058], [1.522, 0, .018, .05, .062], [1.545, 0, .022, .072, .084, 2.2], [1.585, 0, .012, .094, .104, 2.2], [1.64, 0, .004, .104, .114, 2.1], [1.70, 0, 0, .102, .114], [1.75, 0, -.004, .08, .092], [1.775, 0, -.006, .03, .04]]), 4, q => [1, 2, ss(1.47, 1.53, q.y)], { rm: [.6, 0] });
    if (hi) {
      add(loft([[1.602, 0, .112, .008, .008], [1.612, 0, .118, .017, .019], [1.632, 0, .115, .011, .014], [1.665, 0, .108, .007, .008]], { seg: 10 }), 4, 2, { rm: [.55, 0] });
      for (const s of [-1, 1]) { add(L.ball(.0175, .0205, .009, 12, 8), 10, 2, { t: { p: [s * .039, 1.645, .1055], r: [0, s * .3, 0] }, rm: [.2, 0] }); add(L.ball(.0098, .012, .005, 10, 7), 8, 2, { t: { p: [s * .0375, 1.644, .1135], r: [0, s * .25, 0] }, rm: [.1, 0] }); add(L.ball(.0028, .0028, .002, 6, 4), 10, 2, { t: { p: [s * .0375 + .0035, 1.649, .1185] }, rm: [.1, 0] }); add(L.tube([[s * .020, 1.674, .113], [s * .038, 1.680, .109], [s * .056, 1.672, .098]], .0042, 6, 5), 5, 2); add(L.ball(.023, .017, .007, 10, 6), 12, 2, { t: { p: [s * .057, 1.603, .094], r: [0, s * .55, 0] } }); add(L.ball(.014, .026, .018, 8, 6), 4, 2, { t: { p: [s * .104, 1.632, -.004] } }); }
      add(L.tube([[-.029, 1.578, .104], [-.015, 1.569, .1095], [0, 1.566, .111], [.015, 1.569, .1095], [.029, 1.578, .104]], .0042, 10, 5), 11, 2, { rm: [.45, 0] });
    }
    // Haare am Hinterkopf, langer Zopf
    add(loft([[1.50, 0, -.055, .045, .03], [1.53, 0, -.04, .082, .066], [1.60, 0, -.03, .108, .096], [1.68, 0, -.022, .110, .104], [1.74, 0, -.02, .09, .088], [1.78, 0, -.02, .03, .03]]), 5, 2, { rm: [.7, 0] });
    add(loft([[1.58, 0, -.115, .03, .028], [1.52, 0, -.145, .042, .036], [1.42, 0, -.168, .04, .034], [1.32, 0, -.172, .028, .025], [1.25, 0, -.168, .008, .008]]), 5, q => [1, 2, ss(1.36, 1.56, q.y)], { mk: 5, rm: [.7, 0] });
    // Helm: vorne höher ausgeschnitten, mit Rand, Lüftung und Streifen
    { const a = hi ? 22 : 11, b = hi ? 8 : 5, pos = [], idx = []; for (let j = 0; j <= b + 1; j++) for (let i = 0; i < a; i++) { const az = i / a * 6.2832, f = Math.max(0, Math.sin(az)), rim = 1.60 + .105 * ss(.05, .75, Math.sin(az)) - .012 * ss(-.2, -1, Math.sin(az)), y0 = 1.655, ry = .148, th = Math.acos(G.clamp((rim - y0) / ry, -1, 1)) * Math.min(1, j / b), k = j > b ? .86 : 1; pos.push(Math.cos(az) * Math.sin(th) * .134 * k, y0 + Math.cos(th) * ry + (j > b ? .004 : 0), Math.sin(az) * Math.sin(th) * .148 * k - .006); } for (let j = 0; j <= b; j++) for (let i = 0; i < a; i++) { const p = j * a + i, q = j * a + (i + 1) % a; idx.push(p, q, p + a, q, q + a, p + a); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, 3, 2, { mk: 1, rm: [.22, 0] }); }
    if (hi) { for (const x of [-.045, 0, .045]) add(L.ball(.008, .012, .045, 8, 6), 8, 2, { mk: 1, t: { p: [x, 1.798 - Math.abs(x) * .25, .0], r: [0, 0, 0] } }); for (const x of [-.022, .022]) add(L.tube([[x, 1.762, .095], [x, 1.802, .02], [x, 1.790, -.065], [x, 1.73, -.125]], .006, 12, 5), 1, 2, { mk: 1, rm: [.22, 0] }); for (const s of [-1, 1]) add(L.tube([[s * .124, 1.60, .005], [s * .098, 1.545, .04], [s * .02, 1.505, .078], [0, 1.503, .08]], .006, 10, 5), 8, 2, { mk: 1 }); }
    // Mütze mit Bommel
    add(loft([[1.672, 0, -.004, .116, .126], [1.68, 0, -.004, .124, .134], [1.715, 0, -.004, .124, .133], [1.722, 0, -.004, .117, .126], [1.77, 0, -.008, .108, .114], [1.81, 0, -.012, .075, .08], [1.832, 0, -.014, .02, .02]]), q => q.y < 1.72 ? 1 : 3, 2, { mk: 2, rm: [.95, 0] }); add(ball(.042, .04, .042), 10, 2, { mk: 2, t: { p: [0, 1.852, -.014] }, rm: [.98, 0] });
    // Skibrille
    { const patch = (w, y0, y1, r, part, rm) => { const a = hi ? 14 : 6, b = 4, pos = [], idx = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = i / a * 2 - 1, az = t * w, e = 1 - Math.abs(t) ** 3 * .55, dip = .35 * Math.exp(-t * t * 28), y = G.lerp((y0 + y1) / 2 - (y1 - y0) / 2 * e * (1 - dip), (y0 + y1) / 2 + (y1 - y0) / 2 * e, j / b), bu = 1 + .05 * Math.sin(j / b * Math.PI); pos.push(Math.sin(az) * r * .93 * bu, y, Math.cos(az) * r * bu); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i; idx.push(p, p + 1, p + a + 1, p + 1, p + a + 2, p + a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, part, 17, { mk: 1, rm }); }; patch(.98, 1.598, 1.70, .134, 8, [.6, 0]); patch(.88, 1.607, 1.692, .142, 6, [.05, .55]); add(new THREE.TorusGeometry(1, .012, 5, hi ? 28 : 12, 4.1).rotateZ(2.62).rotateX(Math.PI / 2).scale(.139, 1.1, .152), 8, 17, { mk: 1, t: { p: [0, 1.65, -.004] } }); }
    // Rucksack, Schweizerkreuz der Patrouille
    add(L.rbox(.25, .36, .13, .05, hi ? 3 : 1), 1, 1, { mk: 3, t: { p: [0, 1.20, -.205] } }); add(L.rbox(.18, .15, .05, .02, hi ? 2 : 1), 8, 1, { mk: 3, t: { p: [0, 1.13, -.282] } }); if (hi) for (const s of [-1, 1]) add(L.tube([[s * .09, 1.40, -.13], [s * .105, 1.452, -.04], [s * .112, 1.40, .10], [s * .125, 1.22, .137], [s * .15, 1.08, .08], [s * .13, 1.04, -.12]], .013, 16, 5), 8, 1, { mk: 3 });
    add(L.rbox(.05, .14, .008, .003, 1), 10, 1, { mk: 6, t: { p: [0, 1.22, -.146] } }); add(L.rbox(.14, .05, .008, .003, 1), 10, 1, { mk: 6, t: { p: [0, 1.22, -.146] } }); add(L.rbox(.022, .06, .008, .003, 1), 10, 1, { mk: 6, t: { p: [.09, 1.27, .141], r: [-.12, .3, 0] } }); add(L.rbox(.06, .022, .008, .003, 1), 10, 1, { mk: 6, t: { p: [.09, 1.27, .141], r: [-.12, .3, 0] } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('sk', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('mk', new THREE.Float32BufferAttribute(Mk, 1)); g.setAttribute('rm', new THREE.Float32BufferAttribute(RM, 2)); return g;
  };

  // ---------- Kleine Matrizenrechnung: Drehung um Y, X, Z
  const R3 = (x, y, z) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a]; };
  const mm = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
  const mv = (a, x, y, z) => [a[0] * x + a[1] * y + a[2] * z, a[3] * x + a[4] * y + a[5] * z, a[6] * x + a[7] * y + a[8] * z], ad = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const down = d => { const l = Math.hypot(...d) || 1, x = d[0] / l, y = d[1] / l, z = d[2] / l, k = 1 / (1 - y + 1e-4); return [1 - x * x * k, -x, -x * z * k, x, -y, z, -x * z * k, -z, 1 - z * z * k]; }; // dreht «nach unten» in Richtung d
  let D, tex, hiM, loM, shM, row; const wr = (b, R, J, j0) => { const o = (row * TW + b * 3) * 4, t = mv(R, ...j0); for (let i = 0; i < 3; i++) { D[o + i * 4] = R[i * 3]; D[o + i * 4 + 1] = R[i * 3 + 1]; D[o + i * 4 + 2] = R[i * 3 + 2]; D[o + i * 4 + 3] = J[i] - t[i]; } };
  const REST = () => ({ h: [0, .92, 0], hr: [0, 0, 0], c: [.04, 0, 0], hd: [0, 0, 0], a: [[-.08, 0, -.10, -.25], [-.08, 0, .10, -.25]], f: [[-.10, .10, 0, 0, 0, 0], [.10, .10, 0, 0, 0, 0]], p: [[.12, 0, -.03], [.12, 0, .03]], ski: 'fuss', gog: 1, sy: 0 });
  const solve = q => {
    const Rh = R3(...q.hr), H = q.h; wr(0, Rh, H, HIP); const C = ad(H, mv(Rh, 0, .13, 0)), Rc = mm(Rh, R3(...q.c)); wr(1, Rc, C, CH); const N = ad(C, mv(Rc, 0, .44, 0)), Rn = mm(Rc, R3(...q.hd)); wr(2, Rn, N, HD);
    const Rg = q.gog ? mm(Rn, R3(-.62, 0, 0)) : Rn, gc = ad(N, mv(Rn, 0, .15 + (q.gog ? .012 : 0), q.gog ? .012 : 0)); wr(17, Rg, gc, [0, 1.65, 0]); const hands = [];
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, a = q.a[i], S = ad(C, mv(Rc, s * SX, SY - CH[1], 0)); let Ru = mm(Rc, R3(a[0], a[1], a[2])), Rf; const tg = q.hand && q.hand[i]; if (tg) { const v = [tg[0] - S[0], tg[1] - S[1], tg[2] - S[2]], la = .263, lb = .262, vl = Math.hypot(...v), d = Math.min(vl, la + lb - .003), u = v.map(k => k / vl), c = (la * la + d * d - lb * lb) / (2 * d), h = Math.sqrt(Math.max(0, la * la - c * c)); let pv = [s * .55, -.8, -.25]; const dt = pv[0] * u[0] + pv[1] * u[1] + pv[2] * u[2]; pv = pv.map((k, j) => k - u[j] * dt); const pl = Math.hypot(...pv) || 1, e = u.map((k, j) => k * c + pv[j] / pl * h); Ru = down(e); Rf = down(u.map((k, j) => k * d - e[j])); } wr(3 + i * 2, Ru, S, [s * SX, SY, 0]); const E = ad(S, mv(Ru, s * (EX - SX), EY - SY, 0)); Rf ||= mm(Ru, R3(a[3], a[4] || 0, 0)); wr(4 + i * 2, Rf, E, [s * EX, EY, 0]); const W = ad(E, mv(Rf, s * (WX - EX), WY - EY, .015)); hands.push(W); const p = q.p[i]; wr(15 + i, R3(...p), W, [s * .25, .875, .02]);
      const f = q.f[i], T = ad(H, mv(Rh, s * LX, LY - HIP[1], 0)), dx = f[0] - T[0], dy = f[1] - T[1], dz = f[2] - T[2], y = f[3], cy = Math.cos(y), sy = Math.sin(y), lx = cy * dx - sy * dz, lz = sy * dx + cy * dz, ze = Math.atan2(lx, -dy), dv = Math.hypot(lx, dy), d = G.clamp(Math.hypot(dv, lz), .25, L1 + L2 - .0015), ph = -Math.atan2(lz, dv), A = Math.acos(G.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(G.clamp((L2 * L2 + d * d - L1 * L1) / (2 * L2 * d), -1, 1)), Ry = R3(0, y, 0);
      const Rt = mm(Ry, mm(R3(0, 0, ze), R3(ph - A, 0, 0))), Kn = ad(T, mv(Rt, 0, -L1, 0)), Rs = mm(Ry, mm(R3(0, 0, ze), R3(ph + B, 0, 0))); wr(7 + i * 2, Rt, T, [s * LX, LY, 0]); wr(8 + i * 2, Rs, Kn, [s * LX, KY, 0]); const An = ad(Kn, mv(Rs, 0, -L2, 0)), Rf2 = R3(f[4], y, f[5]); wr(11 + i, Rf2, An, [s * LX, AY, 0]); if (q.ski === 'fuss') wr(13 + i, Rf2, An, [s * LX, AY, 0]); }
    if (q.ski === 'schulter') { const Rk = mm(Rc, R3(-2.0, -.12, 0)), o = ad(C, mv(Rc, .165, .40, .02)); for (let i = 0; i < 2; i++) wr(13 + i, Rk, ad(o, mv(Rk, 0, i ? .022 : -.022, 0)), [i ? .10 : -.10, i ? 0 : 0, .1]); for (let i = 0; i < 2; i++) wr(15 + i, mm(R3(.25, 0, 0), R3(0, 0, .04 * (i ? 1 : -1))), hands[0], [i ? .25 : -.25, .875, .02]); }
  };

  // ---------- Bewegungen. g.t2 = eigene Zeit, g.phase = Schritt, g.amp = Tempo 0..1
  const pose = (g, T) => {
    const q = REST(), k = g.pose || 0, id = (g.id || 0) * 1.7, t = T + id, br = Math.sin(t * 1.7) * .012, a = Math.min(1, (g.amp || 0) / .55), ph = g.phase || 0; q.gog = 1; q.c[0] += br;
    const lookY = Math.sin(t * .37) * .35 + Math.sin(t * .83 + 2) * .18, wave = g.wave > 0 ? Math.min(1, g.wave * 3, (1.6 - g.wave) * 4) : 0;
    if (k === 0 || k === 1) { // stehen, gehen, auf Ski schieben
      const carry = k === 0 && g.traegt, st = k === 1; q.ski = carry ? 'schulter' : 'fuss'; const c0 = Math.cos(ph), s0 = Math.sin(ph);
      if (!st) { q.h[1] = .925 - .022 * a + Math.abs(s0) * .022 * a; q.h[0] = c0 * 0 + s0 * .012 * a; q.hr = [.02 * a, -c0 * .10 * a, s0 * .03 * a]; q.c = [.05 + .07 * a + br, c0 * .18 * a, -s0 * .03 * a]; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, c = s * c0, l = s * -s0, z = .30 * c * a; q.f[i] = [s * .085, .10 + Math.max(0, l) * .10 * a, z, s * .10, (Math.max(0, c) * -.28 + Math.max(0, -c) * .35) * a * (l > -.2 ? 1 : .3), 0]; q.a[i] = [s * c0 * .55 * a - .06, 0, s * (.09 + .02 * a), -.22 - .35 * a - .2 * Math.max(0, -s * c0) * a]; }
        if (carry) { q.a[1] = [-.95, .25, .12, -1.75]; q.a[0] = [-.12 + c0 * -.12 * a, 0, -.10, -.5]; } }
      else { const pu = a > .1 ? .5 + .5 * Math.sin(ph) : 0; q.h[1] = .90 - pu * .05 * a; q.h[2] = -.01; q.c = [.06 + pu * .34 * a + br, 0, 0]; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.f[i] = [s * .11, .10, 0, s * .03, 0, 0]; q.a[i] = [-.55 - .35 * a + pu * 1.15 * a, 0, s * .22, -.85 + pu * .65 * a]; q.p[i] = [.20 + pu * .85 * a, 0, s * .06]; } }
      q.hd = [-.05 - q.c[0] * .5, a > .3 ? 0 : lookY, 0]; if (g.greift) { q.a[1] = [-1.05 + Math.sin(t * 2.2) * .12, -.1, .05, -.65 + Math.sin(t * 2.9) * .15]; q.c[0] += .08; q.hd[1] = Math.sin(t * .6) * .12; }
    } else if (k === 2) { // Abfahrt
      // tr = Schräglage (-1..1), un = Entlastung zwischen zwei Schwüngen, be = Pflug bei Anfängern, ho = Hocke
      const v = G.clamp((g.v ?? 6) / 9, 0, 1.3), kn = g.skill ?? .6, tr = G.clamp((g.roll || 0) / .42, -1.25, 1.25), at = Math.abs(tr), un = Math.max(1 - Math.min(1, at * 1.6), (g.hub || 0) * .8), be = Math.max(0, .42 - kn) * 2.4 * (1 - Math.min(.5, v * .3)), ho = kn > .72 && v > .8 ? Math.max(0, 1 - at * 3) * (id % 3 < 1.2 ? 1 : 0) * .8 : 0, hu = (Math.sin(t * 8.7) * .5 + Math.sin(t * 13.1 + 1) * .5) * .010 * v; q.gog = 0;
      const lo = .735 + .115 * un - .045 * v - .13 * ho - .045 * at; q.h = [-tr * .13 * (.4 + kn * .8), lo + be * .10 + hu, -.10 + be * .05 - ho * .05]; q.hr = [.20 + ho * .28, tr * .30 * kn, -tr * .16]; q.c = [.44 - be * .26 + .06 * v - un * .10 + ho * .42, tr * .20, -tr * .34 * (.5 + kn * .7)]; q.hd = [-.60 + be * .2 - ho * .5 + un * .06, -tr * .34, tr * .30];
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, inn = Math.max(0, tr * -s), aus_ = Math.max(0, tr * s), sw = be > .05 ? be : 0, pl = un > .55 && kn > .3 && Math.sin(t * .001 + (g.ph ?? t * 2)) * s > 0 ? (un - .55) * 2.2 : 0;
        q.f[i] = [s * (.125 + sw * .16 + at * .02) - tr * .02, .10 + inn * .13 + Math.max(0, -hu), .02 + inn * .12 - aus_ * .05 - sw * .02, -s * sw * .55, -inn * .05, 0];
        q.a[i] = ho > .3 ? [-1.55, s * -.25, s * .10, -1.25] : [-.98 + inn * .22 - aus_ * .12 - pl * .35 + Math.sin(t * 2.9 + i * 2) * .05, s * .30, s * (.44 + be * .25 + inn * .16), -.78 + be * .25 + pl * .45 + un * .12]; q.p[i] = ho > .3 ? [1.75, 0, s * .06] : [1.20 - pl * 1.35 - be * .3 + v * .12, 0, s * .24]; }
      if (g.halt > .3) { const k = Math.min(1, g.halt); q.c[1] += (id % 2 < 1 ? .5 : -.5) * k; q.h[1] -= .05 * k; }
      if (g.inAir) { q.h[1] = .70; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.f[i][1] = .24; q.a[i] = [-.6, 0, s * 1.05, -.35]; q.p[i] = [.7, 0, s * .5]; } }
      if (g.sturz) { q.gog = 0; q.h = [0, .62, 0]; q.hr = [.5, .4, 0]; q.c = [.5, .5, .2]; q.f = [[-.28, .22, .30, .7, .4, 0], [.24, .12, -.22, -.6, 0, .2]]; q.a = [[-2.1, 0, -.8, -.7], [-.8, 0, 1.3, -.4]]; q.p = [[1.4, .8, -.7], [.5, 0, 1.2]]; q.hd = [-.2, .3, 0]; }
    } else if (k === 3) { // sitzen: Sessellift oder Schneetöff
      const dr = g.faehrt, sw = Math.sin(t * 1.3) * .05; q.gog = dr ? 0 : 1; q.h = [0, .55, 0]; q.hr = [-.05, 0, 0]; q.c = [dr ? .30 : -.02 + br, 0, dr ? -(g.lenk || 0) * .12 : 0]; q.hd = [dr ? -.2 : -.02, dr ? -(g.lenk || 0) * .3 : lookY, 0];
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; if (dr === 2) q.f[i] = [s * .13, .12, .42, s * .1, 0, 0]; else if (dr) q.f[i] = [s * .30, .13, .34, s * .10, -.06, 0]; else { q.f[i] = [s * .115, .135, .42 + sw * (1 + i * .4), s * .03, -.10 + sw, 0]; q.a[i] = [-.78, s * -.12, s * .16, -.62]; q.p[i] = [1.18, 0, s * .1]; } }
      const lk = g.lenk || 0; if (dr === 2) q.hand = [[-.22 - lk * .06, .76 + lk * .05, .46], [.36, .80, .30]]; else if (dr) q.hand = [[-.37, .77, .52 + lk * .10], [.37, .77, .52 - lk * .10]]; else q.hand = [[-.20, .80, .47], [.20, .80, .47]];
    } else if (k === 4) { // Schlepplift
      q.gog = 1; q.h = [0, .885, .03]; q.hr = [-.10, 0, 0]; q.c = [.02 + br, 0, 0]; q.hd = [.02, lookY * .8, 0]; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.f[i] = [s * .11, .10, .10 + s * .02 * Math.sin(t * 2.3), 0, 0, 0]; } const m = g.seat === 0 ? 1 : 0, s = m ? 1 : -1; if (g.seil) { q.hand = [null, [.30, .80, .34]]; q.a[1] = [-1.25, .1, .08, -.12]; q.a[0] = [-.35, 0, -.12, -.6]; q.p = [[.5, 0, -.05], [.55, 0, -.1]]; q.h[2] = -.04; q.hr[0] = -.16; } else { q.a[m] = [-1.35, s * .35, s * .1, -1.35]; q.a[1 - m] = [-.4, 0, -s * .15, -.5]; q.p[m] = [.95, 0, s * .3]; q.p[1 - m] = [.4, 0, -s * .1]; }
    }
    if (g.tisch) { const w = Math.max(0, Math.sin(t * .31 + id)) ** 8; q.ski = 'keine'; q.gog = 1; q.c = [.16 + br, lookY * .3, 0]; q.hd = [-.08, lookY * 1.3, 0]; q.hand = [[-.17, .80, .40], [.17, .80 + w * .42, .40 - w * .14]]; for (let i = 0; i < 2; i++) q.f[i] = [(i ? 1 : -1) * .12, .12, .30, 0, 0, 0]; } // am Festtisch, trinkt ab und zu
    if (k === 5) { q.c = [.16 + br, 0, 0]; q.hd = [.02, lookY * .7, 0]; q.ski = 'keine'; const m = Math.max(0, Math.sin(t * .9)) ** 3; q.hand = [[-.20, 1.07, .24], [.18 + m * .05, 1.07 + m * .16, .24 + m * .14]]; }
    if (k === 6) { q.ski = 'keine'; q.h = [0, .92, 0]; q.c = [.05 + br * 1.4, 0, 0]; q.hd = [.14, lookY * .7, 0]; q.f = [[-.09, .10, 0, -.18, .25, 0], [.09, .10, 0, .18, .25, 0]]; q.hand = [[-.05, 1.10, .17], [.07, 1.06, .185]]; } // liegt im Rettungsschlitten
    if (g.schiebt) { q.c[0] += .16; q.hd = [-.02, lookY * .5, 0]; q.hand = [[-.255, 1.00, .36], [.255, 1.00, .36]]; } // hinter der Schneefräse
    if (g.zieht && (k === 1 || k === 2)) { const y = k === 2 ? .80 : .86, z = k === 2 ? .02 : .0; q.hand = [[-.315, y, z], [.315, y, z]]; q.p = [[1.42, 0, -.02], [1.42, 0, .02]]; }
    if (wave) { q.hand = null; q.a[1] = [G.lerp(q.a[1][0], -2.7, wave), 0, G.lerp(q.a[1][2], .55 + Math.sin(T * 11) * .28, wave), G.lerp(q.a[1][3], -.35, wave)]; q.hd[1] *= 1 - wave; }
    return q;
  };

  // ---------- Zeichnen
  const SKIN = [[.72, .42, .28], [.64, .35, .22], [.78, .50, .36], [.44, .23, .13], [.24, .12, .07], [.56, .30, .18]], HAIR = [[.10, .06, .04], [.24, .13, .06], [.45, .28, .12], [.72, .52, .25], [.05, .04, .04], [.42, .16, .07], [.55, .53, .50]], LENS = [[.95, .42, .06], [.10, .35, .75], [.55, .12, .45], [.08, .5, .38], [.75, .6, .15]], BOOT = [[.05, .055, .07], [.75, .76, .78], [.55, .06, .05], [.06, .12, .28]];
  G.MAXP = 160;
  G.initPeople = scene => {
    G.initLook(); D = new Float32Array(TW * ROWS * 4); tex = new THREE.DataTexture(D, TW, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
    const head = `attribute vec4 sk; attribute float mk, iR; uniform highp sampler2D uB;
      vec4 bT(int x){ return texelFetch(uB, ivec2(x, int(iR + .5)), 0); }
      mat4 bM(float f){ int b = int(f + .5) * 3; vec4 a = bT(b), c = bT(b + 1), d = bT(b + 2); return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.); }
      mat4 BM;\n`, main = `void main() {
      { mat4 A = bM(sk.x), B = bM(sk.y); float bits = bT(62).x; float on = mk < .5 ? 1. : mod(floor(bits / exp2(mk - 1.)), 2.); BM = (A * (1. - sk.z) + B * sk.z) * on; }`;
    const verts = s => { s.uniforms.uB = { value: tex }; s.vertexShader = head + s.vertexShader.replace('void main() {', main).replace('#include <begin_vertex>', 'vec3 transformed = (BM * vec4(position, 1.)).xyz;'); };
    const mat = G.share(new THREE.MeshStandardMaterial({ color: 0xffffff }), s => {
      verts(s); s.vertexShader = 'attribute vec2 rm; varying vec2 vRM; varying vec3 vPC; varying vec4 vBP;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(BM) * normal;').replace('#include <uv_vertex>', `#include <uv_vertex>
        vRM = rm; int pt = int(sk.w + .5); vPC = pt < 8 ? bT(54 + pt).rgb : pt == 8 ? vec3(.022, .025, .032) : pt == 9 ? vec3(.42, .44, .47) : pt == 10 ? vec3(.86, .87, .89) : pt == 11 ? vec3(.50, .16, .13) : pt == 12 ? bT(58).rgb * vec3(1.08, .80, .76) : vec3(.62, .03, .03); vBP = vec4(position, pt < 2 ? bT(62).y : 0.);`);
      s.fragmentShader = 'varying vec2 vRM; varying vec3 vPC; varying vec4 vBP;\n' + s.fragmentShader.replace('#include <color_fragment>', `
        diffuseColor.rgb = vPC; float qy = abs(fract(vBP.y * 15.) - .5) * 2.; diffuseColor.rgb *= 1. - vBP.w * .42 * smoothstep(.80, 1., qy);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
    });
    const dm = new THREE.MeshDepthMaterial(); dm.onBeforeCompile = verts; dm.customProgramCacheKey = () => 'leute';
    const mk = (g, n) => { g.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new THREE.InstancedMesh(g, mat, n); m.customDepthMaterial = dm; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    hiM = mk(build(true), 60); loM = mk(build(false), G.MAXP); hiM.castShadow = false; shM = new THREE.InstancedMesh(loM.geometry.clone(), mat.clone(), 60); shM.material.onBeforeCompile = mat.onBeforeCompile; shM.material.customProgramCacheKey = () => 'schatten'; shM.material.colorWrite = shM.material.depthWrite = false; shM.geometry.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(60), 1)); shM.customDepthMaterial = dm; shM.castShadow = true; shM.frustumCulled = false; scene.add(shM);
    G.peopleTris = [hiM, loM].map(m => m.geometry.attributes.position.count / 3);
  };
  const M = {}; G.drawPeople = (list, T = G.U.uTime.value) => {
    M.m ||= new THREE.Matrix4(); M.q ||= new THREE.Quaternion(); M.e ||= new THREE.Euler(0, 0, 0, 'YXZ'); M.s ||= new THREE.Vector3(); row = 0; let nh = 0, nl = 0; const cam = G.cam.position, far = G.low ? 13 : 28;
    const S = []; for (const g of list) if (!g.hidden) S.push([g.nah ? 0 : g.pos.distanceToSquared(cam), g]); S.sort((a, b) => a[0] - b[0]);
    for (const [d2, g] of S) {
      const hi = d2 < far * far && nh < (G.low ? 10 : 45); if (!hi && nl >= G.MAXP || row >= ROWS) continue; const m = hi ? hiM : loM, i = hi ? nh++ : nl++, l = g.look; const q = pose(g, T); solve(q);
      const tr = g.pose === 2 && !g.sturz ? .55 : 1; M.e.set(g.pitch || 0, g.yaw || 0, (g.roll || 0) * tr); M.m.compose(g.pos, M.q.setFromEuler(M.e), M.s.setScalar(g.size || 1)); m.setMatrixAt(i, M.m); m.geometry.attributes.iR.array[i] = row; if (hi) { shM.setMatrixAt(i, M.m); shM.geometry.attributes.iR.array[i] = row; }
      const o = (row * TW + 54) * 4; [l.j, l.a, l.p, l.h, l.s, l.g, l.l, l.b].forEach((c, k) => { D[o + k * 4] = c.r ?? c[0]; D[o + k * 4 + 1] = c.g ?? c[1]; D[o + k * 4 + 2] = c.b ?? c[2]; }); D[o + 32] = (l.bits & ~8) | (g.pose || g.traegt || g.skis ? 8 : 0); if (g.faehrt || g.tisch || g.pose === 5 || g.pose === 6) D[o + 32] = l.bits & ~8; D[o + 33] = l.steppt ? 1 : 0; row++;
    }
    tex.needsUpdate = true; for (const [m, n] of [[hiM, nh], [loM, nl], [shM, nh]]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iR.needsUpdate = true; }
  };
  const col = c => new THREE.Color(c); let JK, PT, HE;
  G.initLook = () => { JK = [[0xd8342c, 0x22262e], [0x1f6fb5, 0xf2b21b], [0xf2b21b, 0x22262e], [0x2f8f5b, 0xf1f1ee], [0x7b3fa0, 0xe54b84], [0xe8662a, 0x31456b], [0x23a0a8, 0xf1f1ee], [0xe54b84, 0x5b2a6b], [0xf1f1ee, 0xd8342c], [0x31456b, 0x9bc53d], [0x8fb83a, 0x22262e], [0x3a3f47, 0xe8662a], [0xa8d0e6, 0x31456b], [0x8c2f39, 0xe8c9a0]].map(a => a.map(col)); PT = [0x22262e, 0x2c3850, 0x4a4f57, 0x6b5442, 0x1d3a5c, 0xd9d6cf, 0x7a2a26, 0x3b5a45].map(col); HE = [0xf4f4f2, 0x1c1f24, 0xc92f27, 0x2a67a8, 0xf0b429, 0x3c8f5f, 0xe8e3d8, 0xe5679a].map(col); };
  // Bits: 1 Helm, 2 Mütze, 4 Rucksack, 8 Ski, 16 Zopf, 32 Kreuz
  G.look = (r = Math.random) => { if (!JK) G.initLook(); const j = G.pick(JK, r), hat = r() < .3; return { j: j[0], a: j[1], p: G.pick(PT, r), h: hat ? G.pick(JK, r)[0] : G.pick(HE, r), s: G.pick(SKIN, r), g: G.pick(HAIR, r), l: G.pick(LENS, r), b: G.pick(BOOT, r), steppt: r() < .45, bits: (hat ? 2 : 1) | (r() < .22 ? 4 : 0) | (r() < .42 ? 16 : 0) }; };
  G.uniform = (j, a, p, h, bits, r = 1) => ({ j: col(j), a: col(a), p: col(p), h: col(h), s: SKIN[r % 6], g: HAIR[r % 7], l: LENS[r % 5], b: BOOT[0], steppt: false, bits });
}
