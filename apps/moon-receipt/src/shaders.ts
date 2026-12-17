export const printVertex = `
  attribute vec3 crease;
  varying vec3 c,n,p;
  varying vec2 st;
  void main(){
    c=crease;
    n=normalize(normalMatrix*normal);
    p=position;
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(.034,.36,0.)*position.z,1.);
  }
`
export const printFragment = `
  varying vec3 c,n,p;
  varying vec2 st;
  uniform sampler2D ink,noiseMap;
  uniform float changed,amount;
  float sq(float x){return x*x;}
  void main(){
    vec2 q=st*vec2(1.,2.);
    vec4 grain=texture2D(noiseMap,q*1.45)-.5;
    vec4 fine=texture2D(noiseMap,q*.72)-.5;
    vec4 cloud=texture2D(noiseMap,q*.057)-.5;
    vec4 pulp=texture2D(noiseMap,q*vec2(.23,1.2))-.5;
    vec3 N=normalize(n+vec3(.024*cloud.xy+.035*fine.rg,0.));
    vec3 L=normalize(vec3(-.68,.58,.85));
    float face=dot(N,L);
    float d=abs(c.x);
    float cavity=sqrt(c.y)*(.74*exp(-d*12.)+.26*exp(-d*37.));
    float castShadow=smoothstep(.0,.06,c.x)*exp(-d*8.)*c.y;
    float intensity=(.51+.616*face)*(1.0-.88*cavity-.72*castShadow);
    intensity*=.962+.045*p.y-.044*p.x;
    float bottom=smoothstep(.87,1.,st.y);
    intensity-=.23*bottom*bottom*bottom;
    vec2 sampleInk=texture2D(ink,st+.00029*fine.rg).rg;
    float k=mix(sampleInk.x,sampleInk.y,changed);
    vec3 rgb=vec3(1.,.975,.908)*intensity;
    rgb+=vec3(-.016,.001,.039)*(1.-clamp(intensity,0.,1.));
    rgb*=.033+.967*k;
    rgb+=.043*grain.r+.035*fine.y+.018*pulp.z+.009*cloud.z;
    // A narrow emissive line, occluded outside the pinched section.
    float activeLight=smoothstep(.09,.51,amount)*smoothstep(.21,.85,c.z);
    float px=max(.0006,fwidth(c.x));
    float thin=1.-smoothstep(.00085,.00145+.78*px,d);
    float bounce=.42*exp(-d*88.)+.13*exp(-d*32.);
    vec3 shine=vec3(.59,.82,1.12)*bounce;
    rgb+=activeLight*shine;
    rgb=mix(rgb,vec3(.966,.993,1.),activeLight*thin);
    gl_FragColor=vec4(rgb,1.);
  }
`
// Project the sheet from a grazing area light, using the height channel for penumbra size.
export const shadowVertex = `
 varying float h;
 void main(){
   h=position.z;
   vec2 ground=position.xy+vec2(.84,-.74)*h;
   gl_Position=vec4(ground/vec2(.82,1.32),-h,1.);
 }
`
export const shadowFragment = `
 varying float h;
 void main(){gl_FragColor=vec4(1.,min(1.,h*5.),0.,1.);}
`
export const deskVertex = `
 varying vec2 point;
 void main(){
  point=position.xy;
  gl_Position=vec4(point,0.,1.);
 }
`
export const deskFragment = `
 uniform vec2 view,origin;
 uniform float rotation;
 uniform sampler2D noiseMap,shadowMap;
 varying vec2 point;
 float shadow(vec2 p){
    vec2 uv=p/vec2(1.64,2.64)+.5;
    vec2 broad=textureLod(shadowMap,uv,5.4).rg;
    float height=broad.g/max(.04,broad.r);
    float blur=log2(2.+height*41.);
    float cover=textureLod(shadowMap,uv,blur).r;
    float ao=textureLod(shadowMap,uv-vec2(-.013,.008),5.8).r;
    return .65*cover+.31*ao;
 }
 void main(){
    float s=sin(rotation),co=cos(rotation);
    vec2 p=mat2(co,-s,s,co)*((point-origin)*view);
    vec2 g=gl_FragCoord.xy;
    vec4 tooth=texture2D(noiseMap,g/512.)-.5;
    vec4 grit=texture2D(noiseMap,g/1030.)-.5;
    vec4 soft=texture2D(noiseMap,g/2690.)-.5;
    vec4 stones=texture2D(noiseMap,p*.064)-.5;
    vec4 cloud=texture2D(noiseMap,p*.009)-.5;
    vec2 lum=point*vec2(.96,.84)+vec2(.31,-.33);
    float light=exp(-dot(lum,lum)*.97);
    float fleck=.022*tooth.r+.029*grit.g+.018*soft.b+.009*stones.y+.009*cloud.r;
    float desk=.035+.089*light+fleck*(.55+.8*light);
    float occlusion=shadow(p);
    vec3 color=desk*vec3(.975,.998,1.03)*(1.-.92*occlusion);
    gl_FragColor=vec4(color,1.);
 }
`
