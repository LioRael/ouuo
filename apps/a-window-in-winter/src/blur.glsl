in vec2 uv;
uniform sampler2D source;
uniform vec2 axis;
void main(){
  vec4 total=vec4(0.);
  for(int i=-24;i<=24;i++){
    float n=float(i);
    vec3 c=texture(source,uv+n*axis).rgb;
    if(axis.x>0.) c=min(vec3(1.6),c*(1.+smoothstep(.41,.95,c.r)*.65));
    total+=vec4(c,1.)*exp(-n*n/156.);
  }
  color=total/total.a;
}
