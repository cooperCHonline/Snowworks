// Kleine Sachen als fertige Bilder auf flachen oder leicht gebogenen Flächen: Flaschen, Werkzeug, Schubladen, Geräte. Ein Bild pro Ort, darin liegen alle Teile nebeneinander.
// Felder = { name: [links, oben, breit, hoch] } in Bildpunkten eines Blattes, das BW breit und BH hoch ist
G.flach = (Felder, BW, BH) => {
  const P = [], N = [], U = [], I = [], uv = (f, u, v) => { const [x, y, w, h] = Felder[f], m = 2; return [(x + m + u * (w - 2 * m)) / BW, 1 - (y + m + (1 - v) * (h - 2 * m)) / BH]; };
  const v3 = new THREE.Vector3(), q = { P, N, U, I, uv, m: null, /* m = Lage des Hauses, falls gesetzt */ netz(f, na, nb, fn) { const o = P.length / 3; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { let [p, n, t = [i / na, j / nb]] = fn(i / na, j / nb); if (q.m) { p = v3.set(...p).applyMatrix4(q.m).toArray(); n = v3.set(...n).transformDirection(q.m).toArray(); } P.push(...p); N.push(...n); U.push(...uv(f, ...t)); } for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a = o + j * (na + 1) + i, b = a + 1, c = a + na + 1; I.push(a, b, c, b, c + 1, c); } return q; },
    // Mantel um die Mitte (x, z): Profil [Höhe, Radius], Winkel a0 bis a1, mal Wiederholungen
    mantel(f, x, z, prof, a0, a1, mal, seg) { for (let k = 0; k < mal; k++) q.netz(f, seg, prof.length - 1, (u, v) => { const a = G.lerp(a0, a1, (k + u) / mal), i = Math.round(v * (prof.length - 1)), [y, r] = prof[i], s = Math.sin(a), c = Math.cos(a), y0 = prof[0][0], y1 = prof.at(-1)[0]; return [[x + s * r, y, z + c * r], [s, 0, c], [u, (y - y0) / (y1 - y0)]]; }); return q; },
    // Tafel: Mitte, Drehung um y, breit, hoch. t = Ausschnitt [u0, v0, u1, v1]
    tafel(f, x, y, z, a, w, h, t) { const s = Math.sin(a), c = Math.cos(a); return q.netz(f, 1, 1, (u, v) => [[x + c * (u - .5) * w, y + (v - .5) * h, z - s * (u - .5) * w], [s, 0, c], t ? [G.lerp(t[0], t[2], u), G.lerp(t[1], t[3], v)] : undefined]); },
    fertig(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; } }; return q;
};
// Material dazu. o: rauh, hell (Farbe), glut (leuchtet mit dem Bild), durch (Bild mit Durchsicht). Mehrere Materialien teilen sich ein Bild
G.flachMat = (datei, ...O) => {
  const M = O.map(o => { const m = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: o.rauh ?? .7 }); if (o.durch) { m.alphaTest = .5; m.visible = false; } return m; }), i = new Image();
  i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = G.low ? 2 : 8; t.needsUpdate = true; M.forEach((m, k) => { m.map = t; m.visible = true; m.color.set(O[k].hell ?? 0xffffff); if (O[k].glut) { m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = O[k].glut; } m.needsUpdate = true; }); }; i.src = (G.imgBase || 'img/') + datei;
  // glutbild: eigenes Bild fürs Leuchten in der Nacht (nur die Scheiben), geht mit der Dämmerung an
  O.forEach((o, k) => { if (!o.glutbild) return; const e = new Image(); e.onload = () => { const t = new THREE.Texture(e); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; const m = M[k]; m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; setInterval(() => { m.emissiveIntensity = (G.U?.uNight?.value || 0) * (o.nacht ?? 1); }, 400); }; e.src = (G.imgBase || 'img/') + o.glutbild; }); return M.map(m => G.share(m));
};
// Kleinteile für mehrere Orte (img/klein.jpg): Glasvitrine am Kiosk, untere Türe am Steuerpult der Lifte
{
  const F = { vitrine: [0, 0, 1024, 439], tuer: [0, 440, 440, 440] }; let M = null; const mat = () => M ||= G.flachMat('klein.jpg', { rauh: .4, glut: .16 }, { rauh: .5 });
  // Vitrine: Unterkante y, Vorderseite +z. B = Baukasten für das Holz
  G.vitrine = (g, B, x, y, z, w = .95, h = .41, d = .34) => { B.use('holz').rbox(0x4a2c18, w + .02, .025, d + .02, x, y + h, z, .006).rbox(0x4a2c18, w - .01, h - .01, d - .03, x, y + h / 2, z - .012, .006); const V = G.flach(F, 1024, 880); V.tafel('vitrine', x, y + h / 2, z + d / 2, 0, w, h); g.add(V.fertig(mat()[0])); };
  G.pultTuer = (g, y, z, w, h) => { const V = G.flach(F, 1024, 880); V.tafel('tuer', 0, y, z, 0, w, h, [0, 0, 1, Math.min(1, h / w * 1.25)]); g.add(V.fertig(mat()[1])); };
}
