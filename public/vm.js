import * as T from '/three/three.module.js';
// first-person hands and pistol, animated in camera space
export function makeViewModel(scene,cam){
 scene.add(cam);const root=new T.Group();root.visible=false;cam.add(root);
 const std=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness}),
  steel=std(0x2b2e34,.28,.9),frame=std(0x17181b,.55,.4),skin=std(0xc98f6c,.65),sleeve=std(0xc8553d,.9),brass=std(0xc59a45,.3,.9);
 const add=(p,g,m,x,y,z,rx=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.x=rx;p.add(o);return o},bx=(a,b,c)=>new T.BoxGeometry(a,b,c),cap=(r,l)=>new T.CapsuleGeometry(r,l,4,10);
 const gun=new T.Group(),slide=new T.Group(),right=new T.Group(),left=new T.Group(),mag=new T.Group();root.add(gun,left);gun.add(slide,right,mag);
 add(slide,bx(.034,.036,.19),steel,0,.022,-.02);add(slide,bx(.006,.012,.008),frame,0,.046,-.108);for(const s of[-1,1])add(slide,bx(.008,.012,.01),frame,s*.01,.046,.066);
 for(let i=0;i<5;i++)add(slide,bx(.036,.028,.003),frame,0,.022,.035+i*.008);add(slide,new T.CylinderGeometry(.007,.007,.012,10),frame,0,.022,-.116,1.5708);
 add(gun,bx(.03,.018,.17),frame,0,-.004,-.018);add(gun,bx(.03,.1,.046),frame,0,-.055,.05,-.25);add(gun,new T.TorusGeometry(.022,.0035,6,14),frame,0,-.026,.008).rotation.y=1.5708;add(gun,bx(.005,.022,.006),steel,0,-.022,.01,.3);
 add(mag,bx(.024,.095,.034),steel,0,-.062,.052,-.25);
 const hand=(p,s)=>{add(p,bx(.04,.07,.06),skin,s*.022,-.055,.06,-.25);for(let f=0;f<3;f++)add(p,cap(.0095,.045),skin,-s*.002,-.042-f*.022,.022+f*.005).rotation.z=1.5708;
  add(p,cap(.01,.045),skin,s*.027,-.018,.035,1.35);add(p,cap(.03,.04),skin,s*.03,-.085,.105,1.1);add(p,cap(.042,.24),sleeve,s*.075,-.15,.24,1.15).rotation.z=-s*.28};
 hand(right,1);hand(left,-1);
 const flash=new T.Group();gun.add(flash);const fm=new T.MeshBasicMaterial({color:0xffc56a,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 for(let i=0;i<3;i++)add(flash,new T.PlaneGeometry(.035,.16),fm,0,.022,-.16).rotation.set(1.5708,i*1.047,0);
 const light=new T.PointLight(0xffb060,0,9,2);light.position.set(.15,-.1,-.6);cam.add(light);
 const shells=Array.from({length:8},()=>{const s=add(scene,new T.CylinderGeometry(.006,.006,.022,8),brass,0,-9,0);s.v=new T.Vector3();s.life=0;return s});
 let draw=0,kick=0,ads=0,sprint=0,phase=0,lastYaw=0,lastPitch=0,swayX=0,swayY=0,next=0,dip=0,wasAir=false;
 return{fire(show){kick=1;if(!show)return;const s=shells[next=(next+1)%8];gun.getWorldPosition(s.position);s.v.set(1.6,1.8,.2).applyQuaternion(cam.quaternion);s.life=1.2},
  update(dt,o){const k=r=>1-Math.exp(-r*dt);
   draw+=((o.show&&o.gun?1:0)-draw)*k(9);ads+=((o.ads?1:0)-ads)*k(14);sprint+=((o.speed>4.5&&!o.ads&&!o.reload?1:0)-sprint)*k(8);kick*=Math.exp(-14*dt);
   swayX+=(Math.max(-.06,Math.min(.06,(o.yaw-lastYaw)*.6))-swayX)*k(10);swayY+=(Math.max(-.05,Math.min(.05,(o.pitch-lastPitch)*.6))-swayY)*k(10);lastYaw=o.yaw;lastPitch=o.pitch;
   if(wasAir&&!o.air)dip=1;wasAir=o.air;dip*=Math.exp(-7*dt);phase+=dt*(1.6+o.speed*2.2);
   const calm=1-ads*.85,bob=Math.min(o.speed,6)*.0028*calm,e=draw*draw*(3-2*draw);
   const t=o.reload?1-o.reload/1.8:0,tilt=o.reload?Math.min(1,Math.sin(Math.PI*t)*2.2):0,out=t>.18&&t<.65?Math.sin((t-.18)/.47*Math.PI):0,rack=t>.75&&t<.92?Math.sin((t-.75)/.17*Math.PI):0;
   root.visible=draw>.02;
   gun.position.set(.15*(1-ads)+Math.sin(phase)*bob+swayX-sprint*.05,-.11*(1-ads)-.047*ads-Math.abs(Math.cos(phase))*bob-(1-e)*.35-dip*.05+Math.sin(phase*.35)*.003*calm-swayY-sprint*.05+tilt*.02,-.36+ads*.03+kick*.07);
   gun.rotation.set(-(1-e)*1.3+kick*.28*(1-ads*.5)-swayY*1.5-sprint*.35+tilt*.4,swayX*1.5+sprint*.7+.04*(1-ads),(1-e)*.8+sprint*.3+tilt*.8);
   slide.position.z=Math.max(kick>.15?kick*.045:0,rack*.045,o.empty&&!o.reload?.04:0);
   mag.position.y=-out*.3;
   left.position.copy(gun.position);left.rotation.copy(gun.rotation);left.position.x-=sprint*.15+out*.04;left.position.y-=sprint*.15+out*.25;
   flash.visible=o.show&&kick>.5;flash.rotation.z=next;flash.scale.setScalar(.7+kick*.6);light.intensity=flash.visible?kick*7:0;
   if(o.color)sleeve.color.set(o.color);
   for(const s of shells){if(s.life<=0)continue;s.life-=dt;s.v.y-=9*dt;s.position.addScaledVector(s.v,dt);s.rotation.x+=dt*14;s.rotation.z+=dt*9;if(s.position.y<.02){s.position.y=.02;s.v.multiplyScalar(.35);s.v.y=Math.abs(s.v.y)}if(s.life<=0)s.position.y=-9}}}}
