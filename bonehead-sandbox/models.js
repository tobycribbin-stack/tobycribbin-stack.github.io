// Gorilla, skeleton, materials and textures for Bonehead Sandbox. Everything is generated here, no image or model files.
import * as THREE from 'three';
import SC from './sculpt.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{hypot,abs,min,max,exp,floor,sin,cos}=Math;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};

/* headsets and phones get lighter models */
export const LITE=/OculusBrowser|Quest|Android|iPhone|iPad/.test(navigator.userAgent)||location.hash.includes('lite');
const HS=LITE?1.75:1,BS=LITE?1.3:1;

/* ---------- noise ---------- */
const hsh=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y,z,p=0){const X=floor(x),Y=floor(y),Z=floor(z);let a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 const px=p&&(p[0]||p),py=p&&(p[1]||p),w=(v,q)=>q?((v%q)+q)%q:v,H=(i,j,k)=>hsh(w(X+i,px),w(Y+j,py),Z+k);
 return mix(mix(mix(H(0,0,0),H(1,0,0),a),mix(H(0,1,0),H(1,1,0),a),b),mix(mix(H(0,0,1),H(1,0,1),a),mix(H(0,1,1),H(1,1,1),a),b),c)}
export const fbm=(x,y,z,o=4,p=0)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f,y*f,z+i*7.3,p?p*f:0);a*=.5;f*=2}return s/(1-.5**o)};

/* ---------- textures: tileable grey detail, multiplied by the vertex colour ---------- */
const N=256;function tex(fn){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),d=x.createImageData(N,N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=cl(fn(i/N,j/N))*255,k=(j*N+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255}
 x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const T={
 grass:tex((u,v)=>.25+.5*fbm(u*24,v*24,1,3,24)+.35*(fbm(u*4,v*4,3,3,4)-.4)),
 rock:tex((u,v)=>{const a=fbm(u*6,v*6,5,5,6),c=abs(fbm(u*5,v*5,9,4,5)-.5);return .2+.62*a+-.14*(1-ss(0,.05,c))}),
 wood:tex((u,v)=>{const g=noise(u*4,v*64,1,[4,64])*.35+noise(u*2,v*24,4,[2,24])*.4,pl=(v*4)%1;return .26+g*.75-(pl<.035?.32:0)-.08*hsh(floor(v*4),3,1)}),
 metal:tex((u,v)=>.55+.12*noise(u*3,v*90,2,[3,90])+.22*(fbm(u*5,v*5,8,4,5)-.5)-(fbm(u*8,v*8,3,3,8)>.68?.14:0)),
 concrete:tex((u,v)=>.42+.3*(fbm(u*8,v*8,6,5,8)-.3)+.1*noise(u*90,v*90,2,90)),
 bark:tex((u,v)=>{const a=abs(noise(u*20,v*4,3,[20,4])-.5);return .16+1.1*a+.25*fbm(u*8,v*8,2,3,8)}),
 plain:tex((u,v)=>.6+.1*(fbm(u*8,v*8,4,3,8)-.5))};
/* detail is projected from three sides, so no mesh needs UVs; bump comes from the same texture */
export function surf(name,scale=1,{bump=.035,...o}={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,envMapIntensity:.5,...o});
 m.onBeforeCompile=s=>{s.uniforms.uT={value:T[name]};s.uniforms.uS={value:scale};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vOP;varying vec3 vON;uniform sampler2D uT;uniform float uS;float gH;`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 w=pow(abs(vON),vec3(4.));w/=w.x+w.y+w.z+1e-4;vec3 p=vOP*uS;gH=texture2D(uT,p.zy).r*w.x+texture2D(uT,p.xz).r*w.y+texture2D(uT,p.xy).r*w.z;diffuseColor.rgb*=.25+gH*1.35;}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2);float f=1./(1.+length(fwidth(vOP))*uS*60.);normal=normalize(abs(det)*normal-g*${bump.toFixed(3)}*f);}`)};
 m.customProgramCacheKey=()=>'surf'+bump;return m}

/* ---------- distance shapes and a surface-nets mesher ---------- */
const el=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k=hypot(x/a,y/b,z/c),q=hypot(x/(a*a),y/(b*b),z/(c*c));return q<1e-9?-min(a,b,c):k*(k-1)/q};
const cap=(x,y,z,ax,ay,az,bx,by,bz,r,R=r)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=cl(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz));return hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-mix(r,R,t)};
const sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},sub=(a,b,k)=>-sm(-a,b,k);
function nets(f,[x0,y0,z0,x1,y1,z1],h,paint){const nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,D=new Float32Array(nx*ny*nz),at=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)D[at(i,j,k)]=f(x0+i*h,y0+j*h,z0+k*h);
 const id=new Int32Array(D.length).fill(-1),P=[],Nn=[],I=[],Co=[],L=[];
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const d=[];let neg=0;for(let c=0;c<8;c++){const v=D[at(i+(c&1),j+(c>>1&1),k+(c>>2))];d.push(v);if(v<0)neg++}if(!neg||neg===8)continue;
  let x=0,y=0,z=0,n=0;for(const[a,b]of E)if(d[a]<0!==d[b]<0){const t=d[a]/(d[a]-d[b]);x+=mix(a&1,b&1,t);y+=mix(a>>1&1,b>>1&1,t);z+=mix(a>>2,b>>2,t);n++}
  x=x0+(i+x/n)*h;y=y0+(j+y/n)*h;z=z0+(k+z/n)*h;const e=h*.6;const g=V(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)).normalize();
  id[at(i,j,k)]=P.length/3;P.push(x,y,z);Nn.push(g.x,g.y,g.z);const c=paint(x,y,z,g);Co.push(c[0],c[1],c[2]);L.push(c[3]||0)}
 const quad=(a,b,c,d,fl)=>{if(min(a,b,c,d)<0)return;fl?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=D[at(i,j,k)]<0;
  if(a!==D[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],a);
  if(a!==D[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],a);
  if(a!==D[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],a)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,1));g.setIndex(I);return g}
export const G=(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g=g.index?g.toNonIndexed():g;
 g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)));
 if(col!=null){const c=new THREE.Color(col),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3))}g.deleteAttribute('uv');return g};

/* ---------- gorilla: the Blackout Canyon sculpt, turned to face +z and cut into parts that can come off ---------- */
const un=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export const REST={head:[0,0],torso:[-.17,-.055],belly:[-.41,-.055],up:[-.185,0],fore:[-.6,0]};
/* x: 1 keeps the side, -1 mirrors it */
function load(n,mir=1){const d=SC[n],p=un(d.p,Int16Array),N=un(d.N,Int8Array),c=un(d.c,Uint8Array),k=un(d.m,Uint8Array),I=un(d.i,Uint16Array),P=[],Q=[],Cc=[],L=[];
 for(let i=0;i<d.n;i++){const f=k[i]/255,q=i*3,l=(c[q]*.4+c[q+1]*.4+c[q+2]*.2)/255*1.4;P.push(-mir*p[q]/32767*d.s,p[q+1]/32767*d.s,-p[q+2]/32767*d.s);Q.push(-mir*N[q]/127,N[q+1]/127,-N[q+2]/127);
  const s=[.30,.275,.27];for(let j=0;j<3;j++)Cc.push(mix(l*s[j]*.62,c[q+j]/255*1.4,f));L.push(f)}
 const J=[];for(let i=0;i<I.length;i+=3)mir>0?J.push(I[i],I[i+1],I[i+2]):J.push(I[i+1],I[i],I[i+2]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,1));g.setIndex(J);return g}
/* cut a mesh along a level plane and keep the part above or below */
function clip(g,y0,above){g=g.index?g.toNonIndexed():g;const K=['position','normal','color','aL'],A=K.map(k=>g.attributes[k]),out=K.map(()=>[]),get=i=>A.map(a=>Array.from({length:a.itemSize},(_,k)=>a.array[i*a.itemSize+k])),put=v=>v.forEach((x,k)=>out[k].push(...x)),s=above?1:-1;
 for(let t=0;t<A[0].count;t+=3){const v=[get(t),get(t+1),get(t+2)],poly=[];for(let i=0;i<3;i++){const a=v[i],b=v[(i+1)%3],da=(a[0][1]-y0)*s,db=(b[0][1]-y0)*s;if(da>=0)poly.push(a);if(da>=0!==db>=0){const q=da/(da-db);poly.push(a.map((x,k)=>x.map((e,j)=>mix(e,b[k][j],q))))}}for(let i=2;i<poly.length;i++){put(poly[0]);put(poly[i-1]);put(poly[i])}}
 const o=new THREE.BufferGeometry();K.forEach((k,i)=>o.setAttribute(k,new THREE.Float32BufferAttribute(out[i],A[i].itemSize)));return mergeVertices(o,1e-5)}
const ball=(r,y,sz=1,skin)=>{const g=mergeVertices((()=>{const g=new THREE.IcosahedronGeometry(r,2);g.deleteAttribute('uv');return g})());g.scale(1,1,sz);g.translate(0,y,0);const n=g.attributes.position.count;g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(skin?.045:.8),3));g.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(n).fill(skin?0:1),1));return g};
function eyes(g){const P=[g];for(const s of[-1,1]){const e=new THREE.SphereGeometry(.0225,LITE?10:18,LITE?9:14);e.rotateX(Math.PI/2);const p=e.attributes.position,c=[];for(let i=0;i<p.count;i++){const z=p.getZ(i)/.0225;c.push(...(z>.9?[.002,.002,.002]:z>.7?[.17,.075,.02]:[.15,.12,.10]))}e.setAttribute('color',new THREE.Float32BufferAttribute(c,3));e.deleteAttribute('uv');e.translate(s*.0385,.012,.1);e.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1),1));P.push(e)}return mergeGeometries(P)}
const SH=[.55,1,.3,.78];
function addShells(g){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,L=g.attributes.aL.array,I=g.index.array,nv=L.length,keep=[];for(let i=0;i<I.length;i+=3)if(L[I[i]]+L[I[i+1]]+L[I[i+2]]>1.6)keep.push(I[i],I[i+1],I[i+2]);
 const K=SH.length+1,rep=(a,s)=>{const o=new Float32Array(a.length*K);for(let k=0;k<K;k++)o.set(a,k*a.length);return new THREE.BufferAttribute(o,s)},S=new Float32Array(nv*K),J=[...I];SH.forEach((s,k)=>{S.fill(s,(k+1)*nv,(k+2)*nv);for(const i of keep)J.push(i+(k+1)*nv)});
 const o=new THREE.BufferGeometry();o.setAttribute('position',rep(p,3));o.setAttribute('normal',rep(n,3));o.setAttribute('color',rep(c,3));o.setAttribute('aL',rep(L,1));o.setAttribute('aS',new THREE.BufferAttribute(S,1));o.setIndex(J);return o}
const fin=(g,y=0,z=0)=>{g.translate(0,-y,-z);if(!g.attributes.aS)g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count),1));return g};
function kit(q,sh){const w=g=>sh?addShells(g):g,o={},b=load('body'+q);o.head=fin(w(eyes(load('head'+q))));o.torso=fin(w(clip(b,-.31,true)),...REST.torso);o.belly=fin(w(clip(b,-.31,false)),...REST.belly);
 for(const s of[-1,1]){const a=load('arm'+q,s>0?-1:1);o['up'+s]=fin(w(mergeGeometries([clip(a,-.37,true),ball(.069,-.37)])),...REST.up);o['fore'+s]=fin(w(clip(a,-.37,false)),...REST.fore)}return o}
const HI=kit(LITE?'':'',!LITE),LO=kit('L',false);
/* your own arms: upper arm, forearm and hand apart, so the hand can turn */
export const mine={};for(const s of[-1,1]){const a=load('arm',s>0?-1:1),w=LITE?g=>g:addShells;mine['up'+s]=fin(w(mergeGeometries([clip(a,-.37,true),ball(.069,-.37)])),-.185);mine['farm'+s]=fin(w(mergeGeometries([clip(clip(a,-.37,false),-.765,true),ball(.037,-.755,.8,1)])),-.56);const h=clip(a,-.715,false);h.translate(0,.80,0);h.rotateX(Math.PI/2);h.rotateZ(Math.PI);mine['hand'+s]=fin(h)}
export const COATS=[0x7c7e80,0x6c6f71,0x8d8e8c,0x5c5f61,0x83807a,0x4e5154];
const strands={value:(()=>{const Z=256,c=document.createElement('canvas');c.width=c.height=Z;const x=c.getContext('2d'),r=(()=>{let s=77;return()=>(s=s*16807%2147483647)/2147483647})();x.fillStyle='#808080';x.fillRect(0,0,Z,Z);x.lineCap='round';
 for(let i=0;i<3000;i++){const u=r()*Z,v=r()*Z,l=16+r()*30,b=(r()-.5)*12,g=60+190*r()*(.45+.55*i/3000)|0;x.strokeStyle=`rgba(${g},${g},${g},.85)`;x.lineWidth=.8+r()*1.3;for(const ox of[-Z,0,Z])for(const oy of[-Z,0,Z]){if(u+ox<-20||u+ox>Z+20||v+oy<-50||v+oy>Z+10)continue;x.beginPath();x.moveTo(u+ox,v+oy);x.quadraticCurveTo(u+ox+b*.2,v+oy+l*.6,u+ox+b,v+oy+l);x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t})()};
/* aT is the coat colour and aH how bloody it is, both per gorilla part. Mottled grey coat, wet blood in blotches. */
export const furMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:.5});
furMat.onBeforeCompile=s=>{s.uniforms.strands=strands;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS,aL,aH;attribute vec3 aT;varying float vS,vL,vH;varying vec3 vFP,vT;varying vec2 vSd;').replace('#include <begin_vertex>','vec3 transformed=position;vS=aS;vL=aL;vH=aH;vT=aT;vFP=position;vSd=abs(normal.xz);vSd/=vSd.x+vSd.y+.001;if(aL>0.){float fl=aL*.017;transformed+=normal*fl*aS*.8;transformed.y-=fl*aS*aS*.55;}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vS,vL,vH;varying vec3 vFP,vT;varying vec2 vSd;uniform sampler2D strands;float wet=0.;float hs(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
 .replace('#include <color_fragment>',`#include <color_fragment>
{float fm=clamp(vL,0.,1.);float side=smoothstep(.35,.65,vSd.x);float st=mix(texture2D(strands,vec2(vFP.x,-vFP.y)*5.).r,texture2D(strands,vec2(vFP.z+.37,-vFP.y)*5.).r,side);
if(vS>0.){vec3 q=vFP*vec3(250.,150.,250.);float h=hs(floor(q));float far=smoothstep(.5,1.3,length(fwidth(vFP))*200.);float r=length(fract(q)-.5);if(mix(step(vS,h*.75+.3)*step(r,.82*(1.05-vS*.8)),step(vS,.3),far)<.5)discard;}
if(vL>-.5){vec3 m=vFP*vec3(17.,14.,19.);m+=1.4*sin(m.yzx*1.3+vec3(.7,2.1,4.));float mot=.5+.5*sin(m.x+sin(m.y))*sin(m.z+m.y*.7);
vec3 furC=diffuseColor.rgb*vT*(.38+1.05*st)*mix(.62,1.18,mot)*mix(.8,1.15,vS);vec3 skinC=diffuseColor.rgb*(.75+.5*hs(floor(vFP*430.)))*mix(.85,1.25,mot);diffuseColor.rgb=mix(skinC,furC,fm);
vec3 b=vFP*vec3(23.,21.,25.);b+=1.7*sin(b.yzx*1.31+vec3(.7,2.1,4.));float w=(sin(b.x)+sin(b.y)+sin(b.z)+.55*sin(b.x*3.1+b.y*2.3)+.45*sin(b.z*3.7-b.y*2.9))/4.+(st-.5)*.25;float e=.8-vH*.72;wet=smoothstep(e,e+.09,w)*step(.01,vH);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.006,.006),vec3(.055,.001,.002),smoothstep(e+.05,e+.35,w))*(.6+.6*st),wet*.93);}}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=vL<-.5?.05:mix(mix(.45,.85,clamp(vL,0.,1.)),.22,wet);')};
/* every gorilla in the world is drawn with a handful of calls, however many there are */
export const KINDS=['head','torso','belly','up-1','up1','fore-1','fore1'];
export class Herd{constructor(scene){this.scene=scene;this.sets=[HI,LO].map(k=>Object.fromEntries(KINDS.map(n=>[n,this.make(k[n],n===undefined?1:48)])))}
 make(g,cap){const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const t=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3),h=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);o.setAttribute('aT',t);o.setAttribute('aH',h);const m=new THREE.InstancedMesh(o,furMat,cap);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;this.scene.add(m);return{m,t,h,cap,g,n:0}}
 begin(){for(const s of this.sets)for(const k in s)s[k].n=0}
 put(kind,lod,mat4,tint,hurt){const s=this.sets[lod];let q=s[kind];if(q.n>=q.cap){const o=q;q=s[kind]=this.make(o.g,o.cap*2);q.n=o.n;q.m.instanceMatrix.array.set(o.m.instanceMatrix.array);q.t.array.set(o.t.array);q.h.array.set(o.h.array);this.scene.remove(o.m);o.m.dispose()}
  const i=q.n++;mat4.toArray(q.m.instanceMatrix.array,i*16);q.t.array[i*3]=tint.r;q.t.array[i*3+1]=tint.g;q.t.array[i*3+2]=tint.b;q.h.array[i]=hurt}
 end(){for(const s of this.sets)for(const k in s){const q=s[k];q.m.count=q.n;q.m.visible=q.n>0;if(q.n){q.m.instanceMatrix.needsUpdate=q.t.needsUpdate=q.h.needsUpdate=true}}}}
/* a single part drawn on its own (your arms, menu pictures) */
export function solo(g,tint=0x8e9091){const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const n=g.attributes.position.count,c=new THREE.Color(tint),t=new Float32Array(n*3);for(let i=0;i<n;i++){t[i*3]=c.r;t[i*3+1]=c.g;t[i*3+2]=c.b}o.setAttribute('aT',new THREE.BufferAttribute(t,3));o.setAttribute('aH',new THREE.BufferAttribute(new Float32Array(n),1));const m=new THREE.Mesh(o,furMat);m.castShadow=m.receiveShadow=true;return m}
export const partGeo=HI;
export const setHand=(m,b)=>{m.geometry.attributes.aH.array.fill(b);m.geometry.attributes.aH.needsUpdate=true};

/* ---------- skeleton ---------- */
const BN=(x,y,z,k=1)=>{const n=fbm(x*38+5,y*38+5,z*38+5,3),st=ss(.6,.72,fbm(x*17+9,y*17+3,z*17+1,3));const a=mix(.26,.62,n)*k;return[mix(a,.3*k,st*.6),mix(a*.82,.055,st*.6),mix(a*.55,.035,st*.6)]};
const bp=(x,y,z)=>[...BN(x,y,z),0];
const tint=g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++)c.push(...BN(p.getX(i),p.getY(i),p.getZ(i)));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
const net2=(f,b,h)=>{const g=nets(f,b,h*BS,(x,y,z)=>bp(x,y,z));g.deleteAttribute('aL');return g.toNonIndexed()};
const place=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)));
/* a small long bone between two points, thicker at both ends */
const lb=(a,b,r)=>{const A=V(...a),B=V(...b),l=A.distanceTo(B),g=new THREE.LatheGeometry([[0,0],[1.1,.02],[1.45,.09],[1.15,.2],[.75,.38],[.72,.6],[1.05,.82],[1.35,.92],[.9,1],[0,1]].map(([x,y])=>new THREE.Vector2(x*r,y*l)),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize()));g.translate(A.x,A.y,A.z);return tint(g)};
const tube=(pts,r,n=16)=>tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,6));
export const boneGeo={};
{const skull=net2((x,y,z)=>{const X=abs(x);let d=el(X,y,z,0,.035,-.04,.083,.078,.1);d=sm(d,el(X,y,z,0,.108,-.055,.011,.05,.085),.035);d=sm(d,cap(X,y,z,0,.046,.075,.07,.04,.055,.017,.015),.018);d=sm(d,el(X,y,z,0,-.02,.055,.052,.055,.055),.03);d=sm(d,el(X,y,z,0,-.055,.092,.043,.032,.05),.025);
  d=sm(d,cap(X,y,z,.055,-.02,.075,.09,-.014,.02,.012,.009),.012);d=sm(d,cap(X,y,z,.09,-.014,.02,.078,-.005,-.04,.008,.01),.012);d=sub(d,el(X,y,z,.036,.012,.1,.024,.022,.045),.008);d=sub(d,el(X,y,z,0,-.022,.125,.014,.02,.04),.006);d=sub(d,el(X,y,z,.09,.01,.03,.018,.03,.035),.012);return d},[-.12,-.11,-.16,.12,.18,.16],.0068);
 const jaw=net2((x,y,z)=>{const X=abs(x);let d=cap(X,y,z,.068,-.03,-.022,.062,-.11,-.005,.013,.016);d=sm(d,cap(X,y,z,.062,-.11,-.005,.03,-.118,.1,.014,.014),.014);return sm(d,cap(X,y,z,.03,-.118,.1,0,-.116,.116,.014,.017),.014)},[-.1,-.15,-.06,.1,0,.15],.0066);
 const teeth=[];for(const u of[1,-1])for(let i=-6;i<=6;i++){const a=i/6,X=a*.036,z=.128-a*a*.05,can=abs(i)===2,h=can?(u>0?.034:.024):.013;const g=can?new THREE.ConeGeometry(.0062,h,7):new THREE.CylinderGeometry(.0042,.0034,h,6);if(u>0)g.rotateX(Math.PI);teeth.push(G(g,abs(i)>4?0xcbb98e:0xe2d6b4,X,u>0?-.083-(can?.008:0):-.103+(can?.004:0),z-(u<0?.007:0)))}
 boneGeo.head=mergeGeometries([skull,jaw,...teeth,...[0,1].map(i=>place(tint(new THREE.CylinderGeometry(.022,.024,.022,10)),0,-.095-i*.03,-.045))]);
 const t=[];for(let i=3;i<14;i++){const y=-.17+i*.0285,z=-.085+.02*sin(i*.35),w=mix(.029,.02,i/14);t.push(place(tint(new THREE.CylinderGeometry(w,w*1.08,.02,10)),0,y,z,0,0,0,1,1,.85),place(tint(new THREE.CylinderGeometry(w*.82,w*.82,.0285,8)),0,y,z,0,0,0,1,1,.85),place(tint(new THREE.ConeGeometry(.009,.05,5)),0,y-.008,z-.04,-2,0,0),place(tint(new THREE.CapsuleGeometry(.0055,.062,2,5)),0,y,z-.018,0,0,Math.PI/2))}
 for(let i=0;i<10;i++){const y=.2-i*.027,w=[.07,.1,.122,.135,.142,.145,.144,.14,.132,.118][i],dz=[.07,.09,.105,.115,.12,.122,.118,.1,.07,.03][i];for(const s of[-1,1])t.push(tube(i<7?[[s*.018,y,-.09],[s*w*.6,y+.008,-.118],[s*w,y-.018,-.055],[s*w*.97,y-.045,.02],[s*w*.62,y-.052,dz*.86],[s*.02,y-.034+i*.004,dz]]:[[s*.018,y,-.09],[s*w*.6,y+.004,-.116],[s*w,y-.025,-.05],[s*w*.95,y-.05,.02],[s*w*.7,y-.062,dz*.8]],.0072-.0002*i))}
 t.push(net2((x,y,z)=>{const c=.075+(.2-y)*.18;return max(el(x,y,z,0,.09,c,.021+.012*ss(.15,.19,y),.115,.03),abs(z-c)-.007)},[-.045,-.04,.05,.045,.22,.14],.0068));
 for(const s of[-1,1]){t.push(tube([[s*.02,.2,.075],[s*.08,.215,.06],[s*.14,.2,.02],[s*.19,.2,-.02]],.0092,12));
  t.push(net2((x,y,z)=>{const X=x*s,q=z+.128-(X-.1)*.45;let d=max(abs(q)-.005,-y+.02+(X>.1?(X-.1)*1.6:0),y-.17-(X-.06)*.3,.055-X,X-.165);d=sm(d,cap(X,y,z,.065,.15,-.145,.175,.185,-.075,.008),.01);return sm(d,el(X,y,z,.17,.165,-.075,.014,.02,.014),.012)},s>0?[.03,-.01,-.18,.2,.22,-.04]:[-.2,-.01,-.18,-.03,.22,-.04],.0068))}
 const pv=[net2((x,y,z)=>{const X=abs(x);const a=(y+.2)*1.1,c=.065+a*.55;let d=max(abs(hypot(X-0,(z+.0)*1.05)-(.085+(y+.2)*.45))-.0065,y+.115-(z<0?.02:-.03)-X*.12,-.235-y,z-.045);d=sm(d,cap(X,y,z,.075,-.225,.0,.012,-.23,.06,.012,.011),.012);d=sm(d,el(X,y,z,.072,-.25,-.02,.018,.028,.018),.012);d=sub(d,el(X,y,z,.045,-.232,.02,.018,.016,.05),.004);return sm(d,el(X,y,z,0,-.19,-.085,.034,.06,.016),.012)},[-.17,-.29,-.14,.17,-.05,.09],.0072)];for(let i=0;i<4;i++){const y=-.165+i*.034;pv.push(place(tint(new THREE.CylinderGeometry(.028,.031,.022,10)),0,y,-.075,0,0,0,1,1,.85),place(tint(new THREE.ConeGeometry(.009,.05,5)),0,y-.008,-.115,-2,0,0))}
 boneGeo.torso=place(mergeGeometries(t),0,-.066,.015,0,0,0,1.12,1.0,.92);boneGeo.belly=place(mergeGeometries(pv),0,.12,.03,0,0,0,.82,.8,.82);
 boneGeo.up=net2((x,y,z)=>{let d=cap(x,y,z,0,.13,0,.002,-.13,.004,.0155,.013);d=sm(d,el(x,y,z,-.013,.145,0,.029,.028,.028),.02);d=sm(d,el(x,y,z,.02,.135,.005,.015,.022,.017),.014);d=sm(d,cap(x,y,z,-.03,-.147,0,.03,-.147,0,.0145,.017),.022);return d},[-.06,-.19,-.05,.06,.19,.05],.0068);
 const f=[lb([-.017,.185,-.006],[-.02,-.075,0],.0118),lb([.02,.165,.006],[.02,-.075,0],.0105),place(tint(new THREE.SphereGeometry(.02,10,8)),-.017,.185,-.01)];
 for(let i=0;i<7;i++)f.push(place(tint(new THREE.IcosahedronGeometry(.0115,1)),(i%4-1.5)*.0165+(i>3?.008:0),-.088-(i>3?.0165:0),0));
 for(let i=0;i<4;i++){const q=(i-1.5)*.0255,l=[.9,1.04,1,.82][i];f.push(lb([q*.75,-.11,0],[q,-.148,0],.0058),lb([q,-.15,0],[q*1.08,-.13-.05*l,.005],.0053),lb([q*1.08,-.132-.05*l,.006],[q*1.1,-.13-.08*l,.02],.0046),lb([q*1.1,-.132-.08*l,.021],[q*1.1,-.13-.1*l,.036],.0038))}
 f.push(lb([.022,-.092,.003],[.05,-.108,.012],.0058),lb([.051,-.109,.013],[.064,-.128,.024],.005),lb([.064,-.129,.025],[.068,-.147,.036],.004));boneGeo.fore=mergeGeometries(f);
 boneGeo.up.scale(1.1,1.13,1.1);{const p=boneGeo.fore.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*1.08,-.14+(y+.08)*(y>-.08?1.36:1.08),p.getZ(i))}boneGeo.fore.computeVertexNormals()}boneGeo.head.scale(1.1,1.02,1.08);boneGeo.head.translate(0,-.005,.0)}
export const vertebra=mergeGeometries([place(tint(new THREE.CylinderGeometry(.017,.019,.024,9)),0,0,0),place(tint(new THREE.ConeGeometry(.007,.036,5)),0,-.004,-.03,-1.9),place(tint(new THREE.CapsuleGeometry(.0045,.042,2,5)),0,0,-.012,0,0,Math.PI/2),place(G(new THREE.CylinderGeometry(.0145,.0145,.012,8),0x5a1512),0,-.017,0)]);
export const boneMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,envMapIntensity:.6,side:THREE.DoubleSide});

/* ---------- blood ---------- */
export const splatTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),r=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();x.fillStyle='#fff';const blob=(X,Y,R)=>{x.beginPath();x.arc(X,Y,R,0,7);x.fill()};
 for(let i=0;i<9;i++){const a=r()*6.28,d=r()*14;blob(64+cos(a)*d,64+sin(a)*d,10+r()*12)}for(let i=0;i<16;i++){const a=r()*6.28,d=26+r()*30,R=1+r()*4.5;blob(64+cos(a)*d,64+sin(a)*d,R);x.lineWidth=R*.8;x.strokeStyle='#fff';if(i%2){x.beginPath();x.moveTo(64,64);x.lineTo(64+cos(a)*d*.8,64+sin(a)*d*.8);x.stroke()}}
 return new THREE.CanvasTexture(c)})();
export const printTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle=x.fillStyle='#fff';x.lineCap='round';x.beginPath();x.ellipse(64,84,21,24,0,0,7);x.fill();for(const[a,b,e,f,w]of[[48,66,38,30,11],[58,62,55,18,12],[70,62,73,19,12],[80,68,90,32,10],[84,92,106,72,12]]){x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(e,f);x.stroke()}x.globalCompositeOperation='destination-out';let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<90;i++){x.globalAlpha=r()*.8;x.beginPath();x.arc(r()*128,r()*128,r()*4,0,7);x.fill()}x.globalAlpha=1;x.globalCompositeOperation='destination-over';x.fillStyle='#000';x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
export const bloodMat=new THREE.MeshStandardMaterial({color:0x780303,roughness:.16,envMapIntensity:.5});
export const splatMat=new THREE.MeshStandardMaterial({color:0x5e0202,roughness:.22,envMapIntensity:.35,alphaMap:splatTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
export const capGeo=mergeGeometries([place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,0,0,0,1,.16,1),place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,Math.PI,0,0,1,.16,1)]);
export const capMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,envMapIntensity:.8});
export const printMat=splatMat.clone();printMat.alphaMap=printTex;
