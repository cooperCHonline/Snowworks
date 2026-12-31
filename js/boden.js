// Boden ohne Schnee: herbstliche Bergwiese und Kiesplatz (Bilder und Höhe gerechnet mit spiel/boden/mal.py, kachelbar).
// Der Schnee füllt zuerst die Vertiefungen: Je weniger Schnee, desto mehr Halme und Steine schauen heraus. Darum ist der Rand nie ein weicher Farbfleck
{
  const B = G.bodenBild = { wiese: { value: null }, kies: { value: null }, hoehe: { value: null }, da: { value: 0 } }; let l = 0;
  const laden = () => { if (l) return; l = 1; let n = 3; for (const k of ['wiese', 'kies', 'hoehe']) { const q = new Image(); q.onload = () => { const t = new THREE.Texture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(G.mini ? 4 : 8, G.ren.capabilities.getMaxAnisotropy()); t.needsUpdate = true; B[k].value = t; if (!--n) B.da.value = 1; }; q.src = `img/boden_${k}${G.mini ? '_m' : ''}.webp`; } };
  // In den Shader einsetzen, vor G.kreisU: bodenHol liefert Farbe und Höhe (0 tief, 1 hoch), kanal 0 Wiese, 1 Kies. Zwei gedrehte Lagen wechseln sich ab, damit man die Kachel nicht sieht
  G.bodenU = s => { if (!B.hoehe.value) for (const k of ['wiese', 'kies', 'hoehe']) { const e = new THREE.DataTexture(new Uint8Array([90, 84, 70, 255]), 1, 1); e.needsUpdate = true; B[k].value = e; } laden();
    s.uniforms.uGw = B.wiese; s.uniforms.uGk = B.kies; s.uniforms.uGh = B.hoehe; s.uniforms.uGd = B.da;
    s.fragmentShader = `uniform sampler2D uGw, uGk, uGh; uniform float uGd; vec3 snBar = vec3(1.); // snBar: wie stark der Boden das Lampenlicht zurückwirft
      vec4 bodenHol(float kanal, vec2 p, float wo){ vec2 a = p * (kanal < .5 ? .31 : .42), b = vec2(a.x * .82 + a.y * .57, a.y * .82 - a.x * .57) * .87 + .37; vec3 ha = texture2D(uGh, a).rgb, hb = texture2D(uGh, b).rgb; float x = kanal < .5 ? ha.r : ha.g, y = kanal < .5 ? hb.r : hb.g, m = smoothstep(-.12, .12, (wo - .44) * 5. + (y - x) * .5);
        vec3 c = kanal < .5 ? mix(texture2D(uGw, a).rgb, texture2D(uGw, b).rgb, m) : mix(texture2D(uGk, a).rgb, texture2D(uGk, b).rgb, m); return vec4(c * c, mix(x, y, m)); }
      float bodenFrei(float h, float anteil, float weit){ float w = mix(.09, .42, smoothstep(6., 48., weit)); return smoothstep(-w, w, h - (1. + w - anteil * (1. + 2. * w))); }\n` + s.fragmentShader; };
}
