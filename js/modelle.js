// Fertige 3D-Modelle (img/modell/<name>.glb): ein einziges Netz mit eigener Textur statt zusammengesetzter Schichten. Regel von Cooper (1.1.2027):
// Figuren, Tiere und Dinge mit Stoff nie aus Teilen stapeln («nicht angezogen, sondern draufgesetzt»). Gemacht aus einem Game-Grafik-Bild über Higgsfield 3D.
// G.modell(name, dann, { h, hell, v }) lädt erst bei Bedarf (js/gltf.js = GLTF-Lader von three.js) und gibt jedem Aufrufer eine eigene Kopie.
// h = Höhe in Metern: dann steht das Modell mit den Füssen auf y = 0 in der Mitte. Ohne h bleibt es, wie es in der Datei liegt (ausgerichtet mit spiel/werk/richten.mjs).
{
  const fertig = {}, wartet = {}; let lader = null;
  G.modell = (name, dann, { h = 0, hell = 0, v = 1 } = {}) => {
    if (fertig[name]) return dann(fertig[name].clone()); if (wartet[name]) return wartet[name].push(dann); wartet[name] = [dann]; const weg = e => { console.warn('Modell', name, e); delete wartet[name]; };
    (lader ||= import(new URL('js/gltf.js', document.baseURI).href).then(m => new m.GLTFLoader())).then(L => L.load(`${G.imgBase || 'img/'}modell/${name}.glb?v=${v}`, g => {
      const o = g.scene, w = new THREE.Group(); if (h) { const b = new THREE.Box3().setFromObject(o), s = h / (b.max.y - b.min.y); o.scale.setScalar(s); o.position.set(-(b.min.x + b.max.x) / 2 * s, -b.min.y * s, -(b.min.z + b.max.z) / 2 * s); }
      o.traverse(m => { if (!m.isMesh) return; m.castShadow = !G.mini; const a = m.material; m.material = new THREE.MeshStandardMaterial({ map: a.map, roughness: .94, metalness: 0, ...(hell ? { emissive: 0xffffff, emissiveMap: a.map, emissiveIntensity: hell } : {}) }); a.dispose?.(); });
      w.add(o); fertig[name] = w; const F = wartet[name] || []; delete wartet[name]; for (const f of F) f(w.clone()); }, undefined, weg)).catch(weg); };
}
