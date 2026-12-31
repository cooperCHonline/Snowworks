// Bilder für geräumte Strassen und den Parkplatz: strasse_a = nasser Asphalt (nahtlos), strasse_r = Schneerand mit Brocken (längs nahtlos). Der Shader steht in dorf.js (strip, Art 0), gemalt mit spiel/strasse/mal.py
{
  const a = { value: null }, r = { value: null }, k = { value: 0 }; let n = 0;
  const lade = (u, datei, quer) => { const e = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255]), 1, 1); e.needsUpdate = true; u.value = e; const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = quer ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = G.mini ? 4 : 8; t.needsUpdate = true; u.value = t; if (++n > 1) k.value = 1; }; i.src = `img/${datei}${G.mini ? '_m' : ''}.webp`; };
  G.strasseU = s => { if (!a.value) { lade(a, 'strasse_a'); lade(r, 'strasse_r', true); } s.uniforms.uSa = a; s.uniforms.uSr = r; s.uniforms.uSk = k; s.fragmentShader = 'uniform sampler2D uSa, uSr; uniform float uSk;\n' + s.fragmentShader; };
}
