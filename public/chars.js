import * as T from '/three/three.module.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
// name,parent,world rest position
const RIG=[['hips',-1,0,.92,0],['spine',0,0,1.1,0],['chest',1,0,1.32,0],['neck',2,0,1.55,0],['head',3,0,1.65,0]];
for(const[s,x]of[['L',1],['R',-1]]){const n=RIG.length;RIG.push(['arm'+s,2,x*.25,1.47,0],['fore'+s,n,x*.28,1.18,0],['hand'+s,n+1,x*.29,.91,0],['leg'+s,0,x*.11,.9,0],['shin'+s,n+3,x*.11,.48,0],['foot'+s,n+4,x*.11,.08,0])}
const id=n=>RIG.findIndex(r=>r[0]===n);
function build(parts){const P=[],N=[],C=[],I=[],W=[];for(const[g0,color,bone,x,y,z,sx=1,sy=1,sz=1]of parts){const g=g0.toNonIndexed();g.scale(sx,sy,sz);g.translate(x,y,z);const c=new T.Color(color);
 P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++){C.push(c.r,c.g,c.b);I.push(id(bone),0,0,0);W.push(1,0,0,0)}}
 const g=new T.BufferGeometry(),f=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',f(P,3));g.setAttribute('normal',f(N,3));g.setAttribute('color',f(C,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',f(W,4));return g}
const tube=(a,b,h)=>new T.CylinderGeometry(a,b,h,14),ball=r=>new T.SphereGeometry(r,16,12),bx=(a,b,c)=>new T.BoxGeometry(a,b,c);
function body(coat,seed){let s=seed*9301+49297;const r=()=>(s=(s*16807)%2147483647)/2147483647,pick=a=>a[r()*a.length|0];
 const skin=pick([0xf1c6a5,0xd9a07e,0xb57a55,0x8a5638,0x5e3a28]),hair=pick([0x1d1518,0x4a2c1d,0x8a5a2b,0xc9a15a,0x77767c]),pant=pick([0x2b2f45,0x3a3a3d,0x5a4a3a,0x27405c]),shoe=pick([0x17151a,0x4a2e22,0xd8d2c8]),shirt=pick([0xe9e4d8,0x9fb4c8,0x333340]),dark=new T.Color(coat).multiplyScalar(.6),p=[];
 const add=(...a)=>p.push(a);
 add(tube(.17,.175,.2),pant,'hips',0,.94,0,1,1,.7);add(tube(.18,.17,.26),coat,'spine',0,1.15,0,1,1,.7);add(tube(.23,.18,.3),coat,'chest',0,1.38,0,1,1,.65);
 add(bx(.09,.3,.02),shirt,'chest',0,1.37,.14);for(const x of[-1,1]){add(bx(.05,.22,.025),dark,'chest',x*.07,1.41,.15);add(bx(.1,.015,.02),dark,'spine',x*.1,1.12,.127)}
 for(const y of[1.08,1.18,1.28])add(ball(.012),0x222222,y>1.22?'chest':'spine',0,y,.135);
 add(tube(.055,.065,.12),skin,'neck',0,1.58,0);add(tube(.085,.1,.06),dark,'chest',0,1.54,0,1,1,.8);
 add(ball(.13),skin,'head',0,1.74,0,.95,1.15,1);add(bx(.025,.05,.035),skin,'head',0,1.73,.13);add(bx(.06,.012,.01),0x8a4a48,'head',0,1.675,.118);
 for(const x of[-1,1]){add(ball(.016),0x241a1a,'head',x*.045,1.76,.118);add(bx(.045,.012,.015),hair,'head',x*.045,1.79,.12);add(ball(.028),skin,'head',x*.125,1.74,0,.6,1.2,1)}
 const style=r()*4|0;add(new T.SphereGeometry(.14,12,8,0,6.283,0,1.45),hair,'head',0,1.77,-.015,1,1.1,1.08);
 if(style===1)add(bx(.24,.24,.09),hair,'head',0,1.69,-.1);if(style===2)add(ball(.07),hair,'head',0,1.86,-.12);
 if(style===3){add(tube(.12,.145,.1),dark,'head',0,1.88,0);add(tube(.19,.19,.015),dark,'head',0,1.84,0)}
 if(r()<.25){for(const x of[-1,1])add(new T.TorusGeometry(.028,.005,5,10),0x111111,'head',x*.047,1.76,.135);add(bx(.035,.006,.006),0x111111,'head',0,1.76,.135)}
 if(r()<.3){add(bx(.3,.34,.13),pick([0x5a3b32,0x2f4f4f,0x222228]),'chest',0,1.3,-.21)}
 add(tube(.18,.18,.045),0x241a14,'hips',0,1.02,0,1,1,.72);add(bx(.05,.035,.015),0xc9a75a,'hips',0,1.02,.13);
 add(tube(.19,.2,.07),dark,'spine',0,1.06,0,1,1,.72);const wear=r()*3|0;if(wear===1)add(ball(.11),dark,'chest',0,1.5,-.13,1.2,.9,.7);
 if(wear===2){const sc=pick([0x8c2f39,0xd9c7a0,0x2f4858]);add(new T.TorusGeometry(.085,.032,8,18).rotateX(1.5708),sc,'neck',0,1.545,.01,1,1,.9);add(bx(.06,.2,.025),sc,'chest',.05,1.42,.16)}
 add(bx(.05,.008,.008),0xb06a62,'head',0,1.662,.115);for(const x of[-1,1])add(ball(.019),skin,'head',x*.045,1.774,.11,1.2,.45,.7);
 for(const[S,x]of[['L',1],['R',-1]]){add(bx(.135,.03,.27),0x100d0c,'foot'+S,x*.11,.018,.055);for(let l=0;l<3;l++)add(bx(.06,.006,.008),0xe8e4da,'foot'+S,x*.11,.115-l*.012,.07+l*.03);
  add(ball(.02),skin,'hand'+S,x*.265,.87,.03,.8,1.6,.8);add(ball(.085),coat,'arm'+S,x*.24,1.46,0);add(tube(.075,.06,.29),coat,'arm'+S,x*.265,1.33,0);add(ball(.06),coat,'fore'+S,x*.28,1.18,0);add(tube(.06,.045,.25),coat,'fore'+S,x*.285,1.06,0);add(tube(.049,.049,.04),dark,'fore'+S,x*.29,.94,0);
  add(bx(.045,.08,.075),skin,'hand'+S,x*.29,.88,0);for(let i=0;i<4;i++)add(bx(.028,.065,.014),skin,'hand'+S,x*.29,.81,-.028+i*.019);add(bx(.018,.05,.018),skin,'hand'+S,x*.265,.87,.045);
  add(tube(.095,.07,.43),pant,'leg'+S,x*.11,.69,0);add(ball(.068),pant,'shin'+S,x*.11,.48,0);add(tube(.069,.052,.4),pant,'shin'+S,x*.11,.28,0);add(bx(.13,.09,.26),shoe,'foot'+S,x*.11,.055,.055);add(bx(.135,.025,.27),0x111111,'foot'+S,x*.11,.012,.055)}
 const extra=r();if(extra<.3){add(tube(.19,.235,.34),coat,'hips',0,.86,0,1,1,.72)}else if(extra<.5){add(new T.TorusGeometry(.1,.045,8,16),dark,'chest',0,1.53,-.04,1,.7,1)}
 if(r()<.25){const bag=pick([0x6b3f2a,0x1f1f24,0x8a2f3a]);add(bx(.1,.22,.28),bag,'hips',.27,.82,0);add(bx(.02,.62,.03),bag,'chest',.2,1.2,.13)}
 for(const x of[-1,1]){add(bx(.06,.02,.02),dark,'hips',x*.09,1.02,.12);add(bx(.07,.02,.1),0xd8d2c8,'foot'+(x>0?'L':'R'),x*.11,.104,.08)}
 return build(p)}
// Looping clips: f(phase) returns {bone:x or [x,y,z]} plus optional hip height y
function clip(name,dur,f){const n=16,t=[],v={},y=[];for(let i=0;i<=n;i++){t.push(i/n*dur);const o=f(i/n*6.2832);y.push(0,o.y??.92,0);
 for(const[b]of RIG){const r=[].concat(o[b]??0);(v[b]??=[]).push(...new T.Quaternion().setFromEuler(new T.Euler(r[0],r[1]||0,r[2]||0)).toArray())}}
 return new T.AnimationClip(name,dur,[...RIG.map(([b])=>new T.QuaternionKeyframeTrack(b+'.quaternion',t,v[b])),new T.VectorKeyframeTrack('hips.position',t,y)])}
const gait=(hip,amp,knee,arm,lean,elbow,bob)=>p=>{const s=Math.sin(p),c=Math.cos(p);return{y:hip+bob*Math.cos(2*p),spine:[lean,-.08*s,0],chest:[0,-.08*s,0],neck:-lean*.6,
 legL:(hip<.8?-.95:0)-amp*s,legR:(hip<.8?-.95:0)+amp*s,shinL:(hip<.8?1.6:.08)+knee*Math.max(0,c),shinR:(hip<.8?1.6:.08)+knee*Math.max(0,-c),footL:hip<.8?-.65:.1*c,footR:hip<.8?-.65:-.1*c,
 armL:[arm*s,0,.06],armR:[-arm*s,0,-.06],foreL:-elbow,foreR:-elbow}};
const still=(o)=>p=>{const s=Math.sin(p);return{chest:.025*s,spine:[0,0,.015*s],head:[.03*s,.3*Math.sin(p)**3,0],armL:[0,0,.07+.015*s],armR:[0,0,-.07-.015*s],foreL:-.15,foreR:-.15,...o}};
const CLIPS={idle:clip('idle',4,still({})),walk:clip('walk',1,gait(.9,.48,.75,.38,.05,.25,.022)),run:clip('run',.66,gait(.87,.85,1.5,.8,.24,1.35,.05)),
 crouch:clip('crouch',4,still({y:.63,spine:.4,neck:-.3,legL:-1,legR:-1,shinL:1.7,shinR:1.7,footL:-.7,footR:-.7})),sneak:clip('sneak',1.2,gait(.64,.35,.4,.2,.42,.6,.015)),
 slide:clip('slide',1,still({y:.34,spine:-.45,chest:-.2,neck:.35,legL:-1.35,shinL:.15,legR:-.9,shinR:1.7,armL:[.7,0,.5],armR:[.3,0,-.35],foreL:-.3,foreR:-.6})),
 jump:clip('jump',1,still({y:.95,spine:.15,legL:-.95,shinL:1.45,legR:-.25,shinR:.9,armL:[-.9,0,.35],armR:[-.6,0,-.35],foreL:-.7,foreR:-.7})),
 dash:clip('dash',1,still({y:.78,spine:.6,neck:-.4,legL:-1,shinL:1.1,legR:.7,shinR:.5,armL:[1,0,.2],armR:[1,0,-.2],foreL:-.4,foreR:-.4})),
 sit:clip('sit',4,still({y:.55,legL:-1.55,legR:-1.55,shinL:1.55,shinR:1.55,armL:-.35,armR:-.35,foreL:-.8,foreR:-.8}))};
CLIPS.sprint=clip('sprint',.52,gait(.86,1.05,1.75,1,.36,1.5,.065));
const Q=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const AIM={armR:Q(-1.5,0,.08),foreR:Q(-.05),armL:Q(-1.35,0,-.62),foreL:Q(-.25)},PHONE={armL:Q(-.35,0,.05),foreL:Q(-1.5,0,-.25),neck:Q(.25),head:Q(.2)};
export function person(coat,seed){const g=new T.Group(),bones=RIG.map(([n])=>{const b=new T.Bone();b.name=n;return b});
 RIG.forEach(([,p,x,y,z],i)=>{const o=p<0?[0,0,0]:RIG[p].slice(2);bones[i].position.set(x-o[0],y-o[1],z-o[2]);if(p>=0)bones[p].add(bones[i])});
 const m=new T.SkinnedMesh(body(coat,seed+1),mat);m.add(bones[0]);g.add(m);g.updateMatrixWorld(true);m.bind(new T.Skeleton(bones));m.castShadow=true;m.boundingSphere=new T.Sphere(V(0,1,0),1.8);g.scale.setScalar(.95+(seed*37%11)/100);g.scale.x*=.92+(seed*53%17)/100;
 const gm=new T.MeshStandardMaterial({color:0x222228,metalness:.8,roughness:.35}),gun=new T.Group(),part=(a,b,c,x,y,z)=>{const q=new T.Mesh(bx(a,b,c),gm);q.position.set(x,y,z);gun.add(q)};
 part(.046,.23,.04,0,-.12,.028);part(.038,.19,.022,0,-.1,-.003);part(.012,.014,.018,0,-.225,.056);part(.03,.014,.018,0,-.018,.056);
 part(.012,.075,.008,0,-.085,-.052);part(.012,.008,.04,0,-.122,-.033);part(.01,.012,.028,0,-.075,-.028);
 const grip=new T.Mesh(bx(.038,.055,.11),new T.MeshStandardMaterial({color:0x151517,roughness:.9}));grip.position.set(0,-.015,-.06);grip.rotation.x=-.2;gun.add(grip);
 const mag=new T.Mesh(bx(.03,.04,.1),gm);mag.position.set(0,-.015,-.075);gun.add(mag);gun.position.set(0,-.06,.02);const flash=new T.Mesh(ball(.07),new T.MeshBasicMaterial({color:0xffd070,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));flash.scale.set(1,1.8,1);flash.position.y=-.29;gun.add(flash);bones[id('handR')].add(gun);
 const phone=new T.Mesh(bx(.08,.15,.015),new T.MeshStandardMaterial({color:0x111118,emissive:0x5599cc}));phone.position.set(0,-.08,.05);bones[id('handL')].add(phone);
 const mixer=new T.AnimationMixer(m),act={};for(const k in CLIPS){act[k]=mixer.clipAction(CLIPS[k]).play();act[k].setEffectiveWeight(k==='idle');act[k].time=(seed*.37)%CLIPS[k].duration}
 g.userData={mag,reload:0,mixer,act,bones,gun,phone,flash,aim:0,call:0,recoil:0,fall:0,speed:0};return g}
export function animate(g,dt){const u=g.userData,moving=u.speed>.25;
 const want=u.m===6?'slide':u.m>8?'sprint':u.m===7?'jump':u.m===8?'dash':u.m===3&&!moving?'sit':u.c?(moving?'sneak':'crouch'):!moving?'idle':u.speed>5?'sprint':u.speed>3?'run':'walk';
 if(u.prev===7&&u.m!==7)u.land=1;u.prev=u.m;u.land=Math.max(0,(u.land||0)-dt*4);
 for(const k in u.act){const a=u.act[k];a.weight+=((k===want?1-u.land*.6:k==='crouch'?u.land*.6:0)-a.weight)*(1-Math.exp(-(u.m>5?18:10)*dt))}
 u.act.sprint.timeScale=T.MathUtils.clamp(u.speed/6,.8,1.2);u.act.walk.timeScale=T.MathUtils.clamp(u.speed/1.7,.6,1.7);u.act.run.timeScale=T.MathUtils.clamp(u.speed/4.2,.7,1.35);u.act.sneak.timeScale=T.MathUtils.clamp(u.speed/1.1,.6,1.5);
 u.mixer.update(dt);u.talk=T.MathUtils.clamp((u.talk||0)+(u.m===5&&!moving&&!u.g?dt:-dt)*3,0,1);
 if(u.talk){const t=performance.now()/1000+g.id;u.bones[id('foreR')].rotateX(-u.talk*(1+.35*Math.sin(t*4)));u.bones[id('armR')].rotateX(-u.talk*.25);u.bones[id('head')].rotateX(u.talk*.08*Math.sin(t*2.6))}const step=(v,on)=>T.MathUtils.clamp(v+(on?dt:-dt)*4,0,1);u.aim=step(u.aim,u.g&&!u.dead);u.call=step(u.call,u.m===4&&!u.g);u.recoil=Math.max(0,u.recoil-dt*4);
 for(const[pose,w]of[[AIM,u.aim],[PHONE,u.call]])if(w)for(const n in pose)u.bones[id(n)].quaternion.slerp(pose[n],w*w*(3-2*w));
 const reach=Math.sin(Math.PI*u.aim);if(reach>.01){u.bones[id('foreR')].rotateX(-reach*.9);u.bones[id('armR')].rotateX(reach*.35)}
 u.bones[id('foreR')].rotateX(-u.recoil*.5);u.bones[id('chest')].rotateX(-u.recoil*.08);
 u.reload=u.g?Math.max(0,u.reload-dt):0;const rl=Math.sin(Math.PI*Math.min(1,u.reload/1.8));if(rl>0){u.bones[id('foreL')].rotateX(-rl*1.1);u.bones[id('armL')].rotateX(rl*.6);u.bones[id('handR')].rotateY(rl*.6)}
 u.mag.position.z=-.075-(u.reload>.6&&u.reload<1.4?.16:0);u.gun.visible=u.aim>.25;u.phone.visible=u.call>.4;u.flash.visible=u.recoil>.75;
 u.fall=u.dead?Math.min(1,u.fall+dt*1.6):0;const turn=Math.atan2(Math.sin(g.rotation.y-(u.ry??g.rotation.y)),Math.cos(g.rotation.y-(u.ry??g.rotation.y)))/Math.max(dt,.001);u.ry=g.rotation.y;
 const roll=u.m===9?.4:u.m===10?-.4:u.speed>3?T.MathUtils.clamp(-turn*u.speed*.012,-.22,.22):0;u.roll=(u.roll||0)+(roll-(u.roll||0))*Math.min(1,dt*10);g.rotation.z=u.dead?0:u.roll;
 g.rotation.x=-1.55*u.fall*u.fall;u.h=(u.h||0)+((u.y||0)-(u.h||0))*Math.min(1,dt*18);g.position.y=.14*u.fall+u.h}
