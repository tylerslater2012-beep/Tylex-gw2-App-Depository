"use strict";
(function (root) {
  var PROF = {1:"Guardian",2:"Warrior",3:"Engineer",4:"Ranger",5:"Thief",6:"Elementalist",7:"Mesmer",8:"Necromancer",9:"Revenant"};
  var WEAPON = {5:"Axe",35:"Longbow",47:"Dagger",49:"Focus",50:"Greatsword",51:"Hammer",53:"Mace",54:"Pistol",85:"Rifle",86:"Scepter",87:"Shield",89:"Staff",90:"Sword",102:"Torch",103:"Warhorn",107:"Shortbow",265:"Spear"};
  var LEGEND = {1:"Dragon",2:"Assassin",3:"Dwarf",4:"Demon",5:"Renegade",6:"Centaur",7:"Alliance",8:"Entity"};
  function toBytes(b64) {
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function toB64(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function decode(link) {
    var m = /^\[&([A-Za-z0-9+\/]+={0,2})\]$/.exec(String(link).trim());
    if (!m) throw new Error("not a chat link");
    var b = toBytes(m[1]);
    if (b.length < 44 || b[0] !== 0x0D || !PROF[b[1]]) throw new Error("not a build template link");
    var d = { profId: b[1], profession: PROF[b[1]], specs: [], palette: [], pets: null, legends: null,
              inactiveLegendSkills: null, weapons: [], overrides: [] };
    for (var i = 0; i < 3; i++) {
      var t = b[3 + 2 * i];
      d.specs.push({ id: b[2 + 2 * i], traits: [t & 3, (t >> 2) & 3, (t >> 4) & 3] });
    }
    for (var p = 0; p < 10; p++) d.palette.push(u16(b, 8 + 2 * p));
    if (b[1] === 4) d.pets = [b[28], b[29], b[30], b[31]];
    if (b[1] === 9) {
      d.legends = [b[28], b[29], b[30], b[31]].map(function (x) { return LEGEND[x] || null; });
      d.legendCodes = [b[28], b[29], b[30], b[31]];
      d.inactiveLegendSkills = [];
      for (var k = 0; k < 6; k++) d.inactiveLegendSkills.push(u16(b, 32 + 2 * k));
    }
    var o = 44;
    if (o < b.length) {
      var n = b[o++];
      if (o + 2 * n <= b.length) {
        for (var w = 0; w < n; w++) { d.weapons.push(u16(b, o)); o += 2; }
        if (o < b.length) {
          var c = b[o++];
          if (o + 4 * c <= b.length) for (var s = 0; s < c; s++) { d.overrides.push(u32(b, o)); o += 4; }
        }
      }
    }
    d.weaponNames = d.weapons.map(function (x) { return WEAPON[x] || String(x); });
    return d;
  }
  function encode(d) {
    if (!d || !PROF[d.profId]) throw new Error("bad profession");
    if (!d.specs || d.specs.length !== 3) throw new Error("need 3 specs");
    if (!d.palette || d.palette.length !== 10) throw new Error("need 10 palette ids");
    var weapons = d.weapons || [], overrides = d.overrides || [];
    if (weapons.length > 8) throw new Error("max 8 weapons");
    var len = 44 + 1 + 2 * weapons.length + 1 + 4 * overrides.length;
    var b = new Uint8Array(len);
    b[0] = 0x0D; b[1] = d.profId;
    for (var i = 0; i < 3; i++) {
      var sp = d.specs[i], t = sp.traits || [0, 0, 0];
      b[2 + 2 * i] = sp.id & 255;
      b[3 + 2 * i] = (t[0] & 3) | ((t[1] & 3) << 2) | ((t[2] & 3) << 4);
    }
    for (var p = 0; p < 10; p++) { b[8 + 2 * p] = d.palette[p] & 255; b[9 + 2 * p] = (d.palette[p] >> 8) & 255; }
    if (d.profId === 4 && d.pets) for (var q = 0; q < 4; q++) b[28 + q] = d.pets[q] & 255;
    if (d.profId === 9) {
      var lc = d.legendCodes || [0, 0, 0, 0];
      for (var l = 0; l < 4; l++) b[28 + l] = lc[l] & 255;
      var ia = d.inactiveLegendSkills || [0, 0, 0, 0, 0, 0];
      for (var k = 0; k < 6; k++) { b[32 + 2 * k] = ia[k] & 255; b[33 + 2 * k] = (ia[k] >> 8) & 255; }
    }
    var o = 44;
    b[o++] = weapons.length;
    weapons.forEach(function (w) { b[o++] = w & 255; b[o++] = (w >> 8) & 255; });
    b[o++] = overrides.length;
    overrides.forEach(function (v) { b[o++] = v & 255; b[o++] = (v >> 8) & 255; b[o++] = (v >> 16) & 255; b[o++] = (v >>> 24) & 255; });
    return "[&" + toB64(b) + "]";
  }
  root.GW2Chat = { decode: decode, encode: encode, PROF: PROF, WEAPON: WEAPON, LEGEND: LEGEND };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GW2Chat;
})(typeof window !== "undefined" ? window : globalThis);
