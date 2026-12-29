// Oranges Blinklicht auf allen Schneetöffs: Leuchte an einer dünnen Stange hinten links. Blinkt nur auf der Fahrt mit dem Rettungsschlitten und färbt den Schnee rundherum
{
  const L = G.geo, T = {}, tex = (k, stufen) => T[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; c.voll = true; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [a, f] of stufen) g.addColorStop(a, f); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const hof = () => tex('hof', [[0, 'rgba(255,150,30,1)'], [.14, 'rgba(255,132,14,.86)'], [.34, 'rgba(255,118,6,.42)'], [.65, 'rgba(255,108,0,.12)'], [1, 'rgba(255,100,0,0)']]), kern = () => tex('kern', [[0, 'rgba(255,250,225,1)'], [.30, 'rgba(255,214,120,.95)'], [.62, 'rgba(255,150,30,.40)'], [1, 'rgba(255,120,0,0)']]);
  // Helligkeit 0 bis 1: hart an, weich aus, gut einmal pro Sekunde
  const takt = () => { const t = performance.now() / 1000 * 1.15 % 1; return t < .05 ? t / .05 : t < .40 ? 1 : Math.max(0, 1 - (t - .40) / .16); }, faehrt = g => { const P = G.player; return !!P && !!G.rett?.tow && P.veh?.[P.mode]?.m === g && Math.abs(P.v) > .35; };
  // Fuss an der Stelle x, y, z, Leuchte auf Höhe h
  const blinklicht = (g, x, y, z, h) => {
    const B = new G.MBuilder(), DK = 0x14171b; B.use('metall').rbox(0x3a4047, .056, .018, .066, x, y + .004, z, .004).cyl(0x9aa1a7, .011, .011, .05, x, y + .03, z, 0, 0, 0, 12); B.use('lack').cyl(DK, .0070, .0085, h - y - .03, x, (h + y) / 2, z, 0, 0, 0, 12); B.use('gummi').cyl(DK, .043, .039, .026, x, h - .006, z, 0, 0, 0, 26).tube(DK, [[x + .013, y + .02, z], [x + .021, y + .10, z], [x + .009, y + .20, z]], .003, 10, 5); B.use('matt').cyl(DK, .018, .038, .010, x, h + .111, z, 0, 0, 0, 22); g.add(B.mesh(G.mat.klein));
    const lin = new THREE.Mesh(L.lathe([[0, 0], [.0265, 0], [.0265, .044], [.022, .058], [.010, .064], [0, .065]], 28), new THREE.MeshBasicMaterial({ color: 0xb8681c, toneMapped: false })); lin.position.set(x, h + .007, z); lin.scale.setScalar(1.55); g.add(lin);
    const kraft = () => faehrt(g) ? takt() * (.5 + .5 * G.U.uNight.value) : 0, /* am Tag halb so hell */ schein = (t, gr, st, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false })); s.position.set(x, h + .055, z); s.scale.setScalar(gr); s.renderOrder = o; s.onBeforeRender = () => { s.material.opacity = kraft() * st; }; g.add(s); };
    schein(hof(), 1.55, .92, 12); schein(kern(), .40, 1, 13); const aus = new THREE.Color(0xb8681c), an = new THREE.Color(1, .72, .28); lin.onBeforeRender = () => { lin.material.color.copy(aus).lerp(an, kraft()); };
    g.blink = kraft; g.blinkOrt = new THREE.Vector3(x, h, z); return g; };
  const alt = G.makeAlt, sport = G.makeToeff; G.makeAlt = (...a) => blinklicht(alt(...a), -.215, .775, -1.60, 1.50); G.makeToeff = (...a) => blinklicht(sport(...a), -.12, .70, -1.30, 1.42);

  // ---------- Widerschein: Ort und Stärke gehen an alle Materialien (world.js), so färben sich Schnee und alles in der Nähe orange. Nachts stärker
  G.blinkTick = () => { const P = G.player, g = P?.veh?.[P.mode]?.m, u = G.U.uBlink.value, k = g?.blink ? g.blink() : 0; if (k < .01) { u.w = 0; return; } g.updateMatrixWorld(); const p = g.blinkOrt.clone().applyMatrix4(g.matrixWorld); u.set(p.x, p.y, p.z, k * (1 + .7 * G.U.uNight.value)); };
}
