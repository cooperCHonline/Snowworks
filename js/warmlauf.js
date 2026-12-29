// Warmlauf: Das Spiel lädt Formen, Bilder und Grafikprogramme erst in den Grafikchip, wenn sie das erste Mal im Blick sind.
// Im vollen Resort ruckelte es darum bei jedem Umschauen, bis alles einmal da war. Jetzt kommt die Umgebung gleich nach dem Start in kleinen Häppchen dran:
// Pro Bild werden ein paar Dinge gezeichnet, auch wenn sie gerade hinter dir stehen. Man sieht davon nichts
{
  let Q = [], bis = 0, n = 0, zahl = 6, da = new WeakMap(); const an = [], WEIT = G.spar ? 150 : 900; let c;
  // Alles in der Nähe, was sichtbar ist und noch nicht dran war, das Nächste zuerst
  const neu = o => { const g = o.geometry, k = [].concat(o.material).map(x => x.uuid).join(); let s = da.get(g); if (!s) da.set(g, s = new Set()); if (s.has(k)) return false; s.add(k); return true; };
  const sammeln = () => { c ||= new THREE.Vector3(); const p = G.player.pos, l = Q;
    G.scene.traverseVisible(o => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine) || !o.frustumCulled || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const d = Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - g.boundingSphere.radius); if (d < WEIT && neu(o)) l.push([d, o]); }); l.sort((a, b) => b[0] - a[0]); };
  const b0 = G.begin; G.begin = sv => { G.schonzeit = performance.now() + 14000; const r = b0(sv), t = performance.now(); G.schonzeit = t + 12000; bis = t + 20000; n = 0; zahl = 6; Q = []; da = new WeakMap(); return r; };
  const f0 = G.frame; G.frame = dt => {
    if (!bis || G.title || G.spar > 1) return f0(dt); if (n++ % 15 === 1) sammeln(); for (let i = 0; i < zahl && Q.length; i++) { const o = Q.pop()[1]; if (o.frustumCulled) { o.frustumCulled = false; an.push(o); } }
    const t = performance.now(); try { f0(dt); } finally { for (const o of an) o.frustumCulled = true; an.length = 0; } const e = performance.now(), ms = e - t; zahl = ms > 16 ? Math.max(3, zahl - 2) : Math.min(16, zahl + 1); if (e > bis && !Q.length) { bis = 0; da = new WeakMap(); } };
  G.warmlauf = { offen: () => Q.length, sammeln };
}
