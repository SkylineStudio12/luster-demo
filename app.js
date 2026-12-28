// Piesa în timp real. three-kit.js = three.js 0.188, doar părțile folosite.
import * as T from './lib/three-kit.js';
const $=i=>document.getElementById(i), lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const liniste=matchMedia('(prefers-reduced-motion:reduce)').matches, tactil=matchMedia('(pointer:coarse)').matches;
// Chrome, Edge și Firefox pe iPhone spun că nu știu rel=ar, dar îl deschid
const iOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;

// cheie, nume, lucioasă, câte piese, perete
const G=[['granite','Granite',0,3,'#A9A49B'],['moss','Moss',1,3,'#CFC6B6'],['stracciatella','Stracciatella',1,3,'#7C5436'],['transylvanian-blue','Transylvanian Blue',1,3,'#C9CDD2'],['seashell-green','Seashell Green',1,3,'#6F7763'],['crumb','Crumb',0,3,'#5E6A66'],['limestone-beige','Limestone Beige',0,3,'#8B6F60'],['olive-green','Olive Green',1,3,'#C6C9C1'],['grained-ochre','Grained Ochre',0,3,'#39484A'],['steel-blue','Steel Blue',1,3,'#D3CEC4'],['burgundy','Burgundy',1,3,'#5B2A30'],['grained-black','Grained Black',0,3,'#B9AE9F'],
['white','White',1,1,'#8E9AA0'],['white-matte','White',0,1,'#A2614A'],['yellow','Yellow',1,1,'#D9D6CE'],['chartreuse','Chartreuse',1,1,'#3E4B45'],['salmon','Salmon',0,1,'#9DAE9C'],['powder','Powder',0,1,'#8A5A55'],['sorbet','Sorbet',0,1,'#D8C6BE'],['sour-cherry','Sour Cherry',0,1,'#C9B9AB'],['light-jade','Light Jade',0,1,'#2F4A4C'],['dark-jade','Dark Jade',0,1,'#CDC4B4'],['concrete','Concrete',0,1,'#C4C1BA'],['black','Black',0,1,'#D9D7D1']];
const P=[['Var','#D9D6CE'],['Gri cald','#A9A49B'],['Nisip','#CFC6B6'],['Teracotă','#A2614A'],['Vișiniu','#5B2A30'],['Petrol','#2F4A4C']];
const s={g:0,v:0,perete:G[0][4],zi:1,lampa:0};

// ---------- scena
const cv=$('c'), erou=$('erou'), R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.NeutralToneMapping; R.toneMappingExposure=1; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap;
const S=new T.Scene(), cam=new T.PerspectiveCamera(26,1,.02,8);
const cheie=new T.SpotLight('#fff6ea',0,0,.62,1,0); cheie.castShadow=true; cheie.shadow.mapSize.set(2048,2048); cheie.shadow.radius=5; cheie.shadow.bias=-.0002; cheie.shadow.normalBias=.0004; cheie.shadow.camera.near=.1; cheie.shadow.camera.far=2; S.add(cheie,cheie.target);
const lampa=new T.SpotLight('#ffc58c',0,0,.62,1,0); lampa.castShadow=true; lampa.shadow.mapSize.set(2048,2048); lampa.shadow.radius=3.5; lampa.shadow.bias=-.0002; lampa.shadow.normalBias=.0004; lampa.shadow.camera.near=.05; lampa.shadow.camera.far=2; lampa.position.set(-.26,.40,.20); lampa.target.position.set(.0,-.05,0); S.add(lampa,lampa.target);

// peretele, cu gol în dreptul prizei
const f=new T.Shape([[-2,-2],[2,-2],[2,2],[-2,2]].map(([x,y])=>({x,y}))), gol=new T.Path(); gol.absarc(.0355,0,.0235,0,Math.PI*2,true); f.holes.push(gol);
const mp=new T.MeshStandardMaterial({color:s.perete,roughness:.96,envMapIntensity:.8}), zid=new T.Mesh(new T.ShapeGeometry(f,48),mp); zid.receiveShadow=true; S.add(zid);
{ const n=512,c=Object.assign(document.createElement('canvas'),{width:n,height:n}),x=c.getContext('2d'); x.fillStyle='#808080'; x.fillRect(0,0,n,n);          // tencuială: straturi de zgomot
  for(const [k,a] of [[8,.5],[24,.35],[90,.22],[256,.2]]){const m=Object.assign(document.createElement('canvas'),{width:k,height:k}),y=m.getContext('2d'),d=y.createImageData(k,k);for(let i=0;i<k*k;i++){const v=Math.random()*255;d.data.set([v,v,v,255],i*4)}y.putImageData(d,0,0);x.globalAlpha=a;x.imageSmoothingQuality='high';x.drawImage(m,0,0,n,n)}
  const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.MirroredRepeatWrapping; t.repeat.set(3.2,3.2); mp.bumpMap=t; mp.bumpScale=.7; }
{ const c=Object.assign(document.createElement('canvas'),{width:512,height:320}),x=c.getContext('2d'); x.filter='blur(13px)'; x.fillStyle='#000'; x.beginPath(); x.roundRect(70,64,372,206,30); x.fill();   // umbra de contact
  var contact=new T.Mesh(new T.PlaneGeometry(.223,.1394),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.42,depthWrite:false,toneMapped:false})); contact.position.z=.0004; S.add(contact); }

// glazura: textura nouă se topește peste cea veche
const mg=new T.MeshPhysicalMaterial({vertexColors:true,roughness:1,metalness:0,bumpScale:.6}), U={vechi:{value:null},t:{value:1}};
mg.onBeforeCompile=h=>{Object.assign(h.uniforms,{uV:U.vechi,uT:U.t}); h.fragmentShader='uniform sampler2D uV;uniform float uT;\n'+h.fragmentShader.replace('#include <map_fragment>',`vec4 nou=texture2D(map,vMapUv);
 if(uT<1.){vec3 vc=texture2D(uV,vMapUv).rgb; float z=texture2D(bumpMap,vMapUv).r*.35+distance(vMapUv,vec2(.31,.5))*.9; float k=smoothstep(z,z+.10,uT*1.25); nou.rgb=mix(vc,nou.rgb,k);}
 diffuseColor*=nou;`)};
const tl=new T.TextureLoader(), memorie=new Map();
function tex(n,culoare){ if(!memorie.has(n)) memorie.set(n,tl.loadAsync(`tex/${n}.webp`).then(t=>{t.flipY=false;t.colorSpace=culoare?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t})); const p=memorie.get(n); memorie.delete(n); memorie.set(n,p);
  if(memorie.size>16){const [k,v]=memorie.entries().next().value; memorie.delete(k); v.then(t=>{if(t!==mg.map&&t!==mg.bumpMap&&t!==U.vechi.value)t.dispose()})} return p }
let cerere=0;
async function pune(){ const c=++cerere,g=G[s.g],n=g[0]+'-'+s.v; const [a,h]=await Promise.all([tex(n,1),tex(n+'-h')]); if(c!==cerere) return;
  const prima=!mg.map; U.vechi.value=mg.map||a; U.t.value=prima||liniste?1:0; mg.map=a; mg.bumpMap=mg.roughnessMap=h; mg.clearcoat=g[2]?.9:.1; mg.clearcoatRoughness=g[2]?.06:.35; mg.bumpScale=g[2]?.35:.9; if(prima) mg.needsUpdate=true; trezeste() }

const manete=[]; let piesa=null;
const octeti=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
function hdr(b){ const d=new T.HDRLoader().parse(b), t=new T.DataTexture(d.data,d.width,d.height,undefined,d.type); t.colorSpace=T.LinearSRGBColorSpace; t.minFilter=t.magFilter=T.LinearFilter; t.generateMipmaps=false; t.flipY=true; t.needsUpdate=true; return t }
Promise.all([import('./date3d.js').then(d=>Promise.all([new T.GLTFLoader().parseAsync(octeti(d.PIESA),''),hdr(octeti(d.STUDIO))])),pune()]).then(([[m,h]])=>{
  h.mapping=T.EquirectangularReflectionMapping; const pm=new T.PMREMGenerator(R); S.environment=pm.fromEquirectangular(h).texture; h.dispose(); pm.dispose();
  piesa=m.scene; piesa.traverse(o=>{if(!o.isMesh)return; o.castShadow=o.receiveShadow=true; if(o.name==='corp')o.material=mg; else {o.material.envMapIntensity=1.7} if(o.name==='negru')o.castShadow=false; if(o.name.startsWith('maneta'))manete[+o.name.slice(-1)-1]=o});
  S.add(piesa); erou.classList.add('gata'); trezeste();
}).catch(e=>{console.error(e); $('indiciu').textContent='Piesa 3D nu s-a încărcat. Reîncarcă pagina.'});

// ---------- mișcare
const U0=.27, V0=.10, st={az:-U0,el:V0,taz:-U0,tel:V0,lx:-.5,ly:.55,tlx:-.5,tly:.55,zi:1,la:0,m:[1,-1],atins:0}, cp=new T.Color(s.perete); let W=1,H=1,D=1,vizibil=true,ruleaza=false,ultim=0,trezit=0;
function trezeste(){trezit=performance.now(); if(!ruleaza&&vizibil){ruleaza=true; ultim=performance.now(); requestAnimationFrame(cadru)}}
function marime(){ W=erou.clientWidth; H=erou.clientHeight; const ing=W<700; R.setPixelRatio(Math.min(devicePixelRatio,2)); R.setSize(W,H,false); cam.aspect=W/H;
  const lat=ing?.80:clamp(.47+(1200-W)*.0002,.44,.62), inalt=.44; const t=Math.tan(cam.fov*Math.PI/360); D=Math.max(.162/lat/(2*t*cam.aspect),.09/inalt/(2*t)); cam.setViewOffset(W,H,0,H*(ing?.115:.075),W,H); cam.updateProjectionMatrix(); trezeste() }
new ResizeObserver(marime).observe(erou);
new IntersectionObserver(e=>{vizibil=e[0].isIntersecting; if(vizibil)trezeste()}).observe(erou);
const q=new T.Vector3(), ca=new T.Color(), nt=new T.Color('#0b0f18');
function cadru(t){ const dt=Math.min(.05,(t-ultim)/1000); ultim=t; const k=x=>1-Math.exp(-dt*x);
  if(!st.atins&&!liniste){st.tlx=-.45+Math.sin(t*.00035)*.55; st.tly=.5+Math.cos(t*.00047)*.22; st.taz=-U0+Math.sin(t*.00028)*.10; trezit=t}
  st.az=lerp(st.az,st.taz,k(7)); st.el=lerp(st.el,st.tel,k(7)); st.lx=lerp(st.lx,st.tlx,k(6)); st.ly=lerp(st.ly,st.tly,k(6)); st.zi=lerp(st.zi,s.zi,k(9)); st.la=lerp(st.la,s.lampa,k(11));
  cam.position.set(D*Math.sin(st.az)*Math.cos(st.el),D*Math.sin(st.el),D*Math.cos(st.az)*Math.cos(st.el)); cam.lookAt(0,0,.006);
  cheie.position.set(st.lx*.62,st.ly*.5+.06,.40); cheie.intensity=2.45*st.zi; lampa.intensity=3.6*st.la; S.environmentIntensity=.03+.62*st.zi+.07*st.la;
  ca.set(s.perete); cp.lerp(ca,k(6)); mp.color.copy(cp);
  manete.forEach((m,i)=>{const z=i?s.lampa:s.zi; st.m[i]=lerp(st.m[i],z?1:-1,k(28)); if(m)m.rotation.x=-.2705*st.m[i]});
  if(U.t.value<1)U.t.value=Math.min(1,U.t.value+dt/1.15);
  R.render(S,cam);
  const px=H/(2*Math.tan(cam.fov*Math.PI/360)*D), mar=clamp(.0225*px,44,76); for(const [i,x] of [[1,-.047],[2,-.024]]){q.set(x,(i===1?st.m[0]:st.m[1])*.003,.022).project(cam); const b=$('m'+i); b.style.width=b.style.height=mar+'px'; b.style.margin=-mar/2+'px'; b.style.transform=`translate(${((q.x+1)/2*W).toFixed(1)}px,${((1-q.y)/2*H).toFixed(1)}px)`}
  if(vizibil&&(t-trezit<1600||U.t.value<1)) requestAnimationFrame(cadru); else ruleaza=false }

// ---------- comenzi
let tras=null; const stins=()=>{ if(iOS) $('indiciu').innerHTML='În AR poți atinge manetele,<br>iar porțelanul își schimbă glazura.'; else $('indiciu').classList.add('gata') };
$('indiciu').textContent=tactil?'Trage ca să rotești piesa și apasă pe manete.':'Lumina urmează mouse-ul, iar manetele o aprind și o sting.';
erou.addEventListener('pointermove',e=>{const b=erou.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=1-(e.clientY-b.top)/b.height*2; if(!st.atins){st.atins=1; setTimeout(stins,6000)} st.tlx=x; st.tly=y;
  if(tras){st.taz=clamp(tras.az-(e.clientX-tras.x)*.0052,-1.12,1.12); st.tel=clamp(tras.el+(e.clientY-tras.y)*(e.pointerType==='touch'?0:.0045),-.5,.75)} trezeste()});
cv.addEventListener('pointerdown',e=>{tras={x:e.clientX,y:e.clientY,az:st.taz,el:st.tel}; st.atins=1; cv.setPointerCapture(e.pointerId)});
for(const n of ['pointerup','pointercancel']) cv.addEventListener(n,()=>{tras=null});
erou.addEventListener('keydown',e=>{const d={ArrowLeft:[-.15,0],ArrowRight:[.15,0]}[e.key]; if(d&&e.target.classList.contains('mnt')){st.atins=1; st.taz=clamp(st.taz+d[0],-1.12,1.12); trezeste()}});
let ac=null;
function clic(sus){ try{ ac??=new AudioContext(); const t=ac.currentTime, n=ac.createBuffer(1,ac.sampleRate*.05,ac.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.0035)); const b=ac.createBufferSource(), fl=ac.createBiquadFilter(), g=ac.createGain(); b.buffer=n; fl.type='bandpass'; fl.frequency.value=sus?2900:2300; fl.Q.value=1.4; g.gain.value=.5; b.connect(fl).connect(g).connect(ac.destination); b.start(t) }catch{} }
for(const [i,k] of [[1,'zi'],[2,'lampa']]) $('m'+i).onclick=()=>{s[k]=s[k]?0:1; $('m'+i).setAttribute('aria-pressed',!!s[k]); clic(s[k]); st.atins=1; stins(); ton(); trezeste()};
function ton(){ const c=new T.Color(s.perete), l=(.2126*c.r+.7152*c.g+.0722*c.b); erou.style.setProperty('--ui',s.zi&&l>.30?'#151514':'#fff') }

const gz=$('glz'); G.forEach((g,i)=>{const b=document.createElement('button'); b.className='g'; b.setAttribute('aria-label',`${g[1]}, ${g[2]?'lucioasă':'mată'}`); b.title=g[1]; const im=new Image(); im.src=`tex/${g[0]}-0-s.webp`; im.alt=''; b.append(im); b.onclick=()=>alege(i,0); gz.append(b)});
function alege(i,v=0,p){ s.g=i; s.v=v; perete(p||G[i][4]); const g=G[i]; $('nume').textContent=g[1]; $('fel').textContent=`Întrerupător dublu cu priză, glazură ${g[2]?'lucioasă':'mată'}`; $('alta').classList.toggle('fara',g[3]<2); $('care').textContent=`Piesa ${v+1} din ${g[3]}`; [...gz.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i)); const b=gz.children[i]; gz.scrollTo({left:b.offsetLeft-gz.clientWidth/2+30,behavior:liniste?'auto':'smooth'}); pune() }
$('balta').onclick=()=>alege(s.g,(s.v+1)%G[s.g][3],s.perete);
const pr=$('pereti'); P.forEach(([n,c])=>{const b=document.createElement('button'); b.className='p'; b.style.setProperty('--c',c); b.setAttribute('aria-label',n); b.append(document.createElement('i')); b.onclick=()=>perete(c); pr.append(b)});
function perete(c){ s.perete=c; [...pr.children].forEach((b,i)=>b.setAttribute('aria-pressed',P[i][1]===c)); ton(); trezeste() }
$('bper').onclick=()=>{pr.hidden=!pr.hidden; $('bper').setAttribute('aria-expanded',!pr.hidden)};
$('drept').onclick=()=>{st.atins=1; st.taz=0; st.tel=0; trezeste()};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{alege(G.findIndex(g=>g[0]===b.dataset.g),+(b.dataset.v||0),b.dataset.p); if(!s.zi)$('m1').click(); erou.scrollIntoView({behavior:liniste?'auto':'smooth'})});

// AR: Quick Look pe iPhone, Scene Viewer pe Android; doar unde există fișierele
fetch('ar/lista.json').then(r=>r.ok&&($('ar').hidden=false)).catch(()=>{});
$('ar').onclick=()=>{ const n=`${G[s.g][0]}-${s.v}`, a=document.createElement('a'); if(iOS||a.relList.supports('ar')){a.rel='ar'; a.append(new Image()); a.href=`ar/${n}.usdz#allowsContentScaling=0`; a.style.display='none'; document.body.append(a); a.click(); setTimeout(()=>a.remove(),2000)}
  else if(/android/i.test(navigator.userAgent)){a.href=`intent://arvr.google.com/scene-viewer/1.2?file=${encodeURIComponent(new URL(`ar/${n}.glb`,location))}&mode=ar_preferred&resizable=false&enable_vertical_placement=true#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;end;`; a.click()} else $('arinfo').showModal() };

$('dt').innerHTML=[-47,-24].map(x=>`<circle cx="${x}" r="8.1"/><circle cx="${x}" r="5.9"/><circle cx="${x}" r="3.8"/><circle cx="${x}" cy="-5" r="2.9"/>`).join('');
alege(0,0);
