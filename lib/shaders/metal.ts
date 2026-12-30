/* Champagne metal, also used (dark, satin) for the carton. */
import { common } from "./common";

export const metal = common + /* glsl */ `
  varying vec3 vW, vN, vP; varying vec2 vUv;
  uniform vec3 uBase; uniform float uRough, uFlute, uFoil, uAO;
  uniform sampler2D uMap; uniform mat4 modelMatrix;
  void main(){
    vec3 n=normalize(vN), v=normalize(vW-cameraPosition);
    float occ=1.;
    if(uFlute>.5){ // fine vertical reeding on the lower half of the cap
      float a=atan(vP.z,vP.x), m=smoothstep(1.13,1.145,vP.y)*(1.-smoothstep(1.47,1.485,vP.y))*step(.2,length(vP.xz));
      float s=sin(a*64.); vec3 tg=normalize(vec3(-vP.z,0.,vP.x));
      n=normalize(n+mat3(modelMatrix)*tg*cos(a*64.)*.55*m); occ=1.-m*.45*smoothstep(.2,-1.,s);
      occ*=1.-.7*exp(-pow((vP.y-1.50)*90.,2.));
    }
    vec3 r=reflect(v,n); float c=max(dot(-v,n),0.);
    float brushed=(noise(vec2(vP.y*260.,3.))-.5)*.02; r=normalize(r+vec3(0.,brushed,0.));
    vec3 F=uBase+(1.-uBase)*pow(1.-c,5.);
    vec3 col=F*(studio(r,uRough)*.86+studio(r,.75)*.42)*occ;
    col+=uBase*(.018+.03*uGlow*uGlowI)*occ;
    col*=mix(vec3(1.),vec3(.64,.58,.52),uIvory);
    if(uFoil>.5 && vN.z*vN.z>-1.){
      vec4 t=texture2D(uMap,vec2(vP.x/1.5+.5,vP.y/2.9+.5)); float on=t.a*step(.55,vP.z);
      vec3 foil=GOLD*(studio(normalize(r+vec3(.3,.25,0.)),.4)*.8+.2);
      col=mix(col,foil,on);
    }
    gl_FragColor=vec4(col,1.);
  }`;

/** The dark amber well seen when the dropper is out. Uses worldVert. */
export const well = /* glsl */ `
  varying vec3 vP;
  void main(){ gl_FragColor=vec4(vec3(.16,.055,.006)*smoothstep(.14,.0,length(vP.xz))+.004,1.); }`;
