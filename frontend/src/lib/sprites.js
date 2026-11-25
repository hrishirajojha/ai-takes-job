const spr = (rows) => {
  const o = {};
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c !== ".") o[c] = (o[c] || "") + `M${x} ${y}h1v1h-1z`;
  }));
  return o;
};

export const WORKER = spr(["....KKKK....", "...KHHHHK...", "..KHHHHHHK..", "..KSSSSSSK..", "..KSKSSKSK..", "..KSSSSSSK..", "...KSSSSK...", "..KWWRRWWK..", ".KWWWRRWWWK.", ".KWKWRRWKWK.", ".KSKWRRWKSK.", "...KWWWWK...", "...KDDDDK...", "...KDKKDK...", "...KDKKDK...", "..KKK..KKK.."]);
export const WORKER_COL = { K: "#000000", H: "#AB5236", S: "#FFCCAA", W: "#FFF1E8", R: "#FF004D", D: "#29ADFF" };

export const BOSS = spr([".......RR.......", ".......KK.......", "...KKKKKKKKKK...", "..KLLLLLLLLLLK..", "..KLKKKKKKKKLK..", "..KLKRRKKRRKLK..", "..KLKRRKKRRKLK..", "..KLKKKKKKKKLK..", "..KLKGGGGGGKLK..", "..KLKKKKKKKKLK..", "..KLLLLLLLLLLK..", "...KKKKKKKKKK...", ".....KLLLLK.....", "..KKKLLLLLLKKK..", ".KLLLLLLLLLLLLK.", ".KKKKKKKKKKKKKK."]);
export const BOSS_COL = { L: "#C2C3C7", K: "#1D2B53", R: "#FF004D", G: "#00E436" };

export const HEART = spr([".RR.RR.", "RRRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."]);
export const COIN = spr(["..KKKK..", ".KYYYYK.", "KYYWYYYK", "KYYWYYYK", "KYYWYYYK", "KYYYYYYK", ".KYYYYK.", "..KKKK.."]);
export const COIN_COL = { K: "#AB5236", Y: "#FFEC27", W: "#FFF1E8" };

export const ICON_COL = { L: "#C2C3C7", K: "#1D2B53", G: "#00E436", R: "#FF004D", W: "#FFF1E8", O: "#FFA300", Y: "#FFEC27" };
export const ICONS = [
  spr([".L.LL.L.", "KKKKKKKK", "LKGGGGKL", "KKGKKGKK", "LKGKKGKL", "KKGGGGKK", "KKKKKKKK", ".L.LL.L."]),
  spr(["RRRRRRR.", "RWWWWWRK", "RWKKKWRK", "RWWWWWRK", "RWKKKWRK", "RWWWWWRK", "RRRRRRRK", ".KKKKKKK"]),
  spr([".....L.L", ".....LLL", "....LLL.", "...LLL..", "..OOL...", ".OOO....", "OOO.....", "OO......"]),
];
