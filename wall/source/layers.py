"""Render the room as layers (colour + depth) for the web page. usage: layers.py <scale> <samples> [names]"""
import bpy,math,sys,time,json,os,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import os;D=os.path.dirname(os.path.abspath(__file__))+'/';O=D+sys.argv[4]+'/';os.makedirs(O,exist_ok=True)
U=.00125;FL=2200;P=lambda x,y,z:V((x*U,-z*U,(FL-y)*U))
SC,SPP=float(sys.argv[1]),int(sys.argv[2]);ONLY=sys.argv[3].split(',') if sys.argv[3]!='-' else None
# the page uses exactly these numbers
CX,CY,YAW,PIT,DI,F,W,H,PY=1100,1390,4,2,5118.75,1500,2600,1704,984   # PY: the row the camera points at; the picture reaches further up than down
bpy.ops.wm.open_mainfile(filepath=D+'room.blend');sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
def centre(o):
  if o.type=='CURVES': return None
  b=[o.matrix_world@V(c) for c in o.bound_box];return sum(b,V())/8
G={}
for o in sc.objects:
  if o.type not in('MESH','CURVE','CURVES') or o.name.startswith('gobo'): continue
  n=o.name.split('.')[0]
  if n=='fuzz': g={'rh':'shell','rl':'shell','ft':'sofa','fr':'chair'}[o.data.materials[0].name.split('.')[0]]
  else:
    c=centre(o);x,z,h=c.x/U,-c.y/U,c.z
    if n in('seatA','seatB','back','armq','plinth','throw'): g='sofa'
    elif n in('lshade','lcap','lpole','lbase'): g='lamp'
    elif n=='lantern' or (n=='tube' and h>2.2): g='lantern'
    elif n in('wshell','wseat','wback','ball'): g='chair'
    elif n=='tube': g='sofa' if x>1650 else 'chair'
    elif n in('top','fin','tie'): g='big' if x>850 else 'small'
    elif n=='book': g='books'
    elif n=='mag': g='red'
    else: g='shell'
  G.setdefault(g,[]).append(o)
print({k:len(v) for k,v in G.items()},flush=True)
y,p=math.radians(YAW),math.radians(PIT);piv=P(CX,CY,0)
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);sc.collection.objects.link(co);sc.camera=co
co.location=piv+V((-math.sin(y)*math.cos(p),-math.cos(y)*math.cos(p),math.sin(p)))*DI*U;co.rotation_euler=(math.pi/2-p,0,-y)
cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.lens=36*F/W;cd.shift_y=(PY-H/2)/W;cd.clip_end=60
r=sc.render;r.engine='CYCLES';r.resolution_x=round(W*SC);r.resolution_y=round(H*SC);r.film_transparent=True;r.threads_mode='FIXED';r.threads=4
c=sc.cycles;c.samples=SPP;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=8;c.transparent_max_bounces=12;c.caustics_reflective=c.caustics_refractive=False;c.sample_clamp_indirect=6
r.image_settings.color_mode='RGBA'
MW=co.matrix_world.copy() if False else None
bpy.context.view_layer.update();M=co.matrix_world.copy();R=M.to_3x3();C=M.translation;Ri=R.transposed()
def px(w): q=Ri@(w-C);return W/2+q.x/-q.z*F,PY-q.y/-q.z*F
meta={};G['near']=G['shell']
for g,obs in G.items():
  if ONLY and g not in ONLY: continue
  t=time.time();ms=[o for o in obs if o.type!='CURVES' and not(o.name.startswith('glass'))]
  if g=='shell': x0,y0,x1,y1=0,0,W,H
  elif g=='near': x0,y0,x1,y1=600,288,2200,1232          # the part the page opens on, rendered closer up
  else:
    q=[px(o.matrix_world@V(k)) for o in ms for k in o.bound_box];x0=max(0,min(a for a,b in q)-14);x1=min(W,max(a for a,b in q)+14);y0=max(0,min(b for a,b in q)-14);y1=min(H,max(b for a,b in q)+14)
  st={'shell':8,'near':4}.get(g,2)
  q=8 if g=='shell' else 4                                # the box stays on a 4 px grid whatever the depth spacing, so pictures and depths always match
  x0,y0=int(x0//q*q),int(y0//q*q);x1,y1=min(W,x0+math.ceil((x1-x0)/q)*q),min(H,y0+math.ceil((y1-y0)/q)*q);nx,ny=(x1-x0)//st,(y1-y0)//st
  # depth, by casting a ray through every grid point at the fibre-free surfaces
  vs,fs=[],[]
  for o in ms:
    e=o.evaluated_get(dg);m=e.to_mesh();k=len(vs);mw=o.matrix_world;vs+=[mw@v.co for v in m.vertices];fs+=[[k+i for i in f.vertices] for f in m.polygons];e.to_mesh_clear()
  bv=BVHTree.FromPolygons(vs,fs);dep=np.zeros((ny+1,nx+1),'f')
  for j in range(ny+1):
    for i in range(nx+1):
      d=R@V(((x0+i*st-W/2)/F,-(y0+j*st-PY)/F,-1));h=bv.ray_cast(C,d.normalized())
      if h[0]: dep[j,i]=-(Ri@(h[0]-C)).z/U
  np.save(O+g+'.npy',dep)
  if not SPP: json.dump(dict(x=x0,y=y0,nx=nx,ny=ny,st=st),open(O+g+'.json','w'));print('depth',g,(x0,y0,x1,y1),flush=True);continue   # 0 samples: depths only
  for k,os_ in G.items():
    for o in os_: o.visible_camera=False
  for o in obs: o.visible_camera=True
  for o in G.get('red',[]): o.hide_render=g=='books'         # it gets lifted off, so it must not leave its shadow on the book under it
  r.use_border=r.use_crop_to_border=True;r.border_min_x,r.border_max_x=x0/W,x1/W;r.border_min_y,r.border_max_y=1-y1/H,1-y0/H
  r.image_settings.file_format='OPEN_EXR';r.filepath=O+g+'.exr';td=time.time()-t;bpy.ops.render.render(write_still=True)
  im=bpy.data.images.load(O+g+'.exr');r.image_settings.file_format='PNG'
  for k,(vt,lk,ex) in enumerate((('AgX','AgX - Medium High Contrast',.6),('Khronos PBR Neutral','None',.38))):
    sc.view_settings.view_transform=vt;sc.view_settings.look=lk;sc.view_settings.exposure=ex;im.save_render(f'{O}{g}-{k}.png',scene=sc)
  json.dump(dict(x=x0,y=y0,nx=nx,ny=ny,st=st),open(O+g+'.json','w'));print('layer',g,(x0,y0,x1,y1),'depth',round(td),'total',round(time.time()-t),flush=True)
