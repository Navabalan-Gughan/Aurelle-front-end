/* Every material is lit by one analytic photo studio, studio(dir, roughness).
   Changing a light changes the glass, the metal, the liquid and the floor together. */

export const common = /* glsl */ `
  precision highp float;
  uniform float uTime, uNarrow, uIvory, uKey, uRim, uGlowI, uSweep, uExpose;
  uniform vec3 uGlow;
  #define PI 3.14159265

  float band(float a, float c, float w, float s){
    return smoothstep(c-w-s, c-w+s, a) * (1. - smoothstep(c+w-s, c+w+s, a));
  }
  // Softboxes placed around the product. az = 0 is straight behind it.
  vec3 studioBg(float az, float el){
    vec3 dark = vec3(.0065,.0052,.0044) + vec3(.03,.022,.015)*smoothstep(-.6,1.4,el);
    vec3 pale = mix(vec3(.50,.39,.27), vec3(.98,.83,.64), smoothstep(-1.1,.5,el));
    vec3 c = mix(dark, pale, uIvory);
    // glow behind the bottle: the light that makes the serum burn
    float q = az*az*uNarrow + (el-.02)*(el-.02)*1.5*uNarrow;
    c += uGlow*uGlowI*(exp(-q*26.)*.17 + exp(-q*7.)*.028)*(1.-uIvory*.75);
    return c;
  }
  vec3 studio(vec3 d, float r){
    float az = atan(d.x, -d.z), el = asin(clamp(d.y, -1., 1.));
    float s = .025 + r*.7;
    vec3 c = studioBg(az, el);
    float n = 1. - uIvory*.62;
    // key strip, right
    c += vec3(1.,.93,.82)*7.5*uKey*n * band(az,1.72+uSweep,.15,s)*band(el,.18,.85,s+.06) * (.15/(.15+s*.6));
    // rim strip, left, gold
    c += vec3(1.,.72,.38)*7.*uRim*n * band(az,-1.5+uSweep,.06,s)*band(el,.1,.95,s+.06) * (.06/(.06+s*.45));
    // edge lights just out of frame behind
    c += vec3(1.,.66,.3)*2.6*uRim*n * (band(az,.78,.05,s)+band(az,-.72,.09,s))*band(el,.1,.7,s+.1) * (.08/(.08+s*.5));
    // large front fill, very dim
    c += vec3(1.,.9,.78)*.32*uKey*n * band(az,-2.55,.3,s+.12)*band(el,.45,.42,s+.1);
    // overhead bank
    c += vec3(1.,.9,.76)*2.4*uKey*n * band(el,1.22,.2,s+.05);
    // black flags so that glass keeps its edges when the studio is bright
    c *= 1. - uIvory*.86*(band(az,1.12,.2,s+.05)+band(az,-1.12,.2,s+.05));
    return c;
  }
  float fres(float c, float f0){ return f0 + (1.-f0)*pow(clamp(1.-c,0.,1.),5.); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
  }
  const vec3 SIGMA = vec3(.14,1.12,4.4);   // how the serum absorbs light, per unit
  const vec3 GOLD  = vec3(1.,.77,.49);
  `;

export const bottleSDF = /* glsl */ `
  const vec3 B = vec3(.66,.95,.46);
  const float R = .13;
  const float C0 = -.10, CR1 = .375, CR2 = .115, CH = .88;
  float sdB(vec3 p){ vec3 q=abs(p)-(B-R); return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-R; }
  vec3 nB(vec3 p){ vec3 q=max(abs(p)-(B-R),0.); return normalize(q*sign(p)+1e-6); }
  // the chamber is a round cone: a single hanging drop
  float sdC(vec3 p){
    p.y -= C0; float b=(CR1-CR2)/CH, a=sqrt(1.-b*b);
    vec2 q=vec2(length(p.xz),p.y); float k=dot(q,vec2(-b,a));
    if(k<0.) return length(q)-CR1;
    if(k>a*CH) return length(q-vec2(0.,CH))-CR2;
    return dot(q,vec2(a,b))-CR1;
  }
  vec3 nC(vec3 p){ vec2 e=vec2(.0015,0.); return normalize(vec3(
    sdC(p+e.xyy)-sdC(p-e.xyy), sdC(p+e.yxy)-sdC(p-e.yxy), sdC(p+e.yyx)-sdC(p-e.yyx))); }
  `;
