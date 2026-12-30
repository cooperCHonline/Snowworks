// Gehen und Rennen: ein runder Schritt. Der Fuss am Boden zieht so schnell nach hinten, wie die Figur vorwärts kommt, das andere Bein schwingt weich nach vorne.
// Keine Knicke: Alles sind glatte Kurven, die ohne Sprung in den nächsten Schritt übergehen
{
  const { lerp, ss } = G, PI = Math.PI;
  G.schritt = v => .85 + .95 * Math.sqrt(Math.max(0, v)); // Schritte pro Sekunde bei v Metern pro Sekunde
  const form = v => { const r = ss(2.1, 4.3, v), st = lerp(.60, .37, r), weg = v * 2 / G.schritt(v) * st; return { r, st, vo: Math.min(lerp(.23, .25, r), weg * .44), hi: Math.min(lerp(.29, .43, r), weg * .56) }; };
  // Zeitpunkt, an dem ein Fuss aufsetzt (für das Trittgeräusch), als Teil eines Schritts 0..1
  G.auftritt = v => (.5 - form(v).st + 2) % 1;
  // q = Grundhaltung aus people.js, ph = Schritt (2 PI = links und rechts), v = Tempo, a = wie stark 0..1
  G.gang = (q, ph, v, a) => { const { r, st, vo, hi } = form(v), c0 = Math.cos(ph), s0 = Math.sin(ph), c2 = Math.cos(2 * ph), ca = Math.cos(ph - .22), schnell = ss(4, 8, v);
    const h = lerp(.902 - .013 * c2, .872 + .026 * c2, r), mix = (x, y) => x + (y - x) * a; q.h = [mix(q.h[0], s0 * lerp(.018, .008, r)), mix(q.h[1], h), mix(q.h[2], .02 * r)];
    q.hr = [(.02 + .05 * r) * a, -c0 * lerp(.10, .15, r) * a, s0 * lerp(.032, .022, r) * a]; q.c = [q.c[0] + (.04 + .13 * r + .05 * schnell) * a, ca * lerp(.15, .25, r) * a, -s0 * .028 * a];
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; let u = (ph - PI / 2 + (i ? 0 : PI)) / (2 * PI) + st / 2; u -= Math.floor(u); let z, y = 0, k; const auf = -lerp(.22, .04, r), ab = lerp(.50, .72, r);
      if (u < st) { const w = u / st; z = lerp(vo, -hi, w - .0605 * Math.sin(2 * PI * w)); k = auf * (1 - ss(0, .28, w)) + ab * ss(.46, 1, w) * .92 + ab * .08 * w * w; }
      else { const w = (u - st) / (1 - st), m = -(vo + hi) / st * (1 - st) * .62, w2 = w * w, w3 = w2 * w, b = Math.sin(PI * w ** .82); z = (2 * w3 - 3 * w2 + 1) * -hi + (w3 - 2 * w2 + w) * m + (3 * w2 - 2 * w3) * vo + (w3 - w2) * m; y = b * b * lerp(.055, .23 + .10 * schnell, r); k = lerp(ab, auf, ss(.12, .92, w)) + r * .55 * Math.sin(PI * Math.min(1, w / .8)) ** 2; }
      y += .125 * Math.sin(Math.max(0, k)); z += .05 * (1 - Math.cos(k)); q.f[i] = [mix(q.f[i][0], s * lerp(.082, .062, r)), mix(q.f[i][1], .10 + y), mix(q.f[i][2], z), s * lerp(.09, .04, r) * a, mix(q.f[i][4], k), 0];
      const w = s * ca, A = q.a[i]; q.a[i] = [mix(A[0], w * lerp(.40, .66, r) + lerp(-.05, .14, r)), 0, s * mix(.18, lerp(.17, .24, r)), mix(A[3], lerp(-.36, -1.45, r) - (.5 - .5 * w) * lerp(.24, .30, r))]; }
    return q; };
}
