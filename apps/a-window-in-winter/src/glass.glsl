in vec2 uv;
uniform sampler2D street,soft,wide,grain,water;
uniform vec2 size;
uniform float time,scale,ratio;
float sq(float x){return x*x;}
float noise(vec2 p){return texture(grain,p/1024.).a-.5;}
float band(float x,float radius,float blur){
  return 1.-smoothstep(radius-blur,radius+blur,abs(x));
}
// Tiny out-of-focus porch lights. Their positions follow the same panorama as the windows.
float lens(vec2 st,vec2 light,float radius){
  vec2 diff=st-light;
  float d=length(vec2((fract(diff.x+.5)-.5)*ratio,diff.y))/radius;
  return (1.-smoothstep(.75,1.12,d))*(.7+.3*d)+.29*exp(-d*d*.26);
}
vec3 outdoors(vec2 p,float mist,float haze){
  float speed=time*.031+.003*sin(.83*time);
  p.y+=.00085*sin(time*2.24)+.00042*sin(time*4.1)+.0002*sin(time*11.);
  vec2 st=vec2(.42+(p.x+speed)/ratio,p.y);
  vec3 sharp=texture(street,st).rgb;
  vec3 frosted=texture(soft,st).rgb;
  vec3 halo=texture(wide,st).rgb;
  // Dark foreground barrier, travelling faster than the little row of houses.
  float nearX=p.x+speed*4.6;
  float b=.0014+.049*mist*mist;
  float rail=band(p.y-.932,.014,b);
  float upright=band(mod(nearX,.63)-.315,.012,b)*smoothstep(.91-b,.93+b,p.y);
  float albedo=.075+.045*cos(nearX*10.);
  vec3 metal=vec3(.44,.59,.8)*(albedo+.18*band(p.y-.92,.003,b));
  float factor=max(rail,upright)*(1.-mist*.66);
  // A sodium lamp enters the field every few seconds. Centre, scattering and spill.
  vec2 lamp=vec2(mod(p.x+speed*2.9-.44+1.59,3.18)-1.59,p.y-.266);
  float pole=band(lamp.x-.061,.007,b)*smoothstep(-.04-b,-.032+b,lamp.y);
  float arm=band(lamp.y+.036,.004,b)*band(lamp.x-.03,.036,b);
  float stem=band(lamp.x,.004,b)*band(lamp.y+.02,.021,b);
  float hood=band(lamp.x,.031,b)*band(lamp.y+.008,.007,b);
  float silhouette=max(max(arm,stem),max(pole,hood))*(1.-.81*mist);
  vec3 frost=mix(frosted,halo,.34+haze*.21);
  vec3 c=mix(sharp,frost,mist);
  c=mix(c,vec3(.045,.056,.078),silhouette);
  c=mix(c,metal,factor);
  float d=length(lamp);
  float bulb=length(lamp*vec2(1.,mix(3.2,1.06,mist)));
  float rad=.024+.025*mist;
  float light=1.-smoothstep(rad*.60,rad*1.18,bulb);
  float spill=.33*exp(-d*10.)+.36*exp(-sq(d/(.045+.047*mist)));
  vec3 gold=vec3(1.,.623,.265);
  c+=gold*(spill+light*(1.-.62*mist));
  c+=vec3(1.,.93,.73)*light*(.9-.67*mist);
  c+=gold*.15*exp(-sq(lamp.x/.089)-sq((p.y-.86)/.14));
  // Scattering through the thin film, with a little more blue at the top.
  vec3 ice=mix(vec3(.157,.262,.363),vec3(.061,.133,.215),smoothstep(.07,.98,p.y));
  c+=mist*((ice+haze*.118)*.68-c*.105);
  c+=mist*vec3(.24,.071,.014)*max(0.,halo.r-halo.b);
  float lights=lens(st,vec2(.180,.329),.029)+lens(st,vec2(.868,.371),.03)
    +.61*lens(st,vec2(.074,.632),.019)+.45*lens(st,vec2(.367,.642),.026)
    +.53*lens(st,vec2(.556,.635),.023)+.45*lens(st,vec2(.789,.666),.018)
    +.30*lens(st,vec2(.484,.665),.021);
  return c+mist*lights*gold*.505;
}
void main(){
  vec2 v=vec2(uv.x,1.-uv.y),px=v*size;
  float h=max(size.y,size.x/2.42);
  vec2 p=(px-.5*size)/h+vec2(0.,.5);
  vec2 g=px/scale;
  float cloud=noise(g*.003)*.52+noise(g*.008)*.34+noise(g*.027)*.19+noise(g*.066)*.105;
  float uneven=noise(g*.17)*.6+noise(g*.43)*.4;
  float film=noise(g*vec2(.57,.009))*.53+noise(g*vec2(.13,.003))*.47;
  vec2 dewUV=g/1024.;
  vec4 dew=texture(grain,dewUV);
  float dust=dew.r-.5;
  vec2 bend=vec2(noise(g*.09),noise(g*.12+200.))*2.4+vec2(uneven,dust)*1.75;
  vec4 w=texture(water,v);
  vec4 stroke=texture(water,v+bend*scale/size);
  float depth=stroke.r+.051*uneven+.024*dust+.09*cloud;
  float trail=max(.48*dew.b,smoothstep(.005,.72,w.b));
  float drag=smoothstep(.31,.91,stroke.g);
  float through=smoothstep(.31,.655,depth);
  float rim=smoothstep(.21,.46,depth)*(1.-smoothstep(.48,.67,depth));
  rim*=.25+.75*smoothstep(.03,.22,length(vec2(dFdx(depth),dFdy(depth)))*scale*2.);
  float mist=clamp(1.-through+drag*(.20+.11*uneven),.009,1.);
  mist*=1.-.76*trail;
  float beads=clamp(mist+rim*1.7+.37*drag,0.,1.);
  float micro=dew.g*beads*clamp(.62+cloud*2.,.24,1.);
  float drop=w.a;
  vec2 e=1./size;
  vec4 a=texture(water,v-vec2(e.x,0.)),b=texture(water,v+vec2(e.x,0.));
  vec4 c=texture(water,v-vec2(0.,e.y)),d=texture(water,v+vec2(0.,e.y));
  vec4 slope=vec4(.76,0.,.77,1.64);
  vec2 normal=vec2(dot(a-b,slope),dot(c-d,slope))*scale;
  vec2 s=vec2(1./1024.,0.);
  normal+=beads*clamp(.80+cloud*2.,.34,1.2)*1.03*vec2(texture(grain,dewUV-s).g-texture(grain,dewUV+s).g,
                         texture(grain,dewUV-s.yx).g-texture(grain,dewUV+s.yx).g);
  vec2 refraction=normal*(.012+.064*drop+.014*micro)+bend*.002*(mist+rim);
  vec3 rgb=outdoors(p+refraction,mist*(1.-.49*drop-.20*micro),cloud);
  float wet=min(1.,drop+micro*.77+trail*.26);
  float glint=max(0.,dot(normal,vec2(-.40,-.916)));
  float base=max(0.,dot(normal,vec2(.31,.94)));
  vec3 reflection=mix(vec3(.68,.81,.99),vec3(1.,.84,.57),smoothstep(.02,.34,rgb.r-rgb.b));
  rgb*=1.-wet*.34-.30*rim-.1*drag;
  rgb+=reflection*(pow(min(1.,glint),3.)*(.43+.48*drop)+base*.175+wet*wet*.103);
  rgb+=reflection*rim*(.105+uneven*.19+dust*.21);
  rgb+=(.045*dust+.027*uneven+.026*film)*mist+.011*dust;
  float edge=dot((v-.5)*vec2(1.,1.15),(v-.5)*vec2(1.,1.15));
  rgb*=1.-.67*edge;
  color=vec4(rgb,1.);
}
