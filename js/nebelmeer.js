// Nebelmeer: An vielen Tagen liegt im tiefen Tal südlich vom Dorf eine Nebeldecke. Dorf und Skigebiet liegen darüber in der Sonne.
// Am Morgen steht der Nebel hoch und dicht, über Mittag sinkt er und reisst auf, am Abend steigt er wieder. An klaren Tagen sieht man bis zum See.
// Farben: uHor und uZen sind schon Bildschirmwerte (wie beim Himmel und beim See), darum ohne Umrechnung am Schluss. Die Dunstfarbe von three.js (fogColor) wird darum nicht benutzt, nur die Dichte.
// Kostet fast nichts: eine grosse Fläche (in «hoch» zwei) mit einem kleinen Programm. Wo der Nebel dünn ist, franst er am Hang aus (Höhenbild G.talH aus world.js)
{
  let L = [], U = null, hoehe = -26, dicht = 0, bereit = false;
  const zufall = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // Plan für einen Tag und eine Uhrzeit: [Höhe der Decke in Metern, Dichte 0 bis 1]. Tag 1 hat immer Nebel, danach rund zwei von drei Tagen
  const plan = (tag, h) => { const s = tag === 1 || zufall(tag) > .34 ? .78 + .22 * zufall(tag + 50) : 0, mittag = clamp(1 - Math.abs(h - 13.5) / 5.5, 0, 1), m = mittag * mittag * (3 - 2 * mittag); return [-23 - 15 * m - (1 - s) * 8, s * (1 - .22 * m)]; };
  const bau = () => { bereit = true; if (!G.talH || !G.scene || !G.noiseTex) return; const W = G.U; U = { uN: { value: G.noiseTex }, uH: { value: G.talH }, uTime: W.uTime, uSunDir: W.uSunDir, uHor: W.uHor, uZen: W.uZen, uSunCol: W.uSunCol, uFogSun: W.uFogSun, uDicht: { value: 0 }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } };
    const g = new THREE.PlaneGeometry(17000, 17000, 1, 1).rotateX(-Math.PI / 2);
    for (let k = 0; k < (G.low ? 1 : 2); k++) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, /* Schneefall und Nebelwetter decken auch das Nebelmeer zu */ uniforms: { ...U, uLage: { value: k } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `precision highp float; varying vec3 vW; uniform sampler2D uN, uH; uniform float uTime, uDicht, uLage, fogDensity; uniform vec3 uSunDir, uHor, uZen, uSunCol, uFogSun;
        float ballen(vec2 p, vec2 zug){ vec2 d = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6); return texture2D(uN, (p.yx - zug * 1.6) * .00047 + .37).g * .7 + texture2D(uN, (d + zug * .6) * .00143 + .11).b * .3; } // zweite Lage gedreht, damit sich nichts regelmässig wiederholt
        void main(){
          float tief = vW.y - texture2D(uH, clamp((vW.xz - vec2(0., -240.)) / 10240. + .5, 0., 1.)).r; // so hoch liegt der Nebel hier über dem Boden
          vec2 zug = vec2(uTime * 1.5, uTime * .6) + uLage * 310.; float gross = texture2D(uN, (vW.xz + zug) * .00019).r; vec2 q = vW.xz; float n = ballen(q, zug);
          // Die Decke ist dicht, wo sie liegt. Weniger Nebel heisst: Sie liegt tiefer und reisst auf. Am Hang franst sie aus
          float decke = smoothstep(0., 26., tief + (gross - .5) * 30. + (n - .5) * 16. - (1. - uDicht) * 42. - uLage * 9.) * (uLage > .5 ? smoothstep(.5, .72, n) * .45 : .97);
          ${G.mini ? 'float licht = n;' : 'vec2 sd = normalize(uSunDir.xz + vec2(1e-4)); float licht = clamp(.5 + (n - ballen(q + sd * 80., zug)) * 2.4, 0., 1.);'}
          vec3 V = vW - cameraPosition; float weit = length(V); V /= weit;
          float sm = max(uSunCol.r, max(uSunCol.g, uSunCol.b)); vec3 sonne = sm > .001 ? uSunCol / sm : vec3(1.);
          vec3 hell = mix(uHor, vec3(1.), .5) * mix(vec3(1.), sonne, .2) * 1.04, schatten = mix(hell, mix(uHor, uZen, .45) * .93, .4);
          vec3 c = mix(schatten, hell, .15 + .85 * licht * (.5 + .5 * smoothstep(-.05, .25, uSunDir.y))); // weiche Ballen mit bläulichem Schatten
          c += uFogSun * pow(max(dot(V, uSunDir), 0.), 7.) * .22; // gegen die Sonne leuchtet er
          c = mix(c, uHor, smoothstep(2600., 7200., weit) * .8); float fd = fogDensity * weit * 1.6; c = mix(c, uHor, 1. - exp(-fd * fd)); // Dunst bei Schneefall, gleiche Farbe wie der Horizont
          gl_FragColor = vec4(c, decke * smoothstep(0., .12, uDicht) * (1. - smoothstep(6800., 8400., weit)));
        }` });
      const o = new THREE.Mesh(g, m); o.position.set(0, hoehe + k * 7, -240); o.renderOrder = -4 + k; o.frustumCulled = false; o.visible = false; o.matrixAutoUpdate = true; G.scene.add(o); L.push(o); } };
  const tick = h => { if (!bereit) bau(); if (!L.length) return; const [zh, zd] = G.nebelFest || plan(G.day || 1, h), f = L[0].visible && !G.nebelFest ? .02 : 1; hoehe += (zh - hoehe) * f; dicht += (zd - dicht) * f; U.uDicht.value = dicht; L.forEach((o, k) => { o.visible = dicht > .02; o.position.y = hoehe + k * 7; }); };
  const alt = G.setTime; G.setTime = (h, ...a) => { const r = alt(h, ...a); try { tick(h); } catch (e) { L = []; console.warn('Nebelmeer', e); } return r; };
  G.nebelmeer = { plan, stand: () => [hoehe, dicht], netze: () => L }; // G.nebelFest = [Höhe, Dichte] stellt ihn für Bilder und Tests fest ein
}
