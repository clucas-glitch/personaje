import * as THREE from 'three';
import './style.css';

const $=id=>document.getElementById(id);
const NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
vec3 contour(vec2 p,vec3 A,vec3 B,vec3 C,float th,float fq,float t){float v=fbm(p*fq+vec2(t*.3,t*.2));v=fbm(p*fq*1.3+v*2.+t*.2);float d=abs(fract(v*6.)-.5)*2.;float l=smoothstep(1.-th-.05,1.-th,d);return mix(mix(A,B,smoothstep(.25,.75,v)),C,l);}`;

const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
const dpr=Math.min(devicePixelRatio,2);R.setPixelRatio(dpr);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x2a2a2c);
const cam=new THREE.PerspectiveCamera(50,1,.1,100);
const rt=new THREE.WebGLRenderTarget(10,10);
const qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const qm=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},m:{value:new THREE.Vector2(.5,.5)},r:{value:.15},z:{value:2.4},on:{value:1},asp:{value:1}},
vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D t;uniform vec2 m;uniform float r,z,on,asp;varying vec2 vUv;
void main(){vec2 d=(vUv-m)*vec2(asp,1.);float rr=length(d);vec3 c;
if(on>.5&&rr<r){vec2 o=(vUv-m)/z;float k=.012*rr/r;
c=vec3(texture2D(t,m+o*(1.+k)).r,texture2D(t,m+o).g,texture2D(t,m+o*(1.-k)).b);
c*=1.1-.2*rr/r;c=mix(c,vec3(.96),smoothstep(r-.007,r-.003,rr)*.92);}
else{c=texture2D(t,vUv).rgb;if(on>.5)c*=1.-.3*smoothstep(r+.05,r,rr);}
gl_FragColor=vec4(c,1.);}`});
const qs=new THREE.Scene();qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),qm));

// Portales
const DEF=[
 {ty:0,a:'#12b5e5',b:'#1f3fd1',c:'#d6f23a',th:.22,fq:2.4,sp:.6,al:.92},
 {ty:1,a:'#0d0d0f',b:'#2b2b30',c:'#ffffff',th:.2,fq:2.6,sp:0,al:.95},
 {ty:2,a:'#ff8fc4',b:'#ffe94a',c:'#ff5a1f',th:.3,fq:1.5,sp:.3,al:.95},
 {ty:0,a:'#2a5bd7',b:'#7bd0ff',c:'#e7ff3b',th:.35,fq:3,sp:.8,al:.92},
 {ty:3,a:'#1747c9',b:'#d8ecff',c:'#ffffff',th:.3,fq:2,sp:.4,al:.9},
 {ty:2,a:'#ff9ad0',b:'#f6b6d9',c:'#ffffff',th:.3,fq:1.2,sp:.2,al:.95}];
const pv=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const pf=NOISE+`varying vec2 vUv;uniform vec3 uA,uB,uC;uniform float uTh,uFq,uT,uType,uAl,uPulse;
void main(){vec2 p=vUv*vec2(3.,6.);vec3 col;
if(uType<.5)col=contour(p,uA,uB,uC,uTh,uFq,uT);
else if(uType<1.5){vec2 g=abs(fract(p*uFq*.6)-.5)*2.;float w=1.-uTh*.3;float l=max(smoothstep(w-.02,w,g.x),smoothstep(w-.02,w,g.y));col=mix(mix(uA,uB,vUv.y*.6),uC,l*.85);}
else if(uType<2.5){float y=clamp(vUv.y+.3*(fbm(p*uFq*.5+uT*.2)-.5),0.,1.);col=mix(uA,uB,y);col=mix(col,uC,smoothstep(.5,0.,abs(vUv.y-.5))*.35);}
else{col=mix(uA,uB,smoothstep(.35,.7,fbm(p*uFq*.6+vec2(uT*.1,0.))));}
col+=(h(gl_FragCoord.xy+uT)-.5)*.12+uPulse*.4;
gl_FragColor=vec4(col,uAl);}`;
const panels=DEF.map((d,i)=>{
 const u={uA:{value:new THREE.Color(d.a)},uB:{value:new THREE.Color(d.b)},uC:{value:new THREE.Color(d.c)},uTh:{value:d.th},uFq:{value:d.fq},uT:{value:i*3},uType:{value:d.ty},uAl:{value:d.al},uPulse:{value:0}};
 const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,6.4),new THREE.ShaderMaterial({uniforms:u,vertexShader:pv,fragmentShader:pf,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
 const s=i%2?1:-1;m.position.set(s*.35,0,-4-i*3.2);m.rotation.y=s*.2;scene.add(m);
 return {m,u,x:s*.35,z:m.position.z,sp:d.sp,s:{...d}};});

// Personaje: una mano (palma + 5 dedos articulados)
const MU={uMA:{value:new THREE.Color('#fff')},uMB:{value:new THREE.Color('#fff')},uMC:{value:new THREE.Color('#fff')},uMTh:{value:.25},uMFq:{value:2.4},uAmt:{value:0},uT:{value:0},uInv:{value:new THREE.Matrix4()}};
const skin=new THREE.ShaderMaterial({uniforms:MU,
vertexShader:'uniform mat4 uInv;varying vec3 vN,vP;void main(){vN=normalMatrix*normal;vP=(uInv*modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:NOISE+`varying vec3 vN,vP;uniform vec3 uMA,uMB,uMC;uniform float uMTh,uMFq,uAmt,uT;
void main(){float l=dot(normalize(vN),normalize(vec3(.4,.6,.8)))*.5+.5;vec3 base=mix(vec3(.55,.56,.62),vec3(.98),l);
vec2 p=vec2(vP.x+vP.z*.8,vP.y-vP.z*.3)*3.2;vec3 mk=contour(p,uMA,uMB,uMC,uMTh,uMFq*.8,uT)*(.75+.35*l);
float nn=fbm(p*1.2+3.)*1.4-.2;float cv=smoothstep(1.2-uAmt*1.4,1.25-uAmt*1.4,nn);
gl_FragColor=vec4(mix(base,mk,cv),1.);}`});
const hero=new THREE.Group(),hand=new THREE.Group();hand.position.y=-.1;hero.add(hand);
function seg(len,r){const g=new THREE.Group();
 const c=new THREE.Mesh(new THREE.CylinderGeometry(r*.86,r,len,14),skin);c.position.y=len/2;
 const j=new THREE.Mesh(new THREE.SphereGeometry(r*.88,14,10),skin);j.position.y=len;g.add(c,j);return g;}
function finger(x,y,len,r,rz){const root=new THREE.Group();root.position.set(x,y,0);root.rotation.z=rz;
 const js=[];let par=root,off=0;[.45,.32,.23].forEach((f,i)=>{const s=seg(len*f,r*(1-i*.13));s.position.y=off;par.add(s);js.push(s);par=s;off=len*f;});
 hand.add(root);return {root,js};}
const palm=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),skin);palm.scale.set(.37,.4,.15);hand.add(palm);
const wrist=new THREE.Mesh(new THREE.CylinderGeometry(.15,.18,.4,16),skin);wrist.position.y=-.5;hand.add(wrist);
const fingers=[[-.27,.3,.34,.068,.1],[-.09,.35,.44,.078,.04],[.09,.36,.47,.08,0],[.27,.32,.40,.074,-.05]].map(a=>finger(...a));
const thumb=finger(.3,-.1,.36,.085,-.95);thumb.root.rotation.x=.35;
let fist=0,down=false;
addEventListener('pointerdown',e=>{if(!e.target.closest('#ui'))down=true;});
addEventListener('pointerup',()=>down=false);
scene.add(hero);

// Estado
let mode=0,mx=0,my=0,sx=0,sy=0,tz=0,z=0,pz=0,amtT=0,marks=0;
const lp={x:.5,y:.5,sx:.5,sy:.5,over:false};
const END=-4-5*3.2-3;
function mark(i){const p=panels[i],s=p.s;
 MU.uMA.value.lerp(p.u.uA.value,.65);MU.uMB.value.lerp(p.u.uB.value,.65);MU.uMC.value.lerp(p.u.uC.value,.65);
 MU.uMTh.value+=(p.u.uTh.value-MU.uMTh.value)*.6;MU.uMFq.value+=(p.u.uFq.value-MU.uMFq.value)*.6;
 amtT=Math.min(1,amtT+.34);p.u.uPulse.value=1;marks++;$('hud').textContent='Marcado por el portal '+(i+1)+' · marcas: '+marks;}

// UI
const sel=$('sel');sel.innerHTML=DEF.map((_,i)=>`<option value="${i}">Portal ${i+1}</option>`).join('')+'<option value="-1">Todos</option>';
const hex=c=>'#'+c.getHexString();
function sync(){const i=+sel.value;if(i<0)return;const u=panels[i].u;
 $('ty').value=u.uType.value;$('ca').value=hex(u.uA.value);$('cb').value=hex(u.uB.value);$('cc').value=hex(u.uC.value);
 $('th').value=u.uTh.value;$('fq').value=u.uFq.value;$('sp').value=panels[i].sp;$('al').value=u.uAl.value;}
function apply(f){const i=+sel.value;(i<0?panels:[panels[i]]).forEach(f);}
sel.onchange=sync;sync();
$('ty').oninput=e=>apply(p=>p.u.uType.value=+e.target.value);
$('ca').oninput=e=>apply(p=>p.u.uA.value.set(e.target.value));
$('cb').oninput=e=>apply(p=>p.u.uB.value.set(e.target.value));
$('cc').oninput=e=>apply(p=>p.u.uC.value.set(e.target.value));
$('th').oninput=e=>apply(p=>p.u.uTh.value=+e.target.value);
$('fq').oninput=e=>apply(p=>p.u.uFq.value=+e.target.value);
$('sp').oninput=e=>apply(p=>p.sp=+e.target.value);
$('al').oninput=e=>apply(p=>p.u.uAl.value=+e.target.value);
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;document.querySelectorAll('.modes button').forEach(x=>x.classList.toggle('on',x===b));});
$('rs').onclick=()=>{amtT=0;marks=0;MU.uAmt.value=0;['uMA','uMB','uMC'].forEach(k=>MU[k].value.set('#fff'));$('hud').textContent='Sin marcas todavía';};
$('tg').onclick=()=>$('ui').classList.toggle('min');
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=-(e.clientY/innerHeight*2-1);lp.x=e.clientX/innerWidth;lp.y=1-e.clientY/innerHeight;lp.over=!!e.target.closest('#ui');});
addEventListener('wheel',e=>{tz-=e.deltaY*.004;},{passive:true});
addEventListener('keydown',e=>{if(e.key==='ArrowUp')tz-=.5;if(e.key==='ArrowDown')tz+=.5;if('123'.includes(e.key)&&e.key){mode=+e.key-1;document.querySelectorAll('.modes button').forEach((x,i)=>x.classList.toggle('on',i===mode));}});
function resize(){const W=innerWidth,H=innerHeight;R.setSize(W,H);rt.setSize(W*dpr,H*dpr);cam.aspect=W/H;cam.updateProjectionMatrix();qm.uniforms.asp.value=W/H;}
addEventListener('resize',resize);resize();

const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 sx+=(mx-sx)*.08;sy+=(my-sy)*.08;
 if($('au').checked)tz-=dt*.6;
 pz=z;z+=(tz-z)*.06;
 if(z<END){z=tz=1.5;pz=z;}
 if(z>3){z=tz=3;}
 // posición del personaje
 const hx=mode===2?sx*2.2:0,hy=mode===2?sy*1.8:0;
 hero.position.x+=(hx-hero.position.x)*.1;hero.position.y+=(hy-hero.position.y)*.1;hero.position.z=z;
 hero.rotation.y+=(sx*.9-hero.rotation.y)*.1;hero.rotation.x+=(-sy*.6-hero.rotation.x)*.1;
 fist+=((down?1:0)-fist)*.12;hand.rotation.z=Math.sin(t*1.5)*.08*(1-fist);
 fingers.forEach((f,i)=>{const c=(.08+.07*Math.sin(t*2+i*.8))*(1-fist)+fist*1.1;f.js.forEach((j,k)=>j.rotation.x=c*[1,1.15,.8][k]);});
 const tc=.12*(1-fist)+fist*.8;thumb.js.forEach((j,k)=>j.rotation.x=tc*[.6,.9,.7][k]);
 // cruce de portales
 panels.forEach((p,i)=>{if(pz>p.z&&z<=p.z&&Math.abs(hero.position.x-p.x)<1.7&&Math.abs(hero.position.y)<3.3)mark(i);
  p.u.uT.value+=dt*p.sp;p.u.uPulse.value*=.93;});
 MU.uAmt.value+=(amtT-MU.uAmt.value)*.04;MU.uT.value=t*.3;
 // cámara
 if(mode===0){const a=-sx*.8,e=sy*.4;cam.position.set(hero.position.x+Math.sin(a)*5.5,hero.position.y+.3+Math.sin(e)*3,z+Math.cos(a)*5.5);cam.lookAt(hero.position);}
 else if(mode===1){cam.position.set(sx*1.8,.3+sy*1.2,z+5.5);cam.lookAt(0,0,z-2);}
 else{cam.position.set(0,.3,z+5.5);cam.lookAt(0,0,z-1);}
 // lupa
 lp.sx+=(lp.x-lp.sx)*.2;lp.sy+=(lp.y-lp.sy)*.2;
 const on=$('lo').checked&&!lp.over;qm.uniforms.on.value=on?1:0;document.body.style.cursor=on?'none':'';
 qm.uniforms.m.value.set(lp.sx,lp.sy);qm.uniforms.r.value=$('ls').value/innerHeight;qm.uniforms.z.value=+$('lz').value;
 hero.updateMatrixWorld(true);MU.uInv.value.copy(hero.matrixWorld).invert();
 R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(qs,qc);}
loop();
