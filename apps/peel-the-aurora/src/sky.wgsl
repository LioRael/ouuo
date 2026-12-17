import { PI, rot, axis, sd, hash, noise, fb, bell, radius, lifted, across } from "./common.wgsl";
@group(0) @binding(0) var<uniform> view: vec4f; // width, height, projected foil side, seconds
@group(0) @binding(1) var<uniform> motion: vec4f; // pull, twist, cursor
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  let q=array<vec2f,3>(vec2f(-1,-1),vec2f(-1,3),vec2f(3,-1));
  return vec4f(q[i],.88,1.);
}
fn stars(p:vec2f,scale:f32,seed:f32)->vec3f{
  let g=p*scale+seed;
  let cell=floor(g);
  let value=hash(cell);
  let offset=fract(g)-.15-.7*vec2f(hash(cell-32.),hash(cell+72.));
  let r=length(offset);
  let size=max(.011,scale/view.z*.55);
  let core=bell(r/size);
  let glow=bell(r/(size*4.));
  let spike=bell(offset.x/size*2.)*bell(offset.y*5.)+bell(offset.y/size*2.)*bell(offset.x*5.);
  let luminosity=pow(value,8.)*(.89+.11*sin(view.w*1.6+cell.x));
  let spark=smoothstep(.982,1.,value)*(1.-smoothstep(17.,60.,scale));
  return mix(vec3f(.46,.6,1.),vec3f(1.,.91,.84),hash(cell+4.))*
    (luminosity*(core+.155*glow)+spark*(core+.61*glow+.53*spike));
}
// Integrate thin folded curtains at several depths. Higher-altitude emissions
// trail the bright filaments and drift at a different speed from the stars.
fn curtain(p:vec2f,t:f32,layer:f32)->vec3f{
  var light=vec3f(0.);
  let q=p.x+(.215+.075*sin(6.*p.x+t*.43))*(p.y-.7);
  for(var i=0;i<20;i++){
    let z=f32(i)/19.;
    let x=q+(z-.5)*.027+layer*.062;
    let u=x+.027*sin(x*15.+t*.65)+.008*sin(x*32.-.44*t);
    let y=.788-layer*.139-.69*(x-.66)
       +.113*sin(x*8.5+2.37+.49*t)+.055*sin(21.*u-t*.48)+.024*sin(32.*x+t*.8)+.012*sin(53.*u)
       +.016*noise(vec2f(u*34.,t*.63))+.043*(z-.5);
    let h=y-p.y;
    let rays=.255+.74*noise(vec2f(124.*u+t*.87,z*1.4))+.49*noise(vec2f(427.*u-t,2.*z));
    let lum=smoothstep(-.006,.017,h)*exp(-max(h,0.)*10.7)*rays*rays;
    let fade=sin(z*PI);
    let cold=mix(vec3f(.19,1.,.43),vec3f(.044,.57,.81),smoothstep(.015,.168,h));
    let high=mix(vec3f(.72,.29,1.),vec3f(.27,.062,.67),smoothstep(.0,.158,h));
    light+=mix(cold,high,layer)*(.125*lum+.008*bell(h*7.7))*fade;
  }
  return light;
}
@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
  let p=rot(-.135)*((pos.xy-.5*view.xy)/view.z)+.5;
  let edge=sd(p);
  let grain=hash(floor(pos.xy))-.5;
  let l=across(p,axis(motion.y));
  let gap=lifted(l,motion.x)-dot(1.-p,axis(motion.y))-.81*radius(l,motion.x);
  let pull=motion.x;
  let t=view.w*.32;
  let px=1./view.z;
  if(edge>0.){
    let shadow=exp(-max(0.,sd(p-vec2f(.004,.017)))*31.);
    let field=bell(length(p-.46)*1.14);
    let grain2=noise(pos.xy*.36)-.5;
    let bg=vec3f(.024,.025,.03)+field*vec3f(.035,.035,.04)+.026*grain+.02*grain2;
    return vec4f(bg*(1.-.91*shadow),1.);
  }
  let parallax=vec2f(.011*pull,-.013*pull)+motion.zw*.023;
  let q=p+parallax;
  let fog=fb(q*5.+t*.02);
  var col=vec3f(.009,.017,.063)+vec3f(.06,.047,.22)*fog*fog;
  col+=vec3f(.1,.049,.23)*bell((q.y-.63*q.x-.21+.27*(fog-.5))*7.)*fog;
  col+=stars(p+parallax*.14,175.,4.)*.39+stars(p+parallax*.47,76.,18.)*.92+stars(q,27.,14.);
  col+=curtain(q,t,0.)+curtain(p+parallax*.68,t,1.)*.92;
  let haze=bell((p.y-.75+.53*(p.x-.66)+.21*(fog-.5))*9.);
  col+=vec3f(.037,.078,.13)*haze+.024*grain;
  col+=vec3f(.109,.054,.205)*bell((q.x-.86)*9.)*bell((q.y-.87)*14.)*fog;
  // The near curtain sweeps around a small fold, revealing fainter rays
  // while the main arc is still behind the foil.
  let a=p+parallax*1.58;
  let x=a.x+.13*(a.y-.92)+.029*sin(1.61*t);
  let z=x-.819;
  let crest=.917+.054*sin(21.*z-.4)+.016*sin(42.*z+t)+.014*noise(vec2f(x*49.,t));
  let h=crest-a.y;
  let w=bell((z-.024)*6.4);
  let ray=.41+.73*noise(vec2f(123.*x+2.*t,.8*t))+.4*noise(vec2f(308.*x,.4*t));
  let veil=bell(h*8.)*.16+smoothstep(-.012,.019,h)*exp(-max(h,0.)*21.)*ray;
  col+=mix(vec3f(.075,.91,.62),vec3f(.02,.24,.61),smoothstep(.009,.081,h))*w*veil*.67;
  col=mix(vec3f(.018,.019,.027)+.008*grain,col,smoothstep(.014,.14,pull));
  col*=.28+.72*smoothstep(-.016,.079,gap);
  col*=.38+.62*smoothstep(.0,.032,-edge);
  let rim=vec3f(.6,.68,.83)*(.7+.32*sin((p.x+p.y)*36.));
  col=mix(col,rim,1.-smoothstep(.00055,.001+px,-edge));
  return vec4f(col,1.);
}
