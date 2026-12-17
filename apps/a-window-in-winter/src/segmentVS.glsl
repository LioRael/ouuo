#version 300 es
layout(location=0) in vec4 ends;
layout(location=1) in vec4 sizes;
uniform vec2 resolution;
out vec2 pos;
flat out vec4 points;
flat out vec4 data;
void main(){
  vec2 corner=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
  float pad=max(sizes.x,sizes.y)*1.24+2.;
  pos=mix(min(ends.xy,ends.zw)-pad,max(ends.xy,ends.zw)+pad,corner);
  gl_Position=vec4(pos/resolution*2.-1.,0.,1.);
  points=ends;data=sizes;
}
