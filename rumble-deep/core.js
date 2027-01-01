// Engine: renderer, noise, sculpting (surface nets), materials, particles
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export {THREE};
export const isQuest=/Quest|OculusBrowser/i.test(navigator.userAgent);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), pickOf=a=>a[Math.random()*a.length|0];
export const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- renderer ---------- */
export const canvas=document.getElementById('c');
export const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.72;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
export const scene=new THREE.Scene();scene.background=new THREE.Color(0x05040a);
scene.fog=new THREE.FogExp2(0x120d22,.014);
export const camera=new THREE.PerspectiveCamera(78,1,.04,160);camera.rotation.order='YXZ';
export const rig=new THREE.Group();rig.add(camera);scene.add(rig);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,samples:2}));
composer.addPass(new RenderPass(scene,camera));
export const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.3,.55,.9);composer.addPass(bloom);
/* one broken pixel must never turn the whole screen black */{const m=bloom.materialHighPassFilter,a_='vec4 texel = texture2D( tDiffuse, vUv );';if(m.fragmentShader.includes(a_)){m.fragmentShader=m.fragmentShader.replace(a_,a_+' if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);texel=min(texel,vec4(80.));');m.needsUpdate=true;}}
composer.addPass(new OutputPass());
export let gfx={bloom:!isQuest};
export function resize(){if(renderer.xr.isPresenting)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
export function draw(){if(renderer.xr.isPresenting||!gfx.bloom)renderer.render(scene,camera);else composer.render();}
const pm=new THREE.PMREMGenerator(renderer);export const envMap=pm.fromScene(new RoomEnvironment(),.04).texture;

/* ---------- noise ---------- */
const PERM=new Float32Array(4096);{const r=rng32(77);for(let i=0;i<4096;i++)PERM[i]=r();}
const hsh=(x,y,z)=>PERM[(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))>>>7&4095];
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const a=lerp(lerp(hsh(X,Y,Z),hsh(X+1,Y,Z),u),lerp(hsh(X,Y+1,Z),hsh(X+1,Y+1,Z),u),v),b=lerp(lerp(hsh(X,Y,Z+1),hsh(X+1,Y,Z+1),u),lerp(hsh(X,Y+1,Z+1),hsh(X+1,Y+1,Z+1),u),v);return lerp(a,b,w);}
export const fbm=(x,y,z)=>noise(x,y,z)*.57+noise(x*2.1,y*2.1,z*2.1)*.29+noise(x*4.3,y*4.3,z*4.3)*.14;

/* ---------- surface nets: turns any f(x,y,z) into a mesh, solid where f<0 ---------- */
export function surfaceNets(b0,b1,h,f){
 const nx=Math.ceil((b1[0]-b0[0])/h)+1,ny=Math.ceil((b1[1]-b0[1])/h)+1,nz=Math.ceil((b1[2]-b0[2])/h)+1;
 const g=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),pos=[],ind=[];
 const I=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[I(i,j,k)]=f(b0[0]+i*h,b0[1]+j*h,b0[2]+k*h);
 const v=new Float32Array(8),E=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;
  for(let q=0;q<8;q++){v[q]=g[I(i+(q&1),j+(q>>1&1),k+(q>>2))];if(v[q]<0)m|=1<<q;}
  if(m===0||m===255)continue;let x=0,y=0,z=0,n=0;
  for(let e=0;e<24;e+=2){const a=E[e],b=E[e+1];if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);n++;}
  id[I(i,j,k)]=pos.length/3;pos.push(b0[0]+(i+x/n)*h,b0[1]+(j+y/n)*h,b0[2]+(k+z/n)*h);}
 const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?ind.push(a,c,b,a,d,c):ind.push(a,b,c,a,c,d);};
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const s=g[I(i,j,k)]<0;
  if(j&&k&&s!==g[I(i+1,j,k)]<0)quad(id[I(i,j-1,k-1)],id[I(i,j,k-1)],id[I(i,j,k)],id[I(i,j-1,k)],!s);
  if(i&&k&&s!==g[I(i,j+1,k)]<0)quad(id[I(i-1,j,k-1)],id[I(i-1,j,k)],id[I(i,j,k)],id[I(i,j,k-1)],!s);
  if(i&&j&&s!==g[I(i,j,k+1)]<0)quad(id[I(i-1,j-1,k)],id[I(i,j-1,k)],id[I(i,j,k)],id[I(i-1,j,k)],!s);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(ind);
 const N=new Float32Array(pos.length),e=h*.5;
 for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const l=Math.hypot(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l;}
 geo.setAttribute('normal',new THREE.BufferAttribute(N,3));return geo;}

/* sdf bits */
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
export const ell=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/(a*a),y/(b*b),z/(c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1;};
export const caps=(x,y,z,a,b,r1,r2=r1)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-lerp(r1,r2,t);};
/* sculpt -> geometry with vertex colour + fur mask. paint(x,y,z,nx,ny,nz) => [hex|Color, fur 0..1] */
export function sculpt(b0,b1,h,sdf,paint){const g=surfaceNets(b0,b1,h,sdf),p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),u=new Float32Array(p.count),gl=new Float32Array(p.count),C=new THREE.Color();
 for(let i=0;i<p.count;i++){const r=paint(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));C.set(r[0]);const s=r[3]??1;c[i*3]=C.r*s;c[i*3+1]=C.g*s;c[i*3+2]=C.b*s;u[i]=r[1]||0;gl[i]=r[2]||0;}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('aFur',new THREE.BufferAttribute(u,1));g.setAttribute('aGlow',new THREE.BufferAttribute(gl,1));return g;}

/* ---------- materials ---------- */
export const U={glow:{value:.42},t:{value:0},bake:{value:1},tint:{value:new THREE.Color(1,1,1)}};
const GLSL=`float h31(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export const caveMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
caveMat.onBeforeCompile=s=>{s.uniforms.uBake=U.bake;s.uniforms.uTint=U.tint;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 baked;varying vec3 vBk;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBk=baked;vW=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBake;uniform vec3 uTint;varying vec3 vBk;varying vec3 vW;'+GLSL)
 .replace('#include <color_fragment>','#include <color_fragment>\nfloat gr=vn(vW*2.3)*.6+vn(vW*9.)*.4;diffuseColor.rgb*=.55+gr*.9;')
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vBk*diffuseColor.rgb*uBake*uTint;');};
// one material for nearly every prop: vertex colour + per-vertex glow
export const glowPatch=m=>{m.onBeforeCompile=s=>{s.uniforms.uGlow=U.glow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aGlow;varying float vGl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=aGlow;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGl;uniform float uGlow;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor*vGl*uGlow;');};m.customProgramCacheKey=()=>'glow'+m.type;return m;};
export const propMat=glowPatch(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.55,metalness:.25,envMap,envMapIntensity:.28}));
export const metalMat=glowPatch(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.22,metalness:.85,envMap,envMapIntensity:.8}));
export const gemMat=glowPatch(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.08,metalness:.1,envMap,envMapIntensity:.7}));
export const softMat=glowPatch(new THREE.MeshLambertMaterial({vertexColors:true}));

/* fur: shell-rendered real strands, with animated styles */
export const STYLE={plain:0,stripes:1,lava:2,galaxy:3,rainbow:4,ice:5,toxic:6,gold:7};
export function furMat(u){const m=new THREE.MeshLambertMaterial({vertexColors:true});m.customProgramCacheKey=()=>'fur2';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTime:U.t});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aFur;uniform float uLen,uShells,uTime;varying float vSh,vF;varying vec3 vP;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   vSh=float(gl_InstanceID)/max(uShells,1.);vP=position;vF=aFur;
   transformed+=normal*vSh*uLen*aFur;transformed.y-=vSh*vSh*uLen*.4*aFur;transformed.x+=sin(uTime*2.+position.y*14.)*vSh*vSh*uLen*.12*aFur;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uC1,uC2;uniform float uDen,uTime;uniform int uStyle;varying float vSh,vF;varying vec3 vP;'+GLSL+'vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}')
  .replace('#include <color_fragment>',`vec3 em=vec3(0.);
   if(vF>.35){vec3 q=vP*uDen;float h=h31(floor(q));
    if(vSh>0.&&(h*1.05<vSh||length(fract(q)-.5)>.85*(1.-vSh)+.12))discard;
    float big=vn(vP*9.);vec3 c=mix(uC1,uC2,smoothstep(.35,.75,big));
    if(uStyle==1){c=mix(uC1,uC2,smoothstep(.45,.55,sin(vP.y*42.+vn(vP*11.)*5.)*.5+.5));}
    else if(uStyle==2){float f=vn(vP*8.+vec3(0,-uTime*.5,0));float k=smoothstep(.13,.0,abs(f-.5));c=vec3(.035,.02,.02);em=mix(vec3(1.6,.22,.02),vec3(2.4,1.1,.15),k)*k*1.3;}
    else if(uStyle==3){float n1=vn(vP*5.+uTime*.12),n2=vn(vP*9.-uTime*.1);c=mix(vec3(.02,.01,.07),vec3(.22,.03,.36),n1);em=mix(vec3(.02,.05,.3),vec3(.5,.04,.42),n2)*n1*.7;float st=step(.965,h);em+=st*(.6+.4*sin(uTime*4.+h*600.))*vec3(1.6,1.7,2.2);}
    else if(uStyle==4){c=hue(fract(vP.y*1.3+vP.x*.5+uTime*.25));em=c*c*.22;}
    else if(uStyle==5){c=mix(vec3(.55,.85,1.),vec3(.9,.98,1.),big);em=vec3(.05,.16,.26)*(1.-vSh)+step(.97,h)*vec3(.6,.9,1.2);}
    else if(uStyle==6){float f=vn(vP*10.+vec3(0,uTime*.6,0));c=mix(vec3(.03,.06,.02),vec3(.12,.3,.03),big);em=smoothstep(.55,.8,f)*vec3(.35,1.5,.08);}
    else if(uStyle==7){c=mix(vec3(.75,.4,.04),vec3(1.,.78,.2),big);em=vec3(.3,.16,.01)*vSh+step(.975,h)*vec3(1.6,1.2,.4)*(.5+.5*sin(uTime*5.+h*900.));}
    diffuseColor.rgb=c*mix(.3,1.3,vSh);em*=mix(.5,1.2,vSh);
   }else{if(vSh>0.)discard;diffuseColor.rgb*=vColor;}`)
  .replace('#include <emissivemap_fragment>','float rm=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=em*.6+rm*(diffuseColor.rgb*.55+.03);');};return m;}

/* what is different about the head (the painted face) and the body (the patch on the front) */
const PARTS={'':'float plain=1.;','body':'float plain=1.;if(vP.z<0.){float q=pow(pow(abs(vP.x)/.1226,2.7)+pow(abs(vP.y+.0936)/.1697,2.7),1./2.7);cm*=smoothstep(.975,1.025,q);}','head':'float plain=1.;cm*=1.-smoothstep(.1855,.1885,abs(vP.x));vcl=mix(vec3(.37,.41,.42),vcl,cm);if(vP.z<.0){vec4 f=texture2D(uFace,vec2(vP.x*2.24+.5,1.-((.18-vP.y)*2.1832+.055)));float fa_=f.a*smoothstep(.0,-.03,vP.z);cm*=1.-fa_;if(fa_>.5){plain=smoothstep(.04,.12,f.r)*(1.-smoothstep(.6,.7,f.r));}vcl=mix(vcl,f.rgb,fa_);em+=f.rgb*smoothstep(.62,.8,f.r)*fa_*.6;}'};
/* smooth painted skin for the apes: no strands. aFur says where the colour goes; the rest keeps its own pale paint */
export function skinMat(u,part='',tex=null){const m=new THREE.MeshLambertMaterial({vertexColors:true});m.customProgramCacheKey=()=>'apeskin'+part;const face=tex?{uFace:{value:tex}}:{};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTime:U.t},face);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aFur;varying float vF;varying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vF=aFur;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uC1,uC2;uniform float uTime;uniform int uStyle;'+(part==='head'?'uniform sampler2D uFace;':'')+'varying float vF;varying vec3 vP;'+GLSL+'vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}')
  .replace('#include <color_fragment>',`vec3 em=vec3(0.);float h=h31(floor(vP*115.)),big=vn(vP*9.),pa=vn(vP*26.)*.6+vn(vP*60.)*.4;vec3 c=uC1*(.95+.1*pa);
    if(uStyle==1)c=mix(uC1,uC2,smoothstep(.45,.55,sin(vP.y*42.+vn(vP*11.)*5.)*.5+.5));
    else if(uStyle==2){float f=vn(vP*8.+vec3(0,-uTime*.5,0)),k=smoothstep(.13,.0,abs(f-.5));c=vec3(.035,.02,.02);em=mix(vec3(1.6,.22,.02),vec3(2.4,1.1,.15),k)*k*1.3;}
    else if(uStyle==3){float n1=vn(vP*5.+uTime*.12),n2=vn(vP*9.-uTime*.1);c=mix(vec3(.02,.01,.07),vec3(.22,.03,.36),n1);em=mix(vec3(.02,.05,.3),vec3(.5,.04,.42),n2)*n1*.7+step(.985,h)*(.6+.4*sin(uTime*4.+h*600.))*vec3(1.6,1.7,2.2);}
    else if(uStyle==4){c=hue(fract(vP.y*1.3+vP.x*.5+uTime*.25));em=c*c*.12;}
    else if(uStyle==5){c=mix(vec3(.55,.85,1.),vec3(.9,.98,1.),big);em=vec3(.03,.1,.17);}
    else if(uStyle==6){float f=vn(vP*10.+vec3(0,uTime*.6,0));c=mix(vec3(.03,.06,.02),vec3(.12,.3,.03),big);em=smoothstep(.55,.8,f)*vec3(.35,1.5,.08);}
    else if(uStyle==7){c=mix(vec3(.75,.4,.04),vec3(1.,.78,.2),big);em=vec3(.12,.06,.0);}
    float cm=smoothstep(.44,.56,vF);vec3 vcl=vColor;${PARTS[part]}diffuseColor.rgb=mix(vcl,c,cm);
    /* short soft fur, painted: fine streaks that run down, and bigger soft patches. Far away the streaks fade out */
    float fw=fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z),fa=1.-smoothstep(.003,.012,fw);float st=vn(vec3(vP.x*230.,vP.y*52.,vP.z*230.))*.65+vn(vec3(vP.x*420.+7.,vP.y*95.,vP.z*420.))*.35,pt=vn(vP*13.)*.6+vn(vP*31.+4.)*.4;diffuseColor.rgb*=(1.+(st-.5)*.36*fa*plain)*(.84+.32*pt)*(1.+(vn(vP*95.)-.5)*.34*plain*(1.-smoothstep(.012,.03,fw)));
    em=em*max(cm,step(.62,vcl.r))+diffuseColor.rgb*.07;`)
  .replace('#include <emissivemap_fragment>','float rm=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=em*.6+rm*(diffuseColor.rgb*.28+.015);');};return m;}

/* ---------- batching: many shapes, one draw call ---------- */
const _m=new THREE.Matrix4(),_e=new THREE.Euler(),_qq=new THREE.Quaternion(),_C=new THREE.Color(),_C2=new THREE.Color();
export class Batch{constructor(){this.l=[];}
 add(geo,color,o={}){let g=geo.index?geo.toNonIndexed():geo;const r=new THREE.BufferGeometry();const P=g.attributes.position.clone();r.setAttribute('position',P);r.setAttribute('normal',g.attributes.normal?g.attributes.normal.clone():new THREE.BufferAttribute(new Float32Array(P.count*3),3));
  const c=new Float32Array(P.count*3),gl=new Float32Array(P.count);_C.set(color);if(o.c2!==undefined)_C2.set(o.c2);let lo=1e9,hi=-1e9;if(o.c2!==undefined)for(let i=0;i<P.count;i++){lo=Math.min(lo,P.getY(i));hi=Math.max(hi,P.getY(i));}
  const own=o.keep&&g.attributes.color,og=o.keep&&g.attributes.aGlow;
  for(let i=0;i<P.count;i++){if(own){c[i*3]=own.getX(i);c[i*3+1]=own.getY(i);c[i*3+2]=own.getZ(i);}else{const k=o.c2!==undefined?(P.getY(i)-lo)/(hi-lo||1):0;c[i*3]=lerp(_C.r,_C2.r,k);c[i*3+1]=lerp(_C.g,_C2.g,k);c[i*3+2]=lerp(_C.b,_C2.b,k);}gl[i]=og?og.getX(i):(o.glow||0);}
  r.setAttribute('color',new THREE.BufferAttribute(c,3));r.setAttribute('aGlow',new THREE.BufferAttribute(gl,1));
  const s=o.s??1;if(o.m)_m.copy(o.m);else _m.compose(V3(...(o.p||[0,0,0])),o.q||_qq.setFromEuler(_e.set(...(o.r||[0,0,0]))),Array.isArray(s)?V3(...s):V3(s,s,s));r.applyMatrix4(_m);this.l.push(r);return this;}
 geo(){return mergeGeometries(this.l,false);}
 mesh(mat=propMat){return new THREE.Mesh(this.geo(),mat);}}
export const G={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.IcosahedronGeometry(1,2),ball:new THREE.SphereGeometry(1,16,12),ico:new THREE.IcosahedronGeometry(1,0),cyl:new THREE.CylinderGeometry(1,1,1,14),cyl6:new THREE.CylinderGeometry(1,1,1,6),cone:new THREE.ConeGeometry(1,1,14),cone5:new THREE.ConeGeometry(1,1,5),oct:new THREE.OctahedronGeometry(1,0),dod:new THREE.DodecahedronGeometry(1,0),
 hemi:new THREE.SphereGeometry(1,18,8,0,Math.PI*2,0,Math.PI/2),tor:(r,t,a=Math.PI*2,n=24)=>new THREE.TorusGeometry(r,t,7,n,a),tube:(pts,r,n=20)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),n,r,6)};
G.gem=(()=>{const a=new THREE.CylinderGeometry(.62,1,.75,6);a.translate(0,.375,0);const b=new THREE.ConeGeometry(.62,.5,6);b.translate(0,1,0);return mergeGeometries([a.toNonIndexed(),b.toNonIndexed()]);})(); // unit crystal shard, base at 0

/* ---------- glow sprites, signs ---------- */
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.4)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
export function glow(color,size,o=.6){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:o,fog:false}));s.scale.setScalar(size);return s;}
export function sign(text,color='#fff',h=.6,o={}){const c=document.createElement('canvas'),g=c.getContext('2d'),F=(o.weight||'')+' 80px '+(o.font||'Bungee, Impact, sans-serif');g.font=F;const w=Math.ceil(g.measureText(text).width)+70;c.width=w;c.height=140;g.font=F;g.textAlign='center';g.textBaseline='middle';
 g.shadowColor=color;g.shadowBlur=o.flat?0:24;if(o.flat){g.lineWidth=12;g.strokeStyle='rgba(0,0,0,.85)';g.lineJoin='round';g.strokeText(text,w/2,74);}g.fillStyle=color;g.fillText(text,w/2,74);if(!o.flat){g.fillText(text,w/2,74);g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.75)';g.fillText(text,w/2,74);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;let m;if(o.sprite){m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));m.scale.set(h*w/140,h,1);}
 else m=new THREE.Mesh(new THREE.PlaneGeometry(h*w/140,h),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide}));return m;}

/* ---------- particles: one instanced pool ---------- */
const PN=700,pI=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff}),PN);pI.frustumCulled=false;pI.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(PN*3),3);scene.add(pI);
const parts=Array.from({length:PN},()=>({l:0,m:1,p:V3(),v:V3(),s:.05,g:9,r:0}));let pn=0;const _z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<PN;i++)pI.setMatrixAt(i,_z);
export function puff(p,color,o={}){const n=o.n||1,sp=o.sp??3;for(let i=0;i<n;i++){const q=parts[pn];q.i=pn;q.l=q.m=(o.life||.8)*rnd(.6,1.2);q.p.copy(p);if(o.spread)q.p.add(V3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(o.spread));q.v.set(rnd(-1,1),rnd(-.3,1.3),rnd(-1,1)).multiplyScalar(sp);if(o.v)q.v.add(o.v);q.s=(o.size||.05)*rnd(.6,1.4);q.g=o.g??9;_C.set(Array.isArray(color)?pickOf(color):color).multiplyScalar(o.hot||1.6);pI.setColorAt(pn,_C);pn=(pn+1)%PN;}pI.instanceColor.needsUpdate=true;}
export function tickParts(dt){for(let i=0;i<PN;i++){const q=parts[i];if(q.l<=0)continue;q.l-=dt;if(q.l<=0){pI.setMatrixAt(i,_z);continue;}q.v.y-=q.g*dt;q.p.addScaledVector(q.v,dt);q.r+=dt*6;const s=q.s*Math.min(1,q.l/q.m*2);_m.compose(q.p,_qq.setFromEuler(_e.set(q.r,q.r*.7,i)),V3(s,s,s));pI.setMatrixAt(i,_m);}pI.instanceMatrix.needsUpdate=true;}
