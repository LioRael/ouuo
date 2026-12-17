in vec2 pos;
flat in vec4 points;
flat in vec4 data;
uniform bool removeWater;
void main(){
  vec2 v=points.zw-points.xy;
  float t=clamp(dot(pos-points.xy,v)/max(.0001,dot(v,v)),0.,1.);
  vec2 q=pos-(points.xy+t*v);
  float r=mix(data.x,data.y,t);
  if(data.z<.5){
    float d=length(q)/r;
    if(removeWater){
      color=vec4(0.,0.,1.-smoothstep(.69,.98,d),0.);
      return;
    }
    float ridge=sin(d*49.+data.w)*.5+sin(d*107.)*.28+sin(d*158.)*.22;
    float depth=1.-.36*d*d-.60*smoothstep(.83,1.15,d);
    float lines=(.78+.17*ridge)*smoothstep(.12,.86,d)*(1.-smoothstep(.95,1.12,d));
    color=vec4(max(0.,depth+.036*ridge*d),lines,0.,0.);
  }else if(data.z<1.5){
    color=vec4(0.,0.,(1.-smoothstep(.08,1.1,length(q)/r))*data.w,0.);
  }else{
    q.y/=1.12-.16*q.y/r;
    q.x+=.065*r*sin(2.3*q.y/r+data.x);
    color=vec4(0.,0.,0.,sqrt(max(0.,1.-dot(q,q)/(r*r)))*data.w);
  }
}
