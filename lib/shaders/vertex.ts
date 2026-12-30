/* Vertex stages shared by several materials. */

export const localVert = /* glsl */ `
  varying vec3 vP, vCam, vN;
  void main(){
    vP = position; vN = normal;
    vCam = (inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

export const worldVert = /* glsl */ `
  varying vec3 vW, vN, vP; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vP=position; vUv=uv;
    vN = normalize(mat3(modelMatrix)*normal);
    gl_Position = projectionMatrix*viewMatrix*w;
  }`;

export const quadVert = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
