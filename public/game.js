import * as T from '/three/three.module.js';
import {person,animate} from './chars.js';
import {makeAnimal,animateAnimal} from './animals.js';
import {buildCity} from './city.js';
import {makeVolumetrics} from './vol.js';
import {makeViewModel} from './vm.js';
const $=id=>document.getElementById(id),COATS=[0xc8553d,0x2f6f73,0xd9a441,0x6b5b95,0x3d5a80,0x8a9a5b];
['Brick','Teal','Mustard','Plum','Navy','Sage'].forEach((n,i)=>$('coat').add(new Option(n+' coat',i)));
const ren=new T.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));ren.setSize(innerWidth,innerHeight);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMappingExposure=1.05;ren.toneMapping=T.ACESFilmicToneMapping;document.body.prepend(ren.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x8d7a9e);scene.fog=new T.Fog(0x8d7a9e,30,120);
const cam=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,200);
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)};
const hemi=new T.HemisphereLight(0xbfd0ff,0x6b4a3a,1.4);scene.add(hemi);
const sun=new T.DirectionalLight(0xffb46b,2.6);sun.position.set(-40,45,20);sun.castShadow=true;sun.shadow.radius=4;sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:150});scene.add(sun);
const vol=makeVolumetrics(ren,scene,cam,sun,hemi),vm=makeViewModel(scene,cam);
// soft contact shadow under each character
const blobC=document.createElement('canvas');blobC.width=blobC.height=64;{const x=blobC.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
const blobG=new T.PlaneGeometry(1.1,1.1).rotateX(-Math.PI/2),blobM=new T.MeshBasicMaterial({map:new T.CanvasTexture(blobC),transparent:true,depthWrite:false}),blobs=new T.InstancedMesh(blobG,blobM,48),bm=new T.Matrix4();blobs.frustumCulled=false;blobs.count=0;scene.add(blobs);
let boxes=[];
const ring=new T.Mesh(new T.CylinderGeometry(1,1,6,96,1,true),new T.MeshBasicMaterial({color:0xff5d73,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));ring.position.y=3;ring.visible=false;scene.add(ring);
function quality(q){ren.setPixelRatio(Math.min(devicePixelRatio,[.8,1.25,2][q]));ren.setSize(innerWidth,innerHeight);sun.castShadow=q>0;sun.shadow.mapSize.setScalar(q>1?4096:2048);sun.shadow.map?.dispose();sun.shadow.map=null;localStorage.q=q}
$('quality').value=localStorage.q??1;$('quality').onchange=e=>quality(+e.target.value);quality(+$('quality').value);
const people=new Map();let party,room,me,state,yaw=0,pitch=.25,first=false,gun=false,crouch=false,pose=0,keys={};
const note=s=>{$('note').textContent=s;clearTimeout(note.t);note.t=setTimeout(()=>$('note').textContent='',4000)};
const client=new Colyseus.Client(location.origin.replace(/^http/,'ws'));
$('form').onchange=()=>room?.send('pick',+$('form').value);
function clear(){$('stam').hidden=true;$('cross').hidden=true;ads=false;first=false;people.forEach(g=>{scene.remove(g);g.traverse(o=>{if(o.isSkinnedMesh){o.geometry.dispose();o.skeleton.dispose()}})});people.clear();state=me=null;gun=crouch=false;pose=0;ring.visible=false;$('hud').textContent=''}
let city,seed,ads=false,hud={},ac;
function sound(kind,x=cam.position.x,z=cam.position.z){ac??=new AudioContext();ac.resume();const dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz),vol=1/(1+d*.12),
 len={shot:.22,click:.03,reload:.08,road:.07,walk:.06,grass:.09}[kind],buf=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**4;
 const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),pan=ac.createStereoPanner();src.buffer=buf;f.frequency.value={shot:2200,road:900,walk:1700,grass:450}[kind]||5000;g.gain.value=muted?0:vol*(kind==='shot'?.8:.3);
 pan.pan.value=d>.5?(-dx*Math.cos(yaw)+dz*Math.sin(yaw))/d:0;src.connect(f).connect(g).connect(pan).connect(ac.destination);src.start()}
let muted=false,amb,ground;
function ambience(){if(amb)return;ac??=new AudioContext();ac.resume();amb=ac.createGain();amb.gain.value=muted?0:1;amb.connect(ac.destination);
 const buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=buf.getChannelData(0);let v=0;for(let i=0;i<d.length;i++)d[i]=v=(v+.05*(Math.random()*2-1))/1.02;
 for(const[type,hz,vol,rate]of[['lowpass',260,.22,.07],['bandpass',520,.06,3.1]]){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),depth=ac.createGain();s.buffer=buf;s.loop=true;f.type=type;f.frequency.value=hz;g.gain.value=vol;l.frequency.value=rate;depth.gain.value=vol*.4;l.connect(depth).connect(g.gain);s.connect(f).connect(g).connect(amb);s.start(0,Math.random()*3);l.start()}}
addEventListener('pointerdown',ambience);
const surface=(x,z)=>{if(!ground)return'walk';if(ground.roads.x.some(([a,b])=>x>a&&x<b)||ground.roads.z.some(([a,b])=>z>a&&z<b))return'road';return ground.blocks.some(([a,b,c,d,k])=>k==='park'&&x>a&&x<c&&z>b&&z<d)?'grass':'walk'};
const SKY={day:[0x9fbbd8,0xfff0d8,2.8,1.2,160],overcast:[0x8f98a6,0xdfe4ee,1.1,1.8,120],evening:[0x8d7a9e,0xffb46b,2.6,1.25,120],night:[0x141b33,0x8fa8ff,.7,.7,95],fog:[0xaab0b4,0xe8e8e8,1,1.6,60]};
function load(n){if(n===seed)return;seed=n;const map=genMap(n);ground=map;if(city){scene.remove(city);city.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.normalMap?.dispose();o.material?.roughnessMap?.dispose();o.material?.dispose()})}
 city=buildCity(scene,map);boxes=map.solid.filter(b=>b[4]>1.6);const[sky,c,i,h,far]=SKY[map.tod];scene.background.set(sky);scene.fog.color.set(sky);scene.fog.far=far;sun.color.set(c);sun.intensity=i;hemi.intensity=h;vol.setMap(map,sky,c);note(map.name+', '+map.tod)}
function bind(r){room=r;$('home').hidden=true;$('lob').hidden=false;
 r.onMessage('map',load);r.onMessage('pong',t=>{ping=Date.now()-t;net('Connected',ping)});
 r.onMessage('lobby',l=>{if(l.phase==='lobby')r.send('pick',+$('form').value);party=l.code;const pub=party==='PUBLIC',need=Math.max(0,l.min-l.list.length);$('invite').hidden=pub;$('start').hidden=pub||!l.host;$('start').disabled=need>0;
  if(l.phase!=='lobby')return;clear();$('menu').hidden=false;
  $('info').innerText=(pub?'Quick match':'Party password: '+party)+'\nPlayers: '+l.list.join(', ')+'\n'+(need?'Waiting for '+need+' more player':pub?'Starting soon':l.host?'Press Start match when everyone is here':'Waiting for the host to start')});
 r.onMessage('you',id=>{me=id;$('menu').hidden=true;note('Click the screen to look around. You look like everyone else.')});
 r.onMessage('s',s=>{state=s;hud=s;$('stam').hidden=s.dead;$('stam').value=s.st;ring.visible=s.radius<75;ring.scale.set(s.radius,1,s.radius);
  $('hud').textContent=`Time ${s.t/60|0}:${String(s.t%60).padStart(2,'0')}\nCivilians shot ${s.npc} of 3\nPistol ${gun?(s.rel?'reloading':'in hand'):'holstered'}  ${s.ammo} / ${s.spare}\nSuspicion ${s.sus}%\n${s.dead?'Eliminated':s.out?'Outside the cordon, get back!':'Alive'}`;
  for(const [id,x,z,rot,m,c,g,coat,dead,y,kind] of s.a){let p=people.get(id),at0=null;if(p&&(p.userData.kind||0)!==kind){at0=p.position.clone();scene.remove(p);p.traverse(o=>{if(o.isSkinnedMesh){o.geometry.dispose();o.skeleton.dispose()}});p=null}if(!p){p=kind?makeAnimal(kind):person(COATS[coat],id);scene.add(p);p.position.copy(at0||{x,y:0,z});people.set(id,p)}Object.assign(p.userData,{x,z,rot,m,c,g,dead,y});const q=p.userData,now=performance.now(),l=q.buf?.at(-1);if(l&&now>l[0]){const s=1000/Math.max(40,now-l[0]);q.sv=[(x-l[1])*s,(z-l[2])*s]}const buf=q.buf??=[];buf.push([performance.now(),x,z]);if(buf.length>12)buf.shift()}});
 r.onMessage('note',note);r.onMessage('reload',m=>{const q=people.get(m.id);if(!q)return;q.userData.reload=1.8;const{x,z}=q.position;sound('reload',x,z);setTimeout(()=>sound('reload',x,z),1400)});
 r.onMessage('form',k=>note('You are now: '+FORMS[k]));r.onMessage('shot',s=>{const q=people.get(s.id);if(q)q.userData.recoil=1;if(s.id===me)vm.fire(first);sound('shot',s.x,s.z);if(s.id===me)pitch=Math.max(-.2,pitch-.035);const l=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(s.x,1.4,s.z),new T.Vector3(s.tx,1.4,s.tz)]),new T.LineBasicMaterial({color:0xfff0b0}));scene.add(l);setTimeout(()=>{scene.remove(l);l.geometry.dispose();l.material.dispose()},120)});
 r.onMessage('end',e=>{document.exitPointerLock();$('menu').hidden=false;$('info').innerText=(e.winner?e.winner+' wins':'No one survived')+'\n\n'+e.stats.map(p=>`${p.name}: ${p.kills} players, ${p.npc} civilians, ${p.time}s survived`).join('\n')+'\n\nBack to the lobby shortly.'});
 r.onLeave(async code=>{if(code===1000||code===4000)return;note('Reconnecting…');net('Reconnecting…');for(let i=0;i<8;i++){await new Promise(f=>setTimeout(f,2000));try{bind(await client.reconnect(r.reconnectionToken));return net('Connected')}catch(e){}}net('Disconnected');note('Connection lost. Reloading…');setTimeout(()=>location.reload(),3000)})}
const invited=new URLSearchParams(location.search).get('party');
if(invited){$('code').value=invited;setTimeout(()=>enter('join'))}
$('invite').onclick=async()=>{let base=location.origin;if(['localhost','127.0.0.1'].includes(location.hostname))try{base=(await(await fetch('/lan')).json()).url||base}catch(e){}const u=base+'/?party='+party;const lan=/\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u);try{await navigator.clipboard.writeText(u);note(lan?'Link copied. It only works on your Wi-Fi: host the game online for friends elsewhere.':'Invite link copied')}catch(e){note(u)}};
const net=(s,ms)=>$('net').textContent=ms===undefined?s:`${s} · ${ms} ms (${ms<100?'good':ms<220?'fair':'poor'})`;
setInterval(()=>{if(room?.connection.isOpen)room.send('ping',Date.now())},2000);
fetch('/health').then(r=>net(r.ok?'Server online':'Server unavailable')).catch(()=>net('Server unavailable'));
const WHY={missing:'No party has that password on this server. Check you both opened the same web address.',full:'That party is full.',started:'That match already started. Try again when it ends.'};
let busy=false;
async function enter(kind){if(busy||!$('lob').hidden)return;if(kind==='join'&&!$('code').value.trim())return note('Enter the party password first.');const code=kind==='pub'?'PUBLIC':kind==='priv'?Math.random().toString(36).slice(2,7).toUpperCase():$('code').value.trim().toUpperCase();
 const o={code,name:$('name').value,coat:+$('coat').value};
 busy=true;net('Connecting…');const slow=setTimeout(()=>net('Still connecting. A sleeping server can take a minute…'),6000);
 try{bind(await(kind==='pub'?client.joinOrCreate('game',o):kind==='priv'?client.create('game',o):client.join('game',o)));net('Connected')}catch(e){let s;try{s=(await(await fetch('/room/'+encodeURIComponent(code))).json()).state}catch(x){}
  net(s?'Not connected':'Server unavailable');note(s?WHY[s]||'Could not join. Please try again.':'Cannot reach the server.')}finally{busy=false;clearTimeout(slow)}}
for(const k of['pub','priv','join'])$(k).onclick=()=>enter(k);
$('start').onclick=()=>room.send('start');
$('leave').onclick=async()=>{await room.leave();room=null;net('Disconnected');clear();$('lob').hidden=true;$('home').hidden=false};
ren.domElement.onmousedown=e=>{if(e.button===2)ads=true};addEventListener('mouseup',e=>{if(e.button===2)ads=false});ren.domElement.oncontextmenu=e=>e.preventDefault();
ren.domElement.onclick=()=>{if(document.pointerLockElement){if(gun){if(!hud.ammo)sound('click');room.send('fire')}}else ren.domElement.requestPointerLock()};
onmousemove=e=>{if(document.pointerLockElement){yaw-=e.movementX*.0025;pitch=Math.max(-.2,Math.min(.9,pitch+e.movementY*.002))}};
onkeydown=e=>{if(me==null||!room||e.repeat||e.target.tagName==='INPUT')return;const k=e.code;keys[k]=true;if(k==='KeyM'){muted=!muted;if(amb)amb.gain.value=muted?0:1}if(k==='Digit1')gun=!gun;if(k==='KeyQ')room.send('dash');if(k==='Space'){e.preventDefault();crouch=false;room.send('jump')}if(k==='KeyR'&&gun)room.send('reload');if(k==='KeyC')crouch=!crouch;if(k==='KeyV')first=!first;if(k==='KeyE')pose=pose===3?0:3;if(k==='KeyF')pose=pose===4?0:4;if(k==='KeyG')pose=pose===5?0:5};
onkeyup=e=>keys[e.code]=false;onblur=()=>{keys={};ads=false};
function sendInput(){if(me==null||!state||!room)return;const f=!!keys.KeyW-!!keys.KeyS,s=!!keys.KeyD-!!keys.KeyA;if(f||s)pose=0;
 room.send('input',{x:Math.sin(yaw)*f-Math.cos(yaw)*s,z:Math.cos(yaw)*f+Math.sin(yaw)*s,run:!!(keys.ShiftLeft||keys.ShiftRight),yaw,c:crouch,g:gun,ads:ads&&gun,pose})}
setInterval(sendInput,50);addEventListener('keydown',e=>{if(!e.repeat)sendInput()});addEventListener('keyup',sendInput);
const dustG=new T.SphereGeometry(.09,6,4),dustM=new T.MeshBasicMaterial({color:0xb8aa98,transparent:true,opacity:.22,depthWrite:false}),dust=Array.from({length:48},()=>{const d=new T.Mesh(dustG,dustM);d.visible=false;scene.add(d);return d});let next=0;
let pvx=0,pvz=0,ping=80,scale=1,frames=0,since=0;
const solidAt=(x,z)=>Math.abs(x)>55||Math.abs(z)>55||ground.solid.some(b=>Math.abs(x-b[0])<b[2]/2+.4&&Math.abs(z-b[1])<b[3]/2+.4);
// move our own character at once, then ease toward where the server says it is
function predict(p,u,dt){const f=!!keys.KeyW-!!keys.KeyS,s=!!keys.KeyD-!!keys.KeyA;let ix=Math.sin(yaw)*f-Math.cos(yaw)*s,iz=Math.cos(yaw)*f+Math.sin(yaw)*s;const il=Math.hypot(ix,iz);if(il>.1){ix/=il;iz/=il}
 if(u.m>=6&&u.sv){[pvx,pvz]=u.sv}else{const run=(keys.ShiftLeft||keys.ShiftRight)&&!crouch&&hud.st>0&&!(ads&&gun),top=p.userData.kind?[[0,0],[1,4],[2.2,7],[1.8,6.5],[.9,3],[1.6,5.5]][p.userData.kind][+!!(keys.ShiftLeft||keys.ShiftRight)]:crouch?1.2:ads&&gun?1.5:run?6.2:2.1,a=Math.min(1,dt*(il>.1?9:11));pvx+=(ix*top-pvx)*a;pvz+=(iz*top-pvz)*a}
 const q=p.position;if(!solidAt(q.x+pvx*dt,q.z))q.x+=pvx*dt;if(!solidAt(q.x,q.z+pvz*dt))q.z+=pvz*dt;
 const lag=Math.min(.25,ping/1000+.04),ex=u.x+pvx*lag-q.x,ez=u.z+pvz*lag-q.z,c=Math.hypot(ex,ez)>3?1:Math.min(1,dt*5);q.x+=ex*c;q.z+=ez*c;
 if(gun)u.rot=yaw;else if(il>.1)u.rot=Math.atan2(ix,iz)}
const FORMS=['Human','Pigeon (Space to fly)','Dog','Cat','Snake','Donkey'];
addEventListener('keydown',e=>{if(me==null||!room||e.repeat||e.target.tagName==='INPUT'||(e.code!=='KeyZ'&&e.code!=='KeyX'))return;const now=people.get(me)?.userData.kind||0;room.send('morph',e.code==='KeyX'?0:(now+1)%6);crouch=false;gun=false});
const clock=new T.Clock();let time=0,eye=1.72,blend=1;
ren.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.1),k=1-Math.exp(-12*dt);time+=dt;frames++;since+=dt;if(since>2){const fps=frames/since,old=scale;if(fps<45)scale=Math.max(.6,scale-.15);else if(fps>57)scale=Math.min(1,scale+.1);
 if(scale!==old){ren.setPixelRatio(Math.min(devicePixelRatio,[.8,1.25,2][+$('quality').value])*scale);ren.setSize(innerWidth,innerHeight)}frames=0;since=0}
 people.forEach((p,id)=>{const u=p.userData,ox=p.position.x,oz=p.position.z;const b=u.buf;
  if(id===me&&!u.dead)predict(p,u,dt);else if(!b||id===me){p.position.x+=(u.x-ox)*k;p.position.z+=(u.z-oz)*k}else{const at=performance.now()-120;let i=b.length-1;while(i>0&&b[i-1][0]>at)i--;
   const B1=b[i],A=b[i-1]||B1,f=Math.max(0,Math.min(1,(at-A[0])/(B1[0]-A[0]||1)));p.position.x=A[1]+(B1[1]-A[1])*f;p.position.z=A[2]+(B1[2]-A[2])*f}
  u.speed+=(Math.hypot(p.position.x-ox,p.position.z-oz)/Math.max(dt,.001)-u.speed)*k;
  if(!u.dead)p.rotation.y+=Math.atan2(Math.sin(u.rot-p.rotation.y),Math.cos(u.rot-p.rotation.y))*k;
  const{x,z}=p.position;u.stride=(u.stride||0)+Math.hypot(x-ox,z-oz);if(u.stride>(u.speed>3?1.1:.7)){u.stride=0;if(!u.dead&&!u.c&&u.m<6&&Math.hypot(x-cam.position.x,z-cam.position.z)<14)sound(surface(x,z),x,z)}
  p.rotation.order='YXZ';(p.userData.kind?animateAnimal:animate)(p,dt);p.visible=true});
 const p=people.get(me);
 people.forEach(q=>{const u=q.userData;if(u.m!==u.was){const{x,z}=q.position;if(Math.hypot(x-cam.position.x,z-cam.position.z)<16){if(u.m===6||u.m===8)sound('grass',x,z);if(u.was===7)sound('road',x,z)}u.was=u.m}
  if((u.m===6||u.m===8)&&!u.dead){const d=dust[next=(next+1)%dust.length];d.position.set(q.position.x,.12,q.position.z);d.userData.life=.5;d.visible=true}});
 for(const d of dust)if(d.visible){const l=d.userData.life-=dt;d.scale.setScalar(1+(.5-l)*3);d.position.y+=dt*.3;d.visible=l>0}
 if(p){const fx=Math.sin(yaw),fz=Math.cos(yaw),x=p.position.x,z=p.position.z,u=p.userData;
  eye+=((u.m===6?1:crouch?1.3:1.72)-eye)*k;blend+=((first?0:1)-blend)*(1-Math.exp(-9*dt));
  const aim=ads&&gun&&!u.dead;cam.fov+=((aim?45:u.m===8?78:u.m===6||u.m>8?78:u.m===2?74:65)-cam.fov)*k;cam.updateProjectionMatrix();$('cross').hidden=!(gun&&!u.dead&&$('menu').hidden);$('cross').style.opacity=aim?1:.5;
  let d=0;while(d<(aim?2.4:4.6)){const n=d+.2,px=x-fx*n,pz=z-fz*n;if(boxes.some(b=>Math.abs(px-b[0])<b[2]/2+.3&&Math.abs(pz-b[1])<b[3]/2+.3))break;d=n}
  const side=(aim?.55:0)*blend+(aim?.1:0)*(1-blend),back=d*blend,bob=Math.sin(time*(u.speed>3?14:9))*Math.min(u.speed,4)*.008*(1-blend);
  const h=u.h||0;cam.position.set(x-fx*back+fx*.16*(1-blend)-fz*side,h+eye+bob+(.6+pitch*3)*blend,z-fz*back+fz*.16*(1-blend)+fx*side);cam.lookAt(x+fx*6-fz*side,h+eye-pitch*(6-4*blend),z+fz*6+fx*side);
  if(u.bones)for(const i of[4,5,11])u.bones[i].scale.setScalar(blend<.3?.001:1)}
 else{cam.position.set(Math.sin(time*.05)*38,20,Math.cos(time*.05)*38);cam.lookAt(0,0,0)}
 {let n=0;people.forEach(q=>{if(n<48&&!q.userData.dead)blobs.setMatrixAt(n++,bm.makeTranslation(q.position.x,.075,q.position.z))});blobs.count=n;blobs.instanceMatrix.needsUpdate=true}
 {const u=p?.userData,show=!!u&&first&&!u.dead&&$('menu').hidden;
  vm.update(dt,{show,gun,ads:ads&&gun,speed:u?.speed||0,yaw,pitch,air:u?.m===7,reload:u?.reload||0,empty:hud.ammo===0,color:u&&COATS[+$('coat').value]});
  $('vig').style.opacity=u&&(u.m===6||u.m>8||u.speed>5)?1:ads&&gun?.6:.25}
 if(p&&p.userData.kind){if(p.userData.kind<5)cam.position.y-=.6;first=false;gun=false}
 if(p&&(p.userData.m===9||p.userData.m===10))cam.rotateZ(p.userData.m===9?-.09:.09);
 vol.render(+$('quality').value)});
