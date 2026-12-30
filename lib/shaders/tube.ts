/* Glass pipette, seen only outside the bottle. */
import { common } from "./common";

export const tube = common + /* glsl */ `
  varying vec3 vW, vN, vP; varying vec2 vUv; uniform float uFill;
  void main(){
    vec3 n=normalize(vN), v=normalize(vW-cameraPosition); float c=max(dot(-v,n),0.);
    float liq=smoothstep(uFill+.01,uFill-.01,vP.y);
    vec3 b=studio(normalize(refract(v,n,.8)),.1);
    vec3 g=mix(b*.85+.01, b*mix(vec3(.9,.5,.08),vec3(.8,.30,.02),uIvory)+vec3(.62,.25,.02)*(.35+.65*c)*(1.-uIvory*.5), liq*smoothstep(.25,.5,c));
    g*=mix(.35,1.,smoothstep(.0,.55,c));
    g+=fres(c,.06)*studio(reflect(v,n),.02);
    gl_FragColor=vec4(g,1.);
  }`;
