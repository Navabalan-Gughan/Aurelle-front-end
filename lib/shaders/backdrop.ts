/* Studio wall with a volumetric shaft of light. */
import { common } from "./common";

export const backdrop = common + /* glsl */ `
  varying vec3 vW, vN, vP; varying vec2 vUv; uniform float uBeam;
  void main(){
    vec3 d=normalize(vW-cameraPosition); vec3 c=studioBg(atan(d.x,-d.z),asin(d.y));
    // volumetric shaft from upper left, broken up by slow haze
    vec2 p=vec2(d.x+d.y*.55, d.y)*4.; float h=noise(p*1.4+vec2(uTime*.05,-uTime*.03))*.6+noise(p*3.1-uTime*.04)*.4;
    float sh=exp(-pow((d.x+.10+(d.y-.3)*.55)*6.5,2.))*smoothstep(-.28,.34,d.y);
    c+=uGlow*vec3(1.,.9,.78)*sh*(.35+h)*uBeam*.16*(1.-uIvory);
    gl_FragColor=vec4(c,1.);
  }`;
