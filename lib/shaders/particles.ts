/* Particles hold four formations and flow between them. */

export const partVert = /* glsl */ `
  uniform float uTime, uPix, uAmt; uniform vec4 uW; uniform float uDrift;
  attribute vec3 aB, aC, aD; attribute float aS; attribute vec3 aOrb;
  varying vec3 vC; varying float vA;
  mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
  void main(){
    float t=uTime*uDrift;
    vec3 a=position; a.xy=rot(t*.06)*a.xy; a*=1.+.035*sin(t*.9+aS*30.);
    vec3 b=aB; b.xz=rot(t*.22)*b.xz; b.y=mod(b.y+t*.07+2.6,5.2)-2.6;
    vec3 c=aC; c.xz=rot(t*.10+c.y*.12)*c.xz; c.y+=.09*sin(t*.6+aS*40.);
    float an=aOrb.y+t*(.28+aOrb.x*.06); vec3 d=vec3(cos(an)*aOrb.z,aD.y,sin(an)*aOrb.z);
    float tl=(aOrb.x-1.)*.55+.22; d.yz=rot(tl)*d.yz; d.xy=rot(tl*.8)*d.xy; d+=aD*vec3(1.,0.,1.);
    float sum=max(uW.x+uW.y+uW.z+uW.w,.001);
    vec3 p=(a*uW.x+b*uW.y+c*uW.z+d*uW.w)/sum;
    float mx=max(max(uW.x,uW.y),max(uW.z,uW.w))/sum; // particles scatter while they travel
    float fly=1.-mx; p+=fly*1.7*vec3(sin(aS*91.+t),cos(aS*57.+t*.8),sin(aS*33.));
    vec3 oc=aOrb.x<.5?vec3(1.,.42,.06):aOrb.x<1.5?vec3(.85,.90,.95):vec3(.66,.70,.24);
    float hot=smoothstep(1.5,.1,length(position.xy));
    vC=(mix(vec3(1.,.27,.02),vec3(1.,.62,.14),hot)*uW.x+vec3(.72,.86,.98)*.8*uW.y+mix(vec3(.80,.62,.20),vec3(.50,.62,.18),fract(aS*9.))*uW.z+oc*uW.w)/sum;
    vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
    float tw=.55+.45*sin(t*1.6+aS*80.);
    vA=uAmt*tw*(.35+.65*fract(aS*17.)); 
    gl_PointSize=uPix*(1.+3.2*pow(fract(aS*23.),7.))*(1.+fly)*19./-mv.z;
  }`;

export const part = /* glsl */ `
  precision highp float; varying vec3 vC; varying float vA;
  void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.5)-.011; if(a<0.) discard; gl_FragColor=vec4(vC*a*vA*3.2,1.); }`;
