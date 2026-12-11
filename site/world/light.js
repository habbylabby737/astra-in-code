// All colors in this scene are chosen in display space. The only texture source is
// a periodic noise field. One pass draws the view from beneath the tide line.
import * as T from './three.js';

export function random(seed = 639) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function texture() {
  const a = new Uint8Array(256 * 256 * 4),
    rnd = random();
  for (let i = 0; i < a.length; i++) a[i] = rnd() * 256;
  let t = new T.DataTexture(a, 256, 256);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export const common = `
uniform float tick, chord, chime, timeOfDay;
uniform vec3 sun, tint, accent, gift;
uniform sampler2D noiseMap,topography;
float ground(vec2 p){
 vec2 q=(p+vec2(72.,88.))/144.;
 vec2 cell=abs(q-.5);
 return texture2D(topography,q).r*25.5*(1.-smoothstep(.48,.5,max(cell.x,cell.y)));
}
varying vec3 pos;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float noise2(vec2 p){
 vec2 f=fract(p); f=f*f*(3.-2.*f);
 return texture2D(noiseMap,(floor(p)+f+.5)/256.).r;
}
const mat2 rot=mat2(.86,.51,-.51,.86);
float hills(vec2 p){
 float v=noise2(p)*.5;
 p=rot*p*2.07; v+=.25*noise2(p);
 p=rot*p*2.09; v+=.125*noise2(p);
 p=rot*p*2.17; v+=.063*noise2(p);
 p=rot*p*2.23; v+=.031*noise2(p);
 return v;
}
float stars(vec2 u,float scale,float power) {
 vec2 s=u*scale,id=floor(s);
 vec3 r=texture2D(noiseMap,(id+.5)/256.).rgb;
 vec2 q=fract(s)-r.xy;
 float f=.014+.095*pow(r.z,15.);
 return pow(r.z,power)*(.65+.35*sin(tick*1.35+r.x*343.1))*exp(-dot(q,q)/(f*f));
}
vec3 haze(vec3 rgb,vec3 p){
 vec3 d=p-cameraPosition;
 float dist=length(d);
 float lit=pow(max(0.,dot(normalize(d),sun)),10.);
 vec3 fog=mix(vec3(.258,.269,.493),vec3(.983,.473,.354),lit);
 fog=mix(fog,vec3(.071,.121,.271)+.103*tint+lit*vec3(.12,.068,.043),timeOfDay);
 float amount=1.-exp(-dist*(.008+.016*exp(-max(p.y,0.)*.083)));
 amount+=.25*(1.-exp(-dist*.038))*exp(-abs(p.y-.4)*.38);
 // Inversion layers catch the sun in the valleys. Between the layers,
 // silhouettes at successively greater distances read through the haze.
 float mist=noise2(p.xz*.106+vec2(.031*tick,.022*p.y));
 float layer=exp(-.28*abs(p.y-1.25-1.92*mist));
 amount+=(.063+.116*mist)*layer*smoothstep(8.,39.,dist);
 amount+=.18*smoothstep(41.,177.,dist);
 amount-=.11*smoothstep(53.,108.,dist)*smoothstep(.1,22.,p.y);
 fog+=vec3(.232,.137,.112)*(1.-.73*timeOfDay)*layer*mist;
 return mix(rgb,fog,min(amount,.965));
}
`;
export const sky =
  common +
  `
const float PI=3.14159265;
vec3 space(vec3 d,float longitude){
 float h=max(.001,d.y),mu=max(0.,dot(sun,d)),l=length(d-sun);
 vec2 u=d.xy/(abs(d.z)+.19);
 vec2 lat=vec2(longitude,asin(d.y));
 float light=pow(mu,3.1);
 vec3 night=mix(vec3(.018,.037,.114),vec3(.08,.187,.345),exp(-3.3*h));
 vec3 sky=mix(night,vec3(.30,.227,.50),exp(-2.95*h));
 sky=mix(sky,vec3(.792,.374,.469),exp(-6.8*h));
 sky=mix(sky,vec3(.98,.571,.321),exp(-h*15.));
 sky+=light*(vec3(.571,.185,.074)*exp(-h*4.9)+vec3(.33,.188,.264)*exp(-h*9.3));
 sky=mix(sky,night*.7+light*(.08+h*.10)*tint+vec3(.05,.11,.15)*exp(-h*9.),timeOfDay);
 // Streaks of dust and knots of white stars in galactic latitude.
 float latDust=d.y+.38*d.x-.64;
 vec2 dust=vec2(lat.x*2.2,latDust*11.);
 float m=hills(dust);
 float corona=exp(-4.5*abs(latDust+.16*(m-.5)))*smoothstep(.12,.52,h);
 float bright=corona*pow(max(0.,m*.9+.28*hills(dust*5.)),3.);
 sky+=mix(vec3(.175,.48,.67),tint,.3)*bright;
 sky+=vec3(.47,.247,.17)*pow(hills(dust*12.),4.)*corona;
 sky+=vec3(.82,.88,1.)*(smoothstep(.18-.12*timeOfDay,.46,h)+corona)*
  (stars(lat,75.,6.)+stars(lat,132.,4.)*.56+stars(lat,21.,13.)*1.3);
 // Broad elliptical orbit with a resolved planet, Rayleigh limb and terminator.
 vec3 centre=normalize(vec3(-.199,.443,-1.));
 vec3 east=normalize(cross(centre,vec3(0,1,0))),north=cross(east,centre);
 vec2 p=vec2(dot(east,d),dot(north,d));
 mat2 spin=mat2(.929,-.37,.37,.929);
 vec2 r=spin*p;
 float radius=.216, edge=length(p)/radius;
 float rr=length(vec2(r.x,5.62*r.y));
 float behind=dot(centre,d);
 if(behind>.48){
  float rim=exp(-max(edge-1.,0.)*17.);
  sky+=rim*vec3(.24,.23,.34)*(.52+.47*dot(normalize(p+.00001),vec2(.46,-.87)));
  if(edge<1.){
    vec3 n=vec3(p/radius,sqrt(1.-edge*edge));
    float day=dot(n,normalize(vec3(.48,-.98,-.67)));
    float ray=pow(1.-n.z,2.5);
    vec2 land=vec2(r.x, r.y+sin(11.*r.x-.35)*.012+n.z*.028)*vec2(23.,80.);
    float terrain=hills(land+vec2(.026*tick,0.));
    terrain+=.521*hills(land*vec2(1.7,4.)+terrain+vec2(.036*tick,0.));
    terrain+=.21*hills(land*vec2(6.,19.)+terrain);
    vec3 pc=vec3(.029,.056,.135)+(.044+.105*n.y)*terrain*vec3(.32,.59,1.);
    pc+=vec3(.27,.28,.57)*ray+vec3(.056,.13,.236)*pow(sat(1.-n.y),2.);
    pc+=mix(vec3(.43,.09,.085),vec3(1.02,.963,.63),sat(.68*terrain+.18*n.x))*
       (pow(sat(day*1.35),.54)*(.55+.64*terrain)+pow(sat(day+.34),5.)*.56);
    pc+=ray*vec3(.93,.76,.46)*sat(day+.45);
    pc+=vec3(.83,.87,.98)*exp(-abs(1.-edge)*185.);
    pc=mix(pc,vec3(.22,.19,.35),.06+.19*exp(-h*5.));
    sky=mix(sky,pc,smoothstep(1.,1.004,2.-edge));
  }
  if(rr>.302&&rr<.635&&(edge>1.||r.y<0.)){
    float rings=.35+.45*noise2(vec2(1172.*rr,9.3))+.24*sin(490.*rr);
    float width=smoothstep(.302,.34,rr)*(1.-smoothstep(.51,.64,rr))*(1.-.95*exp(-sq((rr-.438)/.009)));
    sky=mix(sky,vec3(1.,.78,.53),.66*width*rings);
    sky+=vec3(.37,.267,.165)*(exp(-abs(rr-.573)*520.)+exp(-abs(rr-.348)*440.));
  }
 }
 vec3 moonDir=normalize(vec3(.505,.33,-1.));
 float mr=length(d-moonDir);
 sky+=vec3(.89,.626,.51)*(.18*exp(-43.*mr)+.55*(1.-smoothstep(.035,.036,mr)));
 // Cloud banks are folded across a spherical horizon. A separate field maps
 // light against the edge, preserving fine edges without a volume ray march.
 vec2 uv=vec2(lat.x*4.65, h*8.7);
 uv.x+=.010*tick;
 float veil=hills(uv*vec2(.75,1.9)+vec2(3.,.45));
 vec2 q=uv+.54*veil;
 float field=hills(q+4.32);
 field+=.15*hills(q*5.3-vec2(.014*tick,0.));
 float density=field-.373-.16*smoothstep(.18,.51,h)-.20*smoothstep(.5,.8,h)-.085*light;
 float lightEdge=noise2(q*5.+.4);
 float hazeCloud=smoothstep(-.064,.26,density)*smoothstep(.00,.073,h);
 if(behind>.48)hazeCloud*=.55+.45*smoothstep(.72,1.35,edge);
 vec3 dark=mix(vec3(.069,.087,.223),vec3(.37,.184,.331),light);
 vec3 coral=mix(vec3(.611,.356,.574),vec3(1.,.58,.345),light);
 vec3 cloud=mix(coral,dark,sat(density*4.15+lightEdge*.1));
 cloud+=mix(vec3(.35,.24,.39),vec3(.5,.43,.28),light)*exp(-abs(density-.04)*12.)*(.42+.6*lightEdge);
 cloud+=vec3(.096,.049,.063)*hills(q*16.);
 cloud=mix(cloud,cloud*vec3(.19,.34,.51)+tint*.048,timeOfDay);
 sky=mix(sky,cloud,hazeCloud);
 // A thin band of nacreous cirrus.
 float s=hills(vec2(uv.x*.7+tick*.003,uv.y*5.+veil*2.1));
 sky+=vec3(.19,.132,.127)*max(0.,s-.43)*2.2*exp(-abs(h-.25)*3.);
 vec3 shine=vec3(1.,.607,.224)*(exp(-l*13.5)*.45+exp(-l*42.)*1.33);
 sky+=shine*(1.-.91*timeOfDay);
 sky+=vec3(1.,.95,.62)*smoothstep(.022,.0194,l);
 sky+=vec3(.61,.32,.135)*exp(-abs(d.y-sun.y)*235.)*exp(-l*6.7);
 return sky;
}
void main(){
 vec3 d=normalize(pos-cameraPosition);
 float a=atan(d.x,-d.z);
 vec3 color=space(d,a);
 if(a < -2.42)color=mix(color,space(d,a+6.283185307),1.-smoothstep(-3.14159,-2.42,a));
 // Curtains of auroral light cast by the visitors' constellation.
 if(timeOfDay>.001){
   float w=d.y-.48-.13*sin(4.*d.x+.22*tick)-.067*sin(5.*d.z-.28*tick);
   vec2 uv=d.xz/(.47+abs(d.y))+.01*tick;
   float aurora=exp(-abs(w)*6.)*(.34+noise2(uv*22.))*.42;
   aurora*=.36+.64*noise2(uv*vec2(107.,31.));
   color+=mix(accent,tint,smoothstep(-.13,.22,w))*aurora*timeOfDay;
 }
 vec3 mist=mix(mix(vec3(.258,.269,.493),vec3(.983,.473,.354),pow(max(0.,dot(d,sun)),10.)),vec3(.071,.121,.271)+.103*tint,timeOfDay);
 color=mix(color,mist,(1.-smoothstep(-.026,.081,d.y))*.74);
 gl_FragColor=vec4(color,1.);
}`;
export const surface =
  common +
  `
uniform sampler2D reflection;
uniform vec2 screen;
uniform vec4 waves[5];
void main(){
 vec3 ray=pos-cameraPosition;
 float dist=length(ray);
 vec3 d=normalize(ray);
 vec2 xy=pos.xz+vec2(tick*.081,0.);
 vec2 u=xy*vec2(1.,3.1);
 // advect two chop fields in opposing directions to prevent swimming
 vec2 s1=texture2D(noiseMap,(u*.85+vec2(tick*.12,tick*.44))/256.).xy-.5;
 vec2 s2=texture2D(noiseMap,(u*2.38+vec2(tick*.43,-tick*.69))/256.).xy-.5;
 vec2 s3=texture2D(noiseMap,(u*5.2+vec2(0.,tick*1.7))/256.).zw-.5;
 vec2 grad=s1+.55*s2+.32*s3;
 float strength=0.;
 for(int i=0;i<5;i++){
   vec4 ripple=waves[i]; float age=tick-ripple.z;
   vec2 offset=pos.xz-ripple.xy; float radius=length(offset);
   float r=radius-age*2.9;
   float k=exp(-sq(r/1.22)-age*.96)*ripple.w;
   grad+=k*normalize(offset+vec2(.0001))*cos(11.*r)*2.6;
   strength+=k*pow(max(0.,cos(11.*r)),4.);
 }
 vec3 N=normalize(vec3(-.061*grad.x,1.,.079*grad.y));
 float facing=abs(dot(d,N));
 float fresnel=.42+.54*pow(1.-sat(facing),4.);
 vec2 mirror=gl_FragCoord.xy/screen;
 mirror.y=1.-mirror.y;
 mirror+=grad*vec2(.018,.046)*(.4+.6*exp(-dist*.034));
 vec3 re=texture2D(reflection,clamp(mirror,.002,.998)).rgb;
 float bank=hills(xy*.156+.031*grad);
 vec3 deep=mix(vec3(.023,.263,.307),vec3(.01,.073,.177),sat(dist*.084));
 deep+=vec3(.014,.164,.187)*smoothstep(.26,.73,bank)*smoothstep(3.,14.,cameraPosition.y);
 deep*=.71+.6*noise2(xy*.77+grad*.7);
 vec3 rgb=mix(deep,re*vec3(.93,.92,.99),fresnel);
 float sheen=dot(reflect(d,N),sun);
 float spec=pow(max(sheen,0.),2250.);
 rgb+=vec3(1.,.663,.271)*spec*(1.42-timeOfDay);
 rgb+=vec3(.018,.052,.085)*pow(1.-sat(facing),4.);
 rgb+=strength*vec3(.19,.9,1.15);
 float airborne=smoothstep(2.,14.,cameraPosition.y);
 rgb=mix(rgb,haze(rgb,pos+vec3(0.,3.,0.)),max(airborne*.54,.91*smoothstep(88.,231.,dist)));
 rgb+=vec3(.93,.62,.28)*(1.-timeOfDay)*airborne*exp(-length(d-sun)*6.);
 if(dist<72.){
   float shelter=ground(pos.xz+vec2(.23,0.))+ground(pos.xz-vec2(.23,0.))+ground(pos.xz+vec2(0.,.23))+ground(pos.xz-vec2(0.,.23));
   float shore=smoothstep(.032,.95,shelter);
   rgb*=1.-.45*shore;
   rgb+=vec3(.13,.29,.33)*shore*smoothstep(.34,.72,bank)*(.4+.6*sin(4.*tick+bank*19.));
 }
 rgb+=.23*accent*exp(-.67*abs(pos.x-1.5*sin(pos.z*.28)))*exp(-dist*.19);
 gl_FragColor=vec4(rgb,1.);
}`;
export const simple = `varying vec3 pos;
void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
