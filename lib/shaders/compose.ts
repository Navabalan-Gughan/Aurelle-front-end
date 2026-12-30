/* Final grade, bloom and the liquid cursor mask. */
import { common } from "./common";

export const compose = common + /* glsl */ `
  varying vec2 vUv; uniform sampler2D uA, uInner, uB1, uB2; uniform float uAspect, uReveal, uSize; uniform vec3 uPt[6];
  float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  float mask(vec2 p){
    float d=9.; for(int i=0;i<6;i++) d=smin(d,length(p-uPt[i].xy)-uPt[i].z*uSize*uReveal,.13);
    float a=atan(p.y-uPt[0].y,p.x-uPt[0].x);
    return d+.010*sin(a*3.+uTime*1.3)+.007*sin(a*5.-uTime*1.9);
  }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    vec3 c=texture2D(uA,vUv).rgb;
    if(uReveal>.002){
      vec2 p=(vUv-.5)*vec2(uAspect,1.); float d=mask(p); vec2 e=vec2(.003,0.);
      vec2 g=vec2(mask(p+e.xy)-d,mask(p+e.yx)-d)/.003;
      float in_=smoothstep(.0025,-.0025,d);
      float lens=exp(-max(-d,0.)*26.)*in_;             // the lip of the liquid bends the image
      vec2 u=vUv-g*lens*.035/vec2(uAspect,1.);
      vec3 inn=texture2D(uInner,u).rgb*(1.-lens*.35);
      vec3 ext=texture2D(uA,vUv+g*exp(-max(d,0.)*34.)*.018/vec2(uAspect,1.)).rgb*(1.-.45*exp(-max(d,0.)*16.)*step(.0,d));
      c=mix(ext,inn,in_);
      float up=max(dot(normalize(g+1e-5),normalize(vec2(-.5,.85))),0.);
      c+=vec3(1.,.80,.50)*exp(-pow((d+.007)*230.,2.))*(.12+1.8*pow(up,3.));
      c+=vec3(1.,.72,.38)*exp(-pow((d+.007)*230.,2.))*.7*pow(max(-dot(normalize(g+1e-5),normalize(vec2(-.5,.85))),0.),4.);
    }
    vec3 bl=texture2D(uB1,vUv).rgb*.30+texture2D(uB2,vUv).rgb*.34; c+=bl*(1.-uIvory*.8);
    vec2 q=vUv-.5; c*=1.-dot(q,q)*mix(.95,.22,uIvory);
    c=aces(c*uExpose);
    c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(hash(vUv*917.+fract(uTime))-.5)*.022;
    gl_FragColor=vec4(c,1.);
  }`;
