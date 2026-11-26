const SHOTS = {
  wide: { pos: [0, 1.75, 5.0], look: [0, 1.45, 0], fov: 34 },
  title: { pos: [0.1, 1.75, 5.2], look: [0.1, 1.5, 0], fov: 32 },
  monitor: { pos: [0.72, 1.62, 1.05], look: [1.33, 1.62, -0.12], fov: 34 },
  you: { pos: [-0.35, 1.95, 2.4], look: [-0.55, 1.8, -0.3], fov: 30 },
  bot: { pos: [0.95, 1.5, 1.85], look: [0.72, 1.42, 0.35], fov: 30 },
  items: { pos: [0.1, 2.25, 4.3], look: [0.15, 1.5, 0.2], fov: 36 },
};
const ITEM_POS = [[-0.12, 1.66, 0.85], [0.3, 1.86, 0.95], [0.72, 1.66, 0.85]];
export const ITEM_COLORS = ["#8FE3FF", "#FF9EC4", "#FFB067"];
const BOT_HOME = [0.72, 1.42, 0.35];
const EXTRA = { title: [1, 1.7], wide: [1.3, 2.0], items: [1.3, 2.0], monitor: [1, 2.9] };
const TOKEN_POS = [[0.12, 2.12, -0.5], [-1.3, 1.95, -0.6], [1.42, 2.28, -0.7]];

let api = null;
const noop = () => {};
export const desk = new Proxy({}, { get: (_, k) => (api && api[k]) || noop });

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (k) => 1 - Math.pow(1 - k, 3);

export function mountDesk(canvas) {
  const THREE = window.THREE;
  if (!THREE) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0C0814");
  scene.fog = new THREE.Fog("#0C0814", 7, 14);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const facet = (geo, amp) => {
    const pos = geo.attributes.position, map = {}, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      if (map[k] === undefined) map[k] = (rnd() - 0.5) * amp;
      v.addScaledVector(v.clone().normalize(), map[k]);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85, metalness: 0, ...o });
  const glowMat = (c, i = 1.5) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, flatShading: true });
  const mesh = (geo, m, p, parent) => {
    const x = new THREE.Mesh(geo, m);
    if (p) x.position.set(p[0], p[1], p[2]);
    x.castShadow = true;
    x.receiveShadow = true;
    (parent || scene).add(x);
    return x;
  };

  // sky + city
  const sky = document.createElement("canvas"); sky.width = 1024; sky.height = 640;
  const g = sky.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, "#2B1F5C"); grad.addColorStop(0.42, "#6A3A8E"); grad.addColorStop(0.7, "#C25C8E"); grad.addColorStop(0.92, "#F29A6B");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 640);
  [[40, 250], [150, 330], [260, 210], [360, 380], [470, 260], [600, 340], [700, 230], [820, 300], [930, 260]].forEach(([x, h], i) => {
    const w = 90 + (i % 3) * 14;
    g.fillStyle = "#17112A"; g.fillRect(x, 640 - h, w, h);
    for (let wy = 640 - h + 18; wy < 620; wy += 26) for (let wx = x + 12; wx < x + w - 14; wx += 22) {
      const r = rnd();
      if (r > 0.78) { g.fillStyle = r > 0.93 ? "#8FE3FF" : "#FFD27A"; g.fillRect(wx, wy, 9, 11); }
    }
  });
  const skyTex = new THREE.CanvasTexture(sky); skyTex.encoding = THREE.sRGBEncoding;
  mesh(new THREE.PlaneGeometry(9.5, 5.6), new THREE.MeshBasicMaterial({ map: skyTex }), [0, 2.3, -3]);
  const frameM = mat("#1A1424");
  [-2.4, 0, 2.4].forEach((x) => mesh(new THREE.BoxGeometry(0.14, 5.6, 0.14), frameM, [x, 2.3, -2.92]));
  mesh(new THREE.BoxGeometry(9.5, 0.14, 0.14), frameM, [0, 3.05, -2.92]);
  mesh(new THREE.BoxGeometry(9.5, 0.6, 0.3), frameM, [0, 0.15, -2.85]);

  // bokeh
  const bc = document.createElement("canvas"); bc.width = bc.height = 64;
  const bg = bc.getContext("2d"), rg = bg.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.55, "rgba(255,255,255,.55)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  bg.fillStyle = rg; bg.fillRect(0, 0, 64, 64);
  const bokehTex = new THREE.CanvasTexture(bc);
  const sprite = (col, op) => new THREE.Sprite(new THREE.SpriteMaterial({ map: bokehTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
  const bokeh = [];
  for (let i = 0; i < 18; i++) {
    const s = sprite(["#FFD27A", "#FFB067", "#8FE3FF", "#FF9EC4"][i % 4], 0.35 + rnd() * 0.35);
    const sc = 0.18 + rnd() * 0.35; s.scale.set(sc, sc, 1);
    s.position.set(-3.6 + rnd() * 7.2, 0.9 + rnd() * 2.8, -2.2 + rnd() * 0.9);
    s.userData.ph = rnd() * 6; scene.add(s); bokeh.push(s);
  }

  // room + desk props
  mesh(new THREE.PlaneGeometry(14, 10), mat("#1A1016"), [0, 0, 0]).rotation.x = -Math.PI / 2;
  const deskM = mat("#7A4B33", { emissive: "#FFB067", emissiveIntensity: 0 });
  const deskTop = mesh(facet(new THREE.BoxGeometry(3.6, 0.14, 1.5, 3, 1, 2), 0.02), deskM, [0, 0.92, 0.15]);
  const deskBody = mesh(new THREE.BoxGeometry(3.5, 0.85, 1.3), mat("#5C3726"), [0, 0.45, 0.1]);
  mesh(new THREE.BoxGeometry(1.0, 0.05, 0.32), mat("#1E2433"), [0.15, 1.02, 0.45]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) mesh(new THREE.BoxGeometry(0.075, 0.025, 0.07), mat(r === 1 && c === 4 ? "#FFB067" : "#3A4258"), [-0.28 + c * 0.095, 1.055, 0.36 + r * 0.09]);
  const book = mesh(new THREE.BoxGeometry(0.7, 0.02, 0.45), mat("#F4EBDD"), [-0.55, 1.0, 0.55]); book.rotation.y = 0.12;
  mesh(new THREE.BoxGeometry(0.72, 0.012, 0.47), mat("#E0434E"), [-0.55, 0.988, 0.55]).rotation.y = 0.12;
  mesh(new THREE.BoxGeometry(0.03, 0.03, 0.4), mat("#FFB067"), [-0.32, 1.03, 0.56]).rotation.y = 0.3;
  mesh(facet(new THREE.CylinderGeometry(0.13, 0.12, 0.26, 10), 0.012), mat("#F7F1E8"), [0.95, 1.12, 0.55]);
  const handle = mesh(new THREE.TorusGeometry(0.07, 0.022, 5, 8), mat("#F7F1E8"), [1.09, 1.12, 0.55]); handle.rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 10), mat("#4A2A1A"), [0.95, 1.245, 0.55]);
  mesh(facet(new THREE.IcosahedronGeometry(0.16, 0), 0.05), mat("#3F7A4E"), [-1.45, 1.17, -0.1]);
  mesh(facet(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 7), 0.01), mat("#C8734B"), [-1.45, 1.03, -0.1]);

  // monitor + scrolling code
  const code = document.createElement("canvas"); code.width = 256; code.height = 512;
  const cg = code.getContext("2d"); cg.fillStyle = "#1A2140"; cg.fillRect(0, 0, 256, 512);
  const cols = ["#9AB8FF", "#E9EEFF", "#7FD6E6", "#FFD27A", "#FF9EC4"];
  for (let y = 10; y < 506; y += 12) {
    let x = 14 + ((y / 12) % 3) * 14;
    const n = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) { const w = 20 + rnd() * 60; cg.fillStyle = cols[Math.floor(rnd() * cols.length)]; cg.fillRect(x, y, w, 6); x += w + 8; }
  }
  const codeTex = new THREE.CanvasTexture(code); codeTex.encoding = THREE.sRGBEncoding;
  codeTex.wrapT = THREE.RepeatWrapping; codeTex.repeat.set(1, 0.32);
  const mon = new THREE.Group(); mon.position.set(1.35, 1.0, -0.15); mon.rotation.y = -0.55; scene.add(mon);
  mesh(new THREE.BoxGeometry(1.1, 0.72, 0.06), mat("#12131A"), [0, 0.62, 0], mon);
  const codeMat = new THREE.MeshBasicMaterial({ map: codeTex });
  const lb = document.createElement("canvas"); lb.width = 512; lb.height = 320;
  const lbTex = new THREE.CanvasTexture(lb); lbTex.encoding = THREE.sRGBEncoding;
  const lbMat = new THREE.MeshBasicMaterial({ map: lbTex });
  let lbRows = [];
  const drawScores = () => {
    const c = lb.getContext("2d");
    c.fillStyle = "#141A36"; c.fillRect(0, 0, 512, 320);
    c.textBaseline = "top"; c.textAlign = "left";
    c.fillStyle = "#FFB067"; c.font = "700 34px Fredoka, Nunito, sans-serif"; c.fillText("LONGEST SURVIVORS", 26, 22);
    c.font = "800 25px Nunito, sans-serif";
    lbRows.slice(0, 5).forEach((r, i) => {
      const y = 84 + i * 46;
      if (i % 2 === 0) { c.fillStyle = "rgba(255,244,234,.07)"; c.fillRect(16, y - 9, 480, 42); }
      c.fillStyle = i === 0 ? "#FFB067" : "#CFC3DD"; c.fillText(String(i + 1), 28, y);
      c.fillStyle = "#FFF4EA"; c.fillText(r.initials, 62, y);
      let job = r.job;
      while (c.measureText(job).width > 250 && job.length > 3) job = job.slice(0, -1);
      c.fillText(job === r.job ? job : `${job.trimEnd()}…`, 136, y);
      c.textAlign = "right"; c.fillStyle = "#7CE0B5"; c.fillText(r.days, 490, y); c.textAlign = "left";
    });
    lbTex.needsUpdate = true;
  };
  drawScores();
  const screen = mesh(new THREE.PlaneGeometry(1.0, 0.62), codeMat, [0, 0.62, 0.035], mon);
  mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), mat("#12131A"), [0, 0.15, -0.05], mon);
  mesh(new THREE.BoxGeometry(0.45, 0.03, 0.3), mat("#12131A"), [0, 0.02, -0.05], mon);
  const screenGlow = new THREE.PointLight("#7FA8FF", 0.9, 2.6); screenGlow.position.set(1.0, 1.6, 0.3); scene.add(screenGlow);

  // nameplate
  const npCan = document.createElement("canvas"); npCan.width = 512; npCan.height = 128;
  const npTex = new THREE.CanvasTexture(npCan); npTex.encoding = THREE.sRGBEncoding;
  let plateText = "YOUR JOB HERE";
  const drawPlate = () => {
    const c = npCan.getContext("2d");
    c.fillStyle = "#2A1A14"; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "#D9A441"; c.lineWidth = 8; c.strokeRect(8, 8, 496, 112);
    let fs = 56;
    const f = () => { c.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; };
    f(); while (c.measureText(plateText).width > 456 && fs > 20) { fs -= 2; f(); }
    c.fillStyle = "#F4D58D"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(plateText, 256, 68);
    npTex.needsUpdate = true;
  };
  drawPlate();
  if (document.fonts) document.fonts.ready.then(() => { drawPlate(); drawScores(); });
  const plate = new THREE.Group(); plate.position.set(-0.05, 0.99, 0.8); scene.add(plate);
  const plateIn = new THREE.Group(); plateIn.rotation.x = -0.35; plate.add(plateIn);
  mesh(new THREE.BoxGeometry(0.62, 0.17, 0.08), mat("#3A2418"), [0, 0.085, 0], plateIn);
  mesh(new THREE.PlaneGeometry(0.58, 0.145), new THREE.MeshBasicMaterial({ map: npTex }), [0, 0.085, 0.041], plateIn);
  let plateX = -0.05, lastNudge = 0;

  // paper
  const paper = mesh(new THREE.BoxGeometry(0.36, 0.006, 0.48), mat("#FBF6EC"), [0.25, 3, 0.68]);
  for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(k === 0 ? 0.18 : 0.26, 0.004, 0.025), mat(k === 0 ? "#E0434E" : "#9A93A8"), [k === 0 ? -0.05 : 0, 0.004, -0.17 + k * 0.08], paper);
  paper.visible = false;

  // YOU
  const you = new THREE.Group(); you.position.set(-0.55, 0, -0.35); scene.add(you);
  const skin = mat("#F2B48C"), hairM = mat("#3A2620"), jacket = mat("#2F8F83"), shirt = mat("#F3EEE6"), tie = mat("#E0434E"), ink = mat("#141018", { roughness: 0.4 });
  mesh(facet(new THREE.CylinderGeometry(0.36, 0.56, 0.95, 9), 0.04), jacket, [0, 1.0, 0], you);
  mesh(new THREE.BoxGeometry(0.24, 0.5, 0.05), shirt, [0, 1.17, 0.36], you).rotation.x = -0.12;
  mesh(new THREE.BoxGeometry(0.07, 0.36, 0.03), tie, [0, 1.12, 0.39], you).rotation.x = -0.12;
  const head = new THREE.Group(); head.position.set(0, 1.88, 0.02); you.add(head);
  mesh(facet(new THREE.IcosahedronGeometry(0.56, 2), 0.035), skin, [0, 0, 0], head).scale.set(1, 0.96, 0.94);
  mesh(facet(new THREE.SphereGeometry(0.6, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), 0.05), hairM, [0, 0.04, -0.03], head).rotation.x = -0.35;
  mesh(facet(new THREE.SphereGeometry(0.58, 9, 6), 0.05), hairM, [0, -0.05, -0.16], head).scale.set(1.02, 1, 0.75);
  [-1, 1].forEach((s) => {
    mesh(new THREE.SphereGeometry(0.05, 8, 6), ink, [s * 0.19, -0.02, 0.5], head);
    mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 18), ink, [s * 0.19, -0.02, 0.52], head);
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), ink, [s * 0.36, 0, 0.32], head).rotation.x = Math.PI / 2;
  });
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 4), ink, [0, 0, 0.55], head).rotation.z = Math.PI / 2;
  const youMouth = mesh(new THREE.BoxGeometry(0.08, 0.018, 0.02), ink, [0, -0.22, 0.51], head);
  const armL = mesh(facet(new THREE.CylinderGeometry(0.13, 0.12, 0.62, 7), 0.02), jacket, [-0.5, 1.08, 0.25], you); armL.rotation.set(1.15, 0, 0.35);
  const armR = mesh(facet(new THREE.CylinderGeometry(0.13, 0.12, 0.62, 7), 0.02), jacket, [0.5, 1.08, 0.25], you); armR.rotation.set(1.15, 0, -0.35);
  mesh(facet(new THREE.IcosahedronGeometry(0.11, 1), 0.02), skin, [-0.28, 1.06, 0.55], you);
  mesh(facet(new THREE.IcosahedronGeometry(0.11, 1), 0.02), skin, [0.28, 1.06, 0.55], you);
  const phone = mesh(new THREE.BoxGeometry(0.2, 0.36, 0.03), mat("#16151C"), [-0.18, 1.2, 0.6], you); phone.rotation.set(-0.5, 0.2, -0.15);
  mesh(new THREE.PlaneGeometry(0.16, 0.3), glowMat("#8FE3FF", 0.6), [0, 0, 0.017], phone);

  // THE AI
  const bot = new THREE.Group(); bot.position.set(...BOT_HOME); scene.add(bot);
  const botBodyM = mat("#C9B8F2"), faceM = mat("#1C1830", { roughness: 0.3 }), eyeM = glowMat("#6FF0FF", 1.6);
  mesh(facet(new THREE.IcosahedronGeometry(0.3, 1), 0.05), botBodyM, [0, 0, 0], bot).scale.set(1.15, 1, 1);
  mesh(new THREE.BoxGeometry(0.4, 0.26, 0.06), faceM, [0, 0.02, 0.27], bot).rotation.x = -0.05;
  const eyeL = mesh(new THREE.BoxGeometry(0.06, 0.09, 0.02), eyeM, [-0.08, 0.03, 0.31], bot);
  const eyeR = mesh(new THREE.BoxGeometry(0.06, 0.09, 0.02), eyeM, [0.08, 0.03, 0.31], bot);
  const botMouth = mesh(new THREE.BoxGeometry(0.1, 0.016, 0.02), eyeM, [0, -0.06, 0.31], bot);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 4), mat("#8E80B8"), [0, 0.36, 0], bot);
  const antM = glowMat("#FF7FB0", 1.4);
  mesh(new THREE.IcosahedronGeometry(0.045, 0), antM, [0, 0.47, 0], bot);
  [-1, 1].forEach((s) => mesh(facet(new THREE.IcosahedronGeometry(0.07, 0), 0.01), botBodyM, [s * 0.38, -0.08, 0.05], bot));
  const botLight = new THREE.PointLight("#6FF0FF", 0.5, 1.4); botLight.position.set(0, 0, 0.5); bot.add(botLight);
  const steam = Array.from({ length: 4 }, (_, i) => { const sp = sprite("#FFFFFF", 0); sp.userData.ph = i / 4; scene.add(sp); return sp; });
  const shadowDisc = mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.25 }), [0.72, 1.0, 0.35]);
  shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.castShadow = false;

  // power-up items
  const items = ITEM_COLORS.map((col, i) => {
    const gi = new THREE.Group(); gi.visible = false; gi.userData.idx = i; scene.add(gi);
    if (i === 0) {
      mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), mat("#2FBF8F"), [0, 0, 0], gi);
      mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), mat("#1A1424"), [0, 0.01, 0], gi);
      for (let k = -1; k <= 1; k++) [[k * 0.08, 0.18], [k * 0.08, -0.18], [0.18, k * 0.08], [-0.18, k * 0.08]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.035, 0.02, 0.035), mat("#E8D9A8"), [x, 0, z], gi));
      gi.rotation.x = 0.9;
    } else if (i === 1) {
      mesh(new THREE.BoxGeometry(0.34, 0.26, 0.07), mat("#E0434E"), [0, 0, 0], gi);
      mesh(new THREE.BoxGeometry(0.3, 0.24, 0.075), mat("#F4EBDD"), [0.025, 0, 0], gi);
      mesh(new THREE.BoxGeometry(0.2, 0.03, 0.08), mat("#FFB067"), [0, 0.06, 0.002], gi);
    } else {
      mesh(facet(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 6), 0.005), mat("#B9C2D0", { metalness: 0.3 }), [0, -0.06, 0], gi);
      const hd = mesh(new THREE.TorusGeometry(0.075, 0.032, 5, 8, Math.PI * 1.45), mat("#B9C2D0", { metalness: 0.3 }), [0, 0.16, 0], gi);
      hd.rotation.z = -0.6;
      mesh(new THREE.BoxGeometry(0.06, 0.12, 0.05), mat("#FFB067"), [0, -0.17, 0], gi);
      gi.rotation.z = 0.5;
    }
    const halo = sprite(col, 0.55); halo.scale.set(0.7, 0.7, 1); halo.position.z = -0.08; gi.add(halo);
    const lt = new THREE.PointLight(col, 0.5, 1.1); gi.add(lt);
    return { g: gi, phase: "hidden", t0: 0, from: new THREE.Vector3(), resolve: null };
  });

  // lights
  scene.add(new THREE.HemisphereLight("#7A5CB8", "#1A0C10", 0.32));
  const key = new THREE.DirectionalLight("#FFC48A", 0.45); key.position.set(2.5, 4, 3.5); scene.add(key);
  const rim = new THREE.DirectionalLight("#FF7FB8", 1.1); rim.position.set(-3, 3, -3); scene.add(rim);
  const spot = new THREE.SpotLight("#FFB877", 2.6, 8, 0.62, 0.7, 1.1);
  spot.position.set(-0.5, 3.5, 2.1); spot.target.position.set(0.1, 1.2, 0.25); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); scene.add(spot); scene.add(spot.target);

  // state
  const st = { shot: "title", talking: null, mode: "title", lift: 0, laughUntil: 0, slump: 0, botIn: reduced() ? 1 : 0, glow: 0, paper: null, onTap: null, onItem: null, onDesk: null, onMonitor: null, onChime: null };
  const botOff = new THREE.Vector3(), botTgt = new THREE.Vector3();
  let botRy = 0;
  let tokens = [];
  const tokenTex = (tool) => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g2 = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
    let logo = null;
    const draw = () => {
      g2.clearRect(0, 0, 256, 256);
      if (logo) {
        g2.fillStyle = "#FFFFFF"; g2.beginPath(); g2.arc(128, 128, 116, 0, Math.PI * 2); g2.fill();
        const iw = logo.naturalWidth || 160, ih = logo.naturalHeight || 160, sc = Math.min(150 / iw, 150 / ih);
        g2.drawImage(logo, 128 - (iw * sc) / 2, 128 - (ih * sc) / 2, iw * sc, ih * sc);
      } else {
        const ws = tool.name.split(" ");
        let fs = 62;
        const f = () => { g2.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; };
        f(); while ((ws.some((w) => g2.measureText(w).width > 196) || ws.length * fs * 1.05 > 190) && fs > 20) { fs -= 2; f(); }
        g2.fillStyle = "#FFFFFF"; g2.textAlign = "center"; g2.textBaseline = "middle";
        ws.forEach((w, i) => g2.fillText(w, 128, 128 + (i - (ws.length - 1) / 2) * fs * 1.05));
      }
      tex.needsUpdate = true;
    };
    draw();
    if (document.fonts) document.fonts.ready.then(draw);
    if (tool.logo_url) { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => { logo = img; draw(); }; img.src = tool.logo_url; }
    return tex;
  };
  const makeToken = (tool, i) => {
    const gt = new THREE.Group(); gt.visible = false; scene.add(gt);
    const coin = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 8), mat(tool.brand_colour || "#6A3A8E", { roughness: 0.55, emissive: tool.brand_colour || "#6A3A8E", emissiveIntensity: 0.18 }), [0, 0, 0], gt);
    coin.rotation.set(Math.PI / 2, Math.PI / 8, 0);
    const fm = new THREE.MeshBasicMaterial({ map: tokenTex(tool), transparent: true });
    const front = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), fm); front.position.z = 0.04; gt.add(front);
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), fm); back.position.z = -0.04; back.rotation.y = Math.PI; gt.add(back);
    return { g: gt, i, phase: "hidden", t0: 0, home: new THREE.Vector3(...TOKEN_POS[i % 3]), from: new THREE.Vector3(), chimed: false, resolve: null };
  };
  const dropToken = (tk) => { tk.g.parent?.remove(tk.g); };
  const chestOf = () => bot.position.clone().add(new THREE.Vector3(0, -0.17, 0.3));
  const camPos = new THREE.Vector3(...SHOTS.wide.pos), camLook = new THREE.Vector3(...SHOTS.wide.look);
  let camFov = SHOTS.wide.fov, t = 0, blinkAt = 2, raf = 0, w = 1, h = 1, last = performance.now();
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const chest = new THREE.Vector3(-0.55, 1.3, 0.05);

  const resize = () => {
    w = canvas.clientWidth || window.innerWidth; h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", resize); resize();

  const shotName = () => st.shot;
  const placeCamera = (portrait) => {
    const extra = (EXTRA[st.shot] || [1, 2.3])[portrait ? 1 : 0];
    const look = camLook.clone();
    look.y -= st.lift * (portrait ? 1 : 0.6);
    const dir = camPos.clone().sub(camLook).multiplyScalar(extra);
    camera.position.copy(camLook).add(dir);
    camera.fov = camFov; camera.updateProjectionMatrix(); camera.lookAt(look);
    const dist = dir.length();
    scene.fog.near = dist + 2; scene.fog.far = dist + 9;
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
    if (st.onTap) st.onTap();
  };
  canvas.addEventListener("click", pick);

  const tick = () => {
    const red = reduced();
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const s = SHOTS[shotName()];
    const k = red ? 1 : 1 - Math.pow(0.02, dt);
    camPos.lerp(tmp.set(...s.pos), k); camLook.lerp(tmp2.set(...s.look), k); camFov += (s.fov - camFov) * k;
    placeCamera(h > w);

    st.botIn = red ? 1 : Math.min(1, st.botIn + dt / 1.6);
    const laughing = t < st.laughUntil;
    const idle = st.mode === "title" && !red && !st.paper && st.shot !== "monitor";
    const cyc = t % 10;
    botTgt.set(0, 0, 0); botRy = red ? 0 : Math.sin(t * 0.9) * 0.18;
    if (idle) botTgt.set(-0.6, 0, 0.2);
    if (idle && !st.talking) {
      if (cyc > 2.5 && cyc < 5) { botTgt.set(0.34, 0.2, -0.02); botRy = 2.5; }
      else if (cyc < 2.5 || (cyc >= 5 && cyc < 7.8)) botTgt.set(-0.6, 0, 0.2);
      else if (cyc >= 5 && cyc < 7.5) botRy = 0;
      else if (cyc >= 7.8 && cyc < 9.2) {
        botTgt.set(plate.position.x + 0.36 - BOT_HOME[0], 1.2 - BOT_HOME[1], 0.78 - BOT_HOME[2]); botRy = -0.6;
        if (cyc > 8.4 && t - lastNudge > 5) { lastNudge = t; plateX = Math.min(0.62, plateX + 0.08); }
      }
    }
    if (st.shot === "monitor") { botTgt.set(-0.8, 0.15, 0.05); botRy = 0.5; }
    const pq = st.paper ? t - st.paper.t0 : -1;
    const land = tmp2.set(0.25, 1.0, 0.68);
    if (st.paper && !red) {
      if (pq < 0.6) { paper.position.set(land.x, 2.6 - 1.6 * ease(pq / 0.6), land.z); paper.rotation.set(Math.sin(pq * 12) * 0.3 * (1 - pq / 0.6), 0, 0); }
      else if (pq < 1.4) { paper.position.copy(land); paper.rotation.set(0, 0, 0); botTgt.set(land.x - BOT_HOME[0], 1.3 - BOT_HOME[1], land.z - BOT_HOME[2]); botRy = 0; }
      else botTgt.set(0, 0.05, 0.1);
    }
    botOff.lerp(botTgt, red ? 1 : Math.min(1, dt * 3));
    plate.position.x += (plateX - plate.position.x) * (red ? 1 : Math.min(1, dt * 4));
    const bx = BOT_HOME[0] + botOff.x + (1 - ease(st.botIn)) * 3.2;
    bot.position.set(bx, BOT_HOME[1] + botOff.y + (red ? 0 : Math.sin(t * 2.1) * 0.05) + (laughing && !red ? Math.abs(Math.sin(t * 16)) * 0.1 : 0), BOT_HOME[2] + botOff.z);
    if (st.paper && (red || pq >= 1.4)) { paper.position.copy(bot.position).add(tmp.set(-0.36, -0.02, 0.18)); paper.rotation.set(Math.PI / 2, 0, 0.08); }
    bot.rotation.y = st.mode === "overload" && !red ? t * 6 : bot.rotation.y + (botRy - bot.rotation.y) * (red ? 1 : Math.min(1, dt * 4));
    bot.rotation.z = laughing && !red ? Math.sin(t * 22) * 0.18 : 0;
    shadowDisc.position.set(bx, 1.0, bot.position.z);
    deskM.emissiveIntensity += ((st.glow ? 0.35 : 0) - deskM.emissiveIntensity) * 0.15;
    steam.forEach((sp) => {
      const q = red ? 0.4 : (t * 0.35 + sp.userData.ph) % 1;
      sp.position.set(0.95 + Math.sin(q * 6 + sp.userData.ph * 9) * 0.03, 1.3 + q * 0.45, 0.55);
      sp.material.opacity = red ? 0.15 : Math.sin(q * Math.PI) * 0.32;
      sp.scale.setScalar(0.08 + q * 0.12);
    });
    const wantLb = st.mode === "title";
    if ((screen.material === lbMat) !== wantLb) screen.material = wantLb ? lbMat : codeMat;
    shadowDisc.scale.setScalar(red ? 1 : 1 - Math.sin(t * 2.1) * 0.12);
    eyeM.color.set(st.mode === "overload" ? "#FF5A6E" : "#6FF0FF"); eyeM.emissive.copy(eyeM.color);
    const scan = st.mode === "scan" || (st.paper && pq >= 1.4 && pq < 3.6) ? Math.sin(t * 5) * 0.045 : 0;
    eyeL.position.x = -0.08 + scan; eyeR.position.x = 0.08 + scan;
    codeTex.offset.y -= dt * (st.mode === "scan" ? 0.9 : 0.03);
    screenGlow.intensity = st.mode === "scan" ? 0.9 + Math.sin(t * 9) * 0.25 : 0.9;

    const talking = st.talking;
    const typing = st.mode === "title" && !red && !talking && t % 3.1 < 1.3;
    armL.rotation.x = 1.15 + (typing ? Math.sin(t * 38) * 0.07 : 0);
    armR.rotation.x = 1.15 + (typing ? Math.sin(t * 38 + 1.7) * 0.07 : 0);
    const glance = st.mode === "title" && !red && t % 4.3 > 3.5;
    const lookAtBot = talking === "bot" || st.mode === "scan" || glance || !!st.paper;
    head.rotation.y += ((lookAtBot ? 0.38 : 0) - head.rotation.y) * (red ? 1 : 0.08);
    head.rotation.x += ((st.slump ? 0.22 : 0) - head.rotation.x) * (red ? 1 : 0.08);
    head.rotation.z = red ? 0 : Math.sin(t * 1.3) * 0.03;
    you.rotation.x += ((st.slump ? 0.06 : 0) - you.rotation.x) * (red ? 1 : 0.06);
    if (!red) bokeh.forEach((b) => { b.material.opacity = 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(t * 0.8 + b.userData.ph)); });
    antM.emissiveIntensity = laughing ? 2.6 : red ? 1.4 : 1 + Math.sin(t * 4) * 0.6;
    youMouth.scale.y = talking === "you" ? 1 + Math.abs(Math.sin(t * 14)) * 3 : 1;
    botMouth.scale.x = talking === "bot" || laughing ? 0.6 + Math.abs(Math.sin(t * 12)) * 0.9 : 1;
    if (t > blinkAt) { eyeL.scale.y = eyeR.scale.y = 0.15; if (t > blinkAt + 0.12) { eyeL.scale.y = eyeR.scale.y = 1; blinkAt = t + 2 + Math.random() * 3; } }

    items.forEach((it, i) => {
      const target = tmp.set(...ITEM_POS[i]);
      if (it.phase === "in") {
        const q = Math.max(0, Math.min(1, (t - it.t0) / 0.6));
        it.g.visible = q > 0;
        it.g.position.lerpVectors(bot.position, target, ease(q));
        it.g.scale.setScalar(Math.max(0.001, ease(q)));
        if (q >= 1) it.phase = "show";
      } else if (it.phase === "show") {
        it.g.visible = true; it.g.scale.setScalar(1);
        it.g.position.copy(target);
        if (!red) { it.g.position.y += Math.sin(t * 2 + i) * 0.04; it.g.rotation.y += dt * 0.8; }
      } else if (it.phase === "fly") {
        const q = Math.min(1, (t - it.t0) / 0.7);
        it.g.position.lerpVectors(it.from, chest, ease(q)); it.g.position.y += Math.sin(q * Math.PI) * 0.35;
        it.g.scale.setScalar(Math.max(0.001, 1 - q * 0.85));
        if (q >= 1) { it.phase = "gone"; it.g.visible = false; it.resolve?.(); it.resolve = null; }
      } else it.g.visible = false;
    });

    tokens.forEach((tk) => {
      if (tk.phase === "pop") {
        const q = (t - tk.t0) / 0.7;
        tk.g.visible = q > 0;
        if (q > 0 && !tk.chimed) { tk.chimed = true; st.onChime?.(); }
        const qq = Math.max(0, Math.min(1, q));
        tk.g.position.lerpVectors(tmp.set(1.35, 1.35, -0.45), tk.home, ease(qq));
        tk.g.scale.setScalar(Math.max(0.001, 1 - Math.cos(qq * 7.5) * Math.exp(-qq * 5)));
        if (q >= 1) tk.phase = "float";
      } else if (tk.phase === "float") {
        tk.g.visible = true; tk.g.scale.setScalar(1);
        tk.g.position.copy(tk.home);
        if (!red) { tk.g.position.y += Math.sin(t * 1.8 + tk.i * 2) * 0.05; tk.g.rotation.y = t * 0.6 + tk.i; }
      } else if (tk.phase === "fly") {
        const q = Math.min(1, (t - tk.t0) / 0.8);
        tk.g.position.lerpVectors(tk.from, chestOf(), ease(q));
        tk.g.position.y += Math.sin(q * Math.PI) * 0.3;
        tk.g.scale.setScalar(1 - 0.58 * q);
        tk.g.rotation.y *= 0.85;
        if (q >= 1) { tk.phase = "badge"; bot.add(tk.g); tk.g.position.set(0, -0.17, 0.3); tk.g.rotation.set(0, 0, 0); tk.g.scale.setScalar(0.42); tk.resolve?.(); }
      }
    });

    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  tick();

  api = {
    setShot: (shot, lift = st.lift) => {
      st.shot = SHOTS[shot] ? shot : "wide"; st.lift = lift;
      if (reduced()) { const s = SHOTS[shotName()]; camPos.set(...s.pos); camLook.set(...s.look); camFov = s.fov; }
    },
    setMode: (m) => { st.mode = m; },
    setScores: (rows) => { lbRows = rows; drawScores(); },
    setNameplate: (txt) => { plateText = String(txt || "YOUR JOB HERE").toUpperCase().slice(0, 34); drawPlate(); },
    deskGlow: (v) => { st.glow = v ? 1 : 0; },
    dropPaper: () => new Promise((res) => { st.paper = { t0: t }; paper.visible = true; setTimeout(res, reduced() ? 500 : 3400); }),
    clearPaper: () => { st.paper = null; paper.visible = false; },
    setTools: (list = []) => { tokens.forEach(dropToken); tokens = list.slice(0, 3).map(makeToken); },
    clearTools: (keepBadge = false) => { tokens.forEach((tk) => { if (!(keepBadge && tk.phase === "badge")) { dropToken(tk); tk.phase = "gone"; } }); },
    popTools: () => tokens.forEach((tk, i) => {
      tk.chimed = false;
      if (reduced()) { tk.phase = "float"; tk.g.visible = true; tk.g.position.copy(tk.home); tk.g.rotation.set(0, 0, 0); if (!i) st.onChime?.(); }
      else { tk.phase = "pop"; tk.t0 = t + i * 0.9; }
    }),
    badge: () => new Promise((res) => {
      const tk = tokens[0];
      if (!tk) return res();
      if (reduced()) { tk.phase = "badge"; bot.add(tk.g); tk.g.visible = true; tk.g.position.set(0, -0.17, 0.3); tk.g.rotation.set(0, 0, 0); tk.g.scale.setScalar(0.42); return res(); }
      tk.g.visible = true; tk.from.copy(tk.g.position); tk.t0 = t; tk.phase = "fly"; tk.resolve = res;
    }),
    tokenScreen: (i) => {
      const tk = tokens[i];
      if (!tk || !["pop", "float"].includes(tk.phase) || !tk.g.visible) return null;
      const v = tk.g.position.clone().add(tmp.set(0, 0.34, 0)).project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    talk: (who) => { st.talking = who; },
    slump: (v) => { st.slump = v ? 1 : 0; },
    laugh: (sec = 2.4) => { st.laughUntil = t + sec; },
    setHandlers: (hs) => Object.assign(st, hs),
    showItems: (equipped = []) => items.forEach((it, i) => {
      if (equipped.includes(i)) { it.phase = "gone"; return; }
      if (it.phase === "show" || it.phase === "in") return;
      if (reduced()) it.phase = "show";
      else { it.phase = "in"; it.t0 = t + 0.4 + i * 0.45; }
    }),
    hideItems: () => items.forEach((it) => { if (it.phase !== "fly") it.phase = "hidden"; it.resolve?.(); it.resolve = null; }),
    equip: (i) => new Promise((res) => {
      const it = items[i];
      if (!it || reduced() || !["show", "in"].includes(it.phase)) { if (it) it.phase = "gone"; return res(); }
      it.from.copy(it.g.position); it.t0 = t; it.phase = "fly"; it.resolve = res;
    }),
    screenPos: (who) => {
      const v = who === "bot" ? bot.position.clone() : new THREE.Vector3(-0.55, 1.7, -0.3);
      v.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    snapshot: (sw, sh) => {
      const saved = { shot: st.shot, lift: st.lift, talking: st.talking };
      renderer.setPixelRatio(1); renderer.setSize(sw, sh, false);
      camera.aspect = sw / sh;
      st.shot = "wide"; st.lift = 0; st.talking = null;
      camPos.set(...SHOTS.wide.pos); camLook.set(...SHOTS.wide.look); camFov = SHOTS.wide.fov;
      placeCamera(true);
      renderer.render(scene, camera);
      const url = canvas.toDataURL("image/jpeg", 0.9);
      Object.assign(st, saved);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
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
