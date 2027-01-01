// Ceramic renderer. Every solid is an instanced rounded box, cylinder or ball with true, undistorted corner radii.
const H = `#version 300 es
precision highp float;precision highp sampler2DShadow;`;
const VS = `${H}
in vec3 c,n;in vec3 m0,m1,m2,m3,hs,col;in vec4 ex; // ex: radius, taper, material, seed
uniform mat4 uVP;uniform float uG;out vec3 w,N,L,C;flat out vec2 K;out float E;
void main(){vec3 p,q=n;if(uG>2.5){p=c*hs;q=n/hs;E=0.;}else if(uG>1.5){p=n*hs;q=n/hs;E=0.;}else{float r=min(ex.x,min(hs.x,min(hs.y,hs.z)));p=c*(hs-r)+n*r;
  float t=p.y/hs.y*.5+.5;p.xz*=mix(1.,ex.y,t);q.y+=(1.-ex.y)*hs.x/(2.*hs.y)*length(n.xz);
  float a=uG<.5?max(abs(n.x),max(abs(n.y),abs(n.z))):max(abs(n.y),length(n.xz));E=smoothstep(.0,.29,1.-a);}
 mat3 M=mat3(m0,m1,m2);w=M*p+m3;N=normalize(M*q);L=uG>2.5?c:vec3(p.x,p.y+hs.y,p.z);C=col;K=ex.zw;gl_Position=uVP*vec4(w,1);}`;
const COM = `
uniform vec3 uCam,uBg,uSun;uniform mat4 uSM;uniform sampler2DShadow uSh;uniform float uNight,uT,uFocus,uRange,uPR,uField;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shade(vec3 p,vec3 n,int N){vec4 s=uSM*vec4(p+n*.1,1);vec3 q=s.xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.495))))return 1.;
 float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.283,v=0.;for(int i=0;i<N;i++){float r=sqrt((float(i)+.5)/float(N))*.0026,t=a+float(i)*2.4;v+=texture(uSh,vec3(q.xy+vec2(cos(t),sin(t))*r,q.z-.0012));}return v/float(N);}
vec3 key(){return mix(vec3(1.82,1.46,1.06),vec3(.24,.32,.66),uNight);}
vec3 haze(vec3 c,float D){return mix(c,uBg,uField*smoothstep(max(60.,uFocus+16.),max(250.,uFocus+190.),D)*.9);}
vec3 done(vec3 c){c=mix(c,vec3(1.)-exp(-c*1.3),.6);c=pow(max(c,0.),vec3(.4545));
 float l=dot(c,vec3(.3,.55,.15));vec3 s=mix(vec3(.10,.035,.055),vec3(.03,.03,.09),uNight);return c*(1.-s*.9)+s+vec3(.018,-.002,-.010)*smoothstep(.25,.8,l)*(1.-uNight);}
float blurAt(float D){return clamp(abs(D-uFocus)/uRange-.16,0.,1.);}`;
const FS = `${H}
in vec3 w,N,L,C;flat in vec2 K;in float E;out vec4 o;${COM}
void main(){vec3 V=uCam-w;float D=length(V);V/=D;vec3 n=normalize(N);float k=K.x,coc=blurAt(D);
 if(k==7.){float s=shade(w,n,8),d=length(w.xz)-uPR;
  if(uField<.5){vec3 c=uBg*mix(.6,1.,s)*(.94+.1*ns(vec3(w.xz*vec2(.5,3.),1.)))*(1.-.35*exp(-max(d,0.)*.6));o=vec4(done(c*1.15),coc);return;}
  float st=ns(vec3(w.x*.22+w.z*.10,w.z*.9-w.x*.35,2.)),fi=ns(vec3(w.x*.9,w.z*4.-w.x*1.5,5.));vec3 c=mix(vec3(.17,.27,.14),vec3(.44,.53,.27),st*.75+fi*.35);
  c*=(uBg*.32+.14)*mix(1.,.6,uNight)+key()*.62*s;o=vec4(done(haze(c,D)),coc);return;}
 vec3 b=pow(C,vec3(2.2));
 if(k>8.5){ // sculpted puppets: 9 crushed paper cloth, 10 clay face, 11 paper hair, 12 clay hand, 13 smooth satin, 14 smooth skin
  if(dot(n,V)<0.)n=-n;float f=k==9.?7.:k==11.?13.:20.,a=k==9.?.5:k==11.?.3:k>12.5?.012:.12;vec3 q=L*f+K.y*17.;if(k==11.)q.y*=.45;float e=.12,z=ns(q);n=normalize(n-a*(vec3(ns(q+vec3(e,0,0)),ns(q+vec3(0,e,0)),ns(q+vec3(0,0,e)))-z)/e*.5);
  if(k==9.){vec3 r=L*3.1+K.y*31.;
#define RG(p) (abs(ns(p)-.5)+.5*abs(ns((p)*2.3+4.)-.5))
   float y0=RG(r);n=normalize(n+.62*(vec3(RG(r+vec3(.07,0,0)),RG(r+vec3(0,.07,0)),RG(r+vec3(0,0,.07)))-y0)/.07*.42);b*=.90+.25*smoothstep(0.,.10,y0);}
  float gr=k>12.5?.52:ns(L*46.+K.y)*.55+ns(L*95.)*.45;b*=k==9.?.82+.2*z+.2*gr:k==11.?.62+.5*ns(L*vec3(9.,4.,9.)+3.)+.22*gr:.86+.27*gr;
  if(k==10.||k==14.){vec3 m=vec3(abs(L.x),L.yz);float bl=exp(-dot(m-vec3(.43,-.24,.6),m-vec3(.43,-.24,.6))*16.)*.55+exp(-dot(m-vec3(0,-.19,.95),m-vec3(0,-.19,.95))*34.)*.75+smoothstep(.76,.86,m.x)*.6;b=mix(b,b*vec3(1.12,.60,.50)+vec3(.02,0,0),min(bl,.8));}
  float nl=dot(n,uSun),s=nl>-.3?shade(w,n,14):0.,wr=k==9.||k==11.?.22:.30;vec3 amb=mix(vec3(.24,.20,.11),uBg*.36+vec3(.16,.18,.22),n.y*.5+.5)*mix(1.,.62,uNight);
  vec3 c=b*(amb*mix(.62,1.,smoothstep(-.1,1.2,w.y))+key()*max((nl+wr)/(1.+wr),0.)*mix(vec3(k==9.?.0:.05,.0,.0),vec3(1.),s)*.80);
  c+=b*key()*(k==11.?.34:.16)*pow(max(dot(-V,uSun)*.5+.5,0.),2.)*pow(1.-max(dot(n,V),0.),2.);
  if(k>12.5){vec3 hv=normalize(V+uSun);float fr=pow(1.-max(dot(n,V),0.),3.);c+=key()*(pow(max(dot(n,hv),0.),k==13.?22.:30.)*.10*s+fr*.10)+b*fr*uBg*.35;}
  o=vec4(done(haze(c,D)),coc);return;}
 // crumple: every cell of paper leans its own way, with a crease where cells meet
 float fq=k==8.?1.1:k==1.?1.2:1.75;vec3 p=L*fq+K.y*23.,ip=floor(p),fp=fract(p),id=ip;float A=9.,B=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 q=vec3(x,y,z),r=q+h3(ip+q)-fp;float e=dot(r,r);if(e<A){B=A;A=e;id=ip+q;}else if(e<B)B=e;}
 vec3 lean=h3(id+7.)-.5;float crease=smoothstep(.13,0.,sqrt(B)-sqrt(A)),fib=ns(vec3(L.x*5.,L.y*26.,L.z*5.)+K.y*9.),amt=k==8.?.10:k==1.?.16:k==3.?.2:.62;
 n=normalize(n+lean*amt);b*=.90+.20*h1(id+3.)*step(.3,amt)+.05;b*=.90+.2*fib;b=mix(b,b*.68,crease*(k==8.?.12:.5));
 if(k==2.){ // built up in torn strips, each with a pale ragged lip
  float yy=L.y*.95+.32*ns(vec3(L.xz*1.5,floor(L.y)*3.+K.y*20.))+.1*ns(L*6.),f=fract(yy),row=floor(yy);b*=.84+.28*h1(vec3(row,K.y*31.,2.));b=mix(b,b*.4+.42,smoothstep(.085,.03,f)*.55);b*=1.-.3*smoothstep(.80,1.,f);}
 if(k==6.){float q=ns(vec3(w.x*.35,w.z*.9+uT*.10,K.y*5.))*5.+.35*ns(w*3.),f=fract(q);b*=.7+.13*floor(q);b=mix(b,vec3(.86,.88,.80),smoothstep(.1,.03,f)*.75);b*=1.-.25*smoothstep(.8,1.,f);}
 b=mix(b,b*.55+vec3(.42,.36,.25),E*(k==8.?.0:.38)*smoothstep(.0,.16,dot(b,vec3(.33)))+E*.05); // raw fibre on every cut edge
 float nl=dot(n,uSun),s=k==5.?1.:nl>-.25?shade(w,n,10):0.,ao=k==5.?1.:mix(.58,1.,smoothstep(-.2,1.8,w.y+max(n.y,0.)*1.1));if(k==5.)coc=0.;
 vec3 amb=mix(vec3(.16,.17,.07),uBg*.34+vec3(.17,.19,.23),n.y*.5+.5)*mix(1.,.62,uNight);
 vec3 c=b*(amb*ao+key()*max(nl*.82+.18,0.)*s*.78);
 c+=b*key()*.16*pow(max(dot(-V,uSun)*.5+.5,0.),3.)*pow(1.-max(dot(n,V),0.),2.); // light through thin paper
 if(k==4.){vec3 R=reflect(-V,n);c=b*(.35+.5*ao)+key()*b*.9*pow(max(dot(R,uSun),0.),9.)*s;}
 if(k==3.)c=mix(c,vec3(1.45,.78,.26)*(.72+.45*fib)*(1.-.35*crease),uNight*.95);
 o=vec4(done(haze(c,D)),coc);}`;
// Folded-paper people, lit by the city's own sun and sky
const PV = `${H}
layout(location=0) in vec3 p;layout(location=1) in vec2 ma;layout(location=2) in vec4 n;layout(location=3) in vec4 c;layout(location=4) in vec4 b;uniform mat4 uVP;uniform mat4x3 uM;out vec3 w,N,L,C,B;out float ao;flat out vec3 K;
void main(){L=p*8.19175;w=uM*vec4(L,1);N=mat3(uM)*n.xyz;C=c.rgb;B=b.xyz;ao=ma.y/255.;K=vec3(ma.x,n.w*127.,b.w*255.);gl_Position=uVP*vec4(w,1);}`;
const PF = `${H}
in vec3 w,N,L,C,B;in float ao;flat in vec3 K;out vec4 o;uniform float uHue;${COM}
void main(){vec3 V=uCam-w;float D=length(V);V/=D;vec3 n=normalize(N);if(dot(n,V)<0.&&!gl_FrontFacing)n=-n;float m=K.x;vec3 q=C;
 if(uHue!=0.&&(m==0.||m==2.||m==9.)){vec3 k=vec3(.57735);q=clamp(q*cos(uHue)+cross(k,q)*sin(uHue)+k*dot(k,q)*(1.-cos(uHue)),0.,1.);}
 vec3 b=pow(q,vec3(2.2));
 if(K.y>3.5&&(K.y<4.5||K.y>5.5)){float u=atan(L.x,L.z)*1.15;vec3 cr=vec3(.93,.87,.74);if(K.y<4.5){vec2 g=vec2(u*3.1,L.y*3.4);g.x+=.5*mod(floor(g.y),2.);b=mix(b,cr,smoothstep(.25,.19,length(fract(g)-.5)));}else if(K.y<6.5){float q=u*3.6,d=max(fwidth(L.x),fwidth(L.z))*4.;b=mix(b,cr,mix(.62*smoothstep(.09+d,.06,abs(fract(q)-.5)),.1,smoothstep(.12,.3,d)));}else if(K.y<7.5){float z=fract(L.y*1.5+.7*abs(fract(u*1.9)-.5));b=mix(b,z<.24?vec3(.88,.62,.20):cr,max(step(z,.24),step(.36,z)*step(z,.46)));}else{vec2 g=vec2(u*2.3,L.y*2.7);g.x+=.5*mod(floor(g.y),2.);g=fract(g)-.5;float r=length(g),a=atan(g.y,g.x);b=mix(b,cr,step(r,.24+.12*cos(a*5.)));b=mix(b,vec3(.80,.12,.06),step(r,.09));}}else if(K.y>4.5)b=mix(b,vec3(.93,.85,.70),step(.5,fract(L.y/.62+.1)));else if(K.y>2.5&&K.y<3.5){vec2 g=vec2(L.z+L.x,L.y)*vec2(7.,9.);b*=.72+.4*mod(floor(g.x)+floor(g.y),2.);}else if(K.y>1.5&&K.y<2.5){vec2 g=step(.5,fract(vec2(L.x+L.z*.8,L.y)*2.4));b*=mix(1.75,.36,g.x*.55+g.y*.45);}else if(K.y>.5&&K.y<1.5){float u=atan(L.x,L.z)*1.15,s=.17;b=mix(vec3(.93,.87,.76),b,.12+.44*(step(.5,fract(u/s*.5))+step(.5,fract(L.y/s*.5))));}
 if(m!=5.&&m!=6.&&m!=7.){vec3 dw=fwidth(B),f=smoothstep(vec3(0.),dw*1.5+.012,B);float e=min(f.x,min(f.y,f.z));b*=.93+.12*h1(vec3(K.z*.37,m,K.z*.11));b*=.92+.10*ns(L*vec3(34.,90.,34.))+.07*ns(L*5.+3.);b=mix(b*1.12+.014,b,mix(e,1.,.25+.75*smoothstep(25.,60.,D)));}
 float nl=dot(n,uSun),s=nl>-.35?shade(w,n,10):0.,wr=m==1.?.34:.24,dif=max((nl+wr)/(1.+wr),0.),A=mix(.2,1.,ao*ao*.55+ao*.45);vec3 kk=mix(key(),vec3(dot(key(),vec3(.333))),.25);
 vec3 amb=mix(vec3(.30,.27,.19),uBg*.42+vec3(.20,.22,.26),n.y*.5+.5)*mix(1.,.72,uNight);vec3 sc=m==1.?mix(vec3(1.05,.45,.34),vec3(1.),smoothstep(0.,.5,dif*s)):vec3(1.);
 vec3 c=(amb+max(dot(n,normalize(vec3(.6,.1,.8))),0.)*.16)*b*A+b*b*(1.-A)*.2*A+b*kk*dif*s*.80*sc*mix(.75,1.,ao);c+=b*kk*.22*pow(max(dot(-V,uSun)*.5+.5,0.),2.)*pow(1.-max(dot(n,V),0.),2.);
 float hv=max(dot(n,normalize(V+uSun)),0.);if(m==4.){vec3 R=reflect(-V,n);c=b*(.45*A+smoothstep(.2,.95,dot(R,uSun))*1.7*s*kk*.6+.25*max(R.y,0.));}else if(m==5.)c=c+smoothstep(.93,.965,dot(reflect(-V,n),uSun))*.5*s;else if(m==6.)c=vec3(1.7);else c+=kk*pow(hv,16.)*(m==3.?.09:.05)*s;
 o=vec4(done(haze(c,D)),blurAt(D));}`;
// Paper grass: one bent, tapering strip per blade
const GV = `${H}
layout(location=0) in vec2 p;layout(location=2) in vec4 g;layout(location=3) in vec4 h;uniform mat4 uVP;uniform float uT,uN;out vec3 w,Q;out float t;
void main(){t=p.y;float a=h.x,gust=sin(g.x*.16+g.z*.12-uT*1.5)*.5+.5,b=h.y*(.55+.55*gust)+sin(uT*2.3+g.x*1.7+g.z)*.06;vec2 d=vec2(cos(a),sin(a)),wd=normalize(vec2(1.,.28)+d*.35);
 float H=g.w*clamp((uN-float(gl_InstanceID))/(uN*.25+1.),0.,1.),y=H*t*(1.-.30*b*t),r=H*b*t*t;w=vec3(g.x,g.y+y,g.z)+vec3(wd.x*r,0,wd.y*r)+vec3(-d.y,0,d.x)*p.x*h.z*(1.-t*t*.96);Q=vec3(h.w,gust,b);gl_Position=uVP*vec4(w,1);}`;
const GF = `${H}
in vec3 w,Q;in float t;out vec4 o;${COM}
void main(){vec3 V=uCam-w;float D=length(V);V/=D;vec3 a=mix(vec3(.22,.36,.18),vec3(.47,.60,.29),Q.x);a=mix(a,vec3(.88,.60,.48),step(.88,Q.x)*.7);float f=.85+.3*ns(vec3(w.xz*2.,w.y*9.));vec3 b=a*f*mix(.30,1.15,t);
 float s=shade(w,vec3(0,1,0),4),thru=pow(max(dot(-V,uSun)*.5+.5,0.),2.);vec3 c=b*((uBg*.3+.12)*mix(1.,.6,uNight)+key()*s*(.42+.35*Q.y*t+.8*thru*t));o=vec4(done(haze(c,D)),blurAt(D));}`;
// Painted backdrop with long dry-brush strokes
const KV = `${H}
layout(location=0) in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.99999,1);}`;
const KF = `${H}
in vec2 q;out vec4 o;uniform vec3 uF,uR,uU;uniform vec4 uTn;${COM}
void main(){vec3 d=normalize(uF+uR*(q.x-uTn.z)*uTn.x+uU*(q.y-uTn.w)*uTn.y);float y=max(d.y,0.),x=atan(d.x,-d.z);
 vec3 hi=mix(uBg*vec3(.80,.86,.92),uBg*vec3(.30,.36,.55),uNight),c=mix(uBg*1.06,hi,smoothstep(0.,.55,y));
 float st=ns(vec3(x*4.,y*34.,1.))*.6+ns(vec3(x*11.,y*90.,4.))*.4,cl=smoothstep(.52,.72,ns(vec3(x*2.6+uT*.006,y*13.,8.))*.7+st*.3);c*=.93+.13*st;c=mix(c,mix(vec3(1.,.95,.80),uBg*1.5,uNight),cl*.42*smoothstep(0.,.1,y));
 float s=max(dot(d,uSun),0.);c+=key()*(pow(s,5.)*.10+pow(s,60.)*.2)*(1.-uNight);
 vec2 sg=vec2(x*26.,y*30.);vec2 si=floor(sg);float sh=h1(vec3(si,3.));c+=uNight*step(.93,sh)*smoothstep(.16,.05,length(fract(sg)-.5))*vec3(1.,.85,.5)*smoothstep(.05,.2,y);o=vec4(done(c),1.);}`;
const DV = `${H}
in vec3 c,n;in vec3 m0,m1,m2,m3,hs;in vec4 ex;uniform mat4 uVP;uniform float uG;
void main(){vec3 p;if(uG>2.5)p=c*hs;else if(uG>1.5)p=n*hs;else{float r=min(ex.x,min(hs.x,min(hs.y,hs.z)));p=c*(hs-r)+n*r;p.xz*=mix(1.,ex.y,p.y/hs.y*.5+.5);}gl_Position=uVP*vec4(mat3(m0,m1,m2)*p+m3,1);}`;
const QV = `${H}
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const BL = `${H}
in vec2 q;out vec4 o;uniform sampler2D uA;uniform vec2 uD;uniform float uCut;void main(){vec3 c=vec3(0);float W=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=max(texture(uA,q+uD*float(i)).rgb-uCut,0.)*g;W+=g;}o=vec4(c/W/(1.-uCut),1);}`;
// a window in the picture for a page card: open where nothing in the scene stands in front of it. uS is its size in px, uZ the depth of its foot and head, uOn how far it has come forward, for its shadow
const WV = `${H}
uniform vec2 uC,uX,uY;uniform vec2 uS;uniform vec2 uZ;out vec2 l;void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;l=k*uS*.5;gl_Position=vec4(uC+uX*k.x+uY*k.y,mix(uZ.x,uZ.y,k.y*.5+.5),1);}`;
const WF = `${H}
in vec2 l;out vec4 o;uniform vec2 uS;uniform float uOn;void main(){vec2 d=uS*.5-abs(l);float e=min(d.x-1.5-1.5*sin(l.y*.037+sign(l.x))-sin(l.y*.11),d.y-1.5-1.5*sin(l.x*.029+sign(l.y)*2.)-sin(l.x*.083));float k=smoothstep(0.,1.2,e);o=vec4(k,k*uOn,0,1);}`;
const FN = `${H}
in vec2 q;out vec4 o;uniform sampler2D uA,uB,uM;uniform vec2 uPx;uniform float uNight,uDof,uWin;
void main(){vec4 a=texture(uA,q);vec3 c=a.rgb;float W=1.,A=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.283;
 for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),t=A*.35+float(i)*2.4;vec4 s=texture(uA,q+vec2(cos(t),sin(t))*r*uDof*uPx*max(a.a,.02));float k=smoothstep(0.,.25,s.a)*step(.01,a.a);c+=s.rgb*k;W+=k;}
 c/=W;c+=texture(uB,q).rgb*(.035+.7*uNight);vec2 v=q-.5;c*=1.-dot(v,v)*.22;c+=(fract(A*7.13)-.5)*.008;float m=1.;if(uWin>0.){m-=texture(uM,q).r;float s=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),t=float(i)*2.4+A*.2;s+=texture(uM,q+(vec2(cos(t),sin(t))*r*uDof*2.2+vec2(-.5,1.)*uDof)*uPx).g;}c*=1.-.045*s;}o=vec4(max(c,0.)*m,m);}`;

const up = (a, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([-1, -1 + i / k]); for (let i = 0; i <= k; i++) o.push([1, i / k]); return o; };
function meshes() {
  const B = [], BI = [], U = up(0, 2), m = U.length, tn = x => Math.tan(x * Math.PI / 4);
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const b0 = B.length / 6; for (const [cu, u] of U) for (const [cv, v] of U) { const n = [], c = []; n[ax] = s; n[(ax + 1) % 3] = tn(u); n[(ax + 2) % 3] = tn(v); c[ax] = s; c[(ax + 1) % 3] = cu; c[(ax + 2) % 3] = cv; const l = Math.hypot(...n); B.push(...c, ...n.map(q => q / l)); } for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const a = b0 + i * m + j; BI.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } }
  const C = [], CI = [], P = [[0, -1, 0, -1]], NN = 22; for (const s of [-1, 1]) for (let j = 0; j <= 3; j++) { const t = (s < 0 ? -1 + j / 3 : j / 3) * Math.PI / 2; P.push([1, s, Math.cos(t), Math.sin(t)]); } P.push([0, 1, 0, 1]);
  for (const [cr, sy, nr, ny] of P) for (let i = 0; i <= NN; i++) { const t = i / NN * 6.28319, x = Math.cos(t), z = Math.sin(t); C.push(x * cr, sy, z * cr, x * nr, ny, z * nr); } for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < NN; i++) { const a = j * (NN + 1) + i; CI.push(a, a + 1, a + NN + 1, a + 1, a + NN + 2, a + NN + 1); }
  const S = [], SI = [], A = 20, Z = 13; for (let j = 0; j <= Z; j++) for (let i = 0; i <= A; i++) { const f = j / Z * Math.PI, t = i / A * 6.28319; S.push(0, 0, 0, Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)); } for (let j = 0; j < Z; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; SI.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); }
  return [[B, BI], [C, CI], [S, SI]];
}
export const STRIDE = 22;
export function createGL(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: !opt.fixed, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
  const NAMES = ['c', 'n', 'm0', 'm1', 'm2', 'm3', 'hs', 'col', 'ex', 'p'];
  const prog = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const S = gl.createShader(t); gl.shaderSource(S, s); gl.compileShader(S); if (!gl.getShaderParameter(S, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(S)); gl.attachShader(P, S); } NAMES.forEach((n, i) => gl.bindAttribLocation(P, n === 'p' ? 0 : i, n)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); const u = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; u[n] = gl.getUniformLocation(P, n); } return { P, u }; };
  const obj = prog(VS, FS), dep = prog(DV, `${H}
void main(){}`), blur = prog(QV, BL), fin = prog(QV, FN), win = prog(WV, WF), grassP = prog(GV, GF), figP = prog(PV, PF), figD = prog(PV, `${H}
void main(){}`), skyP = prog(KV, KF);
  const M = meshes().concat(opt.sculpt || []).map(([v, i]) => { const a = gl.createBuffer(), b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW); return { a, b, n: i.length }; });
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // a batch: three lists of instances, one for each solid
  function batch(dynamic, sculpted) {
    const g = (sculpted ? M : M.slice(0, 3)).map(m => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m.a); for (const [l, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; for (const [l, s] of [[2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 4]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, STRIDE * 4, o * 4); gl.vertexAttribDivisor(l, 1); o += s; } return { v, b, n: 0, k: m.n }; });
    return { g, set(lists) { gl.bindVertexArray(null); lists.forEach((l, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, g[i].b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); g[i].n = l.length / STRIDE; }); } };
  }
  // blades: x,y,z,height, facing,bend,width,tint
  const bladeB = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, bladeB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, .35, 1, .35, -1, .7, 1, .7, 0, 1]), gl.STATIC_DRAW);
  function meadow(d) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, bladeB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); for (const [l, o] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return { v, n: d.length / 8 }; }
  const phone = matchMedia('(pointer: coarse)').matches, SZ = opt.fixed || phone ? 1024 : 2048, st = gl.createTexture(), sf = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]);
  let W = 0, Hh = 0, T = null, q = 1;
  const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  function resize() {
    const d = opt.fixed ? 1 : Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75, Math.sqrt((phone ? 1e6 : 1.9e6) / Math.max(1, canvas.clientWidth * canvas.clientHeight))) * q, w = opt.fixed ? opt.fixed[0] : Math.max(2, Math.round(canvas.clientWidth * d)), h = opt.fixed ? opt.fixed[1] : Math.max(2, Math.round(canvas.clientHeight * d)); if (w === W && h === Hh) return; if (phone && w === W && Math.abs(h - Hh) < Hh * .2) return; W = canvas.width = w; Hh = canvas.height = h;
    if (T) { for (const t of [T.r, T.a, T.b]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } gl.deleteRenderbuffer(T.c); gl.deleteRenderbuffer(T.z); gl.deleteFramebuffer(T.m); if (T.w) { gl.deleteFramebuffer(T.w.m); gl.deleteRenderbuffer(T.w.c); gl.deleteTexture(T.w.r.t); gl.deleteFramebuffer(T.w.r.f); } }
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), m = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, m); const rb = (f, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; }; const c = rb(gl.RGBA8, gl.COLOR_ATTACHMENT0), z = rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT); T = { m, c, z, n, r: target(W, Hh), a: target(W >> 2 || 1, Hh >> 2 || 1), b: target(W >> 2 || 1, Hh >> 2 || 1) };
  }
  const drawAll = (P, L) => { for (const b of L) b.g.forEach((g, i) => { if (!g.n) return; gl.uniform1f(P.u.uG, i); gl.bindVertexArray(g.v); gl.drawElementsInstanced(gl.TRIANGLES, g.k, gl.UNSIGNED_SHORT, 0, g.n); }); };
  // figures: one mesh each, drawn part by part so heads turn and legs walk
  function figure(b) { const d = new DataView(b), j = d.getUint32(0, true), nv = d.getUint32(4, true), F = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, j))), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 8 + j, nv * 20), gl.STATIC_DRAW); [[3, gl.SHORT, true, 0], [2, gl.UNSIGNED_BYTE, false, 6], [4, gl.BYTE, true, 8], [4, gl.UNSIGNED_BYTE, true, 12], [4, gl.UNSIGNED_BYTE, true, 16]].forEach(([n, t, z, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, 20, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, 8 + j + nv * 20), gl.STATIC_DRAW); gl.bindVertexArray(null); F.va = va; return F; }
  const drawFigs = (P, L) => { let hue = null; for (const f of L) { gl.bindVertexArray(f.F.va); if (P.u.uHue && hue !== f.hue) gl.uniform1f(P.u.uHue, hue = f.hue); for (const [g, m] of f.parts) { gl.uniformMatrix4x3fv(P.u.uM, false, m); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, g.i * 4); } } };
  const tex = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  return {
    batch, meadow, figure, resize, quality(v) { q = v; }, get aspect() { return W / Hh; }, get height() { return canvas.clientHeight || Hh; },
    // v: {vp, front, cam, target, bg(linear), night, time, focus, range, pr, rad, solids[], overlay[]}
    render(v) {
      resize(); const sun = v.sun || [-.74, .50, .42], l = Math.hypot(...sun).valueOf(), F = sun.map(x => x / l), c = v.target, R = v.rad, rx = [F[2], 0, -F[0]], rl = Math.hypot(...rx), X = rx.map(x => x / rl), Y = [F[1] * X[2] - F[2] * X[1], F[2] * X[0] - F[0] * X[2], F[0] * X[1] - F[1] * X[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sn = SZ / (2 * R), cx = Math.round(dt(X, c) * sn) / sn, cy = Math.round(dt(Y, c) * sn) / sn, Z = 60;
      const sm = new Float32Array([X[0] / R, Y[0] / R, -F[0] / Z, 0, X[1] / R, Y[1] / R, -F[1] / Z, 0, X[2] / R, Y[2] / R, -F[2] / Z, 0, -cx / R, -cy / R, dt(F, c) / Z, 1]); // shadows must be redrawn on every frame: a stale map flickers on anything that moves
      gl.enable(gl.DEPTH_TEST); { gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dep.P); gl.uniformMatrix4fv(dep.u.uVP, false, sm); drawAll(dep, v.casters || v.solids); if (v.figs) { gl.useProgram(figD.P); gl.uniformMatrix4fv(figD.u.uVP, false, sm); drawFigs(figD, v.figs.filter(f => f.cast)); } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.m); gl.viewport(0, 0, W, Hh); gl.clearColor(...v.bg.map(x => Math.pow(x, .4545)), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); tex(0, st);
      const setup = P => { gl.useProgram(P.P); const u = P.u; if (u.uSh) gl.uniform1i(u.uSh, 0); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, sm); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, v.vp); if (u.uCam) gl.uniform3fv(u.uCam, v.cam); if (u.uBg) gl.uniform3fv(u.uBg, v.bg); if (u.uSun) gl.uniform3fv(u.uSun, F); if (u.uNight) gl.uniform1f(u.uNight, v.night); if (u.uT) gl.uniform1f(u.uT, v.time); if (u.uFocus) gl.uniform1f(u.uFocus, v.focus); if (u.uRange) gl.uniform1f(u.uRange, v.range); if (u.uPR) gl.uniform1f(u.uPR, v.pr); if (u.uField) gl.uniform1f(u.uField, v.sky ? 1 : 0); return u; };
      let u;
      if (v.overlay) { u = setup(obj); gl.uniformMatrix4fv(u.uVP, false, v.front); drawAll(obj, v.overlay); }
      if (v.figs) { setup(figP); drawFigs(figP, v.figs.filter(f => f.show)); } // near things first, so less is painted twice
      u = setup(obj); drawAll(obj, v.solids);
      if (v.grass) { setup(grassP); for (const [m, k] of v.grass) { if (k <= 0) continue; gl.uniform1f(grassP.u.uN, m.n * (k < 1 ? k : 1.4)); gl.bindVertexArray(m.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, Math.ceil(m.n * k)); } }
      if (v.after) { u = setup(obj); drawAll(obj, v.after); }
      if (v.sky) { u = setup(skyP); gl.depthFunc(gl.LEQUAL); gl.uniform3fv(u.uF, v.sky.F); gl.uniform3fv(u.uR, v.sky.R); gl.uniform3fv(u.uU, v.sky.U); gl.uniform4fv(u.uTn, v.sky.t); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.r.f); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST); const cards = v.cards || [];
      if (cards.length) { // same depth as the scene, so buildings cover the cards exactly
        if (!T.w) { const m = gl.createFramebuffer(), c = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, m); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, T.n, gl.RGBA8, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.z); T.w = { m, c, r: target(W, Hh) }; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.w.m); gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(win.P); gl.bindVertexArray(quad); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); const w = win.u;
        for (const c of cards) { gl.uniform2fv(w.uC, c.c); gl.uniform2fv(w.uX, c.x); gl.uniform2fv(w.uY, c.y); gl.uniform2fv(w.uS, c.s); gl.uniform2fv(w.uZ, c.z); gl.uniform1f(w.uOn, c.on); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.depthMask(true); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.w.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.w.r.f); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.m); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad);
      const pass = (s, d, x, y, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); gl.useProgram(blur.P); tex(0, s.t); gl.uniform1i(blur.u.uA, 0); gl.uniform2f(blur.u.uD, x / d.w, y / d.h); gl.uniform1f(blur.u.uCut, cut); gl.drawArrays(gl.TRIANGLES, 0, 3); }; pass(T.r, T.a, 1.3, 0, .72); pass(T.a, T.b, 0, 1.3, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); gl.useProgram(fin.P); tex(0, T.r.t); tex(1, T.b.t); gl.uniform1i(fin.u.uA, 0); gl.uniform1i(fin.u.uB, 1); gl.uniform1i(fin.u.uM, 2); gl.uniform1f(fin.u.uWin, cards.length ? 1 : 0); tex(2, cards.length ? T.w.r.t : T.r.t); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(fin.u.uPx, 1 / W, 1 / Hh); gl.uniform1f(fin.u.uDof, Hh * .0085); gl.uniform1f(fin.u.uNight, v.night); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
