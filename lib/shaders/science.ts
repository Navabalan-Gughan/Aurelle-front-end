/* Fine measuring lines and a molecular lattice drawn over the inner world. */
import { common } from "./common";

export const science = common + /* glsl */ `
  varying vec2 vUv; uniform float uAspect; uniform vec2 uC;
  float ln(float d,float w){ return smoothstep(w,0.,abs(d)); }
  void main(){
    vec2 q=(vUv*2.-1.)*vec2(uAspect,1.)-uC; float r=length(q), a=atan(q.y,q.x), px=.0032, c=0.;
    c+=ln(r-1.18,px)*.6; c+=ln(r-1.42,px)*.35;
    float tk=step(.90,cos(a*120.))*band(r,1.205,.018,.002); c+=tk*.5;
    c+=ln(r-1.60,px*1.4)*step(.2,sin(a*2.+uTime*.12))*.8;
    // hexagonal lattice, fading toward the bottle
    vec2 h=q*4.2+vec2(uTime*.03,0.); vec2 k=vec2(1.,1.7320508); vec2 A=mod(h,k)-k*.5, Bb=mod(h-k*.5,k)-k*.5; vec2 g=dot(A,A)<dot(Bb,Bb)?A:Bb;
    vec2 ag=abs(g); float hx=max(dot(ag,normalize(k)),ag.x); float id=hash(floor((h-g)*2.+.5));
    c+=ln(hx-.485,.016)*smoothstep(.7,1.9,r)*step(.45,id)*.5;
    c+=smoothstep(.06,.02,length(g))*step(.86,id)*smoothstep(.5,1.4,r);
    gl_FragColor=vec4(vec3(1.,.86,.58)*c*.75,1.);
  }`;
