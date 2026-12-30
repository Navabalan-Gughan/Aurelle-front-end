/* Macro 1: drops of serum joining and parting. */
import { common } from "./common";

export const essence = common + /* glsl */ `
  varying vec2 vUv; uniform float uAspect, uOp, uRise, uSparse;
  float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  float map(vec3 p){
    float t=uTime*.22+uRise*2.4, d=1e3;
    for(int i=0;i<9;i++){ float f=float(i);
      vec3 c=vec3(sin(f*2.4+t*.6)*(1.0+.16*f)*mix(1.,uAspect*.62,step(1.,uAspect)), sin(f*1.7+t*.8)*1.05+cos(f*4.1)*.35, cos(f*3.1+t*.5)*.75-.4);
      float r=(.17+.36*fract(sin(f*12.9)*43.7))*mix(1.,.55,uSparse); d=smin(d,length(p-c)-r,.42); }
    return d;
  }
  vec3 nor(vec3 p){ vec2 e=vec2(.004,-.004); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
  void main(){
    vec2 q=(vUv*2.-1.)*vec2(uAspect,1.); vec3 ro=vec3(0.,0.,4.6), rd=normalize(vec3(q*.42,-1.));
    float t=2.2, d=0.; bool hit=false;
    for(int i=0;i<46;i++){ d=map(ro+rd*t); if(d<.003){hit=true;break;} t+=d*.95; if(t>7.4) break; }
    vec3 sd=normalize(rd*vec3(.55,.55,1.));
    vec3 col=studioBg(atan(sd.x,-sd.z),asin(sd.y))*(1.-uSparse); float al=1.-uSparse;
    if(hit){
      vec3 p=ro+rd*t, n=nor(p), r=refract(rd,n,1./1.4); float s=.06;
      for(int i=0;i<14;i++){ float k=-map(p+r*s); if(k<.004) break; s+=max(k,.03); }
      vec3 pe=p+r*s, ne=nor(pe), r2=refract(r,-ne,1.4); if(dot(r2,r2)<.01) r2=reflect(r,-ne);
      float c=max(dot(-rd,n),0.);
      col=studio(normalize(r2),.03)*exp(-SIGMA*s*.9)*1.2;
      col+=vec3(1.,.43,.06)*(1.-exp(-s*1.3))*(.16+.75*pow(max(dot(ne,normalize(vec3(.2,-.6,-.7))),0.),2.));
      col+=fres(c,.035)*studio(reflect(rd,n),0.); al=1.;
    }
    gl_FragColor=vec4(col,al*uOp);
  }`;
