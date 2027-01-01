// World: the Hollow (hub cavern) and the Deep (seeded cave maze)
import {THREE,V3,G,Batch,surfaceNets,sculpt,smin,ell,caps,noise,fbm,rng32,rnd,clamp,lerp,smooth,U,caveMat,propMat,metalMat,gemMat,softMat,glow,sign,scene,isQuest,puff} from './core.js';
import {Ape,makeItem,makeMon,makePick,MONS,SHOP,RAR,furBall} from './chars.js';
import {blockTop,blockOut} from './worlds.js';
import {placeAir,solidAir,buildPlace,selfLit,solidClear,solidTop,land,outAir,rimOut,RIM} from './places.js';
import {ZONES,zoneMap} from './rooms.js';
import {layout,build as fillAreas,inArea} from './arenas.js';
const PI=Math.PI,UP=V3(0,1,0);
export const hub=new THREE.Group(),deep=new THREE.Group();scene.add(hub,deep);
export let MC=9,MR=7;/* the size of the maze. Each map sets its own */
export const CS=7,MY=-26,ST={c:1,r:3},MX0=-(ST.c+.5)*CS,MZ0=-(ST.r+.5)*CS,PIT=4.6;
export const cellX=c=>MX0+(c+.5)*CS,cellZ=r=>MZ0+(r+.5)*CS;
export const cellOf=(x,z)=>({c:clamp(Math.floor((x-MX0)/CS),0,MC-1),r:clamp(Math.floor((z-MZ0)/CS),0,MR-1)});
export const boxes=[];export const emit=[];export const ticks=[];
const box=(x,y,z,w,h,d,o={})=>{const b={x0:x-w/2,x1:x+w/2,y0:y,y1:y+h,z0:z-d/2,z1:z+d/2,...o};boxes.push(b);return b;};
export const addBox=(x,y,z,w,h,d)=>box(x,y,z,w,h,d);export const light=(p,color,i=1,r=12,zone='hub')=>emit.push({p,c:new THREE.Color(color),i,r,zone,s:1});

/* ================= AIR FIELDS (positive = open space). Drives visuals and collision ================= */
const ALC=[[-30,4,-7,10],[30,4,-7,10],[24,4,21,9],[-25,4,22,10],[0,5,-34,9.5]];
export function hubAir(x,y,z){let d=(1-Math.sqrt((x/35)**2+(y/27)**2+(z/35)**2))*24+(fbm(x*.085+9,y*.085,z*.085)-.5)*9;
 for(const a of ALC)d=Math.max(d,a[3]-Math.hypot(x-a[0],y-a[1],z-a[2])+(noise(x*.5,y*.5,z*.5)-.5)*1.4);
 return Math.min(d,Math.max(y,PIT-Math.hypot(x,z)+(y<-.6?(noise(x*.7,y*.5,z*.7)-.5)*.7:0)));}
/* the maps you can vote for. The first is the cave, which stays for mining and horror. b: baked light, h: sky light, f: fog, c: fog colour */
export const MAPS=[
 {n:'The Deep',d:'The mine'},
 {n:'Factory',d:'Boilers, belts and crates',id:'fac',st:'box',H:5.4,door:3.3,gap:[1.35,2.1],uv:2.7,fuv:3.5,cuv:4,loops:26,amb:{b:.5,h:.24,f:.032,c:0x0b0f13,k:.5,l:.6},self:.9},
 {n:'Backrooms',d:'Huge. Pools, pipes and red rooms',id:'back',st:'box',size:[15,11],H:4.8,door:9,gap:[1.05,3],uv:2,fuv:2.4,cuv:2.4,loops:95,amb:{b:.36,h:.3,f:.042,c:0x34301c,k:.25,l:.3},self:.9},
 {n:'Canyon',d:'Cliffs and rope bridges at sunset',id:'can',st:'canyon',rad:[2.7,3.7,.4],tube:2.3,loops:24,amb:{b:.25,h:.45,f:.013,c:0x8a5638,k:.9,l:.15},self:1},
 {n:'Forest',d:'Dark pines, lanterns and fog',id:'for',st:'forest',rad:[2.7,3.8,.45],tube:2.1,loops:26,amb:{b:.55,h:.42,f:.036,c:0x0d1a24,k:.45},self:.62},
 {n:'Facility',d:'Secret lab. Something got out',id:'fcl',st:'box',size:[11,8],H:3.6,door:2.75,gap:[1.25,1.75],uv:3.6,fuv:2.4,cuv:2.4,loops:36,amb:{b:.34,h:.28,f:.036,c:0x10161a,k:.35,l:.45},self:.8},
 {n:'School',d:'Lockers, classrooms, nobody home',id:'sch',st:'box',size:[11,8],H:3.4,door:2.65,gap:[1.15,1.9],uv:3.4,fuv:2.8,cuv:2.4,loops:36,amb:{b:.36,h:.24,f:.042,c:0x14140f,k:.3,l:.5},self:.75},
 {n:'Jungle',d:'Climb the treehouses, cross the bridges',id:'jun',st:'forest',size:[10,8],rad:[3,3.9,.5],tube:2.3,loops:34,amb:{b:.4,h:.6,f:.02,c:0x5a7a4a,k:1,l:.2},self:.8},
 {n:'Asylum',d:'Scary. The patients never left',id:'asy',st:'box',size:[10,8],H:3.3,door:2.5,gap:[1.05,1.5],uv:3.3,fuv:2.6,cuv:3,loops:30,amb:{b:.36,h:.13,f:.06,c:0x070b08,k:.15,l:.8,fl:1},self:.5,scary:1},
 {n:'Haunted Mansion',d:'Scary. The paintings are watching',id:'man',st:'box',size:[10,8],H:4.4,door:2.95,gap:[1.2,1.8],uv:4.4,fuv:2.6,cuv:4,loops:30,amb:{b:.42,h:.13,f:.05,c:0x0a0608,k:.18,l:.7,fl:1},self:.5,scary:1},
 {n:'Graveyard',d:'Scary. Do not wake them up',id:'grv',st:'forest',size:[10,8],rad:[2.9,3.9,.5],tube:2.2,loops:32,amb:{b:.5,h:.3,f:.05,c:0x141e20,k:.5,l:.6},self:.55,scary:1},
 {n:'Endless Halls',d:'Scary. A hotel with no way out',id:'hal',st:'hall',size:[13,9],rad:[1.6,3.28,.24],loops:46,amb:{b:.3,h:.12,f:.055,c:0x0a0706,k:.18,l:.6,fl:1},self:.55,scary:1},
 {n:'Crystal Caves',d:'Giant glowing caves and lakes',id:'cav',st:'cave',size:[11,8],rad:[2.9,4.3,.45],loops:34,amb:{b:.36,h:.2,f:.034,c:0x0a1018,k:.3,l:.4},self:.6},
 {n:'Old Mines',d:'Rails, dynamite and dark tunnels',id:'min',st:'mine',size:[11,8],rad:[2.5,3.3,.35],loops:32,amb:{b:.36,h:.15,f:.05,c:0x0e0a08,k:.25,l:.55},self:.6},
 {n:'Block World',d:'Minecraft style. Castles and hills',id:'blk',st:'block',size:[10,8],rad:[2,3.5,.5],loops:32,amb:{b:.34,h:.62,f:.014,c:0xb08c78,k:1,l:.2},self:.8}];
export let mapId=0,TH=MAPS[0];
let open=[],rad=[];
export const maze=()=>open;
const tube=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?clamp(((x-ax)*dx+(z-az)*dz)/l,0,1):0;return[Math.hypot(x-ax-dx*t,z-az-dz*t),t];};
const solids=[],K={get TH(){return TH;},get open(){return open;},get rad(){return rad;},MX0,MZ0,CS,get MC(){return MC;},get MR(){return MR;},MY,ST,cellX,cellZ,solids,cH:null,zn:null,get pads(){return pads;},box:(...a)=>box(...a),beam:(...a)=>beam(...a),hit:(...a)=>hit(...a),cluster:(...a)=>cluster(...a),get R2sd(){return seed%61;},water:()=>waterM,goo:()=>gooM,gaps:[],gap:(r,c,k)=>K.gaps[r]?.[c]?.[k]||1.5};
const lightAir=(x,y,z)=>Math.min(placeAir(K,x,y,z),y-MY);
export function deepAir(x,y,z){if(TH.st)return solidAir(solids,x,y,z,MY,TH.st==='canyon'||TH.st==='forest'?outAir(K,x,y,z):Math.min(placeAir(K,x,y,z),y-MY));const vy=(y-MY-1.5)*.84;let d=-6;const C=Math.floor((x-MX0)/CS),R=Math.floor((z-MZ0)/CS);
 for(let r=R-1;r<=R+1;r++)for(let c=C-1;c<=C+1;c++){if(r<0||c<0||r>=MR||c>=MC||!open[r])continue;const cx=cellX(c),cz=cellZ(r),q=rad[r][c],o=open[r][c];
  d=Math.max(d,q-Math.hypot(x-cx,vy,z-cz));if(o.e){const[a]=tube(x,z,cx,cz,cx+CS,cz);d=Math.max(d,2.25-Math.hypot(a,vy));}if(o.s){const[a]=tube(x,z,cx,cz,cx,cz+CS);d=Math.max(d,2.25-Math.hypot(a,vy));}}
 {const e=inArea(K,R,C,x,z)-.9;if(e>-2)d=Math.max(d,Math.min(e-Math.max(0,y-MY-2)*.4,2.4+2.9*smooth(0,4.5,e)-(y-MY)));}
 if(y>MY)d=Math.max(d,PIT-.3-Math.hypot(x,z));
 d+=(noise(x*.55,y*.55+5,z*.55)-.5)*1.3;return Math.min(d,y-MY);}
/* the ground under a point in the mine: paths, grassy banks, cliff tops, blocks, crates, and the top of the edge cliff */
export function ground(x,y,z){if(!mapId)return MY;const up=y-MY;let h=TH.st==='block'?blockTop(x,up,z):TH.st==='canyon'||TH.st==='forest'?land(K,x,up,z):0;if(K.bd&&up>RIM-.5&&Math.min(x-K.bd.x0,K.bd.x1-x,z-K.bd.z0,K.bd.z1-z)<.9)h=Math.max(h,RIM);return solidTop(solids,x,y,z,MY,MY+h);}
/* the land itself, for the ones who never leave it */
export const landY=(x,z)=>mapId&&TH.st==='forest'?MY+land(K,x,0,z):MY;
/* over the edge of the map */
export const offMap=p=>mapId&&p.y<-7&&(TH.st==='block'?blockOut(p.x,p.z):rimOut(K,p.x,p.z));
/* the sandbox arena sits far to the side of everything else */
export const SX=200,sand=new THREE.Group();sand.visible=false;scene.add(sand);
export function sandAir(x,y,z){const a=x-SX;return Math.min((1-Math.sqrt((a/25)**2+(y/14)**2+(z/25)**2))*12+(fbm(x*.1,y*.1+4,z*.1)-.5)*6,y);}
/* two shop rooms, also off to the side: monsters at z=80, cosmetics at z=-80 */
export const ROOM={m:{x:SX,z:80,hx:20.6,hz:8.6},c:{x:SX,z:-80,hx:17,hz:19},x:{x:SX,z:-160,hx:9,hz:6},h:{x:SX,z:-240,hx:9,hz:16.5,H:4.6},w:{x:SX,z:-330,hx:44,hz:30,H:28},d:{x:SX,z:-420,hx:13,hz:15,H:8}},CEIL=4.5,HALL={x:SX,z:160,hx:10,hz:8},PICK={x:SX+32,z:160,hx:20,hz:8};
const boxAir=(q,x,z)=>Math.min(q.hx-Math.abs(x-q.x),q.hz-Math.abs(z-q.z)),lobAir=(x,y,z)=>Math.min(Math.max(boxAir(HALL,x,z),boxAir(PICK,x,z),Math.min(2.6-Math.abs(x-(SX+11)),1.4-Math.abs(z-160),2.9-y)),y,CEIL-y);
export const roomOf=z=>z>0?ROOM.m:z<-380?ROOM.d:z<-280?ROOM.w:z<-200?ROOM.h:z<-120?ROOM.x:ROOM.c;
export const roomAir=(x,y,z)=>{if(z>120)return lobAir(x,y,z);const q=roomOf(z);return Math.min(q.hx-Math.abs(x-q.x),q.hz-Math.abs(z-q.z),y,(q.H||CEIL)-y);};
export const zone=p=>p.x>120?(p.z>120?'lroom':p.z>50?'mroom':p.z<-380?'duroom':p.z<-280?'waroom':p.z<-200?'hroom':p.z<-120?'xroom':p.z<-50?'croom':'sand'):p.y<-8?'deep':'hub';
export const air=(x,y,z)=>x>120?(Math.abs(z)>50?roomAir(x,y,z):sandAir(x,y,z)):y>-7?hubAir(x,y,z):deepAir(x,y,z);

/* ================= LIGHT BAKING ================= */
function bake(geo,zone,colorFn,airF){const p=geo.attributes.position,n=geo.attributes.normal,N=p.count,B=new Float32Array(N*3),C=new Float32Array(N*3),L=emit.filter(e=>e.zone===zone),c=new THREE.Color();
 for(let i=0;i<N;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);const ao=clamp(.35+airF(x+nx*1.4,y+ny*1.4,z+nz*1.4)*.5,.25,1);colorFn(c,x,y,z,nx,ny,nz);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;let r=0,g=0,b=0;
  for(const e of L){const dx=e.p.x-x,dy=e.p.y-y,dz=e.p.z-z,D=Math.hypot(dx,dy,dz);if(D>e.r*1.6)continue;const nl=(dx*nx+dy*ny+dz*nz)/(D||1)*.75+.3;if(nl<=0)continue;let f=smooth(e.r*1.6,0,D);f=f*f*nl*e.i*3.4;if(f<.01)continue;
   if(D>3){if(airF(x+dx*.5,y+dy*.5,z+dz*.5)<-.3)continue;if(airF(x+dx*.25,y+dy*.25,z+dz*.25)<-.3||airF(x+dx*.75,y+dy*.75,z+dz*.75)<-.3)f*=.25;}
   r+=e.c.r*f;g+=e.c.g*f;b+=e.c.b*f;}
  B[i*3]=r;B[i*3+1]=g;B[i*3+2]=b;}
 geo.setAttribute('color',new THREE.BufferAttribute(C,3));geo.setAttribute('baked',new THREE.BufferAttribute(B,3));return geo;}
/* march along a direction until rock; returns surface point + normal into the air */
function hit(o,d,f,max=60){const p=o.clone();for(let t=0;t<max;){const a=f(p.x,p.y,p.z);if(a<.05)break;const s=Math.max(.12,a*.55);p.addScaledVector(d,s);t+=s;}const e=.3,n=V3(f(p.x+e,p.y,p.z)-f(p.x-e,p.y,p.z),f(p.x,p.y+e,p.z)-f(p.x,p.y-e,p.z),f(p.x,p.y,p.z+e)-f(p.x,p.y,p.z-e)).normalize();return{p,n};}
const q0=new THREE.Quaternion();
export function cluster(b,p,n,s,color,R=Math.random,k=7){for(let i=0;i<k;i++){const a=i*2.4,sp=i?.25+R()*.55:0,d=n.clone().add(V3(Math.cos(a)*sp,(R()-.5)*sp,Math.sin(a)*sp)).normalize(),h=s*(i?.35+R()*.55:1.1);const o=V3(Math.cos(a),(R()-.5),Math.sin(a)).multiplyScalar(i?s*.16:0);b.add(G.gem,color,{p:[p.x+o.x-n.x*.1*s,p.y+o.y-n.y*.1*s,p.z+o.z-n.z*.1*s],q:q0.clone().setFromUnitVectors(UP,d),s:[h*.24,h,h*.24],glow:.42+R()*.4});}}
export const flow=(c1,c2,o=1)=>new THREE.ShaderMaterial({transparent:o<1,side:THREE.DoubleSide,uniforms:{t:U.t,a:{value:new THREE.Color(c1)},b:{value:new THREE.Color(c2)},o:{value:o}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float t,o;uniform vec3 a,b;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=v*vec2(9.,5.);float k=n(p+vec2(0,t*1.4))*.6+n(p*2.3+vec2(t*.2,t*2.2))*.4;k=smoothstep(.25,.8,k);gl_FragColor=vec4(mix(a,b,k)*(.7+k*1.6),o);#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace(';#include',';\n#include')});
export const lava=flow(0xa81400,0xffa21a);
const still=(c1,c2,o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,a:{value:new THREE.Color(c1)},b:{value:new THREE.Color(c2)},o:{value:o}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform float t,o;uniform vec3 a,b;varying vec3 w;void main(){vec2 p=w.xz*1.7;float k=0.;for(int i=0;i<3;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.5+f),cos(p.x*1.2-t*.4+f*2.));k+=abs(sin(p.x)*cos(p.y));}k=pow(1.-k/3.,3.);gl_FragColor=vec4(mix(a,b,k),o+k*.4);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),waterM=still(0x1a8a9a,0xc8ffff,.42),gooM=flow(0x0c5a2c,0x4affa0,.5);
const beam=(r0,r1,h,color,o=.1)=>new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},o:{value:o},t:U.t},vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float o,t;varying vec2 v;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),e)),2.);gl_FragColor=vec4(c,f*o*v.y*(1.-v.y)*4.*(.85+.15*sin(t+v.x*30.)));}'}));

/* ================= HUB ================= */
export const pads=[];      // bouncy mushrooms {x,y,z,r,v,g}
export const gates={};     // named spots used by the game
export const npcs=[];
export let stage=null,track=null,carts=[];
export const chest={},shows=[],cages=[],outfits=[];
const SH=[0x3fe0ff,0xc05bff,0xff4fa8,0x5dffb0];
export function buildHub(){
 const b=new Batch(),m=new Batch(),e=new Batch(),R=rng32(5);
 /* ---- lights first so the rock can be baked ---- */
 const spots=[];for(let i=0;i<30;i++){const a=i*2.399+.3,el=-.05+R()*1.05;const h=hit(V3(0,3,0),V3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),hubAir);if(h.p.y<-.5)continue;const col=SH[i%4],s=1.6+R()*3.4;spots.push([h,s,col]);light(h.p.clone().addScaledVector(h.n,s*.8),col,.62+s*.16,8+s*2);}
 light(V3(-19,4,17),0xff5a10,1.7,18);light(V3(-23,10,22),0xff5a10,1,13);light(V3(0,5,-27),0xff1c10,1.6,16);light(V3(0,-2,0),0x37c8ff,1.3,12);light(V3(0,13,0),0xffc27a,1.2,20);light(V3(-29,6,-7),0xff4fc8,.8,12);light(V3(27,4,-6),0x7dff5a,1.2,13);light(V3(21,3,18),0xff8a2a,1.35,12);light(V3(0,7,22),0xbfd0ff,.9,16);
 const geo=surfaceNets([-41,-7.2,-45],[41,29,41],isQuest?1.05:.82,hubAir);
 const A=new THREE.Color(0x3d3658),B2=new THREE.Color(0x5e5378),MOSS=new THREE.Color(0x1f6e66),FL=new THREE.Color(0x4a4560);
 bake(geo,'hub',(c,x,y,z,nx,ny,nz)=>{const s=noise(x*.12,y*.8+fbm(x*.1,y*.1,z*.1)*4,z*.12);c.copy(A).lerp(B2,s);if(ny>.55){c.lerp(y<.4?FL:MOSS,.75);if(y<.4)c.lerp(MOSS,smooth(.52,.68,noise(x*.22,3,z*.22))*.85);}else if(ny>0)c.lerp(MOSS,ny*.5*noise(x*.3,y*.3,z*.3));},hubAir);
 hub.add(new THREE.Mesh(geo,caveMat));
 for(const [h,s,c] of spots)cluster(e,h.p,h.n,s,c,R,8);
 // stalactites + columns
 for(let i=0;i<70;i++){const a=R()*7,r=6+R()*25;const h=hit(V3(Math.cos(a)*r,3,Math.sin(a)*r),UP,hubAir);if(h.p.y>29)continue;const l=1+R()*4.5;b.add(new THREE.ConeGeometry(.25+l*.13,l,6),0x4a4168,{p:[h.p.x,h.p.y-l/2+.5,h.p.z],r:[PI,R()*6,0],c2:0x342d4e});}
 // floor detail: pebbles, glow grass
 for(let i=0;i<130;i++){const a=R()*7,r=8+R()*25,x=Math.cos(a)*r,z=Math.sin(a)*r;if(hubAir(x,1,z)<1)continue;if(i%3)b.add(G.dod,0x5a5274,{p:[x,.05,z],r:[R()*3,R()*3,0],s:[.12+R()*.25,.1+R()*.16,.15+R()*.2]});else for(let k=0;k<5;k++)b.add(G.cone5,0x2fd0a8,{p:[x+R()*.5,.16,z+R()*.5],r:[(R()-.5)*.6,0,(R()-.5)*.6],s:[.03,.32+R()*.3,.03],glow:.5});}
 /* ---- pit rim + giant drill rig ---- */
 for(let i=0;i<26;i++){const a=i/26*PI*2,r=PIT+.55;b.add(G.dod,i%2?0x6a6086:0x574e72,{p:[Math.cos(a)*r,.02,Math.sin(a)*r],r:[i,i*2,0],s:[.62,.2,.5]});}
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4,x=Math.cos(a)*7.2,z=Math.sin(a)*7.2;const D=V3(-x*.62,15,-z*.62),L=D.length();const q=new THREE.Quaternion().setFromUnitVectors(UP,D.clone().normalize());m.add(new THREE.BoxGeometry(.5,L,.5).translate(0,L/2,0),0xd08a1c,{p:[x,0,z],q});m.add(G.box,0x3a3a46,{p:[x,.25,z],s:[1.5,.5,1.5],r:[0,-a,0]});box(x,0,z,1.4,.5,1.4);box(x*.95,0,z*.95,.8,2.2,.8);
  for(let k=1;k<4;k++){const t=k/4,y=15*t,w=7.2*(1-.62*t),a2=a+PI/2,P=V3(Math.cos(a)*w,y,Math.sin(a)*w),Q=V3(Math.cos(a2)*w,y,Math.sin(a2)*w);const d=Q.clone().sub(P),l=d.length();m.add(new THREE.BoxGeometry(.2,l,.2).translate(0,l/2,0),0x8a5a14,{p:P.toArray(),q:new THREE.Quaternion().setFromUnitVectors(UP,d.normalize())});e.add(G.ball,0xffd890,{p:[P.x*1.06,y,P.z*1.06],s:.16,glow:2.4});}}
 m.add(G.cyl,0x4a4a58,{p:[0,15.2,0],s:[3.1,.7,3.1]});m.add(G.cyl,0xd08a1c,{p:[0,16.1,0],s:[1.7,1.3,1.7]});m.add(G.cyl6,0x4a4a58,{p:[0,20,0],s:[.35,8,.35]});
 const dr=new Batch();for(let i=0;i<13;i++){const k=1-i/13;dr.add(new THREE.CylinderGeometry(1.75*k+.12,1.75*(k-1/13)+.06,.52,8),i%2?0x6d7688:0xc4cddc,{p:[0,-i*.5,0],r:[0,i*.36,0]});for(let j=0;j<4;j++){const a=i*.62+j*PI/2;dr.add(G.gem,0xff8a1a,{p:[Math.cos(a)*(1.7*k+.05),-i*.5,Math.sin(a)*(1.7*k+.05)],q:new THREE.Quaternion().setFromUnitVectors(UP,V3(Math.cos(a),-.5,Math.sin(a)).normalize()),s:[.13,.34,.13],glow:1.1});}}
 const drill=dr.mesh(metalMat);drill.position.y=14.3;hub.add(drill);
 const gear=(r,n)=>{const g=new Batch().add(G.cyl,0xb87a1c,{s:[r,.3,r]}).add(G.cyl,0x4a4a58,{s:[r*.35,.42,r*.35]});for(let i=0;i<n;i++){const a=i/n*PI*2;g.add(G.box,0xb87a1c,{p:[Math.cos(a)*r,0,Math.sin(a)*r],r:[0,-a,0],s:[r*.3,.3,r*.22]});}return g.mesh(metalMat);};
 const g1=gear(1.5,12),g2=gear(.95,8);g1.position.set(3.1,16.2,0);g2.position.set(-2.7,16.2,.4);hub.add(g1,g2);
 const pb=beam(PIT*.95,PIT*.8,15,0x4fd0ff,.17);pb.position.y=1;hub.add(pb);
 ticks.push((t,dt)=>{drill.rotation.y+=dt*2.4;drill.position.y=14.3+Math.sin(t*.8)*.5;g1.rotation.y+=dt*1.2;g2.rotation.y-=dt*1.9;});
 /* ---- lava falls ---- */
 const lf=new THREE.PlaneGeometry(5,17,8,12);{const P=lf.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setZ(i,Math.cos(P.getX(i)*.6)*.8+Math.max(0,-y)*.12);}}const LF=new THREE.Mesh(lf,lava);LF.position.set(-26.5,8,24.5);LF.rotation.y=2.32;hub.add(LF);
 const LP=new THREE.Mesh(new THREE.CircleGeometry(6.2,36).rotateX(-PI/2),lava);LP.position.set(-22,.1,20.5);hub.add(LP);gates.lava={x:-22,z:20.5,r:5.9};
 for(let i=0;i<34;i++){const a=i/34*PI*2;b.add(G.dod,0x1c1418,{p:[-22+Math.cos(a)*6.4,.1,20.5+Math.sin(a)*6.4],r:[i,i,0],s:[.7,.45,.6]});}
 const lg=glow(0xff5a10,20,.33);lg.position.set(-23,5,21);hub.add(lg);
 let em=0;ticks.push((t,dt)=>{em-=dt;if(em<0){em=.09;puff(V3(-22+rnd(-5,5),.3,20.5+rnd(-5,5)),[0xff3a08,0xffa21a],{sp:.4,v:V3(0,rnd(1,3.4),0),g:-.4,size:.05,life:2.4,hot:3});}});
 /* ---- gate of Old Gnash: horror ---- */
 const skull=sculpt([-5.6,-1,-4.2],[5.6,10,5],.3,(x,y,z)=>{const X=Math.abs(x);let d=ell(X,y,z,0,6,-1,4,3.6,3.2);d=smin(d,caps(X,y,z,[0,4.9,1],[0,4.2,3.4],2.2,1.5),1);d=smin(d,caps(X,y,z,[0,7,1.6],[2.7,6.6,.9],.8,.7),.6);d=smin(d,ell(X,y,z,3.3,3,-1,1.2,3.2,1.8),1);d=Math.max(d,-ell(X,y,z,1.6,5.9,1.9,1,.75,1.5));d=Math.max(d,-ell(X,y,z,.5,4.6,4.8,.35,.5,.8));d=Math.max(d,-ell(X,y,z,0,.8,0,2.25,3.1,9));return d+(noise(x*1.5,y*1.5,z*1.5)-.5)*.35;},(x,y,z)=>{const n=noise(x*2,y*2,z*2);return[n>.62?0x8a7a6a:0xb8a68c,0,0,clamp(.35+y*.09,.3,1)];});
 const SK=new THREE.Mesh(skull,softMat);SK.position.set(0,0,-27.5);hub.add(SK);const eyes=[];for(const s of[-1,1]){e.add(G.sph,0xff1c08,{p:[s*1.6,5.9,-26.4],s:.5,glow:4});const o=glow(0xff1c08,5,.7);o.position.set(s*1.6,5.9,-25.2);hub.add(o);eyes.push(o);}
 for(let i=-4;i<=4;i++){if(!i)continue;const big=Math.abs(i)===3;b.add(G.cone5,0xe8dcc0,{p:[i*.47,3.45-Math.abs(i)*.24-(big?.5:0),-24.4-Math.abs(i)*.32],r:[PI,0,0],s:[big?.3:.19,big?2.1:.9,big?.3:.19]});}
 for(const s of[-1,1]){box(s*3.6,0,-28,2.4,6,4);for(let k=0;k<4;k++)b.add(G.cone5,0xc8b898,{p:[s*(3.4+k*1.2),1.2-k*.1,-22.5+k*.9],r:[.3,0,s*-.35],s:[.35,2.8+k*.4,.35]});}
 const vo=new THREE.Mesh(new THREE.CircleGeometry(2.5,24).scale(1,1.25,1),flow(0x200000,0x8a0a04));vo.position.set(0,.8,-28.2);hub.add(vo);box(0,0,-29,5,5,1);gates.horror=V3(0,0,-23);
 const hs=sign('THE MAW','#ff3322',1.7);hs.position.set(0,10.4,-24.5);hub.add(hs);ticks.push(t=>{const k=Math.sin(t*1.3)>-.95?.6+.15*Math.sin(t*3):.05;eyes.forEach(o=>o.material.opacity=k);});
 /* ---- Drip Cave: cosmetics ---- */
 const X=-26.5,Z=-6;b.add(new THREE.CylinderGeometry(2.6,2.9,.35,32),0x2a1f3e,{p:[X,.17,Z]});e.add(G.tor(2.65,.07,PI*2,48),0xff4fc8,{p:[X,.36,Z],r:[PI/2,0,0],glow:1.5});e.add(G.tor(1.5,.04,PI*2,40),0x3fe0ff,{p:[X,.37,Z],r:[PI/2,0,0],glow:1.5});box(X,0,Z,4.4,.35,4.4);
 stage={p:V3(X,.35,Z),a:new Ape({})};stage.a.g.position.copy(stage.p);hub.add(stage.a.g);const sb=beam(1.5,2.4,6.5,0xff7ad8,.035);sb.position.set(X,3.6,Z);hub.add(sb);
 [['head','blackhole'],['back','dragon'],['head','halo'],['back','shards'],['head','volcano'],['head','drill']].forEach(([s,id],i)=>{const a=-2.35+i*.5+(i>2?.42:0)+PI,x=X+Math.cos(a)*5.1,z=Z+Math.sin(a)*5.1;m.add(G.cyl,0x3a3450,{p:[x,.45,z],s:[.62,.9,.62]});e.add(G.tor(.6,.035,PI*2,28),SH[i%4],{p:[x,.92,z],r:[PI/2,0,0],glow:3});const gl=new THREE.Mesh(new THREE.CylinderGeometry(.58,.58,1.8,20,1,true),new THREE.MeshStandardMaterial({color:0xaaddff,transparent:true,opacity:.12,roughness:.05,side:THREE.DoubleSide,depthWrite:false}));gl.position.set(x,1.85,z);hub.add(gl);const it=makeItem(s,id);const w=new THREE.Group();shows.push({s,id,p:V3(x,0,z)});it.scale.setScalar(s==='back'?.62:1.25);if(s==='back')it.position.z=-.15;w.add(it);w.position.set(x,1.75,z);hub.add(w);box(x,0,z,1.2,2.8,1.2);ticks.push((t,dt)=>{w.rotation.y+=dt*.8;it.userData.tick?.(t,dt,null);});});
 /* dressed-up mannequins: buy the whole outfit */
 [['Lava King',{fur:'lava',head:'volcano',back:'dragon',face:'grill',trail:'fire'}],['Void Lord',{fur:'galaxy',head:'blackhole',back:'shards',face:'laser',trail:'star'}],['Frost Wizard',{fur:'ice',head:'wizard',back:'cape',face:'monocle',trail:'bubble'}]].forEach(([n,w],i)=>{const x=-18.6+i*.4,z=-10.6+i*4.6,a=new Ape(w,isQuest?4:9);b.add(G.cyl,0x2a1f3e,{p:[x,.2,z],s:[1,.4,1]});e.add(G.tor(1,.05,PI*2,36),[0xff5a10,0xc05bff,0x8ae8ff][i],{p:[x,.4,z],r:[PI/2,0,0],glow:2.4});a.g.position.set(x,.4,z);a.g.rotation.y=-PI/2+.35*(1-i);hub.add(a.g);const sb=beam(.95,1.15,4,[0xff7a3a,0xb06bff,0x9ae8ff][i],.07);sb.position.set(x,2.3,z);hub.add(sb);box(x,0,z,1.3,1.8,1.3);outfits.push({n,w,p:V3(x,0,z)});ticks.push((t,dt)=>{a.idle(t+i*2,dt,0,{flex:i===0,wave:i===2});a.tick(t,dt);});});
 const ds=sign('DRIP CAVE','#ff5ad0',2);ds.position.set(-23.5,7.4,-5.5);ds.rotation.y=1.38;hub.add(ds);gates.drip=V3(-23.2,0,-5.2);
 /* ---- Beast Den: monsters ---- */
 portal(hub,V3(25.5,0,-6),-PI/2,0xff5a6a,null,'mroom',2.4);portal(hub,V3(12.4,0,16.4),-1.95,0xff5a6a,'MONSTER SHOP','mroom');portal(hub,V3(-12.4,0,16.4),1.95,0xff7ad8,'COSMETIC SHOP','croom');
 for(const s of[-1,1]){const P=[];for(let k=0;k<9;k++){const u=k/8;P.push([20.3+Math.sin(u*PI)*.4,u*7.2,-6+s*(4.6-u*u*4.3)]);}b.add(G.tube(P,.34,24),0xe2d4b4);}
 const bs=sign('MONSTER SHOP','#8dff5a',1.9);bs.position.set(20.2,8.2,-6);bs.rotation.y=-PI/2;hub.add(bs);gates.beast=V3(21.6,0,-5.4);
 /* ---- The Forge: pickaxes + TNT ---- */
 b.add(sculpt([-2.6,-.4,-2],[2.6,4.6,2],.24,(x,y,z)=>{let d=ell(x,y,z,0,1.5,0,2.1,2.6,1.6);d=smin(d,caps(x,y,z,[0,3,-.2],[0,4.6,-.3],.9,.7),.5);d=Math.max(d,-ell(x,y,z,0,1,1.4,1,1.05,1.1));return d+(noise(x*3,y*3,z*3)-.5)*.25;},(x,y,z)=>[noise(x*4,y*4,z*4)>.5?0x54424a:0x3c3038,0]),0,{keep:1,p:[25.6,0,22.6],r:[0,-2.33,0]});e.add(G.sph,0xff6a10,{p:[25,.9,21.9],s:[.8,.55,.8],glow:2.6});const fo=glow(0xff7a18,6,.55);fo.position.set(24.4,1.3,21.3);hub.add(fo);box(25.6,0,22.6,3.4,4,3.4);
 m.add(G.box,0x5a606e,{p:[21.3,.78,22.6],r:[0,.6,0],s:[1.3,.3,.5]});m.add(G.box,0x484d5a,{p:[21.3,.45,22.6],r:[0,.6,0],s:[.5,.5,.34]});m.add(G.cone,0x5a606e,{p:[22.05,.82,22.1],r:[0,.6,-PI/2],s:[.2,.7,.22]});b.add(G.cyl,0x5a3a20,{p:[21.3,.13,22.6],s:[.6,.28,.6]});box(21.3,0,22.6,1.2,.95,1);
 for(let i=0;i<6;i++){const p=makePick(i);p.position.set(26.2+(i%3-1)*.05,0,14.4+i*.95);p.position.x=27.2-Math.abs(i-2.5)*.28;p.position.y=1.15;p.rotation.set(0,-PI/2,0);p.scale.setScalar(1.35);hub.add(p);b.add(G.box,0x4a3222,{p:[p.position.x+.2,1.4,p.position.z],s:[.1,1.9,.7]});ticks.push(t=>{p.position.y=1.15+Math.sin(t*2+i)*.05;});}
 for(let i=0;i<9;i++){const x=20.6+(i%3)*.34,z=25.2+(i/3|0)*.34;b.add(G.cyl,0xd4202a,{p:[x,.35,z],s:[.13,.7,.13]});b.add(G.cyl,0xf0e2c0,{p:[x,.36,z],s:[.135,.2,.135]});e.add(G.ball,0xffd23a,{p:[x,.76,z],s:.035,glow:3});}
 const fs=sign('THE FORGE','#ffa02a',1.7);fs.position.set(21.8,6.5,19);fs.rotation.y=-2.33;hub.add(fs);gates.forge=V3(20.6,0,18.2);let sp=0;ticks.push((t,dt)=>{sp-=dt;if(sp<0){sp=rnd(.8,2);puff(V3(21.3,1,22.6),[0xffd23a,0xff8a1a,0xffffff],{n:9,sp:2.6,size:.022,life:.7,hot:4});}});
 /* ---- bounce mushrooms up to floating islands ---- */
 const mush=(x,z,s,v,c)=>{const y=0,g=new THREE.Group();g.position.set(x,y,z);const q=new Batch().add(new THREE.CylinderGeometry(.22,.42,1,9),0xe6dcf0,{p:[0,.5,0],glow:.1}).add(G.hemi,c,{p:[0,.85,0],s:[1.25,.7,1.25],glow:.55}).add(new THREE.CylinderGeometry(1.24,.3,.22,18),0xf0e0ff,{p:[0,.78,0],glow:.35});for(let i=0;i<9;i++){const a=i*2.4,r=.25+i*.1;q.add(G.ball,0xffffff,{p:[Math.cos(a)*r,.85+.7*Math.sqrt(Math.max(0,1-(r/1.25)**2)),Math.sin(a)*r],s:.09,glow:1.2});}g.add(q.mesh(softMat),(()=>{const o=glow(c,4*s,.25);o.position.y=1;return o;})());g.scale.setScalar(s);hub.add(g);const P={x,y:1.45*s,z,r:1.25*s,v,g,s,k:0};pads.push(P);ticks.push((t,dt)=>{P.k=Math.max(0,P.k-dt*2.2);const w=Math.sin(P.k*18)*P.k*.4;g.scale.set(s*(1+w*.5),s*(1-w),s*(1+w*.5));});};
 mush(-11,9,1.25,15,0xff4fa8);mush(12,8.5,1.2,15.5,0x3fe0ff);mush(-13,-14,1.4,16.5,0xc05bff);mush(13,-15,1.4,16.5,0x5dffb0);mush(-9.2,21.6,.9,12.5,0x5dffb0);mush(15.5,2,.8,12,0xff4fa8);
 const isle=(x,y,z,r,c)=>{const g=sculpt([-r*1.3,-r*1.5,-r*1.3],[r*1.3,r*.4,r*1.3],r*.13,(a,q,d)=>{const h=Math.hypot(a,d);return Math.max(q,h-r*Math.pow(clamp(1+q/(r*1.35),0,1),.62)+(noise(a*1.2+x,q*1.2,d*1.2)-.5)*r*.4);},(a,q,d,nx,ny)=>[ny>.7?0x36b07e:0x6a5a8c,0,ny>.7?.2:.2]);const o=new THREE.Mesh(g,softMat);o.position.set(x,y,z);hub.add(o);box(x,y-.8,z,r*1.62,.8,r*1.62);cluster(e,V3(x+r*.6,y,z+r*.3),UP,.9,c,R,5);for(let i=0;i<6;i++)e.add(G.cone5,c,{p:[x+(R()-.5)*r,y+.15,z+(R()-.5)*r],s:[.03,.35,.03],glow:.8});};
 isle(-15.5,5,3.5,2.1,0xff4fa8);isle(-17,8.2,-3.5,1.7,0x3fe0ff);isle(16.5,5.2,6.5,2.0,0x3fe0ff);isle(17,8.6,12.5,1.8,0xc05bff);isle(-16.5,6.4,-10.5,1.9,0xc05bff);isle(-12.5,10.4,-7.5,1.7,0x5dffb0);isle(15,6.6,-10,1.8,0x5dffb0);isle(12,10.6,-6,1.7,0xff4fa8);isle(9.2,13.2,9.6,2.6,0xffc21a);isle(12.6,11.6,15.6,1.6,0x5dffb0);
 const cg=new THREE.Group();cg.position.set(9.2,13.2,9.6);cg.rotation.y=-2.3;hub.add(cg);cg.add(new Batch().add(G.box,0x7a3a12,{p:[0,.28,0],s:[1,.55,.64]}).add(G.box,0xffc21a,{p:[0,.28,0],s:[1.03,.1,.67],glow:.2}).add(G.box,0xffc21a,{p:[-.36,.28,0],s:[.1,.58,.68],glow:.2}).add(G.box,0xffc21a,{p:[.36,.28,0],s:[.1,.58,.68],glow:.2}).mesh(metalMat));const lid=new THREE.Group();lid.position.set(0,.55,.32);lid.add(new Batch().add(new THREE.CylinderGeometry(.32,.32,1,14,1,false,0,PI).rotateZ(PI/2).rotateX(-PI/2),0x8a4416,{p:[0,0,-.32]}).add(G.box,0xffc21a,{p:[0,.02,-.66],s:[.18,.2,.06],glow:.5}).mesh(metalMat));cg.add(lid);const co=glow(0xffc21a,3,.4);co.position.y=.8;cg.add(co);chest.lid=lid;chest.p=V3(9.2,13.2,9.6);chest.open=0;ticks.push((t,dt)=>{lid.rotation.x=lerp(lid.rotation.x,chest.open?1.7:0,Math.min(1,dt*6));co.material.opacity=chest.open?.1:.35+.15*Math.sin(t*3);});
 /* ---- roller coaster ---- */
 track=new THREE.CatmullRomCurve3([[6,.75,24.5],[16,1.6,27],[26,6.5,14],[27.5,11.5,2],[20,16,-13],[8,10,-20],[0,15.5,-19.5],[-9,18,-18],[-20,12,-12],[-27,14.5,2],[-24,7,12],[-13,10,18],[-13.5,3.6,26],[-4,.9,25]].map(p=>V3(...p)),true,'centripetal');
 const n=260,rail=[[],[]];const fr=(u,out=V3())=>{const p=track.getPointAt(u%1),t=track.getTangentAt(u%1),s=V3().crossVectors(t,UP).normalize();return{p,t,s};};for(let i=0;i<n;i++){const f=fr(i/n);rail[0].push(f.p.clone().addScaledVector(f.s,.42));rail[1].push(f.p.clone().addScaledVector(f.s,-.42));if(i%2===0)b.add(G.box,0x5a3a22,{p:[f.p.x,f.p.y-.09,f.p.z],q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V3(),f.t,UP)),s:[1.25,.08,.2]});if(i%20===0&&f.p.y>2){const h=hit(f.p.clone().add(V3(0,.8,0)),UP,hubAir);const l=h.p.y-f.p.y;if(l<24){m.add(G.cyl6,0x3a3a46,{p:[f.p.x,f.p.y+l/2,f.p.z],s:[.045,l,.045]});m.add(G.box,0x3a3a46,{p:[f.p.x,f.p.y-.16,f.p.z],s:[1.2,.1,.3]});}}}
 for(const r of rail)m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r,true),n,.05,5,true),0xb8c4d8);
 for(let i=0;i<5;i++){const c=new THREE.Group();const k=new Batch().add(new THREE.CylinderGeometry(.62,.44,.62,4,1,true).rotateY(PI/4),0xb8441c,{p:[0,.52,0],s:[1,1,1.35]}).add(new THREE.CylinderGeometry(.6,.42,.62,4,1,true).rotateY(PI/4).scale(-1,1,1),0x6a2a14,{p:[0,.52,0],s:[1,1,1.35]}).add(G.box,0x3a2018,{p:[0,.24,0],s:[.62,.06,.86]}).add(G.box,0xffc21a,{p:[0,.84,-.6],s:[.9,.07,.06]}).add(G.box,0xffc21a,{p:[0,.84,.6],s:[.9,.07,.06]});for(const s of[-1,1])for(const z of[-.35,.35])k.add(G.cyl,0x2a2a32,{p:[s*.4,.14,z],r:[0,0,PI/2],s:[.16,.07,.16]});k.add(G.ball,0xfff0c0,{p:[0,.62,-.66],s:.1,glow:3});c.add(k.mesh(metalMat));if(i%2){const g=new Batch();cluster(g,V3(0,.45,0),UP,.6,SH[i%4],R,6);c.add(g.mesh(gemMat));}hub.add(c);carts.push({g:c,u:i/5,seat:!(i%2)});}
 const mt=new THREE.Matrix4();ticks.push((t,dt)=>{for(const c of carts){const a=track.getPointAt(c.u),sp=clamp(9.5-a.y*.32,3.6,9.5)*(a.y<1.3?.42:1);c.u=(c.u+sp*dt/track.getLength())%1;const f=fr(c.u);c.g.position.copy(f.p);c.g.quaternion.setFromRotationMatrix(mt.lookAt(V3(),f.t,UP));}});
 b.add(G.box,0x5a3a22,{p:[1,.12,22.7],s:[8,.24,1.6]});box(1,0,22.7,8,.24,1.6);for(const x of[-2.7,4.7]){b.add(G.box,0x6a4628,{p:[x,1.5,23.3],s:[.18,3,.18]});e.add(G.ball,0xffd890,{p:[x,2.9,23.1],s:.13,glow:3});}const ts=sign('CRAZY CART','#ffd23a',.95);ts.position.set(1,3.3,23.3);ts.rotation.y=PI;hub.add(ts);gates.cart=V3(1,0,22.4);
 /* ---- fireflies ---- */
 const N=isQuest?220:520,fp=new Float32Array(N*3),fc=new Float32Array(N*3),cc=new THREE.Color();for(let i=0;i<N;i++){const a=R()*7,r=Math.sqrt(R())*31;fp.set([Math.cos(a)*r,.6+R()*19,Math.sin(a)*r],i*3);cc.set(SH[i%4]);fc.set([cc.r,cc.g,cc.b],i*3);}const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));fg.setAttribute('color',new THREE.BufferAttribute(fc,3));
 const fl=new THREE.Points(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'attribute vec3 color;uniform float t;varying vec3 c;void main(){float k=position.x*3.+position.z*7.;vec3 p=position+vec3(sin(t*.5+k),sin(t*.7+k*2.)*.7,cos(t*.4+k))*.9;c=color*(.5+.5*sin(t*2.+k*5.));vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(95./-m.z,1.5,26.);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*2.,smoothstep(.5,0.,d));}'}));fl.frustumCulled=false;hub.add(fl);
 /* ---- signposts + the three mode NPCs in a ring round the pit ---- */
 const mk=(id,name,col,look,x,z,o)=>{const a=new Ape(look);const g=new THREE.Group();g.position.set(x,.3,z);a.g.scale.setScalar(1.18);g.add(a.g);hub.add(g);m.add(G.cyl,0x2e2844,{p:[x,.15,z],s:[1.15,.3,1.15]});e.add(G.tor(1.12,.05,PI*2,36),col,{p:[x,.3,z],r:[PI/2,0,0],glow:3});const s=sign(name,'#'+new THREE.Color(col).getHexString(),.5,{sprite:1});s.position.y=2.35;g.add(s);const s2=sign(o.sub,'#ffffff',.25,{sprite:1,flat:1});s2.position.y=1.92;g.add(s2);box(x,0,z,1,2,1);npcs.push({id,a,g,p:V3(x,0,z),o});};
 mk('casual','CASUAL',0xffc21a,{fur:'orange',head:'drill',face:'goggles',back:'pack'},-8.4,10.9,{sub:'Gus: mine, earn, buy',flex:0,wave:1});
 mk('horror','HORROR',0xff3322,{fur:'shadow',face:'mask',back:'cape'},-2.95,13.3,{sub:'Fitz: escape the hunters',flex:0});
 mk('sandbox','SANDBOX',0x5dffb0,{fur:'toxic',head:'ufo',face:'goggles',back:'swords'},8.4,10.9,{sub:'Splat: test everything',flex:0,wave:1});
 mk('monster','BE THE MONSTER',0xb06bff,{fur:'galaxy',head:'flame',back:'dragon'},2.95,13.3,{sub:'Mortimer: hunt the apes',flex:1});
 hub.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));
}

/* ================= PORTALS ================= */
export const portals=[];
export function portal(parent,p,ry,color,label,to,h=2.3){const g=new THREE.Group();g.position.copy(p);g.rotation.y=ry;const c=new THREE.Color(color),b=new Batch().add(G.tor(1,.09,PI*2,40),color,{p:[0,h/2+.05,0],s:[.82,h/2,1],glow:2.2}).add(G.box,0x3a3450,{p:[0,.06,0],s:[2,.12,.9]});for(const s_ of[-1,1])b.add(G.box,0x3a3450,{p:[s_*.95,.35,0],s:[.22,.7,.5]});g.add(b.mesh(gemMat));const d=new THREE.Mesh(new THREE.CircleGeometry(.78,36),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{t:U.t,c:{value:c}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;uniform vec3 c;varying vec2 p;void main(){float r=length(p)/.78,a=atan(p.y,p.x);float s=.5+.5*sin(a*3.+r*9.-t*4.);s*=.5+.5*sin(a*5.-r*14.+t*2.6);gl_FragColor=vec4(mix(c*.25,mix(c,vec3(1.),.35),s)*(1.1-r*.35),.9);}'}));d.position.y=h/2+.05;d.scale.y=h/2/.82;g.add(d);if(label){const s1=sign(label,'#'+c.getHexString(),.5);s1.position.y=h+.45;g.add(s1);}parent.add(g);const o={p:p.clone(),to,g};portals.push(o);return o;}
/* ================= SHOP ROOMS ================= */
export const rooms={m:new THREE.Group(),c:new THREE.Group(),l:new THREE.Group(),x:new THREE.Group(),h:new THREE.Group(),w:new THREE.Group(),d:new THREE.Group()},rticks={mroom:[],croom:[],lroom:[],xroom:[]};for(const k of'lxhwd')rooms[k].visible=false;scene.add(rooms.l,rooms.x,rooms.h,rooms.w,rooms.d);
export const LOB={boards:[],picks:[]};rooms.m.visible=rooms.c.visible=false;scene.add(rooms.m,rooms.c);
function shell(g,q,wall,trim,b,e,gap=0){const{x,z,hx,hz}=q;for(let i=0;i<Math.ceil(hx);i++)for(let k=0;k<Math.ceil(hz);k++)b.add(G.box,(i+k)%2?0x2a2638:0x37324a,{p:[x-hx+(i+.5)*2*hx/Math.ceil(hx),-.05,z-hz+(k+.5)*2*hz/Math.ceil(hz)],s:[2*hx/Math.ceil(hx)-.03,.1,2*hz/Math.ceil(hz)-.03]});
 b.add(G.box,0x1c1928,{p:[x,CEIL+.1,z],s:[2*hx,.2,2*hz]});for(const[dx,dz,w,d]of[[0,-hz,2*hx,0],[0,hz,2*hx,0],[-hx,0,0,2*hz],[hx,0,0,2*hz]]){const L=w||d,n=Math.round(L/2),G_=gap&&Math.sign(dx)===gap;if(G_){for(const s_ of[-1,1])b.add(G.box,0x15131f,{p:[x+dx*1.012,CEIL/2,z+s_*(hz+1.4)/2],s:[.12,CEIL,hz-1.4]});b.add(G.box,0x15131f,{p:[x+dx*1.012,(CEIL+2.9)/2,z],s:[.12,CEIL-2.9,2.8]});}else b.add(G.box,0x15131f,{p:[x+dx*1.012,CEIL/2,z+dz*1.012],s:[w||.12,CEIL,d||.12]});for(let i=0;i<n;i++){const o=(i+.5)/n*L-L/2;if(G_&&Math.abs(o)<L/n/2+1.35)continue;b.add(G.box,wall,{p:[x+dx+(w?o:0),CEIL/2+.15,z+dz+(d?o:0)],s:[w?L/n-.12:.1,CEIL-.9,d?L/n-.12:.1],c2:0x4a4462});}if(G_)for(const s_ of[-1,1])e.add(G.box,trim,{p:[x+dx*.99,.3,z+s_*(hz+1.4)/2],s:[.05,.05,hz-1.4],glow:2.2});else e.add(G.box,trim,{p:[x+dx*.99,.3,z+dz*.99],s:[w||.05,.05,d||.05],glow:2.2});e.add(G.box,trim,{p:[x+dx*.99,CEIL-.25,z+dz*.99],s:[w||.05,.05,d||.05],glow:2.2});}
 for(let i=-1;i<2;i++)for(const k of[-.45,.45])e.add(G.box,0xffeedd,{p:[x+i*hx*.6,CEIL-.03,z+k*hz],s:[2,.05,.5],glow:1.5});}
const DIM=['cinder','sledge','hat','tangle','mourn','crook'];/* dark ones need more light on their stand */
export function buildRooms(){
 {const q=ROOM.m,b=new Batch(),m=new Batch(),e=new Batch(),g=rooms.m;shell(g,q,0x3a2a3c,0xff3b4a,b,e);light(V3(q.x,3.6,q.z),0xffe0d0,1,14,'mroom');light(V3(q.x-9,3,q.z-3),0xff5a6a,.8,9,'mroom');light(V3(q.x+9,3,q.z-3),0xa06bff,.8,9,'mroom');
  MONS.forEach((M,i)=>{const back=i<13,x=back?q.x-18.6+i*3.1:q.x+(i%2?-1:1)*(3.3+((i-13)>>1)*3.1),z=back?q.z-6.5:q.z+6.5,f=back?1:-1,col=new THREE.Color(RAR[M.r].c).getHex();m.add(G.cyl,0x2c2a3a,{p:[x,.18,z],s:[1.32,.36,1.32]});m.add(G.cyl,0x2c2a3a,{p:[x,CEIL-.25,z],s:[1.32,.5,1.32]});e.add(G.tor(1.3,.045,PI*2,40),col,{p:[x,.37,z],r:[PI/2,0,0],glow:2.6});e.add(G.tor(1.3,.045,PI*2,40),col,{p:[x,CEIL-.52,z],r:[PI/2,0,0],glow:2.6});box(x,0,z,1.85,.36,1.85);box(x,.3,z,.7,1.7,.7);
   const mo=makeMon(M.id);mo.lit?.();mo.g.scale.setScalar(M.shop||(M.id==='root'?.86:M.id==='gnash'?.82:.95));mo.g.position.set(x,.37,z);mo.g.rotation.y=back?PI:0;mo.g.traverse(o=>{if(o.isMesh&&o.material.map){o.material=o.material.clone();o.material.emissive.set(0xffffff);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=(o.material.color.r<.6?.45:.65)*(DIM.includes(M.id)?2.4:1);}});g.add(mo.g);rticks.mroom.push((t,dt)=>{mo.tick(t+i,dt,0,Math.sin(t*.45+i*1.7)>.88?1:0);});
   b.add(G.box,0x35304a,{p:[x,.36,z+f*2.05],s:[.62,.72,.42]});e.add(G.box,col,{p:[x,.73,z+f*2.05],s:[.66,.03,.46],glow:1.2});e.add(G.cyl,0x3dff7a,{p:[x,.77,z+f*2.07],s:[.15,.07,.15],glow:1.3});box(x,0,z+f*2.05,.6,.72,.4);cages.push({id:M.id,p:V3(x,0,z+f*2.7),btn:V3(x,.8,z+f*2.07),sign:V3(x,0,z+f*1.75)});});
  const s1=sign('MONSTER SHOP','#ff5a6a',.95);s1.position.set(q.x,3.5,q.z+q.hz-.2);s1.rotation.y=PI;g.add(s1);g.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));portal(g,V3(q.x,0,q.z+q.hz-.7),PI,0x5dffb0,'EXIT','hubm',1.9);}
 {const q=ROOM.c,b=new Batch(),m=new Batch(),e=new Batch(),g=rooms.c;shell(g,q,0x3c2a4e,0xff4fc8,b,e);light(V3(q.x,3.6,q.z),0xffe6f4,1.1,15,'croom');light(V3(q.x-7,3,q.z+2),0xff6ad0,.8,10,'croom');light(V3(q.x+7,3,q.z+2),0x5ac8ff,.8,10,'croom');
  const stand=(s_,id,x,z,ry)=>{z=(z-5)*1.42;x*=s_==='face'||s_==='back'?1.62:1.52;const it_=SHOP[s_].find(i=>i.id===id),col=new THREE.Color(RAR[it_.r].c).getHex();x+=q.x;z+=q.z;m.add(G.cyl,0x322c46,{p:[x,.36,z],s:[.27,.72,.27]});e.add(G.tor(.28,.022,PI*2,24),col,{p:[x,.73,z],r:[PI/2,0,0],glow:2.6});box(x,0,z,.46,.74,.46);const w=new THREE.Group();w.position.set(x,s_==='back'?1.12:s_==='face'?1.08:.98,z);w.rotation.y=ry;let o,tk=null;if(s_==='fur'){o=furBall(id);w.position.y=1;}else if(s_==='trail'){o=new Batch().add(G.gem,it_.tc[0],{p:[0,-.12,0],s:[.09,.24,.09],glow:1.5}).mesh(gemMat);tk=()=>{if(Math.random()<.12)puff(w.position,it_.tc,{sp:.5,g:it_.up?-1.4:1.4,size:.028,life:.9,hot:2});};}else{o=makeItem(s_,id);o.scale.setScalar(s_==='back'?.5:s_==='hand'?1.5:s_==='hold'?.95:1.1);if(s_==='hold'){o.rotation.x=1.05;o.position.y=.05;}if(s_==='back')o.position.z=-.12;if(s_==='face')o.position.z=.2;tk=(t,dt)=>o.userData.tick?.(t,dt,null);}w.add(o);g.add(w);shows.push({s:s_,id,p:V3(x,0,z),btn:w.position,w,tk,g});rticks.croom.push((t,dt)=>{w.rotation.y+=dt*.6;});};
  const h=SHOP.head.slice(1);h.forEach((i,k)=>k<9?stand('head',i.id,-8.8+k*2.2,-6.7,0):k<17?stand('head',i.id,-7.7+(k-9)*2.2,-4.6,0):stand('head',i.id,-6.3+(k-17)*1.8,4.9,0));SHOP.hold.slice(1).forEach((i,k)=>stand('hold',i.id,-7+(k%8)*2,k<8?7.4:10,0));SHOP.face.slice(1).forEach((i,k)=>stand('face',i.id,-9.7,-2.7+k*1.45,PI/2));SHOP.back.slice(1).forEach((i,k)=>stand('back',i.id,9.7,-2.7+k*1.45,-PI/2));SHOP.fur.slice(2).forEach((i,k)=>stand('fur',i.id,-6.05+k*1.1,-1.7,0));SHOP.trail.slice(1).forEach((i,k)=>stand('trail',i.id,-2.8+k*1.4,.4,0));SHOP.hand.slice(1).forEach((i,k)=>stand('hand',i.id,-4.8+k*1.2,2.5,0));
  for(const[t_,x,y,z,ry]of[['HATS',0,3.3,-7.75,0],['FACE',-10.75,3.1,1.6,PI/2],['BACK',10.75,3.1,1.6,-PI/2]]){const s1=sign(t_,'#ff7ad8',.8);s1.position.set(q.x+(x?Math.sign(x)*16.75:0),y,x?q.z+(z-5)*1.42:q.z-18.75);s1.rotation.y=ry;g.add(s1);}for(const[t_,z,x,c]of[['FUR COLOURS',-1.7,-7.8],['TRAILS',.4,-4.4],['HANDS',2.5,-6.2],['NEW HATS',4.9,-8,'#ffc21a'],['IN YOUR HAND',7.4,-9,'#ffc21a'],['IN YOUR HAND',10,-9,'#ffc21a']]){const s1=sign(t_,c||'#5ac8ff',t_[0]==='I'?.3:.38);s1.position.set(q.x+x*1.52-.6,1,q.z+(z-5)*1.42);g.add(s1);}for(const[x,z]of[[0,-14],[-10,-13],[10,-13],[-10,8],[10,9],[0,13]])light(V3(q.x+x,3.6,q.z+z),0xffe6f4,1.1,14,'croom');
  g.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));portal(g,V3(q.x+4.6,0,q.z+q.hz-.7),PI,0x5dffb0,'EXIT','hubc',1.9);}
}
/* the Mod Shop: mods.js hangs the panels */
export function buildModRoom(){const q=ROOM.x,g=rooms.x,b=new Batch(),e=new Batch();shell(g,q,0x1c2c4a,0x3fe0ff,b,e);light(V3(q.x,3.7,q.z),0xe6f6ff,1.1,15,'xroom');light(V3(q.x-6,3,q.z-2),0x3fe0ff,.8,9,'xroom');light(V3(q.x+6,3,q.z-2),0xff6ad8,.8,9,'xroom');g.add(b.mesh(propMat),e.mesh(gemMat));portal(g,V3(q.x+3,0,q.z+q.hz-.7),PI,0x5dffb0,'EXIT','hubx',1.9);portal(hub,V3(-15.6,0,11.6),1.95,0x3fe0ff,'MOD SHOP','xroom');}
export const hubPortal=()=>portal(hub,V3(15.6,0,11.6),-1.95,0xff2030,'HORRIFIC','hroom',2.5);
export function buildLobby(){const g=rooms.l,b=new Batch(),m=new Batch(),e=new Batch(),q=HALL,k=PICK;shell(g,q,0x2e2644,0xb06bff,b,e,1);shell(g,k,0x44262c,0xff3b4a,b,e,-1);
 light(V3(q.x,3.7,q.z),0xffeaff,1,14,'lroom');light(V3(q.x-6,3,q.z-4),0xb06bff,.8,9,'lroom');light(V3(q.x+6,3,q.z+3),0x5ac8ff,.6,9,'lroom');for(const s_ of[-1,1])light(V3(k.x+s_*7,3.7,k.z),0xffe0d0,1,13,'lroom');light(V3(k.x,3,k.z-4),0xff5a6a,.8,9,'lroom');
 // doorway between the rooms
 b.add(G.box,0x2a2638,{p:[q.x+11,-.05,160],s:[2.4,.1,2.8]}).add(G.box,0x1c1928,{p:[q.x+11,2.96,160],s:[2.4,.12,2.8]});for(const s_ of[-1,1]){b.add(G.box,0x4a4462,{p:[q.x+11,1.45,160+s_*1.45],s:[2.4,2.9,.1]});e.add(G.box,0xff3b4a,{p:[q.x+9.9,1.45,160+s_*1.42],s:[.06,2.9,.06],glow:2.4});}e.add(G.box,0xff3b4a,{p:[q.x+9.9,2.9,160],s:[.06,.06,2.8],glow:2.4});
 const s1=sign('PICK YOUR MONSTER','#ff5a6a',.5);s1.position.set(q.x+9.8,3.5,160);s1.rotation.y=-PI/2;g.add(s1);
 // vote boards
 for(let i=0;i<3;i++){const x=q.x-4+i*4,z=q.z-q.hz+.16;m.add(G.box,0x2c2a3a,{p:[x,2.4,z-.04],s:[3.86,2.94,.1]});const p=new THREE.Mesh(new THREE.PlaneGeometry(3.68,2.76),new THREE.MeshBasicMaterial({toneMapped:false,fog:false,color:0xffffff}));p.position.set(x,2.4,z+.03);g.add(p);b.add(G.box,0x35304a,{p:[x,.36,z+1.5],s:[.62,.72,.42]});e.add(G.cyl,0x3dff7a,{p:[x,.77,z+1.52],s:[.16,.07,.16],glow:1.3});box(x,0,z+1.5,.6,.72,.4);LOB.boards.push({m:p,p:V3(x,0,z+2.2),btn:V3(x,.8,z+1.52)});}
 const st=new THREE.Mesh(new THREE.PlaneGeometry(7.4,.616),new THREE.MeshBasicMaterial({toneMapped:false,fog:false,transparent:true}));st.position.set(q.x,4.08,q.z-q.hz+.5);g.add(st);LOB.status=st;
 // the big TV
 {const x=q.x-q.hx+.14;m.add(G.box,0x15141c,{p:[x,2.25,q.z],s:[.12,3.3,5.7]});const mk=()=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(5.4,3),new THREE.MeshBasicMaterial({toneMapped:false,fog:false}));p.position.set(x+.08,2.25,q.z);p.rotation.y=PI/2;g.add(p);return p;};LOB.tv=mk();LOB.idle=mk();LOB.tv.visible=false;b.add(G.box,0x35304a,{p:[x+1.6,.36,q.z],s:[.42,.72,.62]});e.add(G.cyl,0x5ac8ff,{p:[x+1.62,.77,q.z],s:[.16,.07,.16],glow:1.5});box(x+1.6,0,q.z,.4,.72,.6);LOB.more={p:V3(q.x+6.9,0,q.z-q.hz+2.4),btn:V3(q.x+6.9,.8,q.z-q.hz+1.68),sign:V3(q.x+6.9,0,q.z-q.hz+1.66)};b.add(G.box,0x35304a,{p:[q.x+6.9,.36,q.z-q.hz+1.66],s:[.62,.72,.42]});e.add(G.cyl,0xffc21a,{p:[q.x+6.9,.77,q.z-q.hz+1.68],s:[.16,.07,.16],glow:1.5});box(q.x+6.9,0,q.z-q.hz+1.66,.6,.72,.4);LOB.spec={p:V3(x+2.3,0,q.z),btn:V3(x+1.62,.8,q.z),sign:V3(x+1.6,0,q.z)};}
 // sofas
 for(const[x,z,ry]of[[-3.4,3.2,0],[3.4,3.2,0],[-5.6,-3.4,.9]]){const c=Math.cos(ry),s_=Math.sin(ry);b.add(G.box,0x5a2a7a,{p:[q.x+x,.2,q.z+z],r:[0,ry,0],s:[2.2,.4,.8]}).add(G.box,0x6a3a90,{p:[q.x+x+s_*.36,.5,q.z+z+c*.36],r:[0,ry,0],s:[2.2,.6,.16]});box(q.x+x,0,q.z+z,1.8,.4,.7);}
 portal(g,V3(q.x,0,q.z+q.hz-.7),PI,0x5dffb0,'EXIT','hubl',1.9);
 // pick room: every monster on a stand
 MONS.forEach((M,i)=>{/* thirteen along the back, the rest at the front with a gap for the button in the middle */const back=i<13,x=back?k.x-18.36+i*3.06:k.x+(i%2?-1:1)*(2.9+((i-13)>>1)*3),z=back?k.z-6:k.z+6,ry=back?PI:0,dx=0,dz=back?1:-1,col=new THREE.Color(RAR[M.r].c).getHex();m.add(G.cyl,0x2c2a3a,{p:[x,.15,z],s:[1.1,.3,1.1]});e.add(G.tor(1.08,.04,PI*2,36),col,{p:[x,.31,z],r:[PI/2,0,0],glow:2.2});box(x,0,z,1.55,.3,1.55);box(x,.25,z,.7,1.7,.7);
  const mo=makeMon(M.id);mo.lit?.();mo.g.scale.setScalar(M.shop?M.shop*.93:M.id==='gnash'?.7:M.id==='root'?.82:.9);mo.g.position.set(x,.3,z);mo.g.rotation.y=ry;mo.g.traverse(o=>{if(o.isMesh&&o.material.map){o.material=o.material.clone();o.material.emissive.set(0xffffff);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=(o.material.color.r<.6?.4:.6)*(DIM.includes(M.id)?2.4:1);}});g.add(mo.g);rticks.lroom.push((t,dt)=>{if(LOB.near>21)return;mo.tick(t+i*2,dt,0,Math.sin(t*.4+i*1.3)>.9?1:0);});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2,.07,8,40).rotateX(PI/2),new THREE.MeshBasicMaterial({color:0x5dffb0,fog:false}));ring.position.set(x,.36,z);ring.visible=false;g.add(ring);const px=x+dx*1.75,pz=z+dz*1.75;b.add(G.box,0x35304a,{p:[px,.36,pz],s:[.5,.72,.5]});e.add(G.cyl,0x3dff7a,{p:[px,.77,pz],s:[.15,.07,.15],glow:1.3});box(px,0,pz,.46,.72,.46);LOB.picks.push({id:M.id,ring,p:V3(px+dx*.6,0,pz+dz*.6),btn:V3(px,.8,pz),sign:V3(x+dx*.3,0,z+dz*.3),low:V3(px,0,pz)});});
 b.add(G.box,0x35304a,{p:[k.x,.36,k.z+4.6],s:[.8,.72,.5]});e.add(G.cyl,0xffc21a,{p:[k.x,.77,k.z+4.6],s:[.18,.07,.18],glow:1.5});box(k.x,0,k.z+4.6,.8,.72,.5);LOB.role={p:V3(k.x,0,k.z+4),btn:V3(k.x,.8,k.z+4.6),sign:V3(k.x,0,k.z+4.6)};
 g.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));}
/* ================= SANDBOX ARENA ================= */
export const crusher={x:SX+11.5,z:-9,y:0};export const sLava={x:SX-12,z:-9.5,r:3.3};
export function buildSand(){const b=new Batch(),m=new Batch(),e=new Batch(),R=rng32(31);
 light(V3(SX,9,0),0xffc890,1.5,20,'sand');light(V3(SX-12,2.5,-9.5),0xff5a10,1.7,13,'sand');light(V3(SX+13,4,-9),0xff2a20,1,11,'sand');light(V3(SX+13,5,12),0x37a8ff,1.2,13,'sand');light(V3(SX-14,5,11),0xb04bff,1.2,13,'sand');light(V3(SX,3,18),0xffc27a,.9,10,'sand');
 const A=new THREE.Color(0x57483c),B2=new THREE.Color(0x40364c),F=new THREE.Color(0x6e5a42);sand.add(new THREE.Mesh(bake(surfaceNets([SX-28,-.7,-28],[SX+28,17,28],isQuest?1:.8,sandAir),'sand',(c,x,y,z,nx,ny)=>{c.copy(A).lerp(B2,noise(x*.13,y*.9+fbm(x*.1,y*.1,z*.1)*3,z*.13));if(ny>.6&&y<.5)c.lerp(F,.75).multiplyScalar(.8+noise(x*.8,2,z*.8)*.4);},sandAir),caveMat));
 for(let i=0;i<14;i++){const a=R()*7,h=hit(V3(SX,3,0),V3(Math.cos(a),R()*.9,Math.sin(a)).normalize(),sandAir,40);cluster(e,h.p,h.n,1.2+R()*1.6,SH[i%4],R,7);}
 // fighting ring
 for(let i=0;i<40;i++){const a=i/40*PI*2;b.add(G.dod,i%2?0x5a4a40:0x453a34,{p:[SX+Math.cos(a)*9,.02,Math.sin(a)*9],r:[i,i,0],s:[.6,.16,.42]});}
 e.add(G.tor(9,.05,PI*2,72),0xff3322,{p:[SX,.12,0],r:[PI/2,0,0],glow:2.4});
 // stairs, balcony, pillars, crates
 for(let i=0;i<10;i++){const y=(i+1)*.3;b.add(G.box,0x5a4634,{p:[SX+8.5+i*.55,y/2,14.5],s:[.56,y,3]});box(SX+8.5+i*.55,0,14.5,.56,y,3);}
 b.add(G.box,0x4a3828,{p:[SX+15.6,2.85,12.5],s:[4,.3,7]});box(SX+15.6,2.7,12.5,4,.3,7);for(const[x,z]of[[13.8,9.3],[17.2,9.3],[13.8,15.8]]){m.add(G.cyl,0x3a3a46,{p:[SX+x,1.35,z],s:[.14,2.7,.14]});}m.add(G.box,0xc08a2a,{p:[SX+13.65,3.7,11.4],s:[.07,.07,4.6]});for(let i=0;i<5;i++)m.add(G.box,0xc08a2a,{p:[SX+13.65,3.35,9.3+i*1.05],s:[.06,.75,.06]});
 for(const[x,z]of[[-13,3],[-8,14],[5,-15],[14,2]]){b.add(new THREE.CylinderGeometry(.75,1,7,9,5),0x5a4a5c,{p:[SX+x,3.5,z],r:[0,x,0],c2:0x352c3e});box(SX+x,0,z,1.5,7,1.5);e.add(G.tor(.85,.05,PI*2,26),0xffa040,{p:[SX+x,2.6,z],r:[PI/2,0,0],glow:3});}
 for(const[x,z,s,y]of[[-10,8,1.2,0],[-11.3,8.6,1.1,0],[-10.5,8.3,.9,1.2],[9,-3,1.2,0],[4,12,1,0],[-5,-12,1.3,0],[-3.6,-12.4,1,0]]){b.add(G.box,0x7a5230,{p:[SX+x,y+s/2,z],r:[0,x*.0,0],s:[s,s,s],c2:0x4a3018});for(const k of[-1,1])m.add(G.box,0x3a3a46,{p:[SX+x+k*s*.42,y+s/2,z],s:[.06,s*1.02,s*1.02]});box(SX+x,y,z,s,s,s);}
 // hanging lamps
 for(let i=0;i<5;i++){const a=i/5*PI*2,x=SX+Math.cos(a)*7,z=Math.sin(a)*7;m.add(G.cyl6,0x222228,{p:[x,9,z],s:[.03,5,.03]});m.add(new THREE.ConeGeometry(.6,.45,12,1,true),0x3a3a46,{p:[x,6.6,z]});e.add(G.ball,0xffd8a0,{p:[x,6.45,z],s:.17,glow:3.4});const o=glow(0xffc27a,2.6,.28);o.position.set(x,6.4,z);sand.add(o);}
 // lava pit
 const lp=new THREE.Mesh(new THREE.CircleGeometry(sLava.r,30).rotateX(-PI/2),lava);lp.position.set(sLava.x,.08,sLava.z);sand.add(lp);for(let i=0;i<20;i++){const a=i/20*PI*2;b.add(G.dod,0x1c1418,{p:[sLava.x+Math.cos(a)*3.5,.1,sLava.z+Math.sin(a)*3.5],r:[i,i,0],s:[.55,.35,.5]});}const s1=sign('LAVA','#ff7a2a',.9);s1.position.set(sLava.x,3,sLava.z-3.4);sand.add(s1);
 // crusher
 for(const s of[-1,1]){m.add(G.box,0x4a4a58,{p:[crusher.x+s*2,3.2,crusher.z],s:[.4,6.4,.6]});box(crusher.x+s*2,0,crusher.z,.4,6,.6);}m.add(G.box,0xc08a2a,{p:[crusher.x,6.4,crusher.z],s:[4.8,.5,1]});m.add(G.box,0x2e2e38,{p:[crusher.x,.03,crusher.z],s:[3.2,.06,2.6]});
 const C=new THREE.Group();const cb=new Batch().add(G.box,0x5a5a68,{p:[0,.5,0],s:[3.1,1,2.4]}).add(G.cyl,0x8a90a0,{p:[0,3,0],s:[.3,5,.3]});for(let i=0;i<5;i++)for(let k=0;k<4;k++)cb.add(G.cone5,0x9a9aa8,{p:[-1.2+i*.6,-.12,-.9+k*.6],r:[PI,0,0],s:[.14,.3,.14]});C.add(cb.mesh(metalMat));C.position.set(crusher.x,4,crusher.z);sand.add(C);crusher.g=C;const s2=sign('CRUSHER','#ff3322',.8);s2.position.set(crusher.x,7.2,crusher.z+.55);sand.add(s2);
 // control desk
 m.add(G.box,0x34344a,{p:[SX,.45,16.2],s:[1.5,.9,.6]});m.add(G.box,0x24243a,{p:[SX,1,16.15],r:[.5,0,0],s:[1.6,.1,.75]});e.add(G.box,0x3fe0ff,{p:[SX,1.07,16.17],r:[.5,0,0],s:[1.4,.03,.58],glow:1.3});for(let i=0;i<4;i++)e.add(G.cyl,[0xff2d55,0xffd23a,0x3dff7a,0xb04bff][i],{p:[SX-.45+i*.3,1.11,16.2],r:[.5,0,0],s:[.07,.05,.07],glow:2.2});box(SX,0,16.2,1.5,1,.6);
 const s3=sign('SANDBOX','#5dffb0',2.2);s3.position.set(SX,8.6,-17);sand.add(s3);
 sand.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));portal(sand,V3(SX-5.4,0,17),PI-.35,0x5dffb0,'EXIT','leave',1.9);}

/* ================= THE DEEP ================= */
export const ORE=[{n:'Stone',c:0x9a90a8,hp:3,v:1},{n:'Coal',c:0x26222e,hp:4,v:3},{n:'Copper',c:0xff7a3a,hp:6,v:8},{n:'Iron',c:0xd6dcea,hp:9,v:15},{n:'Gold',c:0xffc21a,hp:14,v:40},{n:'Diamond',c:0x5ff0ff,hp:26,v:120},{n:'Ruby',c:0xff1f4a,hp:44,v:260},{n:'Voidstone',c:0xa03bff,hp:90,v:700}];
const oreGeo=[];function oreG(t){if(!oreGeo[t]){const R=rng32(t+40),b=new Batch();const rk=sculpt([-.85,-.5,-.85],[.85,.8,.85],.13,(x,y,z)=>ell(x,y,z,0,0,0,.66,.5,.62)+(noise(x*3+t*9,y*3,z*3)-.5)*.5,(x,y,z)=>[noise(x*5,y*5,z*5)>.5?0x6a5f74:0x4c4456,0]);b.add(rk,0,{keep:1});if(t){const K=t>=5?11:9;for(let i=0;i<K;i++){const a=i*2.4,u=.15+.85*(i/K),d=V3(Math.cos(a)*Math.sqrt(1-u*u*.7),.25+(1-u)*.9,Math.sin(a)*Math.sqrt(1-u*u*.7)).normalize(),s=(t>=5?.3:.2)*(.7+R()*.7);b.add(t>=5||t===2?G.gem:G.dod,ORE[t].c,{p:[d.x*.5,d.y*.42,d.z*.48],q:new THREE.Quaternion().setFromUnitVectors(UP,d),s:t>=5||t===2?[s*.36,s*1.5,s*.36]:[s*.75,s*.6,s*.75],glow:t===1?.03:t>=4?.75:.18});}}oreGeo[t]=b.geo();}return oreGeo[t];}
export let ores=[],seed=0;
export const biome=x=>clamp((x-MX0)/(MC*CS),0,1);
export function buildDeep(s,mp=0){mapId=mp;TH=MAPS[mp]||MAPS[0];MC=TH.size?.[0]||9;MR=TH.size?.[1]||7;solids.length=0;solidClear();K.bd=K.hf=null;K.seed=s;for(const L of[boxes,pads])for(let i=L.length;i--;)if(L[i].deep)L.splice(i,1);for(let i=portals.length;i--;)if(portals[i].to==='leave'&&portals[i].p.y<-8)portals.splice(i,1);seed=s;const R=rng32(s);while(deep.children.length){const c=deep.children[0];deep.remove(c);if(!c.userData.ore)c.geometry?.dispose();}
 for(let i=emit.length;i--;)if(emit[i].zone==='deep')emit.splice(i,1);ores=[];open=[];rad=[];
 for(let r=0;r<MR;r++){open[r]=[];rad[r]=[];for(let c=0;c<MC;c++){open[r][c]={n:0,s:0,e:0,w:0};rad[r][c]=R()<(TH.rad?.[2]??.3)?(TH.rad?.[1]??3.4):(TH.rad?.[0]??2.4);}}rad[ST.r][ST.c]=4.4;
 const D=[[0,-1,'n','s'],[0,1,'s','n'],[1,0,'e','w'],[-1,0,'w','e']],seen=new Set([ST.r*MC+ST.c]),st=[[ST.c,ST.r]];const link=(c,r,d)=>{open[r][c][d[2]]=1;open[r+d[1]][c+d[0]][d[3]]=1;};const ok=(c,r)=>c>=0&&r>=0&&c<MC&&r<MR;
 for(const d of D)if(ok(ST.c+d[0],ST.r+d[1])&&R()<.8)link(ST.c,ST.r,d);
 while(st.length){const[c,r]=st[st.length-1],nb=D.filter(d=>ok(c+d[0],r+d[1])&&!seen.has((r+d[1])*MC+c+d[0]));if(!nb.length){st.pop();continue;}const d=nb[R()*nb.length|0];link(c,r,d);seen.add((r+d[1])*MC+c+d[0]);st.push([c+d[0],r+d[1]]);}
 for(let i=0;i<(TH.loops||20);i++){const c=R()*MC|0,r=R()*MR|0,d=D[R()*4|0];if(ok(c+d[0],r+d[1]))link(c,r,d);}
 for(let r=0;r<MR;r++){K.gaps[r]=[];for(let c=0;c<MC;c++){const g=()=>TH.gap?TH.gap[0]+R()*(TH.gap[1]-TH.gap[0]):2;K.gaps[r][c]={e:g(),s:g()};}}layout(K,s,link);
 if(TH.st){K.zn=zoneMap(TH.id,MR,MC,ST,s);if(K.zn)for(const a of K.ar){const z=K.zn[a.r0][a.c0];for(let r=a.r0;r<a.r0+a.h;r++)for(let c=a.c0;c<a.c0+a.w;c++)K.zn[r][c]=z;}
  K.cH=open.map((l,r)=>l.map((_,c)=>K.am[r][c]?K.ar[K.am[r][c]-1].H:K.zn?ZONES[TH.id][K.zn[r][c]].H:TH.H||4));const w=fillAreas(Object.assign(K,{deep,light}),s);if(w)for(const[q,mt,own]of[[w.b,propMat,1],[w.m,propMat,1],[w.e,gemMat,0]])if(q.l.length){const o=q.mesh(mt);if(own)selfLit(o.geometry,TH.self);deep.add(o);}
  const q=buildPlace(Object.assign(K,{R,R2:rng32(s+99),deep,light,bake,air:deepAir,lightAir}));finishDeep(q.b,q.m,q.e);return;}
 const b=new Batch(),m=new Batch(),e=new Batch();const cry=[];
 light(V3(0,MY+3,0),0x4fd0ff,1.3,11,'deep');
 for(let r=0;r<MR;r++)for(let c=0;c<MC;c++){const x=cellX(c),z=cellZ(r),u=biome(x)+(R()-.5)*.16;if(c===ST.c&&r===ST.r)continue;const col=u<.4?0xffa850:u<.7?[0x3fe0ff,0xb060ff,0xff4fa8][R()*3|0]:0xff4a10;
  if(u<.4){if(R()<.62){const a=R()*7,h=hit(V3(x,MY+1.9,z),V3(Math.cos(a),.1,Math.sin(a)),deepAir,22);const p=h.p.clone().addScaledVector(h.n,.25);m.add(G.box,0x3a2a1c,{p:p.toArray(),s:[.1,.5,.1]});e.add(G.ball,0xffd890,{p:[p.x+h.n.x*.1,p.y+.1,p.z+h.n.z*.1],s:.13,glow:3});light(p.addScaledVector(h.n,.5),0xffa850,1.05,9,'deep');}}
  else if(R()<.7){for(let k=0;k<(u<.7?3:1);k++){const a=R()*7;const h=hit(V3(x,MY+1.4,z),V3(Math.cos(a),R()*1.1-.25,Math.sin(a)).normalize(),deepAir,6);cry.push([h,.7+R()*1.3,col]);if(!k)light(h.p.clone().addScaledVector(h.n,.9),col,1.05,8.5,'deep');}}
  if(u>.66&&R()<.55){const l=new THREE.Mesh(new THREE.CircleGeometry(.7+R()*.7,14).rotateX(-PI/2),lava);l.position.set(x+(R()-.5)*3,MY+.07,z+(R()-.5)*3);deep.add(l);light(l.position.clone().setY(MY+.8),0xff4a10,1,7,'deep');}
  if(R()<.3)for(let k=0;k<4;k++){const px=x+(R()-.5)*4,pz=z+(R()-.5)*4;if(deepAir(px,MY+.5,pz)<.3)continue;const h=.2+R()*.4;b.add(G.cyl6,0xe0d6ea,{p:[px,MY+h/2,pz],s:[.04,h,.04]});e.add(G.hemi,u<.4?0x5dffb0:col,{p:[px,MY+h*.9,pz],s:[.16,.12,.16],glow:1.1});}
  // timber frames
  for(const [k,dx,dz] of[['e',1,0],['s',0,1]])if(open[r][c][k]&&!K.mg(r,c,k)&&u<.62&&R()<.6){const px=x+dx*CS/2,pz=z+dz*CS/2;for(const s of[-1,1])b.add(G.box,0x7a5230,{p:[px+dz*s*1.75,MY+1.35,pz+dx*s*1.75],r:[dx*s*-.08,0,dz*s*.08],s:[.26,2.8,.26],c2:0x4a3018});b.add(G.box,0x6a4628,{p:[px,MY+2.75,pz],s:[dz?4.1:.3,.28,dx?4.1:.3]});}
  if(open[r][c].e&&u<.5&&R()<.5){for(let k=0;k<9;k++)b.add(G.box,0x4a3018,{p:[x+k*CS/9,MY+.04,z],s:[.2,.08,1.3]});for(const s of[-1,1])m.add(G.box,0x8a90a0,{p:[x+CS/2,MY+.12,z+s*.45],s:[CS,.08,.07]});}
  if(R()<.16){const bx=x+(R()-.5)*3,bz=z+(R()-.5)*3;b.add(G.sph,0xe8dcc4,{p:[bx,MY+.16,bz],s:[.16,.15,.19]});for(const s of[-1,1])b.add(G.ball,0x0a0808,{p:[bx+s*.06,MY+.17,bz-.15],s:.04});for(let k=0;k<4;k++)b.add(G.cyl6,0xe8dcc4,{p:[bx+.3+k*.1,MY+.05,bz+R()*.4],r:[PI/2,0,R()*3],s:[.025,.4,.025]});}}
 for(const [h,k,col] of cry)if(deepAir(h.p.x,h.p.y,h.p.z)<.5)cluster(e,h.p,h.n,k,col,R,6);
 const geo=surfaceNets([MX0-2,MY-.6,MZ0-2],[MX0+MC*CS+2,MY+6.2,MZ0+MR*CS+2],isQuest?.62:.5,deepAir);
 const c1=new THREE.Color(0x7a5a44),c2=new THREE.Color(0x4a4070),c3=new THREE.Color(0x3a2626),t0=new THREE.Color(),floor=new THREE.Color(0x8a6a4a);
 const paint=(c,x,y,z,nx,ny)=>{const u=biome(x)+(noise(x*.2,1,z*.2)-.5)*.25;t0.copy(c1).lerp(c2,smooth(.34,.46,u)).lerp(c3,smooth(.62,.75,u));c.copy(t0).multiplyScalar(.65+noise(x*.35,y*1.6,z*.35)*.75);if(ny>.7&&y<MY+.5)c.lerp(floor,u<.45?.4:.06);};
 deep.add(new THREE.Mesh(bake(geo,'deep',paint,deepAir),caveMat));
 // shaft
 light(V3(0,-10,0),0x4fa8ff,1.1,12,'deep');light(V3(0,-18,0),0x9a6bff,1.1,12,'deep');const sg=surfaceNets([-6,MY+5.6,-6],[6,-6.2,6],.55,(x,y,z)=>PIT-.3-Math.hypot(x,z)+(noise(x*.6,y*.4,z*.6)-.5)*1.1);deep.add(new THREE.Mesh(bake(sg,'deep',(c,x,y,z)=>c.set(0x544a78).multiplyScalar(.6+noise(x,y,z)*.8),(x,y,z)=>PIT-Math.hypot(x,z)),caveMat));
 for(let i=0;i<5;i++)e.add(G.tor(PIT-.35,.06,PI*2,40),i%2?0xc05bff:0x4fd0ff,{p:[0,-9-i*3,0],r:[PI/2,0,0],glow:2.2});
 finishDeep(b,m,e);
 for(let r=0;r<MR;r++)for(let c=0;c<MC;c++){if(c===ST.c&&r===ST.r)continue;const n=R()<.8?(R()<.5?2:1):0;for(let k=0;k<n;k++){const u=biome(cellX(c)),w=R();let t=u<.4?(w<.34?0:w<.6?1:w<.82?2:w<.95?3:4):u<.7?(w<.16?1:w<.36?2:w<.6?3:w<.82?4:w<.97?5:6):(w<.18?3:w<.42?4:w<.68?5:w<.9?6:7);const a=R()*7;const h=hit(V3(cellX(c),MY+.7,cellZ(r)),V3(Math.cos(a),0,Math.sin(a)),deepAir,5);ore(t,h.p.x+h.n.x*.35,h.p.z+h.n.z*.35,R());}}
}
function finishDeep(b,m,e){const cave=!TH.st;/* Be the Monster maps have no way out: you survive */
 if(cave){
 // launch pad
 m.add(G.cyl,0x3a3a50,{p:[0,MY+.06,0],s:[1.6,.12,1.6]});e.add(G.tor(1.5,.07,PI*2,40),0x4fd0ff,{p:[0,MY+.13,0],r:[PI/2,0,0],glow:3});for(let i=0;i<3;i++)e.add(G.cone5,0x4fd0ff,{p:[Math.cos(i*2.1)*.7,MY+.14,Math.sin(i*2.1)*.7],s:[.24,.1,.24],glow:2});
 const pb=beam(1.35,1.35,9,0x4fd0ff,.2);pb.position.set(0,MY+4.5,0);deep.add(pb);
 }
 for(const[q,mt,own]of[[b,propMat,1],[m,TH.st?propMat:metalMat,1],[e,gemMat,0]]){if(!q.l.length)continue;const o=q.mesh(mt);if(TH.self&&own)selfLit(o.geometry,TH.self);deep.add(o);}
 /* exits: one beside the launch pad, more out in the maze */
 if(cave)for(const[c,r_]of[[ST.c,ST.r],[4,1],[4,5],[7,3]]){const cx=cellX(c),cz=cellZ(r_);let b_=null;for(let k=0;k<16;k++){const a=PI/4+k*PI/8,q=c===ST.c&&r_===ST.r?3.1:1.5,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,v=deepAir(x,MY+1.1,z)-(k%4?.5:0);if(!b_||v>b_[0])b_=[v,x,z];}portal(deep,V3(b_[1],MY,b_[2]),Math.atan2(cx-b_[1],cz-b_[2]),0x5dffb0,'EXIT','leave',1.7);}
}
function ore(t,x,z,k){const g=new THREE.Mesh(oreG(t),propMat);g.userData.ore=1;g.position.set(x,MY+.36,z);g.rotation.y=k*6;g.scale.setScalar(.9+k*.3);deep.add(g);ores.push({g,t,x,z,hp:ORE[t].hp,max:ORE[t].hp,s:.9+k*.3,alive:true,i:ores.length,back:0});}
export const solids_=()=>solids;
export const areas=()=>K.ar||[];
