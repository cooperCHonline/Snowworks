// Echte Geräusche aus dem Ordner ton/. Sie kommen nach und nach, sobald das Spiel läuft. Bis dahin, oder wenn eine Datei fehlt, klingt das gerechnete Geräusch aus js/audio.js
{
  const A = G.audio, V = 1, RATE = G.mini ? 24000 : 32000; // kleinere Abtastrate spart Speicher auf dem Handy
  // Name: [Datei, Einstellungen]. v ist auf die Lautstärke der gerechneten Geräusche abgestimmt
  const S = { wind: ['wind', { v: .44, ff: 6, typ: 'lowpass' }], ski: ['ski', { v: .52, ff: 5, typ: 'lowpass' }], leute: ['leute', { v: .95, fest: 5000, typ: 'lowpass' }], trafo: ['lift', { v: .9, fest: 1800 }], alt0: ['alt0', { v: 1.9, ff: 2.6 }], alt1: ['alt1', { v: 2.1, ff: 2.4 }], neu0: ['neu0', { v: 1.35, ff: 2.6 }], neu1: ['neu1', { v: 2.1, ff: 2.4 }], cat0: ['cat0', { v: 1.15, ff: 2.6 }], cat1: ['cat1', { v: 2.3, ff: 2.4 }], fr0: ['fr', { v: 1.6, rf: .62, ff: 2.6 }], fr1: ['fr', { v: 1.7, ff: 2.4 }] };
  const E = { stechen: ['schaufel', .8], tor: ['tor', .5] }, da = {};
  const lade = async n => { const q = await fetch(`ton/${n}.mp3?v=${V}`); if (!q.ok) throw 0; const d = await q.arrayBuffer(); let c; try { c = new OfflineAudioContext(1, 1, RATE); } catch { c = A.knoten().c; } return c.decodeAudioData(d); };
  // Ränder weg und das Ende weich in den Anfang blenden, damit man die Naht nicht hört
  const rund = b => { const x = b.getChannelData(0), sr = b.sampleRate, a = sr * .06 | 0, n = x.length - 2 * a, m = sr * .4 | 0, o = new AudioBuffer({ length: n - m, numberOfChannels: 1, sampleRate: sr }), y = o.getChannelData(0); for (let i = 0; i < n - m; i++) y[i] = x[a + i]; for (let i = 0; i < m; i++) { const k = i / m; y[i] = x[a + i] * Math.sqrt(k) + x[a + n - m + i] * Math.sqrt(1 - k); } return o; };
  const spitze = (b, p) => { const x = b.getChannelData(0); let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < x.length; i++) x[i] *= p / m; return b; };
  let party = false;
  const alle = async () => {
    for (const [k, [n, o]] of Object.entries(S)) { try { A.echt(k, da[n] ||= rund(await lade(n)), o); A.echte = (A.echte || 0) + 1; } catch { } await new Promise(r => setTimeout(r, 60)); }
    for (const [k, [n, p]] of Object.entries(E)) try { const b = spitze(await lade(n), p); A.setz(k, k === 'stechen' ? [b] : b); A.echte++; } catch { }
  };
  const w = setInterval(() => { if (!A.bereit || G.title) return; clearInterval(w); alle(); }, 1500);
  // Die Musik der Schirmbar erst holen, wenn die Bar offen ist
  setInterval(() => { if (party || !A.bereit || !A.isOn() || !G.apres?.offen?.()) return; party = true; lade('m_party').then(b => A.echt('party', b, { v: .9, ff: 1 })).catch(() => { }); }, 3000);
}
