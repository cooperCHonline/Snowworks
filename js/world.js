// Landschaft: Gelände, Himmel, Tageslicht, Wetter, Wald, Dorf
{
  const CX = 0, CZ = -240, NEAR = 400, NZ = 601, ZN = -1040, ZS = 160; // feines Gelände: 401 x 601 Punkte zu 2 m, x ±400, z von ZN bis ZS. Der Teil nördlich von -640 gehört zum hohen Gipfel
  let far, near;
  const bil = (a, n, cell, x, z) => {
    const u = G.clamp((x - CX) / cell + (n - 1) / 2, 0, n - 1.001), w = G.clamp((z - CZ) / cell + (n - 1) / 2, 0, n - 1.001);
    const i = u | 0, j = w | 0, f = u - i, g = w - j, k = j * n + i;
    return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g;
  };
  const nah = (a, x, z) => { const u = G.clamp((x - CX) / 2 + 200, 0, 399.999), w = G.clamp((z - ZN) / 2, 0, NZ - 1.001), i = u | 0, j = w | 0, f = u - i, g = w - j, k = j * 401 + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + 401] * (1 - f) + a[k + 402] * f) * g; };
  G.ground = (x, z) => Math.abs(x - CX) < NEAR && z > ZN && z < ZS ? nah(near, x, z) : bil(far, 641, 16, x, z);
  G.height = (x, z) => G.snow.park ? G.park.hoch(x, z, G.ground(x, z)) : G.ground(x, z); // mit Schanzen
  G.normal = (x, z, out, e = 1.2) => out.set(G.height(x - e, z) - G.height(x + e, z), 2 * e, G.height(x, z - e) - G.height(x, z + e)).normalize();

  // --- gemeinsame Werte für alle Materialien (Nebel, Sonne, Zeit)
  const U = G.U = { uApern: { value: 0 },
    uSunDir: { value: null }, uFogSun: { value: null }, uTime: { value: 0 }, uNight: { value: 0 }, uFogH: { value: 0 }, uBlink: { value: null }, // Blinklicht: Ort und Stärke
    uZen: { value: null }, uHor: { value: null }, uCloud: { value: 0 }, uSunVis: { value: 1 }, uSunCol: { value: null }, uPanoW: { value: null }, uPanoK: { value: null }
  };

  // Lichtkreise der Lampen am Boden: ein kleines Bild von oben (lampen.js), das nur in der Nacht gelesen wird. Für Schnee, Strassen und Schneemaden
  U.uLi = { value: null }; U.uLb = { value: null };
  G.kreisU = s => { s.uniforms.uLi = U.uLi; s.uniforms.uLb = U.uLb; s.uniforms.uNight = U.uNight; s.fragmentShader = 'uniform sampler2D uLi; uniform vec4 uLb; uniform float uNight;\n' + s.fragmentShader.replace('#include <fog_fragment>', `if (uNight > .02) { vec2 lq = ((cameraPosition + vFogW).xz - uLb.xy) * uLb.zw; if (lq.x > 0. && lq.y > 0. && lq.x < 1. && lq.y < 1.) { float lk = texture2D(uLi, lq).r * uNight, lh = dot(gl_FragColor.rgb, vec3(.3, .5, .2)); gl_FragColor.rgb = 1. - (1. - gl_FragColor.rgb) * (1. - vec3(.92, .60, .27) * lk * (.20 + min(lh, .6) * 1.9)${s.fragmentShader.includes('snBar') ? ' * snBar' : ''}); } }
          #include <fog_fragment>`); };
  G.initMaterials = () => {
    { const e = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); e.needsUpdate = true; U.uLi.value = e; U.uLb.value = new THREE.Vector4(1e6, 1e6, 1, 1); }
    U.uSunDir.value = new THREE.Vector3(0, 1, 0); U.uBlink.value = new THREE.Vector4(0, 0, 0, 0); U.uFogSun.value = new THREE.Color(); U.uZen.value = new THREE.Color(); U.uHor.value = new THREE.Color(); U.uSunCol.value = new THREE.Color(); U.uPanoW.value = new THREE.Vector3(1, 0, 0); U.uPanoK.value = new THREE.Vector3(0, 0, 0);
    { const e = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); e.needsUpdate = true; for (const k of ['holz', 'asphalt']) { G[k] = { value: e }; G[k + 'K'] = { value: 0 }; } }
    const C = THREE.ShaderChunk;
    // Farbstimmung ohne eigenen Durchgang (die hohe Grafik macht das in fx.js): etwas mehr Farbe und Kontrast, helle Töne warm
    if (G.low) C.colorspace_fragment += `
      #ifdef TONE_MAPPING
      { vec3 c = clamp(gl_FragColor.rgb, 0., 1.); float l = dot(c, vec3(.30, .58, .12)); c = max(mix(vec3(l), c, mix(mix(1.22, .93, smoothstep(.22, .62, c.r - c.b)), .86, clamp((c.b - c.r) * 5., 0., 1.))), 0.); // Blau nicht verstärken, sonst werden Schatten und Nacht violett
        c = mix(c, c * c * (3. - 2. * c), .27); gl_FragColor.rgb = c * mix(vec3(1.), vec3(1.015, 1.004, .985), smoothstep(.2, .75, l)); }
      #endif`;
    C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
    C.fog_vertex = '#ifdef USE_FOG\nvFogW = mvPosition.xyz * mat3(viewMatrix);\n#endif';
    C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFogW; uniform vec3 fogColor; uniform float fogDensity; uniform vec3 uSunDir; uniform vec3 uFogSun; uniform float uFogH; uniform vec4 uBlink;\n#endif';
    C.fog_fragment = `#ifdef USE_FOG
      if (uBlink.w > .01) {                                             // oranger Widerschein des Blinklichts
        float bD = length(cameraPosition + vFogW - uBlink.xyz), bK = min(uBlink.w, 1.) * smoothstep(6.2, 1.3, bD) * mix(.30, .66, smoothstep(.9, 1.7, bD)), bH = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1., .47, .07) * (.02 + min(bH, 1.) * 1.15 * max(uBlink.w, 1.)), bK);
      }
      float fD = length(vFogW); vec3 fV = vFogW / max(fD, .001);
      float fY = cameraPosition.y + vFogW.y * .5;                       // Dunst liegt im Tal dichter
      float fA = 1. - exp(-fD * fogDensity * (1. + uFogH * exp(-(fY + 80.) * .012)));
      vec3 fC = mix(fogColor, uFogSun, pow(max(dot(fV, uSunDir), 0.), 6.) * .75);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fC, fA);
    #endif`;
    const share = (m, extra) => { if (G.mini) m.forceSinglePass = true;
      m.onBeforeCompile = s => { s.uniforms.uSunDir = U.uSunDir; s.uniforms.uFogSun = U.uFogSun; s.uniforms.uFogH = U.uFogH; s.uniforms.uBlink = U.uBlink; if (extra) extra(s); if (m.glanz) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += irradiance * RECIPROCAL_PI * (.030 + .20 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 4.));\n#include <opaque_fragment>'); }; // Mini: ein Hauch Himmel auf Lack und Metall
      m.customProgramCacheKey = !G.mini ? () => m.uuid : !extra ? () => m.glanz ? 'gleichG' : 'gleich' : () => G.miniKey(m, extra) + (m.glanz ? 'G' : ''); return m;
    };
    G.share = share;
    G.mat = {
      solid: share(new THREE.MeshLambertMaterial({ vertexColors: true })),
      snow: share(new THREE.MeshLambertMaterial({ color: 0xf4f7fd })),
      glow: share(new THREE.MeshBasicMaterial({ vertexColors: true }), s => {
        s.uniforms.uNight = U.uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(.16,.21,.27), diffuseColor.rgb * 1.5, uNight);');
      }),
      metal: share(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0 }))
    };
  };

  // --- Rauschtextur für Schneestruktur: rg = Neigung, b = Höhe, a = feines Korn
  const noiseTex = () => {
    const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), r = G.rng(5), T = Float32Array.from({ length: n }, (_, i) => Math.sin(i / n * Math.PI * 2));
    for (const [k0, k1, amp, cnt] of [[3, 7, 1, 16], [8, 16, .62, 22], [18, 34, .34, 26], [36, 60, .17, 26]]) for (let q = 0; q < cnt; q++) { // Wellen in alle Richtungen, kachelbar
      const an = r() * 6.283, l = k0 + r() * (k1 - k0), kx = Math.round(Math.cos(an) * l), ky = Math.round(Math.sin(an) * l), ph = r() * n | 0, am = amp / Math.sqrt(cnt);
      for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) h[k] += am * T[(kx * x + ky * y + ph + n * 256) & 255];
    }
    for (let k = 0; k < n * n; k++) h[k] = Math.tanh(h[k] * 1.25) * .75 + .25 * Math.abs(h[k]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = y * n + x, gx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], gy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
      d[k * 4] = G.clamp(128 + gx * 420, 0, 255); d[k * 4 + 1] = G.clamp(128 + gy * 420, 0, 255); d[k * 4 + 2] = G.clamp(112 + h[k] * 62, 0, 255); d[k * 4 + 3] = r() * 255;
    }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };

  const terrain = scene => {
    const nt = G.noiseTex = noiseTex(), st = G.snow;
    // Höhen und Neigung für die Grafikkarte
    const hd = new Float32Array(401 * NZ * 4), hv = new THREE.Vector3(); for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < 401; i++, k++) { G.normal((i - 200) * 2 + CX, j * 2 + ZN, hv, 2); hd[k * 4] = near[k]; hd[k * 4 + 1] = hv.x; hd[k * 4 + 2] = hv.y; hd[k * 4 + 3] = hv.z; }
    const hT = new THREE.DataTexture(hd, 401, NZ, THREE.RGBAFormat, THREE.FloatType); hT.minFilter = hT.magFilter = THREE.NearestFilter; hT.needsUpdate = true;
    // Mulden und Kuppen: Höhe gegen den Durchschnitt der Umgebung (klein und gross), einmal beim Laden gerechnet
    const muld = (() => { const W = 401, d = new Uint8Array(W * NZ * 2), a = new Float32Array(W * NZ), weich = R => { const t = new Float32Array(W * NZ), o = new Float32Array(W * NZ), n = 2 * R + 1; for (let j = 0; j < NZ; j++) { let q = 0; for (let i = -R; i <= R; i++) q += near[j * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i++) { t[j * W + i] = q / n; q += near[j * W + Math.min(W - 1, i + R + 1)] - near[j * W + Math.max(0, i - R)]; } } for (let i = 0; i < W; i++) { let q = 0; for (let j = -R; j <= R; j++) q += t[Math.min(NZ - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < NZ; j++) { o[j * W + i] = q / n; q += t[Math.min(NZ - 1, j + R + 1) * W + i] - t[Math.max(0, j - R) * W + i]; } } return o; };
      for (const [R, k] of [[4, .55], [13, .16]]) { const b = weich(R); for (let i = 0; i < a.length; i++) a[i] += G.clamp((near[i] - b[i]) * k, -1, 1); } for (let i = 0; i < a.length; i++) d[i * 2] = 128 + G.clamp(a[i], -1, 1) * 127; const t = new THREE.DataTexture(d, W, NZ, THREE.RGFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
      // Zweiter Kanal: weiche Schatten unter Bäumen und Häusern, neu gemalt, wenn etwas gebaut wird
      G.bodenSchatten = () => { for (let i = 1; i < d.length; i += 2) d[i] = 0; const setz = (x, z, R, w) => { const u = (x - CX + 400) / 2, v = (z - ZN) / 2, n = Math.ceil(R / 2 + 1); for (let j = Math.max(0, Math.floor(v) - n); j <= Math.min(NZ - 1, v + n); j++) for (let i = Math.max(0, Math.floor(u) - n); i <= Math.min(W - 1, u + n); i++) { const q = w(((i - u) * 2), ((j - v) * 2)), k = (j * W + i) * 2 + 1; if (q > 0 && q * 255 > d[k]) d[k] = q * 255; } };
        for (const [x, z, r] of G.trees) { const R = 2.2 + r * 4.4; setz(x, z, R, (a, b) => { const l = Math.hypot(a, b) / R; return l < 1 ? (1 - l * l) * Math.min(1, .45 + r) : 0; }); }
        for (const b of G.colliders) if (b.hw > 1.2 && b.hd > 1.2) setz(b.x, b.z, Math.hypot(b.hw, b.hd) + 2.4, (x, z) => { const p = Math.abs(x * b.c - z * b.s) - b.hw, q = Math.abs(x * b.s + z * b.c) - b.hd, e = Math.hypot(Math.max(0, p), Math.max(0, q)); return 1 - e / 2.4; }); t.needsUpdate = true; };
      return t; })();
    // Tiefschnee: Höhe über dem festen Boden, aus der Schneekarte (Kanal A) und leichten Wellen
    const PH = G.mini ? 28 : G.low ? 40 : 60, DP = G.snow.deep.toFixed(3), PC = G.patchPos = { value: new THREE.Vector2(0, 0) }, FE = G.snow.fein, snowFn = `
      uniform sampler2D uFr; uniform vec4 uFw; uniform vec3 uPf;
      float snS(vec2 p){ if (uFw.w < .5) return .5; vec2 q = (p - uFw.xy) / uFw.z; if (any(lessThan(q, vec2(.001))) || any(greaterThan(q, vec2(.999)))) return .5; return (texture2D(uFr, q).r * 255. - 128.) / 254.; } // Abstand zur Schnittkante, innen negativ
      float snK(float d, float s, float w){ return mix(min(d, ${FE.BO}), d, smoothstep(-w, w, s)); }
      float snF(vec2 p){ vec2 q = (p - uSt.xy) / uSt.zw, b = smoothstep(vec2(0.), vec2(.012), q) * smoothstep(vec2(0.), vec2(.012), 1. - q); vec2 o = vec2(.32) / uSt.zw; float a = (texture2D(uState, q + o).a + texture2D(uState, q - o).a + texture2D(uState, q + vec2(o.x, -o.y)).a + texture2D(uState, q + vec2(-o.x, o.y)).a) * .25; return mix(1., a, b.x * b.y); }
      float snB(vec2 p){ vec2 q = (p - uSt.xy) / uSt.zw; return any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 0. : texture2D(uState, q).b * ${G.snow.parkH.toFixed(2)}; }
      float snQ(vec2 p){ vec2 q = (p - uSt.xy) / uSt.zw; return (any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 1. * ${DP} : dot(texture2D(uState, q).ba, vec2(${G.snow.parkH.toFixed(2)}, ${DP}))); }
      float snM(vec2 p){ return snK(snQ(p), snS(p), .02); }
      float snD(vec2 p){ float f = snF(p); vec2 e = 1. - smoothstep(vec2(370.), vec2(396.), abs(p - vec2(${CX}., ${(ZN + ZS) / 2}.)) - vec2(0., ${(ZS - ZN) / 2 - NEAR}.)); return f * (${DP} + ((texture2D(uN, p * .021).b - .44) * .55 + (texture2D(uN, p * .083).b - .44) * .16) * f * smoothstep(8., -14., p.y)) * e.x * e.y; }`;
    // Nahbereich in 8 x 8 Kacheln, um die Kamera herum ein feines Netz mit 0,5 m
    const step = G.low ? 2 : 1, per = 50, mk = fine => G.share(new THREE.MeshLambertMaterial({ color: 0xffffff }), s => {
      s.uniforms.uN = { value: nt }; s.uniforms.uState = { value: st.tex }; s.uniforms.uLT = { value: st.ltTex }; s.uniforms.uSt = { value: new THREE.Vector4(st.x0, st.z0, st.w, st.h) }; s.uniforms.uSunCol = U.uSunCol; s.uniforms.uTime = U.uTime; s.uniforms.uApern = U.uApern; s.uniforms.uPc = PC; s.uniforms.uFr = FE.uFr; s.uniforms.uFw = FE.uFw; s.uniforms.uPf = FE.uPf; s.uniforms.uHT = { value: hT }; s.uniforms.uMu = { value: muld };
      s.vertexShader = (fine === 2 ? 'varying float vHG;' : '') + 'varying vec3 vWP; uniform sampler2D uN, uState; uniform vec4 uSt; uniform vec2 uPc; uniform highp sampler2D uHT;' + snowFn + `
        vec4 hAt(vec2 p){ vec2 g = clamp((p - vec2(${CX - 400}., ${ZN}.)) * .5, vec2(0.), vec2(399.99, ${NZ - 2}.99)), f = fract(g); ivec2 i = ivec2(g); return mix(mix(texelFetch(uHT, i, 0), texelFetch(uHT, i + ivec2(1, 0), 0), f.x), mix(texelFetch(uHT, i + ivec2(0, 1), 0), texelFetch(uHT, i + ivec2(1, 1), 0), f.x), f.y); }\n` + s.vertexShader
        .replace('#include <beginnormal_vertex>', fine === 2 ? 'vec4 hN = hAt(position.xz + uPf.xy); vec3 objectNormal = normalize(hN.yzw);' : fine ? 'vec4 hN = hAt(position.xz + uPc); vec3 objectNormal = normalize(hN.yzw);' : '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', fine === 2 ? `vec3 transformed; { vec2 p = position.xz + uPf.xy; float hh = ${FE.H.toFixed(3)}, s = snS(p); vec2 ap = abs(position.xz);
              if (max(ap.x, ap.y) > ${FE.R.toFixed(2)} - .01) { // Rand: genau auf der groben Kante
                vec2 a = p, b = p; float t; if (ap.x > ap.y) { a.y = floor(p.y * 2. + .001) * .5; b.y = a.y + .5; t = (p.y - a.y) * 2.; } else { a.x = floor(p.x * 2. + .001) * .5; b.x = a.x + .5; t = (p.x - a.x) * 2.; } transformed = vec3(p.x, mix(hAt(a).x + snK(snD(a), snS(a), .22) + snB(a), hAt(b).x + snK(snD(b), snS(b), .22) + snB(b), t), p.y); }
              else { if (abs(s) < hh * 1.46) { vec2 e = vec2(${(FE.C * .9).toFixed(3)}, 0.), g = vec2(snS(p + e) - snS(p - e), snS(p + e.yx) - snS(p - e.yx)); float l = length(g); if (l > e.x * .5) p -= g / l * s; } // Punkte an die Schnittkante ziehen: senkrechte Wand, gerade Linie
                float d = snD(p); transformed = vec3(p.x, hAt(p).x + (s < 0. ? min(d, ${FE.BO}) : d) + snB(p), p.y); vHG = transformed.y - hAt(p).x; } } vWP = transformed;`
          : fine ? 'vec3 transformed = vec3(position.x + uPc.x, hN.x, position.z + uPc.y); transformed.y += snK(snD(transformed.xz), snS(transformed.xz), .22) + snB(transformed.xz); vWP = transformed;'
          : `vec3 transformed = position; { float o = ${step * 1.1}; vec2 q = position.xz; transformed.y += min(min(snD(q), snD(q + vec2(o, 0.))), min(snD(q - vec2(o, 0.)), min(snD(q + vec2(0., o)), snD(q - vec2(0., o))))) + snB(q); } vWP = transformed;`);
      s.fragmentShader = (fine === 2 ? 'varying float vHG;' : '') + 'varying vec3 vWP; uniform float uApern; uniform sampler2D uN, uState, uLT, uMu; uniform vec4 uSt; uniform vec3 uSunCol; uniform vec2 uPc;' + snowFn + `\nvec2 snQr(vec2 p){ vec2 q = (p - uSt.xy) / uSt.zw; if (any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.)))) return vec2(${DP}, 0.); vec4 t = texture2D(uState, q); return vec2(dot(t.ba, vec2(${G.snow.parkH.toFixed(2)}, ${DP})), t.r); }\nvec3 snDn; float snSp;\n` + s.fragmentShader
        .replace('#include <map_fragment>', `${fine === 1 ? `if (uPf.z > .5 && all(lessThan(abs(vWP.xz - uPf.xy), vec2(${FE.R.toFixed(2)})))) discard;` : fine ? '' : `if (all(lessThan(abs(vWP.xz - uPc), vec2(${PH - 2}.)))) discard;`}
          vec2 sp = vWP.xz, suv = (sp - uSt.xy) / uSt.zw;
          vec2 sb = smoothstep(vec2(0.), vec2(.01), suv) * smoothstep(vec2(0.), vec2(.01), 1. - suv); float sin_ = sb.x * sb.y;
          vec4 S = texture2D(uState, suv); float Q = S.r * sin_, fresh = mix(1., S.a, sin_), chop = (1. - Q) * (1. - fresh);
          vec2 tp = suv * vec2(${st.W}., ${st.H}.) - .5, tf = fract(tp); ivec2 tb = clamp(ivec2(floor(tp)), ivec2(0), ivec2(${st.W - 2}, ${st.H - 2})); // Rillenabstand läuft alle 5,1 m um: vor dem Mischen angleichen
          vec4 gg = vec4(texelFetch(uState, tb, 0).g, texelFetch(uState, tb + ivec2(1, 0), 0).g, texelFetch(uState, tb + ivec2(0, 1), 0).g, texelFetch(uState, tb + ivec2(1, 1), 0).g) * 6.0236; gg.yzw += 5.1 * floor((gg.x - gg.yzw) / 5.1 + .5); float u0 = mix(mix(gg.x, gg.y, tf.x), mix(gg.z, gg.w, tf.x), tf.y);
          vec2 pd = vec2(mix(gg.y - gg.x, gg.w - gg.z, tf.y), mix(gg.z - gg.x, gg.w - gg.y, tf.x)) * 2.; float pl = length(pd), okp = step(.6, pl) * (1. - step(1.5, pl)); pd /= max(pl, .001);
          vec4 n1 = texture2D(uN, sp * .085), n2 = texture2D(uN, sp * .023 + .37), n3 = texture2D(uN, sp * .6);
          vec3 toC = cameraPosition - vWP; float cd = length(toC);
          float u = u0 / .17, fw = max(length(vec2(dFdx(sp.x), dFdy(sp.x)) * pd.x + vec2(dFdx(sp.y), dFdy(sp.y)) * pd.y) / .17, .001), gr = okp * (1. - smoothstep(.25, .7, fw)) * smoothstep(.35, .8, Q);
          float wv = sin(u * 6.2832);
          snDn = vec3(0.);
          float flt = smoothstep(4., -10., vWP.z) * .55 + .45; snDn.xz += ((n1.xy - .5) * 1.15 + (n3.xy - .5) * .6) * chop * flt;
          snDn.xz += (n2.xy - .5) * fresh * .45 + (n1.xy - .5) * fresh * .12;
          snDn.xz += pd * cos(u * 6.2832) * .5 * gr;
          vec2 qL = snQr(sp - vec2(.55, 0.)), qR = snQr(sp + vec2(.55, 0.)), qU = snQr(sp - vec2(0., .55)), qV = snQr(sp + vec2(0., .55)); float d0 = snQ(sp), dL = qL.x, dR = qR.x, dU = qU.x, dV = qV.x; // Neigung und Schatten der Schneewände
          snDn.xz -= clamp(vec2(dR - dL, dV - dU) / 1.1, -1.6, 1.6); float ks = snS(sp), kF = 1. - smoothstep(-.012, .012, ks); if (uFw.w > .5) { snDn.xz *= 1. - kF; d0 = snM(sp); dL = snM(sp - vec2(.4, 0.)); dR = snM(sp + vec2(.4, 0.)); dU = snM(sp - vec2(0., .4)); dV = snM(sp + vec2(0., .4)); } float pit = clamp((dL + dR + dU + dV) * .25 - d0, 0., .4), wsh = 0.;
          { vec2 sd = uSunDir.xz / max(length(uSunDir.xz), .01); float sl = max(uSunDir.y, .12) / max(length(uSunDir.xz), .05); for (int i = 1; i <= ${G.low ? 2 : 3}; i++) { float t = float(i) * ${G.low ? '.75' : '.6'}; wsh = max(wsh, smoothstep(.02, .34, snQ(sp + sd * t) - d0 - sl * t)); } if (uPf.z > .5 && kF > .01) { wsh = 0.; for (int i = 1; i <= ${G.low ? 6 : 14}; i++) { float t = float(i) * ${G.low ? '.24' : '.11'}; wsh = max(wsh, smoothstep(.0, .05, snM(sp + sd * t) - d0 - sl * t)); } } }
          vec3 alb = vec3(.905, .93, .975);
          alb *= 1. - chop * (.17 - .22 * n1.b) - chop * .05;
          alb *= 1. + gr * wv * .06 + Q * .03 - (1. - okp) * Q * .05;
          alb = mix(alb, vec3(.95, .965, 1.), fresh * .6);
          { vec2 lt = texture2D(uLT, suv).rg; float lp = smoothstep(.55, .85, lt.r) * sin_ * (1. - smoothstep(.2, .5, S.a)); if (lp > .01) { // Liftspur: sauber gepresster Schnee ohne Farbe, zwei Skirillen und ein kleiner Schneerand
              float b = (lt.g - .5) * 2.833, ab = abs(b), rl = smoothstep(.115, .05, abs(ab - .24)), rd = smoothstep(.66, .80, ab) * (1. - smoothstep(.90, 1.02, ab)), sch = smoothstep(.60, .70, ab) * (1. - smoothstep(.70, .80, ab));
              alb = mix(alb, vec3(.93, .95, .985), lp * .8); alb *= 1. - lp * (rl * .30 + sch * .30); alb = mix(alb, vec3(1.02), lp * rd * .9); } }
          if (kF > .01) { // Boden der Schneise: hart geschürft, feine Riefen längs, Kufenspuren aussen, ein paar Krümel
            float q = texture2D(uFr, (sp - uFw.xy) / uFw.z).g * 2.13 - 1.07, aq = abs(q), fd = 1. - smoothstep(9., 26., cd); vec3 bo = vec3(.875, .905, .95) * (.96 + .08 * n1.b); bo *= 1. - (.035 * sin(q * 46.) + .02 * sin(q * 117. + 1.)) * fd; bo *= 1. - .16 * smoothstep(.07, .02, abs(aq - .90)) - .07 * smoothstep(.16, .06, abs(aq - .52)) * (.6 + .8 * n3.b); bo = mix(bo, vec3(1.), smoothstep(.60, .72, texture2D(uN, sp * 1.9).b) * .55 * fd); alb = mix(alb, bo, kF); }
          float sun = smoothstep(.03, .26, uSunDir.y) * clamp(dot(uSunCol, vec3(.33)) * 1.6, 0., 1.); wsh *= sun; // ohne Sonne kein Schatten der Schneewände
          snDn *= mix(.42, 1., max(sun, kF)); // bei tiefer Sonne würde jede kleine Welle fleckig
          alb *= 1. - pit * mix(.22, .40, sun); alb = mix(alb, alb * vec3(.68, .77, .91), wsh * .70);
          if (uApern > 0.) { // erster Tag: dünner Schnee, dazwischen schaut die Wiese heraus
            float ap = smoothstep(.435, .625, n2.b * .32 + n1.b * .26 + n3.b * .12 + texture2D(uN, sp * .0067 + .2).b * .30) * (1. - Q * .92) * (1. - smoothstep(60., 190., vWP.y)) * uApern; ap *= (1. - smoothstep(.55, .85, texture2D(uLT, suv).r) * sin_) * (1. - smoothstep(.16, .34, S.a * sin_));
            if (ap > .01) { vec4 gb = bodenHol(0., sp, n2.b); float fr = bodenFrei(gb.a, ap, cd); vec3 gc = mix(vec3(.20, .17, .10), gb.rgb * (.95 + .5 * n1.b), uGd); gc = mix(vec3(dot(gc, vec3(.35, .5, .15))), gc, .60) * mix(vec3(1.12, .96, .90), vec3(1.02, 1.02, .88), smoothstep(.34, .56, n2.b)) * (1. - wsh * .3); // dürres Gras, hier brauner, dort grüner
              // siehe boden.js
              alb = mix(alb, gc, fr); snDn *= 1. - fr * .7; snBar = mix(vec3(1.), clamp(gc * 2.6, .10, 1.), fr); } }
          if (vWP.y > 88. && vWP.z < -285.) { // Felswände der Hörner: Schichten, Risse, Schnee bleibt auf den Bändern liegen
            vec3 fn = normalize(vNormal * mat3(viewMatrix)); vec4 f0 = texture2D(uN, sp * .0135 + .2);
            float fk = smoothstep(.75, .67, fn.y + (n2.b - .45) * .38 + (f0.b - .45) * .30 + (n1.b - .45) * .16) * (1. - Q) * smoothstep(-290., -330., vWP.z);
            if (fk > .001) { // gleiche Farben wie die Felsbrocken in natur.js, von zwei Seiten aufgelegt
              vec2 fw = pow(abs(fn.xz) + .001, vec2(3.)); fw /= fw.x + fw.y; vec3 fp = vWP; fp.y += sin(fp.x * .13 + fp.z * .11) * 1.6; fp.y *= 1.9;
              #define FW(k) (texture2D(uN, fp.zy * k) * fw.x + texture2D(uN, fp.xy * k) * fw.y)
              vec4 f1 = FW(.017), f2 = FW(.061), f3 = FW(.23); float ft = f1.b * .50 + f2.b * .42 + f3.b * .30 - .12;
              vec3 fc = mix(vec3(.115, .110, .116), vec3(.345, .330, .318), smoothstep(.18, .80, ft)); fc = mix(fc, vec3(.275, .215, .165), smoothstep(.48, .70, f0.b) * .45); fc *= .80 + .42 * f3.b; fc *= 1. - .38 * (1. - smoothstep(0., .05, abs(f2.b - .455))) - .34 * (1. - smoothstep(0., .04, abs(f1.b - .47)));
              fc = mix(fc, alb, smoothstep(.56, .68, fn.y * .55 + (f1.b - .45) * .55 + (f2.b - .45) * .55 + .22) * .9); alb = mix(alb, fc, fk);
              snDn = mix(snDn, vec3((f2.x - .5) * 1.1 + (f3.x - .5) * .7 + (f1.x - .5) * .8, (f2.y - .5) * .5, (f2.y - .5) * 1.1 + (f3.y - .5) * .7 + (f1.y - .5) * .8), fk); } }
          diffuseColor.rgb = alb;
          float g1 = texture2D(uN, sp * 1.7).a, g2 = texture2D(uN, sp * 1.31 + toC.xy * .09).a;
          ${fine === 2 ? `vec3 wn = normalize(cross(dFdx(vWP), dFdy(vWP))); if (dot(wn, toC) < 0.) wn = -wn; float wand = smoothstep(.60, .30, abs(wn.y)); if (wand > .001) { // Schnittwand: Schichten vom Schneefall, unten bläulich, Fräszähne
            float hw = clamp(vHG / max(snQ(sp), .15), 0., 1.), ly = vWP.y * 21. + n1.b * 2.2; vec3 wc = mix(vec3(.60, .71, .89), vec3(.93, .955, .99), .15 + .85 * hw); vec2 wp = vec2((sp.x + sp.y) * .9, vWP.y * 1.6); float wk = texture2D(uN, wp * 1.7).b, wg = texture2D(uN, wp * .45 + .3).b; wc *= 1. + .06 * sin(ly) + .035 * sin(ly * 2.7 + 1.) + (wk - .44) * .34 + (wg - .44) * .30; wn = normalize(wn + vec3(0., 1., 0.) * (cos(ly) * .10 + (texture2D(uN, wp * 1.7).g - .5) * .8) + vec3(-wn.z, 0., wn.x) * (texture2D(uN, wp * 1.7).r - .5) * .9); diffuseColor.rgb = mix(diffuseColor.rgb, wc, wand); }` : ''}
          snSp = step(.965, g1) * step(.8, g2) * (1. - smoothstep(14., 40., cd));`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - mat3(viewMatrix) * snDn * -1.);' + (fine === 2 ? 'if (wand > .001) normal = normalize(mix(normal, mat3(viewMatrix) * wn, wand));' : ''))
        .replace('#include <opaque_fragment>', 'outgoingLight += uSunCol * snSp * .8 * step(.12, dot(directLight.color, vec3(.33)));\n#include <opaque_fragment>')
        .replace('#include <fog_fragment>', `{ // Relief: Hänge zur Sonne warm und hell, abgewandte und Mulden kühl und dunkler. Nach der Belichtung, die sonst alles Helle gleich weiss macht
            vec3 sD = normalize(mat3(viewMatrix) * uSunDir); // nur die grossen Formen: Rillen, Spuren und Körnung zählen kaum, sonst wird der Schnee streifig
            float sH = mix(dot(normalize(vNormal), sD), dot(normal, sD), .20), sW = clamp(dot(uSunCol, vec3(.33)) * 1.3, 0., 1.) * mix(.45, 1., smoothstep(.04, .30, uSunDir.y)), sM; vec2 mP = vec2(${CX - 401}., ${ZN - 1}.), mQ = vec2(802., ${NZ * 2}.), mV = texture2D(uMu, (vWP.xz - mP) / mQ).rg; sM = mV.r * 2. - 1.;
            { float sL = length(uSunDir.xz), sg = mV.g * .72; vec2 sd = uSunDir.xz / max(sL, .01) * min(sL / max(uSunDir.y, .10) * 2.6, 6.5); // in der Ferne, wo die echten Schatten aufhören, werfen Bäume und Häuser einen weichen
              float sf = smoothstep(${G.mini ? '24., 36.' : G.low ? '36., 50.' : '66., 90.'}, cd) * sW; if (sf > .01) sg = max(sg, max(texture2D(uMu, (vWP.xz + sd - mP) / mQ).g, texture2D(uMu, (vWP.xz + sd * 2. - mP) / mQ).g * .85) * sf * 1.1); gl_FragColor.rgb *= mix(vec3(1.), vec3(.60, .70, .86), min(sg, 1.)); }
            float sT = clamp((sH - mix(uSunDir.y, .85, .36)) * 1.05 + sM * .6, -1., 1.); vec3 sN = vec3(.965, .977, .99);
            gl_FragColor.rgb *= mix(vec3(1.), sT < 0. ? mix(sN, vec3(.735, .82, .93), min(1., -sT * 1.25)) : mix(sN, vec3(1.075, 1.045, .99), sT), sW); }
          { // Trübes Licht (Wolken, Schneefall, Nebel, Dämmerung): ohne Sonne wirft die Rille keinen Schatten. Darum bekommt die präparierte Piste eigene Tiefe: bläuliche Rillentäler, in der Ferne ein ruhiges Band, dazu ein klarer Rand
            float fl = (1. - smoothstep(.45, 1., sun)) * (1. - kF); if (fl > .01) { // Rand weich über die Kästchen der Schneekarte ziehen, sonst sieht man Treppen. Die Nachbarwerte sind oben schon geholt
              float Qw = (Q * 2. + (qL.y + qR.y + qU.y + qV.y) * sin_) / 6. + (n3.b - .45) * .10;
              float gQ = smoothstep(.22, .72, Qw), rt = mix(.5, .5 - .5 * wv, okp * (1. - smoothstep(.25, .7, fw)) * mix(.34, 1., smoothstep(4., 17., cd))) - .5 * uNight /* ganz nah feiner, sonst wird es ein Zebra */, rand = smoothstep(.10, .34, Qw) * (1. - smoothstep(.40, .74, Qw));
              gl_FragColor.rgb *= mix(vec3(1.), vec3(.775, .825, .89), fl * (gQ * rt * .92 + rand * .30)); } }
          float kW = clamp(dot(uSunCol, vec3(.33)) * 1.3, 0., 1.); if (cd < 15. && kW > .35) { // Glitzern: einzelne Kristalle blitzen auf, je nach Blickwinkel. Nur nah und in der Sonne
            vec2 kg = vWP.xz * 21., kz = floor(kg), kf = fract(kg) - .5; vec3 kh = fract(mod(kz, 521.).xyx * vec3(.1031, .1030, .0973)); kh += dot(kh, kh.yxz + 33.33); kh = fract((kh.xxy + kh.yzz) * kh.zyx); vec3 kv = toC / cd;
            float kb = abs(fract(kh.x * 9. + dot(kv, vec3(5.3, 3.1, 4.7)) * (1. + kh.y)) - .5) * 2., kr = max(.055, cd * .042), kk = step(.62, kh.z) * smoothstep(.86, 1., kb) * smoothstep(kr, kr * .35, length(kf - (kh.xy - .5) * .5));
            kk *= smoothstep(15., 7., cd) * kW * step(.12, dot(directLight.color, vec3(.33))) * smoothstep(.5, .75, min(gl_FragColor.r, gl_FragColor.b)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.) , kk) + kk * .12; }
          { float hl = dot(gl_FragColor.rgb, vec3(.35, .5, .15)); gl_FragColor.rgb *= mix(1., min(1., (.60 + (hl - .60) * .42) / max(hl, .01)), uNight); } // Scheinwerfer blenden den Schnee nicht mehr weiss
          #include <fog_fragment>`); G.bodenU(s); G.kreisU(s);
    }), mat = mk(0);
    { const m = PH * 4 + 1, P = new Float32Array(m * m * 3), I = new Uint32Array((m - 1) * (m - 1) * 6); let q = 0; for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k++) { P[k * 3] = i * .5 - PH; P[k * 3 + 2] = j * .5 - PH; if (i < m - 1 && j < m - 1) { I[q++] = k; I[q++] = k + m; I[q++] = k + 1; I[q++] = k + 1; I[q++] = k + m; I[q++] = k + m + 1; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); const o = new THREE.Mesh(g, mk(1)); o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); }
    { const n = Math.round(FE.R * 2 / FE.H), m = n + 1, P = new Float32Array(m * m * 3), I = new Uint32Array(n * n * 6); let q = 0; for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k++) { P[k * 3] = i * FE.H - FE.R; P[k * 3 + 2] = j * FE.H - FE.R; if (i < n && j < n) { I[q++] = k; I[q++] = k + m; I[q++] = k + 1; I[q++] = k + 1; I[q++] = k + m; I[q++] = k + m + 1; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); const o = FE.netz = new THREE.Mesh(g, mk(2)); o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; scene.add(o); }
    G.patch = (x, z, fx = x, fz = z) => { FE.folgt(fx, fz, PC.value); PC.value.set(G.clamp(Math.round(x / 2) * 2, CX - 330, CX + 330), G.clamp(Math.round(z / 2) * 2, ZN + 70, ZS - 70)); };
    const v = new THREE.Vector3();
    for (let cj = 0; cj < 12; cj++) for (let ci = 0; ci < 8; ci++) {
      const m = per / step + 1, P = new Float32Array(m * m * 3), N = new Float32Array(m * m * 3), I = [];
      for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k++) {
        const gi = ci * per + i * step, gj = cj * per + j * step, x = (gi - 200) * 2 + CX, z = gj * 2 + ZN;
        P[k * 3] = x; P[k * 3 + 1] = near[gj * 401 + gi]; P[k * 3 + 2] = z; G.normal(x, z, v, 2); N[k * 3] = v.x; N[k * 3 + 1] = v.y; N[k * 3 + 2] = v.z;
        if (i < m - 1 && j < m - 1) I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
      const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
    }
    // Fernbereich: Normalen und Verschattung in voller Auflösung als Textur
    const n = 641, d = new Uint8Array(n * n * 4), bl = new Float32Array(n * n), tmp = new Float32Array(n * n), R = 7;
    for (let j = 0; j < n; j++) { let s = 0; for (let i = -R; i < n; i++) { s += far[j * n + Math.min(n - 1, i + R)]; if (i - R - 1 >= -R) s -= far[j * n + Math.max(0, i - R - 1)]; if (i >= 0) tmp[j * n + i] = s / (2 * R + 1); } }
    for (let i = 0; i < n; i++) { let s = 0; for (let j = -R; j < n; j++) { s += tmp[Math.min(n - 1, j + R) * n + i]; if (j - R - 1 >= -R) s -= tmp[Math.max(0, j - R - 1) * n + i]; if (j >= 0) bl[j * n + i] = s / (2 * R + 1); } }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const x = far[j * n + Math.max(0, i - 1)] - far[j * n + Math.min(n - 1, i + 1)], z = far[Math.max(0, j - 1) * n + i] - far[Math.min(n - 1, j + 1) * n + i], l = Math.hypot(x, 32, z);
      d[k * 4] = 128 + x / l * 127; d[k * 4 + 1] = 32 / l * 255; d[k * 4 + 2] = 128 + z / l * 127; d[k * 4 + 3] = G.clamp(170 + (far[k] - bl[k]) * 1.1, 60, 255);
    }
    const nT = new THREE.DataTexture(d, n, n); nT.magFilter = THREE.LinearFilter; nT.minFilter = THREE.LinearMipmapLinearFilter; nT.generateMipmaps = true; nT.anisotropy = 4; nT.needsUpdate = true;
    // Gemaltes Bergpanorama: zwei Streifen, oben West-Nord-Ost, unten Ost-Süd-West, vom Blickpunkt (10,100,-200) aus auf die Berge gelegt
    const px = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); px.needsUpdate = true; const PT = G.pano = [0, 1, 2].map(() => ({ value: px }));
    const fm = G.share(new THREE.MeshLambertMaterial({ color: 0xffffff }), s => {
      s.uniforms.uN = { value: nt }; s.uniforms.uNF = { value: nT }; s.uniforms.uP0 = PT[0]; s.uniforms.uP1 = PT[1]; s.uniforms.uP2 = PT[2]; s.uniforms.uPanoW = U.uPanoW; s.uniforms.uPanoK = U.uPanoK;
      s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
      s.fragmentShader = 'varying vec3 vWP; uniform sampler2D uN, uNF, uP0, uP1, uP2; uniform vec3 uPanoW, uPanoK;\nvec3 fN; float fAO; float pK = 0.; vec3 pPre;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `
          vec4 F = texture2D(uNF, (vWP.xz - vec2(${CX}., ${CZ}.)) / ${640 * 16}. * (640. / 641.) + .5); fN = normalize(vec3(F.x * 2. - 1., F.y, F.z * 2. - 1.)); fAO = F.a;
          vec4 n1 = texture2D(uN, vWP.xz * .0016), n2 = texture2D(uN, vWP.xz * .009), n3 = texture2D(uN, vec2(vWP.x + vWP.z, vWP.y * 2.6) * .0045), n4 = texture2D(uN, vWP.xz * .045);
          fN = normalize(fN + vec3(n2.x - .5, 0., n2.y - .5) * .34 + vec3(n4.x - .5, 0., n4.y - .5) * mix(.22, .09, 1. - smoothstep(700., 1100., length(vWP.xz - vec2(0., -240.)))));
          float steep = 1. - fN.y, hh = vWP.y;
          vec3 snow = vec3(.90, .93, .98), rock = mix(vec3(.235, .225, .235), vec3(.43, .41, .40), n3.b) * (.75 + .5 * n2.b);
          float rk = smoothstep(.27 + .10 * n1.b, .40 + .10 * n1.b, steep + (n2.b - .5) * .16 + (n4.b - .5) * .06) * smoothstep(20., 260., hh);
          rk *= .22 + .78 * smoothstep(.36, .52, n3.b * .55 + n2.b * .28 + n4.b * .22);
          vec3 col = mix(snow, rock, rk);
          float tl = 330. + 170. * n1.b + 90. * (n2.b - .5);
          float wd = smoothstep(.36, .50, n1.b * .55 + n2.b * .30 + steep * .55) * (1. - smoothstep(tl - 110., tl, hh)) * smoothstep(-58., -42., hh);
          vec3 wood = mix(vec3(.055, .095, .085), vec3(.20, .26, .28), smoothstep(.40, .85, n4.b + n4.a * .2));
          float nz = 1. - smoothstep(700., 1100., length(vWP.xz - vec2(0., -240.))); wood = mix(wood, vec3(.42, .50, .56), nz * .8); col = mix(col, wood, wd * mix(.94, .55, nz));
          diffuseColor.rgb = col * mix(.55, 1.08, fAO);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * fN);')
        .replace('#include <fog_fragment>', `
          if (uPanoK.x > 0.) {
            vec3 pd = vWP - vec3(10., 100., -200.); float ph2 = dot(pd.xz, pd.xz), ph = sqrt(ph2), v = (.655 - pd.y / ph) / .77;
            pK = smoothstep(420., 640., ph) * (1. - smoothstep(.945, .992, v)) * uPanoK.x;
            float f = mod(atan(pd.x, -pd.z) / 3.14159265 + .5, 2.), hf = floor(f); vec2 puv = vec2(f - hf, 1. - (hf + clamp(v, .004, .996)) * .5);
            vec3 ddx = dFdx(vWP), ddy = dFdy(vWP); vec2 gx = vec2((pd.x * ddx.z - pd.z * ddx.x) / ph2 / 3.14159265, (ddx.y / ph - pd.y * dot(pd.xz, ddx.xz) / (ph2 * ph)) / 1.54), gy = vec2((pd.x * ddy.z - pd.z * ddy.x) / ph2 / 3.14159265, (ddy.y / ph - pd.y * dot(pd.xz, ddy.xz) / (ph2 * ph)) / 1.54);
            if (pK > .001) {
              vec3 c = vec3(0.); if (uPanoW.x > .004) c += textureGrad(uP0, puv, gx, gy).rgb * uPanoW.x; if (uPanoW.y > .004) c += textureGrad(uP1, puv, gx, gy).rgb * uPanoW.y; if (uPanoW.z > .004) c += textureGrad(uP2, puv, gx, gy).rgb * uPanoW.z;
              c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.93, .965, 1.), uPanoK.y); gl_FragColor.rgb = mix(gl_FragColor.rgb, c, pK);
            }
          }
          pPre = gl_FragColor.rgb;
          #include <fog_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, pPre, pK * uPanoK.z);
          { // Taldunst: legt sich am Ende des Tals über den Boden und den Fuss der Berge, damit keine harte Kante bleibt
            float hD = length(vFogW), hE = vFogW.y / max(hD, 1.); float hK = smoothstep(330., 1150., hD) * smoothstep(.115, -.012, hE) * smoothstep(210., 20., vWP.y) * .80;
            vec3 hC = mix(fogColor * vec3(.90, .945, 1.), uFogSun, pow(max(dot(vFogW / max(hD, 1.), uSunDir), 0.), 5.) * .55); gl_FragColor.rgb = mix(gl_FragColor.rgb, hC, hK); }`);
    });
    G.loadPano = async (base = 'img/') => {
      const get = async (n, i) => { const im = await new Promise((ok, no) => { const q = new Image(); q.onload = () => ok(q); q.onerror = no; q.src = base + (G.mini && base === 'img/' ? n.replace('.jpg', '_m.webp') : n); /* Handy: kleine Fassung, 2048 breit */ }); const mx = Math.min(G.mini ? G.spar > 1 ? 1024 : 2048 : G.low ? 4096 : 6144, G.ren.capabilities.maxTextureSize), k = Math.min(1, mx / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); c.voll = true; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; PT[i].value = t; };
      try { await get('pano_tag.jpg', 0); PT[1].value = PT[2].value = PT[0].value; G.panoOk = 1; } catch (e) { return; } // ohne Bild bleibt das berechnete Gebirge
      const tex = (n, f) => { const q = new Image(); q.onload = () => { const t = new THREE.Texture(q); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; f(t); t.needsUpdate = true; }; q.src = base + (G.mini && base === 'img/' && /^(zimmer|raeume|wolken|asphalt|altholz)\./.test(n) ? n.replace('.jpg', '_m.jpg') : n); /* Handy: kleine Fassung */ }; tex('zimmer.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; G.zimmer.value = t; G.zimmerK.value = 1; }); tex('raeume.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; G.raum.value = t; G.raumK.value = 1; }); tex('wolken.jpg', t => { t.wrapS = THREE.MirroredRepeatWrapping; G.wolken.value = t; G.wolkenK.value = 1; }); tex('holz.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; (G.holz ||= {}).value = t; (G.holzK ||= {}).value = 1; }); tex('metall.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; G.grunge.value = t; G.grungeK.value = 1; }); tex('altholz.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; (G.altholz ||= {}).value = t; (G.altholzK ||= {}).value = 1; }); tex('putz.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; (G.putz ||= {}).value = t; (G.putzK ||= {}).value = 1; });
      get('pano_abend.jpg', 1).then(() => get('pano_nacht.jpg', 2)).then(() => { G.panoOk = 3; }).catch(() => { PT[1].value = PT[2].value = PT[0].value; });
    };
    const secs = 10, buckets = Array.from({ length: secs }, () => ({ P: [], I: [] })), cs = 32;
    for (let bj = 0; bj < 20; bj++) for (let bi = 0; bi < 20; bi++) {
      const mx = (bi - 9.5) * 512, mz = (bj - 9.5) * 512, dist = Math.hypot(mx, mz), st2 = G.mini ? dist < 1500 ? 2 : 4 : dist < 1500 ? 1 : dist < (G.low ? 3000 : 5200) ? 2 : 4;
      const B = buckets[Math.floor((Math.atan2(mz, mx) / (Math.PI * 2) + .5) * secs) % secs], o = B.P.length / 3, m = cs / st2 + 1;
      const inner = (gi, gj) => Math.abs(gi - 320) < 25 && gj - 320 < 25 && gj - 320 > -50;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const gi = bi * cs + i * st2, gj = bj * cs + j * st2; B.P.push((gi - 320) * 16 + CX, far[gj * n + gi], (gj - 320) * 16 + CZ); }
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
        const ci = bi * cs + (i + .5) * st2, cj = bj * cs + (j + .5) * st2; if (inner(ci, cj)) continue;
        const k = o + j * m + i; B.I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1);
      }
      // Schürze gegen Ritzen zwischen den Auflösungen
      const edge = (a, b) => { const q = B.P.length / 3; for (const e of [a, b]) B.P.push(B.P[e * 3], B.P[e * 3 + 1] - 40, B.P[e * 3 + 2]); B.I.push(a, q, b, b, q, q + 1, a, b, q, b, q + 1, q); };
      if (dist > 1200) for (let i = 0; i < m - 1; i++) { edge(o + i, o + i + 1); edge(o + (m - 1) * m + i, o + (m - 1) * m + i + 1); edge(o + i * m, o + (i + 1) * m); edge(o + i * m + m - 1, o + (i + 1) * m + m - 1); }
    }
    for (const B of buckets) { if (!B.I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(B.P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(B.I); const o = new THREE.Mesh(g, fm); o.matrixAutoUpdate = false; scene.add(o); }
    // Höhe des Geländes als Bild (10 km breit, rund 27 m pro Punkt): für das Eis am Seeufer und das Nebelmeer (nebelmeer.js)
    { const n = G.mini ? 256 : 384, a = new Uint16Array(n * n), b = 10240; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = THREE.DataUtils.toHalfFloat(G.height(CX + ((i + .5) / n - .5) * b, CZ + ((j + .5) / n - .5) * b)); const t = G.talH = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
    // See: in der Mitte offenes, dunkles Wasser, zum Ufer hin Eis mit Schnee. So hat er eine natürliche Form statt eines harten dunklen Ovals
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(1900, 700, 1, 1).rotateX(-Math.PI / 2), G.share(new THREE.MeshBasicMaterial({ color: 0xffffff }), s => {
      s.uniforms.uN = { value: nt }; s.uniforms.uTime = U.uTime; s.uniforms.uZen = U.uZen; s.uniforms.uHor = U.uHor; s.uniforms.uTalH = { value: G.talH };
      s.vertexShader = 'varying vec3 vW2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW2 = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vW2; uniform sampler2D uN, uTalH; uniform float uTime; uniform vec3 uZen, uHor;\n' + s.fragmentShader.replace('#include <colorspace_fragment>', `
        vec2 w = texture2D(uN, vW2.xz * .006 + uTime * .002).xy + texture2D(uN, vW2.zx * .011 - uTime * .0025).xy - 1.;
        vec3 V = normalize(vW2 - cameraPosition), Rr = reflect(V, normalize(vec3(w.x * .18, 1., w.y * .18)));
        float fr = .25 + .75 * pow(1. - max(-V.y, 0.), 4.); vec3 rc = mix(uHor, uZen, smoothstep(0., .5, Rr.y)) * .82;
        vec3 wasser = mix(uZen * vec3(.10, .22, .30), rc, fr) + uFogSun * pow(max(dot(Rr, uSunDir), 0.), 90.);
        float tf = vW2.y - texture2D(uTalH, (vW2.xz - vec2(${CX}., ${CZ}.)) / 10240. + .5).r, fl = texture2D(uN, vW2.xz * .0031).r, sch = texture2D(uN, vW2.zx * .0011 + .3).g; // Wassertiefe, Flecken, Eisschollen
        float eis = 1. - smoothstep(2.3, 4.3, tf + (fl - .5) * 1.7), rand = 1. - smoothstep(4.35, 5.25, tf + (sch - .5) * 2.2);
        vec3 schnee = mix(uHor, vec3(1.), .14) * (.97 + .05 * fl), blank = mix(uHor, uZen, .3) * vec3(.80, .91, .98);
        gl_FragColor = vec4(mix(mix(wasser, blank, rand * .85), schnee, eis), 1.);`);
    }));
    lake.position.set(-1350, -79, 600); scene.add(lake);
  };

  // --- Himmel
  const sky = scene => {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSunDir: U.uSunDir, uZen: U.uZen, uHor: U.uHor, uFogSun: U.uFogSun, uTime: U.uTime, uNight: U.uNight, uCloud: U.uCloud, uSunVis: U.uSunVis, uN: { value: G.noiseTex }, uW: G.wolken = { value: G.noiseTex }, uWk: G.wolkenK = { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uSunDir, uZen, uHor, uFogSun; uniform float uTime, uNight, uCloud, uSunVis, uWk; uniform sampler2D uN, uW;
        float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), sd = max(dot(d, uSunDir), 0.);
          vec3 c = mix(uHor, uZen, pow(smoothstep(-.02, .62, y), .62));
          c = mix(c, uFogSun, pow(sd, 6.) * .75 * (1. - smoothstep(0., .55, y)));
          c += uFogSun * (pow(sd, 60.) * .28 + pow(sd, 900.) * 1.6) * uSunVis;
          c = mix(c, vec3(1., .98, .92), smoothstep(.99955, .99975, sd) * uSunVis);
          vec3 sp = floor(d * 230.); vec3 sq = fract(d * 230.) - .5; float s = step(.9965, h3(sp)) * smoothstep(.3, .1, length(sq)) * uNight * (1. - uCloud) * smoothstep(.02, .3, d.y);
          c += s * (.35 + .65 * h3(sp + 3.)) * vec3(.9, .95, 1.);
          if (d.y > .015) { vec2 q = d.xz / (d.y + .16);
            float n = texture2D(uN, q * .045 + uTime * .00035).b * .55 + texture2D(uN, q * .13 + uTime * .0006).b * .3 + texture2D(uN, q * .33).b * .15;
            float cv = smoothstep(.60 - uCloud * .5, .92 - uCloud * .42, n) * smoothstep(.015, .16, d.y) * mix(1., smoothstep(.2, .6, uCloud), uWk);
            float lit = .5 + .5 * smoothstep(-.3, .8, sd);
            vec3 cc = mix(mix(uHor * .92, uFogSun, .45 * lit), uHor * .78, uCloud * .75);
            c = mix(c, cc + .05 * (1. - uNight), cv * (.62 + .36 * uCloud));
            if (uWk > 0.) { float az = atan(d.x, -d.z) / 3.14159265 + .23 + uTime * .00012, el = asin(d.y) / 1.45; vec3 w = textureLod(uW, vec2(az, el), 0.).rgb; float wd = w.r * smoothstep(1., .8, el) * (1. - smoothstep(.5, .85, uCloud)) * uWk * (1. - smoothstep(.975, .998, sd) * .95); // gemaltes Wolkenbild, Farbe vom Tageslicht
              vec3 lit2 = mix(uHor, vec3(1.), .55 * (1. - uNight)) * mix(1., 1.04, sd) , dk = mix(uZen, uHor, .62) * mix(.92, .7, uNight); lit2 = mix(lit2, uFogSun * 1.04, .35 * lit); c = mix(c, mix(dk, lit2, smoothstep(.05, .9, w.g)), clamp(wd * 1.12, 0., 1.) * mix(1., .55, uNight)); } }
          gl_FragColor = vec4(c, 1.); }`
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s);
  };

  // --- Licht und Tageszeit
  const pal = (() => { // Sonnenhöhe -> Farben
    const c = h => { const n = parseInt(h, 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    return [
      { e: -.30, zen: c('060b1c'), hor: c('17233f'), sun: c('1d2c4c'), dir: c('adc0ea'), di: .55, hs: c('455a88'), hg: c('333f60'), hi: .75, ex: 1.05 },
      { e: -.09, zen: c('16254f'), hor: c('5a5f8c'), sun: c('b5718a'), dir: c('b4c0e0'), di: .45, hs: c('7082ae'), hg: c('5b678b'), hi: 1.08, ex: 1.05 },
      { e: .015, zen: c('3a5f9e'), hor: c('f0b69c'), sun: c('ffb070'), dir: c('ff9a62'), di: 1.7, hs: c('a3b0cf'), hg: c('9c94ab'), hi: 1.25, ex: 1.02 },
      { e: .14, zen: c('3f7cc4'), hor: c('e6dcd6'), sun: c('ffe2b4'), dir: c('ffd09a'), di: 2.6, hs: c('a4c2ee'), hg: c('a9b2cc'), hi: 1.25, ex: 1.0 },
      { e: .38, zen: c('2f79cf'), hor: c('cfe4f6'), sun: c('fff3da'), dir: c('fff0d8'), di: 3.0, hs: c('b4d2f7'), hg: c('c3cede'), hi: 1.3, ex: .98 }
    ];
  })();
  const mix3 = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  G.light = {};
  const lights = scene => {
    const L = G.light; L.sun = new THREE.DirectionalLight(0xffffff, 3); L.sun.castShadow = !G.spar;
    const s = L.sun.shadow; const big = !G.low && G.ren.capabilities.maxTextureSize >= 8192; s.mapSize.setScalar(big ? 4096 : G.mini ? 1024 : G.low ? 1536 : 2048); s.camera.near = 1; s.camera.far = 420; const r = big ? 104 : G.mini ? 34 : G.low ? 48 : 62; s.camera.left = -r; s.camera.right = r; s.camera.top = r; s.camera.bottom = -r; s.bias = -.0006; s.normalBias = .12;
    scene.add(L.sun, L.sun.target); L.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(L.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0001); L.scene = scene;
  };
  G.weather = { cloud: .15, fog: .15, snow: 0 }; G.weatherT = { cloud: .15, fog: .15, snow: 0 };
  // hour: Spielzeit in Stunden
  G.setTime = (hour, focus, renderer) => {
    const L = G.light, W = G.weather, a = (hour - 12.4) / 24 * Math.PI * 2; // Winterbogen über Süden
    const el = Math.asin(G.clamp(Math.cos(a) * .72 - .22, -.95, .95));
    const day = new THREE.Vector3(-Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) > -.2 ? Math.sqrt(Math.max(.05, 1 - Math.sin(a) ** 2)) * Math.cos(el) : .4).normalize();
    const y = day.y; // Osten = +x: Sonnenaufgang rechts, wenn man bergauf schaut
    let i = 0; while (i < pal.length - 2 && y > pal[i + 1].e) i++; const A = pal[i], B = pal[i + 1], t = G.clamp((y - A.e) / (B.e - A.e), 0, 1), cl = W.cloud;
    const g = v => { const m = v[0] * .3 + v[1] * .55 + v[2] * .15; return mix3(v, [m * .96, m * 1.0, m * 1.06], cl * .8); };
    const C = (u, v) => u.setRGB(v[0], v[1], v[2]);
    let zen = mix3(A.zen, B.zen, t), hor = mix3(A.hor, B.hor, t), sun = mix3(A.sun, B.sun, t); const lum = G.ss(-.1, .2, y);
    zen = mix3(g(zen), hor.map((v, k) => v * (.80 + .05 * k)), cl * .72); hor = g(hor); sun = mix3(g(sun), hor, cl * .85);
    C(U.uZen.value, zen); C(U.uHor.value, hor); C(U.uFogSun.value, sun); L.scene.fog.color.setRGB(hor[0], hor[1], hor[2], THREE.SRGBColorSpace);
    L.scene.fog.density = .000062 + W.fog * W.fog * .0085 + W.snow * .0011; U.uFogH.value = 1.3 + W.fog * 2;
    { const d = G.ss(.06, .30, y), n = 1 - G.ss(-.16, -.02, y); U.uPanoW.value.set(d, (1 - d) * (1 - n), n); if (G.panoOk < 3) U.uPanoW.value.set(G.lerp(G.lerp(.55, 1, d), .16, n), 0, 0); U.uPanoK.value.set(G.panoOk ? 1 : 0, cl * .55, .72 * (1 - G.ss(.25, .6, W.fog)) * (1 - G.ss(.2, .9, W.snow))); }
    U.uNight.value = 1 - G.ss(-.09, .07, y); U.uCloud.value = cl; U.uSunVis.value = (1 - G.ss(.35, .8, cl)) * G.ss(-.06, .01, y);
    const moon = y < -.07, dir = moon ? new THREE.Vector3(-.45, .62, .5).normalize() : day; if (!moon && dir.y < .03) dir.setY(.03).normalize();
    U.uSunDir.value.copy(moon ? new THREE.Vector3(-.45, .62, .5).normalize() : day);
    const dim = moon ? G.ss(-.07, -.16, y) : G.ss(-.07, .03, y);
    C(L.sun.color, mix3(A.dir, B.dir, t)); L.sun.color.convertSRGBToLinear(); L.sun.intensity = G.lerp(A.di, B.di, t) * 1.08 * dim * (1 - cl * .86);
    C(L.hemi.color, g(mix3(A.hs, B.hs, t))); L.hemi.color.convertSRGBToLinear(); C(L.hemi.groundColor, g(mix3(A.hg, B.hg, t))); L.hemi.groundColor.convertSRGBToLinear(); L.hemi.intensity = G.lerp(A.hi, B.hi, t) * (1 + cl * .75 * lum) * (1.22 - .26 * lum * (1 - cl));
    U.uSunCol.value.copy(L.sun.color).multiplyScalar(moon ? .25 : 1 - cl);
    // Schatten folgen der Spielfigur in ganzen Schritten, damit nichts flimmert
    const q = 3, fx = Math.round(focus.x / q) * q, fz = Math.round(focus.z / q) * q, fy = G.height(fx, fz);
    L.sun.target.position.set(fx, fy, fz); L.sun.position.set(fx, fy, fz).addScaledVector(dir, 190); L.sun.target.updateMatrixWorld();
    renderer.toneMappingExposure = G.lerp(A.ex, B.ex, t) * (G.fx?.on ? .80 + .10 * U.uNight.value : .82 + .06 * U.uNight.value);
    L.scene.environmentIntensity = (.10 + .75 * lum) * (1 - cl * .3); G.sunY = y;
    if (G.mini) { const e = L.scene.environmentIntensity * Math.PI, h = L.hemi, i = h.intensity; h.color.multiplyScalar(i); const ab = 1 - lum; /* am Abend grauer */ h.color.r += (.40 + .06 * ab) * e; h.color.g += (.54 + .02 * ab) * e; h.color.b += (.80 - .06 * ab) * e; h.groundColor.multiplyScalar(i); h.groundColor.r += .78 * e; h.groundColor.g += .82 * e; h.groundColor.b += .90 * e; h.intensity = 1; } // statt des Himmelsbilds, das jedes Material einzeln abfragen müsste
  };

  // --- Bäume: gemalte Tannenäste mit Schnee, von weitem ein Bild desselben Baums
  // Bild des Baums für die Ferne: einmal von der Seite aufnehmen und auf drei gekreuzte Flächen legen
  const treePics = (geos, tex) => { const n = geos.length, w = G.low ? 192 : 256, h = w * 2, rt = new THREE.WebGLRenderTarget(w * n, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace }), sc = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .35, side: THREE.DoubleSide }), R = G.ren, tm = R.toneMapping, cl = new THREE.Color(), al = R.getClearAlpha(); R.getClearColor(cl); R.toneMapping = THREE.NoToneMapping; R.setClearColor(0x4f6a5c, 0);
    geos.forEach((g, i) => { const e = new THREE.Mesh(g, m); e.position.x = i * 20; sc.add(e); }); const f = 1.22; R.setRenderTarget(rt); R.clear(); R.autoClear = false; geos.forEach((g, i) => { const c = new THREE.OrthographicCamera(-g.o.r * f, g.o.r * f, g.o.h + .4, -.3, .1, 40); c.position.set(i * 20, 0, 20); c.updateMatrixWorld(); R.setViewport(0, 0, w * n, h); rt.viewport.set(i * w, 0, w, h); rt.scissor.set(i * w, 0, w, h); rt.scissorTest = true; R.setRenderTarget(rt); R.render(sc, c); }); R.autoClear = true; rt.scissorTest = false; R.setRenderTarget(null); R.toneMapping = tm; R.setClearColor(cl, al);
    return [rt.texture, geos.map((g, i) => { const P = [], N = [], U = [], C = [], I = [], a0 = g.o.r * f, H = g.o.h + .4; for (let k = 0; k < 3; k++) { const a = k * 1.047, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(c * x * a0, y ? H : -.3, s * x * a0); N.push(c * x * .55, .78, s * x * .55); U.push((i + .5 + x * .49) / n, y); const v = y ? 1.06 : .82; C.push(v, v, v); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); return q; })]; };
  const cells = [];
  const forest = scene => {
    const r = G.rng(77), hi = G.BAUM.map(G.baumGeo), tx = G.baumAtlas(), [px, lo] = treePics(hi, tx), nk = hi.length;
    // Licht scheint leicht durch die Äste: beide Seiten gleich hell
    const leaf = (map, at) => G.share(new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: at, side: THREE.DoubleSide }), s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }), mat = leaf(tx, .38), matLo = leaf(px, .42); G.treeKit = { hi, lo, mat, matLo };
    const map = new Map(), spots = [], n = G.mini ? 1500 : G.low ? 1900 : 2500; let tries = 0; G.trees = [];
    while (spots.length < n && tries++ < 40000) {
      const innen = r() < .72, x = innen ? -190 + r() * 440 : (r() - .5) * 780, z = innen ? 95 - r() * 430 : CZ + (r() - .5) * 780, h = G.height(x, z);
      if (G.keepOut(x, z, 5)) continue; const gr = G.natur.baum(x, z, h, r); if (!gr) continue; const nn = G.normal(x, z, new THREE.Vector3(), 3); if (nn.y < .72) continue;
      if (spots.some(s => Math.abs(s.x - x) < 2.6 && Math.abs(s.z - z) < 2.6)) continue;
      const s = gr * (r() < .14 ? .32 + r() * .3 : .72 + r() * .78); spots.push({ x, z, h, s, a: r() * 6.28, k: (() => { const q = r(), f = G.fbm(x / 60 + 31, z / 60 + 5, 3), hoch = G.clamp((h - 45) / 70, 0, 1); if (q < .10) return 6; if (f > .64 - hoch * .08) return q < .45 ? 5 : q < .75 ? 4 : 2; if (hoch > .5 && q < .2) return 4; return q < .36 ? 0 : q < .56 ? 1 : q < .86 ? 2 : 3; })(), t: .84 + r() * .30 }); G.trees.push([x, z, .5 * s]);
    }
    for (const [x, z, s, k] of [[-23.5, 47, .62, 2], [3, 47, .85, 4], [-42.5, 62.5, 1.1, 6], [-41, 64.5, .7, 6], [-22.5, 75, .95, 3], [-69, 63, 1.0, 1], [58, 42, .75, 5], [73, 33, 1.0, 0], [79, 22, .95, 5], [113, 41, 1.1, 1], [108, 47, .8, 2], [101, 53, 1.05, 3], [45, 41, .75, 4], [90, 57, .9, 5], [-93, 60, 1.1, 3], [-88, 65, .8, 2], [11, 66, .95, 5], [15, 73, 1.05, 0], [84, 66, 1.0, 1], [85, 74, .8, 4], [-37.5, 77, 1.0, 5], [-51, 78, .9, 0], [6, 63, .9, 6], [30.5, 90, .9, 3], [45, 88.5, 1.1, 1], [60.5, 89, .75, 4], [87, 97.5, .7, 2], [44.5, 124, 1.15, 0], [59, 126, .95, 5], [70, 109.5, .6, 2], [86, 121, 1.2, 1], [100, 119, 1.0, 3], [114, 113, 1.1, 0], [104, 86, .95, 4]]) { spots.push({ x, z, h: G.height(x, z), s, a: Math.abs(x * 3 + z) % 6.28, k, t: 1 }); G.trees.push([x, z, .5 * s]); }
    for (const s of spots) { const k = Math.floor(s.x / 80) + ',' + Math.floor(s.z / 80); if (!map.has(k)) map.set(k, []); map.get(k).push(s); }
    const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    // Mini: alle fernen Bäume einer Zelle in einem einzigen Netz statt in sieben
    const fern = list => { const P = [], N = [], U = [], C = [], I = [], v = new THREE.Vector3(); for (const s of list) { const g = lo[s.k], A = g.attributes, b = P.length / 3; M.compose(new THREE.Vector3(s.x, s.h - .25, s.z), Qn.setFromAxisAngle(up, s.a), new THREE.Vector3(s.s, s.s * (.94 + s.a * .025), s.s)); for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyQuaternion(Qn); N.push(v.x, v.y, v.z); U.push(A.uv.getX(i), A.uv.getY(i)); const c = A.color.getX(i) * s.t; C.push(c, c, c); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); } const q = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) q.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); q.setIndex(I); const m = new THREE.Mesh(q, matLo); m.castShadow = !G.mini; scene.add(m); return m; };
    for (const list of map.values()) {
      const cx = list.reduce((a, s) => a + s.x, 0) / list.length, cz = list.reduce((a, s) => a + s.z, 0) / list.length;
      const mk = (g, arr, mat) => { if (!arr.length) return null; const im = new THREE.InstancedMesh(g, mat, arr.length); arr.forEach((s, i) => { M.compose(new THREE.Vector3(s.x, s.h - .25, s.z), Qn.setFromAxisAngle(up, s.a), new THREE.Vector3(s.s, s.s * (.94 + s.a * .025), s.s)); im.setMatrixAt(i, M); im.setColorAt(i, col.setScalar(s.t)); }); im.castShadow = true; im.receiveShadow = false; im.computeBoundingSphere(); scene.add(im); return im; };
      cells.push({ x: cx, z: cz, hi: hi.map((_, k) => k).map(k => mk(hi[k], list.filter(s => s.k === k), mat)).filter(Boolean), lo: [fern(list)] }); // ein Zeichenbefehl pro Waldstück, in allen Grafikstufen
    }
    // Fernwald an den Seitenhängen: zweistufige Tannen mit Schnee auf den Ästen
    const cone = (() => { const P = [], C = [], n = G.low ? 5 : 7; for (const [y0, y1, w] of G.low ? [[0, 11, 2.5]] : [[0, 6.2, 2.7], [3.4, 11, 1.9]]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + y0, b = a + 6.2832 / n, m = (a + b) / 2, ra = w * (.86 + .28 * ((i * 7 + y0) % 3) / 2), A = [Math.cos(a) * ra, y0, Math.sin(a) * ra], B = [Math.cos(b) * w, y0, Math.sin(b) * w], q = [Math.cos(m) * w * .52, y0 + (y1 - y0) * .42, Math.sin(m) * w * .52], t = [0, y1, 0]; for (const [u, v, x, c] of [[A, q, B, [.40, .52, .50]], [A, t, q, [2.7, 2.55, 2.35]], [q, t, B, [1.55, 1.55, 1.5]]]) { P.push(...u, ...v, ...x); for (const k of [0, 1, 2]) C.push(...c); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const v = new THREE.Vector3(N.getX(i), N.getY(i) + .8, N.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; })();
    const nf = G.mini ? 3600 : G.low ? 5200 : 15000, im = new THREE.InstancedMesh(cone, G.share(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide })), nf); let k = 0; tries = 0;
    while (k < nf && tries++ < 160000) {
      const a = r() * 6.283, d = 400 + r() ** 1.25 * 620, x = Math.cos(a) * d * 1.05, z = CZ + Math.sin(a) * d; if (Math.abs(x) < 398 && Math.abs(z - CZ) < 398) continue; const h = G.height(x, z);
      if (h > 330 - (d - 400) * .2 || h < -58 || Math.abs(x) < 400 && z > ZN && h > 135) continue; const f = G.fbm(x / 150 + 9, z / 150, 4) + (Math.abs(x) > 300 ? .05 : 0); if (f < .47 || r() > (f - .45) * 9) continue; const s = .75 + r() * .75; M.compose(new THREE.Vector3(x, h - .8, z), Qn.setFromAxisAngle(up, a * 7), new THREE.Vector3(s, s * (.9 + r() * .3), s)); im.setMatrixAt(k, M); const q = r(); im.setColorAt(k++, col.setRGB(.17 + q * .13, .21 + q * .14, .24 + q * .15));
    }
    im.count = k; im.frustumCulled = false; scene.add(im);
  };
  G.lod = cam => { if (G.mini) G.miniLod(cam); const D = G.mini ? 34 : G.low ? 48 : 95; for (const c of cells) { const near_ = Math.hypot(c.x - cam.x, c.z - cam.z) < D; for (const h of c.hi) h.visible = near_; for (const h of c.lo) h.visible = !near_; } };

  // --- Häuser
  G.place = (scene, o, x, z, ry = 0, dy = 0) => { o.position.set(x, G.height(x, z) + dy, z); o.rotation.y = ry; scene.add(o); return o; };

  // --- Schneeflocken
  let flakes;
  const snowfall = scene => {
    const n = G.mini ? 900 : G.low ? 1600 : 4200, P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uA: { value: 0 }, uP: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `uniform float uTime, uP; varying float vA; void main(){ vec3 b = vec3(44., 26., 44.); vec3 o = vec3(position.x + uTime * .035 + sin(uTime * .7 + position.y * 30.) * .01, position.y - uTime * (.055 + position.z * .03), position.z + sin(uTime * .5 + position.x * 20.) * .012);
        vec3 w = cameraPosition + (fract(o - cameraPosition / b) - .5) * b; vec4 mv = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = clamp(uP * (.55 + position.x * .7) * 30. / d, 1.2, 22.); vA = smoothstep(.5, 2.5, d) * (1. - smoothstep(14., 22., d)); }`,
      fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(uC, smoothstep(.5, .12, r) * vA * uA); }' });
    flakes = new THREE.Points(g, m); flakes.frustumCulled = false; flakes.renderOrder = 20; scene.add(flakes);
  };
  G.updateWeather = dt => {
    for (const k in G.weather) G.weather[k] = G.damp(G.weather[k], G.weatherT[k], .5, dt); const s = G.weather.snow;
    flakes.visible = s > .02; const u = flakes.material.uniforms; u.uA.value = Math.min(1, s * 1.3) * .9; u.uP.value = G.dpr || 1; u.uC.value.setScalar(G.lerp(.98, .55, U.uNight.value)); flakes.geometry.setDrawRange(0, Math.floor(flakes.geometry.attributes.position.count * G.clamp(s, .2, 1)));
  };

  G.loadTerrain = async () => { [far, near] = await Promise.all([G.unpack(window.TERRAIN.far), G.unpack(window.TERRAIN.near)]); { // nach Norden verlängern: weich aus dem Ferngelände
      const a = new Float32Array(401 * NZ), fb = (x, z) => bil(far, 641, 16, x, z); for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < 401; i++, k++) { if (j >= 200) { a[k] = near[(j - 200) * 401 + i]; continue; } const x = (i - 200) * 2 + CX, z = j * 2 + ZN, e = Math.min(NEAR - Math.abs(x), z - ZN), t = G.clamp(e / 40, 0, 1); let s = 0; for (const [u, v] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) s += fb(x + u, z + v) / 4; const f = fb(x, z); a[k] = f + (s - f) * t; } near = a; }
    G.natur.hoehe(near, { CX, ZN, ZS, NZ, NEAR }); talboden(); };
  // Talstationen stehen auf ebenem Boden: Anstehgasse, Antrieb und Kommandoraum liegen auf einer Höhe, rundherum läuft der Hang weich aus
  const talboden = () => { const n = 401, H0 = near.slice(); G.liftDefs.forEach((L, k) => { const dx0 = L.b[0] - L.a[0], dz0 = L.b[1] - L.a[1], l = Math.hypot(dx0, dz0), ux = dx0 / l, uz = dz0 / l, sx = -uz, sz = ux, h = nah(H0, L.a[0] - ux * 3, L.a[1] - uz * 3), x0 = k ? -5 : -4, x1 = k ? 9.5 : 4, W = 9;
    for (let j = Math.floor((L.a[1] - 26 - ZN) / 2); j <= (L.a[1] + 26 - ZN) / 2; j++) for (let i = Math.floor((L.a[0] - 26 - CX) / 2 + 200); i <= (L.a[0] + 26 - CX) / 2 + 200; i++) { const x = (i - 200) * 2 + CX - L.a[0], z = j * 2 + ZN - L.a[1], u = x * ux + z * uz, v = x * sx + z * sz, d = Math.hypot(Math.max(x0 - v, v - x1, 0), Math.max(-10.5 - u, u - 4.5, 0)); if (d >= W) continue; const q = 1 - d / W, f = q * q * (3 - 2 * q), m = j * n + i; near[m] += (h - H0[m]) * f; } }); };
  G.initWorld = scene => { terrain(scene); sky(scene); lights(scene); G.natur.vorher(scene); forest(scene); G.natur.bauen(scene); G.village(scene); snowfall(scene); };
}
