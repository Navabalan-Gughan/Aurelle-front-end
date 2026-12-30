/* Ray-traced crystal: each pixel refracts through glass, air, serum and pipette.
   STEPS, AA and BOUNCES are supplied as defines by the material. */
import { common, bottleSDF } from "./common";

export const bottle = common + bottleSDF + /* glsl */ `
  varying vec3 vP, vCam, vN;
  uniform mat4 modelMatrix;
  uniform float uTip, uLevel, uSlosh, uLit, uWordA;
  uniform vec4 uWordRect;   // x, y, half width, half height
  uniform float uWordZ;
  uniform sampler2D uLabel, uWord;

  vec3 toW(vec3 d){ return normalize(mat3(modelMatrix)*d); }
  // what a ray sees when it leaves the bottle, the giant wordmark included
  vec3 outside(vec3 p, vec3 d){
    vec3 wd=toW(d), c=studio(wd,0.);
    if(uWordA>.001 && wd.z<-.05){
      vec3 wp=(modelMatrix*vec4(p,1.)).xyz; float t=(uWordZ-wp.z)/wd.z;
      vec2 u=(wp.xy+wd.xy*t-uWordRect.xy)/uWordRect.zw*.5+.5;
      if(t>0. && u.x>0. && u.x<1. && u.y>0. && u.y<1.) c=mix(c,vec3(.80,.66,.46),texture2D(uWord,u).a*uWordA);
    }
    return c;
  }
  float label(vec3 p){
    if(p.z<B.z-.012) return 0.;
    vec2 u=vec2(p.x/1.1+.5,(p.y+.88)/.46);
    if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.;
    return texture2D(uLabel,u).a;
  }
  float sdPip(vec3 p){ vec2 q=vec2(length(p.xz)-.047, uTip-p.y); return length(max(q,0.))+min(max(q.x,q.y),0.); }
  vec3 serum(vec3 p){
    vec3 q=p*4.; float t=uTime*.18;
    q.xy+=.7*sin(q.yz*1.3+t); q.yz+=.6*sin(q.zx*1.7-t*1.3); q.zx+=.5*sin(q.xy*2.1+t*.7);
    float w=.5+.5*sin(q.x+q.y+q.z);
    float low=smoothstep(.45,-.5,p.y);
    return mix(vec3(.42,.12,.008),vec3(1.,.42,.045),w*.55+low*.4)*uLit;
  }
  vec3 trace(vec3 p, vec3 rd){
    vec3 T=vec3(1.), C=vec3(0.); int med=0; bool pip=false;
    p+=rd*.004;
    for(int i=0;i<BOUNCES;i++){
      float t=0.;
      if(med==0){
        float a=0.,b=0.;
        for(int j=0;j<STEPS;j++){ vec3 q=p+rd*t; a=-sdB(q); b=sdC(q); float d=min(a,b); if(d<.0009) break; t+=max(d,.0016); }
        p+=rd*t; T*=exp(-vec3(.17,.13,.15)*t);
        if(b<a){
          vec3 n=nC(p); bool liq=p.y<uLevel;
          vec3 r=refract(rd,n,liq?1.5/1.41:1.5);
          if(dot(r,r)<.01){ rd=reflect(rd,n); p+=n*.004; }
          else { float f=fres(-dot(rd,n),liq?.012:.04);
            C+=T*f*studio(toW(reflect(rd,n)),0.); T*=1.-f; rd=normalize(r); p-=n*.004; med=liq?1:2; }
        } else {
          vec3 n=nB(p); float l=label(p);
          if(l>.0){ C+=T*l*vec3(.26,.17,.08); T*=1.-l; }
          vec3 r=refract(rd,-n,1.5);
          if(dot(r,r)<.01){ rd=reflect(rd,n); p-=n*.004; }
          else { float f=fres(dot(r,n),.04); return C+T*(1.-f)*outside(p,normalize(r)); }
        }
      } else {
        float a=0.,b=1.;
        for(int j=0;j<STEPS;j++){ vec3 q=p+rd*t; a=-sdC(q); b=pip?1.:sdPip(q); float d=min(a,b); if(d<.0009) break; t+=max(d,.0016); }
        float tl=(uLevel-p.y)/rd.y; bool lev=tl>.004 && tl<t; if(lev) t=tl;
        if(med==1){ vec3 k=exp(-SIGMA*t*(1.+uIvory*1.3)); C+=T*serum(p+rd*t*.5)*(1.-exp(-t*1.5)); T*=k; }
        p+=rd*t;
        if(lev){
          vec3 n=normalize(vec3(uSlosh*sin(p.x*9.+uTime*7.)*.35+sin(p.x*22.)*.02,1.,uSlosh*cos(p.z*8.+uTime*6.)*.35));
          vec3 m=rd.y<0.?n:-n; vec3 r=refract(rd,m,med==1?1.41:1./1.41);
          C+=T*fres(abs(dot(rd,m)),.03)*studio(toW(reflect(rd,m)),.02);
          if(dot(r,r)<.01){ rd=reflect(rd,m); p+=m*.004; } else { rd=normalize(r); p-=m*.004; med=3-med; }
        } else if(b<a){
          vec3 n=normalize(vec3(p.x,0.,p.z)); float c=abs(dot(n,rd));
          C+=T*(fres(c,.05)*studio(toW(reflect(rd,n)),.02)+.05*pow(1.-c,3.)*GOLD); T*=mix(.28,.94,pow(c,.6));
          p+=rd*.002; pip=true;
        } else {
          vec3 n=-nC(p); vec3 r=refract(rd,n,med==1?1.41/1.5:1./1.5);
          float f=fres(-dot(rd,n),med==1?.01:.04);
          C+=T*f*studio(toW(reflect(rd,n)),0.)*.6;
          if(dot(r,r)<.01){ rd=reflect(rd,n); p+=n*.004; } else { T*=1.-f; rd=normalize(r); p-=n*.004; med=0; }
        }
      }
      if(max(T.r,T.g)<.01) return C;
    }
    return C+T*studio(toW(rd),.3)*.6;
  }
  void main(){
    vec3 rd=normalize(vP-vCam), n=nB(vP);
    float f=fres(-dot(rd,n),.045);
    // supersample the refraction: thin glass edges alias badly otherwise
    vec3 dx=dFdx(vP), dy=dFdy(vP), col=vec3(0.);
    for(int k=0;k<AA;k++){
      float a=float(k)*2.39996+.6, m=AA>1?.36:0.; vec3 p=vP+dx*cos(a)*m+dy*sin(a)*m; 
      vec3 q=p-vP; p=vP+q-n*max(dot(q,n),0.);
      col+=min(trace(p,normalize(refract(normalize(p-vCam),nB(p),1./1.5))),vec3(5.));
    }
    col/=float(AA); float pk=max(col.r,max(col.g,col.b));
    vec3 roll=col/(1.+max(pk-.55,0.)*1.05)*mix(vec3(1.),vec3(1.12,.92,.66),smoothstep(.5,2.,pk)*(1.-uIvory)); // roll highlights off into warm gold
    col=mix(roll,col,uIvory)*(1.-f);
    col+=f*studio(toW(reflect(rd,n)),0.)*mix(.42,1.,smoothstep(.06,.4,f));
    float l=label(vP);
    if(l>.0){
      vec3 rn=normalize(n+vec3(.35*sin(vP.x*3.),.25,0.));
      vec3 foil=GOLD*(.40+studio(toW(reflect(rd,rn)),.45)*.55); foil=mix(foil,vec3(.16,.10,.05),uIvory*.75);
      col=mix(col,foil,l);
    }
    gl_FragColor=vec4(col,1.);
  }`;
