export const PI=3.14159265;
export fn rot(a:f32)->mat2x2f{
  return mat2x2f(cos(a),sin(a),-sin(a),cos(a));
}
export fn axis(twist:f32)->vec2f{
  let a=.78539816+twist;
  return vec2f(cos(a),sin(a));
}
export fn sd(p:vec2f)->f32{
  let q=abs(p-.5)-.444;
  return length(max(q,vec2f(0)))+min(max(q.x,q.y),0.)-.056;
}
export fn hash(p:vec2f)->f32{
  var v=fract(vec3f(p.xyx)*vec3f(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
export fn noise(p:vec2f)->f32{
  let i=floor(p);
  let f=fract(p);
  let u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2f(1,0)),u.x),mix(hash(i+vec2f(0,1)),hash(i+1.),u.x),u.y);
}
export fn fb(p:vec2f)->f32{
  let r=mat2x2f(1.73,1.11,-1.11,1.73);
  let q=r*p+17.;
  let v=r*q;
  return noise(p)*.53+noise(q)*.27+noise(v)*.135+noise(r*v)*.065;
}
export fn bell(t:f32)->f32{return exp(-t*t);}
export fn radius(l:f32,pull:f32)->f32{
  return (.046+.177*pull)*(1.-.54*l*l+.043*sin(l*6.+pull*4.));
}
export fn lifted(l:f32,pull:f32)->f32{
  return .155+.778*pull+.022*l*l+.009*sin(l*7.+pull*5.);
}
export fn across(p:vec2f,d:vec2f)->f32{
  return dot(p-1.,vec2f(-d.y,d.x));
}
