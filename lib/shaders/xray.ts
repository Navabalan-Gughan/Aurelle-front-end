/* X-ray bottle for the world inside the serum. Same mesh and matrix, so it lines up exactly. */
import { common, bottleSDF } from "./common";

export const xray = common + bottleSDF + /* glsl */ `
  varying vec3 vP, vCam, vN; uniform float uCore;
  void main(){
    vec3 rd=normalize(vP-vCam), n=normalize(vN); float e=pow(1.-abs(dot(rd,n)),uCore>.5?1.6:2.2);
    vec3 c;
    if(uCore>.5){ // the chamber, filled with slow filaments of light
      vec3 q=vP*5.; q.xy+=.8*sin(q.yz*1.4+uTime*.5); q.yz+=.7*sin(q.zx*1.8-uTime*.4); q.zx+=.5*sin(q.xy*2.2+uTime*.3);
      float fil=pow(.5+.5*sin((q.x+q.y+q.z)*2.2),9.), iso=smoothstep(.965,1.,sin(vP.y*40.-uTime*.8))*.22;
      c=vec3(1.,.62,.20)*(e*1.5+fil*.75+iso+.05);
    } else c=vec3(.95,.80,.56)*min(e,.55)*1.0;
    gl_FragColor=vec4(c*(uCore>.5?.42:.40),1.);
  }`;
