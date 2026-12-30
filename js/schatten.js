// Ruhiger Schatten auf Handy und Tablet: Die Umgebung wird wie bisher nur jedes dritte bis fünfte Bild neu gerechnet und als Kopie aufbewahrt.
// Du selbst und dein Fahrzeug kommen in jedem Bild frisch dazu. Früher blieb der eigene Schatten beim Laufen stehen und sprang nach
{
  let an = null, lager = null, gl, ziel, grp; const P = G.player;
  const kopie = (a, b) => { const R = G.ren, S = R.state, p = R.properties, w = a.width; S.setScissorTest(false); S.bindFramebuffer(gl.READ_FRAMEBUFFER, p.get(a).__webglFramebuffer); S.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.get(b).__webglFramebuffer); gl.blitFramebuffer(0, 0, w, a.height, 0, 0, w, a.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); S.bindFramebuffer(gl.READ_FRAMEBUFFER, null); S.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); };
  G.schattenRuhig = () => {
    const R = G.ren, sm = R.shadowMap, o = sm.render; gl = R.getContext(); if (an !== null || !G.low || !gl.blitFramebuffer || !R.properties || !G.ichSchatten) return; an = true; ziel = new THREE.Vector3(NaN); grp = new THREE.Group();
    sm.render = function (L, S, C) {
      const sun = G.light.sun, sh = sun.shadow, ich = G.ichSchatten, v = P.veh?.[P.mode]?.m; if (!an || G.ohneSchatten || G.title || !sun.castShadow || !sh.autoUpdate || !(ich.count || v)) { ziel.x = NaN; return o.call(sm, L, S, C); }
      const voll = sm.needsUpdate || sm.autoUpdate || !lager || !sh.map || !ziel.equals(sun.target.position);
      if (voll) { sm.needsUpdate = true; const vis = v?.visible; if (v) v.visible = false; o.call(sm, L, S, C); if (v) v.visible = vis; if (!sh.map) return; ziel.copy(sun.target.position);
        const neu = !lager || lager.width !== sh.map.width; if (neu) { lager?.dispose(); lager = new THREE.WebGLRenderTarget(sh.map.width, sh.map.height); const d = lager.depthTexture = new THREE.DepthTexture(sh.map.width, sh.map.height, sh.map.depthTexture.type); d.format = sh.map.depthTexture.format; R.initRenderTarget(lager); while (gl.getError()) ; }
        const alt = R.getRenderTarget(); kopie(sh.map, lager); R.setRenderTarget(alt); if (neu && gl.getError()) { an = false; return; } }
      else { const alt = R.getRenderTarget(); kopie(lager, sh.map); R.setRenderTarget(alt); }
      // Nur dich und dein Fahrzeug dazuzeichnen: ohne zu leeren und mit derselben Sonne wie die Kopie
      grp.children = v ? [ich, v] : [ich]; const leeren = R.clear, typ = sm.autoUpdate; sh.updateMatrices = () => { }; R.clear = () => { }; sm.needsUpdate = true; try { o.call(sm, [sun], grp, C); } finally { delete sh.updateMatrices; R.clear = leeren; sm.needsUpdate = false; grp.children = []; }
    };
  };
  G.schattenTest = () => ({ an, lager: lager?.width });
}
