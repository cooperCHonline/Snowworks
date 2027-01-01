// Grosse Bilder für Innenräume (Stube, Werkstatt, Läden, Schaltschrank) kommen erst, wenn das Haus steht und man in der Nähe ist.
// Vorher lädt sie niemand: Die Titelseite braucht weniger Daten, und ein Laden, den es noch nicht gibt, belegt keinen Grafikspeicher.
// G.bildSpaeter(los, r): los() startet das Laden (meist «bild.src = ...») und gibt am besten das Bild zurück, dann weiss der Ladebalken vor dem Spielstart, wann es da ist. Zurück kommt { auch(ding), jetzt() }: ding ist ein 3D-Teil vom Haus oder eine Funktion, die es liefert.
// Geladen wird, sobald im Spiel eines der Teile sichtbar ist und Kamera oder Spielfigur näher als r Meter sind. Mit ?test kommt alles gleich beim Spielstart (Bilder für Vergleiche), ausser mit ?spaeter
{
  const Q = new URLSearchParams(location.search), sofort = Q.has('test') && !Q.has('spaeter'); let W = [], box = null, mitte = null;
  let unterwegs = 0; const da = () => { unterwegs = Math.max(0, unterwegs - 1); };
  const hol = e => { if (e.ok) return; e.ok = true; try { const i = e.los(); if (i instanceof HTMLImageElement && !i.complete) { unterwegs++; i.addEventListener('load', da, { once: true }); i.addEventListener('error', da, { once: true }); } } catch (x) { console.warn('Bild', x); } };
  const sichtbar = o => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === G.scene) return true; } return false; };
  const nah = (e, c) => { for (const q of e.D) { let d = null; try { d = typeof q === 'function' ? q() : q; } catch { } if (!d?.isObject3D || !sichtbar(d)) continue; box ||= new THREE.Box3(); mitte ||= new THREE.Vector3(); box.setFromObject(d); if (box.isEmpty()) d.getWorldPosition(mitte); else box.getCenter(mitte); for (const p of c) if (p && Math.hypot(mitte.x - p.x, mitte.z - p.z) < e.r) return true; } return false; };
  const schau = () => { if (!W.length || !G.ready || !G.scene) return; const spielt = G.title === false || window.titelbildDa === false /* Titelseite zeigt ausnahmsweise die 3D-Welt */; if (!spielt) return; const c = [G.cam?.position, G.player?.pos]; /* Kamera oder Spielfigur in der Nähe (im Film ist die Kamera anderswo) */ if (!c[0] && !c[1]) return;
    for (const e of W) if (!e.ok && (sofort || !e.D.length || nah(e, c))) hol(e); W = W.filter(e => !e.ok); };
  { let zuletzt = 0; const takt = t => { requestAnimationFrame(takt); if (t - zuletzt > 250) { zuletzt = t; schau(); } }; requestAnimationFrame(takt); } /* im Takt der Bilder: ruht, wenn das Fenster nicht zu sehen ist */
  G.bildSpaeter = (los, r = 150) => { const e = { los, r, D: [], ok: false }; W.push(e); return { auch(d) { if (d && !e.ok) e.D.push(d); return this; }, jetzt() { hol(e); } }; };
  G.bildSpaeter.offen = () => W.length; G.bildSpaeter.schau = schau; /* für Tests: sofort nachsehen */ G.bildSpaeter.unterwegs = () => unterwegs; /* angefordert, aber noch nicht da (warmlauf.js wartet darauf) */
}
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
  i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = G.low ? 2 : 8; t.needsUpdate = true; M.forEach((m, k) => { m.map = t; m.visible = true; m.color.set(O[k].hell ?? 0xffffff); if (O[k].glut) { m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = O[k].glut; } m.needsUpdate = true; }); }; const los = () => { i.src = (G.imgBase || 'img/') + datei; return i; }, sp = O.map(o => o.spaeter).filter(Boolean); if (sp.length) { const l = G.bildSpaeter(los, O.find(o => o.nah)?.nah ?? 150); sp.forEach(d => l.auch(d)); } else los(); /* spaeter: 3D-Teil vom Haus, siehe G.bildSpaeter */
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
