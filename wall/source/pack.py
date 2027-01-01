"""Turn the rendered layers into what the page loads: room/*.webp, depth.bin and the layer table. usage: pack.py <layer folder> <out folder>"""
import sys,json,os,numpy as np
from PIL import Image,ImageFilter
I,O=sys.argv[1]+'/',sys.argv[2]+'/';os.makedirs(O,exist_ok=True)
ORD=['shell','near','sofa','cushions','chair','small','big','books','lantern'];tab=[];blob=b''
from scipy.ndimage import gaussian_filter as gf
gb=lambda a,r:np.stack([gf(a[...,k].astype('f'),r,truncate=3) for k in range(a.shape[2])],-1)
for n in ORD:
  if not os.path.exists(I+n+'-0.png'): continue
  o=lambda k:np.asarray(Image.open(f'{I}{n}-{k}.png').convert('RGBA')).astype('f')/255
  a,b=o(0),o(1);al=a[...,3:];x=(a[...,:3]+b[...,:3])/2*np.array([.985,1,1.045],'f');x=np.clip(x,0,1);x=np.clip(x+.2*(x*x*(3-2*x)-x),0,1)
  h,w=al.shape[:2]
  if n in('shell','near'): x=np.clip(x+gb(np.clip(x-.82,0,1),w/130 if n=='shell' else w/80)*.5,0,1)
  else:                                                   # carry the edge colour outwards so soft edges don't go dark
    c=x*(al>.9);f=(al>.9).astype('f');fill=x.copy();done=al>.9
    for r in(2,6,20,60):
      q=gb(np.concatenate([c,f],-1),r);ok=~done&(q[...,3:]>.004);fill=np.where(ok,q[...,:3]/np.maximum(q[...,3:],1e-4),fill);done|=ok
    x=fill
  im=np.concatenate([x,al],-1)
  Image.fromarray((np.clip(im,0,1)*255+.5).astype('uint8')).convert('RGB' if n in('shell','near') else 'RGBA').save(f'{O}{n}.webp',quality=84 if n in('shell','near') else 88,method=6,exact=True)
  m=json.load(open(I+n+'.json'));d=np.load(I+n+'.npy');z=d==0                # where a ray missed, take the nearest depth
  while (z&(d==0)).any() and (d>0).any():
    p=np.pad(d,1);s=np.zeros_like(d);k=np.zeros_like(d)
    for j in(-1,0,1):
      for i in(-1,0,1): q=p[1+j:1+j+d.shape[0],1+i:1+i+d.shape[1]];s+=q;k+=q>0
    d=np.where((d==0)&(k>0),s/np.maximum(k,1),d)
  tab.append([n,m['x'],m['y'],m['nx'],m['ny'],m['st'],len(blob)//2]);blob+=np.clip(d*6+.5,0,65535).astype('<u2').tobytes()
open(O+'depth.bin','wb').write(blob);print(json.dumps(tab));print({f:os.path.getsize(O+f)//1000 for f in os.listdir(O)})
