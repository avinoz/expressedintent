'''Draws every picture in ../room from the posters in ./posters.
Run: python3 draw.py && node render.js (needs Playwright and Pillow).'''
import random,math,json,os,pathlib,re
random.seed(8)
HERE=pathlib.Path(__file__).resolve().parent
os.chdir(HERE); os.makedirs('_build',exist_ok=True)
A=(HERE/'posters').as_uri()+'/'
IN='#3a2f28'
def P(d,f='none',s=IN,w=6,e=''):
  if not isinstance(d,str): d='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in d)
  return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {e}/>'
R=lambda x,y,w,h,f,r=0,s=IN,sw=6:f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" stroke="{s}" stroke-width="{sw}"/>'
T=lambda x,y,t,s,c,f='Geist',an='start',wt=700:f'<text x="{x}" y="{y}" font-size="{s}" fill="{c}" text-anchor="{an}" style="font-family:{f};font-weight:{wt};letter-spacing:-.045em">{t}</text>'
OAK,PINK,WH='#c99a5f','#efc4d0','#fffdf8'
# id,x,y,w,h,mat,moulding,file
def frame(f):
  i,x,y,w,h,m,c,a=f; b=14; X,Y,W,H=x+b+m,y+b+m,w-2*(b+m),h-2*(b+m)
  o=f'<rect x="{x-22}" y="{y+22}" width="{w}" height="{h}" fill="#7d5f3f" opacity=".32"/>'+R(x,y,w,h,c,2,sw=5)+(R(x+b,y+b,w-2*b,h-2*b,'#fffdf7',0,sw=3) if m else '')
  o+=f'<image href="{A}{a}" x="{X}" y="{Y}" width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice"/>' if a else f'<rect x="{X}" y="{Y}" width="{W}" height="{H}" fill="#b5452f"/>'
  S='Hedvig Letters Serif'
  o+={'kilo':T(X+18,Y+H-22,'Kilo',W*.28,'#1f3a30'),'kin':f'<rect x="{X}" y="{Y+H-54}" width="{W*.6}" height="54" fill="#f2e9d8"/>'+T(X+12,Y+H-16,'Kin &amp; Tot',W*.13,'#2b4a8c'),'qadium':T(X+W/2,Y+H-32,'Qadium',W*.2,'#1c2b4a',an='middle'),
   'reel':T(X+36,Y+H-50,'Map the Reel',W*.15,'#efe5d0',S,wt=400),'nvidia':T(X+W/2,Y+H-30,'NVIDIA',W*.17,'#10161a',an='middle'),'fruithood':T(X+W-14,Y+H-46,'fruit',W*.16,'#1b1a1c',S,'end',400)+T(X+W-14,Y+H-16,'hood',W*.16,'#1b1a1c',S,'end',400),
   'studio':T(X+W*.07,Y+W*.33,'We',W*.3,'#f7ecdc')+T(X+W*.07,Y+W*.6,'listen.',W*.3,'#f7ecdc')+f'<circle cx="{X+W*.78}" cy="{Y+H-W*.22}" r="{W*.14}" fill="none" stroke="#f7ecdc" stroke-width="5"/><rect x="{X+W*.71}" y="{Y+H-W*.29}" width="{W*.14}" height="{W*.14}" fill="#f7ecdc"/>'}.get(i,'')
  return o+f'<rect x="{X}" y="{Y}" width="{W}" height="{H}" fill="none" stroke="{IN}" stroke-width="3"/>'
def leaf(x,y,l,a,f): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f})">'+P(f'M0 0Q{l*.5} {-l*.38} {l} 0Q{l*.5} {l*.38} 0 0Z',f,w=4)+'</g>'
random.seed(5)
WAL,RED='#7a5236','#c8402f'
F=[('kilo',-350,330,340,450,0,WAL,'kilo.svg'),('nugget',110,130,470,710,0,RED,'nugget.jpg'),('sequitur',140,985,230,310,18,WAL,'sequitur.svg'),('kin',480,945,360,470,30,WH,'kin.svg'),('studio',690,560,215,290,0,WAL,None),('sidetable',690,40,770,400,24,WH,'sidetable.jpg'),
('reel',1000,550,590,810,40,WH,'reel.svg'),('fruithood',1080,1460,400,545,0,WAL,'fruithood.svg'),('step',1570,-60,500,520,0,OAK,'steptobase.jpg'),('doorpost',1700,560,370,490,0,RED,'doorpost.svg'),('nvidia',1715,1145,225,295,0,WH,'nvidia.svg'),('qadium',2190,170,430,550,0,OAK,'qadium.svg'),('nebulon',2120,830,480,480,40,WAL,'nebulon.svg')]
S={}
for f in F:
  i,x,y,w,h,m,c,a=f; S['f-'+i]=(w+60,h+60,frame((i,40,20,w,h,m,c,a)).replace('x="18" y="42"','x="14" y="46"'))
# wall with leaf-dappled light, curtain wall, floor, rug
d=''
for cx in (1660,2700):
  for k in range(46):
    x,y=random.gauss(cx,45),random.uniform(300,1750); d+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{random.uniform(10,34):.0f}" ry="{random.uniform(20,80):.0f}" transform="rotate({random.uniform(-25,15):.0f} {x:.0f} {y:.0f})" fill="#fff6e0" opacity=".8"/>'
S['wall']=(5200,3100,'<defs><linearGradient id="w"><stop offset="0" stop-color="#cdb48f"/><stop offset=".6" stop-color="#e8d5b7"/><stop offset="1" stop-color="#f0e2ca"/></linearGradient></defs><rect width="5200" height="3100" fill="url(#w)"/><g transform="translate(2300 900)">'+d+'</g>'+R(-20,2980,5240,140,'#f3e8d5'))
c='<rect width="2400" height="3100" fill="#dcc5a2"/>'+R(-20,2980,2440,140,'#f3e8d5')
for k in range(14):
  x=330+k*150; c+=P(f'M{x} 0C{x-16} 1000 {x+18} 2000 {x-4} 3060H{x+150}C{x+166} 2000 {x+134} 1000 {x+150} 0Z',['#fffaf0','#f6ecd9'][k%2],s='#cbb999',w=5)
S['right']=(2400,3100,c)
fl='<rect width="5200" height="2400" fill="#a9744a"/>'
for k in range(1,16): fl+=P([(0,k*150),(5200,k*150)],s='#7d5232',w=6)
fl+=R(2250,520,2760,1280,'#b9a78c',20)+''.join(P([(2270,550+k*52),(4990,550+k*52)],s='#9c8a70',w=5,e='stroke-dasharray="40 22"') for k in range(24))
S['floor']=(5200,2400,fl)
# bookcase front
b=R(6,6,1288,688,'#8a5a36',8)
for x0 in (40,480,900):
  b+=R(x0,44,370 if x0>40 else 400,290,'#4d2f1c')+R(x0,370,370 if x0>40 else 400,290,'#4d2f1c')
  for yb in (334,660):
    if (x0,yb)==(900,660): continue
    x=x0+10
    while x<x0+310:
      w=random.randint(22,48);h=random.randint(170,262);b+=R(x,yb-h,w,h,random.choice(['#efe6d4','#d8432f','#2b4a8c','#e8b04a','#2b2622','#8fa68d','#c9b79a']),2,sw=4);x+=w+2
b+=f'<circle cx="1080" cy="580" r="78" fill="#d98a2b" stroke="{IN}" stroke-width="6"/>'
S['case']=(1300,700,b)
# sofa: back and front
S['cush']=(380,380,'<g transform="rotate(-10 190 190)">'+R(45,45,290,290,'#efb483',34)+''.join(f'<rect x="{70+k*54}" y="50" width="27" height="280" fill="#1f8a4f"/>' for k in range(5))+'</g>')
S['lamp']=(900,1500,''.join(P('M560 1480C620 1250 860 1150 830 960C800 760 520 720 540 480C560 240 870 120 860 260C850 380 500 330 190 330','none',s,w) for s,w in ((IN,32),('#b4623f',22)))+f'<circle cx="130" cy="330" r="92" fill="#fffaf0" stroke="{IN}" stroke-width="6"/>')
l=f'<circle cx="500" cy="500" r="490" fill="#f4ecdd" stroke="{IN}" stroke-width="6"/>'
for k in range(1,16): y=500-490+k*61; w=math.sqrt(max(0,490**2-(y-500)**2)); l+=P(f'M{500-w:.0f} {y:.0f}Q500 {y+46:.0f} {500+w:.0f} {y:.0f}','none','#cdbfa6',4)
for k in (-390,-210,0,210,390): l+=P(f'M500 10C{500+k*1.3:.0f} 180 {500+k*1.3:.0f} 820 500 990','none','#b3a387',10)
S['lantern']=(1000,1000,l)
# vase of flowers
v=''
for k in range(46):
  a=random.uniform(-2.9,-.25);r=random.uniform(90,370);x,y=400+math.cos(a)*r*.95,440+math.sin(a)*r*.98
  if k%3==0:v+=P([(400,470),(x,y)],s='#4f7040',w=5)
  v+=leaf(x,y,70,random.uniform(0,360),random.choice(['#4f7a45','#6f9a52','#3f6a3c']))
for x,y in ((235,130),(395,75),(580,140),(505,210),(295,230)):
  for k in range(7): v+=f'<circle cx="{x+random.uniform(-26,26):.0f}" cy="{y+k*16-30:.0f}" r="17" fill="{random.choice(["#eab0bd","#dd8ea3","#f6d9dc"])}" stroke="{IN}" stroke-width="3"/>'
for j in range(6):
  n=[4,6,7,7,6,4][j]
  for k in range(n): v+=f'<circle cx="{400+(k-(n-1)/2)*46:.0f}" cy="{480+j*38}" r="29" fill="{["#c4202c","#d83238"][(j+k)%2]}" stroke="{IN}" stroke-width="4"/>'
S['vase']=(800,710,v)
def burl(w,h):
  o=f'<rect width="{w}" height="{h}" fill="#b9793f"/>'
  for k in range(int(w*h/22000)):
    x,y=random.uniform(0,w),random.uniform(0,h);o+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{random.uniform(20,80):.0f}" ry="{random.uniform(8,30):.0f}" fill="none" stroke="#8c552a" stroke-width="5"/>'
  return o+R(3,3,w-6,h-6,'none',0)
S['ttop']=(1300,640,burl(1300,640)); S['tfront']=(1300,330,burl(1300,330)); S['tside']=(640,330,burl(640,330)+f'<rect width="640" height="330" fill="#3a1f0c" opacity=".3"/>')
S['books']=(560,210,R(10,140,520,62,'#2b2622',4)+R(40,82,450,58,'#efe6d4',4)+R(70,26,400,56,'#d9702b',4)+T(110,186,'Expressed Intent',40,'#f7ecdc')+T(100,68,'We listen.',38,'#fff3df'))

# armchair traced from the reference: wrap-around band, slab arms, one slanted leg, boucle ball
random.seed(11)
def fl(pts,n,c='#cf7862'):
  (x0,y0,x1,y1)=pts;return ''.join(P([(x,y),(x+3,y+2)],s=c,w=1.6) for x,y in ((random.uniform(x0,x1),random.uniform(y0,y1)) for _ in range(n)))
A1,A2,A3,A4='#a84232','#bd5340','#8a3427','#6f281d'
w=3.4
c=P('M1203 325L1246 330L1248 362Q1230 370 1212 367Z',A4,w=w)
c+=P('M1108 112C1150 74 1235 66 1300 68C1372 70 1420 84 1428 100L1404 176C1372 158 1300 150 1235 150C1200 150 1180 152 1164 156Z',A3,w=w)
c+=P('M1092 120L1112 196L1172 192L1160 150L1206 128Z',A1,w=w)
c+=P('M1117 296L1206 318V432Q1206 441 1196 441H1160Q1117 438 1117 428Z',A1,w=w)+P('M1117 296L1160 308V441Q1117 438 1117 428Z',A3,w=w)
c+=P('M1064 222C1064 196 1120 189 1200 188C1290 187 1350 196 1362 222L1388 318C1350 338 1240 336 1192 326L1116 306C1078 296 1064 276 1064 222Z',A1,w=w)+P('M1066 218C1066 198 1120 190 1200 189C1290 188 1348 198 1358 220C1330 246 1130 254 1066 218Z',A2,w=w)
c+=f'<circle cx="1262" cy="131" r="61" fill="#cdbba6" stroke="{IN}" stroke-width="{w}"/>'
for k in range(90):
  a,q=random.uniform(0,6.28),58*math.sqrt(random.random());c+=f'<circle cx="{1262+math.cos(a)*q:.1f}" cy="{131+math.sin(a)*q:.1f}" r="1.7" fill="#a8937c"/>'
# the band: lit top edge round the back, then down the two arms
c+=P('M1074 112C1080 88 1150 50 1240 44C1340 38 1440 50 1464 82C1474 96 1472 128 1462 160Q1456 176 1436 181L1418 182L1414 122C1400 84 1330 70 1262 71C1204 72 1160 86 1136 104L1204 128L1160 150Q1100 156 1092 142Z',A1,w=w)
c+=P('M1074 112C1080 88 1150 50 1240 44C1340 38 1440 50 1464 82C1470 92 1440 106 1412 104C1396 82 1330 69 1262 70C1204 71 1160 85 1136 104L1092 124Q1074 122 1074 112Z',A2,w=w)
c+=P('M1316 128Q1318 118 1334 116L1412 100Q1452 94 1468 92C1472 120 1466 168 1450 176L1418 184L1487 412Q1488 424 1476 426L1436 430Q1428 430 1425 420L1352 192Q1326 180 1316 128Z',A1,w=w)
c+=P('M1316 128Q1318 118 1334 116L1412 100Q1452 94 1468 92Q1462 112 1420 122L1336 138Q1318 140 1316 128Z',A2,w=w)
c+=P('M1418 184L1487 412Q1488 424 1476 426L1462 427L1392 190Z',A3,w=w)
c+=fl((1340,200,1390,300),0)+fl((1090,262,1350,318),42)+fl((1085,205,1335,232),30,'#d98a75')+fl((1130,52,1400,62),14,'#d98a75')+fl((1345,145,1440,175),16)+fl((1165,330,1200,430),14)
S['chair2']=(740,690,f'<g transform="scale(1.68) translate(-1056 -36)">{c}</g>')
S['sun']=(360,370,'<g transform="translate(-1228 -1738)"><g>'+P('M1260 1760Q1290 1738 1320 1758T1380 1758T1440 1758T1500 1758T1555 1762Q1578 1790 1557 1820T1557 1880T1557 1940T1557 2000T1555 2070Q1525 2092 1495 2070T1435 2070T1375 2070T1315 2070T1260 2068Q1238 2040 1258 2010T1258 1950T1258 1890T1258 1830T1260 1760Z','#f3c08d')+''.join(P([(1300+i*70+(j%2)*18,1805+j*72),(1300+i*70+(j%2)*18+24*math.cos(t*.785),1805+j*72+24*math.sin(t*.785))],s='#d97a1f',w=6) for i in range(4) for j in range(4) for t in range(8))+'</g></g>')
js=[]
for n,(w,h,b) in S.items():
  k=.5 if n in('wall','right','floor') else 1.15 if n[:2]=='f-' else .75
  js.append([n,round(w*k),round(h*k)])
  open(f'_build/{n}.html','w').write(f'''<link href="file:///tmp/fonts.css" rel="stylesheet"><body style="margin:0"><svg width="{round(w*k)}" height="{round(h*k)}" viewBox="0 0 {w} {h}"><defs><filter id="r" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#r)">{b}</g></svg>'''.replace('file:///tmp/fonts.css','https://fonts.googleapis.com/css2?family=Hedvig+Letters+Serif&family=Geist:wght@700&display=swap'))
json.dump(js,open('_build/list.json','w'))
