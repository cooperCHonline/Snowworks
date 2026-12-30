// Charakter wählen: gleiche Figur und gleiche Rechenarbeit, nur Farben, Helm, Brille und Schuhe sind anders. Muster siehe people.js (schnitt 7 bis 12)
{
  const L = (name, j, a, p, h, brille, schuh, haut, haar, x) => ({ name, mach: () => { const c = q => new THREE.Color(q), t = q => { const k = c(q); return [k.r, k.g, k.b]; }; return { j: c(j), a: c(a), p: c(p), h: c(h), l: t(brille), b: t(schuh), s: haut, g: t(haar), steppt: false, bits: 1, ...x }; } });
  const HELL = [.62, .37, .26], BRAUN = [.55, .31, .20];
  G.CHARAKTER = [
    L('Bergbahn', 0xe8701a, 0x1d2430, 0x1d2430, 0xf4f4f2, 0x3a9fd8, 0x3c4048, HELL, 0x5a4030, {}),
    L('Pistenpatrouille', 0xc8141c, 0x1b3f73, 0x16181d, 0xd8401c, 0xc9d24a, 0x565b62, BRAUN, 0x6b4226, { schnitt: 10, bits: 1 | 32 }),
    L('Skischule', 0xf2d411, 0x1660b8, 0xf2d411, 0x1a1b1e, 0x12b08a, 0x1c1d20, HELL, 0x4a3324, { schnitt: 7 }),
    L('Pistendienst', 0x15171b, 0xb8f01c, 0x15171b, 0x84888e, 0xa02bd0, 0x2a2d30, HELL, 0xa8a39c, { schnitt: 9, bits: 1 }),
    L('Nachtschicht', 0x1e1f23, 0xc9a86a, 0x1e1f23, 0x34363b, 0x23262c, 0x17181b, BRAUN, 0x3a2a20, { schnitt: 11, bits: 1 | 4 }),
    L('Pistenrettung', 0x15161a, 0xff5a14, 0x15161a, 0xf2f2f0, 0xf08a1c, 0xf0501a, HELL, 0x5a3c28, { schnitt: 8 }),
    L('Rote Skischule', 0xd0121c, 0xf2f2f0, 0xd0121c, 0x1a5fc0, 0x1c3fd0, 0xe8e8e6, BRAUN, 0x3a2a20, { schnitt: 12 })];
}
