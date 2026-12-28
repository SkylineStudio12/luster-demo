// AR în pagină, pentru Chrome pe Android (WebXR): butoanele rămân pe ecran, glazura se schimbă pe loc, manetele basculează la atingere.
import * as T from './xr-kit.js?v=2';
import {PIESA} from '../date3d.js';
const G=[['granite','Granite',0],['stracciatella','Stracciatella',1],['transylvanian-blue','Transylvanian Blue',1],['moss','Moss',1],['burgundy','Burgundy',1],['olive-green','Olive Green',1],['grained-ochre','Grained Ochre',0],['sour-cherry','Sour Cherry',0]];
const $=i=>document.getElementById(i);
const R=new T.WebGLRenderer({antialias:true,alpha:true}); R.setPixelRatio(Math.min(2,devicePixelRatio)); R.toneMapping=T.NeutralToneMapping; R.xr.enabled=true; R.xr.setReferenceSpaceType('local');
const S=new T.Scene(), cam=new T.PerspectiveCamera(50,1,.01,20);
{ const p=new T.PMREMGenerator(R); S.environment=p.fromScene(new T.RoomEnvironment(),.04).texture; p.dispose(); }
const soare=new T.DirectionalLight('#fff6ea',1.4); soare.position.set(-.5,1.2,.9);
const loc=new T.Group(), tinta=new T.Mesh(new T.RingGeometry(.045,.05,48),new T.MeshBasicMaterial({color:'#ffffff'})); loc.visible=tinta.visible=false; loc.matrixAutoUpdate=tinta.matrixAutoUpdate=false; loc.add(soare,soare.target); S.add(loc,tinta);
const mg=new T.MeshPhysicalMaterial({vertexColors:true}), tl=new T.TextureLoader(), mem={};
const tex=(n,c)=>mem[n]??=tl.loadAsync(`../tex/${n}.webp`).then(t=>{t.flipY=false; if(c)t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t});
let ales=0;
export async function alege(i){ ales=i; const [n,nume,luc]=G[i]; [...$('glz').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i)); $('nume').textContent=nume;
  const [a,h]=await Promise.all([tex(n+'-0',1),tex(n+'-0-h')]); if(ales!==i) return; const prima=!mg.map; mg.map=a; mg.bumpMap=mg.roughnessMap=h; mg.roughness=1; mg.clearcoat=luc?.9:.1; mg.clearcoatRoughness=luc?.06:.35; mg.bumpScale=luc?.35:.9; if(prima) mg.needsUpdate=true }
G.forEach(([n,nume],i)=>{const b=document.createElement('button'); b.setAttribute('aria-label',nume); b.innerHTML=`<img src="../tex/${n}-0-s.webp" alt="">`; b.onclick=()=>alege(i); $('glz').append(b)});
const manete=[], zone=[], corp={}, raza=new T.Raycaster(); let ac;
function clic(sus){ try{ ac??=new AudioContext(); const n=ac.createBuffer(1,ac.sampleRate*.05,ac.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.0035)); const b=ac.createBufferSource(), f=ac.createBiquadFilter(); b.buffer=n; f.type='bandpass'; f.frequency.value=sus?2900:2300; f.Q.value=1.4; b.connect(f).connect(ac.destination); b.start() }catch{} }
// atingi o manetă: basculează; atingi porțelanul: glazura următoare
export function atinge(){ const h=raza.intersectObjects([...zone,corp.mesh],false)[0]; if(!h) return; const i=h.object.userData.maneta; if(i==null) alege((ales+1)%G.length); else { const m=manete[i]; m.sus=1-m.sus; clic(m.sus) } }
const gata=Promise.all([new T.GLTFLoader().parseAsync(Uint8Array.from(atob(PIESA),c=>c.charCodeAt(0)).buffer,''),alege(0)]).then(([m])=>{ m.scene.traverse(o=>{if(o.name==='corp')o.material=corp.material=mg, corp.mesh=o; if(o.name.startsWith('maneta')){const i=+o.name.slice(-1)-1, z=new T.Mesh(new T.BoxGeometry(.0224,.030,.0225),new T.MeshBasicMaterial({visible:false})); o.rotation.x=-.2705; manete[i]={o,sus:1,x:1}; z.position.set(o.position.x,o.position.y,.0227); z.userData.maneta=i; zone.push(z)}}); m.scene.add(...zone); loc.add(m.scene) });
// poza unui punct lovit are axa Y ieșind din suprafață; piesa privește pe +Z, cu susul în sus
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),P=new T.Vector3(),M=new T.Matrix4();
export function pePerete(m){ M.fromArray(m); Z.setFromMatrixColumn(M,1).normalize(); if(Math.abs(Z.y)>.35) return null; Z.y=0; Z.normalize(); Y.set(0,1,0); X.crossVectors(Y,Z); P.setFromMatrixPosition(M); return new T.Matrix4().makeBasis(X,Y,Z).setPosition(P) }
let sursa=null, ultima=null, pus=false; const spune=t=>{ if($('spune').textContent!==t) $('spune').textContent=t };
export function pune(m){ loc.matrix.copy(m); loc.matrixWorldNeedsUpdate=true; loc.visible=true; pus=true; tinta.visible=false; $('muta').hidden=false; spune('Atinge manetele sau alege altă glazură.') }
$('muta').onclick=()=>{pus=false; loc.visible=false; $('muta').hidden=true};
$('strat').addEventListener('beforexrselect',e=>{ if(e.target.closest('button')) e.preventDefault() });
R.setAnimationLoop((t,f)=>{ if(f&&sursa&&!pus){ const h=f.getHitTestResults(sursa), sp=R.xr.getReferenceSpace(); ultima=null; for(const x of h){const p=x.getPose(sp), m=p&&pePerete(p.transform.matrix); if(m){ultima=m;break}} tinta.visible=!!ultima; if(ultima) tinta.matrix.copy(ultima); spune(ultima?'Atinge ecranul ca să pui piesa.':'Mișcă încet telefonul spre un perete.') } for(const m of manete) if(m){ m.x+=(m.sus-m.x)*.4; m.o.rotation.x=-.2705*(2*m.x-1) } if(f||proba) R.render(S,cam) });
const proba=new URLSearchParams(location.search).has('proba');
$('android').onclick=async()=>{ try{
  const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root:$('strat')}}); $('strat').hidden=false; await R.xr.setSession(s); await gata;
  sursa=await s.requestHitTestSource({space:await s.requestReferenceSpace('viewer')});
  s.addEventListener('select',e=>{ if(!pus){ if(ultima) pune(ultima); return } const p=e.frame.getPose(e.inputSource.targetRaySpace,R.xr.getReferenceSpace()); if(!p) return; M.fromArray(p.transform.matrix); raza.ray.origin.setFromMatrixPosition(M); raza.ray.direction.setFromMatrixColumn(M,2).negate().normalize(); atinge() }); $('iesi').onclick=()=>s.end();
  s.addEventListener('end',()=>{sursa=ultima=null; pus=false; loc.visible=tinta.visible=false; $('muta').hidden=true; $('strat').hidden=true});
 }catch(e){ console.error(e); $('strat').hidden=true; $('cum').textContent='AR-ul nu a pornit: '+e.message } };
if(proba){ // verificare pe calculator, fără AR
  document.body.append(R.domElement); R.domElement.style.cssText='position:fixed;inset:0;z-index:1;background:#a99'; R.setSize(innerWidth,innerHeight); cam.aspect=innerWidth/innerHeight; cam.position.set(1.7,1.5,.35); cam.lookAt(2,1.4,0); cam.updateProjectionMatrix(); $('strat').hidden=false;
  await gata; const a=new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(-.5,0,.866),new T.Vector3(0,-1,0)).setPosition(2,1.4,0); window.podea=pePerete(new T.Matrix4().toArray()); pune(pePerete(a.toArray())); $('strat').onclick=e=>{ if(e.target.closest('button')) return; raza.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam); atinge() }; window.gata=1 }
