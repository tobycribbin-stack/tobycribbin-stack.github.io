// Gorilla, skeleton, materials and textures for Bonehead Sandbox. Everything is generated here, no image or model files.
import * as THREE from 'three';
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

/* ---------- gorilla skin and fur ---------- */
const SK=[.030,.024,.023],LIP=[.055,.042,.040];
const furC=(y,l=1)=>[.9*l,.9*l,.9*l]; // fur is stored as brightness, tinted by the material
const pt=(fm,len,skin,l=1)=>{const n=1;return fm>.5?[l,l,l,len*fm]:[skin[0]*n,skin[1]*n,skin[2]*n,0]};
const F={
 head:{b:[-.17,-.2,-.2,.17,.24,.22],h:.0092,f(x,y,z){const X=abs(x);let d=el(X,y,z,0,.035,-.03,.112,.112,.125);d=sm(d,el(X,y,z,0,.125,-.055,.055,.075,.095),.06);d=sm(d,cap(X,y,z,0,.05,.098,.072,.045,.07,.024,.02),.03);
   d=sm(d,el(X,y,z,0,-.055,.095,.074,.058,.078),.045);d=sm(d,el(X,y,z,0,-.1,.055,.07,.045,.082),.035);d=sm(d,el(X,y,z,.058,-.01,.07,.04,.03,.035),.03);
   d=sub(d,-(-el(X,y,z,.044,.012,.128,.026,.02,.03)),.018);d=sm(d,el(X,y,z,.026,-.016,.15,.03,.021,.024),.016);d=sm(d,el(X,y,z,0,.0,.135,.018,.03,.02),.02);d=sub(d,el(X,y,z,.024,-.02,.174,.011,.009,.016),.006);
   d=sm(d,el(X,y,z,.122,.012,-.012,.012,.032,.024),.012);d=sm(d,el(X,y,z,0,-.1,-.045,.092,.11,.085),.07);
   if(z>.03){d+=.006*exp(-(((y+.079+X*X*1.6)/.0055)**2))*ss(.05,.1,z);d+=.0016*sin(y*420+X*60)*ss(.07,.1,z)*ss(-.03,.0,y)*ss(.08,.05,y)}return max(d,-.165-y)},
  p(x,y,z){const X=abs(x),face=ss(.03,.062,z)*(1-ss(.066,.08,y))*(1-ss(.082,.1,X))*ss(-.155,-.13,y),ear=X>.112&&abs(y-.012)<.034?1:0;const s=max(face,ear);if(s>.5)return[...(y<-.058&&y>-.1&&z>.13?LIP:SK),0];return[1,1,1,mix(.024,.004,cl(s*2))*(y<-.14?.4:1)]}},
 torso:{b:[-.29,-.32,-.24,.29,.32,.24],h:.0165,f(x,y,z){const X=abs(x);let d=el(X,y,z,0,.07,-.005,.195,.175,.145);d=sm(d,el(X,y,z,0,-.1,.03,.17,.165,.145),.08);d=sm(d,el(X,y,z,0,.215,-.03,.125,.09,.1),.08);d=sm(d,el(X,y,z,.075,.1,.095,.088,.065,.05),.035);d=sm(d,el(X,y,z,.17,.15,-.01,.08,.085,.085),.07);d=sm(d,el(X,y,z,.08,-.2,-.015,.09,.085,.09),.09);return d},
  p(x,y,z,n){const pec=ss(.09,.13,z)*ss(-.01,.04,y)*(1-ss(.17,.2,y))*(1-ss(.12,.17,abs(x)));const back=ss(.0,-.1,z)*(1-ss(.1,.2,y));const g=1+back*4*ss(-.24,-.1,y);return[g,g*1.0,g*1.03,mix(.03,.01,pec)]}},
 up:{b:[-.12,-.23,-.12,.12,.24,.12],h:.0115,f(x,y,z){let d=cap(x,y,z,0,.14,0,0,-.15,0,.082,.058);d=sm(d,el(x,y,z,0,.0,.02,.068,.11,.066),.04);return sm(d,el(x,y,z,0,.13,0,.09,.085,.09),.04)},p:()=>[1,1,1,.034]},
 farm:{b:[-.11,-.13,-.11,.11,.27,.11],h:.0115,f(x,y,z){let d=cap(x,y,z,0,.18,0,0,-.08,0,.062,.04);return sm(d,el(x,y,z,0,.09,0,.068,.11,.06),.04)},p:(x,y)=>[1,1,1,mix(.012,.036,ss(-.08,.02,y))]},
 hand:{b:[-.09,-.26,-.06,.11,-.02,.075],h:.0062,f(x,y,z){let d=cap(x,y,z,0,-.03,0,0,-.09,0,.036,.034);d=sm(d,el(x,y,z,0,-.115,0,.052,.05,.027),.03);
   for(let i=0;i<4;i++){const q=(i-1.5)*.0255,l=[.9,1.04,1,.82][i];let e=cap(x,y,z,q,-.13,-.002,q*1.08,-.13-.046*l,.004,.0155,.0145);e=sm(e,cap(x,y,z,q*1.08,-.13-.046*l,.004,q*1.1,-.13-.08*l,.02,.0142,.0135),.006);e=sm(e,cap(x,y,z,q*1.1,-.13-.08*l,.02,q*1.1,-.13-.1*l,.038,.0135,.011),.006);d=sm(d,e,.008)}
   d=sm(d,cap(x,y,z,.038,-.085,.005,.062,-.118,.02,.0165,.0145),.018);d=sm(d,cap(x,y,z,.062,-.118,.02,.068,-.146,.036,.0145,.011),.006);return d},
  p(x,y,z,n){const back=ss(.2,-.4,n.z)*ss(-.12,-.09,y);if(back>.5)return[1,1,1,.012*back];const t=n.z>.3?1.7:1+.35*noise(x*90,y*90,z*90);return[SK[0]*t*1.15,SK[1]*t*1.1,SK[2]*t*1.1,0]}},
 leg:{b:[-.13,-.31,-.13,.13,.24,.19],h:.0105,f(x,y,z){let d=cap(x,y,z,0,.13,0,0,-.05,.035,.09,.064);d=sm(d,cap(x,y,z,0,-.05,.035,0,-.21,-.01,.058,.04),.03);d=sm(d,el(x,y,z,0,-.235,.04,.044,.028,.09),.03);for(let i=0;i<4;i++)d=sm(d,cap(x,y,z,(i-1.7)*.022,-.243,.115,(i-1.7)*.025,-.25,.152,.0135,.012),.01);return sm(d,cap(x,y,z,.035,-.24,.04,.072,-.248,.09,.017,.014),.02)},
  p(x,y,z,n){return y<-.2&&(z>.03||n.y<-.4)?[SK[0]*1.2,SK[1]*1.2,SK[2]*1.2,0]:[1,1,1,y<-.18?.01:.032]}}};
const SH=LITE?[.55,1]:[1,.5,.25,.75,.38,.63,.88,.12];
function addShells(g){const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,L=g.attributes.aL.array,I=g.index.array,nv=L.length,keep=[];for(let i=0;i<I.length;i+=3)if(L[I[i]]+L[I[i+1]]+L[I[i+2]]>.006)keep.push(I[i],I[i+1],I[i+2]);
 const K=SH.length+1,rep=(a,s)=>{const o=new Float32Array(a.length*K);for(let k=0;k<K;k++)o.set(a,k*a.length);return new THREE.BufferAttribute(o,s)},S=new Float32Array(nv*K),J=[...I];SH.forEach((s,k)=>{S.fill(s,(k+1)*nv,(k+2)*nv);for(const i of keep)J.push(i+(k+1)*nv)});
 const o=new THREE.BufferGeometry();o.setAttribute('position',rep(p,3));o.setAttribute('normal',rep(n,3));o.setAttribute('color',rep(c,3));o.setAttribute('aL',rep(L,1));o.setAttribute('aS',new THREE.BufferAttribute(S,1));o.setIndex(J);o.userData={base:I.length,sh:keep.length};return o}
function eyes(g){const P=[];for(const s of[-1,1]){const e=new THREE.SphereGeometry(.0185,18,14);e.rotateX(Math.PI/2);const p=e.attributes.position,c=[];for(let i=0;i<p.count;i++){const z=p.getZ(i)/.0185;c.push(...(z>.9?[.002,.002,.002]:z>.68?[.2,.075,.018]:[.10,.075,.06]))}e.setAttribute('color',new THREE.Float32BufferAttribute(c,3));e.deleteAttribute('uv');e.translate(s*.042,.012,LITE?.109:.113);e.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1),1));P.push(e)}return mergeGeometries([g,...P])}
export const furGeo={};
for(const k in F){const d=F[k];let g=nets(d.f,d.b,d.h*(k==='hand'&&LITE?1.35:HS),d.p);if(k==='head')g=eyes(g);furGeo[k]=g}
furGeo.fore=addShells(mergeGeometries([furGeo.farm,furGeo.hand]));{const h=furGeo.hand;h.translate(0,.09,0);h.rotateX(Math.PI/2)}
for(const k of['head','torso','up','farm','hand','leg'])furGeo[k]=addShells(furGeo[k]);
export const setShells=n=>{for(const k in furGeo){const u=furGeo[k].userData;furGeo[k].setDrawRange(0,u.base+u.sh*n)}};
export const COATS=[0x15110f,0x1d1713,0x2b1b12,0x3a2417,0x24211f];
const furMats={};export function furMat(tint,paint){const id=tint+'_'+(paint||'');if(furMats[id])return furMats[id];const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,envMapIntensity:.55}),u={value:new THREE.Color(tint)},pa={value:new THREE.Color(paint||0xffffff)};
 m.onBeforeCompile=s=>{s.uniforms.uF=u;s.uniforms.uP=pa;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS,aL;varying float vS,vL;varying vec3 vFP;').replace('#include <begin_vertex>','vec3 transformed=position;vS=aS;vL=aL;vFP=position;float fl=aL*'+(LITE?'.42':'1.')+';if(aL>0.){transformed+=normal*fl*aS*.72;transformed.y-=fl*aS*aS*.62;transformed.x+=fl*aS*aS*.22*sin(position.y*60.+position.z*45.);}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vS,vL;varying vec3 vFP;uniform vec3 uF,uP;float hs(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
  .replace('#include <color_fragment>',`#include <color_fragment>
if(vL>.0005){vec3 q=vFP*vec3(235.,150.,235.);vec3 c=floor(q);float h=hs(c);float px=length(fwidth(vFP))*200.;float far=smoothstep(.5,1.3,px);
 if(vS>0.){float r=length(fract(q)-.5);float keep=step(vS,h*.75+.3)*step(r,.82*(1.05-vS*.8));if(mix(keep,step(vS,.62),far)<.5)discard;}
 float clump=1.+.2*sin(vFP.x*47.+sin(vFP.y*31.)*2.)*sin(vFP.y*29.+vFP.z*53.)+.1*sin(vFP.y*83.+vFP.x*61.);diffuseColor.rgb=mix(uF,vec3(.075,.073,.075),clamp((diffuseColor.r-1.)*.25,0.,1.))*uP*${LITE?'mix(.72,1.35,vS)':'mix(.32,1.9,vS)'}*mix(.65+.75*h,1.,far)*clump;}
else if(vL>-.5){diffuseColor.rgb*=uP*(.8+.5*hs(floor(vFP*420.)));}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vL<-.5?.05:(vL>.0005?.85:.42);').replace('#include <opaque_fragment>','if(vL>.0005)outgoingLight=min(outgoingLight,diffuseColor.rgb*2.6+.012);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'fur';return furMats[id]=m}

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
 const t=[];for(let i=0;i<15;i++){const y=-.17+i*.0285,z=-.085+.02*sin(i*.35),w=mix(.029,.02,i/14);t.push(place(tint(new THREE.CylinderGeometry(w,w*1.08,.02,10)),0,y,z,0,0,0,1,1,.85),place(tint(new THREE.CylinderGeometry(w*.82,w*.82,.0285,8)),0,y,z,0,0,0,1,1,.85),place(tint(new THREE.ConeGeometry(.009,.05,5)),0,y-.008,z-.04,-2,0,0),place(tint(new THREE.CapsuleGeometry(.0055,.062,2,5)),0,y,z-.018,0,0,Math.PI/2))}
 for(let i=0;i<10;i++){const y=.2-i*.027,w=[.07,.1,.122,.135,.142,.145,.144,.14,.132,.118][i],dz=[.07,.09,.105,.115,.12,.122,.118,.1,.07,.03][i];for(const s of[-1,1])t.push(tube(i<7?[[s*.018,y,-.09],[s*w*.6,y+.008,-.118],[s*w,y-.018,-.055],[s*w*.97,y-.045,.02],[s*w*.62,y-.052,dz*.86],[s*.02,y-.034+i*.004,dz]]:[[s*.018,y,-.09],[s*w*.6,y+.004,-.116],[s*w,y-.025,-.05],[s*w*.95,y-.05,.02],[s*w*.7,y-.062,dz*.8]],.0072-.0002*i))}
 t.push(net2((x,y,z)=>{const c=.075+(.2-y)*.18;return max(el(x,y,z,0,.09,c,.021+.012*ss(.15,.19,y),.115,.03),abs(z-c)-.007)},[-.045,-.04,.05,.045,.22,.14],.0068));
 for(const s of[-1,1]){t.push(tube([[s*.02,.2,.075],[s*.08,.215,.06],[s*.14,.2,.02],[s*.19,.2,-.02]],.0092,12));
  t.push(net2((x,y,z)=>{const X=x*s,q=z+.128-(X-.1)*.45;let d=max(abs(q)-.005,-y+.02+(X>.1?(X-.1)*1.6:0),y-.17-(X-.06)*.3,.055-X,X-.165);d=sm(d,cap(X,y,z,.065,.15,-.145,.175,.185,-.075,.008),.01);return sm(d,el(X,y,z,.17,.165,-.075,.014,.02,.014),.012)},s>0?[.03,-.01,-.18,.2,.22,-.04]:[-.2,-.01,-.18,-.03,.22,-.04],.0068))}
 t.push(net2((x,y,z)=>{const X=abs(x);const a=(y+.2)*1.1,c=.065+a*.55;let d=max(abs(hypot(X-0,(z+.0)*1.05)-(.085+(y+.2)*.45))-.0065,y+.115-(z<0?.02:-.03)-X*.12,-.235-y,z-.045);d=sm(d,cap(X,y,z,.075,-.225,.0,.012,-.23,.06,.012,.011),.012);d=sm(d,el(X,y,z,.072,-.25,-.02,.018,.028,.018),.012);d=sub(d,el(X,y,z,.045,-.232,.02,.018,.016,.05),.004);return sm(d,el(X,y,z,0,-.19,-.085,.034,.06,.016),.012)},[-.17,-.29,-.14,.17,-.05,.09],.0072));
 boneGeo.torso=mergeGeometries(t);
 boneGeo.up=net2((x,y,z)=>{let d=cap(x,y,z,0,.13,0,.002,-.13,.004,.0155,.013);d=sm(d,el(x,y,z,-.013,.145,0,.029,.028,.028),.02);d=sm(d,el(x,y,z,.02,.135,.005,.015,.022,.017),.014);d=sm(d,cap(x,y,z,-.03,-.147,0,.03,-.147,0,.0145,.017),.022);return d},[-.06,-.19,-.05,.06,.19,.05],.0068);
 const f=[lb([-.017,.185,-.006],[-.02,-.075,0],.0118),lb([.02,.165,.006],[.02,-.075,0],.0105),place(tint(new THREE.SphereGeometry(.02,10,8)),-.017,.185,-.01)];
 for(let i=0;i<7;i++)f.push(place(tint(new THREE.IcosahedronGeometry(.0115,1)),(i%4-1.5)*.0165+(i>3?.008:0),-.088-(i>3?.0165:0),0));
 for(let i=0;i<4;i++){const q=(i-1.5)*.0255,l=[.9,1.04,1,.82][i];f.push(lb([q*.75,-.11,0],[q,-.148,0],.0058),lb([q,-.15,0],[q*1.08,-.13-.05*l,.005],.0053),lb([q*1.08,-.132-.05*l,.006],[q*1.1,-.13-.08*l,.02],.0046),lb([q*1.1,-.132-.08*l,.021],[q*1.1,-.13-.1*l,.036],.0038))}
 f.push(lb([.022,-.092,.003],[.05,-.108,.012],.0058),lb([.051,-.109,.013],[.064,-.128,.024],.005),lb([.064,-.129,.025],[.068,-.147,.036],.004));boneGeo.fore=mergeGeometries(f);
 const L=[net2((x,y,z)=>{let d=cap(x,y,z,.004,.12,0,0,-.045,.032,.016,.015);d=sm(d,el(x,y,z,-.024,.142,0,.023,.023,.023),.018);d=sm(d,el(x,y,z,.018,.135,0,.014,.022,.016),.014);return sm(d,cap(x,y,z,-.02,-.05,.032,.02,-.05,.032,.0165),.018)},[-.06,-.08,-.04,.06,.18,.065],.0068),lb([-.007,-.07,.034],[-.005,-.205,-.006],.0125),lb([.018,-.075,.026],[.016,-.205,-.012],.0068),place(tint(new THREE.SphereGeometry(.013,8,6)),0,-.045,.058),place(tint(new THREE.IcosahedronGeometry(.02,2)),0,-.235,-.028,0,0,0,.8,.8,1.35),place(tint(new THREE.IcosahedronGeometry(.018,2)),0,-.222,.005)];
 for(let i=0;i<4;i++){const q=(i-1.7)*.022;L.push(lb([q*.5,-.232,.025],[q,-.24,.09],.0062),lb([q,-.24,.092],[q*1.1,-.246,.125],.005),lb([q*1.1,-.246,.127],[q*1.12,-.25,.15],.004))}L.push(lb([.02,-.235,.02],[.05,-.243,.062],.0075),lb([.051,-.243,.064],[.07,-.247,.092],.0058));boneGeo.leg=mergeGeometries(L)}
export const boneMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,envMapIntensity:.6,side:THREE.DoubleSide});

/* ---------- blood ---------- */
export const splatTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),r=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();x.fillStyle='#fff';const blob=(X,Y,R)=>{x.beginPath();x.arc(X,Y,R,0,7);x.fill()};
 for(let i=0;i<9;i++){const a=r()*6.28,d=r()*14;blob(64+cos(a)*d,64+sin(a)*d,10+r()*12)}for(let i=0;i<16;i++){const a=r()*6.28,d=26+r()*30,R=1+r()*4.5;blob(64+cos(a)*d,64+sin(a)*d,R);x.lineWidth=R*.8;x.strokeStyle='#fff';if(i%2){x.beginPath();x.moveTo(64,64);x.lineTo(64+cos(a)*d*.8,64+sin(a)*d*.8);x.stroke()}}
 return new THREE.CanvasTexture(c)})();
export const bloodMat=new THREE.MeshStandardMaterial({color:0x780303,roughness:.16,envMapIntensity:.5});
export const splatMat=new THREE.MeshStandardMaterial({color:0x5e0202,roughness:.22,envMapIntensity:.35,alphaMap:splatTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
export const capGeo=mergeGeometries([place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,0,0,0,1,.16,1),place(G(new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57),0x4a0508),0,0,0,Math.PI,0,0,1,.16,1)]);
export const capMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,envMapIntensity:.8});
