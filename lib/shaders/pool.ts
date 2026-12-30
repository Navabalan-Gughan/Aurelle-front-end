/* Obsidian pool: planar reflection bent by ripples, plus the caustic the serum throws. */
import { common } from "./common";

export const poolVert = /* glsl */ `
  uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW;
  void main(){ vU=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const pool = common + /* glsl */ `
  uniform sampler2D tDiffuse; uniform vec3 color; uniform float uAlpha; uniform vec4 uRip[8]; uniform vec4 uFoot; // x, z, scale, gap
  varying vec4 vU; varying vec3 vW;
  void main(){
    vec2 p=vW.xz, g=vec2(0.);
    for(int i=0;i<8;i++){
      float a=uTime-uRip[i].z; if(a<0.||a>5.) continue;
      vec2 q=p-uRip[i].xy; float d=length(q), f=a*1.05;
      float e=exp(-pow((d-f)*3.2,2.))*uRip[i].w*exp(-a*.9)*smoothstep(0.,.2,a);
      g+=normalize(q+1e-4)*cos((d-f)*17.)*e;
    }
    g+=.012*vec2(sin(p.x*3.+p.y*2.+uTime*.7),cos(p.y*3.4-p.x*1.6+uTime*.6));
    vec2 u=vU.xy/vU.w + g*vec2(.10,.24);
    vec3 v=normalize(vW-cameraPosition), n=normalize(vec3(-g.x*.7,1.,-g.y*.7));
    vec3 a=texture2D(tDiffuse,u).rgb;
    vec3 b=(texture2D(tDiffuse,u+vec2(.0,.007)).rgb+texture2D(tDiffuse,u-vec2(.0,.007)).rgb+texture2D(tDiffuse,u+vec2(.005,.0)).rgb)/3.;
    vec3 refl=mix(a,b,.6);
    float f=fres(max(dot(-v,n),0.),.06);
    vec3 base=mix(vec3(.004,.003,.0025), vec3(.72,.60,.45), uIvory);
    vec3 col=base*(1.-f*.7)+refl*mix(.16+f*.95,.12+f*.55,uIvory);
    vec2 q=(p-uFoot.xy)/max(uFoot.z,.01); float d=length(q*vec2(1.,1.25));
    // soft contact shadow, then a golden caustic inside it
    col*=1.-uIvory*.55*exp(-d*d*1.5);
    vec2 w=q*5.; for(int i=0;i<3;i++) w+=.7*sin(w.yx*1.5+uTime*.35+float(i)*1.7);
    float ca=pow(.5+.5*sin(w.x+w.y),4.);
    col+=vec3(1.,.47,.09)*exp(-d*d*2.6)*(.10+ca*.5)*mix(.5,.42,uIvory)*(.3+.7*uGlowI)*step(.05,uFoot.z);
    col+=GOLD*pow(clamp(length(g)*1.5,0.,1.),2.)*.4;
    float fade=1.-smoothstep(3.5,13.,length(vec2(p.x*.6,p.y)));
    gl_FragColor=vec4(col,fade*uAlpha);
  }`;
