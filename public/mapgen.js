// Shared by server and browser: the same seed always gives the same city.
(function(root){
function genMap(seed){let a=seed>>>0;const rnd=()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296},int=(l,h)=>l+Math.floor(rnd()*(h-l+1)),pick=l=>l[int(0,l.length-1)];
 const THEMES=[['Downtown',9,18,['lots','lots','yard','parking','park']],['Old quarter',5,10,['lots','yard','yard','park']],['Shopping district',5,9,['lots','lots','lots','parking','park']],['Industrial',4,8,['lots','parking','parking','yard']],['Glass district',12,22,['lots','lots','park','parking']]];
 const theme=int(0,4),[name,lo,hi,kinds]=THEMES[theme],tod=pick(['day','overcast','evening','night','fog']);
 const axis=()=>{const c=int(11,15),roads=[],blocks=[[-c,c]];for(const s of[-1,1]){let p=c;while(p<52){const r=int(6,8);roads.push(s<0?[-p-r,-p]:[p,p+r]);p+=r;let w=int(14,22);if(55-p-w<14)w=55-p;if(w>3)blocks.push(s<0?[-p-w,-p]:[p,p+w]);p+=w}}return{roads,blocks}};
 const X=axis(),Z=axis(),boxes=[],props=[],blocks=[];
 const prop=(t,x,z,r=0)=>props.push([t,x,z,r]);
 const house=(x,z,w,d)=>boxes.push([x,z,w,d,int(lo,hi),int(0,3)]);
 X.blocks.forEach(([x0,x1],i)=>Z.blocks.forEach(([z0,z1],j)=>{const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,plaza=!i&&!j;
  let kind=plaza?'plaza':w<9||d<9?'parking':pick(kinds);blocks.push([x0,z0,x1,z1,kind]);
  if(kind==='plaza'){for(let k=0;k<12;k++){const q=k/12*6.2832;prop(k%3===0?'tree':k%3===1?'bench':'lamp',cx+Math.sin(q)*(w/2-3),cz+Math.cos(q)*(d/2-3),Math.round(q/1.5708)%4)}prop('fountain',cx,cz)}
  else if(kind==='lots'){const ax=w>=d,len=(ax?w:d)-3,n=len>=17?2:1,size=(len-(n-1)*3)/n;for(let k=0;k<n;k++){const off=-len/2+size/2+k*(size+3);house(cx+(ax?off:0),cz+(ax?0:off),ax?size:w-3,ax?d-3:size)}
   if(n===2)prop('dumpster',cx+(ax?0:int(-3,3)),cz+(ax?int(-3,3):0),ax?1:0)}
  else if(kind==='yard'){const t=4;house(cx,z0+1.5+t/2,w-3,t);house(x0+1.5+t/2,cz+t/2,t,d-3-t);if(w>13)house(x1-1.5-t/2,cz+t/2,t,d-3-t);prop('tree',cx,cz+2);prop('bench',cx,cz-1);prop('dumpster',cx+1,z1-3,0)}
  else if(kind==='park'){for(let k=int(10,18);k--;)prop(pick(['tree','bush','bush','bush']),x0+2+rnd()*(w-4),z0+2+rnd()*(d-4));prop('bench',cx,cz);prop('bench',cx+3,cz-3,1);prop('wall',cx-3,cz+2,1)}
  else{for(let x=x0+3;x<=x1-3;x+=3.4)for(let z=z0+3.5;z<=z1-3.5;z+=6)if(rnd()<.6)prop('car',x,z,0);prop('kiosk',x0+2.5,z0+2.5)}
  if(!plaza){prop('lamp',x0+.7,z0+.7);prop('lamp',x1-.7,z1-.7);if(rnd()<.6)prop('bin',x1-.8,cz);if(theme===2&&rnd()<.7)prop('kiosk',x0+2,z1-2)}}));
 for(const[x0,z0,x1,z1,kind]of blocks){const w=x1-x0,d=z1-z0;
  for(let x=x0+2.5;x<x1-2;x+=3.2)for(const z of[z0+.7,z1-.7])if(rnd()<.7)prop(pick(['tree','bush','bush','lamp','bin','bench']),x,z);
  for(let z=z0+2.5;z<z1-2;z+=3.2)for(const x of[x0+.7,x1-.7])if(rnd()<.7)prop(pick(['tree','bush','bush','lamp','bin']),x,z);
  if(kind==='plaza'){for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]])prop('kiosk',(x0+x1)/2+i*w*.22,(z0+z1)/2+j*d*.22)}
  else for(let k=int(3,7);k--;)prop(pick(['bush','bush','bin','bench']),x0+1.5+rnd()*(w-3),z0+1.5+rnd()*(d-3))}
 const SIZE={car:[1.9,4],dumpster:[2.2,1.3],kiosk:[2,2],wall:[5,.5],fountain:[6,6]},solid=boxes.map(b=>b.slice(0,5));
 for(const[t,x,z,r]of props)if(SIZE[t]){const[w,d]=SIZE[t];solid.push([x,z,r%2?d:w,r%2?w:d,t==='wall'?1.8:t==='fountain'?.8:1.5])}
 return{seed,name,theme,tod,boxes,props,solid,blocks,roads:{x:X.roads,z:Z.roads}}}
if(typeof module!=='undefined')module.exports=genMap;else root.genMap=genMap;
})(this);
