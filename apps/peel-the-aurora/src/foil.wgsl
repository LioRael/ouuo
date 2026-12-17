import { PI, rot, axis, sd, hash, noise, fb, bell, radius, lifted, across } from "./common.wgsl";
@group(0) @binding(0) var<uniform> view: vec4f; // width, height, projected foil side, seconds
@group(0) @binding(1) var<uniform> motion: vec4f; // pull, twist, cursor
struct Film {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
  @location(1) bend:vec3f,
  @location(2) world:vec3f,
}
// Measure distance from the moving contact line in undeformed sheet coordinates.
// A cylindrical middle smoothly joins the adhered sheet and a gently flexing free end.
@vertex fn vertex(@location(0) uv:vec2f)->Film{
  let d=axis(motion.y);
  let l=across(uv,d);
  let r=radius(l,motion.x);
  let travel=max(0.,lifted(l,motion.x)-dot(1.-uv,d));
  let limit=2.87+.12*sin(5.*l+motion.x*4.);
  let a=min(limit,travel/r);
  let free=max(0.,travel-r*limit);
  let k=1.35+.3*sin(l*12.);
  let b=a+k*free;
  let along=r*sin(a)+(sin(b)-sin(a))/k;
  let z=r*(1.-cos(a))+(cos(a)-cos(b))/k;
  let w=uv+d*(along-travel);
  let p=rot(.135)*(w-.5-vec2f(.07,.24)*z)*(1.+.13*z);
  var out:Film;
  out.pos=vec4f(2.*p*vec2f(1,-1)*view.z/view.xy,.68-z,1.);
  out.uv=uv;
  out.world=vec3f(w,z);
  out.bend=vec3f(b,l,travel);
  return out;
}
fn spectrum(h:f32)->vec3f{
  return .52+.48*cos(6.2831853*(h-vec3f(.0,.3333,.6667)));
}
// Hairlines are sampled in material space, so even the narrowest scratches
// stay attached to the same patch while it turns over.
fn scratch(uv:vec2f,a:f32,scale:f32)->f32{
  let g=rot(a)*uv*scale;
  let i=floor(g);
  let n=hash(i);
  let f=rot(6.28*n)*(fract(g)-.5);
  let h=f.y+.17*(hash(i+2.)-.5)+f.x*f.x*(hash(i+7.)-.5)*.64
     +.0035*sin(f.x*24.+n*72.);
  let width=clamp(.77*scale/view.z,.004,.061);
  let thin=bell(h/width)-.36*bell((h+.93*width)/width);
  return thin*(1.-smoothstep(.07,.43,length(f)))*(.29+.71*hash(i+21.));
}
fn rimStrength(uv:vec2f)->f32{
  return exp(sd(uv)*9.);
}
fn metal(x:f32)->vec3f{
  let a=sin(x);
  let dark=vec3f(.184,.19,.212);
  let body=dark+vec3f(.195,.217,.25)*(.64+.36*sin(2.*x))+.106*cos(x+.72);
  let white=vec3f(.88,.89,.93);
  let left=bell((a-.57)*4.2);
  let right=bell((a+.62)*5.3);
  let light=body+white*(.58*left+.71*right+.095*bell((a+.6)*1.75));
  return light+vec3f(.14,.095,.032)*bell((a-.31)*6.7)+vec3f(.022,.098,.185)*bell((a+.37)*7.)
        +.092*bell((a+.88)*19.)+.085*bell((a-.16)*27.);
}
@fragment fn fragment(f:Film,@builtin(front_facing) front:bool)->@location(0) vec4f{
  let uv=f.uv;
  let edge=-sd(uv);
  let a=f.bend.x;
  let l=f.bend.y;
  let t=view.w;
  let pull=motion.x;
  let d=axis(motion.y);
  let shine=dot(motion.zw,vec2f(1.5,.75))+.13*sin(.8*t);
  let pixel=1./view.z;
  let grain=hash(floor(f.pos.xy));
  let hair=scratch(uv,.74,12.)+scratch(uv,-.35,16.)+scratch(uv,.12,32.)+scratch(uv,1.67,21.)+scratch(uv,2.38,27.);
  let fiber=hash(floor((rot(.89)*uv)*vec2f(90,1700)));
  let ripple=noise(uv*3.6+2.47)-.5+.23*(noise(uv*6.5+8.)-.5);
  let soft=fb(uv*9.2+1.7)-.5;
  let crimp=fb((rot(.72)*uv)*vec2f(5.8,34.));
  let wrinkles=.23*(crimp-.5)*(.4+1.1*rimStrength(uv))+.33*soft+.052*(noise(uv*29.)-.5)+.018*(noise(uv*88.)-.5);
  let rim=exp(-edge*72.);
  let field=dot(uv,vec2f(4.68,6.4))+3.26*ripple+wrinkles+.28*shine+.27*pull
           +1.07*sin(6.8*uv.x-3.1*uv.y+1.36*ripple)+.83*rim+.28*sin(uv.x*6.+uv.y*12.+ripple*5.);
  var col=metal(field);
  let foilLight=spectrum(.58+.73*ripple+.31*field+.08*shine);
  col+=.042*(foilLight-.45)+vec3f(.1,.11,.15)*rim;
  let dip=lifted(l,motion.x)-dot(1.-uv,d);
  let shadow=smoothstep(-.25-.23*pull,-.012,dip);
  col*=1.-.71*shadow;
  let shift=shine*.09+motion.y;
  let wave=a+.026*(crimp-.5)+.088*sin(l*6.+pull*2.)+.098*ripple+.12*wrinkles+.10*shift;
  // The back of the curl reflects long studio lights and the colder sky below.
  if(!front){
    let dark=vec3f(.094,.095,.124);
    let band=wave+freeShift(f.bend.z,l);
    col=dark+vec3f(.25,.246,.27)*bell((band-2.52)*3.3)
      +vec3f(.7,.79,.95)*bell((band-1.99)*12.)
      +vec3f(.64,.64,.67)*bell((band-2.42)*6.)
      +vec3f(.42,.315,.23)*bell((band-2.87)*14.)
      +vec3f(.49,.535,.65)*bell((band-3.18)*8.);
    col*=.75+.25*sin(10.*l+2.*pull+1.2*ripple);
    col+=vec3f(.22,.24,.27)*bell((band-2.05)*4.);
    let k=(band-2.52+.17*sin(4.*l+.7)+.45*motion.y);
    let diffract=bell(k*4.65)*(.19+.81*bell((l-.03)*3.7));
    let spectral=spectrum(k*1.91+.45+.10*sin(l*6.+pull*3.)+shift);
    col=mix(col,vec3f(.12)+spectral*1.04,diffract*smoothstep(.0,.26,pull));
    col+=vec3f(.74,.74,.77)*bell((k+.075)*20.)*diffract*max(pull,0.);
    col+=vec3f(.07,.12,.16)*bell((band-1.74)*16.);
    col+=.094*soft+.12*bell((band-2.95)*6.);
    col+=vec3f(.83,.85,.96)*bell((band-2.93+.18*sin(6.*l+.32))*14.)*(.7-.42*sin(7.*l));
    col+=vec3f(.59,.61,.72)*bell((band-2.07+.04*cos(9.*l))*21.)*bell(l*4.+.7);
    col+=vec3f(.53,.54,.60)*bell((band-2.42+.24*sin(l*4.))*10.)*smoothstep(.06,.44,abs(l));
  }
  let side=dot(uv,vec2f(1.,1.3));
  let edgeHue=spectrum(1.45*side+edge*55.+.21*field+.25*a+shift+.24*(crimp-.5));
  col=mix(col,vec3f(.26)+edgeHue*.91,(.38+.41*bell(sin(side*13.)*1.4))*bell((edge-.005)*191.));
  col+=edgeHue*rim*.18+vec3f(.32)*bell(edge*720.);
  col*=1.-.32*bell((edge-.002)*850.);
  col+=vec3f((grain-.5)*.056+(fiber-.5)*.033)+hair*(.091+.154*grain+.06*sin(field*3.));
  // Die-stamped compass rose, with eight alternating polished facets.
  let star=(uv-vec2f(.106,.106))*vec2f(1.,.87);
  let theta=atan2(star.y,star.x);
  let wedge=round(theta/(PI/4.));
  let v=rot(-wedge*PI/4.)*star;
  let tip=mix(.039,.067,.5+.5*cos(wedge*PI));
  let dist=(v.x+abs(v.y)*(tip-.006)/.006)*(.006/tip)-.006;
  let face=sin(wedge*2.4+shine+sign(v.y)*1.36)*.39+.49;
  let relief=mix(vec3f(face),spectrum(.14*wedge+shift),.18);
  col=mix(col,relief,1.-smoothstep(-pixel*.52,pixel*.52,dist));
  col+=vec3f(.48)*bell((dist-.0005)/pixel*1.75)+vec3f(.28)*bell(length(star)*121.);
  if(edge<0.){discard;}
  return vec4f(col,1.);
}
fn freeShift(distance:f32,l:f32)->f32{
  return max(0.,distance-2.9*radius(l,motion.x))*(1.5+.8*sin(l*7.));
}
