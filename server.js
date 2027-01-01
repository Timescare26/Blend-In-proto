const path=require('path'),http=require('http'),express=require('express');
const {Server,Room,matchMaker}=require('colyseus'),{WebSocketTransport}=require('@colyseus/ws-transport');
const MIN=+process.env.MIN_PLAYERS||2, MATCH=480, COATS=6, CFG=require('./config.js'), W_=CFG.wildlife, MUZ=[1.4,.4,.85,.55,.25,1.5];
const genMap=require('./public/mapgen.js');
function world(seed){const map=genMap(seed),hit=(x,z,p=.4)=>Math.abs(x)>55||Math.abs(z)>55||map.solid.some(b=>Math.abs(x-b[0])<b[2]/2+p&&Math.abs(z-b[1])<b[3]/2+p);
 // walkable 1 m grid, flood-filled from the plaza so nobody spawns in a sealed pocket
 const W=109,id=(x,z)=>(x+54)*W+z+54,pos=i=>[(i/W|0)-54,i%W-54],free=new Uint8Array(W*W),prev=new Int32Array(W*W),near=i=>[i%W?i-1:-1,i%W<W-1?i+1:-1,i-W,i+W<W*W?i+W:-1].filter(n=>n>=0);
 for(let i=0;i<W*W;i++)free[i]=+!hit(...pos(i),.5);
 let start=0;for(let r=4;r<12;r++)if(!start&&free[id(0,r)])start=id(0,r);
 const open=[start],seen=new Set(open);for(const i of open)for(const n of near(i))if(free[n]&&!seen.has(n)){seen.add(n);open.push(n)}
 const onRoad=(x,z)=>map.roads.x.some(([a,b])=>x>a&&x<b)||map.roads.z.some(([a,b])=>z>a&&z<b),nodes=open.map(pos),walks=nodes.filter(n=>!onRoad(...n));
 function path(x,z,goal){const s=id(Math.round(x),Math.round(z)),t=id(...goal);if(!seen.has(s))return null;prev.fill(-1);prev[s]=s;const q=[s];
  for(let k=0;k<q.length;k++){const i=q[k];if(i===t){const out=[];for(let j=t;j!==s;j=prev[j])out.push(pos(j));return out.reverse()}for(const n of near(i))if(seen.has(n)&&prev[n]<0){prev[n]=i;q.push(n)}}return null}
 return{map,hit,nodes,walks,path}}
// fraction (0..1) along a shot where it first meets cover of pistol height; 1 = nothing in the way
function cover(solid,x,z,dx,dz,y0=1.4,sl=0){let best=1;for(const[bx,bz,w,d,h]of solid){if(h<1.4)continue;let lo=0,hi=best;
 for(const[o,v,c,s]of[[x,dx,bx,w/2],[z,dz,bz,d/2]]){if(Math.abs(v)<1e-9){if(Math.abs(o-c)>s)hi=-1;continue}const a=(c-s-o)/v,b=(c+s-o)/v;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
 if(lo<=hi&&y0+Math.min(sl*lo*25,sl*hi*25)<h)best=lo}return best}
const R=a=>a[Math.random()*a.length|0];
function move(hit,a,dx,dz){if(!hit(a.x+dx,a.z))a.x+=dx;if(!hit(a.x,a.z+dz))a.z+=dz}
class Game extends Room{
 onCreate(o){this.maxClients=10;this.code=o.code;this.players={};this.newMap();this.reset();
  this.onMessage('start',c=>{const l=Object.values(this.players);if(this.phase==='lobby'&&!this.count&&l.length>=MIN&&l.filter(x=>!x.away)[0]?.c.sessionId===c.sessionId&&l.filter(x=>!x.away).length>=MIN){this.count=3;this.broadcast('note','Match starting')}});
  this.onMessage('input',(c,i)=>{const p=this.players[c.sessionId],a=p&&p.a;if(!a||a.dead||!i)return;
   const num=v=>Number.isFinite(+v)?Math.max(-1,Math.min(1,+v)):0;p.in={x:num(i.x),z:num(i.z),run:!!i.run};if(Number.isFinite(i.yaw))p.yaw=i.yaw;p.up=!!i.up;p.down=!!i.down;p.pitch=num(i.pitch);a.c=!!i.c;if(i.g&&!a.g)p.ready=this.t+.3;a.g=!!i.g;p.ads=a.g&&!!i.ads;p.pose=i.pose===3||i.pose===4||i.pose===5?i.pose:0});
  this.onMessage('fire',(c,m)=>this.fire(c,m||{}));
  const mover=c=>{const p=this.players[c.sessionId];return this.phase==='match'&&p&&p.a&&!p.a.dead&&p.y===0?p:null};
  this.onMessage('pick',(c,k)=>{const p=this.players[c.sessionId];if(p&&this.phase==='lobby'&&[0,1,2,3,4,5].includes(k))p.form=k});
  this.onMessage('morph',(c,k)=>{const p=this.players[c.sessionId],a=p&&p.a;if(this.phase!=='match'||!a||a.dead||![0,1,2,3,4,5].includes(k)||this.t<(p.morphCd||0)||p.y>0)return;p.morphCd=this.t+3;a.k=k;p.ab.until=0;a.g=a.c=false;p.rel=p.slide=p.vy=p.y=0;p.wall=null;c.send('form',k)});
  this.onMessage('jump',c=>{const p=this.players[c.sessionId];if(this.phase!=='match'||!p||!p.a||p.a.dead||p.st<10)return;
   if(p.a.k===1)return;if(p.a.k>3)return;if(p.y===0){p.vy=5.4;p.y=.01}else if(p.wall){p.vy=5.6;p.vx+=-p.wall[0]*4.5;p.vz+=-p.wall[1]*4.5;p.wall=null;p.wallT=1.1}else return;p.st-=10;p.slide=0});
  this.onMessage('dash',c=>{const p=mover(c);if(!p||p.a.k||p.st<25||this.t<p.dashCd)return;let x=p.in.x,z=p.in.z,l=Math.hypot(x,z);if(l<.1){x=Math.sin(p.yaw);z=Math.cos(p.yaw);l=1}
   p.dx=x/l;p.dz=z/l;p.dash=.2;p.dashCd=this.t+1.2;p.st-=25;p.slide=0});
  this.onMessage('ability',c=>{const p=this.players[c.sessionId],a=p&&p.a;if(this.phase!=='match'||!a||a.dead)return;const k=a.k,A=CFG.abilities[k],t=this.t;if(!A||p.ab.until>t||t<(p.ab.cd[k]||0))return;
   if(k===2){if(t>=CFG.finalZone)return c.send('note','Tracking is disabled in the final zone.');if(!p.ab.uses)return;
    const d=o=>Math.hypot(o.x-a.x,o.z-a.z),e=this.actors.filter(o=>o.p&&o!==a&&!o.dead).sort((x,y)=>d(x)-d(y))[0];if(!e)return;p.ab.uses--;
    c.send('track',Math.round((Math.atan2(e.x-a.x,e.z-a.z)+(Math.random()-.5)*.6)/(Math.PI/4))*Math.PI/4)}
   p.ab.k=k;p.ab.until=t+A.dur;p.ab.cd[k]=t+A.cd});
  this.onMessage('reload',c=>{const p=this.players[c.sessionId],a=p&&p.a;if(this.phase!=='match'||!a||a.dead||!a.g||p.rel||p.ammo>=8||!p.spare)return;p.rel=this.t+1.8;this.broadcast('reload',{id:a.id})});
  this.onMessage('ping',(c,t)=>c.send('pong',t));
  this.setSimulationInterval(d=>this.tick(Math.min(d,100)/1000),50)}
 newMap(){this.w=world(Math.random()*4294967296>>>0)}
 reset(){this.phase='lobby';this.actors=[];this.count=0;for(const id in this.players){const p=this.players[id];if(p.gone)delete this.players[id];else Object.assign(p,{a:null})}}
 onJoin(c,o){this.players[c.sessionId]={name:String(o.name||'Guest').slice(0,16),coat:Math.abs(o.coat|0)%COATS,c};c.send('map',this.w.map.seed);this.lobby()}
 async onLeave(c,consented){const p=this.players[c.sessionId];if(!p)return;
  if(!consented)try{p.away=true;p.in={x:0,z:0};this.lobby();const n=await this.allowReconnection(c,20);p.c=n;p.away=false;n.send('map',this.w.map.seed);if(p.a)n.send('you',p.a.id);this.lobby();return}catch(e){}
  if(this.phase==='lobby')delete this.players[c.sessionId];else{p.gone=true;if(p.a&&!p.a.dead)this.kill(p.a)}this.lobby()}
 lobby(){const l=Object.values(this.players).filter(x=>!x.away&&!x.gone),auto=this.code==='PUBLIC';
  for(const p of l)p.c.send('lobby',{phase:this.phase,code:this.code,min:MIN,host:p===l[0],list:l.map(x=>x.name)});
  if(this.phase!=='lobby')return;if(l.length<MIN)this.count=0;else if(auto&&!this.count){this.count=10;this.broadcast('note','Match starts in 10 seconds')}}
 spawn(extra){let n;do n=R(this.w.walks);while(this.actors.some(a=>Math.hypot(a.x-n[0],a.z-n[1])<4)&&Math.random()<.95);
  return{x:n[0],z:n[1],r:Math.random()*6.28,m:0,c:false,g:false,sus:0,wait:Math.random()*4,speed:1.6+Math.random(),...extra}}
 critter(){const w=this.w,W=Object.entries(W_.weights);let r=Math.random()*W.reduce((s,e)=>s+e[1],0),k=1;for(const[kk,v]of W)if((r-=v)<0){k=+kk;break}
  const clear=n=>this.actors.every(a=>!a.p||a.dead||Math.hypot(a.x-n[0],a.z-n[1])>W_.playerGap),blocks=w.map.blocks.filter(b=>W_.habitat[k].includes(b[4]));
  for(let i=0;i<12;i++){const b=i<8&&blocks.length?R(blocks):null,n=R(b?w.nodes.filter(([x,z])=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]):w.nodes);
   if(n&&clear(n))return this.actors.push({id:1000+Math.random()*1e6|0,x:n[0],z:n[1],r:Math.random()*6.28,m:0,c:false,g:false,sus:0,wait:Math.random()*3,coat:0,k,y:0})}}
 populate(){const ps=this.actors.filter(a=>a.p&&!a.dead);let moved=0;
  this.actors=this.actors.filter(a=>{if(a.p||!a.k)return true;if(a.dead){return this.t<(a.gone??=this.t+8)}
   if(moved<2&&Math.hypot(a.x,a.z)>this.radius&&ps.every(p=>Math.hypot(p.x-a.x,p.z-a.z)>W_.viewDist)){moved++;return false}return true});
  let n=this.actors.filter(a=>!a.p&&a.k).length;for(let i=0;i<W_.perCycle&&n<W_.max;i++,n++)this.critter()}
 start(){this.lock();this.phase='match';this.t=0;this.radius=75;const ps=Object.values(this.players).filter(x=>!x.away&&!x.gone);
  this.hist=[];this.newMap();for(const p of ps)p.c.send('map',this.w.map.seed);this.nextPop=0;
  const n=48,total=n+ps.length,ids=[...Array(total).keys()].sort(()=>Math.random()-.5);
  for(let i=0;i<total;i++){const p=ps[i-n];const a=this.spawn({id:ids[i],coat:p?p.coat:Math.random()*COATS|0,p});this.actors.push(a);
   if(p){Object.assign(p,{a,in:{x:0,z:0},vx:0,vz:0,yaw:0,pose:0,y:0,vy:0,st:100,slide:0,dash:0,slideCd:0,dashCd:0,kills:0,npc:0,tired:false,wasC:false,wall:null,used:'',wallT:1.1,ammo:8,spare:24,rel:0,ads:false,out:0,cool:0,ready:0,queued:null,pitch:0,survived:0,up:false,down:false,ab:{cd:{},uses:CFG.abilities[2].uses,until:0}});p.c.send('you',a.id)}}
  const civ=this.actors.filter(a=>!a.p);for(let i=0;i<10;i+=2){const l=civ[i],f=civ[i+1];f.lead=l;f.x=l.x;f.z=l.z;f.speed=l.speed}
  for(const a of this.actors)if(a.p&&a.p.form){a.k=a.p.form;a.p.c.send('form',a.k)}
  for(let i=0;i<W_.start;i++)this.critter();this.actors.sort((a,b)=>a.id-b.id);this.lobby()}
 kill(a){if(a.dead)return;a.dead=true;a.g=false;if(a.p){a.p.survived=this.t|0;a.p.c.send('note','You are out. Keep watching.')}}
 fire(c,m){const p=this.players[c.sessionId],a=p&&p.a;if(this.phase!=='match'||!a||a.dead||!a.g||p.rel)return;
  // a click just before the weapon is ready is held, not lost
  const wait=Math.max(p.cool,p.ready)-this.t;if(wait>0){if(wait<=.3)p.queued={c,m};return}p.queued=null;
  if(!p.ammo)return c.send('note','Empty. Press R to reload.');p.ammo--;
  p.cool=this.t+1.5;a.sus=100;// the client sends the crosshair direction; accept it only if it is close to the way the player faces
  const off=Math.atan2(Math.sin(m.yaw-p.yaw),Math.cos(m.yaw-p.yaw)),yaw=Math.abs(off)<.5?m.yaw:p.yaw;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);a.r=p.yaw;const y0=p.y+MUZ[a.k||0],sl=p.y>.5||+m.ty>2.5?Math.max(-3,Math.min(3,((+m.ty||0)-y0)/Math.max(1,+m.dist||25))):0;let best,bd=25*cover(this.w.map.solid,a.x,a.z,fx*25,fz*25,y0,sl);const wall=bd<25;
  // lag compensation: test targets where the shooter saw them, at most 400 ms ago
  const at=this.t-Math.max(0,Math.min(.4,+m.delay||0)),past=[...this.hist].reverse().find(h=>h.t<=at);const aid=a.k===1&&p.ab.until>this.t?1.35:1,wide=(p.ads?.6:.4)*aid;
  for(const b of this.actors){if(b===a||b.dead)continue;const[bx,bz]=past?.pos.get(b)||[b.x,b.z],dx=bx-a.x,dz=bz-a.z,f=dx*fx+dz*fz;if(f>0&&f<bd&&Math.abs(dx*fz-dz*fx)<(b.k?[0,.4,.55,.4,.4,.9][b.k]*aid:wide)&&(([by,h])=>h>=by-.5&&h<=by+2)([(b.p?b.p.y:b.y)||0,sl||p.y>.5?y0+sl*f:1])){best=b;bd=f}}
  this.broadcast('shot',{id:a.id,x:a.x,z:a.z,tx:a.x+fx*bd,tz:a.z+fz*bd,y:y0,hit:best?'p':wall?'w':'n'});if(best)c.send('hit');
  for(const b of this.actors){const d=Math.hypot(b.x-a.x,b.z-a.z);if(b.p||b.dead||d>30)continue;
   if(d<12||this.sees(b,a)){b.scare=this.t+.15+Math.random()*.9;b.fx=a.x;b.fz=a.z}else{b.wait=1+Math.random()*2;b.m=0;b.r=Math.atan2(a.x-b.x,a.z-b.z)}}
  if(!best)return;this.kill(best);
  if(best.p){p.kills++;c.send('note','You eliminated a player.')}else{p.npc++;if(p.npc>3){this.kill(a);c.send('note','Disqualified: fourth civilian.')}else c.send('note','That was a civilian.')}}
 sees(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z);for(let s=.5;s<d;s+=.5)if(this.w.hit(a.x+(b.x-a.x)*s/d,a.z+(b.z-a.z)*s/d,0))return false;return true}
 animal(a,dt){const t=this.t,scared=t<a.flee||(a.k===1&&this.actors.some(h=>h.p&&!h.dead&&!h.k&&h.m===2&&Math.hypot(h.x-a.x,h.z-a.z)<4));
  if(scared&&!(t<a.flee)){a.flee=t+2;const q=Math.random()*6.28;a.fx=Math.sin(q);a.fz=Math.cos(q)}
  a.y=a.k===1?Math.max(0,Math.min(3,(a.y||0)+(scared?3:-2)*dt)):0;
  if(scared){const l=Math.hypot(a.fx,a.fz)||1;a.r=Math.atan2(a.fx,a.fz);a.m=2;return move(this.w.hit,a,a.fx/l*4.5*dt,a.fz/l*4.5*dt)}
  if(a.wait>0){a.wait-=dt;if(a.m!==3){a.m=0;if(Math.random()<dt*.5)a.r+=Math.random()*2-1}return}
  if(!a.goal||Math.hypot(a.goal[0]-a.x,a.goal[1]-a.z)<.4){if(a.goal&&Math.random()<.4){a.m=Math.random()<.3?3:0;a.wait=1+Math.random()*(a.m?7:3);a.goal=null;return}
   a.goal=null;for(let i=0;i<6&&!a.goal;i++){const q=a.r+(Math.random()-.5)*(i<3?2.5:6.28),d=2+Math.random()*10,g={x:a.x+Math.sin(q)*d,z:a.z+Math.cos(q)*d};if(this.sees(a,g))a.goal=[g.x,g.z]}
   a.run=Math.random()<.2;if(!a.goal){a.r+=3;a.wait=.5;return}}
  const dx=a.goal[0]-a.x,dz=a.goal[1]-a.z,l=Math.hypot(dx,dz)||1,s=[0,.8,1.6,1.3,.7,1.1][a.k]*(a.run?2.2:1)*dt,ox=a.x,oz=a.z;a.r=Math.atan2(dx,dz);a.m=a.run?2:1;move(this.w.hit,a,dx/l*s,dz/l*s);if(Math.hypot(a.x-ox,a.z-oz)<s*.3)a.goal=null}
 npc(a,dt){const W=this.w;
  if(a.scare&&this.t>=a.scare){a.scare=0;a.flee=this.t+6;a.wait=0;const far=Array.from({length:12},()=>R(W.nodes)).sort((p,q)=>Math.hypot(q[0]-a.fx,q[1]-a.fz)-Math.hypot(p[0]-a.fx,p[1]-a.fz))[0];a.path=W.path(a.x,a.z,far)}
  const flee=this.t<a.flee;
  const L=a.lead;if(L&&!flee&&!L.dead&&L.m===1){const d=Math.hypot(L.x-a.x,L.z-a.z);
   if(d>1.6&&!(a.path&&a.path.length)){a.path=W.path(a.x,a.z,[Math.round(L.x),Math.round(L.z)]);if(a.path)a.wait=0}else if(d<1){a.path=null;a.wait=.3;a.m=0}}
  if(a.wait>0){a.wait-=dt;if(a.wait<=0)a.m=0;return}
  if(a.seat&&flee)a.seat=null;
  if(a.seat&&(!a.path||!a.path.length)){const[x,z,r]=a.seat;if(Math.hypot(x-a.x,z-a.z)<1.2){a.x=x;a.z=z;a.r=r*1.5708+Math.PI;a.m=3;a.wait=8+Math.random()*14}a.seat=null;return}
  if(!a.path||!a.path.length){
   if(!flee){const roll=Math.random();
    if(roll<.12){const b=W.map.props.find(([t,x,z])=>t==='bench'&&Math.hypot(x-a.x,z-a.z)<18&&!this.actors.some(o=>o!==a&&Math.hypot(o.x-x,o.z-z)<1||o.seat&&o.seat[0]===x&&o.seat[1]===z));
     if(b){const p=W.path(a.x,a.z,[Math.round(b[1]),Math.round(b[2])]);if(p){a.path=p;a.seat=[b[1],b[2],b[3]];return}}}
    else if(roll<.3){const o=this.actors.find(o=>o!==a&&!o.p&&!o.dead&&o.wait>1&&o.m===0&&Math.hypot(o.x-a.x,o.z-a.z)<4&&Math.hypot(o.x-a.x,o.z-a.z)>.8&&this.sees(a,o));
     if(o){a.wait=o.wait=5+Math.random()*6;a.m=o.m=5;a.r=Math.atan2(o.x-a.x,o.z-a.z);o.r=a.r+Math.PI;return}}
    else if(roll<.4){const h=W.map.boxes.find(([x,z,w,d])=>Math.abs(a.x-x)<w/2+2.5&&Math.abs(a.z-z)<d/2+2.5);
     if(h){a.wait=3+Math.random()*4;a.m=0;a.r=Math.atan2(h[0]-a.x,h[1]-a.z);return}}}if(!flee&&Math.random()<.3){a.wait=2+Math.random()*7;a.m=R([0,0,3,4]);a.r+=Math.random()*3-1.5;return}
   const near=W.walks.filter(n=>{const d=Math.hypot(n[0]-a.x,n[1]-a.z);return d>4&&d<18&&Math.hypot(...n)<Math.max(this.radius,6)});a.path=W.path(a.x,a.z,near.length?R(near):R(W.walks.filter(n=>Math.hypot(...n)<Math.max(this.radius,14))));if(!a.path){a.wait=1;return}}
  const[gx,gz]=a.path[0],dx=gx-a.x,dz=gz-a.z,l=Math.hypot(dx,dz),jog=!flee&&!a.seat&&this.t<a.jog,s=(flee?4:jog?4.2:a.speed)*dt;a.m=flee||jog?2:1;
  // now and then a civilian hurries, so a running player is not automatically suspicious
  if(!flee&&!jog&&Math.random()<dt*(a.id%9?.004:.04))a.jog=this.t+3+Math.random()*5;
  if(l>.01){a.r=Math.atan2(dx,dz);const k=Math.min(1,s/l),ox=a.x,oz=a.z;move(W.hit,a,dx*k,dz*k);if(Math.hypot(a.x-ox,a.z-oz)<s*k*.1)a.path=null}
  if(a.path&&Math.hypot(gx-a.x,gz-a.z)<.15)a.path.shift()}
 tick(dt){if(this.phase==='lobby'){if(this.count&&(this.count-=dt)<=0)this.start();return}
  if(this.phase!=='match')return;this.t+=dt;const t=this.t;
  const before=this.radius;this.radius=t<90?75:t<360?75-(t-90)/270*61:Math.max(0,14-Math.max(0,t-420)/60*14);
  if(before===75&&this.radius<75)this.broadcast('note','The cordon is closing. Move toward the plaza.');
  if(t>=this.nextPop){this.nextPop=t+W_.cycle;this.populate()}
  this.hist.push({t,pos:new Map(this.actors.map(a=>[a,[a.x,a.z]]))});if(this.hist.length>14)this.hist.shift();
  for(const a of this.actors){if(a.dead)continue;const p=a.p;
   if(p){if(p.rel){if(!a.g)p.rel=0;else if(t>=p.rel){const n=Math.min(8-p.ammo,p.spare);p.ammo+=n;p.spare-=n;p.rel=0}}
    if(p.queued&&t>=p.cool&&t>=p.ready){const q=p.queued;p.queued=null;this.fire(q.c,q.m)}
    let ix=p.in.x,iz=p.in.z;const il=Math.hypot(ix,iz);if(il>.1){ix/=il;iz/=il}else ix=iz=0;
    const speed=Math.hypot(p.vx,p.vz),ground=p.y===0;
    if(a.c&&!p.wasC&&ground&&speed>3.5&&t>=p.slideCd){p.slide=1.1;p.slideCd=t+1.2;const b=Math.max(8,speed*1.2)/speed;p.vx*=b;p.vz*=b}p.wasC=a.c;
    if(p.st<=0)p.tired=true;if(p.st>20)p.tired=false;
    const run=p.in.run&&il>.1&&!p.ads&&!a.c&&!p.tired;
    if(p.slide>0){p.slide-=dt;const q=1-(p.slide>.65?.25:1.4)*dt;p.vx=p.vx*q+ix*5*dt;p.vz=p.vz*q+iz*5*dt;if(!a.c||speed<2.5)p.slide=0}
    else{const air=a.k===1&&p.y>0,top=air?7:a.k?[[0,0],[1,4],[2.2,7],[1.8,6.5],[.9,3],[1.6,5.5]][a.k][+!!run]*(a.k===3&&p.ab.until>t?CFG.abilities[3].boost:1):a.c?1.2:p.ads?1.5:run?6.2:2.1,f=Math.min(1,dt*(air?2.5:il>.1?9:11));if(ground||air){p.vx+=(ix*top-p.vx)*f;p.vz+=(iz*top-p.vz)*f}else if(il>.1){const keep=Math.max(top,speed);p.vx+=(ix*keep-p.vx)*dt*2;p.vz+=(iz*keep-p.vz)*dt*2}}
    p.st=Math.max(0,Math.min(100,p.st+(p.wall?-16:run&&ground?-11:ground?24:8)*dt));
    let vx=p.vx,vz=p.vz;if(p.dash>0){p.dash-=dt;vx=p.dx*11;vz=p.dz*11}
    for(let n=0;n<4;n++){const ox=a.x,oz=a.z;move(a.k===1?(x,z)=>Math.abs(x)>55||Math.abs(z)>55||this.w.map.solid.some(b=>b[4]>p.y+.05&&Math.abs(x-b[0])<b[2]/2+.3&&Math.abs(z-b[1])<b[3]/2+.3):this.w.hit,a,vx*dt/4,vz*dt/4);if(a.x===ox&&vx)p.vx=0;if(a.z===oz&&vz)p.vz=0}
    p.wall=null;if(ground){p.used='';p.wallT=1.1}
    else if(!a.k&&p.y>.15&&p.vy<3&&p.in.run&&il>.1&&speed>3&&p.wallT>0&&p.st>0){const ux=p.vx/speed,uz=p.vz/speed;
     for(const side of[1,-1]){const nx=uz*side,nz=-ux*side;const b=this.w.map.solid.find(b=>b[4]>2.5&&Math.abs(a.x+nx*.8-b[0])<b[2]/2&&Math.abs(a.z+nz*.8-b[1])<b[3]/2);if(!b)continue;
      const n=Math.abs(nx)>Math.abs(nz)?[Math.sign(nx),0]:[0,Math.sign(nz)];if(p.used===n+'|'+b)continue;
      p.wall=n;p.side=side;p.wallT-=dt;if(p.wallT<=0)p.used=n+'|'+b;if(p.wallT>1)p.vy=Math.max(p.vy,1.6);
      const keep=Math.max(5.5,speed)/speed;p.vx*=keep;p.vz*=keep;break}}
    if(a.k)a.c=false;if(a.k===1){p.vy+=((p.up?3.5:p.down?-4:p.y>0?-.35:0)-p.vy)*Math.min(1,dt*5);
     const floor=this.w.map.solid.reduce((f,b)=>b[4]<=p.y+.05&&Math.abs(a.x-b[0])<b[2]/2&&Math.abs(a.z-b[1])<b[3]/2?Math.max(f,b[4]):f,0);p.y=Math.min(CFG.ceiling,p.y+p.vy*dt);if(p.y<=floor){p.y=floor;p.vy=Math.max(0,p.vy)}}
    else{p.vy-=(p.wall?3:15)*dt;p.y=Math.max(0,p.y+p.vy*dt);if(!p.y)p.vy=0}
    const now=Math.hypot(vx,vz);if(now>.3)a.r=Math.atan2(vx,vz);if(a.g)a.r=p.yaw;
    a.m=p.wall?(p.side>0?9:10):p.y>0?7:p.dash>0?8:p.slide>0?6:now>3?2:now>.3?1:p.pose;
    a.sus=Math.max(0,Math.min(100,a.sus+(([2,6,7,8,9,10].includes(a.m)?12:0)+(a.g?20:0)-6)*dt));
    p.out=Math.hypot(a.x,a.z)>this.radius?p.out+dt:0;if(p.out>6)this.kill(a)}
   else if(a.k)this.animal(a,dt);else this.npc(a,dt)}
  // civilians near a very suspicious player turn to stare
  for(const h of this.actors)if(h.p&&!h.dead&&h.sus>70)for(const b of this.actors)if(!b.p&&b.wait>0&&Math.hypot(b.x-h.x,b.z-h.z)<7)b.r=Math.atan2(h.x-b.x,h.z-b.z);
  const civ=this.actors.filter(a=>!a.p&&!a.dead);
  for(let i=0;i<civ.length;i++)for(let j=i+1;j<civ.length;j++){const a=civ[i],b=civ[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>.6||a.m===3||b.m===3)continue;
   const push=(.6-d)/2,ux=d?dx/d:1,uz=d?dz/d:0;move(this.w.hit,a,-ux*push,-uz*push);move(this.w.hit,b,ux*push,uz*push)}
  for(const h of this.actors)if(h.p&&!h.dead&&h.g)for(const b of civ)if(!b.scare&&!(t<b.flee)&&Math.hypot(b.x-h.x,b.z-h.z)<6&&this.sees(b,h)){b.scare=t+.3+Math.random();b.fx=h.x;b.fz=h.z}
  // civilians step aside from anyone who walks into them, and glance at slides and dashes
  for(const h of this.actors)if(h.p&&!h.dead)for(const b of civ){if(b.m===3)continue;const dx=b.x-h.x,dz=b.z-h.z,d=Math.hypot(dx,dz);
   if((h.m===6||h.m===8)&&d<6&&b.wait>0&&b.m!==5)b.r=Math.atan2(-dx,-dz);
   if(d<.75&&d>.01){const k=(.75-d)*Math.min(1,dt*8)/d;move(this.w.hit,b,dx*k,dz*k)}}
  const row=a=>[a.id,+a.x.toFixed(2),+a.z.toFixed(2),+a.r.toFixed(2),a.m,+a.c,+a.g,a.coat,+!!a.dead,+((a.p?a.p.y:a.y)||0).toFixed(2),a.k||0,+!!a.p?.ads,+(a.p?.pitch||0).toFixed(2),+(a.k===4&&a.p?.ab.until>t)];
  const snap=this.actors.map(a=>[a,row(a)]);
  for(const p of Object.values(this.players))if(p.a&&!p.gone)p.c.send('s',{a:snap.filter(([a])=>a.p||!a.k||Math.hypot(a.x-p.a.x,a.z-p.a.z)<W_.viewDist).map(e=>e[1]),ab:{on:Math.max(0,p.ab.k===p.a.k?p.ab.until-t:0),cd:Math.max(0,(p.ab.cd[p.a.k]||0)-t),uses:p.ab.uses,final:t>=CFG.finalZone},t:Math.max(0,MATCH-t)|0,radius:this.radius,npc:p.npc,st:p.st|0,ammo:p.ammo,spare:p.spare,rel:!!p.rel,ts:+t.toFixed(3),vx:+p.vx.toFixed(2),vz:+p.vz.toFixed(2),tired:p.tired,cd:+Math.max(0,p.cool-t).toFixed(2),sus:p.a.sus|0,dead:!!p.a.dead,out:p.out>0});
  const alive=this.actors.filter(a=>a.p&&!a.dead);
  if(alive.length<=1){this.phase='end';this.broadcast('end',{winner:alive[0]?alive[0].p.name:null,stats:this.actors.filter(a=>a.p).map(a=>({name:a.p.name,kills:a.p.kills,npc:a.p.npc,time:a.dead?a.p.survived:t|0}))});
   this.clock.setTimeout(()=>{this.reset();this.unlock();this.lobby()},12000)}}
}
const app=express();app.get('/health',(q,r)=>r.send('ok'));
app.get('/room/:code',async(q,r)=>{const l=(await matchMaker.query({name:'game'})).filter(x=>x.code===q.params.code.toUpperCase());
 r.json({state:!l.length?'missing':l.some(x=>!x.locked&&x.clients<x.maxClients)?'ok':l.some(x=>x.clients>=x.maxClients)?'full':'started'})});
app.get('/lan',(q,r)=>{const i=Object.values(require('os').networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal);r.json({url:i?'http://'+i.address+':'+(process.env.PORT||2567):null})});app.use(express.static(path.join(__dirname,'public')));
app.use('/jsm',express.static(path.join(__dirname,'node_modules/three/examples/jsm')));app.use('/three',express.static(path.join(__dirname,'node_modules/three/build')));app.use('/colyseus',express.static(path.join(__dirname,'node_modules/colyseus.js/dist')));
const server=http.createServer(app),game=new Server({transport:new WebSocketTransport({server})});
game.define('game',Game).filterBy(['code']);const PORT=+process.env.PORT||2567;
game.listen(PORT).then(()=>{const ips=Object.values(require('os').networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal);
 console.log('Blend In is running. Keep this window open.\nThis computer: http://localhost:'+PORT);ips.forEach(i=>console.log('Same Wi-Fi: http://'+i.address+':'+PORT));
 if(process.pkg&&process.platform==='win32')require('child_process').exec('start http://localhost:'+PORT)});
