// The futuristic city: land, sea, skyscrapers, roads, traffic, sky and weather.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const CITIES = [
  { id: "nova", name: "Nova Haven", tag: "City on the bay", land: "coast", glass: [0x6f97b8, 0x9fb8c8, 0x4f7898, 0xc8d4dc], neon: [0x35d8ff, 0x7affd0], grass: 0x5f7d48, rock: 0x77756a, time: "day", weather: "clear", boss: "Colossus", bossKey: "boss0" },
  { id: "neon", name: "Neon Bay", tag: "The city that never sleeps", land: "coast2", glass: [0x3a3f5c, 0x54486e, 0x2f4a62, 0x5c4a58], neon: [0xff3ad0, 0x2ae8ff, 0xffb02a], grass: 0x3f5c44, rock: 0x585a62, time: "night", weather: "rain", boss: "Hive Carrier", bossKey: "boss1" },
  { id: "peak", name: "Skyreach", tag: "High in the snow", land: "peaks", glass: [0x8fa8bc, 0xb8c8d4, 0x6c8aa4, 0xdde6ec], neon: [0x7ad8ff, 0xffffff], grass: 0xe4ecf2, rock: 0x7c8490, time: "day", weather: "snow", boss: "Stormwing", bossKey: "boss2" },
  { id: "solara", name: "Solara", tag: "Golden desert city", land: "desert", glass: [0xb89a68, 0xd4bc90, 0x8c7c64, 0xe4d8bc], neon: [0xffc24a, 0xff7a3a], grass: 0xc8a06a, rock: 0xa8704a, time: "sunset", weather: "clear", boss: "Leviathan", bossKey: "boss3" },
  { id: "aegis", name: "Aegis Prime", tag: "The floating capital", land: "island", glass: [0xa8c0d0, 0xe0e8ee, 0x7090a8, 0xf4f6f8], neon: [0x6af0ff, 0xa88aff], grass: 0x6a9a5a, rock: 0x8a929c, time: "sunset", weather: "clear", boss: "Titan Core", bossKey: "boss4" },
];
export const P = 90, ROAD = 18, SIZE = 950; // block size, road width, playable half-width
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 5, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 9) * 0.17;
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const GLSL = `float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n2(p)*.5+n2(p*2.03+3.1)*.27+n2(p*4.1+7.7)*.15+n2(p*8.3+1.3)*.08; }`;

/** >0 on land, <0 at sea; about 1 per metre */
function shore(type, x, z) {
  const w = Math.sin(z / 210) * 38 + Math.sin(z / 83 + 2) * 14;
  if (type === "coast") return 455 + w - x; if (type === "coast2") return Math.min(430 + w - x, 560 - w + x);
  if (type === "island") return 560 + Math.sin(Math.atan2(z, x) * 6) * 16 - Math.hypot(x, z); if (type === "desert") return Math.max(470 + w - x, Math.hypot(x - 1500, z) - 980); return 480 + w * 1.4 - x;
}
function makeHeight(type) {
  return (x, z) => {
    const s = shore(type, x, z), r = Math.hypot(x, z); let h = s > 0 ? 4 : Math.max(-14, s * 0.35 + 4);
    if (type !== "island") { const a = { coast: 190, coast2: 90, peaks: 420, desert: 120 }[type], k = smooth(r, 600, 1500) * smooth(s, 40, 420); h += k * (Math.pow(fbm(x / 330 + 3, z / 330), type === "peaks" ? 1.7 : 1.4) * a * 1.7 + (type === "desert" ? Math.abs(Math.sin(x / 70 + fbm(x / 200, z / 200) * 6)) * 9 : 0)); }
    else { const d = Math.hypot(x + 1900, z - 1500), e = Math.hypot(x - 2100, z + 900); h += Math.max(0, 1 - d / 700) * fbm(x / 220, z / 220) * 330 + Math.max(0, 1 - e / 600) * fbm(x / 200, z / 200) * 260; }
    return h;
  };
}

// ---------- building shapes: 1 x 1 x 1, standing on y = 0 ----------
function shapes() {
  const box = (w, h, d, y = 0, x = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), warp = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...v); } g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
  const ni = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g))), cyl = (a, b, h, y, n = 28) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y + h / 2, 0);
  const round = (() => { const s = new THREE.Shape(), r = 0.2, k = 0.5 - r; s.absarc(k, k, r, 0, 1.571); s.absarc(-k, k, r, 1.571, 3.142); s.absarc(-k, -k, r, 3.142, 4.712); s.absarc(k, -k, r, 4.712, 6.283); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2); })();
  return [
    { g: box(1, 1, 1).toNonIndexed(), round: 0 }, { g: warp(new THREE.BoxGeometry(1, 1, 1, 1, 8, 1).translate(0, 0.5, 0), (x, y, z) => { const k = 1 - y * y * 0.42; return [x * k, y, z * k]; }), round: 0 }, { g: ni([cyl(0.5, 0.5, 0.94, 0), cyl(0.4, 0.4, 0.06, 0.94)]), round: 1 },
    { g: ni([box(1, 0.45, 1), box(0.78, 0.3, 0.78, 0.45), box(0.55, 0.2, 0.55, 0.75), box(0.2, 0.05, 0.2, 0.95)]), round: 0 }, { g: warp(new THREE.BoxGeometry(0.86, 1, 0.86, 1, 26, 1).translate(0, 0.5, 0), (x, y, z) => { const a = y * 1.35, k = 1 - y * 0.25; return [(x * Math.cos(a) - z * Math.sin(a)) * k, y, (x * Math.sin(a) + z * Math.cos(a)) * k]; }), round: 0 },
    { g: warp(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1).translate(0, 0.5, 0), (x, y, z) => [x, y > 0.5 ? 0.82 + (x + 0.5) * 0.18 : 0, z]), round: 0 }, { g: round.index ? round.toNonIndexed() : round, round: 0 }, { g: ni([box(0.42, 1, 0.9, 0, -0.27), box(0.42, 0.86, 0.9, 0, 0.27), box(0.2, 0.05, 0.5, 0.62), box(0.2, 0.05, 0.5, 0.32)]), round: 0 },
  ].map((s) => { s.g.deleteAttribute("uv"); return s; });
}
const U = { t: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, heat: { value: 0 }, snow: { value: 0 } };
export const uniforms = U;

function facade(color, round, neon) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.5 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { neonc: { value: new THREE.Color(neon) } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float seed; varying vec3 vL,vS,vN2; varying float vSeed;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vL=position*vS; vN2=normal; vSeed=seed;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL}\nuniform float night,heat,snow,t; uniform vec3 neonc; varying vec3 vL,vS,vN2; varying float vSeed; float fGlass, fLit, fNeon; vec3 fCol;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 n=normalize(vN2); fGlass=0.; fLit=0.; fNeon=0.; float side=step(abs(n.y),.55);
        float u=${round ? "atan(vL.z,vL.x)*vS.x*.5" : "(abs(n.x)>abs(n.z)?vL.z:vL.x)+400."}; float fl=3.4+floor(fract(vSeed*7.3)*2.)*.6, pw=2.2+floor(fract(vSeed*3.7)*3.)*1.3;
        vec2 q=vec2(u/pw,vL.y/fl), id=floor(q), f=fract(q); vec2 fw=fwidth(q); float fade=1.-smoothstep(.35,1.1,max(fw.x,fw.y));
        float style=fract(vSeed*13.1); float win=style<.4? smoothstep(.1,.16,f.y)*smoothstep(1.,.94,f.y) : smoothstep(.08,.14,f.x)*smoothstep(.98,.92,f.x)*smoothstep(.14,.22,f.y)*smoothstep(.98,.9,f.y);
        win=mix(style<.4?.85:.68,win,fade)*side; float r=h1(id+floor(vSeed*900.)); float on=step(.42+.34*fract(vSeed*5.7),r); on=mix(.4,on,fade);
        float band=step(.5,fract(vSeed*23.))*side*smoothstep(.55,.3,abs(fract(vL.y/(fl*9.))-.5)*fl*9.);
        vec2 e=abs(abs(vL.xz)-vS.xz*.5); float edge=${round ? "0." : "side*step(.62,fract(vSeed*31.))*smoothstep(.75,.35,max(e.x,e.y))"}; fNeon=max(edge*.8,band*.8);
        fGlass=win; fLit=win*on*(.25+.75*h1(id.yx+3.))*mix(1.,.55+.6*(1.-f.y)+.25*n2(q*vec2(7.,5.)),fade); fCol=mix(vec3(1.,.66,.34),vec3(.55,.74,1.),step(.5,fract(vSeed*17.)+ (h1(id+9.)-.5)*.5));
        vec3 base=diffuseColor.rgb; vec3 frame=mix(base*.75+.12,vec3(.62,.65,.68),fract(vSeed*9.)*.6); vec3 glass=base*mix(.5,.85,h1(id+2.)*fade+.5*(1.-fade)); diffuseColor.rgb=mix(frame,glass,win);
        if(side<.5){ float g=step(.8,fract(vSeed*41.)); vec2 rp=vL.xz; diffuseColor.rgb=mix(vec3(.3,.32,.34)*(.8+.4*n2(rp*.35)),vec3(.2,.34,.15)*(.7+.6*n2(rp*.9)),g*.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.94,.98),snow*step(0.,n.y)*(.75+.25*n2(rp*.3))); }
        diffuseColor.rgb*=.55+.45*smoothstep(0.,26.,vL.y); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.62,.07,fGlass);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=mix(.15,.82,fGlass);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(fCol*fLit*night*.95+neonc*fNeon*(.12+night*1.5))*(1.-heat);");
  };
  m.customProgramCacheKey = () => "facade" + round; return m;
}

function adTexture(neon) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), T = [["AERO", "TAXI", "fly to work"], ["ORBIT", "RAIL", "platform 9"], ["HOLO", "FM", "88.8"], ["MARS", "TOURS", "book today"], ["ROBO", "CHEF", "noodles 24h"], ["SKY", "MARKET", "open late"], ["ECO", "CITY", "100% solar"], ["NEO", "SPORT", "finals tonight"]];
  T.forEach(([a, b, d], i) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 256, k = "#" + neon[i % neon.length].toString(16).padStart(6, "0"); g.fillStyle = "#04060c"; g.fillRect(x, y, 256, 256); const gr = g.createLinearGradient(x, y, x + 256, y + 256); gr.addColorStop(0, k + "55"); gr.addColorStop(1, "#1a2a6a66"); g.fillStyle = gr; g.fillRect(x + 8, y + 8, 240, 240); g.strokeStyle = k; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, 236, 236); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "900 68px Arial"; g.fillText(a, x + 128, y + 96, 220); g.fillStyle = k; g.fillText(b, x + 128, y + 166, 220); g.fillStyle = "#cfe6ff"; g.font = "600 27px Arial"; g.fillText(d, x + 128, y + 218, 220); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildCity(ci, o = {}) {
  const C = CITIES[ci], group = new THREE.Group(), height = makeHeight(C.land), R = rng(500 + ci * 91), time = o.time || C.time, weather = o.weather || C.weather;
  const night = { day: 0, sunset: 0.45, night: 1 }[time]; U.night.value = night; U.wet.value = weather === "rain" || weather === "storm" ? 1 : 0; U.snow.value = C.id === "peak" ? 1 : 0;
  const urban = (x, z) => { const r = Math.hypot(x, z); return shore(C.land, x, z) > 46 && r < 620 && height(x, z) < 9; };

  // ---------- land ----------
  const geo = new THREE.PlaneGeometry(6400, 6400, 320, 320).rotateX(-Math.PI / 2), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), z = pos.getZ(i); const k = (v) => Math.sign(v) * (Math.abs(v) / 3200) ** 1.55 * 3200; x = k(x); z = k(z); pos.setXYZ(i, x, height(x, z), z); }
  geo.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const coast = { coast: 0, coast2: 1, island: 2, desert: 3, peaks: 4 }[C.land];
  gm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { grass: { value: new THREE.Color(C.grass) }, rockc: { value: new THREE.Color(C.rock) }, neonc: { value: new THREE.Color(C.neon[0]) } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW,vGN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position; vGN=normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL}\nuniform float night,wet,snow,heat; uniform vec3 grass,rockc,neonc; varying vec3 vW,vGN; float gRoad,gLamp,gPud;
      float shoreF(vec2 p){ float w=sin(p.y/210.)*38.+sin(p.y/83.+2.)*14.; ${["return 455.+w-p.x;", "return min(430.+w-p.x,560.-w+p.x);", "return 560.+sin(atan(p.y,p.x)*6.)*16.-length(p);", "return max(470.+w-p.x,length(p-vec2(1500.,0.))-980.);", "return 480.+w*1.4-p.x;"][coast]} }`)
      .replace("#include <color_fragment>", `{ vec2 p=vW.xz; float s=shoreF(p), r=length(p), big=fb(p*.012), fine=fb(p*.16);
        vec3 c=grass*(.62+.5*big+.25*fine); float steep=1.-vGN.y; c=mix(c,rockc*(.6+.7*fine),smoothstep(.16,.42,steep+big*.1)); c=mix(c,vec3(.93,.96,1.)*(.86+.14*fine),snow*smoothstep(.55,.25,steep)*smoothstep(-.2,.5,big+.2));
        c=mix(vec3(.76,.68,.52)*(.85+.3*fine),c,smoothstep(8.,34.,s)); gRoad=0.; gLamp=0.; gPud=0.;
        float city=smoothstep(40.,46.,s)*(1.-smoothstep(612.,622.,r));
        if(city>.01){ vec2 g=mod(p+${(P / 2).toFixed(1)},${P.toFixed(1)})-${(P / 2).toFixed(1)}; vec2 a=abs(g); float d=min(a.x,a.y); float fw=max(fwidth(p.x),fwidth(p.y));
          float road=1.-smoothstep(${(ROAD / 2 - 2.5).toFixed(1)}-fw*.5,${(ROAD / 2 - 2.5).toFixed(1)}+fw*.5,d); vec3 pave=vec3(.43,.44,.46)*(.85+.25*fine); vec2 tl=abs(fract(p/3.)-.5); pave*=1.-.16*smoothstep(.46,.5,max(tl.x,tl.y))*(1.-smoothstep(.2,1.,fw));
          vec2 bid=floor((p+${(P / 2).toFixed(1)})/${P.toFixed(1)}-.5); vec3 inner=mix(pave,grass*(.7+.5*fine),step(.45,fine)*.45*step(13.,d)); vec3 asp=vec3(.115,.12,.13)*(.85+.35*fine);
          bool xr=a.x<a.y; float al=xr?p.y:p.x, ac=xr?a.x:a.y, ot=xr?a.y:a.x; float mark=(1.-smoothstep(.12,.2+fw,ac))*step(10.,ot); float dash=step(.5,fract(al/8.))*(1.-smoothstep(.1,.18+fw,abs(ac-3.2)))*step(13.,ot); float zeb=step(9.2,ot)*step(ot,12.2)*step(.5,fract(ac/1.3)); float lod=1.-smoothstep(.3,1.3,fw);
          asp=mix(asp,vec3(.75,.77,.72),max(max(mark*.8,dash*.8),zeb*.75)*lod); asp=mix(asp,neonc,mark*.55*lod); gRoad=road; c=mix(c,mix(inner,asp,road),city);
          vec2 lp=vec2(mod(al+15.,30.)-15.,ac-7.5); gLamp=exp(-dot(lp,lp)*.016)*city*step(d,16.); gPud=smoothstep(.5,.62,fb(p*.09))*wet*city; }
        c*=1.-wet*.35*city; c=mix(c,vec3(.3,.29,.27)*(.7+.5*fine),(1.-smoothstep(1.5,5.,abs(s-38.)))*step(r,640.)); diffuseColor.rgb=c; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(mix(.95,.5,wet),.04,gPud);").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.42)*gLamp*night*.34*(1.-heat);");
  };
  gm.customProgramCacheKey = () => "ground" + coast; const ground = new THREE.Mesh(geo, gm); ground.receiveShadow = true; group.add(ground);

  // ---------- sky, sun, light ----------
  const sunDir = { day: new THREE.Vector3(-0.55, 0.72, 0.42), sunset: new THREE.Vector3(0.8, 0.13, 0.5), night: new THREE.Vector3(-0.4, 0.62, -0.5) }[time].normalize(), dull = weather === "clear" ? 0 : weather === "snow" ? 0.55 : 0.8;
  const sky = { day: [0x2a6cc0, 0xa8cfe8], sunset: [0x5a76a8, 0xf0bc98], night: [0x070d20, 0x2c3c66] }[time].map((c) => new THREE.Color(c)), grey = new THREE.Color([0x8e9aa6, 0x6a6470, 0x0e1420][{ day: 0, sunset: 1, night: 2 }[time]]); sky.forEach((c, i) => c.lerp(grey, dull * (i ? 0.85 : 0.75))); if (C.id === "neon" && time === "night") sky[1].lerp(new THREE.Color(0x4a1f5c), 0.5); if (C.id === "solara" && time === "day") sky[1].lerp(new THREE.Color(0xf0d0a0), 0.5);
  const sunCol = new THREE.Color({ day: 0xfff2dc, sunset: 0xffc890, night: 0xa8c0ff }[time]);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, top: { value: sky[0] }, bot: { value: sky[1] }, sun: { value: sunDir }, sc: { value: sunCol }, dull: { value: dull }, flash: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p; }",
    fragmentShader: `${GLSL} uniform vec3 top,bot,sun,sc; uniform float night,dull,t,flash,heat; varying vec3 d; void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(bot,top,pow(y,.48)); float m=max(dot(v,sun),0.);
      c+=sc*(pow(m,900.)*mix(9.,2.,night)+pow(m,12.)*.28*(1.-night))*(1.-dull*.9); if(night>.7){ vec3 q=floor(v*230.); float s=step(.9972,h1(q.xy+q.z*7.1)); c+=s*h1(q.yz)*(1.-dull)*smoothstep(0.,.25,v.y); }
      if(v.y>.015){ vec2 p=v.xz/(v.y+.12)*1.5; float n=fb(p+t*.006)+.35*fb(p*2.7-t*.01)-.2; float cl=smoothstep(mix(.48,.18,dull),mix(.86,.7,dull),n)*smoothstep(.015,.16,v.y); float lit=clamp(.88+(n-fb(p+sun.xz*.16+t*.006)-.1)*.8+pow(m,4.)*.35,.72,1.3); vec3 cc=mix(mix(vec3(1.),sc,.45)*lit,top*.55+bot*.5,dull*.72); cc=mix(cc,bot*1.25+.012,night); c=mix(c,cc,cl*.88); }
      c=mix(c,bot*.9,smoothstep(.02,-.12,v.y)); c+=flash*.7; gl_FragColor=vec4(c,1.); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5200, 40, 24), skyMat); dome.frustumCulled = false; group.add(dome);
  const fogD = { clear: 0.00021, rain: 0.00062, snow: 0.00068, storm: 0.00075 }[weather], fog = new THREE.FogExp2(sky[1].clone(), fogD);
  const sun = new THREE.DirectionalLight(sunCol, { day: 3.4, sunset: 2.6, night: 0.8 }[time] * (1 - dull * 0.6)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1500 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  const hemi = new THREE.HemisphereLight(sky[1].clone().lerp(new THREE.Color(0xffffff), 0.35), 0x5a5a58, { day: 1.0, sunset: 0.95, night: 0.85 }[time]); group.add(sun, sun.target, hemi);

  // ---------- sea ----------
  const seaMat = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, top: { value: sky[0] }, bot: { value: sky[1] }, sun: { value: sunDir }, sc: { value: sunCol }, deep: { value: new THREE.Color(time === "night" ? 0x04101c : C.id === "solara" ? 0x1c6a78 : 0x0e4058) }, dull: { value: dull } },
    vertexShader: "varying vec3 w; varying float vF; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*p; vF=-p.z; gl_Position=projectionMatrix*p; }",
    fragmentShader: `${GLSL} uniform float t,night,dull,heat; uniform vec3 top,bot,sun,sc,deep,fogColor; uniform float fogDensity; varying vec3 w; varying float vF;
      float H(vec2 p){ return fb(p*.045+vec2(t*.09,t*.05))*1.5+fb(p*.19-vec2(t*.21,-t*.16))*.5; }
      void main(){ vec3 v=normalize(cameraPosition-w); vec2 p=w.xz; float e=.9, f=1./(1.+vF*.0035), a=H(p); vec3 N=normalize(vec3((a-H(p+vec2(e,0)))*3.2*f,e*1.5,(a-H(p+vec2(0,e)))*3.2*f)); float fr=.03+.97*pow(1.-max(dot(N,v),0.),5.); vec3 r=reflect(-v,N); r.y=abs(r.y); vec3 sk=mix(bot,top,pow(r.y,.5)); vec3 c=mix(deep*(.55+.5*a),sk,fr); float g=pow(max(dot(r,sun),0.),mix(260.,70.,1.-f)); c+=sc*g*mix(3.2,.9,night)*(1.-dull*.85); c+=smoothstep(.96,1.25,a)*.1*(1.-night*.8);
      float ff=1.-exp(-fogDensity*fogDensity*vF*vF); c=mix(c,fogColor,ff); gl_FragColor=vec4(c,mix(.9,1.,fr)); }` });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(5200, 64).rotateX(-Math.PI / 2), seaMat); sea.position.y = 0; group.add(sea);

  // ---------- buildings ----------
  const SH = shapes(), lists = SH.map(() => []), boxes = [], grid = new Map(), ads = [], beacons = [], pads = [], put = (b) => { boxes.push(b); for (let i = Math.floor((b.x - b.w) / 50); i <= Math.floor((b.x + b.w) / 50); i++) for (let j = Math.floor((b.z - b.d) / 50); j <= Math.floor((b.z + b.d) / 50); j++) { const k = i * 1000 + j; (grid.get(k) || grid.set(k, []).get(k)).push(b); } };
  const RING = 315, add = (si, x, z, w, d, h, rot = 0) => { const s = R(); lists[si].push({ x, z, w, d, h, rot, seed: s }); put({ x, z, w: w / 2, d: d / 2, h: h + 4 }); if (h > 95) beacons.push([x, h + 6, z]); return s; };
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; let r = 432; while (!urban(Math.cos(a) * r, Math.sin(a) * r) && r > 150) r -= 12; const x = Math.round((Math.cos(a) * r - P / 2) / P) * P + P / 2, z = Math.round((Math.sin(a) * r - P / 2) / P) * P + P / 2; if (urban(x, z) && !pads.some((q) => Math.hypot(q.x - x, q.z - z) < 60)) pads.push({ x, z }); }
  let base = null; for (let x = 405; x > 100 && !base; x -= P) if (urban(x + 30, 45)) base = { x, z: 45 }; base ||= { x: 225, z: 45 };
  const parks = [], arena = { x: -135, z: 225 }, isSpecial = (x, z) => pads.some((q) => q.x === x && q.z === z) || (x === base.x && z === base.z);
  for (let bx = -630 + 45; bx < 630; bx += P) for (let bz = -630 + 45; bz < 630; bz += P) {
    const r = Math.hypot(bx, bz); if (!urban(bx - 36, bz) || !urban(bx + 36, bz) || !urban(bx, bz - 36) || !urban(bx, bz + 36) || isSpecial(bx, bz)) continue; if (Math.abs(bx) < 50 && Math.abs(bz) < 50) { if (bx === 45 && bz === 45) continue; }
    if ((bx === arena.x && bz === arena.z) || R() < 0.07) { if (bx !== arena.x || bz !== arena.z) parks.push([bx, bz]); continue; }
    const down = Math.exp(-(((r - 20) / 210) ** 2)), mid = smooth(r, 620, 240), cells = down > 0.55 && R() < 0.5 ? 1 : R() < 0.45 + down * 0.3 ? 2 : 3, cs = 72 / cells;
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const x = bx - 36 + cs * (i + 0.5), z = bz - 36 + cs * (j + 0.5), q = Math.hypot(x, z); if (Math.abs(q - RING) < 11 + cs * 0.5) continue; if (R() < 0.05) continue;
      const h = (12 + R() * 16 + mid * (22 + R() * 50) + down * (55 + R() * R() * 190)) * (cells === 1 ? 1.15 : 1) * (C.id === "solara" ? 0.8 : 1), w = cs * (0.66 + R() * 0.24), d = cs * (0.66 + R() * 0.24), tall = h > 75; let si = tall ? [0, 1, 2, 3, 4, 5, 6, 7][Math.floor(R() * 8)] : [0, 0, 6, 2, 5, 3][Math.floor(R() * 6)]; const sq = si === 2 || si === 4 ? Math.min(w, d) : 0;
      add(si, x, z, sq || w, sq || d, h); if (tall && ads.length < 46 && R() < 0.4 && [0, 6, 5].includes(si)) ads.push({ x, z, w: sq || w, d: sq || d, h });
    }
  }
  const dm = new THREE.Object3D(), tint = new THREE.Color();
  SH.forEach((s, i) => { const L = lists[i]; if (!L.length) return; const im = new THREE.InstancedMesh(s.g, facade(0xffffff, s.round, C.neon[i % C.neon.length]), L.length), sd = new Float32Array(L.length); L.forEach((b, k) => { dm.position.set(b.x, 4, b.z); dm.rotation.set(0, b.rot, 0); dm.scale.set(b.w, b.h, b.d); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); im.setColorAt(k, tint.set(C.glass[Math.floor(b.seed * 997) % C.glass.length]).multiplyScalar(0.8 + ((b.seed * 31) % 1) * 0.4)); sd[k] = b.seed; }); s.g.setAttribute("seed", new THREE.InstancedBufferAttribute(sd, 1)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; group.add(im); });

  const std = (color, e = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.4, ...e }), glow = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: color, emissiveIntensity: i });
  const mesh = (g, m, x = 0, y = 0, z = 0, to = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; }, white = std(0xe4e9ee), steel = std(0x6a7684, { metalness: 0.7, roughness: 0.35 }), n0 = glow(C.neon[0]), n1 = glow(C.neon[1]);
  // the Spire: the tall landmark in the centre
  const prof = [[17, 0], [13, 30], [9, 90], [7, 180], [6.2, 240], [15, 252], [16, 262], [8, 274], [4, 300], [1.2, 350], [0.15, 410]].map(([a, b]) => new THREE.Vector2(a, b)); mesh(new THREE.LatheGeometry(prof, 48), std(C.glass[1], { metalness: 0.75, roughness: 0.2 }), 45, 4, 45); for (const [r, y] of [[15.8, 259], [10, 78], [7.4, 168]]) mesh(new THREE.TorusGeometry(r, 0.7, 10, 64).rotateX(Math.PI / 2), n0, 45, 4 + y, 45); put({ x: 45, z: 45, w: 12, d: 12, h: 290 }); beacons.push([45, 416, 45]); const spire = new THREE.Vector3(45, 250, 45);
  // arena
  if (urban(arena.x, arena.z)) { mesh(new THREE.SphereGeometry(33, 48, 16, 0, 6.3, 0, 1.25).scale(1, 0.55, 1), std(0xd4dde4, { metalness: 0.7, roughness: 0.18 }), arena.x, -2, arena.z); mesh(new THREE.TorusGeometry(33.5, 1.6, 10, 72).rotateX(Math.PI / 2), n1, arena.x, 6, arena.z); put({ x: arena.x, z: arena.z, w: 30, d: 30, h: 22 }); }
  // maglev ring and trains
  const ringOK = (a) => urban(Math.cos(a) * RING, Math.sin(a) * RING), arcs = []; { let st = null; for (let i = 0; i <= 180; i++) { const a = (i / 180) * 6.2832, k = ringOK(a) && i < 180; if (k && st === null) st = a; if (!k && st !== null) { if (a - st > 0.3) arcs.push([st, a - 0.035]); st = null; } } }
  arcs.forEach(([a, b]) => { const full = b - a > 6.2, t = (r, w, h, y, m) => mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, r + w, a, b, false); s.absarc(0, 0, r - w, b, a, true); return s; })(), { depth: h, bevelEnabled: false, curveSegments: Math.ceil((b - a) * 30) }).rotateX(Math.PI / 2), m, 0, y, 0); t(RING, 3, 1.4, 27, white); t(RING + 3.1, 0.15, 0.5, 27.6, n0); t(RING - 3.1, 0.15, 0.5, 27.6, n0); for (let k = a; k < b; k += 0.11) { const x = Math.cos(k) * RING, z = Math.sin(k) * RING; if (Math.abs(((x + 1845) % P) - P / 2) < 99) mesh(new THREE.CylinderGeometry(0.9, 1.5, 22, 10), white, x, 15, z); } void full; });
  const trains = arcs.slice(0, 2).map(([a, b], i) => { const cars = []; for (let k = 0; k < 5; k++) { const c = new THREE.Group(); mesh(new THREE.CapsuleGeometry(2.3, 11, 6, 14).rotateX(Math.PI / 2), white, 0, 0, 0, c); mesh(new THREE.BoxGeometry(4.75, 1, 11), glow(0xbfe8ff, 0.3 + night), 0, 0.5, 0, c); mesh(new THREE.BoxGeometry(4.8, 0.25, 12), n1, 0, -0.9, 0, c); group.add(c); cars.push(c); } return { a, b, cars, p: i * 0.5 }; });
  // defence towers
  pads.forEach((q) => { q.y = 46; mesh(new THREE.CylinderGeometry(5, 8, 42, 8), white, q.x, 23, q.z); mesh(new THREE.CylinderGeometry(17, 12, 4, 6), steel, q.x, 44, q.z); q.ring = mesh(new THREE.TorusGeometry(16.4, 0.5, 8, 6).rotateX(Math.PI / 2), glow(C.neon[0], 1.2), q.x, 46.2, q.z); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(1.4, 34, 1.4), steel, q.x + Math.cos(i * 1.571) * 9, 20, q.z + Math.sin(i * 1.571) * 9); b.rotation.set(Math.sin(i * 1.571) * 0.12, 0, -Math.cos(i * 1.571) * -0.12); } put({ x: q.x, z: q.z, w: 13, d: 13, h: 46 }); });
  // drone base
  { const g = new THREE.Group(); g.position.set(base.x, 4, base.z); group.add(g); mesh(new THREE.CylinderGeometry(36, 38, 9, 6), std(0x59636e, { roughness: 0.7 }), 0, 4.5, 0, g); mesh(new THREE.TorusGeometry(35.5, 0.5, 8, 6).rotateX(Math.PI / 2), n0, 0, 9.2, 0, g); for (const r of [9, 14]) mesh(new THREE.TorusGeometry(r, 0.35, 6, 48).rotateX(Math.PI / 2), glow(0xffe08a, 1.1), 0, 9.1, 0, g); for (let i = 0; i < 3; i++) { mesh(new THREE.CylinderGeometry(8, 8, 15, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), white, -23, 9, -18 + i * 18, g); mesh(new THREE.PlaneGeometry(13, 7).rotateY(Math.PI / 2), glow(0x9fdcff, 0.5), -15.4, 12.5, -18 + i * 18, g); } mesh(new THREE.CylinderGeometry(2.2, 3, 26, 12), white, 20, 21, -20, g); mesh(new THREE.CylinderGeometry(5.5, 4, 4, 16), std(0x1c3448, { metalness: 0.9, roughness: 0.1 }), 20, 35, -20, g); base.dish = mesh(new THREE.SphereGeometry(5, 24, 10, 0, 6.3, 0, 1), steel, 20, 37, -20, g); base.y = 14; }
  if (C.land === "island") { mesh(new THREE.TorusGeometry(572, 7, 12, 160).rotateX(Math.PI / 2), white, 0, 3, 0); mesh(new THREE.TorusGeometry(580, 0.8, 8, 160).rotateX(Math.PI / 2), n0, 0, 5, 0); }

  // holographic adverts
  { const tex = adTexture(C.neon), g = []; ads.forEach((a, i) => { const f = Math.floor(R() * 4), k = i % 8, s = Math.min(f % 2 ? a.d : a.w, 26) * 0.95, q = new THREE.PlaneGeometry(s, s), uv = q.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, ((k % 4) + uv.getX(j)) / 4, (1 - Math.floor(k / 4) + uv.getY(j)) / 2); const o = f % 2 ? a.w / 2 + 1.4 : a.d / 2 + 1.4; q.rotateY(f * 1.5708); q.translate(a.x + [0, o, 0, -o][f], 4 + a.h * (0.55 + R() * 0.25), a.z + [o, 0, -o, 0][f]); g.push(q); }); if (g.length) { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94, color: new THREE.Color().setScalar(0.75 + night * 0.35) }); m.onBeforeCompile = (sh) => { sh.uniforms.t = U.t; sh.uniforms.heat = U.heat; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float t,heat;").replace("#include <opaque_fragment>", "outgoingLight*=(.88+.12*sin(gl_FragCoord.y*1.6+t*9.))*(1.-heat*.9);\n#include <opaque_fragment>"); }; group.add(new THREE.Mesh(mergeGeometries(g), m)); } }
  // roof beacons
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(beacons.flat(), 3)); const m = new THREE.PointsMaterial({ color: 0xff3a2a, size: 5, sizeAttenuation: true, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); group.add(new THREE.Points(g, m)); group.userData.beacon = m; }

  // ---------- trees ----------
  { const ic = (r, x, y, z) => { const g = mergeVertices(new THREE.IcosahedronGeometry(r, 1).deleteAttribute("uv").deleteAttribute("normal")); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + noise(p.getX(i) * 2.3 + x * 9, p.getZ(i) * 2.3 + p.getY(i) * 3) * 0.45; p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * 0.9 + y, p.getZ(i) * k + z); } g.computeVertexNormals(); return g.toNonIndexed(); }, pine = C.id === "peak";
    const g = pine ? mergeGeometries([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(2.3 - i * 0.5, 3, 9).translate(0, 2.6 + i * 1.7, 0).deleteAttribute("uv").toNonIndexed())) : mergeGeometries([ic(2.3, 0, 5, 0), ic(1.7, 1.5, 4.2, 0.6), ic(1.6, -1.2, 4.4, 1), ic(1.5, 0.2, 4.1, -1.5), new THREE.CylinderGeometry(0.25, 0.4, 4, 6).translate(0, 2, 0).deleteAttribute("uv").toNonIndexed()]), spots = [];
    parks.forEach(([x, z]) => { for (let i = 0; i < 26; i++) spots.push([x + (R() - 0.5) * 64, z + (R() - 0.5) * 64, 1.1 + R() * 0.8]); }); for (let i = 0; i < 900 && spots.length < 1500; i++) { const k = Math.floor(R() * 13) - 6, al = (R() - 0.5) * 1200, s = R() < 0.5 ? 7.8 : -7.8, x = R() < 0.5 ? k * P + s : al, z = x === al ? k * P + s : al; if (urban(x, z) && urban(x + 8, z + 8)) spots.push([x, z, 0.8 + R() * 0.4]); }
    if (C.id !== "solara") for (let i = 0; i < 5000 && spots.length < 2400; i++) { const a = R() * 6.28, r = 640 + R() * 900, x = Math.cos(a) * r, z = Math.sin(a) * r; if (shore(C.land, x, z) > 50 && fbm(x / 120, z / 120) > 0.47 && height(x, z) < 190) spots.push([x, z, 1.4 + R() * 1.6]); }
    const m = std(pine ? 0x7c96a0 : C.id === "solara" ? 0x7c8a4a : 0x4c7038, { roughness: 1, metalness: 0 });
    const far = spots.filter(([x, z]) => Math.hypot(x, z) > 636), close = spots.filter(([x, z]) => Math.hypot(x, z) <= 636); // distant trees don't need shadows
    for (const L of [close, far]) { if (!L.length) continue; const im = new THREE.InstancedMesh(L === far ? g.clone() : g, m, L.length); L.forEach(([x, z, k], i) => { dm.position.set(x, height(x, z) - 0.2, z); dm.rotation.set(0, R() * 6, 0); dm.scale.set(k, k * (0.85 + R() * 0.4), k); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); im.setColorAt(i, tint.setScalar(0.75 + R() * 0.5)); }); im.castShadow = L === close; im.receiveShadow = L === close; im.frustumCulled = false; group.add(im); } }

  // ---------- traffic: cars on the roads, air taxis between the towers ----------
  { const runs = []; for (let k = -6; k <= 6; k++) for (const ax of [0, 1]) { let st = null; for (let v = -630; v <= 640; v += 10) { const x = ax ? v : k * P, z = ax ? k * P : v, ok = urban(x, z) && v < 630; if (ok && st === null) st = v; if (!ok && st !== null) { if (v - st > 120) runs.push([ax, k * P, st, v - 10 - st]); st = null; } } }
    const mk = (n, air) => { const body = new THREE.BoxGeometry(2, 0.9, 4.6).translate(0, 0.6, 0), cab = new THREE.BoxGeometry(1.7, 0.7, 2.3).translate(0, 1.3, -0.2), l1 = new THREE.BoxGeometry(1.7, 0.28, 0.2).translate(0, 0.65, 2.35), l2 = l1.clone().translate(0, 0, -4.7), paint = (g, r, gg, b, e) => { const c = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < c.length; i += 4) c.set([r, gg, b, e], i); g.setAttribute("car", new THREE.BufferAttribute(c, 4)); g.deleteAttribute("uv"); return g; };
      const g = mergeGeometries([paint(body, 1, 1, 1, 0), paint(cab, 0.05, 0.07, 0.1, 0), paint(l1, 1, 0.95, 0.8, 1), paint(l2, 1, 0.1, 0.05, 1)]), a = new Float32Array(n * 4), b = new Float32Array(n * 4); if (air) g.scale(1.5, 1.2, 1.5);
      for (let i = 0; i < n; i++) { const r = runs[Math.floor(R() * runs.length)], dir = R() < 0.5 ? 1 : -1; a.set([r[2], r[3], (air ? 26 + R() * 22 : 11 + R() * 9) * dir, R() * r[3]], i * 4); b.set([r[0], r[1] + (r[0] ? dir : -dir) * (air ? 3.5 : R() < 0.5 ? 1.8 : 4.6), air ? 58 + Math.floor(R() * 3) * 24 : 4.1, dir], i * 4); }
      g.setAttribute("aP", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("aR", new THREE.InstancedBufferAttribute(b, 4)); const m = std(0xffffff, { roughness: 0.3, metalness: 0.5 });
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); const turn = "float yw=(aR.x>.5?1.5708:0.)+(aR.w<0.?3.14159:0.); float cy=cos(yw),sy=sin(yw); mat3 ry=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy);"; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 car,aP,aR; varying vec4 vCar; uniform float t;").replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${turn} objectNormal=ry*objectNormal;`).replace("#include <begin_vertex>", `vec3 transformed=position; vCar=car; { ${turn.replace("yw", "yw")} transformed=ry*transformed; float al=aP.x+mod(aP.w+t*aP.z,aP.y); transformed+=aR.x>.5?vec3(al,aR.z,aR.y):vec3(aR.y,aR.z,al); }`); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vCar; uniform float night,heat;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=vCar.rgb;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vCar.rgb*vCar.a*(.25+night*2.6)*(1.-heat*.6);"); }; m.customProgramCacheKey = () => "traffic";
      const im = new THREE.InstancedMesh(g, m, n); dm.position.set(0, 0, 0); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); for (let i = 0; i < n; i++) { im.setMatrixAt(i, dm.matrix); im.setColorAt(i, tint.setHSL(R(), R() < 0.4 ? 0.6 : 0.05, 0.25 + R() * 0.6)); } im.frustumCulled = false; group.add(im); };
    if (runs.length) { mk(620, false); mk(95, true); } }

  // ---------- rain and snow around the camera ----------
  let fall = null; if (weather !== "clear") { const snow = weather === "snow", n = snow ? 2600 : 2200, p = []; for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 120, y = Math.random() * 80, z = (Math.random() - 0.5) * 120; p.push(x, y, z); if (!snow) p.push(x + 0.25, y + 2.6, z); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); const sp = snow ? 7 : 62;
    const vs = `uniform float t; uniform vec3 cam; varying float a; void main(){ vec3 p=position; ${snow ? "p.x+=sin(t*.7+position.y)*3.; p.z+=cos(t*.6+position.x)*3.;" : ""} float base=${snow ? "position.y" : "position.y"}; p.y=mod(position.y-t*${sp.toFixed(1)}-cam.y,80.)-40.; p.x=mod(p.x-cam.x,120.)-60.; p.z=mod(p.z-cam.z,120.)-60.; a=1.-smoothstep(30.,60.,length(p)); gl_Position=projectionMatrix*viewMatrix*vec4(p+cam,1.); gl_PointSize=min(7.,160./max(1.,gl_Position.w)); }`;
    fall = new (snow ? THREE.Points : THREE.LineSegments)(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, cam: { value: new THREE.Vector3() } }, vertexShader: vs, fragmentShader: `varying float a; void main(){ ${snow ? "if(length(gl_PointCoord-.5)>.5) discard;" : ""} gl_FragColor=vec4(${snow ? "vec3(.95,.97,1.)" : "vec3(.6,.7,.8)"},a*${snow ? ".8" : ".22"}); }` })); fall.frustumCulled = false; group.add(fall); }

  function envMap(renderer) { const s = new THREE.Scene(), d = dome.clone(); s.add(d); const gnd = new THREE.Mesh(new THREE.CircleGeometry(4000, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: sky[1].clone().multiplyScalar(0.28) })); gnd.position.y = -60; s.add(gnd); const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0, 1, 8000).texture; pm.dispose(); return t; }
  const state = { flash: 0, next: 6, thunder: false };
  function update(t, dt, cam, focus = cam) {
    U.t.value = t; dome.position.copy(cam); sea.position.x = cam.x; sea.position.z = cam.z; if (fall) fall.material.uniforms.cam.value.copy(cam); group.userData.beacon.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4));
    sun.position.copy(focus).addScaledVector(sunDir, 700); sun.target.position.copy(focus); base.dish.rotation.set(0.9, t * 0.8, 0);
    for (const tr of trains) { const L = tr.b - tr.a, k = (t * 0.045 + tr.p) % 2, q = k < 1 ? k : 2 - k; tr.cars.forEach((c, i) => { const a = tr.a + 0.25 + q * Math.max(0.01, L - 0.5) + (i - 2) * 0.052; c.position.set(Math.cos(a) * RING, 30.2, Math.sin(a) * RING); c.rotation.y = -a; }); }
    state.thunder = false; if (weather === "storm") { if ((state.next -= dt) < 0) { state.next = 5 + Math.random() * 9; state.flash = 1; state.thunder = true; } state.flash = Math.max(0, state.flash - dt * 2.6); skyMat.uniforms.flash.value = state.flash * (Math.sin(t * 50) > -0.3 ? 1 : 0.3); }
  }
  /** building at a point, or null */
  function solid(x, y, z, r = 0) { const l = grid.get(Math.floor(x / 50) * 1000 + Math.floor(z / 50)); if (!l) return null; for (const b of l) if (y - r < b.h && Math.abs(x - b.x) < b.w + r && Math.abs(z - b.z) < b.d + r) return b; return null; }
  function roof(x, z) { let h = Math.max(0, height(x, z)); const b = solid(x, 0, z); return b ? Math.max(h, b.h) : h; }
  return { C, ci, group, height, ground: (x, z) => Math.max(0, height(x, z)), solid, roof, urban, shore: (x, z) => shore(C.land, x, z), boxes, pads, base, spire, parks, fog, sunDir, night, time, weather, update, envMap, state, R };
}
let dotT; export function dot() { if (dotT) return dotT; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.3, "#fffb"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (dotT = new THREE.CanvasTexture(c)); }
