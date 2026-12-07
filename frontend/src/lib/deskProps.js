// Background props for the room edges; slightly darker than the desk so they stay atmospheric.
export function buildProps({ THREE, scene, mat, glowMat, mesh, canvasTex, facet }) {
  const dim = (c) => "#" + new THREE.Color(c).multiplyScalar(0.62).getHexString();
  const pm = (c, o) => mat(dim(c), o);
  const all = new THREE.Group(), clutter = new THREE.Group();
  scene.add(all); all.add(clutter);
  const put = (geo, m, p, parent = all, noShadow = true) => mesh(geo, m, p, parent, noShadow);
  const box = (w, h, d, c, p, parent) => put(new THREE.BoxGeometry(w, h, d), pm(c), p, parent);

  // walls beside the window
  const wallM = pm("#3A2748");
  [-1, 1].forEach((s) => { box(0.18, 6.6, 0.18, "#2A1C36", [s * 2.88, 2.5, -3.2]); put(new THREE.PlaneGeometry(4, 8), wallM, [s * 4.96, 3, -3.18]); });

  // floor rug under the desk
  box(4.4, 0.012, 2.0, "#2E1A30", [0, 0.006, -0.1]);
  box(4.1, 0.014, 1.7, "#3A2140", [0, 0.008, -0.1]);

  // left: tall plant, filing cabinet, "YOUR STUFF" box
  const plantPot = new THREE.Group(); plantPot.position.set(-3.2, 0, -2.85); all.add(plantPot);
  put(facet(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8), 0), pm("#C46A4A"), [0, 0.21, 0], plantPot);
  put(new THREE.CylinderGeometry(0.02, 0.025, 0.9, 5), pm("#5A3A22"), [0, 0.85, 0], plantPot);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, y = 0.75 + (i % 5) * 0.22;
    const leaf = put(facet(new THREE.IcosahedronGeometry(0.2, 0), 0.04), pm(i % 2 ? "#4FA060" : "#3C8A4E"), [Math.cos(a) * 0.2, y, Math.sin(a) * 0.15], plantPot);
    leaf.scale.set(0.7, 1.5, 0.5); leaf.rotation.set(0.4, a, 0.5);
  }
  const cab = new THREE.Group(); cab.position.set(-2.85, 0, -2.5); clutter.add(cab);
  box(0.52, 1.05, 0.55, "#7C8596", [0, 0.525, 0], cab);
  [0.3, 0.62].forEach((y) => { box(0.46, 0.27, 0.02, "#8E97A8", [0, y, 0.28], cab); box(0.12, 0.03, 0.03, "#C9CED8", [0, y + 0.05, 0.3], cab); });
  const drawer = new THREE.Group(); drawer.position.set(0, 0.9, 0.12); cab.add(drawer);
  box(0.46, 0.25, 0.5, "#8E97A8", [0, 0, 0], drawer);
  box(0.12, 0.03, 0.03, "#C9CED8", [0, 0.05, 0.26], drawer);
  [-0.12, 0, 0.1].forEach((x, i) => box(0.02, 0.2, 0.36, ["#F4EBDD", "#FFD98A", "#F4EBDD"][i], [x, 0.12, 0], drawer));
  const stuffTex = canvasTex(256, 96, () => {});
  const drawStuff = () => {
    const g = stuffTex.image.getContext("2d");
    g.fillStyle = "#B8875A"; g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#2A1A12"; g.font = '34px "Russo One", system-ui, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("YOUR STUFF", 128, 50); stuffTex.needsUpdate = true;
  };
  const crate = new THREE.Group(); crate.position.set(-2.85, 1.05, -2.38); crate.rotation.y = 0.18; clutter.add(crate);
  box(0.62, 0.4, 0.44, "#B8875A", [0, 0.2, 0], crate);
  put(new THREE.PlaneGeometry(0.56, 0.21), new THREE.MeshStandardMaterial({ map: stuffTex, flatShading: true, roughness: 0.9, color: new THREE.Color(0.8, 0.8, 0.8) }), [0, 0.22, 0.222], crate);
  box(0.62, 0.02, 0.2, "#A27548", [0, 0.44, 0.24], crate).rotation.x = -0.9;
  put(facet(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 7), 0), pm("#D07A5A"), [-0.14, 0.45, -0.04], crate);
  for (let i = 0; i < 4; i++) { const l = put(facet(new THREE.IcosahedronGeometry(0.08, 0), 0.02), pm("#4FA060"), [-0.14 + Math.cos(i * 1.6) * 0.05, 0.58 + i * 0.03, -0.04], crate); l.scale.set(0.8, 1.5, 0.8); }
  put(new THREE.CylinderGeometry(0.07, 0.065, 0.15, 9), pm("#F7F1E8"), [0.15, 0.45, 0.02], crate).rotation.z = -0.35;

  // right: water cooler, coat stand, paper boxes
  const cooler = new THREE.Group(); cooler.position.set(3.62, 0, -2.2); all.add(cooler);
  box(0.42, 0.9, 0.42, "#E6E2EC", [0, 0.45, 0], cooler);
  box(0.1, 0.06, 0.06, "#4C6FD1", [-0.08, 0.7, 0.23], cooler); box(0.1, 0.06, 0.06, "#E0434E", [0.08, 0.7, 0.23], cooler);
  const jugM = new THREE.MeshStandardMaterial({ color: new THREE.Color("#7FC8FF").convertSRGBToLinear().multiplyScalar(0.8), transparent: true, opacity: 0.55, roughness: 0.15, flatShading: true });
  put(new THREE.CylinderGeometry(0.19, 0.19, 0.48, 10), jugM, [0, 1.15, 0], cooler);
  const bubbles = Array.from({ length: 5 }, (_, i) => { const b = put(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshBasicMaterial({ color: "#E8F6FF", transparent: true, opacity: 0.8 }), [(i - 2) * 0.05, 0.95, (i % 2) * 0.05 - 0.02], cooler); b.userData.o = i / 5; return b; });
  const stand = new THREE.Group(); stand.position.set(4.15, 0, -2.8); clutter.add(stand);
  put(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 6), pm("#5A3828"), [0, 0.93, 0], stand);
  put(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 8), pm("#5A3828"), [0, 0.02, 0], stand);
  [0, 2.1, 4.2].forEach((a) => put(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), pm("#5A3828"), [Math.cos(a) * 0.08, 1.78, Math.sin(a) * 0.08], stand).rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8));
  const scarf = put(new THREE.BoxGeometry(0.12, 0.62, 0.05), pm("#FF7FB0"), [0.1, 1.45, 0.04], stand); scarf.rotation.z = 0.12;
  box(0.14, 0.06, 0.06, "#FFB067", [0.1, 1.76, 0.04], stand);
  const papers = new THREE.Group(); papers.position.set(3.0, 0, -2.75); papers.rotation.y = -0.3; clutter.add(papers);
  [[0.5, 0.3, "#A9825A", 0], [0.48, 0.28, "#98704A", 0.06], [0.44, 0.26, "#B4906A", -0.1]].forEach(([w, h, c, r], i) => {
    const b = box(w, h, 0.36, c, [0, 0.15 + i * 0.29, 0], papers); b.rotation.y = r;
    box(w + 0.01, 0.03, 0.37, "#E9D9BF", [0, 0.29 + i * 0.29, 0], papers).rotation.y = r;
  });

  // wall: poster, clock, corkboard
  const posterTex = canvasTex(256, 340, () => {});
  const drawPoster = () => {
    const g = posterTex.image.getContext("2d");
    g.fillStyle = "#F4EBDD"; g.fillRect(0, 0, 256, 340);
    g.fillStyle = "#2A1C36"; g.font = '30px "Russo One", system-ui, sans-serif'; g.textAlign = "center";
    g.fillText("EMPLOYEE", 128, 46); g.font = '22px "Russo One", system-ui, sans-serif'; g.fillText("OF THE MONTH", 128, 76);
    g.fillStyle = "#D9D0F0"; g.beginPath(); g.roundRect ? g.roundRect(58, 104, 140, 130, 26) : g.rect(58, 104, 140, 130); g.fill();
    g.fillStyle = "#1A1430"; g.fillRect(78, 128, 100, 72);
    g.fillStyle = "#8FE3FF"; g.fillRect(98, 146, 16, 22); g.fillRect(142, 146, 16, 22); g.fillRect(110, 182, 36, 6);
    g.fillStyle = "#FFB067"; g.beginPath(); g.arc(128, 96, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#FFB067"; g.font = '26px "Russo One", system-ui, sans-serif'; g.fillText("★ ★ ★", 128, 290);
    posterTex.needsUpdate = true;
  };
  const poster = new THREE.Group(); poster.position.set(-3.3, 2.25, -3.08); clutter.add(poster);
  box(0.68, 0.88, 0.04, "#2A1C36", [0, 0, 0], poster);
  put(new THREE.PlaneGeometry(0.58, 0.77), new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.9, color: new THREE.Color(0.8, 0.8, 0.8) }), [0, 0, 0.025], poster);

  const clock = new THREE.Group(); clock.position.set(3.3, 2.75, -3.08); all.add(clock);
  put(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), pm("#2A1C36"), [0, 0, 0], clock).rotation.x = Math.PI / 2;
  put(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), pm("#F4EBDD"), [0, 0, 0.005], clock).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box(0.015, i % 3 ? 0.025 : 0.05, 0.01, "#2A1C36", [Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.04], clock).rotation.z = -a; }
  const hand = (len, wid, c, z) => { const g = new THREE.Group(); g.position.z = z; clock.add(g); box(wid, len, 0.01, c, [0, len / 2 - 0.02, 0], g); return g; };
  const hourH = hand(0.11, 0.025, "#2A1C36", 0.045), minH = hand(0.17, 0.016, "#2A1C36", 0.05), secH = hand(0.18, 0.006, "#E0434E", 0.055);
  hourH.rotation.z = -1.2; minH.rotation.z = -3.6;

  const cork = new THREE.Group(); cork.position.set(3.62, 1.9, -3.08); clutter.add(cork);
  box(0.74, 0.52, 0.03, "#5A3828", [0, 0, 0], cork);
  box(0.68, 0.46, 0.035, "#B98A5A", [0, 0, 0.005], cork);
  [["#FFD98A", -0.2, 0.08, 0.1], ["#FF9EC4", 0.02, 0.1, -0.08], ["#8FE3FF", 0.2, -0.06, 0.12], ["#C9F29B", -0.08, -0.1, -0.15]].forEach(([c, x, y, r]) => {
    const n = put(new THREE.PlaneGeometry(0.16, 0.16), pm(c), [x, y, 0.026], cork); n.rotation.z = r;
    put(new THREE.SphereGeometry(0.014, 5, 4), pm("#E0434E"), [x, y + 0.06, 0.03], cork);
  });

  // warm string lights sagging along the window's top bar
  const lights = new THREE.Group(); all.add(lights);
  const bulbs = [], pts = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26, x = -2.8 + u * 5.6, y = 3.16 - Math.sin(u * Math.PI * 3) ** 2 * 0.12;
    pts.push(new THREE.Vector3(x, y, -3.08));
    if (i % 2 === 0) {
      const m = glowMat(["#FFD27A", "#FFB067", "#FFE6B0"][i % 3], 1.2);
      const b = put(new THREE.SphereGeometry(0.032, 6, 4), m, [x, y - 0.04, -3.06], lights);
      b.userData.ph = i * 1.7; bulbs.push(b);
    }
  }
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#3A2A30" }));
  lights.add(wire);
  const lightsHit = put(new THREE.BoxGeometry(5.7, 0.32, 0.1), new THREE.MeshBasicMaterial(), [0, 3.1, -3.06], lights);
  lightsHit.material.visible = false;

  const redraw = () => { drawStuff(); drawPoster(); };
  redraw();
  let low = false, portraitOn = false;
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const targets = { poster, clock, cooler, stand, plant: plantPot, lights };
  // Soft warm glow on the hovered prop, so players find what's tappable.
  const glowT = new THREE.Color("#FFB067").convertSRGBToLinear();
  let hovered = null;
  const glowOf = (k) => { const ms = []; targets[k].traverse((o) => { if (o.isMesh && o.material?.emissive && o !== lightsHit) ms.push(o.material); }); return ms; };
  const glowMats = {};
  const setGlow = (k, v) => (glowMats[k] = glowMats[k] || glowOf(k)).forEach((m) => {
    if (!m.userData.e0) m.userData.e0 = { c: m.emissive.clone(), i: m.emissiveIntensity };
    if (v > 0) { m.emissive.copy(glowT); m.emissiveIntensity = m.userData.e0.i > 0.5 ? m.userData.e0.i + v * 4 : v; } else { m.emissive.copy(m.userData.e0.c); m.emissiveIntensity = m.userData.e0.i; }
  });
  return {
    redraw,
    // Which tappable prop (poster, clock, cooler) the ray hits, if any.
    hit: (ray) => Object.keys(targets).find((k) => shown(targets[k]) && ray.intersectObject(targets[k], true).length) || null,
    setPortrait: (p) => { portraitOn = p; clutter.visible = !p && !low; },
    setLow: (v) => { low = v; clutter.visible = !portraitOn && !low; },
    setHover: (k) => { if (k === hovered) return; if (hovered) setGlow(hovered, 0); hovered = k; },
    update: (t, dt, mode, red) => {
      const fast = mode === "scan";
      if (!red) {
        secH.rotation.z -= dt * (fast ? 14 : 1.05);
        minH.rotation.z -= dt * (fast ? 2.4 : 0.02);
        hourH.rotation.z -= dt * (fast ? 0.2 : 0.002);
        bubbles.forEach((b) => { const q = (t * 0.22 + b.userData.o) % 1; b.position.y = 0.95 + q * 0.4; b.material.opacity = 0.8 * Math.sin(q * Math.PI); });
        bulbs.forEach((b) => { b.material.emissiveIntensity = (hovered === "lights" ? 2.2 : 0.9) + 0.5 * Math.sin(t * 0.9 + b.userData.ph); });
      }
      if (hovered && hovered !== "lights") setGlow(hovered, red ? 0.25 : 0.2 + 0.1 * Math.sin(t * 4));
    },
  };
}
