// The picture hunters. Every part is cut straight out of the player's own pictures (art/*.webp) and inflated into 3D (art/*.bin).
import {THREE,V3,clamp,lerp,envMap} from './core.js';
const PI=Math.PI,IDS=['cone','thorn','slab','doll','root','sack','quill','sun','gum','pat','sledge','hat','tangle','mourn','crook','wedge'],D={},base=new URL('./art/',import.meta.url);
const X={cone:{lean:.8},thorn:{lean:1},slab:{lean:.9},doll:{lean:.55},sack:{lean:.8},quill:{lean:.9},sun:{lean:.6},gum:{lean:.7},pat:{lean:.3},sledge:{lean:.35,hz:-.2},hat:{lean:.5},tangle:{lean:.6},mourn:{lean:.75},crook:{lean:.6},wedge:{lean:.85},root:{lean:.6,raise:1,hz:-.42,hover:1.72}};
{const J=await(await fetch(new URL('monsters.json',base))).json();
 await Promise.all(IDS.map(async id=>{const j=J[id],[buf,map]=await Promise.all([fetch(new URL(id+'.bin',base)).then(r=>r.arrayBuffer()),new THREE.TextureLoader().loadAsync(new URL(id+'.webp',base).href)]);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;const P=new Int16Array(buf,0,j.nv*3),T=new Int16Array(buf,j.nv*6,j.nv*2),I=new Uint16Array(buf,j.nv*10,j.ni),geo={};
  for(const k in j.parts){const{v:[v0,vn],i:[i0,n]}=j.parts[k],g=new THREE.BufferGeometry(),p=new Float32Array(vn*3),t=new Float32Array(vn*2);for(let q=0;q<vn*3;q++)p[q]=P[v0*3+q]/8000;for(let q=0;q<vn*2;q++)t[q]=T[v0*2+q]/32767;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(t,2));g.setIndex(new THREE.BufferAttribute(I.slice(i0,i0+n),1));g.computeVertexNormals();geo[k]=g;}
  const mat=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,color:id==='root'||id==='doll'?0xb8b8b8:id==='tangle'||id==='hat'?0xffffff:0xf2f2f2});mat.customProgramCacheKey=()=>'pic';
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','float rm=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*.035+rm*(diffuseColor.rgb*.2+.008);');};
  D[id]={...j,...X[id],geo,mat};}));}
/* a loose hand and forearm, for playing as this monster */
export function beastArm(id,s){const d=D[id];if(!d)return null;const k=s<0&&d.geo.foL?'L':d.geo.foR?'R':'L',g=new THREE.Group(),f=new THREE.Mesh(d.geo['fo'+k],d.mat),h=new THREE.Mesh(d.geo['ha'+k],d.mat);f.position.y=d['L2'+k];g.add(f,h);if(s<0&&k==='R')g.scale.x=-1;g.rotation.x=PI/2;const o=new THREE.Group();o.add(g);return o;}
const DN=V3(0,-1,0),a1=V3(),a2=V3(),a3=V3(),a4=V3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion();
/* bend one arm so its wrist lands on T (body space). k blends from the current pose */
function solve(A,T,k){const S=A.u.position,d=a1.subVectors(T,S);let L=d.length()||.01;d.divideScalar(L);const F=A.l1+A.l2,st=Math.max(1,L/F);const l=Math.min(L,F*.999),x=clamp((A.l1*A.l1-A.l2*A.l2+l*l)/(2*l),-A.l1,A.l1),h=Math.sqrt(Math.max(0,A.l1*A.l1-x*x));const pole=a2.set(A.s*.8,.25,.75);pole.addScaledVector(d,-pole.dot(d)).normalize();
 const E=a3.copy(d).multiplyScalar(x).addScaledVector(pole,h),W=a4.copy(d).multiplyScalar(l).sub(E).normalize();q1.setFromUnitVectors(DN,E.normalize());q2.setFromUnitVectors(DN,W);q3.copy(q1).invert().multiply(q2);if(A.m<0)q3.set(q3.x,-q3.y,-q3.z,q3.w);A.u.quaternion.slerp(q1,k);A.f.quaternion.slerp(q3,k);A.u.scale.y=lerp(1,st,k);}
export const SLAM=.6;const KNG=new THREE.IcosahedronGeometry(1,2),KNM=new THREE.MeshLambertMaterial({color:0x6b4526});const SPG=new THREE.ConeGeometry(1,1,7).rotateX(PI).translate(0,-.5,0),SPM=new THREE.MeshStandardMaterial({color:0xc9d2d8,metalness:.75,roughness:.28,envMap,envMapIntensity:1,flatShading:true,emissive:0x1c2226});
function rig(id){const d=D[id],g=new THREE.Group(),B=new THREE.Group();g.add(B);const hover=d.hover||d.low+(d.geo.thL?.03:.16),M=k=>new THREE.Mesh(d.geo[k],d.mat);B.add(M('body'));const H=new THREE.Group();H.position.set(d.head[0],d.head[1],d.hz||-.045);H.add(M('head'));B.add(H);const eye=new THREE.Object3D();eye.position.set(d.fc[0],d.fc[1],0);H.add(eye);
 // +x is the left side of the picture
 const arms=[-1,1].map(s=>{const own=s>0?'L':'R',k=d.geo['up'+own]?own:'R',mir=k!==own,u=new THREE.Group(),f=new THREE.Group(),h=new THREE.Group(),w=new THREE.Group();const sh=d['sh'+k];u.position.set(mir?-sh[0]:sh[0],sh[1],0);f.position.y=-d['L1'+k];h.position.y=-d['L2'+k];w.add(M('up'+k));f.add(M('fo'+k));h.add(M('ha'+k));if(mir)w.scale.x=-1;f.add(h);w.add(f);u.add(w);B.add(u);return{u,f,h,s,m:mir?-1:1,l1:d['L1'+k],l2:d['L2'+k]};});
 const legs=d.geo.thL?['L','R'].map(q=>{const t=new THREE.Group(),n=new THREE.Group();t.position.set(...d['hp'+q],.03);n.position.y=-d.T1;t.add(M('th'+q));n.add(M('sn'+q));if(id==='pat'){const k=new THREE.Mesh(KNG,KNM);k.scale.set(.125,.135,.115);n.add(k);}t.add(n);B.add(t);return{t,n,s:q==='L'?1:-1};}):null;
 /* hand spikes: hidden inside the hand until they are pushed out */
 const spk=id==='pat'?arms.map(A=>{const p=new THREE.Group();p.position.set(0,-.1,0);for(const[x,z,l,w]of[[-.055,-.05,.62,.02],[.055,-.05,.62,.02],[0,-.075,.8,.026],[-.03,.05,.52,.018],[.03,.05,.52,.018]]){const c=new THREE.Mesh(SPG,SPM);c.position.set(x*A.m,0,z);c.scale.set(w,l,w);c.rotation.set(z*1.1,0,-x*1.6*A.m);p.add(c);}p.visible=false;A.h.add(p);return{p,k:0};}):null,spike={L:0,R:0},slam={t:0},cr={v:0},drop=legs?d.T1*(1-Math.cos(1.25))+(hover+d.hpL[1]-d.T1)*(1-Math.cos(.85)):0;
 const inv=new THREE.Matrix4(),tv=V3();let ph=0,rg=0;const tips=id==='sledge'?arms.map((A,i)=>{const G_=d.geo['ha'+(i?'L':'R')]||d.geo.haL;G_.computeBoundingBox();const o=new THREE.Object3D();G_.boundingBox.getCenter(o.position);A.h.add(o);return o;}):null;
 return{g,H,arms,spike,spk,cr,drop,slam,tips,legs:!!legs,face:eye,reach(l,r){g.updateMatrixWorld(true);inv.copy(B.matrixWorld).invert();for(const A of arms){solve(A,tv.copy(A.s<0?l:r).applyMatrix4(inv),1);A.h.rotation.set(-.35,0,0);}},eye:hover+d.head[1]+d.fc[1],tick(t,dt,sp,rage=0){rg=lerp(rg,rage?1:0,Math.min(1,dt*5));const r=rg;ph+=sp*dt*(legs?1.05:1.25);if(spk)spk.forEach((q,i)=>{const on=(i?spike.R:spike.L)||(r>.55&&Math.sin(t*2.6+i*1.4)>-.5);q.k=lerp(q.k,on?1:0,1-Math.exp(-dt*(on?32:14)));q.p.visible=q.k>.03;q.p.scale.set(1,Math.max(.01,q.k),1);});const a=clamp(sp/3,0,1);
  if(slam.t>0)slam.t-=dt;B.position.y=lerp(hover,Math.min(hover*.8,1.35),a)+Math.abs(Math.cos(ph))*.1*a+Math.sin(t*1.3)*.03;B.rotation.x=-(.05+.34*a)*d.lean-r*.12;B.rotation.z=Math.sin(ph)*.08*a;
  if(legs){B.position.y=hover-Math.abs(Math.sin(ph))*.05*a+Math.sin(t*1.3)*.008-drop*cr.v;B.rotation.x-=.3*cr.v;for(const{t:th,n,s}of legs){const p=ph+(s>0?0:PI);const w=1-cr.v*.45;th.rotation.set(Math.sin(p)*.62*a*w-B.rotation.x*(.8+.2*cr.v)+1.25*cr.v,0,s*(.02+.16*cr.v));n.rotation.x=-Math.max(0,Math.cos(p))*1.0*a*w-.03-2.1*cr.v;}}
  for(const{u,f,h,s,m}of arms){const p=ph+(s>0?PI:0),w=Math.sin(p);let ux=.06+w*(legs?.6:.95)*a+(legs?0:.25)*a,uz=s*(.05+.12*a),fx=.1+Math.max(0,-Math.cos(p))*.75*a,fz=0;
   if(d.raise){const k=1-a*.35;ux=lerp(ux,.05,k);uz=lerp(uz,s*.5,k);fz=s*2.0*k;fx=lerp(fx,.08,k);}
   ux=lerp(ux,1.5+Math.sin(t*13+s)*.22,r*.8);uz=lerp(uz,s*.16,r);fx=lerp(fx,.25+Math.sin(t*11+s*2)*.2,r);fz=lerp(fz,0,r);if(slam.t>0){/* both hammers up over his head, then down */const k=1-slam.t/SLAM,w=k<.45?k/.45:k<.6?1-(k-.45)/.15:0;ux=k<.45?.4+2.5*Math.sin(w*PI/2):.75+2.15*w;uz=s*.12;fx=.1+.5*(k<.45?w:0);}u.rotation.set(ux,0,uz);f.rotation.set(fx,0,fz*m);h.rotation.set(.05+Math.sin(t*1.7+s)*.12-r*.5,0,Math.sin(t*1.1+s)*.06);}
  for(const A of arms)A.u.scale.y=1;
  if(a>.05&&!legs){B.updateMatrix();inv.copy(B.matrix).invert();for(const A of arms){const p=ph+(A.s>0?PI:0);if(r>.6&&A.s>0)continue;solve(A,tv.set(A.s*(Math.abs(A.u.position.x)+.16),.1+Math.max(0,Math.cos(p))*.5,-.25-Math.sin(p)*.8).applyMatrix4(inv),Math.min(1,a*1.6));A.h.rotation.x=-.5*a;}}
  const tw=(q,k,v)=>Math.sin(t*q)>k?v:0;
  if(id==='cone')H.rotation.set(-r*.35,Math.sin(t*.5)*.22*(1-r),Math.sin(t*.8)*.1+tw(31,.94,.22)-r*.12);
  else if(id==='thorn'){H.rotation.set(Math.sin(t*1.1)*.06-r*.12,Math.sin(t*.7)*.25*(1-r),Math.sin(t*2.7)*.05+tw(23,.93,-.2));H.scale.y=1+r*(.08+Math.sin(t*21)*.05);}
  else if(id==='slab')H.rotation.set(-r*.15,Math.round(Math.sin(t*.7)*3)/3*.3*(1-r),Math.sin(t*9)*.02+r*Math.sin(t*26)*.05),H.position.y=d.head[1]+Math.max(0,Math.sin(t*(2+r*14)))*(.015+r*.06);
  else if(id==='sack')H.rotation.set(-r*.2,Math.sin(t*.5)*.2*(1-r),Math.sin(t*1.1)*.16+tw(19,.95,.35));
  else if(id==='quill'){H.rotation.set(Math.sin(t*1.9)*.07-r*.2,Math.sin(t*.8)*.4*(1-r),tw(27,.94,.2));B.scale.x=1+r*(.06+Math.sin(t*24)*.03);}
  else if(id==='sun')H.rotation.set(-r*.1,Math.sin(t*.45)*.15*(1-r),t*(r?2.6:0)%(PI*2)*r+Math.sin(t*.7)*.12*(1-r)),H.scale.setScalar(1+Math.sin(t*2.2)*.02+r*.1);
  else if(id==='gum')H.rotation.set(-r*.22+Math.sin(t*6.5)*.03,Math.sin(t*.9)*.3*(1-r),Math.sin(t*1.3)*.12+tw(17,.94,.4));
  else if(id==='pat')H.rotation.set(-r*.12,Math.sin(t*.55)*.3*(1-r)+tw(29,.95,.3),Math.sin(t*.8)*.09+tw(13,.96,-.35));
  else if(id==='sledge')H.rotation.set(-r*.25+Math.sin(t*1.6)*.05,Math.sin(t*.5)*.25*(1-r),Math.sin(t*.9)*.07+tw(21,.95,.25)),H.scale.y=1+r*(.12+Math.sin(t*19)*.06);
  else if(id==='hat')H.rotation.set(-r*.3+Math.sin(t*.6)*.05,Math.sin(t*.35)*.35*(1-r),Math.sin(t*.5)*.1+tw(9,.98,.5));
  else if(id==='tangle')H.rotation.set(Math.sin(t*3.1)*.06+tw(37,.93,.2),Math.sin(t*1.7)*.3+r*Math.sin(t*17)*.2,Math.sin(t*2.3)*.1+tw(33,.94,-.3)),H.scale.setScalar(1+Math.sin(t*2.6)*.025+r*.15);
  else if(id==='mourn')H.rotation.set(-r*.3+.06*Math.sin(t*.8),Math.sin(t*.6)*.3*(1-r),Math.sin(t*.45)*.22+tw(15,.97,.45)),H.scale.y=1+r*(.14+Math.sin(t*15)*.03);
  else if(id==='crook')H.rotation.set(-r*.15,Math.sin(t*.7)*.3*(1-r),Math.sin(t*.55)*.28+.12+tw(11,.97,.6)-r*.2),H.scale.y=1+Math.sin(t*.9)*.06+r*.28;
  else if(id==='wedge')H.rotation.set(-r*.2,Math.round(Math.sin(t*.6)*2)/2*.35*(1-r),tw(25,.93,.35)+Math.sin(t*1.2)*.05);
  else if(id==='doll')H.rotation.set(-r*.12,Math.sin(t*.4)*.22*(1-r),(Math.sin(t*.45)>.5?.26:-.04)+tw(41,.96,.18));
  else{H.rotation.set(Math.sin(t*.9)*.08,Math.sin(t*.6)*.2*(1-r),Math.sin(t*.7)*.18);H.scale.setScalar(1+r*.12+Math.sin(t*2)*.012);H.position.z=d.hz-r*.15;}}};}
export const GHOULS=Object.fromEntries(IDS.map(i=>[i,()=>rig(i)]));
