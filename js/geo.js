// Weiche Grundformen für Figuren und Maschinen, Material mit Glanz pro Bauteil, Spiegelung des Himmels
{
  const sp = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
  G.geo = {
    // Quader mit runden Kanten
    rbox(w, h, d, r = .04, s = 2) {
      r = Math.min(r, w / 2 - .0005, h / 2 - .0005, d / 2 - .0005); const k = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, k, k, k), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
      for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)].map((v, j) => { const q = Math.round((v + .5) * k); return q <= s ? -H[j] + r * q / s : H[j] - r * (k - q) / s; }), c = p.map((v, j) => G.clamp(v, -H[j] + r, H[j] - r)); let e = p.map((v, j) => v - c[j]); const l = Math.hypot(...e) || 1; e = e.map(v => v / l); P.setXYZ(i, c[0] + e[0] * r, c[1] + e[1] * r, c[2] + e[2] * r); N.setXYZ(i, ...e); }
      return g;
    },
    // Körper aus Querschnitten: [Lage, Mitte a, Mitte b, Radius a, Radius b, Eckigkeit]. Achse y: a=x, b=z. Achse z: a=x, b=y. Achse x: a=z, b=y
    loft(S, { seg = 18, axis = 'y', sub = 3, hard = false } = {}) {
      const R = []; for (let i = 0; i < S.length - 1; i++) { const p = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]]; for (let k = 0; k < sub; k++) { const t = k / sub; R.push([0, 1, 2, 3, 4, 5].map(j => { const v = p.map(q => q[j] ?? 2); return .5 * (2 * v[1] + (v[2] - v[0]) * t + (2 * v[0] - 5 * v[1] + 4 * v[2] - v[3]) * t * t + (3 * v[1] - v[0] - 3 * v[2] + v[3]) * t * t * t); })); } } R.push(S[S.length - 1].length > 5 ? S[S.length - 1] : [...S[S.length - 1], 2]);
      const P = [], I = [], pt = (t, a, b) => axis === 'y' ? P.push(a, t, b) : axis === 'z' ? P.push(a, b, t) : P.push(t, b, a);
      for (const [t, ca, cb, ra, rb, n] of R) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pt(t, ca + Math.max(.0004, ra) * sp(Math.cos(a), n), cb + Math.max(.0004, rb) * sp(Math.sin(a), n)); }
      for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
      const cap = (j, f) => { const [t, ca, cb] = R[j]; let o = j * seg; if (hard) { o = P.length / 3; for (let i = 0; i < seg; i++) P.push(P[(j * seg + i) * 3], P[(j * seg + i) * 3 + 1], P[(j * seg + i) * 3 + 2]); } const c = P.length / 3; pt(t, ca, cb); for (let i = 0; i < seg; i++) { const a = o + i, b = o + (i + 1) % seg; f ? I.push(c, a, b) : I.push(c, b, a); } }; cap(0, true); cap(R.length - 1, false);
      let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
      if (vol < 0) for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    },
    tube(pts, r, n = 24, seg = 8, closed = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', .25), n, r, seg, closed); },
    ball(rx, ry = rx, rz = rx, a = 14, b = 10) { return new THREE.SphereGeometry(1, a, b).scale(rx, ry, rz); },
    lathe(p, seg = 20) { return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), seg); }
  };

  // Zusammengesetztes Netz mit Rauheit und Metallanteil pro Bauteil
  const M = { lack: [.24, .0], matt: [.62, 0], gummi: [.88, 0], metall: [.34, .85], chrom: [.14, 1], alu: [.45, .7], glas: [.05, .2], holz: [.8, 0], holzv: [.82, 0], stein: [.9, 0], schnee: [.95, 0], altholz: [.85, 0], altquer: [.865, 0], altz: [.843, 0], putz: [.975, 0] };
  G.MBuilder = class extends G.Builder {
    constructor() { super(); this.rm = []; this.cur = M.matt; }
    use(m) { this.cur = M[m]; return this; }
    add(...a) { const n = this.p.length / 3; super.add(...a); for (let i = n; i < this.p.length / 3; i++) this.rm.push(...this.cur); return this; }
    rbox(c, w, h, d, x, y, z, r = .03, rx, ry, rz) { return this.add(G.geo.rbox(w, h, d, r, Math.min(w, h, d) > .25 ? 3 : 2), c, x, y, z, rx, ry, rz); }
    tube(c, pts, r, n, seg) { return this.add(G.geo.tube(pts, r, n, seg), c); }
    loft(c, S, o) { return this.add(G.geo.loft(S, o), c); }
    geo() { const g = super.geo(); g.setAttribute('rm', new THREE.Float32BufferAttribute(this.rm, 2)); return g; }
    merge(o, x = 0, y = 0, z = 0) { const v = new THREE.Vector3(), n = new THREE.Matrix3().getNormalMatrix(this.m); for (let i = 0; i < o.p.length; i += 3) { v.set(o.p[i] + x, o.p[i + 1] + y, o.p[i + 2] + z).applyMatrix4(this.m); this.p.push(v.x, v.y, v.z); v.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(n).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(o.c[i], o.c[i + 1], o.c[i + 2]); } for (const r of o.rm) this.rm.push(r); return this; }
    mesh(mat = G.mat.shiny, sh = true) { return super.mesh(mat, sh); }
  };
  G.initShiny = ren => {
    // Lack, Stahl und Gummi mit Gebrauchsspuren. Welches Material es ist, steckt in rm (siehe M oben).
    // wear = Kratzer, Rost und Schmutz, schnee = Schnee auf Flächen nach oben, spritz = Schneekruste bis zu dieser Höhe
    G.grunge = { value: G.noiseTex || null }; G.grungeK = { value: 0 };
    const mat = (wear, schnee, spritz, bild) => G.share(new THREE.MeshStandardMaterial({ vertexColors: true }), s => {
      if (bild) s.uniforms.uSt = G.stahlBild ||= (() => { const u = { value: G.noiseTex }, t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; u.value = t; const q = new Image(); q.onload = () => { const k = new THREE.Texture(q); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.generateMipmaps = true; k.minFilter = THREE.LinearMipmapLinearFilter; k.anisotropy = G.low ? 2 : 8; k.needsUpdate = true; u.value = k; }; q.src = (G.imgBase || 'img/') + 'stahl.webp'; return u; })(); /* Stahl und Riffelblech als Bild, siehe img/stahl.webp */ s.uniforms.uGr = G.grunge; s.uniforms.uGk = G.grungeK; s.uniforms.uHz = G.holz ||= { value: G.noiseTex }; s.uniforms.uHk = G.holzK ||= { value: 0 }; s.vertexShader = 'attribute vec2 rm; varying vec2 vRM; varying vec3 vGP, vGN; varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vRM = rm; vGP = position; vGN = normal; { mat4 mU = modelMatrix;
        #ifdef USE_INSTANCING
          mU = mU * instanceMatrix;
        #endif
        vUp = normalize(mat3(mU) * normal).y; }`);
      s.fragmentShader = (bild ? 'uniform sampler2D uSt;\n' : '') + 'varying vec2 vRM; varying vec3 vGP, vGN; varying float vUp; uniform sampler2D uGr, uHz; uniform float uGk, uHk; float gRo = 0., gMe = 0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float cd = length(vViewPosition), fd = (1. - smoothstep(18., 60., cd)) * uGk; vec3 n = abs(vGN); vec2 q = n.y > max(n.x, n.z) ? vGP.xz : n.x > n.z ? vGP.zy : vGP.xy;
          vec3 a = texture2D(uGr, q * .62 + 7.3).rgb, b = texture2D(uGr, q * 2.3 + 1.7).rgb; float la = dot(a, vec3(.333)) / .52, lb = dot(b, vec3(.333)) / .52, rost = clamp((a.r - a.b) * 9. - .25, 0., 1.), fleck = clamp((.86 - la) * 5., 0., 1.);
          ${bild ? `{ vec3 s1 = texture2D(uSt, q * 1.15 + .37).rgb, s2 = texture2D(uSt, q * 3.1 + .11).rgb; float st = s1.r + s2.r * .5 - .75, w = smoothstep(.20, .34, -st); bool la0 = vRM.x < .30 && vRM.y < .1; if (vRM.x > .44 && vRM.x < .46 && vRM.y > .69) { float p = texture2D(uSt, q * 1.7).g; diffuseColor.rgb *= .42 + p * 1.15; gRo += .18 - p * .3; } else { diffuseColor.rgb *= clamp(1. + st * (la0 ? 1.15 : .8), .3, 1.6); if (la0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .20, .19), w * .8); gRo += .16 + st * -.35; } else gRo += st * -.3; } }` : ''}
          bool stahl = vRM.y > .6, gummi = vRM.x > .87, lack = vRM.x < .30 && vRM.y < .1; float W = ${wear.toFixed(2)} * fd;
          if (lack) { diffuseColor.rgb *= mix(1., la * (.55 + .45 * lb), .85 * W); float ab = smoothstep(.74, .52, la) * W; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .43, .44), ab * .85); gMe = ab * .7; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .15, .07), rost * .8 * W); gRo += (1. - lb) * .7 * W + fleck * .25 * W + .02; }
          else if (stahl) { float k = texture2D(uGr, q * vec2(.9, 9.) + 3.1).g / .52; diffuseColor.rgb *= mix(1., (.62 + .38 * k) * la, .9 * W); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .18, .09), rost * .75 * W); gRo += (lb - 1.) * -.9 * W + rost * .4 * W + (k - 1.) * .3 * W; gMe = -rost * .7 * W; }
          else if (gummi) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .34, .36), clamp((lb - .92) * 1.6, 0., .35) * W); }
          else if (vRM.x > .79 && vRM.x < .83) { float hz = (texture2D(uHz, vec2(vGP.y * .9 + vGP.x * .31, (n.x > n.z ? vGP.z : vGP.x) * 2.6 + vGP.y * .02)).r - .42) * uHk; float rl = n.y > .9 ? 0. : smoothstep(.55, .85, texture2D(uGr, vec2(q.x * 5., q.y * .35)).g / .52 - .35); diffuseColor.rgb *= clamp(1. + hz * 2.4, .35, 1.5) * (.82 + .18 * la); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4, .4, .2))) * vec3(1.05, 1., .95), .38 * lb); }
          else { diffuseColor.rgb *= mix(1., la * lb, .6 * W); }
          ${spritz ? `{ float h = smoothstep(${spritz.toFixed(2)}, ${(spritz * .25).toFixed(2)}, vGP.y + (lb - 1.) * .9 + (la - 1.) * 1.4); float e = smoothstep(.45, .75, h * (.55 + lb * .45)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), e * .78 * uGk); gRo += e * .5; gMe -= e; }` : ''}
          ${schnee ? `{ float o = smoothstep(${(1.02 - schnee * .42).toFixed(2)}, ${(1.12 - schnee * .42).toFixed(2)}, vUp + (la - 1.) * .8 * uGk + (lb - 1.) * .5 * uGk); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, .98), o); gRo += o * .7; gMe -= o; }` : ''} }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vRM.x + gRo, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(vRM.y + gMe, 0., 1.);');
    });
    G.mat.shiny = mat(.45, 0, 0); G.mat.anlage = mat(1, .8, 0); G.mat.auto = mat(.35, .06, .20); G.mat.bahn = mat(.25, .10, 0); G.mat.fahr = mat(.8, .35, .95); G.mat.klein = mat(.55, .16, .17); G.mat.haenger = mat(.55, .025, 0, true); /* alle Anhänger */
    G.mat.glass = G.share(new THREE.MeshStandardMaterial({ color: 0x16242e, roughness: .04, metalness: .1, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }));
    // Umgebung für Spiegelungen: Himmel oben, helle Berge am Horizont, Schnee unten
    if (G.mini) return; const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); float a = atan(n.z, n.x); float ridge = .10 + .07 * sin(a * 5.) + .05 * sin(a * 11. + 1.); vec3 c = mix(vec3(.62, .78, .95), vec3(.10, .26, .60), smoothstep(.05, .8, n.y)); c = mix(c, vec3(.55, .62, .72), step(n.y, ridge) * step(0., n.y)); c = mix(c, vec3(.78, .82, .90), step(n.y, 0.)); c += vec3(9., 8., 6.5) * smoothstep(.985, .997, dot(n, normalize(vec3(.5, .55, .67)))); gl_FragColor = vec4(c, 1.); }` })));
    const pm = new THREE.PMREMGenerator(ren); G.scene.environment = pm.fromScene(sc, .015).texture; pm.dispose();
  };
}
