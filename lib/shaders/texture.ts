/* Macro 2: slow viscous folds of serum. */
import { common } from "./common";

export const texture = common + /* glsl */ `
  varying vec2 vUv; uniform float uAspect, uOp, uRise, uDeep;
  float hgt(vec2 p){
    float t=uTime*.07+uRise*.9; p=p*.95+vec2(.3,-uRise*.8);
    for(int i=0;i<4;i++){ float f=float(i); p+=vec2(.62,.50)/(1.+f*.42)*sin(p.yx*(1.15+f*.62)+vec2(t,-t*1.2)+f*1.9); }
    float a=sin(p.x*1.9+p.y*1.1); return a*.5+.5+.10*sin(p.y*4.6+a*2.);
  }
  void main(){
    vec2 q=(vUv*2.-1.)*vec2(uAspect,1.); float e=.004;
    float h=hgt(q); vec2 g=vec2(hgt(q+vec2(e,0.))-h,hgt(q+vec2(0.,e))-h)/e;
    vec3 n=normalize(vec3(-g*.62,1.)), v=normalize(vec3(q*.25,-1.)); float c=max(dot(-v,n),0.);
    vec3 r=reflect(v,n); 
    vec3 deep=vec3(.13,.030,.002), mid=vec3(.70,.25,.022), hi=vec3(.98,.46,.07);
    vec3 col=mix(deep,mid,smoothstep(.02,.62,h)); col=mix(col,hi,smoothstep(.55,1.05,h)*.75);
    col*=.5+.6*max(dot(n,normalize(vec3(.35,.6,.7))),0.);
    vec3 l=normalize(vec3(.5,.62,.6)); float sp=max(dot(r,l),0.);
    col+=vec3(1.,.86,.62)*(pow(sp,110.)*1.6+pow(sp,18.)*.14);
    col+=fres(c,.03)*min(studio(r,.14),vec3(2.5))*.5;
    // fine suspended bubbles
    vec2 b=q*7.+g*.3; vec2 id=floor(b); float s=hash(id); vec2 o=fract(b)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.6;
    float rad=.03+.07*hash(id+11.), db=length(o); if(s>.80){ float m=smoothstep(rad,rad-.02,db); col=mix(col,col*1.25+vec3(.6,.34,.10)*smoothstep(rad*.4,rad,db)*.6,m); col+=m*pow(max(1.-length(o-vec2(rad*.35))/rad*2.2,0.),3.)*1.4; }
    vec3 dk=min(col,vec3(1.7)); col=mix(col,dk*dk*vec3(.30,.40,.40)+dk*vec3(.09,.065,.03),uDeep);
    gl_FragColor=vec4(col,uOp);
  }`;
