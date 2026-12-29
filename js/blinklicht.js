// Oranges Blinklicht auf allen Schneetöffs: kleine Leuchte an einer dünnen Stange hinten links. Blinkt nur, solange gefahren wird
{
  const L = G.geo, V = (x, y, z) => new THREE.Vector3(x, y, z); let hof;
  const hofTex = () => hof ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,160,50,1)'); g.addColorStop(.22, 'rgba(255,125,15,.60)'); g.addColorStop(.55, 'rgba(255,110,5,.20)'); g.addColorStop(1, 'rgba(255,100,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // Fuss an der Stelle x, y, z, Leuchte auf Höhe h
  const blinklicht = (g, x, y, z, h) => {
    const B = new G.MBuilder(), DK = 0x14171b; B.use('metall').rbox(0x3a4047, .050, .018, .060, x, y + .004, z, .004).cyl(0x9aa1a7, .010, .010, .05, x, y + .03, z, 0, 0, 0, 12); B.use('lack').cyl(DK, .0062, .0075, h - y - .03, x, (h + y) / 2, z, 0, 0, 0, 12); B.use('gummi').cyl(DK, .030, .027, .022, x, h - .004, z, 0, 0, 0, 24).tube(DK, [[x + .012, y + .02, z], [x + .02, y + .10, z], [x + .008, y + .20, z]], .003, 10, 5); B.use('matt').cyl(DK, .012, .026, .008, x, h + .085, z, 0, 0, 0, 20); g.add(B.mesh(G.mat.klein));
    const lin = new THREE.Mesh(L.lathe([[0, 0], [.0265, 0], [.0265, .044], [.022, .058], [.010, .064], [0, .065]], 28), new THREE.MeshBasicMaterial({ color: 0x9a4208 })); lin.position.set(x, h + .006, z); lin.scale.set(1.18, 1.18, 1.18); g.add(lin);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hofTex(), transparent: true, depthWrite: false, opacity: 0, fog: false })); s.position.set(x, h + .038, z); s.scale.setScalar(.50); s.renderOrder = 12; g.add(s);
    // Hell nur beim Fahren: kurz an, weich aus, gut einmal pro Sekunde
    const aus = new THREE.Color(0xb8681c), an = new THREE.Color(1.35, .34, .015), kraft = () => { const P = G.player; if (!P || P.veh?.[P.mode]?.m !== g || !(Math.abs(P.v) > .35)) return 0; const t = performance.now() / 1000 * 1.15 % 1; return t < .06 ? t / .06 : t < .30 ? 1 : Math.max(0, 1 - (t - .30) / .16); };
    lin.onBeforeRender = () => { lin.material.color.copy(aus).lerp(an, kraft()); }; s.onBeforeRender = () => { s.material.opacity = kraft() * (.62 + .25 * (G.U.uNight?.value || 0)); }; g.blink = kraft; return g; };
  const alt = G.makeAlt, sport = G.makeToeff; G.makeAlt = (...a) => blinklicht(alt(...a), -.215, .775, -1.60, 1.50); G.makeToeff = (...a) => blinklicht(sport(...a), -.12, .70, -1.30, 1.42);
}
