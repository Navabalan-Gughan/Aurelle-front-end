/* Separable blur with a bright-pass cut, used for bloom. */

export const blur = /* glsl */ `
  precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform vec2 uD; uniform float uCut;
  void main(){ vec3 c=vec3(0.); float w=0.;
    for(int i=-4;i<=4;i++){ float f=float(i), k=exp(-f*f*.16); vec3 s=min(texture2D(uT,vUv+uD*f).rgb,vec3(9.)); c+=max(s-uCut,0.)*k; w+=k; }
    gl_FragColor=vec4(c/w,1.); }`;
