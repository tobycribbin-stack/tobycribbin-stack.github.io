// Gorilla, skeleton, materials and textures for Bonehead Sandbox. Everything is generated here, no image or model files.
import * as THREE from 'three';
import SC from './sculpt.js';
import MC from './mon.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{hypot,abs,min,max,exp,floor,sin,cos,PI}=Math;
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
 /* skip whole blocks that are far from the surface */
 for(let K=0;K<nz;K+=4)for(let J=0;J<ny;J+=4)for(let I=0;I<nx;I+=4){const v=f(x0+(I+1.5)*h,y0+(J+1.5)*h,z0+(K+1.5)*h),skip=abs(v)>2.7*h*1.5+.018;for(let k=K;k<min(nz,K+4);k++)for(let j=J;j<min(ny,J+4);j++)for(let i=I;i<min(nx,I+4);i++)D[at(i,j,k)]=skip?v:f(x0+i*h,y0+j*h,z0+k*h)}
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
/* aF = which finger a corner belongs to (1 index, 2 the others, 3 thumb), how far along it is, and its depth: enough for the shader to curl it */
function load(n,mir=1,mon){const d=(mon?MC:SC)[n],Fi=[],hand=/arm/.test(n),p=un(d.p,Int16Array),N=un(d.N,Int8Array),c=un(d.c,Uint8Array),k=un(d.m,Uint8Array),I=un(d.i,Uint16Array),P=[],Q=[],Cc=[],L=[];
 for(let i=0;i<d.n;i++){const f=k[i]/255,q=i*3,l=(c[q]*.4+c[q+1]*.4+c[q+2]*.2)/255*1.4;P.push(-mir*p[q]/32767*d.s,p[q+1]/32767*d.s,-p[q+2]/32767*d.s);Q.push(-mir*N[q]/127,N[q+1]/127,-N[q+2]/127);
  const px=p[q]/32767*d.s,py=p[q+1]/32767*d.s,pz=-p[q+2]/32767*d.s;let ft=[0,0,0];if(hand){const K=mon?-.865:-.845;if(px<(mon?-.052:-.045)&&py<K+.09&&py>K-.03)ft=[3,ss(-.04,-.085,px),mir];else if(py<K)ft=[px<-.026?1:2,K-py,pz]}Fi.push(...ft);
  const s=[.30,.275,.27];if(mon)for(let j=0;j<3;j++)Cc.push(c[q+j]/255*1.4*mon[j]);else for(let j=0;j<3;j++)Cc.push(mix(l*s[j]*.62,c[q+j]/255*1.4,f));L.push(mon?0:f)}
 const J=[];for(let i=0;i<I.length;i+=3)mir>0?J.push(I[i],I[i+1],I[i+2]):J.push(I[i+1],I[i],I[i+2]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,1));g.setAttribute('aF',new THREE.Float32BufferAttribute(Fi,3));g.setIndex(J);return g}
const withF=g=>{if(!g.attributes.aF)g.setAttribute('aF',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3));return g},join=a=>mergeGeometries(a.map(withF));
/* cut a mesh along a level plane and keep the part above or below */
function clip(g,y0,above,open){withF(g);const K=['position','normal','color','aL','aF'],S=[3,3,3,1,3],A=K.map(k=>g.attributes[k].array),I=g.index.array,P=A[0],o=[[],[],[],[],[]],rim=[],map=new Int32Array(P.length/3).fill(-1),J=[],cut=new Map(),s=above?1:-1;let n=0;
 const keep=i=>{if(map[i]<0){map[i]=n++;for(let k=0;k<5;k++)for(let c=0;c<S[k];c++)o[k].push(A[k][i*S[k]+c])}return map[i]},side=i=>(P[i*3+1]-y0)*s,
 mid=(a,b)=>{const key=a<b?a*1e6+b:b*1e6+a;let v=cut.get(key);if(v===undefined){const t=side(a)/(side(a)-side(b));v=n++;for(let k=0;k<5;k++)for(let c=0;c<S[k];c++)o[k].push(k===4?0:mix(A[k][a*S[k]+c],A[k][b*S[k]+c],t));cut.set(key,v)}return v};
 for(let t=0;t<I.length;t+=3){const q=[],ed=[];for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3],x=side(a)>=0;if(x)q.push(keep(a));if(x!==side(b)>=0){const v=mid(a,b);q.push(v);ed.push(v)}}if(ed.length===2)rim.push(side(I[t])>=0&&side(I[t+2])<0||side(I[t+1])>=0&&side(I[t])<0||side(I[t+2])>=0&&side(I[t+1])<0?ed:ed.reverse());for(let i=2;i<q.length;i++)J.push(q[0],q[i-1],q[i])}
 if(!open&&rim.length){let cx=0,cy=0,cz=0,k=0;for(const e of rim)for(const v of e){cx+=o[0][v*3];cy+=o[0][v*3+1];cz+=o[0][v*3+2];k++}cx/=k;cy/=k;cz/=k;const add=(x,y,z,v)=>{o[0].push(x,y,z);o[1].push(0,-s,0);const w=o[3][v]>.3;o[2].push(...(w?[.7,.7,.7]:[o[2][v*3],o[2][v*3+1],o[2][v*3+2]]));o[3].push(w?.4:0);o[4].push(0,0,0);return n++},P0=o[0];
  for(const[a,b]of rim){const A1=add(P0[a*3],P0[a*3+1],P0[a*3+2],a),B1=add(P0[b*3],P0[b*3+1],P0[b*3+2],b),C1=add(cx,cy,cz,a);const ax=P0[A1*3]-cx,az=P0[A1*3+2]-cz,bx=P0[B1*3]-cx,bz=P0[B1*3+2]-cz;(az*bx-ax*bz)*-s>0?J.push(C1,A1,B1):J.push(C1,B1,A1)}}
 const r=new THREE.BufferGeometry();K.forEach((k,i)=>r.setAttribute(k,new THREE.Float32BufferAttribute(o[i],S[i])));r.setIndex(J);return r}
/* a rounded end that sits inside the neighbouring part, so a bent joint never opens up */
const dome=(rx,ry,rz,y,z=0)=>{const g=ball(1,0);g.scale(rx,ry,rz);g.translate(0,y,z);return g};
const ball=(r,y,sz=1,skin)=>{const g=mergeVertices((()=>{const g=new THREE.IcosahedronGeometry(r,2);g.deleteAttribute('uv');return g})());g.scale(1,1,sz);g.translate(0,y,0);const n=g.attributes.position.count;g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(skin?.045:.8),3));g.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(n).fill(skin?0:1),1));return g};
function eyes(g){const P=[g];for(const s of[-1,1]){const e=new THREE.SphereGeometry(.0225,LITE?10:18,LITE?9:14);e.rotateX(Math.PI/2);const p=e.attributes.position,c=[];for(let i=0;i<p.count;i++){const z=p.getZ(i)/.0225;c.push(...(z>.9?[.002,.002,.002]:z>.7?[.17,.075,.02]:[.15,.12,.10]))}e.setAttribute('color',new THREE.Float32BufferAttribute(c,3));e.deleteAttribute('uv');e.translate(s*.0385,.012,.1);e.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1),1));P.push(e)}return join(P)}
const SH=[.55,1,.3,.78];
function addShells(g){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,L=g.attributes.aL.array,Fg=withF(g).attributes.aF.array,I=g.index.array,nv=L.length,keep=[];for(let i=0;i<I.length;i+=3)if(L[I[i]]+L[I[i+1]]+L[I[i+2]]>1.6)keep.push(I[i],I[i+1],I[i+2]);
 const K=SH.length+1,rep=(a,s)=>{const o=new Float32Array(a.length*K);for(let k=0;k<K;k++)o.set(a,k*a.length);return new THREE.BufferAttribute(o,s)},S=new Float32Array(nv*K),J=[...I];SH.forEach((s,k)=>{S.fill(s,(k+1)*nv,(k+2)*nv);for(const i of keep)J.push(i+(k+1)*nv)});
 const o=new THREE.BufferGeometry();o.setAttribute('position',rep(p,3));o.setAttribute('normal',rep(n,3));o.setAttribute('color',rep(c,3));o.setAttribute('aL',rep(L,1));o.setAttribute('aF',rep(Fg,3));o.setAttribute('aS',new THREE.BufferAttribute(S,1));o.setIndex(J);return o}
const fin=(g,y=0,z=0)=>{withF(g);g.translate(0,-y,-z);if(!g.attributes.aS)g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count),1));return g};
const faced=g=>{const f=g.attributes.aF.array;for(let i=0;i<f.length;i+=3)f[i]=4;return g};
function kit(q,sh){const w=g=>sh?addShells(g):g,o={},b=load('body'+q);o.head=faced(fin(w(eyes(load('head'+q)))));o.torso=fin(w(clip(b,-.31,true)),...REST.torso);o.belly=fin(w(join([clip(b,-.31,false),dome(.15,.075,.105,-.315,-.055)])),...REST.belly);
 for(const s of[-1,1]){const a=load('arm'+q,s>0?-1:1);o['up'+s]=fin(w(join([clip(a,-.37,true),ball(.07,-.37)])),...REST.up);o['fore'+s]=fin(w(join([clip(a,-.37,false),ball(.066,-.37)])),...REST.fore)}return o}
const HI=kit(LITE?'':'',!LITE),LO=kit('L',false);
/* your own arms: upper arm, forearm and hand apart, so the hand can turn */
export const mine={};for(const s of[-1,1]){const a=load('arm',s>0?-1:1),w=LITE?g=>g:addShells;mine['up'+s]=fin(w(join([clip(a,-.37,true),ball(.07,-.37)])),-.185);mine['farm'+s]=fin(w(join([(g=>{g.attributes.aF.array.fill(0);return g})(clip(clip(a,-.37,false),-.765,true)),ball(.066,-.37),ball(.037,-.755,.8,1)])),-.56);mine['hand'+s]=fin(clip(a,-.715,false,true),-.80)}
export const COATS=[0x7c7e80,0x6c6f71,0x8d8e8c,0x5c5f61,0x83807a,0x4e5154];
const strands={value:(()=>{const Z=256,c=document.createElement('canvas');c.width=c.height=Z;const x=c.getContext('2d'),r=(()=>{let s=77;return()=>(s=s*16807%2147483647)/2147483647})();x.fillStyle='#808080';x.fillRect(0,0,Z,Z);x.lineCap='round';
 for(let i=0;i<3000;i++){const u=r()*Z,v=r()*Z,l=16+r()*30,b=(r()-.5)*12,g=60+190*r()*(.45+.55*i/3000)|0;x.strokeStyle=`rgba(${g},${g},${g},.85)`;x.lineWidth=.8+r()*1.3;for(const ox of[-Z,0,Z])for(const oy of[-Z,0,Z]){if(u+ox<-20||u+ox>Z+20||v+oy<-50||v+oy>Z+10)continue;x.beginPath();x.moveTo(u+ox,v+oy);x.quadraticCurveTo(u+ox+b*.2,v+oy+l*.6,u+ox+b,v+oy+l);x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t})()};
/* aT is the coat colour and aH how bloody it is, both per gorilla part. Mottled grey coat, wet blood in blotches. */
export function makeFur(){const furMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:.5,side:THREE.DoubleSide,shadowSide:THREE.FrontSide}),own=furMat.userData={uG:{value:new THREE.Vector3()},uP:{value:new THREE.Color(1,1,1)}};
furMat.onBeforeCompile=s=>{s.uniforms.strands=strands;s.uniforms.uG=own.uG;s.uniforms.uP=own.uP;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS,aL,aH,aG;attribute vec3 aT,aF;uniform vec3 uG;varying float vS,vL,vH;varying vec3 vFP,vT;varying vec2 vSd;varying vec4 vFc;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec3 bent=position;vFc=vec4(0.);
/* faces: jaw, lips and brows move; the lids are drawn on the eyes */
if(aF.x>3.5){if(aG>.5){float q=floor(aG+.5),lid=floor(q/1e4);q-=lid*1e4;float md=floor(q/100.),mo=(q-md*100.)/99.;lid/=99.;md=md/49.-1.;vFc=vec4(lid,md,mo,0.);
if(aL>-.5){float x=abs(position.x),y=position.y,fr=smoothstep(.03,.085,position.z),lip=-.083-x*x*2.2*(1.+md),w=smoothstep(lip+.003,lip-.010,y)*fr;
bent.y-=w*mo*.036*(1.-smoothstep(.035,.115,x));bent.z-=w*mo*.012;vFc.w=w*(1.-smoothstep(.03,.062,x));
float nl=fr*(1.-smoothstep(.0,.03,abs(y-lip)));bent.y-=nl*md*.011*smoothstep(.015,.05,x);
float br=smoothstep(.02,.042,y)*(1.-smoothstep(.066,.1,y))*fr;bent.y+=br*md*(.013-.32*x);bent.z+=br*abs(md)*.004;}}}
else if(aF.x>.5){vec3 G=clamp(vec3(aG)+uG,0.,1.15);if(aF.x<2.5){float c=aF.x<1.5?G.x:G.y,k=c*31.+.01,a=k*aF.y,n=aF.z,C=cos(a),S=sin(a);bent.y=position.y+aF.y-S/k-n*S;bent.z=position.z-n-(1.-C)/k+n*C;objectNormal=vec3(normal.x,normal.y*C-normal.z*S,normal.y*S+normal.z*C);}else{bent.x+=aF.z*G.z*aF.y*.034;bent.z-=G.z*aF.y*.028;bent.y-=G.z*aF.y*.006;}}`)
 .replace('#include <begin_vertex>','vec3 transformed=bent;vS=aS;vL=aL;vH=aH;vT=aT;vFP=position;vSd=abs(normal.xz);vSd/=vSd.x+vSd.y+.001;if(aL>0.){float fl=aL*.017;transformed+=objectNormal*fl*aS*.8;transformed.y-=fl*aS*aS*.55;}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vS,vL,vH;varying vec3 vFP,vT;varying vec2 vSd;varying vec4 vFc;float lidOn=0.;uniform sampler2D strands;uniform vec3 uP;float wet=0.;float hs(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
 .replace('#include <color_fragment>',`#include <color_fragment>
{float fm=smoothstep(.02,.2,vL);float side=smoothstep(.35,.65,vSd.x);float st=mix(texture2D(strands,vec2(vFP.x,-vFP.y)*5.).r,texture2D(strands,vec2(vFP.z+.37,-vFP.y)*5.).r,side);
if(vS>0.){vec3 q=vFP*vec3(250.,150.,250.);float h=hs(floor(q));float far=smoothstep(.5,1.3,length(fwidth(vFP))*200.);float r=length(fract(q)-.5);if(mix(step(vS,h*.75+.3)*step(r,.82*(1.05-vS*.8)),step(vS,.3),far)<.5)discard;}
if(vL<-.5&&vL>-1.5&&vFc.x+vFc.z+abs(vFc.y)>0.){float ey=(vFP.y-.012)/.0235,ex=clamp((abs(vFP.x)-.04)*42.,-1.,1.),lim=.72-1.75*vFc.x-vFc.y*ex*.42-max(-vFc.y,0.)*.12;float lo=-.86+max(vFc.x-.3,0.)*.9;if(ey>lim||ey<lo){lidOn=1.;float ed=min(abs(ey-lim),abs(ey-lo));diffuseColor.rgb=vec3(.062,.052,.048)*(.55+.45*smoothstep(0.,.22,ed));}}
if(vL>-.5){vec3 m=vFP*vec3(17.,14.,19.);m+=1.4*sin(m.yzx*1.3+vec3(.7,2.1,4.));float mot=.5+.5*sin(m.x+sin(m.y))*sin(m.z+m.y*.7);
vec3 furC=diffuseColor.rgb*vT*(.38+1.05*st)*mix(.62,1.18,mot)*mix(.8,1.15,vS);vec3 skinC=min(diffuseColor.rgb,vec3(.7))*(1.-.93*smoothstep(0.,.05,vL))*(.75+.5*hs(floor(vFP*430.)))*mix(.85,1.25,mot);diffuseColor.rgb=mix(skinC,furC,fm)*uP;
vec3 b=vFP*vec3(23.,21.,25.);b+=1.7*sin(b.yzx*1.31+vec3(.7,2.1,4.));float w=(sin(b.x)+sin(b.y)+sin(b.z)+.55*sin(b.x*3.1+b.y*2.3)+.45*sin(b.z*3.7-b.y*2.9))/4.+(st-.5)*.25;float e=.8-vH*.72;wet=smoothstep(e,e+.09,w)*step(.01,vH);
if(vFc.z>.06&&vFc.w>.1&&vFc.w<.93){float dk=smoothstep(.06,.2,vFc.z);vec3 mc=vFc.w<.34&&vFc.z>.25&&abs(vFP.x)<.036?vec3(.52,.47,.36)*(.55+.45*smoothstep(.0,.25,abs(fract(vFP.x*95.)-.5))):mix(vec3(.028,.004,.005),vec3(.14,.03,.03),smoothstep(.6,.9,vFc.w));diffuseColor.rgb=mix(diffuseColor.rgb,mc,dk);}
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.006,.006),vec3(.055,.001,.002),smoothstep(e+.05,e+.35,w))*(.6+.6*st),wet*.93);}}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=lidOn>.5?.6:vL<-.5?.05:mix(mix(.45,.85,clamp(vL,0.,1.)),.22,wet);').replace('#include <opaque_fragment>','if(vL<-1.5)outgoingLight=diffuseColor.rgb*2.2;\n#include <opaque_fragment>')};furMat.customProgramCacheKey=()=>'fur4';return furMat}
export const furMat=makeFur();
/* every gorilla in the world is drawn with a handful of calls, however many there are */
export const KINDS=['head','torso','belly','up-1','up1','fore-1','fore1'];
export class Herd{constructor(scene){this.scene=scene;this.sets={}}
 make(g,cap){const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const t=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3),h=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);const cu=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);o.setAttribute('aG',cu);o.setAttribute('aT',t);o.setAttribute('aH',h);const m=new THREE.InstancedMesh(o,furMat,cap);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;this.scene.add(m);return{m,t,h,cu,cap,g,n:0}}
 begin(){for(const k in this.sets)this.sets[k].n=0}
 put(type,kind,lod,mat4,tint,hurt,curl=0){const s=this.sets,K=KITS[type];if(K[0]===K[1])lod=1;kind=type+lod+kind;let q=s[kind]||(s[kind]=this.make(K[lod][kind.slice(type.length+1)],24));if(q.n>=q.cap){const o=q;q=s[kind]=this.make(o.g,o.cap*2);q.n=o.n;q.m.instanceMatrix.array.set(o.m.instanceMatrix.array);q.t.array.set(o.t.array);q.h.array.set(o.h.array);q.cu.array.set(o.cu.array);this.scene.remove(o.m);o.m.dispose()}
  const i=q.n++;mat4.toArray(q.m.instanceMatrix.array,i*16);q.t.array[i*3]=tint.r;q.t.array[i*3+1]=tint.g;q.t.array[i*3+2]=tint.b;q.h.array[i]=hurt;q.cu.array[i]=curl}
 end(){for(const k in this.sets){const q=this.sets[k];q.m.count=q.n;q.m.visible=q.n>0;if(q.n){q.m.instanceMatrix.needsUpdate=q.t.needsUpdate=q.h.needsUpdate=q.cu.needsUpdate=true}}}}
/* a single part drawn on its own (your arms, menu pictures) */
export function solo(g,tint=0x8e9091,mt=furMat){const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const n=g.attributes.position.count,c=new THREE.Color(tint),t=new Float32Array(n*3);for(let i=0;i<n;i++){t[i*3]=c.r;t[i*3+1]=c.g;t[i*3+2]=c.b}o.setAttribute('aT',new THREE.BufferAttribute(t,3));o.setAttribute('aH',new THREE.BufferAttribute(new Float32Array(n),1));o.setAttribute('aG',new THREE.BufferAttribute(new Float32Array(n),1));const m=new THREE.Mesh(o,mt);m.castShadow=m.receiveShadow=true;return m}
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
export const splatTex=(()=>{const c=document.createElement('canvas');c.width=c.height=384;const x=c.getContext('2d');x.scale(3,3);const c0=x,r=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();x.fillStyle='#fff';const blob=(X,Y,R)=>{x.beginPath();x.arc(X,Y,R,0,7);x.fill()};
 for(let i=0;i<9;i++){const a=r()*6.28,d=r()*14;blob(64+cos(a)*d,64+sin(a)*d,10+r()*12)}for(let i=0;i<16;i++){const a=r()*6.28,d=26+r()*30,R=1+r()*4.5;blob(64+cos(a)*d,64+sin(a)*d,R);x.lineWidth=R*.8;x.strokeStyle='#fff';if(i%2){x.beginPath();x.moveTo(64,64);x.lineTo(64+cos(a)*d*.8,64+sin(a)*d*.8);x.stroke()}}
 return new THREE.CanvasTexture(c)})();
export const printTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle=x.fillStyle='#fff';x.lineCap='round';x.beginPath();x.ellipse(64,84,21,24,0,0,7);x.fill();for(const[a,b,e,f,w]of[[48,66,38,30,11],[58,62,55,18,12],[70,62,73,19,12],[80,68,90,32,10],[84,92,106,72,12]]){x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(e,f);x.stroke()}x.globalCompositeOperation='destination-out';let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<90;i++){x.globalAlpha=r()*.8;x.beginPath();x.arc(r()*128,r()*128,r()*4,0,7);x.fill()}x.globalAlpha=1;x.globalCompositeOperation='destination-over';x.fillStyle='#000';x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
export const bloodMat=new THREE.MeshStandardMaterial({color:0x5a0203,roughness:.13,envMapIntensity:.5});
export const splatMat=new THREE.MeshStandardMaterial({color:0x360100,roughness:.24,envMapIntensity:.12,alphaMap:splatTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
export const strandMat=new THREE.MeshStandardMaterial({color:0x3a0103,roughness:.22,envMapIntensity:.45});
export const capGeo=mergeGeometries([place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,0,0,0,1,.16,1),place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,Math.PI,0,0,1,.16,1)]);
export const capMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,envMapIntensity:.8});
export const printMat=splatMat.clone();printMat.alphaMap=printTex;

/* ---------- more kinds of gorilla, each with its own sculpted head, body and arms ----------
   They share one skeleton layout: head centre at 0, shoulders 0.19 below, elbow 0.37 down the arm. */
const headF=o=>(x,y,z)=>{const X=abs(x),w=o.w||1;let d=el(X,y,z,0,.035,-.02,.118*w,.115*(o.dome||1),.125);
 if(o.crest)d=sm(d,el(X,y,z,0,.13,-.05,.05,.03+.055*o.crest,.095),.06);
 d=sm(d,cap(X,y,z,0,.052,.105,.07*w,.046,.075,.022*o.brow,.018*o.brow),.03);
 d=sm(d,el(X,y,z,0,-.055,.085+.03*o.muz,.068*w,.05+.008*o.muz,.05+.034*o.muz),.04);d=sm(d,el(X,y,z,0,-.1,.05+.015*o.muz,.068*w,.042,.075),.035);
 if(o.pads)d=sm(d,el(X,y,z,.115,-.02,.05,.055,.1,.022),.03);
 if(o.beard)d=sm(d,el(X,y,z,0,-.165,.06,.055,.1*o.beard,.04),.04);
 d=sub(d,el(X,y,z,.041*(o.eg||1),.014,.128,.027,.02*(o.es||1),.03),.016);
 const nz=.118+.052*o.muz;d=sm(d,el(X,y,z,.025*o.nose,-.02,nz,.027*o.nose,.019*o.nose,.02),.014);d=sm(d,el(X,y,z,0,.0,nz-.02,.016,.03,.02),.02);d=sub(d,el(X,y,z,.022*o.nose,-.024,nz+.022,.010,.009,.014),.005);
 d=sm(d,el(X,y,z,.128*w,.01,-.012,.012,.032*o.ear,.024*o.ear),.012);d=sm(d,el(X,y,z,0,-.1,-.045,.09,.09,.08),.06);
 if(z>.03){d+=.0075*exp(-(((y+.082+X*X*1.4)/.0055)**2))*ss(.05,.09,z)*(1-ss(.07,.085,X));if(o.ridge)d-=.006*ss(.2,.8,.5+.5*sin(X*330))*ss(.012,.03,X)*(1-ss(.045,.06,X))*ss(-.06,-.03,y)*(1-ss(.0,.02,y))*ss(.08,.12,z)}
 if(o.jaw&&z>.02)d=sub(d,el(X,y,z,0,-.092,.15,.05,.018,.07),.008);
 if(o.shag&&!(z>.06&&X<.09&&y<.07))d-=.016*o.shag*noise(x*42+9,y*9+9,z*42+9);
 if(o.hole)d=sub(d,el(x,y,z,.075,.075,.04,.035,.04,.05),.006);return max(d,-.16-(o.beard?.12*ss(.0,.04,z):0)-y)};
const bodyF=o=>(x,y,z)=>{const X=abs(x);z+=.055;let d=el(X,y,z,0,-.165,0,.205*o.w,.15,.14*o.d);d=sm(d,el(X,y,z,0,-.33,.02+.03*o.belly,.15*o.w*(1+.12*o.belly),.17,.125*(1+.25*o.belly)),.08);d=sm(d,el(X,y,z,0,-.08,-.03,.13*o.w,.075,.09),.07);
 d=sm(d,el(X,y,z,.08*o.w,-.14,.095*o.d,.085,.065,.045),.035);d=sm(d,el(X,y,z,.175*o.w,-.16,0,.075,.08,.08),.06);if(o.shag)d-=.02*o.shag*noise(x*34+9,y*8+9,z*34+9);
 if(o.rot){d=max(d,-(d+.013));d=sub(d,el(x,y,z,.105,-.2,.12,.085,.085,.1),.006);d=sub(d,el(x,y,z,-.06,-.36,.13,.06,.055,.08),.006);d=sub(d,el(x,y,z,-.12,-.17,-.12,.055,.07,.07),.006)}return d};
const armF=o=>(x,y,z)=>{const t=o.t;let d=cap(x,y,z,0,-.01,0,0,-.35,0,.084*t,.062*t);d=sm(d,el(x,y,z,0,-.02,0,.09*t,.085,.088*t),.04);d=sm(d,el(x,y,z,0,-.17,.014,.07*t,.11,.068*t),.04);d=sm(d,cap(x,y,z,0,-.37,0,0,-.72,0,.064*t,.04),.03);d=sm(d,el(x,y,z,0,-.5,0,.07*t,.12,.064*t),.04);if(o.shag&&y>-.73)d-=.018*o.shag*noise(x*40+9,y*7+9,z*40+9);
 if(o.rot){d=sub(d,el(x,y,z,.05,-.2,.05,.035,.085,.06),.006);d=sub(d,el(x,y,z,-.045,-.56,.04,.03,.075,.05),.006)}
 if(y<-.6){const Y=y+.70,z0=z;z=-z0;let h=cap(x,Y,z,0,-.02,0,0,-.09,0,.036,.034);h=sm(h,el(x,Y,z,0,-.115,0,.052,.05,.027),.03);for(let i=0;i<4;i++){const q=(i-1.5)*.0255,l=[.9,1.04,1,.82][i];let e=cap(x,Y,z,q,-.13,-.002,q*1.08,-.13-.046*l,.004,.0155,.0145);e=sm(e,cap(x,Y,z,q*1.08,-.13-.046*l,.004,q*1.1,-.13-.09*l,.022,.0142,.0125),.006);h=sm(h,e,.008)}h=sm(h,cap(x,Y,z,.038,-.085,.005,.066,-.135,.03,.0165,.0135),.018);z=z0;d=sm(d,h,.02)}return d};
/* colours: fur is brightness (tinted by the coat), skin is its own colour; the 4th number is how furry */
const blot=(x,y,z,s=16)=>fbm(x*s+3,y*s+7,z*s+5,3);
function paints(o){const sk=o.skin,fl=o.fur||1,shade=(x,y,z)=>.8+.4*noise(x*30+5,y*14+5,z*30+5);
 const su=o.suit,q3=(c,k)=>[c[0]*k,c[1]*k,c[2]*k,0];
 return{head(x,y,z){const X=abs(x);if(su&&!(o.h.ear>1&&0)){const f=ss(.03,.06,z)*(1-ss(.03,.045,y))*(1-ss(.075,.09,X))*ss(-.15,-.13,y),k=.85+.15*shade(x,y,z);if(f<.5)return q3(abs(X-.0)<su.stripe&&y>.03?su.b:su.a,k);if(abs(y-.012)<.034)return q3(su.mask||su.b,k)}let face=ss(.028,.06,z)*(1-ss(.066,.08,y))*(1-ss(.08*(o.h.w||1),.098*(o.h.w||1),X))*ss(-.15,-.125,y);if(o.h.pads&&X>.07&&X<.17&&z>.03&&abs(y+.02)<.105)face=1;const ear=X>.118*(o.h.w||1)&&abs(y-.01)<.036*o.h.ear?1:0;
   const rot=o.rot&&blot(x,y,z)>.56?1:0;if(max(face,ear,rot)>.5){let c=sk;if(o.mask)c=X<.017&&y<.03?[.34,.03,.03]:X<.062&&y<.012&&y>-.062&&z>.09?[.05,.13,.34]:sk;if(rot&&!face)c=[.16,.05,.04];const k=shade(x*2,y*2,z*2);return[c[0]*k,c[1]*k,c[2]*k,0]}
   const g=(o.beardC&&y<-.1?2.2:1)*(o.cap&&y>.06?o.cap:1)*shade(x,y,z);return[g,g,g,fl*mix(1,.35,cl(face*2))]},
  body(x,y,z){if(su){const k=.8+.2*shade(x,y,z);if(su.crack&&blot(x,y,z,9)>.585)return q3(su.crack,1);if(y<-.33&&y>-.375)return q3(su.c||[.5,.35,.05],k);if(y<=-.375)return q3(su.b,k);if(su.v&&z>0&&abs(x)<(y+.36)*.42)return q3(su.b,k);if(su.side&&abs(x)>.13)return q3(su.b,k);return q3(su.a,k)}const back=ss(-.08,-.16,z)*(1-ss(-.1,-.03,y)),pec=ss(.02,.06,z)*ss(-.24,-.19,y)*(1-ss(-.1,-.07,y))*(1-ss(.12,.17,abs(x)));if(o.rot&&blot(x,y,z)>.55)return[.17,.055,.045,0];if(o.vest&&y<-.085&&y>-.40&&abs(x)<.2){const st=abs(y+.24)<.012||abs(abs(x)-.1)<.008?.5:1;const t=o.vc||(o.army===2?[2.2,1.9,1.9]:[1,1,1]);return[.075*st*t[0]*shade(x,y,z),.08*st*t[1]*shade(x,y,z),.055*st*t[2]*shade(x,y,z),0]}if(o.blaze&&z>.03&&abs(x)<.075*ss(-.4,-.12,y)+.02){const q=3.4*shade(x,y,z);return[q,q,q,fl]}if(o.bare&&pec>.5)return[sk[0]*shade(x,y,z),sk[1]*shade(x,y,z),sk[2]*shade(x,y,z),0];const g=(1+back*(o.saddle||0))*shade(x,y,z);return[g,g,g,fl*mix(1,.4,pec)]},
  arm(x,y,z,n){if(su){const k=.8+.2*shade(x,y,z);if(su.crack&&blot(x,y,z,9)>.585)return q3(su.crack,1);return q3(y<-.6||su.band&&abs(y+.3)<.03?su.b:su.a,k)}if(o.rot&&blot(x,y,z)>.56)return[.17,.055,.045,0];const hand=ss(-.735,-.76,y);if(hand>.5){const k=shade(x*3,y*3,z*3);return[sk[0]*1.1*k,sk[1]*1.1*k,sk[2]*1.1*k,0]}const g=shade(x,y,z);return[g,g,g,fl*mix(1,.5,ss(-.62,-.73,y))]}}}
const mir=g=>{g=g.clone();const p=g.attributes.position,n=g.attributes.normal;const f=g.attributes.aF;for(let i=0;i<p.count;i++){p.setX(i,-p.getX(i));n.setX(i,-n.getX(i));if(f&&f.getX(i)===3)f.setZ(i,-f.getZ(i))}const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}return g};
function eyes2(g,o){const P=[g],r=.0215*(o.es||1);for(const s of o.h.jaw?[-1]:[-1,1]){const e=new THREE.SphereGeometry(r,LITE?10:16,LITE?8:12);e.rotateX(PI2);const p=e.attributes.position,c=[];for(let i=0;i<p.count;i++){const z=p.getZ(i)/r;c.push(...(z>.92?[.002,.002,.002]:z>.68?o.iris:o.white||[.13,.10,.085]))}e.setAttribute('color',new THREE.Float32BufferAttribute(c,3));e.deleteAttribute('uv');e.translate(s*.041*(o.h.eg||1),.012,.105);e.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1),1));P.push(e)}return join(P)}
const fingers=g=>{const p=g.attributes.position,f=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);f.push(...(x>.047&&y<-.765&&y>-.87?[3,ss(.04,.07,x),-1]:y<-.835?[x>.026?1:2,-.835-y,z]:[0,0,0]))}g.setAttribute('aF',new THREE.Float32BufferAttribute(f,3));return g};
const PI2=Math.PI/2;
/* a lighter copy of a mesh: corners that share a small cell are joined */
function thin(g,c){const P=g.attributes.position,I=g.index.array,cells=new Map(),to=new Int32Array(P.count),K=['position','normal','color'],S=[[],[],[]],N=[];for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)/c+500)*1e6+Math.round(P.getY(i)/c+500)*1e3+Math.round(P.getZ(i)/c+500);let v=cells.get(k);if(v===undefined){cells.set(k,v=N.length);N.push(0);for(const s of S)s.push(0,0,0)}to[i]=v;N[v]++;K.forEach((n,j)=>{const a=g.attributes[n].array;for(let q=0;q<3;q++)S[j][v*3+q]+=a[i*3+q]})}
 for(let v=0;v<N.length;v++){for(let q=0;q<3;q++){S[0][v*3+q]/=N[v];S[2][v*3+q]/=N[v]}const l=hypot(S[1][v*3],S[1][v*3+1],S[1][v*3+2])||1;for(let q=0;q<3;q++)S[1][v*3+q]/=l}
 const J=[],seen=new Set();for(let i=0;i<I.length;i+=3){const a=to[I[i]],b=to[I[i+1]],d=to[I[i+2]];if(a===b||b===d||a===d)continue;const m=min(a,b,d),x=a+b+d-m-max(a,b,d),k=m*1e10+x*1e5+max(a,b,d)+(a<b===b<d||d<a===a<b?.0:0);if(seen.has(k))continue;seen.add(k);J.push(a,b,d)}
 const o=new THREE.BufferGeometry();K.forEach((n,j)=>o.setAttribute(n,new THREE.Float32BufferAttribute(S[j],3)));o.setIndex(J);return o}
/* bones that already show through a rotten hide */
const asSkin=(g,cell)=>{g=g.index?g.toNonIndexed():g.clone();for(const a of Object.keys(g.attributes))if(!['position','normal','color'].includes(a))g.deleteAttribute(a);g=mergeVertices(g);if(cell)g=thin(g,cell);g.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count),1));return g};
function kit2(o,L){const q=L===0;const w=g=>q&&!LITE?addShells(g):g,bc=[.0085,.0135,.02][L],pn=paints(o),h=[1,1.6,2.5][L],F=headF({brow:1,muz:1,nose:1,ear:1,...o.h}),H=nets(F,[-.21,o.h.beard?-.31:-.185,-.19,.21,.27,.23],.0108*h,pn.head),Bd=nets(bodyF({w:1,d:1,belly:.5,...o.b}),[-.33,-.56,-.28,.33,.05,.22],.0165*h,pn.body),A=nets(armF({t:1,...o.a}),[-.135,-.95,-.125,.135,.1,.125],[.0085,.0128,.0185][L],pn.arm);fingers(A);let hd=eyes2(H,o);if(o.open)faced(withF(hd));if(o.gear)hd=join([hd,...o.gear.head()]);
 const bw=o.b?.w||1,bd=o.b?.d||1;const k={head:o.gear||o.rot?fin(w(hd)):faced(fin(w(hd)))};let up=clip(Bd,-.31,true),lo=join([clip(Bd,-.31,false),dome(.145*bw,.075,.105*bd,-.315,-.055)]);if(o.gear)up=join([up,...o.gear.torso()]);if(o.rot){up=join([up,asSkin(boneGeo.torso,bc).translate(0,...REST.torso)]);lo=join([lo,asSkin(boneGeo.belly,bc).translate(0,...REST.belly)])}k.torso=fin(w(up),...REST.torso);k.belly=fin(w(lo),...REST.belly);
 for(const s of[-1,1]){const a=s<0?A:mir(A),t=.066*(o.a?.t||1);let u=[clip(a,-.37,true),ball(t,-.37)],f=[clip(a,-.37,false),ball(t*.95,-.37)];if(o.rot){u.push(asSkin(boneGeo.up,bc).translate(0,REST.up[0],0));f.push(asSkin(boneGeo.fore,bc).translate(0,REST.fore[0],0))}k['up'+s]=fin(w(join(u)),...REST.up);k['fore'+s]=fin(w(join(f)),...REST.fore)}return k}
/* s = size, head/arm/torso = proportions of the shared skeleton */
const gear=(g,col,x,y,z,rx=0,ry=0,rz=0,glow=0)=>{g=asSkin(G(g,col,x,y,z,rx,ry,rz));if(glow)g.attributes.aL.array.fill(-2);return g};
const bunkerGear={head:()=>[gear(new THREE.SphereGeometry(.152,LITE?14:26,LITE?7:12,0,6.3,0,1.45),0x39402c,0,.045,-.022),gear(new THREE.TorusGeometry(.15,.01,6,26),0x2b3021,0,.062,-.022,PI2),gear(new THREE.SphereGeometry(.082,18,12),0x17181a,0,-.045,.082),...[-1,1].flatMap(s=>[gear(new THREE.CylinderGeometry(.034,.036,.028,18),0x222427,s*.045,.012,.135,PI2,0,-s*.25),gear(new THREE.CylinderGeometry(.028,.028,.031,18),0x5a3a12,s*.0455,.012,.137,PI2,0,-s*.25,1)]),gear(new THREE.CylinderGeometry(.036,.04,.055,16),0x3a3d40,0,-.072,.175,PI2+.25),gear(new THREE.CylinderGeometry(.03,.03,.058,12),0x101112,0,-.072,.177,PI2+.25),gear(new THREE.BoxGeometry(.05,.034,.04),0x202326,0,.115,.115),gear(new THREE.CylinderGeometry(.013,.013,.01,12),0xfff0c8,0,.115,.138,PI2,0,0,1)],
 torso:()=>[-.09,0,.09].map(x=>gear(new THREE.BoxGeometry(.062,.075,.04),0x4a4a32,x,-.255,.108-abs(x)*.12))};
const armyGear=(h,v,band)=>({head:()=>[gear(new THREE.SphereGeometry(.155,LITE?14:24,LITE?7:11,0,6.3,0,1.42),h,0,.05,-.02),gear(new THREE.TorusGeometry(.153,.009,6,24),h,0,.066,-.02,PI2+.05),gear(new THREE.CylinderGeometry(.152,.155,.02,22,1,true),band,0,.1,-.02),...[-1,1].map(s=>gear(new THREE.BoxGeometry(.012,.15,.02),0x2a2418,s*.128,-.03,.02,-.15,0,s*.1))],
 torso:()=>[...[-.1,0,.1].map(x=>gear(new THREE.BoxGeometry(.075,.085,.045),v,x,-.255,.115-abs(x)*.14)),gear(new THREE.BoxGeometry(.24,.24,.09),v,0,-.17,-.18),gear(new THREE.CylinderGeometry(.05,.05,.27,10),0x5c5340,0,-.035,-.18,0,0,PI2),gear(new THREE.CylinderGeometry(.007,.007,.3,5),0x141414,.09,.05,-.19)]});
const cape=(c,L=.72,W=.2)=>()=>{const g=new THREE.PlaneGeometry(1,1,8,9),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=.5-p.getY(i),x=p.getX(i);p.setXYZ(i,x*2*W*(1+t*.75),-.02-t*L,-.165-.05*cos(x*9)*t-.34*t**1.4+.07*(x*2)**2*(1-t))}g.computeVertexNormals();return[gear(g,c,0,0,0),gear(new THREE.CylinderGeometry(.022,.022,.3,8),c,0,-.015,-.13,0,0,PI2)]};
const logo=(pts,c,s=1,glow=1)=>{const S=new THREE.Shape(pts.map(q=>new THREE.Vector2(q[0]*s,q[1]*s))),g=new THREE.ExtrudeGeometry(S,{depth:.012,bevelEnabled:false});g.deleteAttribute('uv');return[gear(new THREE.CylinderGeometry(.062*s,.066*s,.02,22),0x101014,0,-.165,.165,PI2-.12),gear(g,c,0,-.165,.172,-.12,0,0,glow)]};
const spike=(n,R,f)=>Array.from({length:n},(_,i)=>f(i/(n-1)*2-1,i)),starP=(n,a,b)=>Array.from({length:n*2},(_,i)=>{const r=i%2?b:a,t=i/n*PI+PI2;return[cos(t)*r,sin(t)*r]});
const HG={volt:{head:()=>[-1,1].flatMap(s=>[gear(new THREE.ConeGeometry(.022,.15,4),0xffe14a,s*.12,.11,-.02,0,0,-s*.55,1),gear(new THREE.ConeGeometry(.018,.1,4),0xffe14a,s*.165,.17,-.02,0,0,s*.5,1)]),torso:()=>[...cape(0xd8a010)(),...logo([[-.008,.05],[.03,.05],[.008,.012],[.034,.012],[-.02,-.052],[-.002,-.008],[-.03,-.008]],0xffe14a)]},
 magma:{head:()=>spike(5,1,(q,i)=>gear(new THREE.ConeGeometry(.03,.12+.05*(1-abs(q)),5),i%2?0xff5a10:0x1a1512,q*.09,.13-.035*q*q,-.02,-.2,0,-q*.6,i%2)),torso:()=>[-1,1].flatMap(s=>[0,1,2].map(i=>gear(new THREE.DodecahedronGeometry(.055-.008*i,0),i===1?0xff5a10:0x211a17,s*(.15+i*.045),-.02-i*.012,-.03+i*.02,i,s,0,i===1)))},
 frost:{head:()=>[gear(new THREE.TorusGeometry(.044,.009,8,20),0xbfefff,-.045,.012,.13,0,0,0,1),gear(new THREE.TorusGeometry(.044,.009,8,20),0xbfefff,.045,.012,.13,0,0,0,1),...spike(4,1,q=>gear(new THREE.OctahedronGeometry(.035,0),0xd8f6ff,q*.08,.15-.03*q*q,-.03,0,0,-q*.5,1))],torso:()=>[...cape(0xe8f4fa,.86,.19)(),...logo(starP(6,.052,.018),0xaeeaff)]},
 loud:{head:()=>[gear(new THREE.TorusGeometry(.15,.016,8,26,PI),0xf0f0f4,0,.02,-.015),...[-1,1].flatMap(s=>[gear(new THREE.CylinderGeometry(.058,.058,.045,20),0xff3fa0,s*.16,0,-.015,0,0,PI2),gear(new THREE.CylinderGeometry(.034,.034,.05,16),0x44f0ff,s*.163,0,-.015,0,0,PI2,1)])],torso:()=>[...logo([[-.05,-.02],[-.05,.02],[-.02,.02],[.02,.052],[.02,-.052],[-.02,-.02]],0x44f0ff),gear(new THREE.CylinderGeometry(.075,.05,.09,18,1,true),0x2a2a34,-.09,-.12,-.19,PI2),gear(new THREE.CylinderGeometry(.075,.05,.09,18,1,true),0x2a2a34,.09,-.12,-.19,PI2)]},
 blink:{head:()=>[gear(new THREE.SphereGeometry(.15,18,8,0,6.3,0,1.2),0x0c1a14,0,.045,-.03),gear(new THREE.TorusGeometry(.142,.012,6,24),0x3dff9a,0,.035,-.01,PI2-.1,0,0,1),...[0,1].map(i=>gear(new THREE.BoxGeometry(.03,.012,.24),0x3dff9a,.02-i*.05,.04-i*.02,-.25,.5+i*.2,.2-i*.4,0,1))],torso:()=>logo([[-.045,.03],[0,.055],[.045,.03],[.02,.02],[.02,-.02],[.045,-.03],[0,-.055],[-.045,-.03],[-.02,-.02],[-.02,.02]],0x3dff9a)},
 grav:{head:()=>[gear(new THREE.TorusGeometry(.2,.011,8,36),0xffa03c,0,.07,-.02,PI2+.35,0,0,1),gear(new THREE.SphereGeometry(.03,12,8),0xffd9a0,.19,.1,.03,0,0,0,1)],torso:()=>[...cape(0x3a1866,.6,.22)(),...logo(Array.from({length:20},(_,i)=>[cos(i*.314)*.034,sin(i*.314)*.034]),0xffa03c),gear(new THREE.TorusGeometry(.055,.006,6,28),0xffd9a0,0,-.165,.186,.5,.3,0,1)]},
 void:{head:()=>[-1,1].flatMap(s=>[gear(new THREE.ConeGeometry(.034,.2,8),0x1a0a26,s*.1,.17,-.03,-.3,0,-s*.45),gear(new THREE.ConeGeometry(.012,.07,6),0xc04aff,s*.137,.262,-.06,-.3,0,-s*.45,1)]),torso:()=>[...cape(0x24082f,.95,.24)(),gear(new THREE.CylinderGeometry(.19,.12,.13,14,1,true,PI*.62,PI*1.76),0x3d1050,0,.0,-.05),...logo([[0,.055],[.04,.0],[0,-.055],[-.04,0]],0xc04aff)]},
 toxic:{head:()=>[gear(new THREE.CylinderGeometry(.035,.04,.05,14),0x20241a,-.035,-.08,.165,PI2+.3,0,.4),gear(new THREE.CylinderGeometry(.035,.04,.05,14),0x20241a,.035,-.08,.165,PI2+.3,0,-.4),...[-1,1].map(s=>gear(new THREE.CylinderGeometry(.036,.036,.03,16),0xa8ff2a,s*.046,.012,.13,PI2,0,-s*.2,1))],torso:()=>[...[-1,1].flatMap(s=>[gear(new THREE.CylinderGeometry(.055,.055,.3,16),0x7dbb1a,s*.075,-.16,-.21,0,0,0,1),gear(new THREE.CylinderGeometry(.06,.06,.04,16),0x2a2c26,s*.075,0,-.21),gear(new THREE.CylinderGeometry(.06,.06,.04,16),0x2a2c26,s*.075,-.32,-.21)]),...logo(starP(3,.055,.02),0xa8ff2a)]},
 boom:{head:()=>[gear(new THREE.CylinderGeometry(.1,.115,.16,18),0x141414,0,.19,-.02),gear(new THREE.CylinderGeometry(.17,.17,.014,24),0x141414,0,.115,-.02),gear(new THREE.CylinderGeometry(.117,.118,.035,18),0xe02a1a,0,.14,-.02),gear(new THREE.CylinderGeometry(.006,.006,.09,6),0xb09a70,.04,.3,-.02,0,0,-.4),gear(new THREE.SphereGeometry(.018,8,6),0xffb030,.06,.345,-.02,0,0,0,1)],torso:()=>[...cape(0xe02a1a,.5,.2)(),...[-.1,0,.1].map(x=>gear(new THREE.CylinderGeometry(.018,.018,.11,10),0xd8301c,x,-.27,.15-abs(x)*.3)),...logo(starP(8,.055,.03),0xffb030)]}};
const alienGear={head:()=>[-1,1].flatMap(s=>[gear(new THREE.CylinderGeometry(.006,.009,.16,6),0x6a7a80,s*.07,.19,-.02,0,0,-s*.35),gear(new THREE.SphereGeometry(.022,10,8),0x4affd0,s*.1,.27,-.02,0,0,0,1)]).concat([gear(new THREE.TorusGeometry(.15,.014,8,26),0x9aa8b0,0,.06,-.02,PI2)]),torso:()=>[gear(new THREE.BoxGeometry(.22,.26,.1),0x8a98a2,0,-.17,-.18),gear(new THREE.CylinderGeometry(.045,.045,.02,16),0x4affd0,0,-.13,-.235,PI2,0,0,1),...[-1,1].map(s=>gear(new THREE.SphereGeometry(.075,14,8,0,6.3,0,1.5),0x9aa8b0,s*.19,-.02,-.02,0,0,-s*.5))]};
const MONK=(nm,tint,eye)=>({n:nm,mon:nm.toLowerCase(),tint,eye});
export const TYPES={
 grey:{n:'Grey gorilla',s:1,coat:COATS},
 silver:{n:'Silverback',s:1.38,head:.98,armT:1.05,torso:[1.12,1,1.1],coat:[0x4a4b4d,0x434446],brave:1,skin:[.026,.022,.022],saddle:4.2,fur:1,bare:1,iris:[.13,.05,.015],h:{crest:1,brow:1.25,muz:1,nose:1.15,ear:.8},b:{w:1.08,d:1.1,belly:.7},a:{t:1.22}},
 red:{n:'Shaggy red gorilla',s:1.04,arm:1.16,coat:[0xa8481a,0x94390f,0xb85c26],skin:[.085,.05,.042],fur:2.3,iris:[.10,.04,.012],h:{w:1.02,brow:.6,muz:1.1,nose:.75,ear:.6,pads:1,beard:.8,shag:1,dome:1.08},b:{w:.98,d:1.05,belly:1.4,shag:1},a:{t:1.05,shag:1.1}},
 mask:{n:'Painted-face gorilla',s:.92,coat:[0x57532f,0x4a4a30],skin:[.05,.036,.034],mask:1,beardC:1,cap:.7,fur:1.5,iris:[.24,.11,.02],h:{w:.92,brow:1.05,muz:1.75,nose:.9,ear:.9,beard:.55,ridge:1,crest:.35},b:{w:.92,d:.95,belly:.1},a:{t:.88}},
 baby:{n:'Baby gorilla',s:.5,head:1.42,arm:.84,coat:[0x3a302a,0x2f2824,0x4a3a30],skin:[.10,.066,.056],fur:1.7,es:1.35,iris:[.07,.03,.01],h:{w:1.04,dome:1.06,brow:.45,muz:.35,nose:.7,ear:1.5,es:1.35,eg:1.12},b:{w:.86,d:.95,belly:1.3},a:{t:.92}},
 zombie:{n:'Zombie gorilla',s:1.06,arm:1.04,coat:[0x5b6148,0x525a46],gore:.34,skin:[.12,.135,.09],rot:1,fur:.8,iris:[.75,.72,.5],white:[.45,.38,.28],h:{brow:1.1,muz:1,nose:.8,ear:.8,crest:.5,jaw:1,hole:1},b:{w:.96,d:.95,belly:-.3,rot:1},a:{t:.86,rot:1}},
 bones:{n:'Living skeleton',s:1.02,coat:[0xffffff],dry:1},
 runner:{n:'Tag gorilla',s:.98,arm:1.08,coat:[0x2f6fb0,0x2f9a78,0x8a4fb0,0xc7a02f],skin:[.05,.045,.05],blaze:1,fast:1.45,fur:.9,iris:[.03,.12,.16],h:{w:.96,brow:.7,muz:.75,nose:.8,ear:1.45,crest:.25},b:{w:.9,d:.92,belly:.1},a:{t:.9}},
 bunker:{n:'Bunker gorilla',s:1.1,coat:[0x3a342c,0x2c2a28],skin:[.04,.034,.032],vest:1,tough:2,gear:bunkerGear,fur:1.1,iris:[.1,.05,.02],h:{brow:1,muz:.9,nose:1,ear:.9,crest:.2},b:{w:1.04,d:1.04,belly:.5},a:{t:1.12}},
 army1:{n:'Green soldier',s:1.04,coat:[0x3b3a34,0x34322c,0x45433b],skin:[.05,.04,.036],vest:1,army:1,brave:1,gear:armyGear(0x3d4a2a,0x49502f,0x2b331c),open:1,iris:[.1,.05,.02],h:{brow:.95,muz:.95,nose:.95,ear:.9,crest:.15},b:{w:1,d:1.02,belly:.3},a:{t:1.06}},
 army2:{n:'Desert soldier',s:1.04,coat:[0x5a4632,0x6a523a,0x4d3b2a],skin:[.085,.06,.045],vest:1,army:2,brave:1,gear:armyGear(0xa08a5e,0x93805a,0x7a2018),open:1,iris:[.16,.09,.03],h:{brow:1.05,muz:1,nose:.9,ear:.9,crest:.15},b:{w:1,d:1.02,belly:.3},a:{t:1.06}},
 army3:{n:'Arctic soldier',s:1.04,coat:[0xb8c0c4,0xa4adb2],skin:[.16,.13,.125],vest:1,vc:[7.5,7.5,11],army:3,brave:1,lazy:1,gear:armyGear(0xdfe6ea,0xc4ced4,0x3f6f9a),open:1,iris:[.1,.05,.02],h:{brow:.95,muz:.95,nose:.95,ear:.9,crest:.15},b:{w:1,d:1.02,belly:.3},a:{t:1.06}},
 army4:{n:'Night ops soldier',s:1.04,coat:[0x1a1b1f,0x141518],skin:[.03,.026,.026],vest:1,vc:[.28,.28,.5],army:4,brave:1,lazy:1,gear:armyGear(0x15171b,0x1c1f25,0x2f6f4a),open:1,iris:[.1,.05,.02],h:{brow:.95,muz:.95,nose:.95,ear:.9,crest:.15},b:{w:1,d:1.02,belly:.3},a:{t:1.06}},
 army5:{n:'Royal guard',s:1.04,coat:[0x5a3a28,0x4a2f20],skin:[.09,.05,.04],vest:1,vc:[6.4,.35,.4],army:5,brave:1,lazy:1,gear:armyGear(0xc89a2c,0x8a1410,0x8a1410),open:1,iris:[.1,.05,.02],h:{brow:.95,muz:.95,nose:.95,ear:.9,crest:.15},b:{w:1,d:1.02,belly:.3},a:{t:1.06}},
 army6:{n:'Space trooper',s:1.02,coat:[0x3f8f5a,0x4a9a6a,0x357a55],skin:[.08,.3,.16],vest:1,vc:[4,4.2,7],army:6,brave:1,lazy:1,gear:alienGear,open:1,es:1.4,fur:.4,iris:[.01,.01,.012],white:[.01,.01,.012],h:{w:1.05,dome:1.1,brow:.3,muz:.5,nose:.4,ear:.5,es:1.4,eg:1.15},b:{w:.9,d:.92,belly:.1},a:{t:.85}},
 army7:{n:'Bone soldier',s:1.04,coat:[0xffffff],dry:1,army:7,brave:1,lazy:1},
 h_volt:{n:'Captain Zap',s:1.15,coat:[0xffffff],skin:[.1,.06,.05],suit:{a:[.02,.035,.16],b:[.75,.5,.03],c:[.75,.5,.03],v:1,stripe:.02},hero:'h_volt',side:'h',fly:1,tough:5,brave:1,lazy:1,gear:HG['volt'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.9,crest:.1},b:{w:1.06,d:1.02,belly:0},a:{t:1.12}},
 h_magma:{n:'Magma Mitts',s:1.45,coat:[0xffffff],skin:[.05,.035,.03],suit:{a:[.035,.028,.026],b:[.12,.03,.012],crack:[.95,.2,.02],stripe:0},hero:'h_magma',side:'h',fly:0,tough:5,brave:1,lazy:1,gear:HG['magma'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.7,crest:.5},b:{w:1.14,d:1.12,belly:.5},a:{t:1.34}},
 h_frost:{n:'Doctor Brr',s:1.05,coat:[0xffffff],skin:[.2,.24,.28],suit:{a:[.55,.68,.75],b:[.05,.22,.42],c:[.05,.22,.42],side:1,stripe:.015},hero:'h_frost',side:'h',fly:1,tough:5,brave:1,lazy:1,gear:HG['frost'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.8,crest:.05},b:{w:.94,d:.95,belly:.1},a:{t:.96}},
 h_loud:{n:'Loudmouth',s:1.12,coat:[0xffffff],skin:[.12,.07,.06],suit:{a:[.24,.03,.32],b:[.8,.05,.3],c:[.04,.6,.7],band:1,stripe:.03},hero:'h_loud',side:'h',fly:0,tough:5,brave:1,lazy:1,gear:HG['loud'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.7,crest:.1},b:{w:1.04,d:1.05,belly:.9},a:{t:1.1}},
 h_blink:{n:'Hopscotch',s:1,coat:[0xffffff],skin:[.07,.05,.045],suit:{a:[.015,.035,.028],b:[.02,.42,.2],c:[.02,.42,.2],side:1,stripe:.018},hero:'h_blink',side:'h',fly:0,tough:5,brave:1,lazy:1,gear:HG['blink'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.8,crest:0},b:{w:.9,d:.92,belly:-.1},a:{t:.92}},
 h_grav:{n:'Heavy Kevin',s:1.3,coat:[0xffffff],skin:[.09,.055,.045],suit:{a:[.1,.035,.2],b:[.7,.26,.04],c:[.7,.26,.04],v:1,stripe:.025},hero:'h_grav',side:'h',fly:1,tough:5,brave:1,lazy:1,gear:HG['grav'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.9,crest:.3},b:{w:1.1,d:1.12,belly:1},a:{t:1.2}},
 h_void:{n:'Night Nanner',s:1.3,coat:[0xffffff],skin:[.16,.13,.18],suit:{a:[.022,.008,.035],b:[.2,.02,.3],c:[.4,.05,.6],side:1,mask:[.3,.03,.45],stripe:.02},hero:'h_void',side:'v',fly:1,tough:5,brave:1,lazy:1,gear:HG['void'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:1.1,crest:.2},b:{w:1.02,d:1,belly:-.1},a:{t:1.05}},
 h_toxic:{n:'Stink Lord',s:1.25,coat:[0xffffff],skin:[.12,.17,.06],suit:{a:[.09,.11,.03],b:[.22,.32,.03],c:[.02,.02,.02],crack:[.3,.6,.03],stripe:0},hero:'h_toxic',side:'v',fly:0,tough:5,brave:1,lazy:1,gear:HG['toxic'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:.8,crest:.2},b:{w:1.08,d:1.12,belly:1.3},a:{t:1.12}},
 h_boom:{n:'King Kaboom',s:1.2,coat:[0xffffff],skin:[.14,.08,.065],suit:{a:[.62,.04,.03],b:[.8,.76,.68],c:[.03,.03,.03],band:1,v:1,mask:[.03,.03,.03],stripe:.02},hero:'h_boom',side:'v',fly:0,tough:5,brave:1,lazy:1,gear:HG['boom'],open:1,fur:0,iris:[.12,.07,.02],h:{brow:.8,muz:.85,nose:.9,ear:1,crest:.1},b:{w:1.06,d:1.1,belly:.9},a:{t:1.1}},
 gnash:{n:'Gnash',s:2,arm:1.22,armT:1.1,torso:[1.2,1,1.15],high:.97,coat:[0xffffff],monster:4,mon:'gnash',tint:[.40,.37,.34],eye:[.05,.03,.106,.014,[1,.62,.2]]},
 rack:{n:'Rack',s:2.3,arm:1.25,torso:[1.2,1,1.1],high:.97,coat:[0xffffff],monster:4,mon:'rack',tint:[.52,.44,.32],eye:[.055,.024,.082,.013,[1,.12,.05]]},
 gloom:{n:'Gloom',s:1.9,arm:1.2,armT:1.15,torso:[1.25,1,1.2],high:.97,coat:[0xffffff],monster:4,mon:'gloom',tint:[.17,.27,.26],eye:[0,.045,.103,.052,[1,.42,.06]]},
 titan:{n:'Big Scary Titan',s:4.4,arm:1.2,armT:1.25,torso:[1.3,1,1.25],high:.97,coat:[0xffffff],monster:12,mon:'gnash',tint:[.12,.10,.105],eye:[.05,.03,.106,.016,[1,.05,.02]]}};
function kitMon(o){const cell=LITE?.014:0,q=g=>g;const sh=(g,fx)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=fx(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,...v)}return g};
 const hd=[load(o.mon,1,o.tint)],[ex,ey,ez,er,ec]=o.eye;for(const s of ex?[-1,1]:[0]){hd.push(gear(new THREE.SphereGeometry(er,14,10),0xffffff,s*ex,ey,ez,0,0,0,1));const c=hd.at(-1).attributes.color.array;for(let i=0;i<c.length;i++)c[i]=ec[i%3];if(!ex)hd.push(gear(new THREE.SphereGeometry(er*.42,12,8),0x050505,0,ey,ez+er*.68))}
 const k={head:fin(join(hd))},b=sh(load('mbody',1,o.tint),(x,y,z)=>[x*.8,y,z]);k.torso=fin(clip(b,-.31,true),...REST.torso);const dk=(rx,ry,rz,y,z=0)=>{const g=dome(rx,ry,rz,y,z);g.attributes.aL.array.fill(0);const c=g.attributes.color.array;for(let i=0;i<c.length;i++)c[i]=o.tint[i%3]*.6;return g};k.belly=fin(join([clip(b,-.31,false),dk(.085,.07,.075,-.315,-.055)]),...REST.belly);
 for(const s of[-1,1]){const a=sh(load('marm',s>0?-1:1,o.tint),(x,y,z)=>[x,y*.92,z]);const f=a.attributes.aF.array;for(let i=1;i<f.length;i+=3)if(f[i-1]<2.5)f[i]*=.92;k['up'+s]=fin(join([clip(a,-.37,true),dk(.043,.043,.043,-.37)]),...REST.up);k['fore'+s]=fin(join([clip(a,-.37,false),dk(.041,.041,.041,-.37)]),...REST.fore)}return k}
const KITS={grey:[HI,LO]},better=[];
export const lazy=[];
/* the detailed versions are made one at a time after the game is already on screen */
export const sharpen=()=>{const t=better.shift();if(t)KITS[t][0]=kit2(TYPES[t],LITE?1:0);return better.length};
for(const t in TYPES){const o=TYPES[t];if(t==='grey')continue;if(o.lazy){lazy.push(t);Object.defineProperty(KITS,t,{configurable:true,enumerable:true,get(){const k=o.army===7?KITS.bones:(k=>[k,k])(kit2(o,LITE?2:1));Object.defineProperty(KITS,t,{value:k,writable:true,enumerable:true});return k}});continue}if(o.mon){const k=t==='titan'?KITS.gnash&&kitMon(o):kitMon(o);KITS[t]=[k,k];continue}if(t==='bones'){const mk_=cell=>{const k={};for(const n of KINDS){const p=n.replace(/-?1$/,''),g=asSkin(boneGeo[p],cell);k[n]=fin(n.endsWith('-1')||!n.endsWith('1')?g:mir(g))}
  {const e=[];for(const s of[-1,1])e.push(asSkin(G(new THREE.SphereGeometry(.009,8,6),0xff5a1c,s*.04,.012,.085)));k.head=fin((()=>{const g=join([k.head,...e.map(g=>{g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count),1));return g})]);return g})())}return k},lo=mk_(.02);KITS[t]=[mk_(LITE?.0105:.006),lo];continue}
 KITS[t]=[0,kit2(o,2)];KITS[t][0]=KITS[t][1];better.push(t)}
export const kitOf=t=>KITS[t][0];
export const count=()=>Object.fromEntries(Object.entries(KITS).map(([t,k])=>[t,k.map(q=>Math.round(KINDS.reduce((a,n)=>a+q[n].index.count/3,0)))]));
