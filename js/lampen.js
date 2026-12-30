// Lampen am Abend: weicher Lichthof um jede Laterne und jedes Lämpchen. Alle Höfe zusammen sind ein einziger Zeichenaufruf, am Tag ist er ausgeschaltet
G.lichtFest = []; // Lämpchen der Lichterketten am Platz [x, y, z]
{
  const ml = G.makeLamp; G.makeLamp = (...a) => { const g = ml(...a); g.userData.licht = [[0, 3.5, 0]]; return g; };
  let pkt = null, alt = 0, wann = 0; const L = G.lampen = { orte: [] }; // [x, y, z, Stärke]
  const bauen = () => { pkt = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { uNight: G.U.uNight, uH: { value: 500 } },
      vertexShader: `attribute float gr; uniform float uH; varying float vK; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); float d = max(-p.z, .1); vK = smoothstep(170., 60., d) * smoothstep(.6, 2.5, d) * mix(.75, 1., step(2., gr)); p.xyz *= 1. - min(.5, d * .5) / d; // etwas vor die Lampe, sonst verdeckt sie ihren eigenen Schein
        gl_Position = projectionMatrix * p; gl_PointSize = min(gr * uH * projectionMatrix[1][1] * .5 / d, 260.); }`,
      fragmentShader: 'uniform float uNight; varying float vK; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float a = pow(1. - r, 2.5) * .60 + smoothstep(.14, .02, r) * .45; gl_FragColor = vec4(vec3(1., .69, .32) * a * vK * uNight, 1.); }' })); pkt.frustumCulled = false; pkt.renderOrder = 7; G.scene.add(pkt); };
  // Alle sichtbaren Lampen einsammeln (auch an gekauften Gebäuden)
  L.neu = () => { const v = new THREE.Vector3(), O = G.lichtFest.map(p => [...p, .55]); G.scene.traverseVisible(o => { const l = o.userData.licht; if (l) { o.updateWorldMatrix(true, false); for (const p of l) { v.set(...p).applyMatrix4(o.matrixWorld); O.push([v.x, v.y, v.z, 1]); } } });
    const k = O.map(p => p.map(q => q.toFixed(1)).join()).join('|'); if (k === L.key) return; L.key = k; L.orte = O; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('gr', new THREE.Float32BufferAttribute(O.map(p => p[3] < 1 ? 1.15 : 4.2), 1)); pkt.geometry.dispose(); pkt.geometry = g; };
  const st = G.setTime; G.setTime = (...a) => { st(...a); const n = G.U.uNight.value; if (!G.scene || !G.ready && !pkt && n < .02) return; if (n > .02) { if (!pkt) bauen(); const t = performance.now(); if (alt <= .02 || t > wann) { wann = t + 15000; L.neu(); } pkt.material.uniforms.uH.value = G.ren.domElement.height; } if (pkt) pkt.visible = n > .02; alt = n; };
}
