import * as T from '/three/three.module.js';
function tex(base,fn,rep){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
 for(let i=0;i<5000;i++){x.fillStyle=`rgba(${i%2?'255,255,255':'0,0,0'},.07)`;x.fillRect(Math.random()*256,Math.random()*256,2,2)}fn?.(x);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.repeat.set(...rep);
 const src=x.getImageData(0,0,256,256).data,h=(u,v)=>src[(((v+256)%256)*256+(u+256)%256)*4]/255,n=x.createImageData(256,256),r=x.createImageData(256,256);
 for(let v=0;v<256;v++)for(let u=0;u<256;u++){const i=(v*256+u)*4,dx=(h(u-1,v)-h(u+1,v))*2,dy=(h(u,v+1)-h(u,v-1))*2,l=Math.hypot(dx,dy,1);
  n.data.set([(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255,255],i);const q=Math.min(255,190+(1-h(u,v))*90);r.data.set([q,q,q,255],i)}
 const map=d=>{const k=document.createElement('canvas');k.width=k.height=256;k.getContext('2d').putImageData(d,0,0);const m=new T.CanvasTexture(k);m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(...rep);return m};
 t.userData={n:map(n),r:map(r)};return t}
const bricks=x=>{x.strokeStyle='#0003';for(let y=0;y<256;y+=16){x.strokeRect(0,y,256,16);for(let u=y%32?16:0;u<256;u+=32)x.strokeRect(u,y,1,16)}};
const tiles=x=>{x.strokeStyle='#0004';for(let i=0;i<256;i+=64){x.strokeRect(i,-1,64,258);x.strokeRect(-1,i,258,64)}};
export function buildCity(parent,map){const scene=new T.Group();parent.add(scene);const B=map.boxes,base={};
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,10),leaf:new T.IcosahedronGeometry(.5,1),round:new T.BoxGeometry(1,1,1,5,5,5)},bins={},M={},o=new T.Object3D();
 const put=(g,color,x,y,z,sx,sy,sz,ry=0,rz=0,glow=0)=>{o.position.set(x,y,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();(bins[[g,color,glow]]??=[]).push(o.matrix.clone())};
 {const p=G.round.attributes.position,v=new T.Vector3(),c=new T.Vector3(),n=G.round.attributes.normal;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.copy(v).clampScalar(-.38,.38);v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(.12).add(c);p.setXYZ(i,v.x,v.y,v.z)}}
 const plane=(w,d,y,m)=>{const p=new T.Mesh(new T.PlaneGeometry(w,d),m);p.rotation.x=-Math.PI/2;p.position.y=y;p.receiveShadow=true;scene.add(p)},std=(map,roughness=.95)=>new T.MeshStandardMaterial({map,roughness,normalMap:map.userData.n,roughnessMap:map.userData.r});
 plane(130,130,0,std(tex('#45444c',null,[24,24])));
 const walk=std(tex('#9a948c',tiles,[4,4]),.9),grass=std(tex('#566b45',null,[4,4])),stone=std(tex('#b59a86',tiles,[5,5]),.8);
 for(const[x0,z0,x1,z1,kind]of map.blocks){const p=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),kind==='park'?grass:kind==='plaza'?stone:walk);p.position.set((x0+x1)/2,.02,(z0+z1)/2);p.receiveShadow=true;scene.add(p)}
 const{x:RX,z:RZ}=map.roads;for(const[roads,other,flip]of[[RX,RZ,0],[RZ,RX,1]])for(const[a,b]of roads){const m=(a+b)/2,q=(c,u,v,su,sv)=>put('box',c,flip?v:u,.015,flip?u:v,flip?sv:su,.01,flip?su:sv);
  for(let v=-53;v<54;v+=4)if(!other.some(([c,d])=>v>c-3&&v<d+3))q(0xd8c890,m,v,.18,2);
  for(const[c,d]of other)for(const v of[c-1.3,d+1.3])for(let u=a+.8;u<b-.4;u+=1.2)q(0xddd8cc,u,v,.6,2)}
 B.forEach(([x,z,w,d,h],i)=>{const style=B[i][5],color=[['#8d8f9a','#5d7f84','#b9aa96','#6d6a80'],['#a8584a','#b9775a','#c49a68','#8f5f52'],['#c8705f','#5d8a8c','#e0b277','#8c6f94'],['#8b6a55','#777a72','#9a5c48','#66707a'],['#46657f','#557d86','#6b7590','#3f5870']][map.theme][style],brick=map.theme===1||map.theme===3;
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),std((()=>{const t=(base[color]??=tex(color,brick?bricks:null,[1,1])).clone();t.repeat.set(w/4,h/4);t.needsUpdate=true;const o=t.userData;t.userData={};for(const k of['n','r']){const c=base[color].userData[k].clone();c.repeat.set(w/4,h/4);c.needsUpdate=true;t.userData[k]=c}return t})()));m.position.set(x,h/2,z);m.castShadow=m.receiveShadow=true;scene.add(m);
  put('box',0x9a948c,x,.06,z,w+2.4,.12,d+2.4);put('box',0x3b3440,x,.5,z,w+.15,1,d+.15);
  for(const y of[3.2,h])put('box',0xd5c6b0,x,y,z,w+.5,.25,d+.5);put('box',0x34303a,x,h+.3,z,w+.1,.35,d+.1);
  put('cyl',0x6b4636,x-w/4,h+1.8,z,2,1.8,2);for(const k of[-.7,.7])put('box',0x222228,x-w/4+k,h+.7,z,.12,.7,.12);put('box',0x8c9098,x+w/4,h+.75,z-1,1.8,.6,1.2);
  for(let side=0;side<4;side++){const a=side*Math.PI/2,half=(side%2?w:d)/2,len=side%2?d:w,at=(u,y,out,sx,sy,sz,c,glow)=>put('box',c,x+Math.cos(a)*u+Math.sin(a)*(half+out),y,z-Math.sin(a)*u+Math.cos(a)*(half+out),sx,sy,sz,a,0,glow);
   for(let u=-len/2+1.6;u<len/2-1;u+=2.4){for(let y=4.4,f=0;y<h-.8;y+=2.2,f++){const lit=((u*7+y*13+i+side)|0)%4===0;
      at(u,y,.03,1.15,1.5,.08,0xe6dccb);at(u,y,.07,.95,1.3,.08,lit?0xffd79a:0x2b3a52,lit?.8:0);at(u,y,.12,.06,1.3,.03,0xe6dccb);at(u,y-.8,.14,1.35,.12,.28,0xd5c6b0);
      if(f===1&&side%2===0){at(u,y-.85,.45,1.7,.1,.9,0x4a4550);at(u,y-.3,.88,1.7,.06,.06,0x22222a);for(let k=-.8;k<=.8;k+=.4)at(u+k,y-.57,.88,.04,.55,.04,0x22222a)}}
     if(side%2===0){at(u,1.7,.04,1.8,1.9,.08,0x2a2a32);at(u,1.6,.09,1.55,1.6,.04,0xffcf8a,.55);at(u,2.85,.55,2.1,.12,1.1,[0xb8483a,0x2f6f73][i%2])}}
   if(side%2===0){at(len/2-.55,1.15,.1,.9,2.3,.1,0x4a2e26);at(len/2-.3,1.15,.17,.08,.08,.06,0xd9b060)}}});
 for(const[i,[t,x,z,r]]of map.props.entries()){const a=r*Math.PI/2,at=(g,c,u,y,v,sx,sy,sz,glow=0,rz=0)=>put(g,c,x+Math.cos(a)*u+Math.sin(a)*v,y,z-Math.sin(a)*u+Math.cos(a)*v,sx,sy,sz,a,rz,glow);
  if(t==='tree'){at('cyl',0x5a3b32,0,1.3,0,.35,2.6,.35);for(const s of[-1,1])at('cyl',0x5a3b32,s*.45,2.7,0,.13,1.4,.13,0,-s*.7);for(let k=0;k<20;k++){const q=k*2.4,R=.3+(k%5)*.26;at('leaf',[0x3f7a58,0x558a4c,0x6d8f45][k%3],Math.sin(q)*R,3.1+(k%7)*.22,Math.cos(q)*R,1,.8,1)}}
  else if(t==='bush')for(let k=0;k<6;k++)at('leaf',k%2?0x3f6a48:0x51804c,Math.sin(k)*.6,.5+k%3*.25,Math.cos(k*2)*.5,1.2,1.1,1.2);
  else if(t==='lamp'){at('cyl',0x222838,0,2,0,.14,4,.14);at('leaf',0xffd28a,0,4.15,0,.5,.6,.5,map.tod==='day'?.4:2.5);at('cyl',0x222838,0,4.5,0,.65,.12,.65)}
  else if(t==='bench'){for(const v of[-.2,0,.2])at('box',0x8a5a3a,0,.5,v,2,.08,.17);at('box',0x8a5a3a,0,.85,.33,2,.35,.08);for(const u of[-.85,.85])at('box',0x222228,u,.25,0,.1,.5,.55)}
  else if(t==='bin')at('cyl',0x2f4a3c,0,.45,0,.55,.9,.55);
  else if(t==='car'){const c=[0xa93f3a,0x2f5d8a,0xd8d5cc,0x2b2c31,0xc89a3a][i%5];at('round',c,0,.62,0,1.85,.55,4);at('box',0x1d2a3c,0,1.1,-.2,1.65,.45,2.1);at('round',c,0,1.37,-.2,1.7,.1,1.8);for(const u of[-.9,.9])for(const v of[-1.3,1.3])at('cyl',0x111114,u,.36,v,.72,.25,.72,0,Math.PI/2);for(const u of[-.6,.6]){at('box',0xfff2c0,u,.65,2.01,.35,.15,.04,.6);at('box',0xd02020,u,.65,-2.01,.35,.15,.04,.6)}}
  else if(t==='dumpster'){at('round',0x2f6a52,0,.75,0,2.2,1.3,1.3);at('box',0x1f3f33,0,1.47,0,2.3,.14,1.4)}
  else if(t==='kiosk'){at('box',0x6a4a3c,0,.75,0,2,1.5,2);at('box',0xffcf8a,0,1.2,1.01,1.5,.5,.04,.8);at('box',0xb8483a,0,1.9,0,2.4,.18,2.4);for(const u of[-.9,.9])at('cyl',0x222228,u,1.65,.9,.08,.4,.08)}
  else if(t==='wall'){at('box',0x8b6a5a,0,.9,0,5,1.8,.5);at('box',0xd5c6b0,0,1.85,0,5.1,.12,.6)}
  else{at('cyl',0xd8c3b0,0,.4,0,6,.8,6);at('cyl',0x5fb3c4,0,.82,0,5.2,.06,5.2,.25);at('cyl',0xd8c3b0,0,1.5,0,.7,1.6,.7);at('cyl',0xd8c3b0,0,2.3,0,2,.2,2)}}
  for(const[ra,rb]of RX)for(const[c,d]of RZ){for(const[x,z,a]of[[ra-.5,c-.5,0],[rb+.5,d+.5,Math.PI]]){put('cyl',0x2a2d34,x,1.7,z,.13,3.4,.13);put('box',0x1c1d22,x,3.6,z,.32,.85,.3,a);
   [0xd03028,0xd9a020,0x30b060].forEach((q,n)=>put('box',q,x+Math.sin(a)*.17,3.85-n*.25,z+Math.cos(a)*.17,.17,.17,.04,a,0,n===2?1.5:.15))}
  put('cyl',0xb83a2e,rb+.45,.35,c-.45,.34,.7,.34);put('leaf',0xb83a2e,rb+.45,.74,c-.45,.38,.3,.38);
  put('cyl',0x6a6f78,ra-.45,1.2,d+.45,.08,2.4,.08);put('box',0x2a62b0,ra-.45,2.45,d+.45,.75,.5,.06,.78)}
 B.forEach(([x,z,w,d,h],i)=>{for(let k=0;k<2;k++){const u=x+w*(.1+k*.2)-w*.1,v=z+d*.22;put('box',0xc4c6c8,u,h+.55,v,.8,.55,.6);put('cyl',0x333840,u,h+.84,v,.4,.04,.4)}
  put('cyl',0x7a7f86,x+w/2+.1,h/2,z+d/2-.4,.16,h,.16);if(i%3===0){put('cyl',0x444850,x+w/4,h+2,z+d/4,.06,3,.06);put('box',0x444850,x+w/4,h+3.2,z+d/4,.9,.04,.04)}});
 for(const k in bins){const[g,color,glow]=k.split(',');const c=+color,metal=[0x222228,0x222838,0x2a2d34,0x6a6f78,0x22222a,0x444850,0x7a7f86,0xc4c6c8,0x8c9098,0xd9b060,0x333840,0x1c1d22].includes(c),glass=[0x2b3a52,0x1d2a3c,0x2a2a32,0x5fb3c4].includes(c),paint=g==='round';
  const m=M[k]??=new T.MeshPhysicalMaterial({color:c,roughness:glass?.07:metal?.38:paint?.4:.82,metalness:glass?.55:metal?.85:paint?.25:0,clearcoat:paint?1:0,clearcoatRoughness:.1,emissive:c,emissiveIntensity:+glow});
  const im=new T.InstancedMesh(G[g],m,bins[k].length);bins[k].forEach((x,i)=>im.setMatrixAt(i,x));im.castShadow=!+glow;im.receiveShadow=true;scene.add(im)}return scene}
