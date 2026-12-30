/* Liquid droplets: golden serum or clear water, per instance. */
import { common } from "./common";

export const dropVert = /* glsl */ `
  uniform float uTime, uWob, uTear, uShow; attribute vec2 aData; // tint, seed
  varying vec3 vW, vN; varying float vTint, vSize;
  void main(){
    vec3 p=position; float s=aData.y*37.;
    float w=uWob*(sin(p.x*3.+uTime*1.1+s)+sin(p.y*4.-uTime*.9+s)*.7+sin(p.z*3.5+uTime+s)*.6)*.045;
    p*=1.+w; p.y+=uTear*pow(max(p.y,0.),2.)*1.7; p.xz*=1.-uTear*.55*smoothstep(-.2,1.,position.y);
    mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
    #endif
    float k=clamp(uShow*1.6-fract(aData.y*7.3)*.6,0.,1.); k=k*k*(3.-2.*k);
    vec4 wp=m*vec4(p*k,1.); vW=wp.xyz; vN=normalize(mat3(m)*normalize(mix(position,normal,.5)+vec3(0.,uTear*.45,0.)));
    vTint=aData.x; vSize=length(m[0].xyz);
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;

export const drop = common + /* glsl */ `
  varying vec3 vW, vN; varying float vTint, vSize;
  void main(){
    vec3 n=normalize(vN), v=normalize(vW-cameraPosition); float c=max(dot(-v,n),0.);
    vec3 r1=refract(v,n,1./1.4); float ch=-2.*dot(r1,n);
    vec3 n2=normalize(n+r1*ch); vec3 r2=refract(r1,-n2,1.4); if(dot(r2,r2)<.01) r2=reflect(r1,-n2);
    vec3 k=mix(vec3(.93,.95,.96), exp(-SIGMA*ch*(.42+uIvory*.35)), vTint);
    vec3 col=studio(normalize(r2),.02)*k*1.05;
    float back=pow(max(dot(n2,vec3(0.,-.55,-.8)),0.),2.);
    col+=vTint*vec3(1.,.44,.06)*(.10+.85*back)*(.35+.65*c)*(uGlowI*.55+.35);
    col+=(1.-vTint)*uGlow*uGlowI*.22*back;
    col+=fres(c,.03)*studio(reflect(v,n),0.);
    gl_FragColor=vec4(col,1.);
  }`;
