/* The giant wordmark behind the bottle. */
import { common } from "./common";

export const word = common + /* glsl */ `
  varying vec3 vW, vN, vP; varying vec2 vUv; uniform sampler2D uWord; uniform float uWordA;
  void main(){
    float a=texture2D(uWord,vUv).a; float g=smoothstep(.0,1.,vUv.y);
    float sheen=exp(-pow((vUv.x-.5-uSweep*.6)*2.2,2.));
    vec3 c=mix(vec3(.34,.21,.10),vec3(.95,.80,.58),g*.55+sheen*.35);
    gl_FragColor=vec4(c,a*uWordA);
  }`;
