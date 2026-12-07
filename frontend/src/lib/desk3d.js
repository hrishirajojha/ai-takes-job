import { buildProps } from "./deskProps";
const SHOTS = {
  wide: { pos: [0.15, 1.95, 5.2], look: [0.1, 1.55, 0], fov: 30 },
  you: { pos: [-0.1, 2.25, 3.6], look: [-0.42, 1.98, -0.35], fov: 28 },
  bot: { pos: [1.55, 1.9, 3.7], look: [0.8, 1.5, 0.3], fov: 28 },
  tools: { pos: [0.75, 2.45, 5.7], look: [0.8, 2.45, -0.5], fov: 34 },
  tool: { pos: [0.55, 1.95, 4.3], look: [0.15, 1.62, 0.8], fov: 28 },
  title: { pos: [0.9, 1.95, 5.2], look: [0.85, 1.45, 0], fov: 30 },
  monitor: { pos: [1.47, 1.66, 1.38], look: [2.2, 1.64, -0.15], fov: 34 },
  items: { pos: [0.15, 1.95, 5.2], look: [0.1, 1.55, 0], fov: 30 },
  result: { pos: [0.15, 2.05, 5.2], look: [0.15, 1.68, 0], fov: 30 },
};
const EXTRA = { title: [1.4, 1.18], items: [1.05, 0.95] };
const ITEM_POS = [[0.5, 1.95, 0.6], [1.35, 2.08, 0.3], [2.2, 1.72, 0.2]];
const ITEM_POS_TALL = [[-0.75, 1.25, 1.1], [0.3, 1.55, 1.15], [1.2, 1.25, 1.1]];
const IS = 1.4;
export const ITEM_COLORS = ["#8FE3FF", "#FF9EC4", "#FFB067"];
const BOT_HOME = [0.8, 1.5, 0.3];
const YOU_C = [-0.5, -0.4];
const MIN_GAP = 1.2;
const HOMES = [[0.3, 3.3, -0.7], [1.1, 3.45, -0.9], [1.9, 3.28, -0.7]];
const HOMES_TALL = [[0.35, 3.25, -0.7], [0.95, 3.4, -0.9], [1.55, 3.25, -0.7]];
const TOP_PX = 112;
const PLATE_X = -0.1;
const MUG_HOME = [-1.1, 0, 0.72];

export const loadLogo = (url, name) => new Promise((res) => {
  if (!url) return res(null);
  const img = new Image(); img.crossOrigin = "anonymous";
  img.onload = () => (img.decode ? img.decode().catch(() => null) : Promise.resolve()).then(() => res(img.naturalWidth ? img : null));
  img.onerror = () => { console.warn(`[logo] failed for ${name}: ${url}`); res(null); };
  img.src = url;
});

export const drawBadge = (c, name, col, logo) => {
  const x = c.getContext("2d"), W = c.width, H = c.height, strip = 14;
  x.clearRect(0, 0, W, H); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, W, H); x.fillStyle = col; x.fillRect(0, 0, W, strip);
  if (logo) {
    const aw = W * 0.8, ah = (H - strip) * 0.8, iw = logo.naturalWidth, ih = logo.naturalHeight, sc = Math.min(aw / iw, ah / ih);
    x.drawImage(logo, W / 2 - (iw * sc) / 2, strip + (H - strip) / 2 - (ih * sc) / 2, iw * sc, ih * sc);
    return;
  }
  let fs = name.length > 8 ? 30 : 34; x.font = fs + 'px "Russo One", system-ui, sans-serif';
  while (x.measureText(name).width > W - 12 && fs > 16) { fs -= 2; x.font = fs + 'px "Russo One", system-ui, sans-serif'; }
  x.fillStyle = "#17111C"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name, W / 2, strip + (H - strip) / 2 + 2);
};

let api = null;
const noop = () => {};
export const desk = new Proxy({}, { get: (_, k) => (api && api[k]) || noop });

const fontsReady = () => (document.fonts ? document.fonts.ready.then(() => Promise.all(['32px "Russo One"', '32px "Computer Robot"', '32px "Belgiano Serif"', '32px "Patrick Hand"'].map((f) => document.fonts.load(f)))).catch(() => null).then(() => document.fonts.ready) : Promise.resolve());
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (k) => 1 - Math.pow(1 - k, 3);
const easeBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

export function mountDesk(canvas) {
  const THREE = window.THREE;
  if (!THREE) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return noop;
  }
  const L = (c) => new THREE.Color(c).convertSRGBToLinear();
  // Phones render at a lower pixel ratio; weak phones start in lite mode (see tier below).
  const coarse = window.matchMedia("(pointer: coarse)").matches || Math.min(window.screen.width, window.screen.height) < 560;
  const weak = coarse && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  let dprCap = weak ? 1.25 : coarse ? 1.5 : 2;
  const dpr = () => Math.min(window.devicePixelRatio || 1, dprCap);
  renderer.setPixelRatio(dpr());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = L("#120C1E");
  scene.fog = new THREE.Fog(L("#120C1E"), 14, 26);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  // ---------- helpers ----------
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function facet(geo, amp) {
    const pos = geo.attributes.position, map = {}, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const k = v.x.toFixed(3) + "," + v.y.toFixed(3) + "," + v.z.toFixed(3);
      if (map[k] === undefined) map[k] = (rnd() - 0.5) * amp;
      const len = v.length() || 1;
      v.multiplyScalar((len + map[k]) / len);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const mat = (c, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ flatShading: true, roughness: 0.78, metalness: 0 }, o)); m.color = L(c); if (o.emissive) m.emissive = L(o.emissive); return m; };
  const glowMat = (c, k = 1.6) => new THREE.MeshStandardMaterial({ color: L(c), emissive: L(c), emissiveIntensity: k, flatShading: true });
  function mesh(geo, m, p, parent, noShadow) { const x = new THREE.Mesh(geo, m); if (p) x.position.set(p[0], p[1], p[2]); x.castShadow = !noShadow; x.receiveShadow = true; (parent || scene).add(x); return x; }
  function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), c); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }

  // ---------- sky + city ----------
  const skyTex = canvasTex(1024, 640, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 640);
    grad.addColorStop(0, "#1B1240"); grad.addColorStop(0.35, "#4A2378"); grad.addColorStop(0.62, "#A63F86"); grad.addColorStop(0.82, "#F0786A"); grad.addColorStop(1, "#FFB27A");
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 640);
    const sun = g.createRadialGradient(560, 600, 0, 560, 600, 260);
    sun.addColorStop(0, "rgba(255,226,170,.95)"); sun.addColorStop(0.25, "rgba(255,170,120,.55)"); sun.addColorStop(1, "rgba(255,140,120,0)");
    g.fillStyle = sun; g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(255,240,255," + (0.25 + rnd() * 0.6) + ")"; const s = rnd() < 0.85 ? 2 : 3; g.fillRect(rnd() * 1024, rnd() * 230, s, s); }
    let x = -20; while (x < 1040) { const w = 50 + rnd() * 70, h = 120 + rnd() * 170; g.fillStyle = "#3B2152"; g.fillRect(x, 640 - h, w, h); x += w + 6; }
    x = -30; while (x < 1040) {
      const w = 70 + rnd() * 90, h = 150 + rnd() * 260; g.fillStyle = "#140B22"; g.fillRect(x, 640 - h, w, h);
      for (let wy = 640 - h + 16; wy < 625; wy += 24) {
        for (let wx = x + 10; wx < x + w - 12; wx += 20) {
          const r = rnd();
          if (r > 0.74) { g.fillStyle = r > 0.94 ? "#8FE3FF" : (r > 0.86 ? "#FFB067" : "#FFD98A"); g.fillRect(wx, wy, 8, 10); }
        }
      }
      x += w + 14;
    }
  });
  mesh(new THREE.PlaneGeometry(11, 6.6), new THREE.MeshBasicMaterial({ map: skyTex, fog: false, toneMapped: false }), [0, 2.5, -3.4], null, true);
  mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: L("#140B22"), fog: false, toneMapped: false }), [0, 4, -3.6], null, true);
  mesh(new THREE.PlaneGeometry(11, 4), new THREE.MeshBasicMaterial({ color: L("#1B1240"), fog: false, toneMapped: false }), [0, 7.79, -3.41], null, true);
  const frameM = mat("#2A1C36");
  [-2.7, 0, 2.7].forEach((x) => mesh(new THREE.BoxGeometry(0.16, 6.6, 0.16), frameM, [x, 2.5, -3.25]));
  mesh(new THREE.BoxGeometry(11, 0.16, 0.16), frameM, [0, 3.25, -3.25]);
  mesh(new THREE.BoxGeometry(11, 0.5, 0.5), mat("#2A1C36"), [0, 0.2, -3.1]);

  // bokeh discs
  const bokehTex = canvasTex(64, 64, (g) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,.95)"); rg.addColorStop(0.7, "rgba(255,255,255,.55)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  });
  const sprite = (col, op) => new THREE.Sprite(new THREE.SpriteMaterial({ map: bokehTex, color: L(col), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
  const bokeh = [];
  for (let i = 0; i < 22; i++) {
    const col = ["#FFD27A", "#FFB067", "#8FE3FF", "#FF9EC4", "#C9A8FF"][i % 5];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bokehTex, color: L(col), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const sc = 0.2 + rnd() * 0.45; s.scale.set(sc, sc, 1);
    s.position.set(-4 + rnd() * 8, 1.1 + rnd() * 3, -2.9 + rnd() * 0.6);
    s.userData.ph = rnd() * 6; scene.add(s); bokeh.push(s);
  }

  // ---------- room + desk ----------
  const floor = mesh(new THREE.PlaneGeometry(16, 12), mat("#1E1218"), [0, 0, 0]); floor.rotation.x = -Math.PI / 2;
  const deskM = mat("#9A6A4E", { roughness: 0.6, emissive: "#FFB067", emissiveIntensity: 0 });
  const deskTop = mesh(new THREE.BoxGeometry(3.8, 0.12, 1.6), deskM, [0, 0.94, 0.15]);
  const deskBody = mesh(new THREE.BoxGeometry(3.7, 0.88, 1.4), mat("#5A3828"), [0, 0.46, 0.1]);
  mesh(new THREE.BoxGeometry(3.82, 0.03, 1.62), mat("#A97A5C"), [0, 1.0, 0.15], null, true);
  mesh(new THREE.BoxGeometry(1.0, 0.05, 0.34), mat("#2A2F45"), [0.15, 1.03, 0.45]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) mesh(new THREE.BoxGeometry(0.075, 0.02, 0.075), mat(r === 1 && c === 4 ? "#FFB067" : "#A9B2D6"), [-0.3 + c * 0.1, 1.065, 0.36 + r * 0.09], null, true);
  mesh(new THREE.BoxGeometry(0.62, 0.025, 0.44), mat("#F4EBDD"), [-0.62, 1.02, 0.6]).rotation.y = 0.12;
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 5), mat("#E0434E"), [-0.55, 1.05, 0.62]).rotation.set(Math.PI / 2, 0, 0.9);
  const mug = new THREE.Group(); mug.position.set(...MUG_HOME); scene.add(mug);
  mesh(facet(new THREE.CylinderGeometry(0.13, 0.12, 0.26, 10), 0.0), mat("#F7F1E8"), [0, 1.13, 0], mug);
  mesh(new THREE.TorusGeometry(0.07, 0.024, 5, 8), mat("#F7F1E8"), [0.14, 1.13, 0], mug).rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 10), mat("#4A2A1A"), [0, 1.255, 0], mug, true);
  const mugRest = new THREE.Vector3(1.25, 0, 0.66);
  let mugAway = false;
  const steam = [];
  for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bokehTex, color: "#FFFFFF", transparent: true, opacity: 0, depthWrite: false })); s.userData.o = i / 5; scene.add(s); steam.push(s); }
  mesh(facet(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 7), 0.0), mat("#D07A5A"), [-1.45, 1.12, 0.25]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const leaf = mesh(facet(new THREE.IcosahedronGeometry(0.13, 0), 0.03), mat(i % 2 ? "#4FA060" : "#3C8A4E"), [-1.45 + Math.cos(a) * 0.1, 1.36 + (i % 3) * 0.07, 0.25 + Math.sin(a) * 0.1]); leaf.scale.set(0.8, 1.4, 0.8); leaf.rotation.set(rnd(), a, rnd() * 0.6); }
  [["#4C6FD1", 0.08], ["#F2A23A", 0.07], ["#9B5DE5", 0.06]].forEach((b, i) => { mesh(new THREE.BoxGeometry(0.5, b[1], 0.34), mat(b[0]), [-1.3, 1.04 + i * 0.075, -0.3]).rotation.y = 0.1 * (i - 1); });

  const props = buildProps({ THREE, scene, mat, glowMat, mesh, canvasTex, facet });

  // monitor (code or leaderboard)
  const codeTex = canvasTex(320, 200, (g) => {
    g.fillStyle = "#141A38"; g.fillRect(0, 0, 320, 200);
    const cols = ["#9AB8FF", "#E9EEFF", "#7FD6E6", "#FFD27A", "#FF9EC4"];
    for (let y = 14; y < 190; y += 13) {
      let x = 16 + (y % 39 === 14 ? 0 : 18); const n = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) { const w = 22 + rnd() * 70; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, y, w, 6); x += w + 9; }
    }
    g.fillStyle = "rgba(255,210,122,.45)"; g.fillRect(0, 105, 320, 11);
  });
  const mon = new THREE.Group(); mon.position.set(2.2, 1.0, -0.15); mon.rotation.y = -0.45; scene.add(mon);
  mesh(new THREE.BoxGeometry(1.18, 0.78, 0.07), mat("#15131D"), [0, 0.64, 0], mon);
  const codeMat = new THREE.MeshBasicMaterial({ map: codeTex, toneMapped: false });
  const lb = document.createElement("canvas"); lb.width = 512; lb.height = 320;
  const lbTex = new THREE.CanvasTexture(lb); lbTex.encoding = THREE.sRGBEncoding;
  const lbMat = new THREE.MeshBasicMaterial({ map: lbTex, toneMapped: false });
  let lbRows = [];
  const drawScores = () => {
    const c = lb.getContext("2d");
    c.fillStyle = "#141A38"; c.fillRect(0, 0, 512, 320);
    c.textBaseline = "top"; c.textAlign = "left";
    c.fillStyle = "#FFB067"; c.font = '34px "Russo One", system-ui, sans-serif'; c.fillText("LONGEST SURVIVORS", 40, 22);
    c.font = '25px "Computer Robot", "Exo 2", system-ui, sans-serif';
    lbRows.slice(0, 5).forEach((r, i) => {
      const y = 84 + i * 46;
      if (i % 2 === 0) { c.fillStyle = "rgba(255,244,234,.07)"; c.fillRect(16, y - 9, 480, 42); }
      c.fillStyle = i === 0 ? "#FFB067" : "#CFC3DD"; c.fillText(String(i + 1), 28, y);
      if (r.mine) { c.fillStyle = "rgba(255,176,103,.28)"; c.fillRect(16, y - 9, 480, 42); }
      const tag = r.mine ? " (you)" : "";
      let job = r.job;
      while (c.measureText(job + tag).width > 330 && job.length > 3) job = job.slice(0, -1);
      c.fillStyle = r.mine ? "#FFB067" : "#FFF4EA";
      c.fillText((job === r.job ? job : `${job.trimEnd()}…`) + tag, 62, y);
      c.textAlign = "right"; c.fillStyle = "#7CE0B5"; c.fillText(r.days, 490, y); c.textAlign = "left";
    });
    lbTex.needsUpdate = true;
  };
  drawScores();
  const screen = mesh(new THREE.PlaneGeometry(1.06, 0.66), codeMat, [0, 0.64, 0.04], mon, true);
  mesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), mat("#15131D"), [0, 0.16, -0.05], mon);
  mesh(new THREE.BoxGeometry(0.48, 0.03, 0.32), mat("#15131D"), [0, 0.02, -0.05], mon);
  [["#FFE27A", -0.64, 0.42, 0.4], ["#FF9EC4", 0.64, 0.92, -0.3]].forEach((n) => { const s = mesh(new THREE.PlaneGeometry(0.14, 0.14), mat(n[0]), [n[1], n[2], 0.045], mon, true); s.rotation.z = n[3] * 0.3; });
  const screenGlow = new THREE.PointLight(L("#7FA0FF"), 1.1, 3); screenGlow.position.set(1.85, 1.65, 0.35); scene.add(screenGlow);

  // desk lamp
  const lampG = new THREE.Group(); lampG.position.set(-2.0, 1.0, -0.45); scene.add(lampG);
  const lampMat = mat("#22303A", { roughness: 0.5 });
  mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 8), lampMat, [0, 0.025, 0], lampG);
  const arm1 = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 5), lampMat, [0.08, 0.36, 0], lampG); arm1.rotation.z = -0.25;
  const arm2 = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 5), lampMat, [0.35, 0.78, 0], lampG); arm2.rotation.z = -1.15;
  const shade = mesh(new THREE.ConeGeometry(0.2, 0.24, 8, 1, true), new THREE.MeshStandardMaterial({ color: L("#22303A"), side: THREE.DoubleSide, flatShading: true, roughness: 0.5 }), [0.6, 0.86, 0], lampG); shade.rotation.z = 0.9;
  const bulb = mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat("#FFD9A0", 1.6), [0.63, 0.82, 0], lampG, true);
  mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4), mat("#B9B2C8"), [0.52, 0.64, 0.05], lampG, true);
  const bead = mesh(new THREE.SphereGeometry(0.03, 8, 6), glowMat("#FFC46B", 2), [0.52, 0.52, 0.05], lampG, true);
  // neon title sign in the window
  const neonCan = document.createElement("canvas"); neonCan.width = 1024; neonCan.height = 300;
  const neonTex = new THREE.CanvasTexture(neonCan); neonTex.encoding = THREE.sRGBEncoding;
  const drawNeon = () => {
    const c = neonCan.getContext("2d"); c.clearRect(0, 0, 1024, 300); c.textAlign = "center"; c.textBaseline = "middle";
    [["DAYS BEFORE AI", "#FFFFFF", "#9FD8FF", 92], ["TAKES YOUR JOB", "#FFB067", "#FF7A2E", 212]].forEach(([txt, col, glow, y]) => {
      c.font = '86px "Russo One", system-ui, sans-serif'; c.shadowColor = glow; c.shadowBlur = 28; c.fillStyle = col;
      c.fillText(txt, 512, y); c.shadowBlur = 10; c.fillText(txt, 512, y);
    });
    neonTex.needsUpdate = true;
  };
  drawNeon();
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false, depthWrite: false });
  const neon = mesh(new THREE.PlaneGeometry(2.2, 0.645), neonMat, [0.6, 3.2, -1.7], null, true);
  const fitNeon = () => { const small = window.innerWidth < 1500; neon.scale.setScalar(small ? 0.6 : 0.78); neon.position.set(small ? -1.25 : 0.6, small ? 3.22 : 3.2, -1.7); };
  fitNeon(); window.addEventListener("resize", fitNeon);
  // sleep Zs
  const zTex = canvasTex(64, 64, (g) => { g.fillStyle = "#FFF4EA"; g.font = 'bold 48px "Russo One", system-ui, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Z", 32, 34); });
  const zs = [0, 1, 2].map((i) => { const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); z.userData.o = i / 3; scene.add(z); return z; });
  const lampLight = new THREE.SpotLight(L("#FFC995"), 2.2, 6, 0.9, 0.7, 1.5);
  lampLight.position.set(-0.95, 1.85, -0.5); lampLight.target.position.set(-0.1, 1.0, 0.35);
  lampLight.castShadow = true; lampLight.shadow.mapSize.set(coarse ? 512 : 1024, coarse ? 512 : 1024); lampLight.shadow.bias = -0.0008;
  scene.add(lampLight); scene.add(lampLight.target);

  // nameplate (landing)
  const npCan = document.createElement("canvas"); npCan.width = 512; npCan.height = 128;
  const npTex = new THREE.CanvasTexture(npCan); npTex.encoding = THREE.sRGBEncoding;
  let plateText = "YOUR JOB HERE";
  const drawPlate = () => {
    const c = npCan.getContext("2d");
    c.fillStyle = "#2A1A14"; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "#D9A441"; c.lineWidth = 8; c.strokeRect(8, 8, 496, 112);
    let fs = 56;
    const f = () => { c.font = `${fs}px "Russo One", system-ui, sans-serif`; };
    f(); while (c.measureText(plateText).width > 456 && fs > 20) { fs -= 2; f(); }
    c.fillStyle = "#F4D58D"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(plateText, 256, 68);
    npTex.needsUpdate = true;
  };
  drawPlate();
  const plate = new THREE.Group(); plate.position.set(PLATE_X, 1.0, 0.75); scene.add(plate);
  const plateIn = new THREE.Group(); plateIn.rotation.x = -0.35; plate.add(plateIn);
  mesh(new THREE.BoxGeometry(0.62, 0.17, 0.08), mat("#3A2418"), [0, 0.085, 0], plateIn);
  mesh(new THREE.PlaneGeometry(0.58, 0.145), new THREE.MeshBasicMaterial({ map: npTex, toneMapped: false }), [0, 0.085, 0.041], plateIn, true);
  let plateX = PLATE_X, lastNudge = 0;

  // resume paper
  const PAPER_AT = [0.85, 1.035, 0.7];
  const paper = mesh(new THREE.BoxGeometry(0.36, 0.006, 0.48), mat("#FBF6EC"), [PAPER_AT[0], 3, PAPER_AT[2]]);
  for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(k === 0 ? 0.18 : 0.26, 0.004, 0.025), mat(k === 0 ? "#E0434E" : "#9A93A8"), [k === 0 ? -0.05 : 0, 0.004, -0.17 + k * 0.08], paper, true);
  paper.visible = false;

  // ---------- YOU ----------
  const you = new THREE.Group(); you.position.set(-0.5, 0, -0.4); scene.add(you);
  const skin = mat("#C98A5E"), skinDark = mat("#B0734B"), hairM = mat("#24160F"), beanieM = mat("#D2483A"), beanieCuff = mat("#B23B30"),
    hoodie = mat("#2E9A6A"), hoodieDark = mat("#237A53"), tee = mat("#F3EEE6"), ink = mat("#17111C", { roughness: 0.35 }), phonesM = mat("#262B36", { roughness: 0.4 });
  mesh(facet(new THREE.CylinderGeometry(0.4, 0.62, 1.0, 8), 0.05), hoodie, [0, 1.02, 0], you);
  const hood = mesh(facet(new THREE.TorusGeometry(0.3, 0.12, 6, 10), 0.02), hoodieDark, [0, 1.52, -0.12], you); hood.rotation.x = Math.PI / 2 - 0.35;
  mesh(new THREE.BoxGeometry(0.26, 0.36, 0.06), tee, [0, 1.28, 0.39], you).rotation.x = -0.14;
  [-1, 1].forEach((s) => { const d = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 4), tee, [s * 0.1, 1.3, 0.43], you, true); d.rotation.x = -0.14; mesh(new THREE.SphereGeometry(0.025, 5, 4), tee, [s * 0.1, 1.14, 0.46], you, true); });
  [-1, 1].forEach((s) => {
    const cup = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 8), phonesM, [s * 0.37, 1.44, 0.16], you); cup.rotation.set(0, 0, Math.PI / 2 + s * 0.25);
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.012, 4, 10), glowMat("#6FF0FF", 0.5), [s * 0.41, 1.45, 0.17], you, true); ring.rotation.y = Math.PI / 2 - s * 0.25;
  });
  const band = mesh(new THREE.TorusGeometry(0.37, 0.028, 4, 12, Math.PI), phonesM, [0, 1.44, 0.12], you); band.rotation.set(Math.PI / 2 + 0.15, 0, 0);
  [-1, 1].forEach((s) => { const st2 = mesh(new THREE.BoxGeometry(0.025, 0.36, 0.01), mat("#5B63F0"), [s * 0.11, 1.24, 0.45], you, true); st2.rotation.set(-0.14, 0, s * 0.3); });
  let staffDays = "";
  const badgeCan = document.createElement("canvas"); badgeCan.width = 128; badgeCan.height = 160;
  const badgeTex = new THREE.CanvasTexture(badgeCan); badgeTex.encoding = THREE.sRGBEncoding;
  const drawBadge = () => {
    const g = badgeCan.getContext("2d");
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 128, 160); g.fillStyle = "#5B63F0"; g.fillRect(0, 0, 128, 36);
    g.fillStyle = "#FFFFFF"; g.font = '18px "Russo One", system-ui, sans-serif'; g.textAlign = "center"; g.fillText("STAFF", 64, 26);
    g.fillStyle = "#C98A5E"; g.beginPath(); g.arc(64, 78, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = "#D2483A"; g.fillRect(42, 56, 44, 14);
    g.fillStyle = "#17111C"; g.font = `${staffDays.length > 4 ? 17 : 21}px "Russo One", system-ui, sans-serif`; g.fillText("#" + (staffDays || "???"), 64, 140);
    badgeTex.needsUpdate = true;
  };
  drawBadge();
  const badge = mesh(new THREE.BoxGeometry(0.15, 0.19, 0.012), new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.4 }), [0, 1.04, 0.47], you, true); badge.rotation.x = -0.14;

  const head = new THREE.Group(); head.position.set(0, 1.98, 0.04); you.add(head);
  const headMesh = mesh(facet(new THREE.SphereGeometry(0.58, 8, 6), 0.02), skin, [0, 0, 0], head); headMesh.scale.set(1.1, 0.96, 0.94);
  [-1, 1].forEach((s) => mesh(facet(new THREE.IcosahedronGeometry(0.1, 1), 0.01), skin, [s * 0.63, -0.04, 0.0], head));
  const beanie = mesh(facet(new THREE.SphereGeometry(0.63, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.5), 0.02), beanieM, [0, 0.2, -0.02], head); beanie.scale.set(1.08, 1.0, 1);
  const cuff = mesh(new THREE.CylinderGeometry(0.665, 0.67, 0.15, 8), beanieCuff, [0, 0.27, -0.02], head); cuff.scale.set(1.08, 1, 1);
  mesh(facet(new THREE.IcosahedronGeometry(0.13, 1), 0.04), beanieCuff, [0, 0.86, -0.04], head);
  [-1, 1].forEach((s) => { const tf = mesh(facet(new THREE.IcosahedronGeometry(0.13, 0), 0.03), hairM, [s * 0.56, 0.02, -0.14], head); tf.scale.set(0.6, 1, 1); });
  mesh(facet(new THREE.IcosahedronGeometry(0.3, 1), 0.03), hairM, [0, -0.08, -0.38], head).scale.set(1.5, 0.7, 0.6);
  const eyes = [];
  [-1, 1].forEach((s) => {
    const e = mesh(new THREE.SphereGeometry(0.055, 10, 8), ink, [s * 0.21, -0.02, 0.52], head, true); e.scale.set(0.85, 1.3, 0.55); eyes.push(e);
    mesh(new THREE.SphereGeometry(0.016, 6, 5), glowMat("#FFFFFF", 0.6), [s * 0.21 + 0.018, 0.025, 0.555], head, true);
  });
  const brows = [-1, 1].map((s) => { const b = mesh(new THREE.BoxGeometry(0.17, 0.045, 0.04), hairM, [s * 0.21, 0.12, 0.535], head, true); b.rotation.z = -s * 0.08; return b; });
  mesh(facet(new THREE.IcosahedronGeometry(0.075, 1), 0.01), skinDark, [0, -0.1, 0.57], head).scale.set(1.1, 0.9, 0.9);
  const beard = mesh(facet(new THREE.IcosahedronGeometry(0.3, 1), 0.025), mat("#4A2E1F"), [0, -0.36, 0.24], head); beard.scale.set(1.25, 0.48, 0.78);
  mesh(new THREE.BoxGeometry(0.18, 0.035, 0.03), mat("#4A2E1F"), [0, -0.19, 0.555], head, true);
  const youMouth = mesh(new THREE.BoxGeometry(0.1, 0.022, 0.02), mat("#5A1E22"), [0, -0.27, 0.55], head, true);
  const armL = mesh(facet(new THREE.CylinderGeometry(0.15, 0.13, 0.66, 7), 0.02), hoodie, [-0.53, 1.1, 0.26], you); armL.rotation.set(1.15, 0, 0.35);
  const armRG = new THREE.Group(); armRG.position.set(0.5, 1.4, 0.0); you.add(armRG);
  const PV = [0.5, 1.4, 0.0], rel = (x, y, z) => [x - PV[0], y - PV[1], z - PV[2]];
  const armR = mesh(facet(new THREE.CylinderGeometry(0.15, 0.13, 0.66, 7), 0.02), hoodie, rel(0.53, 1.1, 0.26), armRG); armR.rotation.set(1.15, 0, -0.35);
  [-1, 1].forEach((s) => { const cf = mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.06, 7), hoodieDark, s > 0 ? rel(0.33, 1.08, 0.52) : [s * 0.33, 1.08, 0.52], s > 0 ? armRG : you); cf.rotation.set(1.15, 0, -s * 0.35); });
  mesh(facet(new THREE.IcosahedronGeometry(0.12, 1), 0.02), skin, [-0.28, 1.08, 0.6], you);
  mesh(facet(new THREE.IcosahedronGeometry(0.12, 1), 0.02), skin, rel(0.28, 1.08, 0.6), armRG);
  const phone = mesh(new THREE.BoxGeometry(0.21, 0.38, 0.03), mat("#16151C"), [-0.2, 1.22, 0.64], you); phone.rotation.set(-0.5, 0.2, -0.15);
  mesh(new THREE.PlaneGeometry(0.18, 0.33), new THREE.MeshBasicMaterial({ color: "#9FC2FF", toneMapped: false }), [0, 0, 0.017], phone, true);

  // ---------- THE AI ----------
  const bot = new THREE.Group(); bot.position.set(...BOT_HOME); scene.add(bot);
  const botBodyM = mat("#DCD0F7", { roughness: 0.45 }), faceM = mat("#1B1733", { roughness: 0.9 });
  mesh(facet(new THREE.IcosahedronGeometry(0.34, 2), 0.03), botBodyM, [0, 0, 0], bot).scale.set(1.12, 1, 1);
  mesh(new THREE.BoxGeometry(0.46, 0.3, 0.12), faceM, [0, 0.02, 0.33], bot).rotation.x = -0.05;
  const eyeL = mesh(new THREE.BoxGeometry(0.065, 0.1, 0.02), glowMat("#6FF0FF", 1.1), [-0.09, 0.04, 0.395], bot, true);
  const eyeR = mesh(new THREE.BoxGeometry(0.065, 0.1, 0.02), glowMat("#6FF0FF", 1.1), [0.09, 0.04, 0.395], bot, true);
  const botMouth = mesh(new THREE.BoxGeometry(0.11, 0.018, 0.02), glowMat("#6FF0FF", 1), [0, -0.07, 0.395], bot, true);
  [-1, 1].forEach((s) => {
    mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), glowMat("#FF8FC0", 1.2), [s * 0.17, -0.05, 0.395], bot, true);
    const ear = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 8), botBodyM, [s * 0.39, 0.03, 0], bot); ear.rotation.z = Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10), glowMat("#6FF0FF", 0.9), [s * 0.43, 0.03, 0], bot, true); ring.rotation.y = Math.PI / 2;
    mesh(facet(new THREE.IcosahedronGeometry(0.075, 0), 0.01), botBodyM, [s * 0.3, -0.3, 0.12], bot);
  });
  mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.2, 4), mat("#9E90C8"), [0, 0.4, 0], bot);
  const ant = mesh(new THREE.IcosahedronGeometry(0.05, 1), glowMat("#FF7FB0", 2), [0, 0.52, 0], bot, true);
  const happyEyes = new THREE.Group(); bot.add(happyEyes); happyEyes.visible = false;
  const hm = glowMat("#6FF0FF", 1.3);
  [-1, 1].forEach((s) => [-1, 1].forEach((d) => { const b = mesh(new THREE.BoxGeometry(0.06, 0.018, 0.02), hm, [s * 0.09 + d * 0.022, 0.05, 0.4], happyEyes, true); b.rotation.z = d * 0.75; }));
  const botArm = new THREE.Group(); botArm.position.set(-0.3, -0.12, 0.12); bot.add(botArm); botArm.scale.setScalar(0.001);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), botBodyM, [0, 0, 0.2], botArm, true).rotation.x = Math.PI / 2;
  mesh(new THREE.IcosahedronGeometry(0.05, 0), botBodyM, [0, 0, 0.42], botArm, true);
  const botLight = new THREE.PointLight(L("#6FF0FF"), 0.7, 1.6); botLight.position.set(0, 0, 0.5); bot.add(botLight);
  const shadowDisc = mesh(new THREE.CircleGeometry(0.24, 14), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.28, depthWrite: false }), [0.8, 1.012, 0.3], null, true); shadowDisc.rotation.x = -Math.PI / 2;

  // ---------- AI tool critters ----------
  const critterStart = new THREE.Vector3(1.35, 1.4, -0.45);
  const landSpot = new THREE.Vector3(0.12, 1.36, 0.8);
  function nameBadge(name, col, logoUrl) {
    const c = document.createElement("canvas"); c.width = 200; c.height = 80;
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
    let logo = null;
    const draw = () => { drawBadge(c, name, col, logo); tex.needsUpdate = true; };
    draw(); fontsReady().then(draw);
    loadLogo(logoUrl, name).then((img) => { if (img) { logo = img; draw(); } });
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }
  function makeCritter(tl) {
    const g = new THREE.Group(); let anim = () => {};
    const col = tl.colour || tl.col || "#6A3A8E";
    const bodyM = mat(tl.bodyColour || col, { roughness: 0.55 }), dark = mat("#141018", { roughness: 0.4 }), white = mat("#FFFFFF");
    let front = 0.255;
    if (tl.kind === "bubble") {
      mesh(facet(new THREE.BoxGeometry(0.56, 0.42, 0.34, 3, 3, 2), 0.02), bodyM, [0, 0.03, 0], g);
      const tail = mesh(new THREE.ConeGeometry(0.08, 0.17, 5), bodyM, [-0.17, -0.24, 0.0], g); tail.rotation.z = Math.PI - 0.55;
      front = 0.19;
      const dots = [0, 1, 2].map((i) => mesh(new THREE.SphereGeometry(0.032, 6, 5), glowMat("#FFFFFF", 0.35), [-0.09 + i * 0.09, 0.34, 0], g, true));
      anim = (t, talk) => dots.forEach((d, i) => { d.position.y = 0.34 + Math.max(0, Math.sin(t * (talk ? 9 : 3) - i * 1.1)) * (talk ? 0.07 : 0.03); });
    } else {
      const body = mesh(facet(new THREE.IcosahedronGeometry(0.27, 2), 0.03), bodyM, [0, 0, 0], g); body.scale.set(1.12, 0.95, 0.9);
    }
    if (tl.kind === "clapper") {
      const top = new THREE.Group(); top.position.set(0, 0.29, 0); top.rotation.z = -0.08; g.add(top);
      mesh(new THREE.BoxGeometry(0.36, 0.1, 0.06), dark, [0, 0, 0], top);
      for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.05, 0.1, 0.062), white, [-0.11 + i * 0.11, 0, 0], top, true).rotation.z = 0.5;
      const stick = new THREE.Group(); stick.position.set(-0.18, 0.055, 0); top.add(stick);
      mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), dark, [0.18, 0.03, 0], stick);
      for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.045, 0.06, 0.062), white, [0.07 + i * 0.11, 0.03, 0], stick, true).rotation.z = -0.5;
      anim = (t, talk) => { stick.rotation.z = talk ? (Math.sin(t * 9) > 0 ? 0.5 : 0) : 0.22 + Math.sin(t * 2) * 0.05; };
    }
    if (tl.kind === "snip") {
      const steel = mat("#E6ECF2", { roughness: 0.25, metalness: 0.5 });
      const blades = [-1, 1].map(() => {
        const b = new THREE.Group(); b.position.set(0, 0.2, 0); g.add(b);
        mesh(new THREE.BoxGeometry(0.045, 0.28, 0.03), steel, [0, 0.14, 0], b); mesh(new THREE.ConeGeometry(0.023, 0.06, 4), steel, [0, 0.31, 0], b); return b;
      });
      mesh(new THREE.SphereGeometry(0.035, 6, 5), dark, [0, 0.22, 0.02], g, true);
      anim = (t, talk) => { const a = talk ? 0.12 + Math.abs(Math.sin(t * 9)) * 0.4 : 0.32 + Math.sin(t * 2) * 0.05; blades[0].rotation.z = -a; blades[1].rotation.z = a; };
    }
    if (tl.kind === "brush") {
      const top = new THREE.Group(); top.position.set(0, 0.24, 0); g.add(top);
      mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.3, 6), mat("#C98A5E"), [0, 0.15, 0], top);
      mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.06, 6), mat("#E6ECF2", { roughness: 0.25, metalness: 0.5 }), [0, 0.32, 0], top);
      mesh(new THREE.ConeGeometry(0.036, 0.11, 6), dark, [0, 0.405, 0], top);
      mesh(new THREE.ConeGeometry(0.02, 0.05, 6), glowMat("#FFD27A", 0.5), [0, 0.45, 0], top, true);
      anim = (t, talk) => { top.rotation.z = Math.sin(t * (talk ? 10 : 2.2)) * (talk ? 0.38 : 0.12); };
    }
    if (tl.kind === "brackets") {
      const code = new THREE.Group(); code.position.set(0, 0.44, 0); g.add(code);
      const gm = glowMat("#6FF0FF", 1.4);
      const bar = (x, y, rz, len = 0.09) => { mesh(new THREE.BoxGeometry(0.024, len, 0.024), gm, [x, y, 0], code, true).rotation.z = rz; };
      bar(-0.14, 0.025, -0.9); bar(-0.14, -0.025, 0.9); bar(0, 0, 0.35, 0.16); bar(0.14, 0.025, 0.9); bar(0.14, -0.025, -0.9);
      const gl = new THREE.PointLight(L("#6FF0FF"), 0.5, 0.8); code.add(gl);
      anim = (t, talk) => { code.position.y = 0.44 + Math.sin(t * (talk ? 8 : 2)) * (talk ? 0.04 : 0.02); gm.emissiveIntensity = talk ? 1.4 + Math.abs(Math.sin(t * 9)) * 1.2 : 1.2 + Math.sin(t * 2) * 0.3; };
    }
    if (tl.kind === "headset") {
      const hs = new THREE.Group(); g.add(hs);
      const hm = mat("#262B36", { roughness: 0.4 });
      const hb = mesh(new THREE.TorusGeometry(0.27, 0.02, 4, 12, Math.PI), hm, [0, 0.02, 0], hs); hb.rotation.z = 0;
      [-1, 1].forEach((s) => { const cup = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 8), hm, [s * 0.29, 0.0, 0], hs); cup.rotation.z = Math.PI / 2; });
      const boom = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 4), hm, [-0.24, -0.08, 0.12], hs); boom.rotation.set(Math.PI / 2 - 0.3, 0, -0.5);
      const mic = mesh(new THREE.SphereGeometry(0.03, 6, 5), glowMat("#FF7FB0", 1), [-0.15, -0.12, 0.23], hs, true);
      anim = (t, talk) => { hs.position.y = Math.sin(t * (talk ? 9 : 2)) * (talk ? 0.025 : 0.012); mic.material.emissiveIntensity = talk ? 1 + Math.abs(Math.sin(t * 12)) * 1.5 : 0.8; };
    }
    if (tl.kind === "chart") {
      const bars = [0, 1, 2].map((i) => { const b = mesh(new THREE.BoxGeometry(0.07, 1, 0.07), i === 2 ? glowMat("#FFD27A", 0.6) : white, [-0.1 + i * 0.1, 0.3, 0], g, true); return b; });
      anim = (t, talk) => bars.forEach((b, i) => {
        const hgt = 0.06 + (0.5 + 0.5 * Math.sin(t * (talk ? 8 : 2) + i * 1.4)) * (talk ? 0.16 : 0.08) + i * 0.03;
        b.scale.y = hgt; b.position.y = 0.22 + hgt / 2;
      });
    }
    [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.05, 0.12, 0.02), dark, [s * 0.085, 0.05, front], g, true));
    [-1, 1].forEach((s) => mesh(facet(new THREE.IcosahedronGeometry(0.08, 1), 0.012), bodyM, [s * 0.12, -0.29, 0.03], g));
    mesh(new THREE.PlaneGeometry(0.3, 0.12), nameBadge(tl.name, col, tl.logoUrl), [0, -0.12, tl.kind === "bubble" ? front + 0.005 : front - 0.02], g, true);
    return { g, anim };
  }
  let tokens = [];
  const dropTokens = () => tokens.forEach((k) => scene.remove(k.grp));
  const buildTokens = (list) => {
    dropTokens();
    const used = [];
    tokens = list.slice(0, 3).map((tl, i) => {
      const c = new THREE.Color(tl.colour || tl.col || "#6A3A8E"), hsl = {}; c.getHSL(hsl);
      const near = (u) => (hsl.s < 0.15 && u.s < 0.15 ? Math.abs(hsl.l - u.l) < 0.15 : Math.min(Math.abs(hsl.h - u.h), 1 - Math.abs(hsl.h - u.h)) < 30 / 360);
      if (used.some(near)) { if (hsl.s < 0.15) hsl.l = Math.min(0.8, hsl.l + 0.3); else hsl.h = (hsl.h + 40 / 360) % 1; }
      if (hsl.l < 0.2) hsl.l = 0.36;
      used.push({ ...hsl });
      const body = new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l).getHexString();
      const cr = makeCritter({ ...tl, bodyColour: `#${body}` }); const grp = cr.g;
      grp.position.copy(critterStart); grp.scale.setScalar(0.001); scene.add(grp);
      return { grp, anim: cr.anim, name: tl.name, home: new THREE.Vector3(...HOMES[i]), dy: 0, state: "hidden", t0: 0, i, chimed: false };
    });
  };
  // power-up items
  const pill = (c2, x, y, w2, h2) => { const r = h2 / 2; c2.beginPath(); c2.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c2.arc(x + w2 - r, y + r, r, -Math.PI / 2, Math.PI / 2); c2.closePath(); };
  const items = ITEM_COLORS.map((col, i) => {
    const gi = new THREE.Group(); gi.visible = false; gi.userData.idx = i; scene.add(gi);
    const m = new THREE.Group(); gi.add(m);
    const im = (c, o = {}) => mat(c, { transparent: true, emissive: col, emissiveIntensity: 0.12, ...o });
    if (i === 0) {
      const chip = new THREE.Group(); chip.rotation.x = 0.9; m.add(chip);
      mesh(facet(new THREE.BoxGeometry(0.3, 0.05, 0.3, 2, 1, 2), 0.008), im("#2FBF8F"), [0, 0, 0], chip);
      mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), im("#1A1424"), [0, 0.01, 0], chip);
      for (let k = -1; k <= 1; k++) [[k * 0.08, 0.18], [k * 0.08, -0.18], [0.18, k * 0.08], [-0.18, k * 0.08]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.035, 0.02, 0.035), im("#E8D9A8"), [x, 0, z], chip));
    } else if (i === 1) {
      mesh(facet(new THREE.BoxGeometry(0.34, 0.26, 0.07, 2, 2, 1), 0.006), im("#E0434E"), [0, 0, 0], m);
      mesh(new THREE.BoxGeometry(0.3, 0.24, 0.075), im("#F4EBDD"), [0.025, 0, 0], m);
      mesh(new THREE.BoxGeometry(0.2, 0.03, 0.08), im("#FFB067"), [0, 0.06, 0.002], m);
    } else {
      const wr = new THREE.Group(); wr.rotation.z = 0.5; m.add(wr);
      mesh(facet(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 6), 0.005), im("#B9C2D0", { metalness: 0.3 }), [0, -0.06, 0], wr);
      mesh(new THREE.TorusGeometry(0.075, 0.032, 5, 8, Math.PI * 1.45), im("#B9C2D0", { metalness: 0.3 }), [0, 0.16, 0], wr).rotation.z = -0.6;
      mesh(new THREE.BoxGeometry(0.06, 0.12, 0.05), im("#FFB067"), [0, -0.17, 0], wr);
    }
    const halo = sprite(col, 0.6); halo.scale.set(0.75, 0.75, 1); gi.add(halo);
    const lt = new THREE.PointLight(col, 0.7, 1.2); gi.add(lt);
    const lc = document.createElement("canvas"); lc.width = 512; lc.height = 112;
    const ltex = new THREE.CanvasTexture(lc); ltex.encoding = THREE.sRGBEncoding;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: ltex, transparent: true, depthTest: false, depthWrite: false }));
    label.scale.set(0.9, 0.2, 1); label.position.y = 0.3; label.renderOrder = 9; gi.add(label);
    const drawLabel = (text) => {
      const c2 = lc.getContext("2d"); c2.clearRect(0, 0, 512, 112);
      let fs = 46; const f = () => { c2.font = `400 ${fs}px "Belgiano Fix", "Belgiano Serif", Georgia, serif`; };
      f(); while (c2.measureText(text).width > 430 && fs > 22) { fs -= 2; f(); }
      const tw = Math.min(500, c2.measureText(text).width + 56);
      pill(c2, 256 - tw / 2, 14, tw, 84); c2.fillStyle = "rgba(20,14,32,.85)"; c2.fill(); c2.lineWidth = 5; c2.strokeStyle = col; c2.stroke();
      c2.fillStyle = "#FFF4EA"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(text, 256, 58);
      ltex.needsUpdate = true;
    };
    const mats = []; m.traverse((o) => o.material && mats.push(o.material));
    return { g: gi, m, halo, lt, label, drawLabel, text: "", mats, phase: "hidden", t0: 0, from: new THREE.Vector3(), resolve: null };
  });
  const setItemAlpha = (it, a) => { it.mats.forEach((mm) => { mm.opacity = a; }); it.halo.material.opacity = 0.6 * a; it.lt.intensity = 0.7 * a; };
  const sparks = Array.from({ length: 28 }, () => { const sp = sprite("#FFFFFF", 0); sp.visible = false; sp.userData = { v: new THREE.Vector3(), life: 9 }; scene.add(sp); return sp; });
  const burst = (pos, col) => {
    let n = 0;
    sparks.forEach((sp) => {
      if (n >= 14 || sp.userData.life < 0.8) return;
      n++; sp.visible = true; sp.material.color.set(n % 3 ? col : "#FFF4EA"); sp.position.copy(pos);
      sp.userData.v.set(rnd() - 0.5, rnd() * 0.9 + 0.2, rnd() - 0.5).normalize().multiplyScalar(0.9 + rnd() * 0.9); sp.userData.life = 0;
    });
  };

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(L("#9C86D6"), L("#3A2230"), 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight(L("#FFD2A8"), 1.25); key.position.set(2.2, 4, 4); key.castShadow = true;
  key.shadow.mapSize.set(coarse ? 512 : 1024, coarse ? 512 : 1024); key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3.5; key.shadow.camera.bottom = -1.5; key.shadow.bias = -0.0006; scene.add(key);
  const rim = new THREE.DirectionalLight(L("#FF6FAE"), 1.3); rim.position.set(-2.5, 3, -3.5); scene.add(rim);
  const sunBack = new THREE.PointLight(L("#FF9A6A"), 1.6, 8); sunBack.position.set(0.4, 1.8, -2.6); scene.add(sunBack);

  // ---------- post-processing ----------
  let w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  let composer = null, bokehPass = null;
  try {
    if (THREE.EffectComposer && THREE.BokehPass && THREE.UnrealBloomPass) {
      composer = new THREE.EffectComposer(renderer);
      composer.addPass(new THREE.RenderPass(scene, camera));
      bokehPass = new THREE.BokehPass(scene, camera, { focus: 4, aperture: 0.0035, maxblur: 0.009, width: w, height: h });
      composer.addPass(bokehPass);
      composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.38, 0.55, 0.9));
      const vig = new THREE.ShaderPass(THREE.VignetteShader); vig.uniforms.offset.value = 0.95; vig.uniforms.darkness.value = 1.15; composer.addPass(vig);
      composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
    }
  } catch (e) { composer = null; }
  if (!composer) renderer.outputEncoding = THREE.sRGBEncoding;
  const lite = () => { composer = null; bokehPass = null; renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = false; bokeh.forEach((b, i) => { b.visible = i < 8; }); };

  // ---------- state ----------
  const gags = {};
  const ga = (n, dur) => { const q = t - (gags[n] ?? -99); return q >= 0 && q < dur ? q : -1; };
  let asleep = false, wakeT = -99, lit = 1, neonOn = false;
  const st = { level: 0, levelAt: -9, happyT: -9, hover: null, shot: "title", talking: null, speaker: null, mood: "", mode: "title", lift: 0, laughUntil: 0, slump: 0, botIn: reduced() ? 1 : 0, glow: 0, paper: null, onTap: null, onItem: null, onDesk: null, onMonitor: null, onChime: null };
  const botOff = new THREE.Vector3(), botTgt = new THREE.Vector3();
  let botRy = 0;
  const camPos = new THREE.Vector3(...SHOTS.wide.pos), camLook = new THREE.Vector3(...SHOTS.wide.look);
  let camFov = SHOTS.wide.fov, t = 0, blinkAt = 2, raf = 0, last = performance.now(), frames = 0, slowFrames = 0, tier = 0;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const chest = new THREE.Vector3(-0.5, 1.3, 0.0);

  const resize = () => {
    w = canvas.clientWidth || window.innerWidth; h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
  };
  window.addEventListener("resize", resize); resize();
  if (weak) { tier = 1; lite(); }

  const placeCamera = () => {
    const portrait = camera.aspect < 1;
    props.setPortrait(portrait);
    const lp = w > h && h <= 500;
    const fit = (st.rect ? Math.min(st.rect.max, Math.max(1, h / Math.max(80, st.rect.bottom - st.rect.top))) : 1) * (lp ? 1.2 : 1);
    const extra = (portrait ? 1.5 : 1) * (EXTRA[st.shot] || [1, 1])[portrait ? 1 : 0] * fit;
    const offX = lp ? w * 0.225 : 0, offY = st.rect && !lp ? h / 2 - (st.rect.top + st.rect.bottom) / 2 : 0;
    if (offX || offY) camera.setViewOffset(w, h, offX, offY, w, h); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    const look = camLook.clone(), dir = camPos.clone().sub(look);
    const pq = ga("punch", 1.15), pk = pq < 0 || reduced() ? 0 : pq < 0.12 ? pq / 0.12 : pq > 1 ? (1.15 - pq) / 0.15 : 1;
    if (pk > 0) { const sp = speakerPos(); if (sp) look.lerp(sp, 0.3 * pk); }
    camera.position.copy(look.clone().add(dir.multiplyScalar(extra * (1 - 0.15 * pk))));
    if (portrait) { look.y += 0.3; camera.position.y += 0.3; }
    if (portrait && st.shot === "title") { const sh = asleep ? 0.95 : 0.6; look.x -= sh; camera.position.x -= sh; }
    look.y -= st.lift * (portrait ? 1 : 0.6);
    camera.fov = portrait ? (2 * Math.atan((Math.tan((camFov * Math.PI) / 360) * 1.2) / (camera.aspect * 1.5)) * 180) / Math.PI : camFov;
    camera.updateProjectionMatrix(); camera.lookAt(look);
    if (bokehPass) bokehPass.uniforms.focus.value = camera.position.distanceTo(look);
  };

  const speakerPos = (who = st.talking, name = st.speaker) => {
    if (who === "you") return head.getWorldPosition(new THREE.Vector3());
    if (who === "bot") return bot.position.clone().add(new THREE.Vector3(0, 0.05, 0));
    if (who === "tool") { const k = tokens.find((x) => x.name === name && x.state !== "hidden") || tokens.find((x) => x.state === "onDesk"); return k ? k.grp.position.clone() : null; }
    return null;
  };
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(m, camera);
    const vis = items.filter((it) => it.phase === "show").map((it) => it.g);
    const hit = ray.intersectObjects(vis, true)[0];
    if (hit) {
      let o = hit.object;
      while (o && o.userData.idx === undefined) o = o.parent;
      if (o && st.onItem) return st.onItem(o.userData.idx);
    }
    if (st.onMonitor && ray.intersectObject(mon, true).length) return st.onMonitor();
    if (st.onDesk && ray.intersectObjects([deskTop, deskBody, paper, plate], true).length) return st.onDesk();
    const prop = st.onProp && props.hit(ray);
    if (prop && st.onProp(prop)) return;
    if (st.onTap) st.onTap();
  };
  canvas.addEventListener("click", pick);
  // Hover glow + pointer cursor over tappable props (mouse only).
  let hoverRaf = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      const r = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const k = st.propsActive ? props.hit(ray) : null;
      props.setHover(k);
      canvas.style.cursor = k ? "pointer" : "";
    });
  });
  canvas.addEventListener("pointerleave", () => { props.setHover(null); canvas.style.cursor = ""; });

  const toScreen = (v) => {
    v.project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, z: v.z };
  };
  const tick = () => {
    const red = reduced();
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; frames++;
    // Adaptive quality: every 90 frames, if the average is under ~25fps, step down one tier.
    if (frames > 20 && !document.hidden) {
      slowFrames += dt;
      if (frames % 90 === 0) {
        if (slowFrames / 90 > 0.04 && tier < 3) {
          tier++;
          if (tier === 1) lite();
          else if (tier === 2) { dprCap = 1; renderer.setPixelRatio(1); resize(); }
          else { bokeh.forEach((b) => { b.visible = false; }); props.setLow(true); }
        }
        slowFrames = 0;
      }
    }
    const s = SHOTS[st.shot] || SHOTS.wide;
    const k = red ? 1 : 1 - Math.pow(0.025, dt);
    camPos.lerp(tmp.set(...s.pos), k); camLook.lerp(tmp2.set(...s.look), k); camFov += (s.fov - camFov) * k;
    placeCamera();
    props.update(t, dt, st.mode, red);

    const talking = st.talking;
    st.botIn = red ? 1 : Math.min(1, st.botIn + dt / 1.6);
    const laughing = t < st.laughUntil;
    const idle = st.mode === "title" && !red && !st.paper && st.shot !== "monitor";
    const cyc = t % 10;
    botTgt.set(0, 0, 0);
    botRy = red ? 0 : Math.sin(t * 0.9) * 0.18 + (talking === "you" ? -0.18 : 0) + (talking === "tool" ? -0.55 : 0);
    let lean = 0, reach = 0;
    if (idle && !talking) {
      if (cyc > 2.5 && cyc < 5) { lean = Math.sin(((cyc - 2.5) / 2.5) * Math.PI); botTgt.set(-0.15 * lean, 0, 0); botRy = -0.5 * lean; }
      else if (cyc >= 7.8 && cyc < 9.2) {
        reach = Math.sin(((cyc - 7.8) / 1.4) * Math.PI); botRy = -0.9;
        if (cyc > 8.4 && t - lastNudge > 5) { lastNudge = t; plateX = Math.min(PLATE_X + 0.12, plateX + 0.04); }
      }
    }
    if (st.shot === "monitor") { botTgt.set(-0.35, -0.05, -0.2); botRy = 0.5; }
    const gp = ga("plate", 4.5), gs = ga("sip", 2.2);
    if (gp >= 0 && !red) {
      reach = Math.max(reach, gp < 1.6 ? Math.sin(Math.min(1, gp / 0.5) * Math.PI / 2) : Math.max(0, 1 - (gp - 1.6) * 3)); botRy = -0.9;
      const q = Math.min(1, Math.max(0, (gp - 0.4) / 0.8));
      plate.position.z = 0.75 + q * 0.35; plate.position.y = 1.0 - Math.max(0, gp - 1.0) * Math.max(0, gp - 1.0) * 3.5;
      plate.rotation.x = Math.max(0, gp - 1.0) * 2.2;
      if (gp > 4.2) { plate.position.set(plateX, 1.0, 0.75); plate.rotation.set(0, 0, 0); }
    } else if (plate.position.y !== 1.0) { plate.position.y = 1.0; plate.position.z = 0.75; plate.rotation.set(0, 0, 0); }
    if (gs >= 0 && !red) { reach = Math.max(reach, gs < 1.7 ? 1 : 0); botRy = gs < 0.9 ? -0.5 : 0; }
    botArm.scale.setScalar(Math.max(0.001, reach));
    botArm.rotation.y = gp >= 0 ? 0.4 : gs >= 0 ? -0.3 : 0.6;
    const pq = st.paper ? t - st.paper.t0 : -1;
    const land = tmp2.set(...PAPER_AT);
    if (st.paper && !red) {
      if (pq < 0.6) { paper.position.set(land.x, 2.6 - 1.6 * ease(pq / 0.6), land.z); paper.rotation.set(Math.sin(pq * 12) * 0.3 * (1 - pq / 0.6), 0, 0); }
      else if (pq < 1.4) { paper.position.copy(land); paper.rotation.set(0, 0, 0); botTgt.set(land.x - BOT_HOME[0], 1.35 - BOT_HOME[1], land.z - 0.1 - BOT_HOME[2]); botRy = 0; }
      else botTgt.set(0, 0.05, 0.1);
    }
    botOff.lerp(botTgt, red ? 1 : Math.min(1, dt * 3));
    {
      const bx0 = BOT_HOME[0] + botOff.x, bz0 = BOT_HOME[2] + botOff.z, dx = bx0 - YOU_C[0], dz = bz0 - YOU_C[1], dd = Math.hypot(dx, dz);
      if (dd < MIN_GAP && st.botIn >= 1) { botOff.x = YOU_C[0] + (dx / dd) * MIN_GAP - BOT_HOME[0]; botOff.z = YOU_C[1] + (dz / dd) * MIN_GAP - BOT_HOME[2]; }
    }
    plate.position.x += (plateX - plate.position.x) * (red ? 1 : Math.min(1, dt * 4));
    plate.visible = st.mode === "title" || st.mode === "scan";
    const bob = red ? 0 : Math.sin(t * 2.1) * 0.05;
    const bx = BOT_HOME[0] + botOff.x + (1 - ease(st.botIn)) * 3.2;
    bot.position.set(bx, BOT_HOME[1] + botOff.y + bob + (laughing && !red ? Math.abs(Math.sin(t * 16)) * 0.1 : 0), BOT_HOME[2] + botOff.z);
    if (st.paper && (red || pq >= 1.4)) { paper.position.copy(bot.position).add(tmp.set(-0.4, -0.02, 0.2)); paper.rotation.set(Math.PI / 2, 0, 0.08); }
    bot.rotation.y = st.mode === "overload" && !red ? t * 6 : bot.rotation.y + (botRy - bot.rotation.y) * (red ? 1 : Math.min(1, dt * 4));
    bot.rotation.z = laughing && !red ? Math.sin(t * 22) * 0.18 : lean * 0.25;
    bot.rotation.x = gs >= 0.9 && gs < 1.7 && !red ? -0.35 : 0;
    // mug: slides to the robot, gets "sipped", then stays there
    if (gs >= 0 && !red) {
      const q = Math.min(1, gs / 0.9), home = tmp.set(...MUG_HOME);
      if (gs < 0.9) { mug.position.lerpVectors(home, mugRest, ease(q)); mug.position.y = 0; }
      else if (gs < 1.7) { mug.position.set(bot.position.x - 0.25, bot.position.y - 1.15, bot.position.z + 0.3); mug.rotation.z = -0.6; }
      else { mug.position.copy(mugRest); mug.rotation.z = 0; }
      mugAway = true;
    } else if (!mugAway) { mug.position.set(...MUG_HOME); mug.rotation.z = 0; }
    else { mug.position.copy(mugRest); mug.rotation.z = 0; }
    const gh = ga("happy", 1.5), gf = ga("flash", 0.45);
    happyEyes.visible = gh >= 0; eyeL.visible = eyeR.visible = gh < 0;
    if (gf >= 0) { [eyeL, eyeR].forEach((m) => { m.material.emissiveIntensity = 1.1 + (1 - gf / 0.45) * 4; }); }
    else [eyeL, eyeR].forEach((m) => { m.material.emissiveIntensity = 1.1; });
    shadowDisc.position.set(bx, 1.012, bot.position.z);
    shadowDisc.scale.setScalar(red ? 1 : 1 - Math.sin(t * 2.1) * 0.12);
    deskM.emissiveIntensity += ((st.glow ? 0.35 : 0) - deskM.emissiveIntensity) * 0.15;
    const over = st.mode === "overload";
    [eyeL, eyeR, botMouth].forEach((m) => { m.material.color.copy(L(over ? "#FF5A6E" : "#6FF0FF")); m.material.emissive.copy(m.material.color); });
    const scan = st.mode === "scan" || (st.paper && pq >= 1.4 && pq < 3.6) ? Math.sin(t * 5) * 0.045 : 0;
    eyeL.position.x = -0.09 + scan; eyeR.position.x = 0.09 + scan;
    screenGlow.intensity = st.mode === "scan" ? 1.1 + Math.sin(t * 9) * 0.3 : 1.1;
    const wantLb = st.mode === "title";
    if ((screen.material === lbMat) !== wantLb) screen.material = wantLb ? lbMat : codeMat;

    if (!red) {
      bokeh.forEach((b) => { b.material.opacity = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.8 + b.userData.ph)); });
      ant.material.emissiveIntensity = laughing ? 2.6 : 1 + Math.sin(t * 4) * 0.5;
      steam.forEach((p) => { const u = (t * 0.25 + p.userData.o) % 1; p.position.set(mug.position.x + Math.sin(u * 6 + p.userData.o * 9) * 0.05, mug.position.y + 1.3 + u * 0.55, mug.position.z); const sc = 0.08 + u * 0.2; p.scale.set(sc, sc, 1); p.material.opacity = Math.sin(u * Math.PI) * 0.22; });
    } else steam.forEach((p) => { p.material.opacity = 0; });
    const typing = st.mode === "title" && !red && !talking && t % 3.1 < 1.3;
    armL.rotation.x = 1.15 + (typing ? Math.sin(t * 38) * 0.07 : 0);
    armR.rotation.x = 1.15 + (typing ? Math.sin(t * 38 + 1.7) * 0.07 : 0);
    const glance = st.mode === "title" && !red && t % 4.3 > 3.5;
    const lookAtBot = st.mode === "scan" || glance || !!st.paper;
    const gsn = ga("snap", 1.1), gfp = ga("facepalm", 1.7);
    const hy0 = talking === "bot" ? 0.4 : talking === "tool" ? 0.45 : st.shot === "tools" ? 0.25 : lookAtBot ? 0.38 : 0;
    const hy = gsn >= 0 ? 0.6 : hy0;
    const hx0 = st.shot === "tools" ? -0.25 : talking === "tool" ? 0.18 : st.slump ? 0.22 : 0;
    const hx = gfp >= 0 ? 0.32 : hx0;
    head.rotation.y += (hy - head.rotation.y) * (red ? 1 : gsn >= 0 && gsn < 0.3 ? Math.min(1, dt / 0.05) : 0.08);
    head.rotation.x += (hx - head.rotation.x) * (red ? 1 : 0.1);
    const fp = gfp < 0 || red ? 0 : gfp < 0.25 ? gfp / 0.25 : gfp > 1.4 ? Math.max(0, (1.7 - gfp) / 0.3) : 1;
    armRG.rotation.set(-1.23 * fp, 0, 0.35 * fp);
    head.rotation.z = red ? 0 : Math.sin(t * 1.3) * 0.03;
    you.rotation.x += ((st.slump ? 0.06 : 0) - you.rotation.x) * (red ? 1 : 0.06);
    const shock = st.mood === "shock";
    const browY = shock || gsn >= 0 ? 0.2 : 0.12;
    brows.forEach((b) => { b.position.y += (browY - b.position.y) * (red ? 1 : gsn >= 0 ? 0.6 : 0.2); });
    const voiced = t - st.levelAt < 0.3;
    youMouth.scale.set(shock ? 0.6 : 1, talking === "you" ? 1 + (voiced ? st.level * 5 : Math.abs(Math.sin(t * 14)) * 3) : (shock ? 2.5 : 1), 1);
    botMouth.scale.x = talking === "bot" || laughing ? 0.6 + (voiced && !laughing ? st.level * 2.2 : Math.abs(Math.sin(t * 12)) * 0.9) : 1;
    if (t > blinkAt) {
      eyeL.scale.y = eyeR.scale.y = 0.15; eyes.forEach((e) => { e.scale.y = 0.2; });
      if (t > blinkAt + 0.12) { eyeL.scale.y = eyeR.scale.y = 1; eyes.forEach((e) => { e.scale.y = 1.3; }); blinkAt = t + 2 + Math.random() * 3; }
    }
    const hb = t - st.happyT;
    you.position.y = (red ? 0 : Math.sin(t * 1.6) * 0.008) + (!red && hb >= 0 && hb < 0.7 ? Math.abs(Math.sin(hb * Math.PI * 3)) * 0.09 * (1 - hb / 0.7) : 0);
    sparks.forEach((sp) => {
      const u = sp.userData;
      if (u.life >= 0.8) { sp.visible = false; return; }
      u.life += dt; sp.position.addScaledVector(u.v, dt); u.v.y -= 1.6 * dt;
      sp.material.opacity = 1 - u.life / 0.8; sp.scale.setScalar(0.09 * (1 - u.life / 0.8) + 0.02);
    });
    items.forEach((it, i) => {
      const target = tmp.set(...(h > w ? ITEM_POS_TALL : ITEM_POS)[i]);
      if (h > w) it.label.scale.set(0.6, 0.134, 1); else it.label.scale.set(0.9, 0.2, 1);
      const hov = st.hover === i && it.phase === "show";
      it.label.visible = hov && !!it.text;
      if (it.phase === "in") {
        const q = Math.max(0, Math.min(1, (t - it.t0) / 0.7));
        it.g.visible = q > 0;
        it.g.position.lerpVectors(bot.position, target, ease(q)); it.g.position.y += Math.sin(q * Math.PI) * 0.5;
        it.g.scale.setScalar(Math.max(0.001, ease(q) * IS));
        it.m.rotation.y = (1 - q) * 9; it.m.rotation.x = (1 - q) * 4;
        if (q >= 1) it.phase = "show";
      } else if (it.phase === "show") {
        it.g.visible = true;
        const up = hov ? 0.09 : 0;
        it.g.userData.up = (it.g.userData.up || 0) + (up - (it.g.userData.up || 0)) * (red ? 1 : Math.min(1, dt * 8));
        it.g.position.copy(target); it.g.position.y += it.g.userData.up;
        it.g.scale.setScalar(IS * (hov ? 1.15 + (red ? 0 : Math.sin(t * 9) * 0.05) : 1));
        it.halo.material.opacity = hov ? 0.95 : red ? 0.6 : 0.5 + Math.sin(t * 2.4 + i) * 0.12;
        it.halo.scale.setScalar(hov ? 0.95 : 0.75);
        if (!red) { it.g.position.y += Math.sin(t * 2 + i) * 0.04; it.m.rotation.y += dt * 0.8; it.m.rotation.x *= 0.9; }
      } else if (it.phase === "fly") {
        const q = Math.min(1, (t - it.t0) / 0.6);
        it.g.position.lerpVectors(it.from, chest, ease(q)); it.g.position.y += Math.sin(q * Math.PI) * 0.35;
        it.g.scale.setScalar(Math.max(0.001, IS * (1 - q * 0.75)));
        it.m.rotation.y += dt * 8;
        if (q >= 1) { it.phase = "orbit"; burst(chest, ITEM_COLORS[i]); st.happyT = t; it.resolve?.(); it.resolve = null; }
      } else if (it.phase === "orbit") {
        it.g.visible = true;
        const a = t * 0.5 + i * 2.09;
        tmp.set(-0.5 + Math.cos(a) * 0.85, 1.62 + Math.sin(t * 1.3 + i) * 0.07, -0.4 + Math.sin(a) * 0.72);
        it.g.position.lerp(tmp, Math.min(1, dt * 4));
        it.g.scale.setScalar(it.g.scale.x + (0.5 - it.g.scale.x) * Math.min(1, dt * 4));
        it.m.rotation.y += dt * 1.2; it.halo.material.opacity = 0.45;
      } else if (it.phase === "fade") {
        const q = Math.min(1, (t - it.t0) / 0.35);
        setItemAlpha(it, 1 - q);
        if (q >= 1) { it.phase = "badge"; setItemAlpha(it, 1); it.resolve?.(); it.resolve = null; }
      } else if (it.phase === "badge") {
        it.g.visible = true; it.g.position.set(-1.25, 1.2 + i * 0.26, 0.3); it.g.scale.setScalar(0.42); it.m.rotation.set(0, 0, 0);
      } else it.g.visible = false;
    });

    const tall = camera.aspect < 1, cs = tall ? 0.85 : 1;
    tokens.forEach((k) => {
      k.home.set(...(tall ? HOMES_TALL : HOMES)[k.i]); k.home.y += k.dy;
      if (k.state === "hidden") return;
      if (k.state === "float" || k.state === "pop") {
        const top = toScreen(tmp.copy(k.grp.position).setY(k.grp.position.y + 0.5 * k.grp.scale.x)).y;
        if (top < TOP_PX) k.dy -= 0.015; else if (top > TOP_PX + 30 && k.dy < 0) k.dy = Math.min(0, k.dy + 0.005);
      }
      const talk = talking === "tool" && st.speaker === k.name;
      k.anim(red ? 0 : t, talk && !red);
      if (k.state === "pop") {
        const p = t - k.t0; if (p < 0) return;
        if (!k.chimed) { k.chimed = true; st.onChime?.(); }
        const e = red ? 1 : Math.min(1, p / 0.6);
        k.grp.scale.setScalar(Math.max(0.001, easeBack(e) * cs));
        k.grp.position.lerpVectors(critterStart, k.home, 1 - Math.pow(1 - e, 3));
        k.grp.position.y += red ? 0 : Math.sin(e * Math.PI) * 0.35;
        if (e >= 1) k.state = "float";
      } else if (k.state === "float") {
        k.grp.scale.setScalar(cs);
        k.grp.position.set(k.home.x, k.home.y + (red ? 0 : Math.abs(Math.sin(t * 2.4 + k.i)) * 0.07), k.home.z);
        const hf = ga("highfive", 0.8), pair = tokens.filter((x) => x.state === "float");
        if (hf >= 0 && !red && pair.length > 1 && pair.indexOf(k) < 2) {
          const o = pair[pair.indexOf(k) === 0 ? 1 : 0], e = Math.sin(Math.min(1, hf / 0.8) * Math.PI);
          k.grp.position.x += (o.home.x - k.home.x) * 0.32 * e; k.grp.position.y += 0.25 * e;
          if (hf > 0.38 && !gags.hfBurst && pair.indexOf(k) === 0) { gags.hfBurst = true; burst(tmp2.copy(k.grp.position).lerp(o.grp.position, 0.5), "#FFD27A"); }
        }
        k.grp.rotation.y = red ? 0 : Math.sin(t * 0.8 + k.i) * 0.35;
        k.grp.rotation.z = red ? 0 : Math.sin(t * 2.4 + k.i) * 0.06;
        const sp = t - (k.shrugT ?? -99);
        if (!red && sp >= 0 && sp < 1.8) {
          if (sp < 1.0) k.grp.rotation.y = Math.sin(sp * 9 + k.i) * 0.9;
          else { const e = Math.sin(Math.min(1, (sp - 1.0) / 0.8) * Math.PI); k.grp.position.y += 0.12 * e; k.grp.rotation.z = (k.i % 2 ? 1 : -1) * 0.18 * e; k.grp.scale.set(cs * (1 + 0.12 * e), cs * (1 - 0.12 * e), cs); }
        }
      } else if (k.state === "hop") {
        const e = red ? 1 : Math.min(1, Math.max(0, t - k.t0) / 0.55);
        k.grp.position.lerpVectors(k.home, critterStart, e * e);
        k.grp.position.y += red ? 0 : Math.sin(e * Math.PI) * 0.4;
        k.grp.scale.setScalar(Math.max(0.001, cs * (1 - e)));
        if (e >= 1) k.state = "hidden";
      } else if (k.state === "land") {
        const e = red ? 1 : Math.min(1, (t - k.t0) / 0.9);
        k.grp.scale.setScalar(1);
        k.grp.position.lerpVectors(k.home, landSpot, e);
        k.grp.position.y += red ? 0 : Math.sin(e * Math.PI) * 0.45;
        k.grp.rotation.y = 0; k.grp.rotation.z = 0;
        if (e >= 1) k.state = "onDesk";
      } else if (k.state === "onDesk") {
        k.grp.scale.setScalar(1);
        k.grp.position.copy(landSpot);
        if (!red && talk) k.grp.position.y += Math.abs(Math.sin(t * 7)) * 0.045;
        k.grp.rotation.y = red ? 0 : Math.sin(t * 1.2) * 0.12 - 0.15;
      }
    });

    {
      const wq = t - wakeT;
      const target = asleep ? 0.15 : 1;
      lit += (target - lit) * (red ? 1 : Math.min(1, dt / 0.17));
      const flick = !asleep && !red && wq < 0.45 ? (Math.sin(wq * 90) > 0.2 ? 1 : 0.25) : 1;
      const lampOn = asleep ? 0 : Math.min(1, red ? 1 : wq / 0.1) * flick;
      lampLight.intensity = 2.2 * lampOn; bulb.material.emissiveIntensity = 0.05 + 1.55 * lampOn;
      hemi.intensity = 1.1 * lit; key.intensity = 1.25 * lit; rim.intensity = 1.3 * (0.5 + 0.5 * lit);
      bead.material.emissiveIntensity = asleep ? 1.2 + Math.sin(t * 3.5) * 1.0 : 0.3;
      neon.visible = !(camera.aspect < 1 && !asleep);
      {
        tmp2.setFromMatrixPosition(neon.matrixWorld).project(camera);
        const nx = tmp2.x, ny = tmp2.y;
        const on = neon.visible && Math.abs(nx) < 1.1 && ny > -0.9 && ny < 1.25 && tmp2.z < 1;
        if (on !== neonOn) { neonOn = on; document.body.classList.toggle("neon-on", on); }
      }
      neonMat.opacity = (st.mode === "title" || asleep ? 1 : 0.3) * (red ? 1 : (Math.sin(t * 37) > 0.97 || Math.sin(t * 11.3) > 0.995 ? 0.55 : 0.95 + Math.sin(t * 2) * 0.05));
      if (asleep) {
        head.rotation.x = 0.85; head.rotation.y = 0.1; you.rotation.x = 0.3;
        you.position.y = red ? -0.3 : -0.3 + Math.sin(t * 1.3) * 0.018;
        bot.visible = false; shadowDisc.visible = false;
      } else {
        bot.visible = true; shadowDisc.visible = true;
        if (wq < 1.2 && !red) {
          const pq2 = Math.min(1, Math.max(0, (wq - 0.35) / 0.55));
          const from = tmp.set(2.2, 1.0, -0.65);
          bot.position.lerpVectors(from, bot.position, ease(pq2)); bot.position.y += Math.sin(pq2 * Math.PI) * 0.5;
          if (wq < 0.35) bot.visible = false;
        }
      }
      const hp = head.getWorldPosition(tmp2);
      zs.forEach((z) => {
        const u = (t * 0.35 + z.userData.o) % 1;
        z.visible = asleep && !red;
        z.position.set(hp.x + 0.55 + u * 0.3, hp.y + 0.35 + u * 0.45, hp.z + 0.3);
        const sc = 0.12 + u * 0.14; z.scale.set(sc, sc, 1); z.material.opacity = Math.sin(u * Math.PI);
      });
    }
    if (composer) composer.render(dt); else renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  fontsReady().then(() => { drawPlate(); drawScores(); drawBadge(); drawNeon(); props.redraw(); });
  // Compile every shader up front, including one critter of each kind, so the first reveal doesn't stutter.
  try {
    const kinds = ["clapper", "snip", "bubble", "brush", "brackets", "headset", "chart"];
    for (let i = 0; i < kinds.length; i += 3) { buildTokens(kinds.slice(i, i + 3).map((kind) => ({ name: kind, kind }))); renderer.compile(scene, camera); }
    dropTokens(); tokens = [];
    renderer.compile(scene, camera);
  } catch { /* compile is only a warm-up */ }
  tick();


  api = {
    setShot: (shot, lift = st.lift) => {
      st.shot = SHOTS[shot] ? shot : "wide"; st.lift = lift;
      if (reduced()) { const s = SHOTS[st.shot]; camPos.set(...s.pos); camLook.set(...s.look); camFov = s.fov; }
    },
    setMode: (m) => { if (m === "title" && st.mode !== "title") mugAway = false; st.mode = m; },
    setFrameRect: (r) => { st.rect = r ? { top: r.top, bottom: r.bottom, max: r.max || 1.6 } : null; },
    worldToScreen: (p) => toScreen(new THREE.Vector3(...p)),
    setScores: (rows) => { lbRows = rows; drawScores(); },
    setNameplate: (txt) => { plateText = String(txt || "YOUR JOB HERE").toUpperCase().slice(0, 34); drawPlate(); },
    setDays: (d) => { staffDays = d ? String(d) : ""; drawBadge(); },
    deskGlow: (v) => { st.glow = v ? 1 : 0; },
    dropPaper: () => new Promise((res) => { st.paper = { t0: t }; paper.visible = true; setTimeout(res, reduced() ? 500 : 3400); }),
    clearPaper: () => { st.paper = null; paper.visible = false; },
    setTools: (list = []) => buildTokens(list),
    resetTools: () => tokens.forEach((k) => { k.state = "hidden"; k.chimed = false; k.grp.position.copy(critterStart); k.grp.scale.setScalar(0.001); k.grp.rotation.set(0, 0, 0); }),
    clearTools: (keepMain = false) => tokens.forEach((k) => { if (!(keepMain && k.state === "onDesk")) { k.state = "hidden"; k.grp.scale.setScalar(0.001); } }),
    setAsleep: (v) => { asleep = !!v; if (v) lit = 0.15; },
    wake: () => { if (!asleep) return; asleep = false; wakeT = t; gags.snap = t; you.position.y = 0; },
    lampScreen: () => toScreen(bead.getWorldPosition(new THREE.Vector3())),
    popOne: (i) => { const k = tokens[i]; if (k && k.state === "hidden") { k.chimed = false; k.state = "pop"; k.t0 = t; } },
    critterGag: () => tokens.forEach((k, j) => { k.chimed = j > 0; k.state = "pop"; k.t0 = t + (reduced() ? 0 : j * 0.12); k.shrugT = t + (reduced() ? 0 : 0.9); }),
    hideTools: () => tokens.forEach((k, j) => { if (k.state === "float" || k.state === "pop") { k.state = "hop"; k.t0 = t + (reduced() ? 0 : j * 0.1); } }),
    popTools: () => tokens.forEach((k, j) => { k.chimed = false; k.state = "pop"; k.t0 = t + (reduced() ? 0 : j * 0.2); }),
    landMain: () => {
      tokens.forEach((k) => { if (k.state !== "float") { k.state = "float"; k.grp.scale.setScalar(1); k.grp.position.copy(k.home); } });
      if (tokens[0]) { tokens[0].state = "land"; tokens[0].t0 = t; }
    },
    tokenScreen: (i) => {
      const k = tokens[i];
      if (!k || st.shot !== "tools" || !["float", "pop"].includes(k.state) || k.grp.scale.x < 0.7) return null;
      const v = k.grp.position.clone(); v.y -= 0.38 * k.grp.scale.x;
      const p = toScreen(v);
      return p.z < 1 ? p : null;
    },
    talk: (who, name = null) => { st.talking = who; st.speaker = name; },
    gag: (name) => {
      if (name === "laugh") { st.laughUntil = t + 1.6; return; }
      if (name === "highfive") gags.hfBurst = false;
      if (name === "plate" && st.mode !== "title") return;
      if (name === "punch" && (st.shot === "tools" || st.shot === "tool")) return;
      gags[name] = t;
    },
    resetMug: () => { mugAway = false; },
    headAnchor: (who, name) => {
      const c = speakerPos(who, name);
      if (!c) return null;
      const r = who === "you" ? 0.62 : who === "bot" ? 0.4 : 0.34;
      const top = toScreen(c.clone().add(new THREE.Vector3(0, who === "you" ? 0.95 : who === "bot" ? 0.6 : 0.5, 0)));
      const ctr = toScreen(c.clone());
      if (top.z > 1 || ctr.z > 1) return null;
      return { x: ctr.x, y: top.y, cy: ctr.y, r: Math.abs(ctr.y - top.y) * (r / (who === "you" ? 0.95 : 0.6)) };
    },
    setMouth: (v) => { st.level = v; st.levelAt = v > 0 ? t : -9; },
    mood: (m) => { st.mood = m || ""; },
    slump: (v) => { st.slump = v ? 1 : 0; },
    laugh: (sec = 2.4) => { st.laughUntil = t + sec; },
    setHandlers: (hs) => Object.assign(st, hs),
    setPropsActive: (v) => { st.propsActive = v; if (!v) { props.setHover(null); canvas.style.cursor = ""; } },
    showItems: (equipped = []) => items.forEach((it, i) => {
      if (equipped.includes(i)) { if (!["orbit", "badge", "fly", "fade"].includes(it.phase)) { it.phase = reduced() ? "badge" : "orbit"; it.g.scale.setScalar(0.5); } return; }
      if (it.phase === "show" || it.phase === "in") return;
      setItemAlpha(it, 1); it.g.position.copy(bot.position);
      if (reduced()) { it.phase = "show"; it.m.rotation.set(0, 0, 0); }
      else { it.phase = "in"; it.t0 = t + 0.4 + i * 0.45; }
    }),
    setItemLabels: (names = []) => items.forEach((it, i) => { it.text = names[i] || ""; it.drawLabel(it.text); fontsReady().then(() => it.drawLabel(it.text)); }),
    hoverItem: (i) => { st.hover = i; },
    hideItems: (keepEquipped = false) => items.forEach((it) => {
      if (keepEquipped && ["orbit", "badge"].includes(it.phase)) return;
      it.phase = "hidden"; it.resolve?.(); it.resolve = null; setItemAlpha(it, 1);
    }),
    equip: (i) => new Promise((res) => {
      const it = items[i];
      if (!it || !["show", "in"].includes(it.phase)) return res();
      it.t0 = t; it.resolve = res;
      if (reduced()) { it.phase = "fade"; return; }
      it.from.copy(it.g.position); it.phase = "fly";
    }),
    critterShot: (i = 0, size = 480) => {
      const k = tokens[i];
      if (!k) return null;
      const vis = scene.children.map((o) => o.visible);
      scene.children.forEach((o) => { if (!o.isLight && o !== k.grp) o.visible = false; });
      const saved = { bg: scene.background, fog: scene.fog, pos: k.grp.position.clone(), sc: k.grp.scale.x, rot: k.grp.rotation.clone(), vis: k.grp.visible, enc: renderer.outputEncoding };
      scene.background = L("#2A1E3E"); scene.fog = null;
      k.grp.visible = true; k.grp.position.set(0, 10, 0); k.grp.scale.setScalar(1); k.grp.rotation.set(0, -0.3, 0);
      k.grp.updateMatrixWorld(true);
      const box = new THREE.Box3();
      k.grp.children.forEach((o) => { if (o.isMesh) box.expandByObject(o); });
      const hid = k.grp.children.filter((o) => !o.isMesh && o.visible && new THREE.Box3().setFromObject(o).max.y > box.max.y + (box.max.y - box.min.y) * 0.25);
      hid.forEach((o) => { o.visible = false; });
      const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const dist = (Math.max(sz.x, sz.y) * 0.5 * 1.08) / Math.tan((15 * Math.PI) / 180) + sz.z / 2;
      const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30); cam.position.set(c.x, c.y + dist * 0.05, c.z + dist); cam.lookAt(c);
      renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.render(scene, cam);
      const url = canvas.toDataURL("image/png");
      scene.children.forEach((o, j) => { o.visible = vis[j]; });
      scene.background = saved.bg; scene.fog = saved.fog; renderer.outputEncoding = saved.enc;
      k.grp.position.copy(saved.pos); k.grp.scale.setScalar(saved.sc); k.grp.rotation.copy(saved.rot); k.grp.visible = saved.vis; hid.forEach((o) => { o.visible = true; });
      renderer.setPixelRatio(dpr()); resize();
      return url;
    },
    screenPos: (who) => toScreen(who === "bot" ? bot.position.clone() : new THREE.Vector3(-0.5, 1.95, -0.36)),
    snapshot: (sw, sh) => {
      const saved = { shot: st.shot, lift: st.lift, talking: st.talking };
      renderer.setPixelRatio(1); renderer.setSize(sw, sh, false);
      camera.aspect = sw / sh;
      if (composer) composer.setSize(sw, sh);
      st.shot = "wide"; st.lift = 0; st.talking = null;
      camPos.set(...SHOTS.wide.pos); camLook.set(...SHOTS.wide.look); camFov = SHOTS.wide.fov;
      placeCamera();
      if (composer) composer.render(0.016); else renderer.render(scene, camera);
      const url = canvas.toDataURL("image/jpeg", 0.9);
      Object.assign(st, saved);
      renderer.setPixelRatio(dpr());
      resize();
      return url;
    },
  };

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    canvas.removeEventListener("click", pick);
    renderer.dispose();
    api = null;
  };
}
