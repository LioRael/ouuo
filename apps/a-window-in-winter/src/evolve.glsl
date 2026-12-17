in vec2 uv;
uniform sampler2D previous;
uniform float ticks;
void main(){
  vec4 state=texture(previous,uv);
  color=max(vec4(0.),state-vec4(ticks,ticks,ticks*2.,255.)/255.);
}
