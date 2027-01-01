// The wardrobe: a touch screen with buttons down the side, and a stand that shows you wearing it. One in the lobby, one in the Be the Monster lobby.
import {THREE,V3,G,Batch,sign,propMat,metalMat,gemMat,isQuest,clamp,U} from './core.js';
import {Ape,SHOP,RAR,MONS,item,makeItem,makeMon} from './chars.js';
const PI=Math.PI,CW=1536,CH=960,PW=1.92,PH=1.2,PER=8;
export const TABS=[['mon','MONSTERS'],['head','HATS'],['face','FACE'],['hand','HANDS'],['back','BACK'],['hold','IN HAND'],['fur','FUR'],['trail','TRAILS']];

/* ---------- little pictures of every item, drawn once each ---------- */
const ts=new THREE.Scene(),tc=new THREE.PerspectiveCamera(28,1,.05,40),TN=isQuest?128:192,rt=new THREE.WebGLRenderTarget(TN,TN);ts.fog=new THREE.FogExp2(0,0);
const pics=new Map(),px=new Uint8Array(TN*TN*4),LUT=new Uint8Array(256).map((_,i)=>Math.round(255*Math.min(1,1.06*Math.pow(i/255,1/2.2))));let lit=false;
const VIEW={head:[[-.5,.28,-1],[0,.2,0],1.5],face:[[-.45,.12,-1],[0,-.02,-.2],.82],hand:[[.75,.75,-.9],[0,0,-.03],.58],back:[[.45,.25,1],[0,.05,.2],2.5],hold:[[.9,.35,-.35],[0,.1,-.2],1],fur:[[-.35,.1,-1],[0,.72,0],1.75]};
/* the same number of lights as the game has, so no material is compiled twice */
function lights(scene){lit=true;let p=0,s=0;scene.traverse(o=>{if(o.isPointLight)p++;if(o.isSpotLight)s++;});ts.add(new THREE.HemisphereLight(0xffffff,0x6a6080,2.1));const k=new THREE.DirectionalLight(0xfff2e0,2.6);k.position.set(-.6,1,-.9);ts.add(k);for(let i=0;i<p;i++){const l=new THREE.PointLight(0xffffff,0,1);ts.add(l);}for(let i=0;i<s;i++)ts.add(new THREE.SpotLight(0xffffff,0,1));}
/* how big it is, without the glows and laser beams */
const sizeOf=g=>{g.updateMatrixWorld(true);const b=new THREE.Box3(),q=new THREE.Box3();g.traverse(o=>{if(!o.isMesh||!o.visible||o.material.isMeshBasicMaterial&&o.material.transparent)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));});return[b.getCenter(V3()).toArray(),b.getSize(V3())];};
const keyOf=(t,id,S)=>t+':'+id+(id==='custom'?S.wear.skin:'');
function shoot(D,t,id){const{renderer,scene,S}=D;if(!lit)lights(scene);const g=new THREE.Group();let v=VIEW[t]&&VIEW[t].slice();
 if(t==='mon'){const m=makeMon(id);m.tick?.(.4,.016,0,0);m.lit?.();g.add(m.g);ts.add(g);const[c,s]=sizeOf(g);v=[[-.3,.08,-1],c,clamp(Math.max(s.y,s.x*.8)*1.12,1.6,4.6)];}
 else if(t==='fur'){const a=new Ape({...S.wear,head:'none',face:'none',back:'none',hand:'none',trail:'none',fur:id},isQuest?5:10);a.idle(1,.016);a.sh.visible=false;g.add(a.g);ts.add(g);}
 else{g.add(makeItem(t,id,1));g.userData=g.children[0].userData;ts.add(g);g.userData.tick?.(.5,.016,null);if(id!=='laser'){const[c,s]=sizeOf(g);v[1]=c;v[2]=clamp(s.length()*1.02,.16,2.5);}}
 const d=v[2]/2/Math.tan(14*PI/180),dir=V3(...v[0]).normalize();tc.position.set(...v[1]).addScaledVector(dir,d);tc.lookAt(...v[1]);tc.updateMatrixWorld();
 const xe=renderer.xr.enabled,o=renderer.getRenderTarget(),ca=renderer.getClearAlpha(),cc=renderer.getClearColor(new THREE.Color()).clone(),ub=U.bake?.value;renderer.xr.enabled=false;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(ts,tc);renderer.readRenderTargetPixels(rt,0,0,TN,TN,px);renderer.setRenderTarget(o);renderer.setClearColor(cc,ca);renderer.xr.enabled=xe;if(U.bake)U.bake.value=ub;ts.remove(g);
 const gain=t==='mon'?2.6:1.25,c=document.createElement('canvas');c.width=c.height=TN;const x=c.getContext('2d'),im=x.createImageData(TN,TN);for(let y=0;y<TN;y++)for(let i=0;i<TN;i++){const a=((TN-1-y)*TN+i)*4,b=(y*TN+i)*4,r=px[a],e=px[a+1],l=px[a+2];im.data[b]=LUT[Math.min(255,r*gain|0)];im.data[b+1]=LUT[Math.min(255,e*gain|0)];im.data[b+2]=LUT[Math.min(255,l*gain|0)];im.data[b+3]=Math.max(px[a+3],Math.min(255,(r+e+l)));}x.putImageData(im,0,0);return c;}
const hex=c=>'#'+new THREE.Color(c).getHexString();
function flat(t,id){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');if(id==='none'){g.strokeStyle='#8a80ae';g.lineWidth=13;g.beginPath();g.arc(96,96,52,0,7);g.moveTo(60,132);g.lineTo(132,60);g.stroke();return c;}
 const q=item('trail',id).tc;for(let i=0;i<26;i++){const k=i/25,a=i*2.4;g.globalAlpha=.25+k*.75;g.fillStyle=hex(q[i%q.length]);g.beginPath();g.arc(30+k*120+Math.cos(a)*22*(1-k*.4),150-k*100+Math.sin(a)*22,4+k*11,0,7);g.fill();}return c;}

/* ---------- the furniture ---------- */
function cabinet(parent,p,ry,cv){const g=new THREE.Group();g.position.copy(p);g.rotation.y=ry;const b=new Batch(),m=new Batch(),e=new Batch(),W1=0x5a3a7a,W2=0x3c2654;
 b.add(G.box,W2,{p:[0,1.12,-.2],s:[2.3,1.72,.3]}).add(G.box,W1,{p:[0,.14,-.14],s:[2.44,.28,.5]}).add(G.box,W1,{p:[0,2.02,-.14],s:[2.44,.16,.5]}).add(G.box,0x120d1e,{p:[0,1.14,-.045],s:[2.02,1.3,.03]});
 for(const s of[-1,1]){/* open doors, with things hanging on them */b.add(G.box,W1,{p:[s*1.33,1.1,.06],r:[0,s*-.95,0],s:[.5,1.66,.05]});m.add(G.ball,0xffc21a,{p:[s*1.44,1.1,.27],s:.035});e.add(G.box,0xff5ad0,{p:[s*1.06,1.14,-.03],s:[.025,1.36,.025],glow:2.2});}
 for(const y of[.47,1.81])e.add(G.box,0xff5ad0,{p:[0,y,-.03],s:[2.14,.025,.025],glow:2.2});
 /* the stand you turn on */b.add(G.cyl,0x2a1f3e,{p:[2.35,.1,.25],s:[.72,.2,.72]});e.add(G.tor(.7,.03,PI*2,40),0x3fe0ff,{p:[2.35,.21,.25],r:[PI/2,0,0],glow:2.4});b.add(G.box,0x1c1630,{p:[2.35,1.2,-.5],s:[1.5,2.2,.08]});for(const s of[-1,1])e.add(G.box,0x3fe0ff,{p:[2.35+s*.74,1.2,-.45],s:[.03,2.2,.03],glow:2});
 g.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));for(const[s,id,x,r]of[['head','crown',-.8,.3],['head','tophat',0,-.2],['head','viking',.8,.25]]){const o=makeItem(s,id);o.position.set(x,2.14,-.12);o.rotation.y=PI+r;o.scale.setScalar(.95);g.add(o);}
 const s1=sign('WARDROBE','#ff7ad8',.5);s1.position.set(0,2.78,-.1);g.add(s1);
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(PW,PH),new THREE.MeshBasicMaterial({map:cv,toneMapped:false,fog:false}));scr.position.set(0,1.14,-.02);g.add(scr);parent.add(g);g.updateMatrixWorld(true);const at=(x,y,z)=>V3(x,y,z).applyMatrix4(g.matrixWorld);return{g,scr,p:at(0,0,1.2),doll:at(2.35,.2,.25),c:at(0,0,-.2),d2:at(2.35,0,0),ry};}

export function makeWardrobe(D){const{S,W,P,nf,sfx}=D,c=document.createElement('canvas');c.width=CW;c.height=CH;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const X=W.SX,places=[['hub',cabinet(W.hub,V3(8.1,0,19.9),-PI/2,tex)],['lroom',cabinet(W.rooms.l,V3(W.HALL.x+4.4,0,W.HALL.z+W.HALL.hz-.25),PI,tex)]];
 for(const[,q]of places){const turned=Math.abs(Math.sin(q.ry))>.5,bx=(p,w,d,h)=>{const[a,b]=turned?[d,w]:[w,d];W.boxes.push({x0:p.x-a/2,x1:p.x+a/2,y0:0,y1:h,z0:p.z-b/2,z1:p.z+b/2});};W.emit.push({p:q.p.clone().add(V3(0,2.5,0)).lerp(q.doll.clone().setY(2.5),.6),c:new THREE.Color(0xffe6f6),i:.55,r:7,zone:q.g.parent===W.hub?'hub':'lroom',s:1});bx(q.c,2.4,.4,2.1);bx(q.d2,1.4,1,1.9);}
 const w={tab:'mon',page:0,sel:null,hits:[],hov:null,key:'',cur:null,places,c,say:'',sayT:0,pics};let t_=0,pt=0;
 const doll=new THREE.Group(),ape=new Ape(S.wear,isQuest?6:12);doll.add(ape.g);doll.visible=false;let beast=null,bid='';
 const own=(t,id)=>t==='mon'?id==='gnash'||S.mons.includes(id):S.own[t].includes(id),on=(t,id)=>t==='mon'?S.beast===id:(S.wear[t]||'none')===id,list=()=>w.tab==='mon'?MONS:SHOP[w.tab],find=id=>list().find(i=>i.id===id);
 const tell=(s,good=1)=>{w.say=s;w.sayT=3;w.good=good;};
 const dress=()=>{D.me.setLook(S.wear);W.stage.a.setLook(S.wear);};
 w.press=a=>{const[k,v]=a.split(':');if(k==='tab'){w.tab=v;w.page=0;w.sel=null;w.sayT=0;sfx.step();}
  if(k==='page'){w.page+=+v;sfx.step();}
  if(k==='it'){if(own(w.tab,v)){w.sel=null;if(w.tab==='mon'){S.beast=v;tell('You will play as '+find(v).name);if(D.L.me)D.lobTell();}else{const off=on(w.tab,v)&&w.tab!=='fur'&&v!=='none';S.wear[w.tab]=off?'none':v;tell(off?'Took it off':v==='none'?'Nothing on':'Wearing '+find(v).name);dress();}sfx.cell();D.save();D.hud();}else{w.sel=v;sfx.step();}}
  if(k==='buy'&&w.sel){const i=find(w.sel);if(S.coins<i.price){sfx.no();tell(`You need ${nf(i.price-S.coins)} more coins`,0);}else if(w.tab==='mon'){D.buyMon(i.id);S.beast=i.id;if(D.L.me)D.lobTell();w.sel=null;tell(i.name+' is yours!');D.save();}else{S.coins-=i.price;S.own[w.tab].push(i.id);S.wear[w.tab]=i.id;w.sel=null;sfx.buy();tell(i.name+' is yours!');dress();D.save();D.hud();}}};
 const hitAt=uv=>{const x=uv.x*CW,y=(1-uv.y)*CH;return w.hits.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);};
 w.ray=()=>{if(!w.cur||D.playing())return null;const h=D.ray.intersectObject(w.cur.scr)[0];return h&&h.distance<4?h.uv:null;};
 w.click=()=>{const uv=w.ray();if(!uv)return false;const b=hitAt(uv);if(b)w.press(b.a);return true;};
 function draw(){const g=c.getContext('2d'),T=(s,x,y,z,col,al='left',max)=>{let q=z;do g.font=`${q}px Bungee, Impact`;while(max&&g.measureText(s).width>max&&(q-=2)>12);g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y);},R=(x,y,a,b,r,col)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,a,b,r);g.fill();},H=(x,y,a,b,k)=>w.hits.push({x,y,w:a,h:b,a:k});w.hits=[];
  g.fillStyle='#160f26';g.fillRect(0,0,CW,CH);R(0,0,372,CH,0,'#0e0919');
  TABS.forEach(([k,l],i)=>{const y=12+i*118,s=w.tab===k;R(16,y,340,108,20,s?'#ffc21a':w.hov==='tab:'+k?'#4a3a78':'#2c2148');T(l,186,y+70,40,s?'#1a1028':'#d8ccff','center',300);H(16,y,340,108,'tab:'+k);});
  T(w.tab==='mon'?'PLAY AS':'WEAR',396,66,46,'#ffffff');T(nf(S.coins)+' COINS',CW-24,66,42,'#ffc21a','right');
  const l=list(),pg=Math.ceil(l.length/PER);w.page=clamp(w.page,0,pg-1);l.slice(w.page*PER,w.page*PER+PER).forEach((i,n)=>{const x=392+(n%4)*284,y=92+(n/4|0)*366,mine=own(w.tab,i.id),eq=on(w.tab,i.id),se=w.sel===i.id,hv=w.hov==='it:'+i.id,rc=RAR[i.r].c;R(x,y,272,354,20,eq?'#1f8a5a':se?'#6a3ad0':hv?'#44346e':'#2a2044');R(x+8,y+8,256,226,14,'#120b20');R(x+8,y+228,256,6,0,rc);
   const im=pics.get(keyOf(w.tab,i.id,S));g.globalAlpha=mine||se?1:.72;if(im)g.drawImage(im,x+25,y+10,222,222);else T('...',x+136,y+130,50,'#5a4a80','center');g.globalAlpha=1;
   T(i.name.replace(/ \(.*/,''),x+136,y+276,30,'#fff','center',250);T(eq?'ON':mine?(w.tab==='mon'?'PICK':'WEAR'):nf(i.price),x+136,y+332,40,eq?'#c8ffe0':mine?'#5dffb0':S.coins>=i.price?'#ffc21a':'#ff7a7a','center',240);H(x,y,272,354,'it:'+i.id);});
  if(pg>1){const B=(x,s,a,ok)=>{R(x,832,150,112,18,ok?(w.hov===a?'#5a4a90':'#3a2d60'):'#1e1633');T(s,x+75,907,60,ok?'#fff':'#4a4068','center');if(ok)H(x,832,150,112,a);};B(392,'<','page:-1',w.page>0);B(1366,'>','page:1',w.page<pg-1);}
  const s=w.sel&&find(w.sel);if(s){const ok=S.coins>=s.price;R(562,832,784,112,18,ok?(w.hov==='buy:'?'#ffd75a':'#ffc21a'):'#5a2436');T(ok?`BUY FOR ${nf(s.price)}`:`NEED ${nf(s.price-S.coins)} MORE COINS`,954,906,50,ok?'#1a1028':'#ffb0b8','center',740);H(562,832,784,112,'buy:');}
  else if(w.sayT>0)T(w.say,954,904,44,w.good?'#5dffb0':'#ff7a7a','center',770);else T(pg>1?`PAGE ${w.page+1} OF ${pg}`:'TOUCH ONE TO PUT IT ON',954,904,38,'#8a80ae','center',770);tex.needsUpdate=true;}
 const v=V3(),q=new THREE.Quaternion();
 w.tick=(dt,t,arms)=>{let n=null,d=8;const z=W.zone(P.pos);if(!D.playing())for(const[k,o]of places)if(k===z){const e=o.p.distanceTo(P.pos);if(e<d){d=e;n=o;}}w.cur=n;if(!n){doll.visible=false;return;}
  if(doll.parent!==n.g.parent)n.g.parent.add(doll);doll.visible=true;doll.position.copy(n.doll);doll.rotation.y=n.ry+PI+Math.sin(t*.5)*.7;
  /* dress the stand: what you wear, plus whatever you are looking at */const mo=w.tab==='mon',id=mo?(w.sel||S.beast):'';if(id!==bid){bid=id;if(beast)doll.remove(beast.g);beast=null;if(id){beast=makeMon(id);beast.lit?.();beast.g.scale.setScalar(.66);doll.add(beast.g);}}ape.g.visible=!mo;if(mo)beast?.tick(t,dt,0,0);else{const lk=w.sel?{...S.wear,[w.tab]:w.sel}:S.wear;ape.setLook(lk);ape.trailOn=w.tab==='trail';ape.idle(t,dt);ape.tick(t,dt);}
  /* pictures: the page you are on first */if((pt-=dt)<0&&d<6){pt=isQuest?.14:.05;const l=list(),k=[...l.slice(w.page*PER,w.page*PER+PER),...l].find(i=>!pics.has(keyOf(w.tab,i.id,S)));if(k){const e=keyOf(w.tab,k.id,S);let im;try{im=w.tab==='trail'||k.id==='none'?flat(w.tab,k.id):shoot(D,w.tab,k.id);}catch(er){console.error('wardrobe picture',k.id,er);im=flat(w.tab,'none');}pics.set(e,im);}}
  w.hov=null;if(d<4){const uv=w.aimed?.();if(uv)w.hov=hitAt(uv)?.a||null;}if(w.sayT>0)w.sayT-=dt;
  const key=[w.tab,w.page,w.sel,w.hov,S.coins,S.beast,S.mons.length,JSON.stringify(S.wear),pics.size,w.sayT>0?w.say:''].join('|');if(key!==w.key&&(t_-=dt)<=0){t_=.06;w.key=key;draw();}
  /* VR: press it with your fingers */if(arms&&d<3)for(const h of['L','R']){const a=arms(h);if(!a)continue;v.set(0,0,-.13).applyQuaternion(a.q).add(a.p);(w.tips||={})[h]=v.clone();n.scr.worldToLocal(v);const at=Math.abs(v.x)<PW/2&&Math.abs(v.y)<PH/2;if(at&&v.z<.05&&v.z>-.3){if(!w['i'+h]){w['i'+h]=true;const b=hitAt({x:v.x/PW+.5,y:v.y/PH+.5});if(b){D.buzz(h,.8,50);w.press(b.a);}}}else if(v.z>.075||!at)w['i'+h]=false;}};
 return w;}
