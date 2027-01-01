"""Split the two books into two pictures, so the page can lift the red one off. Run once after pack.py. usage: unstack.py <the page's room folder>
Takes the red book out of room/books.webp, fills in the top of the black one under it, and adds room/red.webp with its own depths at the end of depth.bin.
The sizes come from stack() in room.py. Prints the line to add to LAYERS in room.js."""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
O=sys.argv[1]+'/'
CX,CY,DIST=1100,1390,5118.75;BX,BY,NX,NY,ST,FROM=1364,856,98,46,2,329092     # camera, and the books line in LAYERS
K,TURN,AT=.75,.28,(1210,2200-13-.406/.00125-.5,1300)
BLACK=dict(w=350*K*1.35,d=240*K*1.35,h=42*1.35,dx=0,z0=0);RED=dict(w=270*K*1.18,d=205*K*1.18,h=36*1.18,dx=-12,z0=42*1.35)
yw,pt=np.radians(14),np.radians(2);c,s,C,S=np.cos(yw),np.sin(yw),np.cos(pt),np.sin(pt)
R=np.array([[c,0,s],[-S*s,C,S*c],[-C*s,-S,C*c]]);eye=R.T@np.array([0,0,DIST])+np.array([CX,CY,0])
def room(x,y,z): co,si=np.cos(TURN),np.sin(TURN);return np.array([AT[0]+co*x-si*y,AT[1]-z,AT[2]-(si*x+co*y)])
def px(w): v=R@(w-np.array([CX,CY,0]));return 1300+v[0]/(DIST-v[2])*1500,720+v[1]/(DIST-v[2])*1500
def corners(b,zs): return [room(b['dx']+i*b['w']/2,j*(b['d']/2+.6),b['z0']+z*b['h']) for i,j in((-1,-1),(1,-1),(1,1),(-1,1)) for z in zs]
def hull(p):
  p=sorted(p);o=[]
  for q in(p,p[::-1]):
    h=[]
    for a in q:
      while len(h)>1 and (h[-1][0]-h[-2][0])*(a[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(a[0]-h[-2][0])<=0: h.pop()
      h.append(a)
    o+=h[:-1]
  return o
im=np.asarray(Image.open(O+'books.webp').convert('RGBA')).astype('f')/255;H,W=im.shape[:2]
def mask(pts,grow=0):                                     # an outline, as soft-edged coverage of the picture
  q=4;m=Image.new('L',(W*q,H*q));ImageDraw.Draw(m).polygon([((x-BX)/(NX*ST)*W*q,(y-BY)/(NY*ST)*H*q) for x,y in pts],fill=255)
  if grow: m=m.filter(ImageFilter.MaxFilter(2*round(grow*q)+1))
  return np.asarray(m.resize((W,H),Image.BOX)).astype('f')/255
red=hull([px(p) for p in corners(RED,(0,1))]);top=hull([px(p) for p in corners(BLACK,(1,))]);body=hull([px(p) for p in corners(BLACK,(0,1))])
r=mask(red,1)[...,None];cut=mask(red,3)>0;al=im[...,3:]
Image.fromarray((np.concatenate([im[...,:3],al*r],-1)*255+.5).astype('uint8')).save(O+'red.webp',quality=90,method=6,exact=True)
known=(~cut)&(mask(top)>.99)&(al[...,0]>.99);x=im[...,:3].copy();x[cut]=x[known].mean(0);hole=cut      # fill the hole smoothly from what shows around it, less the red glow
free=hole|~known;y=np.where(known[...,None],x,x[known].mean(0))
for _ in range(4000):
  p=np.pad(y,((1,1),(1,1),(0,0)),'edge');a=(p[2:,1:-1]+p[:-2,1:-1]+p[1:-1,2:]+p[1:-1,:-2])/4;y=np.where(free[...,None],a,y)
y=y.mean(-1,keepdims=True)*np.array([1.05,1,.93])*.8+y*.2;grain=np.random.default_rng(1).normal(0,.004,(H,W,1));x=np.where(hole[...,None],y+grain,im[...,:3]);a=np.where(hole,mask(body),al[...,0])
Image.fromarray((np.clip(np.concatenate([x,a[...,None]],-1),0,1)*255+.5).astype('uint8')).save(O+'books.webp',quality=88,method=6,exact=True)
# depths: each ray against the flat faces of its own book
blob=np.fromfile(O+'depth.bin','<u2')
def depth(b):
  d=np.zeros((NY+1,NX+1));co,si=np.cos(TURN),np.sin(TURN);M=np.array([[co,0,-si],[-si,0,-co],[0,-1,0]])      # room -> book
  e=M@(eye-np.array(AT));lo=np.array([b['dx']-b['w']/2,-b['d']/2-.6,b['z0']]);hi=np.array([b['dx']+b['w']/2,b['d']/2,b['z0']+b['h']])
  for j in range(NY+1):
    for i in range(NX+1):
      v=M@(R.T@np.array([(BX+i*ST-1300)/1500,(BY+j*ST-720)/1500,-1]));t=np.sort(np.stack([(lo-e)/v,(hi-e)/v]),0);n,f=t[0].max(),t[1].min()
      if n<f: d[j,i]=n
  while (d==0).any():                                     # past the outline, take the nearest depth
    p=np.pad(d,1);s_=sum(p[1+j:NY+2+j,1+i:NX+2+i] for j in(-1,0,1) for i in(-1,0,1));k=sum(p[1+j:NY+2+j,1+i:NX+2+i]>0 for j in(-1,0,1) for i in(-1,0,1))
    d=np.where((d==0)&(k>0),s_/np.maximum(k,1),d)
  return d
was=blob[FROM:FROM+(NX+1)*(NY+1)].reshape(NY+1,NX+1)/6;db,dr=depth(BLACK),depth(RED)
print('red depths match the render to',round(float(np.median(np.abs(dr-was)[14:30,30:70])),1),'units')
blob[FROM:FROM+(NX+1)*(NY+1)]=(db*6+.5).astype('<u2').ravel()
np.concatenate([blob,(dr*6+.5).astype('<u2').ravel()]).astype('<u2').tofile(O+'depth.bin')
print(['red',BX,BY,NX,NY,ST,len(blob)])
