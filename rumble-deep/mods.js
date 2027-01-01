// The Mod Shop: a room of panels you buy mods from, and the mod menu that opens on your left hand with A (M on a computer).
import {THREE,V3,G,Batch,sign,propMat,metalMat,gemMat,isQuest,rnd,U} from './core.js';
const PI=Math.PI;
/* cheapest first. Change names and prices here */
export const MODS=[
 {k:'long',n:'Long Arms',d:'Reach further and push harder',price:2000,c:'#5dffb0'},
 {k:'jump',n:'Super Jump',d:'Jump more than twice as high',price:10000,c:'#ff8a3a'},
 {k:'moon',n:'Moon Gravity',d:'Float down slowly',price:20000,c:'#b9a8ff'},
 {k:'radar',n:'Monster Radar',d:'See the monster through walls',price:30000,c:'#ff4a5a'},
 {k:'plat',n:'Platforms',d:'Grip in the air to hold on to nothing',kd:'Press T in the air to stand on nothing',price:50000,c:'#3fe0ff'},
 {k:'fly',n:'Fly',d:'Left stick up to fly. Not in rounds',kd:'Hold Space to fly. Not in rounds',price:100000,c:'#ff6ad8'},
 {k:'mega',n:'Mega Arms',d:'Arms that are twice as long again',price:250000,c:'#ffe86a'}];
/* ---------- a little picture for each mod ---------- */
function icon(g,k,x,y,s,c){g.save();g.translate(x,y);g.scale(s/100,s/100);g.lineCap=g.lineJoin='round';const L=(p,w=9,col=c)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.stroke();},O=(a,b,r,col=c)=>{g.fillStyle=col;g.beginPath();g.arc(a,b,r,0,7);g.fill();};
 const ape=(ax,ay,arms,s_=1)=>{for(const q of arms){L(q,10);O(...q[q.length-1],8);}O(ax,ay+20*s_,17*s_);O(ax,ay-6*s_,13*s_);O(ax,ay-4*s_,8*s_,'#f2dcc0');O(ax-3.5*s_,ay-6*s_,1.9*s_,'#111');O(ax+3.5*s_,ay-6*s_,1.9*s_,'#111');};
 if(k==='long')ape(0,-14,[[[-12,0],[-32,-4],[-42,38]],[[12,0],[32,-4],[42,38]]]);
 if(k==='mega')ape(0,-26,[[[-7,-16],[-38,-30],[-46,42]],[[7,-16],[38,-30],[46,42]]],.6);
 if(k==='jump'){ape(0,-20,[[[-12,-4],[-30,-20],[-34,-38]],[[12,-4],[30,-20],[34,-38]]],.9);L([[0,20],[0,44]],8);L([[-12,31],[0,19],[12,31]],8);}
 if(k==='moon'){O(0,0,36);O(16,-10,31,'#171027');O(30,-30,3);O(38,4,2.5);O(20,20,2.5);}
 if(k==='radar'){g.strokeStyle=c;g.lineWidth=4;for(const r of[14,27,40]){g.beginPath();g.arc(0,0,r,0,7);g.stroke();}L([[0,0],[28,-28]],5);O(-16,-18,7,'#fff');}
 if(k==='plat'){ape(0,-22,[[[-12,-6],[-24,8],[-26,22]],[[12,-6],[24,8],[26,22]]],.9);L([[-42,32],[-12,32]],11);L([[12,32],[42,32]],11);}
 if(k==='fly'){ape(0,-8,[[[-12,2],[-28,-4],[-44,-18]],[[12,2],[28,-4],[44,-18]]]);L([[-26,10],[-38,-2]],6);L([[26,10],[38,-2]],6);L([[-8,34],[-8,44]],5);L([[8,34],[8,44]],5);}
 g.restore();}
const txt=(g,s,x,y,z,col,al='left',max)=>{let q=z;do g.font=`${q}px Bungee, Impact`;while(max&&g.measureText(s).width>max&&(q-=2)>12);g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y);},rr=(g,x,y,a,b,r,col)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,a,b,r);g.fill();};
const tx=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;},cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};

export function makeMods(D){const{S,W,P,nf,sfx,puff}=D,q=W.ROOM.x,room=W.rooms.x;
 S.mods||=[];S.modOn||=[];/* Speed Boost was taken out of the game: whoever bought it gets the coins back */if(S.mods.includes('speed'))S.coins+=5000;S.mods=S.mods.filter(k=>MODS.some(m=>m.k===k));S.modOn=S.modOn.filter(k=>S.mods.includes(k));
 const M={open:false,panels:[],MODS},own=k=>S.mods.includes(k),on=k=>S.modOn.includes(k);
 /* mods only work while you are an ape */
 M.has=k=>on(k)&&!D.isMon()&&!D.noMods()&&(k!=='fly'||!D.playing());M.arm=()=>M.has('mega')?2.3:M.has('long')?1.5:1;
 M.toggle=k=>{const m=MODS.find(m=>m.k===k);if(!own(k)){sfx.no();D.toast(`Buy ${m.n} in the Mod Shop: ${nf(m.price)} coins`,'#ffc21a');return;}S.modOn=on(k)?S.modOn.filter(x=>x!==k):[...S.modOn,k];if(on('long')&&on('mega'))S.modOn=S.modOn.filter(x=>x!==(k==='mega'?'long':'mega'));sfx.cell();D.save();D.reset();};
 M.buy=k=>{const m=MODS.find(m=>m.k===k);if(own(k))return M.toggle(k);if(S.coins<m.price){sfx.no();return D.toast(`You need ${nf(m.price-S.coins)} more coins`,'#ff7a7a');}S.coins-=m.price;S.mods.push(k);sfx.buy();M.toggle(k);puff(P.pos.clone().add(V3(0,1.1,0)),[0xffffff,+('0x'+m.c.slice(1)),0xffc21a],{n:60,sp:5,size:.05,hot:2.4,life:1.3});D.title(m.n.toUpperCase(),D.xr()?'is yours! Press A for your mod menu':'is yours! Press M for your mod menu',m.c);D.save();D.hud();};
 /* ---------- the panels on the walls ---------- */
 const b=new Batch(),m=new Batch(),e=new Batch(),X=(x,z,w,d,h)=>W.boxes.push({x0:x-w/2,x1:x+w/2,y0:0,y1:h,z0:z-d/2,z1:z+d/2});
 MODS.forEach((o,i)=>{const back=i>1&&i<6,ry=back?0:i<2?PI/2:-PI/2,col=+('0x'+o.c.slice(1)),p=back?V3(q.x-5.4+(i-2)*3.6,0,q.z-q.hz+.12):V3(q.x+(i<2?-1:1)*(q.hx-.12),0,q.z+(i>5?0:i%2^(i<2)?-1.9:1.9)),f=V3(Math.sin(ry),0,Math.cos(ry)),at=(d,y,s=0)=>V3(p.x+f.x*d+f.z*s,y,p.z+f.z*d-f.x*s);
  m.add(G.box,0x1b1a26,{p:at(.02,2.25).toArray(),r:[0,ry,0],s:[2.72,3.0,.1]});for(const s of[-1,1]){e.add(G.box,col,{p:at(.06,2.25,s*1.34).toArray(),r:[0,ry,0],s:[.05,2.98,.06],glow:2.2});e.add(G.box,col,{p:at(.06,2.25+s*1.48).toArray(),r:[0,ry,0],s:[2.72,.05,.06],glow:2.2});}
  const c=cv(480,540),t=tx(c),pl=new THREE.Mesh(new THREE.PlaneGeometry(2.56,2.88),new THREE.MeshBasicMaterial({map:t,toneMapped:false,fog:false}));pl.position.copy(at(.09,2.25));pl.rotation.y=ry;room.add(pl);
  const bp=at(1.5,.36);b.add(G.box,0x35304a,{p:bp.toArray(),r:[0,ry,0],s:[.62,.72,.46]});e.add(G.cyl,col,{p:at(1.5,.77).toArray(),s:[.17,.07,.17],glow:1.5});X(bp.x,bp.z,.6,.6,.72);
  const P_={o,c,t,p:at(2.15,0),btn:at(1.5,.82),key:''};M.panels.push(P_);
  D.T_.push({p:P_.p,r:1.35,btn:P_.btn,ok:()=>!D.inMine(),get l(){return own(o.k)?`Turn ${o.n} ${on(o.k)?'off':'on'}`:`Buy ${o.n}: ${nf(o.price)} coins`;},f(){M.buy(o.k);}});});
 /* a big glowing gorilla hand print on the floor, and the sign */
 for(const[r,c]of[[1.9,0x3fe0ff],[1.6,0xff6ad8]])e.add(G.tor(r,.03,PI*2,48),c,{p:[q.x,.02,q.z+.6],r:[PI/2,0,0],glow:2});e.add(G.cyl,0x3fe0ff,{p:[q.x,.008,q.z+.9],s:[.42,.012,.36],glow:1.2});for(let i=0;i<4;i++)e.add(G.cyl,0x3fe0ff,{p:[q.x-.45+i*.3,.008,q.z+.2-(i%3?.1:0)],s:[.11,.012,.24],glow:1.2});e.add(G.cyl,0x3fe0ff,{p:[q.x+.66,.008,q.z+.8],r:[0,-.7,0],s:[.11,.012,.22],glow:1.2});
 room.add(b.mesh(propMat),m.mesh(metalMat),e.mesh(gemMat));const s1=sign('MOD SHOP','#3fe0ff',.44);s1.position.set(q.x,3.99,q.z-q.hz+.3);room.add(s1);
 const s2=sign('PRESS A TO OPEN YOUR MOD MENU','#ffffff',.34,{flat:1});s2.position.set(q.x-4.4,2.6,q.z+q.hz-.2);s2.rotation.y=PI;room.add(s2);
 const how=o=>!D.xr()&&o.kd||o.d;
 function drawPanel(p){const g=p.c.getContext('2d'),o=p.o,w=480,mine=own(o.k),y_=on(o.k);const gr=g.createLinearGradient(0,0,0,540);gr.addColorStop(0,'#211838');gr.addColorStop(1,'#100b1c');g.fillStyle=gr;g.fillRect(0,0,w,540);txt(g,o.n.toUpperCase(),240,62,46,o.c,'center',440);icon(g,o.k,240,205,210,o.c);
  const W_=how(o).split(' ');g.font='600 29px system-ui';g.textAlign='center';g.fillStyle='#e6def8';let l='',y=362;for(const s of W_){if(g.measureText(l+' '+s).width>430){g.fillText(l,240,y);y+=36;l=s;}else l=l?l+' '+s:s;}g.fillText(l,240,y);
  rr(g,40,430,400,86,18,mine?(y_?'#1f8a5a':'#3a2d60'):S.coins>=o.price?'#ffc21a':'#4a2034');txt(g,mine?(y_?'ON':'OFF'):nf(o.price)+' COINS',240,490,46,mine?'#fff':S.coins>=o.price?'#1a1028':'#ffb0b8','center',370);p.t.needsUpdate=true;}
 /* ---------- the menu on your hand ---------- */
 const CW=640,RH=92,CH=108+RH*MODS.length+14,c=cv(CW,CH),t=tx(c),PW=.36,PH=PW*CH/CW,menu=new THREE.Mesh(new THREE.PlaneGeometry(PW,PH),new THREE.MeshBasicMaterial({map:t,toneMapped:false,fog:false,transparent:true,depthTest:false,side:THREE.DoubleSide}));menu.renderOrder=50;menu.visible=false;menu.frustumCulled=false;D.scene.add(menu);M.menu=menu;let key='',hov=-1,inn=false,cool=0;
 const row=uv=>{const i=Math.floor(((1-uv.y)*CH-108)/RH);return i>=0&&i<MODS.length?i:-1;};
 function drawMenu(){const g=c.getContext('2d');g.clearRect(0,0,CW,CH);rr(g,0,0,CW,CH,30,'#140e24');rr(g,6,6,CW-12,90,26,'#2c1f52');txt(g,'MOD MENU',28,68,44,'#3fe0ff');txt(g,nf(S.coins),CW-28,66,34,'#ffc21a','right',230);
  MODS.forEach((o,i)=>{const y=108+i*RH,mine=own(o.k),y_=on(o.k),dead=o.k==='fly'&&D.playing();rr(g,12,y,CW-24,RH-10,18,y_?'#1f6a4a':hov===i?'#43346e':'#241a3e');icon(g,o.k,56,y+41,66,mine?o.c:'#6d6290');txt(g,o.n,106,y+54,35,mine?'#fff':'#8d82ad','left',300);if(!D.xr())txt(g,String(i+1),CW-200,y+52,26,'#8d82ad','right');
   rr(g,CW-188,y+12,162,RH-34,14,mine?(dead?'#5a4a20':y_?'#3dff9a':'#3a2d60'):'#1a1230');txt(g,mine?(dead?'LOBBY':y_?'ON':'OFF'):nf(o.price),CW-107,y+53,32,mine&&y_&&!dead?'#0c2a1a':mine?'#fff':'#ffc21a','center',140);});t.needsUpdate=true;}
 M.show=v=>{if(v&&D.isMon())return;M.open=v;menu.visible=v;sfx.step();if(v){inn=true;cool=.25;key='';M.place();}};
 const C=V3(),v=V3(),rq=new THREE.Quaternion();
 M.place=()=>{D.camera.getWorldPosition(C);if(D.xr()){const a=D.arm('L');if(!a)return;const d=a.distanceTo(C),s=Math.max(.9,Math.min(2.4,d/.62));a.y+=(PH*.5+.1)*s;/* a bit towards the middle of your view */a.add(v.set(.17*s,0,0).applyQuaternion(D.camera.getWorldQuaternion(rq)).setY(0));menu.position.lerp(a,menu.position.distanceTo(a)>1?1:.55);menu.scale.setScalar(s);menu.lookAt(C);}
  else{D.camera.getWorldQuaternion(rq);menu.position.set(-.5,0,-1).applyQuaternion(rq).add(C);menu.scale.setScalar(1.75);menu.quaternion.copy(rq);}menu.updateMatrixWorld();};
 M.press=i=>{if(!MODS[i]||cool>0)return;cool=.3;if(D.xr())D.buzz('R',.8,50);M.toggle(MODS[i].k);if(i===0||MODS[i].k==='mega')cool=1;/* your arm has just changed length: do not press it twice */};
 /* point and pull the trigger */
 M.ray=()=>{if(!M.open)return null;const h=D.ray.intersectObject(menu)[0];return h?row(h.uv):null;};
 /* ---------- platforms, radar ---------- */
 const PM=[0,1].map(()=>{const g=new THREE.Mesh(new THREE.BoxGeometry(.62,.06,.62),new THREE.MeshBasicMaterial({color:0x3fe0ff,transparent:true,opacity:.75,fog:false}));g.visible=false;D.scene.add(g);return{g,b:null,t:0,was:false};});M.PM=PM;
 const drop=p=>{if(p.b){const i=W.boxes.indexOf(p.b);if(i>=0)W.boxes.splice(i,1);p.b=null;p.g.visible=false;}},put=(p,x,y,z,r,life)=>{drop(p);p.b={x0:x-r,x1:x+r,y0:y-.06,y1:y,z0:z-r,z1:z+r};W.boxes.push(p.b);p.g.scale.set(r/.31,1,r/.31);p.g.position.set(x,y-.03,z);p.g.visible=true;p.t=life;sfx.cell();};
 M.grip=(h,g)=>{const p=PM[h==='L'?0:1];if(g&&!p.was&&M.has('plat')&&!D.busy(h)){const a=D.arm(h);if(a&&W.air(a.x,a.y,a.z)>.2&&!D.hs[h].t)put(p,a.x,a.y-.05,a.z,.31,3);}else if(!g&&p.b)drop(p);p.was=g;};
 M.step=()=>{if(M.has('plat')&&!P.ground)put(PM[0],P.pos.x,P.pos.y-.04,P.pos.z,.6,3);};
 const rad=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=cv(128,128),g=c.getContext('2d');g.fillStyle='#ff2a3a';g.strokeStyle='#ff2a3a';g.lineWidth=9;g.beginPath();g.arc(64,64,48,0,7);g.stroke();for(const s of[-1,1]){g.beginPath();g.moveTo(64+s*38,46);g.lineTo(64+s*10,60);g.lineTo(64+s*28,70);g.fill();}g.beginPath();for(let i=0;i<7;i++)g.lineTo(38+i*8.6,i%2?94:80);g.stroke();return tx(c);})(),depthTest:false,transparent:true,fog:false,toneMapped:false})),rads=[];rad.renderOrder=49;
 M.tick=dt=>{cool-=dt;if(M.open&&D.isMon())M.show(false);if(M.open&&!D.live())menu.visible=false;
  for(const p of PM)if(p.b){p.t-=dt;p.g.material.opacity=p.t<.8?.25+.5*Math.abs(Math.sin(p.t*14)):.75;if(p.t<=0||!M.has('plat'))drop(p);}
  const at=M.has('radar')&&D.live()?D.hunters():[];while(rads.length<at.length){const s=rad.clone();rads.push(s);D.scene.add(s);}rads.forEach((s,i)=>{s.visible=i<at.length;if(s.visible){D.camera.getWorldPosition(C);s.position.copy(at[i]).setY(at[i].y+1.3);const d=s.position.distanceTo(C);s.scale.setScalar(Math.max(.5,d*.07)*(1+.08*Math.sin(U.t.value*6)));}});
  if(room.visible)for(const p of M.panels){const o=p.o,k=[own(o.k),on(o.k),S.coins>=o.price,D.xr()].join();if(k!==p.key){p.key=k;drawPanel(p);}}
  if(!M.open||!D.live())return;menu.visible=true;M.place();hov=-1;
  if(D.xr()){D.aimR();const h=M.ray();if(h!==null)hov=h;const a=D.arm('R');if(a){const tip=D.tip('R',a);menu.worldToLocal(v.copy(tip));const s=menu.scale.x,z=v.z*s,ok=Math.abs(v.x)<PW/2&&Math.abs(v.y)<PH/2;if(ok&&z<.03&&z>-.25){if(!inn){inn=true;M.press(row({y:v.y/PH+.5}));}}else if(!ok||z>.05)inn=false;if(ok&&z<.2)hov=row({y:v.y/PH+.5});}}
  const k=[S.coins,S.mods.join(),S.modOn.join(),hov,D.playing(),D.xr()].join('|');if(k!==key){key=k;drawMenu();}};
 return M;}
