/* Macro 3: serum being spread over a pale surface. */
import { common } from "./common";

export const smear = common + /* glsl */ `
  varying vec2 vUv; uniform float uAspect, uOp, uGo;
  float path(float x){ return .30*sin(x*1.55+.5)+.06*sin(x*3.7); }
  float hgt(vec2 p){
    float L=uAspect<1.?uAspect*1.36:min(uAspect,1.9)*.92, hd=mix(-L*.9,L,uGo), y=p.y-path(p.x);
    float w=.36*(.75+.25*sin(p.x*2.3))*smoothstep(-L-.12,-L+.34,p.x);
    float al=smoothstep(hd+.04,hd-.30-.18*noise(vec2(y*26.,4.)),p.x);
    float str=noise(vec2(p.x*1.1,y*30.))*.5+noise(vec2(p.x*2.,y*66.))*.25;
    float b=smoothstep(w,w-.16,abs(y))*al; float ridge=exp(-pow((abs(y)-w*.80)*13.,2.))*al;
    return b*(.30+str*.55)+ridge*.40*smoothstep(-L-.1,-L+.3,p.x)+.5*exp(-pow(length((p-vec2(-L*.86,path(-L*.86)))*vec2(1.,1.1))*4.2,2.));
  }
  void main(){
    vec2 q=(vUv*2.-1.)*vec2(uAspect,1.); float s=uAspect<1.?.62:1.; q/=s; q-=uAspect<1.?vec2(0.,.35):vec2(.42,.26); float e=.004;
    float h=hgt(q); vec2 g=vec2(hgt(q+vec2(e,0.))-h,hgt(q+vec2(0.,e))-h)/e;
    vec3 skin=mix(vec3(.60,.47,.33),vec3(.92,.79,.61),smoothstep(-1.2,1.1,q.y+q.x*.3)); 
    vec3 n=normalize(vec3(-g*.22,1.)), v=vec3(0.,0.,-1.);
    float sh=max(hgt(q+vec2(-.03,.05))-h,0.);
    vec3 col=skin*(1.-sh*.35)*exp(-vec3(.10,.86,3.0)*max(h,0.)*1.8);
    vec3 r=reflect(v,n); float sp=max(dot(r,normalize(vec3(-.42,.62,.66))),0.);
    col+=smoothstep(.02,.2,h)*(vec3(1.,.95,.84)*(pow(sp,60.)*1.5+pow(sp,10.)*.16));
    gl_FragColor=vec4(col,uOp);
  }`;
