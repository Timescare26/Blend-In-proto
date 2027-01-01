import * as T from '/three/three.module.js';
// image-based lighting from the match's sky, plus ray-marched sun shafts and lamp glow
const DENS={day:.005,overcast:.003,evening:.011,night:.007,fog:.022};
export function makeVolumetrics(ren,scene,cam,sun,hemi){
 const pm=new T.PMREMGenerator(ren),size=new T.Vector2(),lamps=Array.from({length:8},()=>new T.Vector3(0,-999,0));let env,list=[],frame=0;
 const color=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1)}),fog=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const march=new T.ShaderMaterial({defines:{STEPS:16},vertexShader:vs,depthTest:false,uniforms:{tDepth:{value:color.depthTexture},tShadow:{value:null},shadowM:{value:new T.Matrix4()},inv:{value:new T.Matrix4()},eye:{value:new T.Vector3()},dir:{value:new T.Vector3()},tint:{value:new T.Color()},dens:{value:.008},lamps:{value:lamps},glow:{value:0}},
 fragmentShader:`#include <packing>
uniform sampler2D tDepth;
uniform sampler2D tShadow;
uniform mat4 shadowM;
uniform mat4 inv;
uniform vec3 eye;
uniform vec3 dir;
uniform vec3 tint;
uniform vec3 lamps[8];
uniform float dens;
uniform float glow;
varying vec2 v;
void main(){
 vec4 w=inv*vec4(vec3(v,texture2D(tDepth,v).x)*2.0-1.0,1.0);
 vec3 d=w.xyz/w.w-eye;
 float len=min(length(d),60.0);
 vec3 rd=normalize(d);
 float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 float dl=len/float(STEPS);
 float sum=0.0;
 for(int i=0;i<STEPS;i++){
  vec3 p=eye+rd*dl*(float(i)+jit);
  vec4 s=shadowM*vec4(p,1.0);
  s.xyz/=s.w;
  float lit=1.0;
  if(all(greaterThan(s.xyz,vec3(0.0)))&&all(lessThan(s.xyz,vec3(1.0))))lit=step(s.z-0.003,unpackRGBAToDepth(texture2D(tShadow,s.xy)));
  sum+=lit*exp(-max(p.y,0.0)*0.08)*dl;
 }
 float phase=0.375/pow(1.25-dot(rd,dir),1.5);
 vec3 col=tint*sum*dens*phase;
 for(int i=0;i<8;i++){
  vec3 q=lamps[i]-eye;
  float h=dot(q,rd);
  float r=max(length(q-rd*h),0.25);
  col+=vec3(1.0,0.72,0.4)*glow*(atan((len-h)/r)+atan(h/r))/r;
 }
 gl_FragColor=vec4(col,1.0);
}`});
 const out=new T.ShaderMaterial({vertexShader:vs,depthTest:false,uniforms:{a:{value:color.texture},b:{value:fog.texture},depth:{value:color.depthTexture},sunUv:{value:new T.Vector2()},rays:{value:0},rayTint:{value:new T.Color()}},fragmentShader:`uniform sampler2D a,b,depth;uniform vec2 sunUv;uniform float rays;uniform vec3 rayTint;varying vec2 v;void main(){
 vec2 p=v,st=(sunUv-v)/48.;float sum=0.,w=1.;
 if(rays>0.)for(int i=0;i<48;i++){p+=st;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.)sum+=step(.99999,texture2D(depth,p).x)*w*exp(-length((p-sunUv)*vec2(1.6,1.))*5.);w*=.97;}
 gl_FragColor=vec4(texture2D(a,v).rgb+texture2D(b,v).rgb+rayTint*sum*rays*.09,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),out),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
 return{setMap(map,sky,sunColor){
  sun.position.set(-40,map.tod==='day'?45:26,20);
  const s=new T.Scene(),g=new T.SphereGeometry(50,32,16),col=[],top=new T.Color(sky).multiplyScalar(.7),hor=new T.Color(sky).lerp(new T.Color(sunColor),.5),low=new T.Color(0x3a2e2a),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i)/50,c=y>0?hor.clone().lerp(top,Math.sqrt(y)):hor.clone().lerp(low,Math.min(1,-y*5));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));const dome=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide}));
  const disc=new T.Mesh(new T.SphereGeometry(4,16,8),new T.MeshBasicMaterial({color:new T.Color(sunColor).multiplyScalar(map.tod==='night'?3:12)}));disc.position.copy(sun.position).setLength(45);s.add(dome,disc);
  env?.dispose();env=pm.fromScene(s,.02);scene.environment=env.texture;hemi.intensity*=.4;for(const m of[dome,disc]){m.geometry.dispose();m.material.dispose()}
  list=map.props.filter(q=>q[0]==='lamp').map(q=>new T.Vector3(q[1],4.15,q[2]));frame=0;
  march.uniforms.dens.value=DENS[map.tod];march.uniforms.glow.value={night:.02,evening:.011,fog:.014}[map.tod]||.002},
 render(q){
  if(!q||!sun.shadow.map){ren.render(scene,cam);return}
  const steps=q>1?32:16;if(march.defines.STEPS!==steps){march.defines.STEPS=steps;march.needsUpdate=true}
  ren.getDrawingBufferSize(size);if(color.width!==size.x||color.height!==size.y){color.setSize(size.x,size.y);fog.setSize(size.x>>1,size.y>>1)}
  ren.setRenderTarget(color);ren.render(scene,cam);
  if(frame++%15===0){list.sort((a,b)=>a.distanceToSquared(cam.position)-b.distanceToSquared(cam.position));lamps.forEach((l,i)=>l.copy(list[i]||l))}
  const u=march.uniforms;u.tShadow.value=sun.shadow.map.texture;u.shadowM.value.copy(sun.shadow.matrix);u.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);u.eye.value.copy(cam.position);u.dir.value.copy(sun.position).normalize();u.tint.value.copy(sun.color).multiplyScalar(sun.intensity*.35);
  const sp=u.dir.value.clone().multiplyScalar(100).add(cam.position).project(cam),facing=u.dir.value.dot(cam.getWorldDirection(new T.Vector3())),o=out.uniforms;
  o.sunUv.value.set(sp.x*.5+.5,sp.y*.5+.5);o.rays.value=Math.max(0,facing)*Math.min(1,sun.intensity/2);o.rayTint.value.copy(sun.color);
  quad.material=march;ren.setRenderTarget(fog);ren.render(qs,qc);quad.material=out;ren.setRenderTarget(null);ren.render(qs,qc)}}}
