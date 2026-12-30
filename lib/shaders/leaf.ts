/* Botanical blades and stems. */
import { common } from "./common";

export const leafVert = /* glsl */ `
  uniform float uTime, uGrow; attribute float aT; varying vec3 vW, vN; varying vec2 vUv; varying float vT;
  void main(){
    float g=clamp((uGrow*1.7-aT*.7),0.,1.); g=g*g*(3.-2.*g); vUv=uv; vT=aT;
    vec3 p=position; p.z+=.05*sin(uTime*.7+aT*9.+p.y*2.)*p.y; p.z-=(1.-g)*p.y*p.y*.8;
    mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(p*g,1.); vW=w.xyz; vN=normalize(mat3(m)*normal);
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;

export const leaf = common + /* glsl */ `
  varying vec3 vW, vN; varying vec2 vUv; varying float vT; uniform float uStem;
  void main(){
    vec3 v=normalize(vW-cameraPosition), n=normalize(vN); if(dot(n,v)>0.) n=-n;
    float x=abs(vUv.x-.5)*2.;
    float mid=exp(-pow(x*17.,2.)), side=pow(.5+.5*cos((vUv.y*1.0-x*.16)*95.),14.)*smoothstep(1.,.2,x)*.55;
    float vein=max(mid,side)*(1.-uStem);
    n=normalize(n+vec3((vUv.x-.5)*.8,side*.12,0.));
    vec3 body=mix(vec3(.030,.040,.010),vec3(.15,.135,.030),vUv.y*.7+.1);
    float thru=pow(1.-max(dot(-v,n),0.),1.4);
    vec3 col=body*(.5+uGlow*uGlowI*1.6)+vec3(.42,.36,.07)*thru*.30*(.4+uGlowI);
    col+=vein*vec3(.85,.56,.20)*.42;
    col+=smoothstep(.90,1.,x)*vec3(.95,.62,.24)*.42*(1.-uStem);
    col+=(fres(max(dot(-v,n),0.),.05)*1.1)*studio(reflect(v,n),.22);
    gl_FragColor=vec4(col,1.);
  }`;
