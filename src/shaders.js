// GLSL: ruido, curvas de nivel (textura de los portales), mano y lupa

export const NOISE = `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
vec3 contour(vec2 p,vec3 A,vec3 B,vec3 C,float th,float fq,float t){
  float v=fbm(p*fq+vec2(t*.3,t*.2));v=fbm(p*fq*1.3+v*2.+t*.2);
  float d=abs(fract(v*6.)-.5)*2.;float l=smoothstep(1.-th-.05,1.-th,d);
  return mix(mix(A,B,smoothstep(.25,.75,v)),C,l);}`;

export const panelVert = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const panelFrag = NOISE + `
varying vec2 vUv;uniform vec3 uA,uB,uC;uniform float uTh,uFq,uT,uType,uAl,uPulse;
void main(){vec2 p=vUv*vec2(3.,6.);vec3 col;
  if(uType<.5)col=contour(p,uA,uB,uC,uTh,uFq,uT);
  else if(uType<1.5){vec2 g=abs(fract(p*uFq*.6)-.5)*2.;float w=1.-uTh*.3;
    float l=max(smoothstep(w-.02,w,g.x),smoothstep(w-.02,w,g.y));col=mix(mix(uA,uB,vUv.y*.6),uC,l*.85);}
  else if(uType<2.5){float y=clamp(vUv.y+.3*(fbm(p*uFq*.5+uT*.2)-.5),0.,1.);
    col=mix(uA,uB,y);col=mix(col,uC,smoothstep(.5,0.,abs(vUv.y-.5))*.35);}
  else{col=mix(uA,uB,smoothstep(.35,.7,fbm(p*uFq*.6+vec2(uT*.1,0.))));}
  col+=(h(gl_FragCoord.xy+uT)-.5)*.12+uPulse*.4;
  gl_FragColor=vec4(col,uAl);}`;

// La posición vP está en el espacio local del héroe: la marca viaja con la mano
export const skinVert = `uniform mat4 uInv;varying vec3 vN,vP;
void main(){vN=normalMatrix*normal;vP=(uInv*modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const skinFrag = NOISE + `
varying vec3 vN,vP;
uniform vec3 uMA,uMB,uMC,uShade,uLit,uRim,uLight;uniform float uMTh,uMFq,uAmt,uT;
void main(){
  vec3 n=normalize(vN);
  float l=dot(n,normalize(uLight))*.5+.5;
  vec3 base=mix(uShade,uLit,l);
  base+=uRim*pow(1.-max(n.z,0.),2.5)*.6;
  vec2 p=vec2(vP.x+vP.z*.8,vP.y-vP.z*.3)*3.2;
  vec3 mk=contour(p,uMA,uMB,uMC,uMTh,uMFq*.8,uT)*(.75+.35*l);
  float nn=fbm(p*1.2+3.)*1.4-.2;
  float cv=smoothstep(1.2-uAmt*1.4,1.25-uAmt*1.4,nn);
  gl_FragColor=vec4(mix(base,mk,cv),1.);}`;

export const quadVert = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const quadFrag = `uniform sampler2D t;uniform vec2 m;uniform float r,z,on,asp;varying vec2 vUv;
void main(){vec2 d=(vUv-m)*vec2(asp,1.);float rr=length(d);vec3 c;
  if(on>.5&&rr<r){vec2 o=(vUv-m)/z;float k=.012*rr/r;
    c=vec3(texture2D(t,m+o*(1.+k)).r,texture2D(t,m+o).g,texture2D(t,m+o*(1.-k)).b);
    c*=1.1-.2*rr/r;c=mix(c,vec3(.96),smoothstep(r-.007,r-.003,rr)*.92);}
  else{c=texture2D(t,vUv).rgb;if(on>.5)c*=1.-.3*smoothstep(r+.05,r,rr);}
  gl_FragColor=vec4(c,1.);}`;
