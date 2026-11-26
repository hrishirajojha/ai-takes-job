def edit(p, reps):
    s=open(p).read()
    for a,b in reps:
        assert a in s, (p,a[:60]); s=s.replace(a,b,1)
    open(p,'w').write(s)
edit('components/game/ScanningScreen.jsx',[
('''  const finished = useRef(false);''','''  const finished = useRef(false);
  const stale = useRef(line);'''),
('''useEffect(() => { if (line) {''','''useEffect(() => { if (line && line !== stale.current) {'''),
])
edit('components/game/PowerUpStep.jsx',[
('''      {skills.slice(0, 3).map((s, i) => (''','''      {skills.slice(0, window.innerWidth < 560 ? 2 : 3).map((s, i) => ('''),
])
edit('components/game/RevealScreen.jsx',[
('''max-h-[58dvh] sm:max-h-[48dvh]''','''max-h-[58dvh] max-[379px]:max-h-[66dvh] sm:max-h-[48dvh]'''),
])
edit('lib/desk3d.js',[
('''      neonMat.opacity = red''','''      neonMat.opacity = (st.mode === "title" || asleep ? 1 : 0.3) * (red'''),
])
