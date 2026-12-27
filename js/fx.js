// Nachbearbeitung des Bildes (nur hohe Grafik): Umgebungsschatten, Leuchten, Sonnenstrahlen, Farbstimmung
{
  let ren, main, ao, b0, b1, q, cam2, M = {}, W = 0, H = 0; const v = { p: null };
  const VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); return t; }, pass = (m, t) => { q.material = m; ren.setRenderTarget(t); ren.render(q, cam2); };
  G.fx = {
    on: false,
    init(r) { ren = r; cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); q.frustumCulled = false;
      M.ao = mat(`varying vec2 vU; uniform highp sampler2D tD; uniform mat4 uI, uP; uniform vec2 uR; 
        vec3 pos(vec2 u){ u = (floor(u / uR + .01) + .5) * uR; vec4 p = uI * vec4(vec3(u, texture2D(tD, u).r) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){ vec3 p = pos(vU); float z = -p.z; if (z > 90.) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
          vec2 e = uR * 2.; vec3 l = pos(vU - vec2(e.x, 0.)), r = pos(vU + vec2(e.x, 0.)), d = pos(vU - vec2(0., e.y)), t = pos(vU + vec2(0., e.y)); vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(t.z - p.z) ? p - d : t - p, n = normalize(cross(dx, dy));
          vec2 k4 = mod(floor(gl_FragCoord.xy), 4.); float a = mod(k4.x * 5. + k4.y * 7. + floor(k4.y * .5) * 2., 16.) / 16. * 6.2832, o = 0., rad = 1.0 + z * .012, sc = rad * uP[1][1] * .5 / z; sc = min(sc, .22);
          for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., g = a + float(i) * 2.39996; vec2 s = vU + vec2(cos(g) * uR.x / uR.y, sin(g)) * sc * sqrt(f); vec3 w = pos(s) - p; float m = length(w); o += max(0., dot(n, w) / (m + .001) - .17 - z * .0015) * smoothstep(rad * 1.6, rad * .3, m); }
          gl_FragColor = vec4(clamp(1. - o / 12. * 2.4, 0., 1.), smoothstep(90., 45., z) * smoothstep(1.2, 3., z), 0., 1.); }`, { tD: { value: null }, uI: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uR: { value: new THREE.Vector2() } });
      M.hell = mat('varying vec2 vU; uniform sampler2D tC; uniform float uT; uniform vec2 uR; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(tC, vU + (vec2(float(i & 1), float(i >> 1)) - .5) * uR * 2.).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(uT, uT + .10, l), 1.); }', { tC: { value: null }, uT: { value: .9 }, uR: { value: new THREE.Vector2() } });
      M.blur = mat('varying vec2 vU; uniform sampler2D tC; uniform vec2 uD; void main(){ vec3 c = texture2D(tC, vU).rgb * .204; float w[4]; w[0] = .180; w[1] = .122; w[2] = .066; w[3] = .030; for (int i = 0; i < 4; i++) { vec2 o = uD * (float(i) * 2. + 1.5); c += (texture2D(tC, vU + o).rgb + texture2D(tC, vU - o).rgb) * w[i]; } gl_FragColor = vec4(c, 1.); }', { tC: { value: null }, uD: { value: new THREE.Vector2() } });
      M.end = mat(`varying vec2 vU; uniform sampler2D tC, tA, tB; uniform vec2 uR; uniform vec3 uS; uniform float uG, uN; uniform vec3 uSC;
        void main(){ vec3 c = texture2D(tC, vU).rgb; vec2 a = vec2(0.); for (int i = 0; i < 4; i++) a += texture2D(tA, vU + (vec2(float(i & 1), float(i >> 1)) * 2. - 1.) * uR).rg; a *= .25; float ao = mix(1., a.r, a.g * .85); c *= mix(vec3(.62, .70, .86), vec3(1.), ao) * mix(.86, 1., ao);
          vec3 b = texture2D(tB, vU).rgb; c += b * uG * (1. - c * .7);
          if (uS.z > .01) { vec2 d = (uS.xy - vU) / 18.; vec3 g = vec3(0.); vec2 p = vU; float w = 1.; for (int i = 0; i < 18; i++) { p += d; g += texture2D(tB, p).rgb * w; w *= .94; } c += g / 18. * uSC * uS.z * (1. - c * .55); }
          float l = dot(c, vec3(.30, .58, .12)); c = mix(vec3(l), c, 1.10); c = mix(c, c * c * (3. - 2. * c), .26 * (1. - uN * .7)); c *= mix(vec3(.985, .995, 1.02), vec3(1.012, 1.002, .985), smoothstep(.2, .85, l)); c = mix(c, c * vec3(.955, .985, 1.02), smoothstep(.6, .95, l) * (1. - uN));
          vec2 q = vU - .5; c *= 1. - dot(q, q) * .26; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`, { tC: { value: null }, tA: { value: null }, tB: { value: null }, uR: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector3() }, uG: { value: .1 }, uN: { value: 0 }, uSC: { value: new THREE.Vector3(1, .93, .8) } });
      v.p = new THREE.Vector3(); this.on = true; },
    size() { if (!ren) return; const s = ren.getDrawingBufferSize(new THREE.Vector2()); if (s.x === W && s.y === H) return; W = s.x; H = s.y; for (const t of [main, ao, b0, b1]) t?.dispose(); main = rt(W, H, { depthBuffer: true, samples: 4, colorSpace: THREE.SRGBColorSpace }); main.isXRRenderTarget = true; main.texture.internalFormat = 'RGBA8'; main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); const h = [W >> 1, H >> 1], f = [W >> 2, H >> 2]; ao = rt(...h); b0 = rt(...f); b1 = rt(...f); },
    render(scene, cam) {
      if (!this.on) { G.ren.render(scene, cam); return; } this.size(); const am = ren.shadowMap.autoUpdate; ren.setRenderTarget(main); ren.render(scene, cam); ren.shadowMap.autoUpdate = false; const n = G.U.uNight.value;
      M.ao.uniforms.tD.value = main.depthTexture; M.ao.uniforms.uI.value.copy(cam.projectionMatrixInverse); M.ao.uniforms.uP.value.copy(cam.projectionMatrix); M.ao.uniforms.uR.value.set(1 / W, 1 / H); pass(M.ao, ao);
      M.hell.uniforms.tC.value = main.texture; M.hell.uniforms.uT.value = G.lerp(.955, .62, n); M.hell.uniforms.uR.value.set(1 / W, 1 / H); pass(M.hell, b0); for (let i = 0; i < 2; i++) { M.blur.uniforms.tC.value = b0.texture; M.blur.uniforms.uD.value.set((1 + i * 1.6) / (W >> 2), 0); pass(M.blur, b1); M.blur.uniforms.tC.value = b1.texture; M.blur.uniforms.uD.value.set(0, (1 + i * 1.6) / (H >> 2)); pass(M.blur, b0); }
      const U = M.end.uniforms, s = v.p.copy(G.U.uSunDir.value).multiplyScalar(5000).add(cam.position).project(cam), vis = s.z < 1 && n < .9 ? G.U.uSunVis.value * (1 - G.ss(.9, 1.7, Math.max(Math.abs(s.x), Math.abs(s.y)))) : 0; U.uS.value.set(s.x * .5 + .5, s.y * .5 + .5, vis * .55); U.tC.value = main.texture; U.tA.value = ao.texture; U.tB.value = b0.texture; U.uR.value.set(1 / (W >> 1), 1 / (H >> 1)); U.uG.value = G.lerp(.16, .75, n); U.uN.value = n; pass(M.end, null); ren.shadowMap.autoUpdate = am;
    }
  };
}
