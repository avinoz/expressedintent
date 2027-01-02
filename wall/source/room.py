import bpy,bmesh,math,random,json,sys,time
from mathutils import Vector as V,Matrix as M,noise,Quaternion
import os;D=os.path.dirname(os.path.abspath(__file__))+'/';T=D+'tex/'
U=.00125;FL=2200;CO=3720
P=lambda x,y,z:V((x*U,-z*U,(FL-y)*U))
random.seed(7);QF=float(sys.argv[1]);T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def lin(h,k=1):
  h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
  return tuple(k*(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in c)+(1,)
# ---- materials
class N:
  def __init__(s,name):
    s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=s.t.nodes['Principled BSDF']
  def n(s,k,**a):
    o=s.t.nodes.new('ShaderNode'+k)
    for p,v in a.items():
      if p[0]=='_':
        i=o.inputs[p[1:].replace('_',' ')]
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
        else: i.default_value=v
      else: setattr(o,p,v)
    return o
  def set(s,**a):
    for p,v in a.items():
      i=s.b.inputs[p.replace('_',' ')]
      if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
      else: i.default_value=v
    return s
  def co(s,scale=(1,1,1),rot=(0,0,0),k='Object'):
    return s.n('Mapping',_Vector=s.n('TexCoord').outputs[k],_Scale=scale,_Rotation=rot).outputs[0]
  def noise(s,v,sc,det=4,dist=0): return s.n('TexNoise',_Vector=v,_Scale=sc,_Detail=det,_Distortion=dist).outputs[0]
  def ramp(s,f,*st):
    r=s.n('ValToRGB',_Fac=f);e=r.color_ramp.elements
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p;q.color=c
    return r.outputs[0]
  def bump(s,h,st,d=.01): return s.set(Normal=s.n('Bump',_Strength=st,_Distance=d,_Height=h).outputs[0])
def fabric(name,col,hi,sheen=.6,grain=900,bump=.25,rough=.9,mott=3):
  m=N(name);v=m.co();c=m.ramp(m.noise(v,mott,5),(.3,lin(col,.75)),(.7,lin(hi)))
  m.set(Base_Color=c,Roughness=rough,Sheen_Weight=sheen,Sheen_Roughness=.35,Sheen_Tint=lin(hi,1.6),Specular_IOR_Level=.2);m.bump(m.noise(v,grain,3),bump,.002);return m.m
def wood(name,a,b,c,rough=.45,rot=(0,0,0),sx=1):
  m=N(name);v=m.co((1.2*sx,18,18),rot);f=m.noise(v,2.2,7,1.2)
  m.set(Base_Color=m.ramp(f,(.3,lin(a)),(.5,lin(b)),(.72,lin(c))),Roughness=rough,Coat_Weight=.15,Coat_Roughness=.3);m.bump(f,.12,.003);return m.m
def plain(name,col,rough=.5,**k): return N(name).set(Base_Color=lin(col),Roughness=rough,**k).m
def image(name,f,rough=.5,coat=0,sheen=0,bump=0):
  m=N(name);i=m.n('TexImage');i.image=bpy.data.images.load(f);m.set(Base_Color=i.outputs[0],Roughness=rough,Coat_Weight=coat,Coat_Roughness=.06,Specular_IOR_Level=.22,Sheen_Weight=sheen)
  if bump: m.bump(m.noise(m.co(),700,2),bump,.002)
  return m.m
m=N('wall');v=m.co();m.set(Base_Color=m.ramp(m.noise(v,1.1,6),(.3,lin('#e2d2b6')),(.7,lin('#eadcc3'))),Roughness=.92,Specular_IOR_Level=.2);m.bump(m.noise(v,38,8,.6),.22,.006);WALL=m.m
m=N('floor');v=m.co()
b=m.n('TexBrick',_Vector=v,_Color1=lin('#a9713f'),_Color2=lin('#8a5830'),_Mortar=lin('#3a2314'),_Scale=1,_Mortar_Size=.0016,_Brick_Width=1.7,_Row_Height=.15,_Bias=0.);b.offset=.37
g=m.noise(m.co((1.1,20,1)),2.4,8,1.1);mx=m.n('Mix',data_type='RGBA',blend_type='MULTIPLY');mx.inputs[0].default_value=.75
m.t.links.new(b.outputs[0],mx.inputs[6]);m.t.links.new(m.ramp(g,(.3,(.45,.38,.33,1)),(.65,(1.1,1.05,1,1))),mx.inputs[7])
m.set(Base_Color=mx.outputs[2],Roughness=.42,Coat_Weight=.12,Coat_Roughness=.25);m.bump(g,.1,.003);FLOOR=m.m
m=N('velvet');v=m.co();br=m.noise(v,5,5,1.6);c=m.ramp(br,(.25,lin('#452b1f')),(.75,lin('#533527')))
m.set(Base_Color=c,Roughness=.72,Sheen_Weight=m.ramp(br,(.3,(.6,)*3+(1,)),(.7,(.85,)*3+(1,))),Sheen_Roughness=.28,Sheen_Tint=lin('#a9775c'),Specular_IOR_Level=.15);m.bump(m.noise(v,420,2),.12,.0015);VELVET=m.m
RUST=plain('rust','#7c3225',.95,Sheen_Weight=.3)
BALL=fabric('boucle','#b7a48e','#dccdb8',.3,120,1,.95,90)
BLUE=fabric('throw','#86a5c6','#b4cbe2',.7,260,.8,.95,25)
RUG=plain('rug','#a89a7e',1)
WAL=wood('walnut','#4a2a17','#6f4427','#8a5a36',.42);WALV=wood('walnutv','#4a2a17','#6b4226','#835433',.42,(0,math.pi/2,0))
WIN=plain('inside','#3d2212',.6);OAK=wood('oak','#9a6c38','#b98a4e','#cfa263',.5)
m=N('burl');v=m.co((1,1,1));w=m.noise(v,5,6,2.5);vo=m.n('TexVoronoi',_Vector=m.n('Mix',data_type='VECTOR').outputs[1] if 0 else v,_Scale=17,_Randomness=1);vo.feature='SMOOTH_F1'
ad=m.n('Math',operation='ADD',_Value=w);ad.inputs[1].default_value=0;mu=m.n('Math',operation='MULTIPLY');m.t.links.new(vo.outputs[0],mu.inputs[0]);mu.inputs[1].default_value=.3;m.t.links.new(mu.outputs[0],ad.inputs[1])
sw=m.noise(m.n('CombineXYZ',_X=ad.outputs[0],_Y=w).outputs[0],4.5,7,.8)
m.set(Base_Color=m.ramp(sw,(.28,lin('#6b4020')),(.45,lin('#7f4f29')),(.58,lin('#936232')),(.75,lin('#754623'))),Roughness=.22,Coat_Weight=.7,Coat_Roughness=.08);BURL=m.m
RED=plain('redgloss','#b5121b',.1,Coat_Weight=1,Transmission_Weight=.25,Subsurface_Weight=.1)
m=N('leaf');m.set(Base_Color=m.ramp(m.noise(m.co(),14),(.3,lin('#33552a')),(.7,lin('#5f8a42'))),Roughness=.5,Transmission_Weight=0);LEAF=m.m
STEM=plain('stem','#4d6b34',.6);PINK=plain('pink','#d98aa6',.7,Subsurface_Weight=.2);PALE=plain('pale','#f0cfd3',.7,Subsurface_Weight=.2)
WHITE=plain('matwhite','#f6f3ea',.85);TRIM=plain('trim','#efe7d6',.45);PAGE=plain('page','#e9dfca',.9);IRON=plain('iron','#2b221c',.4)
SCAN=D+'scans/'
LUM={'rough_linen': [0.3644, 0.4332], 'natural_walnut_veneer': [0.1067, 0.2865], 'walnut_veneer': [0.1372, 0.1932], 'oak_veneer_01': [0.1733, 0.304], 'wood_floor': [0.0921, 0.1697]}
def scan(name,src,size,axes='xyz',cols=None,nrm=1,rough=(0,1),base=None,**k):
  """photographed material: axes says which object axis feeds each texture axis; cols recolours it dark to light"""
  m=N(name);c=m.n('TexCoord').outputs['Object'];add=m.n('VectorMath',operation='ADD');m.t.links.new(c,add.inputs[0]);rn=m.n('ObjectInfo').outputs['Random'];sc_=m.n('Math',operation='MULTIPLY',_Value=rn);sc_.inputs[1].default_value=7.3
  m.t.links.new(sc_.outputs[0],add.inputs[1]);sp=m.n('SeparateXYZ',_Vector=add.outputs[0]);cb=m.n('CombineXYZ')
  for i,a in enumerate(axes): m.t.links.new(sp.outputs['xyz'.index(a)],cb.inputs[i])
  mp=m.n('Mapping',_Vector=cb.outputs[0],_Scale=(1/size,)*3).outputs[0]
  def im(s,cs):
    i=m.n('TexImage',_Vector=mp);i.image=bpy.data.images.load(SCAN+src+'_'+s+'.jpg',check_existing=True);i.image.colorspace_settings.name=cs;i.projection='BOX';i.projection_blend=.15;return i.outputs[0]
  if base is None:
    d=im('d','sRGB')
    if cols:
      bw=m.n('RGBToBW',_Color=d).outputs[0];lo,hi=LUM[src];d=m.ramp(m.n('MapRange',_Value=bw,_From_Min=lo,_From_Max=hi).outputs[0],*[(i/(len(cols)-1),lin(q)) for i,q in enumerate(cols)])
    m.set(Base_Color=d)
  else: m.set(Base_Color=base(m))
  m.set(Roughness=m.n('MapRange',_Value=im('r','Non-Color'),_To_Min=rough[0],_To_Max=rough[1]).outputs[0],Normal=m.n('NormalMap',_Color=im('n','Non-Color'),_Strength=nrm).outputs[0],**k);return m.m
WAL=scan('walnut','walnut_veneer',1.3,'yxx',('#3a2114','#6b4329','#8d5f3d'),.6,(.15,.75),Coat_Weight=.08)
WALV=scan('walnutv','walnut_veneer',1.3,'xyz',('#3a2114','#6b4329','#8d5f3d'),.6,(.15,.75),Coat_Weight=.08)
OAK=scan('oak','oak_veneer_01',.7,'yxx',('#8a6234','#b58a52','#cfa76c'),.5,(.2,.8))
FLOOR=scan('floor','wood_floor',1.9,'yxx',('#6a482c','#8d6540','#ab8158'),.9,(.1,.85))
WALL=scan('wall','clay_plaster',2.2,'xyz',None,.55,(.5,1),base=lambda m:m.ramp(m.noise(m.co(),1.1,6),(.3,lin('#e3d6bf')),(.7,lin('#e9dec9'))),Specular_IOR_Level=.25)
BURL=scan('table','natural_walnut_veneer',.62,'xyz',('#3d1f0d','#8a5527','#b9803f','#c9935a'),.4,(.05,.45),Coat_Weight=.5,Coat_Roughness=.12)
GREEN=scan('green','rough_linen',.34,'xyz',('#1f3a2b','#365841','#4c7257'),1.0,(.6,1.1),Sheen_Weight=.35,Sheen_Roughness=.4,Sheen_Tint=lin('#8fb39b'),Specular_IOR_Level=.12)
BLUE=scan('blue','rough_linen',.25,'xyz',('#7d9cbf','#a5bfdb','#c3d6ea'),1.0,(.7,1.1),Sheen_Weight=.5)
def thin(name,col,em,mix):
  m=N(name);tr=m.n('BsdfTranslucent',_Color=lin(col));df=m.n('BsdfDiffuse',_Color=lin(col));a=m.n('MixShader',_Fac=mix);m.t.links.new(df.outputs[0],a.inputs[1]);m.t.links.new(tr.outputs[0],a.inputs[2])
  e=m.n('Emission',_Color=lin(col),_Strength=em);s=m.n('AddShader');m.t.links.new(a.outputs[0],s.inputs[0]);m.t.links.new(e.outputs[0],s.inputs[1]);m.t.links.new(s.outputs[0],m.t.nodes['Material Output'].inputs[0]);return m.m
SHEER=thin('sheer','#f3e8d2',.0,.42);PAPER=thin('paper','#f6ecd8',.02,.5)
# ---- geometry
def obj(name,vs,fs,mat,smooth=True,uv=None,mx=None):
  me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in vs],[],fs);me.materials.append(mat)
  if uv:
    l=me.uv_layers.new()
    for lo in me.loops: l.data[lo.index].uv=uv[lo.vertex_index]
  if name in('band','seat','arm'):
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);(bm.calc_volume(signed=True)<0 and bmesh.ops.reverse_faces(bm,faces=bm.faces[:]));bm.to_mesh(me);bm.free()
  if smooth: me.shade_smooth()
  o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
  if mx: o.matrix_world=mx
  return o
def grid(nu,nv,f,name,mat,uv=True,wrap=False,**k):
  vs=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];a=nu+1
  return obj(name,vs,[(j*a+i,j*a+i+1,j*a+a+i+1,j*a+a+i) for j in range(nv) for i in range(nu)],mat,uv=[(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)] if uv else None,**k)
def soft(c,s,r,mat,puff=0,wr=0,cuts=34,mx=None,name='soft'):
  """rounded box, centre c, size s (metres), optional swelling and wrinkles"""
  bm=bmesh.new();bmesh.ops.create_cube(bm,size=2);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=cuts,use_grid_fill=True)
  h=V(s)/2;r=min(r,min(h)*.999)
  for v in bm.verts:
    t=v.co.copy()
    # pack vertices into the rounded edges
    p=V([math.copysign(h[i]-r+(abs(t[i])-.7)/.3*r if abs(t[i])>.7 else abs(t[i])/.7*(h[i]-r),t[i]) for i in range(3)])
    q=V([max(-(h[i]-r),min(h[i]-r,p[i])) for i in range(3)]);n=(p-q)
    n=n.normalized() if n.length>1e-9 else V((0,0,1))
    k=sorted([1-abs(t[i])**2.5 for i in range(3)]);w=k[2]*k[1]
    v.co=q+n*(r+puff*w+(wr*(noise.noise((q+V(c))*7)+.5*noise.noise((q+V(c))*17)) if wr else 0))+V(c)
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(mat);me.shade_smooth()
  o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
  if mx:o.matrix_world=mx
  return o
def box(x,y,w,h,z,d,mat,r=3,name='box'):
  c=P(x+w/2,y+h/2,z+d/2);bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
  for v in bm.verts: v.co=V((v.co.x*w*U,v.co.y*d*U,v.co.z*h*U))
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(mat)
  o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);o.location=c
  if r:
    b=o.modifiers.new('b','BEVEL');b.width=r*U;b.segments=3
  return o
def plane(name,a,b,c,mat):  # a origin (bottom left), b right, c up
  return obj(name,[a,b,b+c-a,c],[(0,1,2,3)],mat,False,[(0,0),(1,0),(1,1),(0,1)])
def sweep(pts,prof,mat,up=V((0,0,1)),closed=False,mx=None,name='sweep'):
  n=len(pts);k=len(prof);vs=[]
  for i,p in enumerate(pts):
    t=((pts[(i+1)%n] if closed or i<n-1 else p)-(pts[i-1] if closed or i else p)).normalized();s=t.cross(up).normalized();w=s.cross(t)
    vs+=[p+s*a+w*b for a,b in prof]
  fs=[(i*k+j,i*k+(j+1)%k,((i+1)%n)*k+(j+1)%k,((i+1)%n)*k+j) for i in range(n if closed else n-1) for j in range(k)]
  if not closed: fs+=[tuple(range(k))[::-1],tuple(range((n-1)*k,n*k))]
  o=obj(name,vs,fs,mat,mx=mx);return o
def rrect(w,h,r,s=7): return [(sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a)) for q,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for a in [math.pi/2*(q+i/s) for i in range(s+1)]]
def tube(pts,r,mat,res=3,name='tube',mx=None):
  c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=min(4,len(pts))
  for q,p in zip(s.points,pts): q.co=(*p,1)
  c.materials.append(mat);o=bpy.data.objects.new(name,c);sc.collection.objects.link(o)
  if mx:o.matrix_world=mx
  return o
def ball(c,r,mat,s=(1,1,1),seg=32,name='ball'):
  bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r)
  for v in bm.verts:v.co=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(mat);me.shade_smooth();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);o.location=c;return o
# ---- simulation and fibres
import numpy as np
def bake(o):
  dg=bpy.context.evaluated_depsgraph_get();return bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg)
def run(frames,objs,grav=False):
  sc.use_gravity=grav;sc.frame_start=1;sc.frame_end=frames
  for o in objs:
    c=[m for m in o.modifiers if m.type=='CLOTH'][0];c.point_cache.frame_start=1;c.point_cache.frame_end=frames
  t_=time.time()
  for f in range(1,frames+1): sc.frame_set(f)
  print('sim',[o.name for o in objs],round(time.time()-t_,1),flush=True)
  for o in objs:
    me=bake(o);o.modifiers.clear();o.data=me;me.shade_smooth()
  sc.frame_set(1)
def cloth(o,press=0,shrink=0,bend=.5,tens=15,mass=.3,coll=False,pin=None):
  c=o.modifiers.new('c','CLOTH');q=c.settings;q.quality=7;q.mass=mass;q.tension_stiffness=q.compression_stiffness=tens;q.shear_stiffness=tens*.4;q.bending_stiffness=bend;q.air_damping=2
  q.tension_damping=q.compression_damping=8
  if press: q.use_pressure=True;q.uniform_pressure_force=press
  q.shrink_min=shrink;c.collision_settings.use_collision=coll;c.collision_settings.use_self_collision=coll;c.collision_settings.distance_min=.004;c.collision_settings.self_distance_min=.004
  if pin: q.vertex_group_mass=pin
  return o
def fuzz(o,dens,ln,rad,mat,curl=0,lay=0,pts=5,seed=1,keep=None,grav=0,up=False):
  """real fibres grown on a surface"""
  me=bake(o);mx=np.array(o.matrix_world);me.calc_loop_triangles();n=len(me.vertices);co=np.empty(n*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@mx[:3,:3].T+mx[:3,3]
  t=np.empty(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('vertices',t);t=t.reshape(-1,3);a,b,c=co[t[:,0]],co[t[:,1]],co[t[:,2]]
  nr=np.cross(b-a,c-a);ar=np.linalg.norm(nr,axis=1);nr/=np.maximum(ar,1e-12)[:,None];ar/=2
  g=np.random.default_rng(seed);N_=int(ar.sum()*dens);i=g.choice(len(t),N_,p=ar/ar.sum());u=g.random((N_,2));fl=u.sum(1)>1;u[fl]=1-u[fl]
  p=a[i]+(b-a)[i]*u[:,:1]+(c-a)[i]*u[:,1:];d=nr[i]
  if up: d=np.where(d[:,2:]<0,-d,d)
  if keep is not None: k=keep(p,d);p,d=p[k],d[k];N_=len(p)
  s1=np.cross(d,g.normal(size=(N_,3)));s1/=np.linalg.norm(s1,axis=1)[:,None];s2=np.cross(d,s1);L=ln*g.uniform(.5,1.2,(N_,1));ph=g.uniform(0,6.28,(N_,1))
  P_=np.empty((N_,pts,3),'f')
  for k in range(pts):
    f=k/(pts-1)
    if curl: q=p+d*(L*.55*math.sin(f*math.pi*.8)+rad)+s1*curl*(np.cos(f*5+ph)-np.cos(ph))+s2*curl*(np.sin(f*5+ph)-np.sin(ph))
    else: q=p+d*L*f+s1*L*lay*f*f
    q[:,2]-=grav*f*f;P_[:,k]=q
  h=bpy.data.hair_curves.new('fuzz');h.add_curves([pts]*N_);h.position_data.foreach_set('vector',P_.reshape(-1))
  at=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');at.data.foreach_set('value',np.tile(np.linspace(1,.55,pts)*rad,N_).astype('f'))
  h.materials.append(mat);ho=bpy.data.objects.new('fuzz',h);sc.collection.objects.link(ho);return ho
def fibre(name,a,b,c,rough=.85,sheen=.3):
  m=N(name);x=m.n('HairInfo').outputs['Random'];m.set(Base_Color=m.ramp(x,(0,lin(a)),(.5,lin(b)),(1,lin(c))),Roughness=rough,Specular_IOR_Level=.15,Sheen_Weight=sheen);return m.m
# ---- shell
plane('wall',P(-3600,FL,0),P(CO,FL,0),P(-3600,-1300,0),WALL)
plane('floor',P(-3600,FL,5200),P(CO,FL,5200),P(-3600,FL,0),FLOOR)
plane('right',P(CO,FL,0),P(CO,FL,5200),P(CO,-1300,0),WALL)
box(-3600,2072,CO+3600,128,0,16,TRIM,4);box(-3600,2186,CO+3600,14,0,28,TRIM,5)
plane('ceil',P(-3600,-1300,5200),P(CO,-1300,5200),P(-3600,-1300,0),TRIM);plane('left',P(-3600,FL,5200),P(-3600,FL,0),P(-3600,-1300,5200),WALL)
# sheer curtain down the window wall
grid(700,24,lambda u,v:P(CO-95+34*math.sin(u*190+.8*math.sin(u*23))*(1-.25*v)+14*noise.noise(V((u*40,v*2,3))),FL-10-v*3400,150+u*4200),'curtain',SHEER,False)
# nanimarquina Stem rug, 9 x 13 ft, traced: two pile heights
MK=np.load(T+'rug.npy');RX,RZ,RW,RD=-500,430,3169,2194
def mk(k,x,y):   # metres to mask
  i=np.clip(((-np.asarray(y)/U-RZ)/RD*900).astype(int),0,899);j=np.clip(((np.asarray(x)/U-RX)/RW*1300).astype(int),0,1299);return MK[k][899-i,1299-j]
def rg(u,v):
  p=P(RX+u*RW,FL,RZ+v*RD);e=.0005;s_=[mk(1,p.x*1.0,p.y)*1]
  ed=u in(0,1) or v in(0,1);p.z=-.004 if ed or not mk(1,p.x,p.y) else (.009 if mk(0,p.x,p.y) else .005);return p
RUGO=grid(420,290,rg,'rug',plain('rug','#4a2016',1),False)
GL=N('glass');fr=GL.n('Math',operation='MULTIPLY',_Value=GL.n('Fresnel',_IOR=1.38).outputs[0]);fr.inputs[1].default_value=.1;mx_=GL.n('MixShader',_Fac=fr.outputs[0]);GL.t.links.new(GL.n('BsdfTransparent').outputs[0],mx_.inputs[1]);GL.t.links.new(GL.n('BsdfGlossy',_Roughness=.03).outputs[0],mx_.inputs[2]);GL.t.links.new(mx_.outputs[0],GL.t.nodes['Material Output'].inputs[0])
# ---- frames
# wood: past client work, black: websites and desktop apps, white: phone apps, none: the studio's own print on a board
WOOD=scan('wdf','walnut_veneer',1.3,'yxx',('#5c3720','#94613a','#b98a5a'),.5,(.2,.8));FRAME={'wood':(WOOD,15,34),'black':(plain('frameblack','#191817',.42),5,34),'white':(plain('mw','#f2eee4',.35),15,34)}
for f in json.load(open(T+'frames.json')):
  x,y,w,h,mt,n=f['x'],f['y'],f['w'],f['h'],f['m'],f['n'];img=image('a-'+n,T+'p-'+n+'.png',.5,.06)
  if f['k']=='none':
    box(x,y,w,h,4,20,plain('board','#b8321f',.5),1.5);plane(n,P(x,y+h,24.8),P(x+w,y+h,24.8),P(x,y,24.8),img);continue
  mat,b,dp=FRAME[f['k']]
  box(x,y,w,b,6,dp,mat,2.5);box(x,y+h-b,w,b,6,dp,mat,2.5);box(x,y+b,b,h-2*b,6,dp,mat,2.5);box(x+w-b,y+b,b,h-2*b,6,dp,mat,2.5)
  box(x+b,y+b,w-2*b,h-2*b,8,10,WHITE,0);a=b+mt
  g_=plane('glass',P(x+b,y+h-b,27),P(x+w-b,y+h-b,27),P(x+b,y+b,27),GL.m);g_.visible_shadow=False
  plane(n,P(x+a,y+h-a,19),P(x+w-a,y+h-a,19),P(x+a,y+a,19),img)
SP=[image('sp1',T+'sp1.png',.6),image('cover',T+'cover.png',.42)]
def stack(x,yb,z):                                         # a square book with five magazines face up on it, "About us" on top, all spines towards the viewer
  def bk(w,h,d,ry,z0,mat,t,n,off=V((0,0,0))):                            # cover boards (or a soft cover) of thickness t around the pages
    R=M.Translation(P(x,yb,z)+off)@M.Rotation(ry,4,'Z');e=4 if t>2 else .5
    if t<2: q=box(0,0,2,h-.6,0,d-1,mat,.3);q.name=n;q.matrix_world=R@M.Translation(V((-w/2+1.02,0,z0+h/2))*U)      # a magazine's cover wraps round its fold
    for ww,hh,dd,mm,cz in ((w,t,d,mat,t/2),(w-2*e,h-2*t,d-2*e,PAGE,h/2),(w,t,d,mat,h-t/2)):
      q=box(0,0,ww,hh,0,dd,mm,min(1.5,t/3));q.name=n;q.matrix_world=R@M.Translation(V((0,0,z0+cz))*U)
    return R
  w,h=370,38;R=bk(w,h,w,.3,0,plain('bk1','#23211f',.6),4.5,'book')
  q=plane('book',V((-w/2,-w/2-.6,0))*U,V((w/2,-w/2-.6,0))*U,V((-w/2,-w/2-.6,h))*U,SP[0]);q.matrix_world=R
  # the magazines, bottom one first: cover, colour of the fold, thickness, then how far along and back from the middle. All their spines run along the book's
  for k,(tx,c,t,a,b) in enumerate((('m-qadium','#e9b949',5,10,-10),('m-nugget','#77b8f8',4,-12,-5),('m-doorpost','#f3dccb',6,7,-7),('m-househuntkit','#ece5d6',4,-6,-2),('cover','#b3261e',4,0,0))):
    w,d=181.4,238.9;n='mag' if tx=='cover' else 'book'
    R=bk(w,t,d,.3+math.pi/2,h,plain('c-'+tx,c,.5),.6,n,M.Rotation(.3,4,'Z')@V((a*U,b*U,0)))
    q=plane(n,V((-w/2,-d/2,h+t+.3))*U,V((w/2,-d/2,h+t+.3))*U,V((-w/2,d/2,h+t+.3))*U,SP[1] if tx=='cover' else image(tx,T+tx+'.png',.42));q.matrix_world=R
    h+=t+.5
# ---- channel-tufted modular sofa along the window: arm at the picture wall, open end towards the viewer
SX,SZ,SL,SDp=2836,70,2020,872;CHD=1144;ar=SZ+SL
def quilt(x0,x1,y0,y1,z0,z1,rad,sx,sz=(),A=15,groove=17,nm='soft',bulge=6):
  """rounded upholstered block. sx: seams across the length, sz: seams along it (top only). all in room units"""
  h=V(((z1-z0)/2,(x1-x0)/2,(y1-y0)/2));c=V((SX-(z0+z1)/2,0,0));bm=bmesh.new();bmesh.ops.create_cube(bm,size=2);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=92,use_grid_fill=True)
  L=x1-x0
  def ch(p,seams,lo,hi):      # pillow between seams, sharp valley at each
    e=[lo]+list(seams)+[hi];g=0
    for q,w in zip(e,e[1:]):
      if q<=p<=w: t=(p-q)/(w-q);g=abs(math.sin(math.pi*t))**.42 if q!=lo and w!=hi else (math.sin(math.pi/2*(1-t)) if q==lo and w!=hi else math.sin(math.pi/2*t) if w==hi and q!=lo else 1)**.42 if 0<t<1 else 0
    if g==0 and not(any(abs(p-s)<1 for s in seams)): g=1
    d=min([abs(p-s) for s in seams] or [999]);return g,math.exp(-(d/7)**2)
  pos=[]
  for v in bm.verts:
    t=v.co;p=V([math.copysign(h[i]-rad+(abs(t[i])-.72)/.28*rad if abs(t[i])>.72 else abs(t[i])/.72*(h[i]-rad),t[i]) for i in range(3)])
    q=V([max(-(h[i]-rad),min(h[i]-rad,p[i])) for i in range(3)]);n=p-q;n=n.normalized() if n.length>1e-6 else V((0,0,1))
    along=p.y+(x0+x1)/2;out=(z0+z1)/2-p.x    # distance out from the window
    gx,vx=ch(along,sx,x0,x1);gz,vz=ch(out,sz,z0,z1) if sz else (1,0)
    wy=min(1,abs(n.y)**2*1.0);top=max(0,n.z)**1.5
    o=(A*gx-groove*vx)*(1-wy)+(A*(gz-1)-groove*vz)*max(top,wy if sz else 0)
    a_,b_,c_=[(1-min(1,abs(p[i])/h[i])**2.2)**2 for i in range(3)];bl=bulge*(a_*b_+b_*c_+c_*a_)      # swells towards the middle of each side, measured on the block itself or it bunches into a ridge
    wr=2.2*noise.noise(V((along*.018,out*.018,p.z*.018)))+1.1*noise.noise(V((along*.05,out*.05,p.z*.05)))
    w=q+n*(rad+o+bl+wr);v.co=P(SX-((z0+z1)/2-w.x),(y0+y1)/2-w.z,SZ+(x0+x1)/2+w.y)
  for v in bm.verts: pass
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
  me=bpy.data.meshes.new(nm);bm.to_mesh(me);bm.free();me.materials.append(GREEN);me.shade_smooth();ob=bpy.data.objects.new(nm,me);sc.collection.objects.link(ob)
  s_=ob.modifiers.new('s','SUBSURF');s_.levels=1;s_.render_levels=1;return ob
M1=762
for x0,x1,back,dp_,nm in((0,M1,(0,M1),CHD,'seatA'),(M1+8,SL,(M1+8,1580),SDp,'seatB')):
  quilt(x0+30,x1-30,2124,2192,24,dp_-52,30,(),A=0,bulge=2,nm='plinth')
  n=max(2,round((x1-x0-230)/255));sm=[x0+115+(x1-x0-230)*i/n for i in range(n+1)]
  quilt(x0+(14 if x0==0 else 2),x1-(2 if x0==0 else 14),1888,2132,8,dp_-18,104,sm,(330,590,850) if dp_>900 else (330,610),nm=nm)
  b0,b1=back;n=max(2,round((b1-b0-230)/245));sb_=[b0+115+(b1-b0-230)*i/n for i in range(n+1)]
  quilt(b0+(14 if x0==0 else 2),b1-14,1644,1940,10,225,76,sb_,nm='back')
quilt(14,225,1648,1940,120,700,76,(),(),nm='armq')
# cushions
def pillow(c,s,mat,R,frill,th=.075):
  mx=M.Translation(c)@R
  q=54;vs=[];fs=[];uv=[];ix={}
  for sg in(1,-1):
    for j in range(q+1):
      for i in range(q+1):
        e=i in(0,q) or j in(0,q)
        if e and sg<0: continue
        ix[sg,i,j]=len(vs);vs.append(((i/q-.5)*s*1.06,-sg*(.0 if e else .004),(j/q-.5)*s*1.06));uv.append((i/q,j/q))
    g_=lambda i,j:ix.get((sg,i,j),ix.get((1,i,j)))
    for j in range(q):
      for i in range(q):
        f=(g_(i,j),g_(i+1,j),g_(i+1,j+1),g_(i,j+1));fs.append(f if sg>0 else f[::-1])
  o=obj('pillow',vs,fs,mat,uv=uv);cloth(o,press=5.5,shrink=-.02,bend=.25,tens=22,mass=.25);run(34,[o])
  rim=[ix[1,i,0] for i in range(q)]+[ix[1,q,j] for j in range(q)]+[ix[1,i,q] for i in range(q,0,-1)]+[ix[1,0,j] for j in range(q,0,-1)]
  E=[o.data.vertices[k].co.copy() for k in rim];nE=len(E);o.matrix_world=mx
  sub=o.modifiers.new('s','SUBSURF');sub.levels=sub.render_levels=1
  n=nE*5;vs=[];fs=[]
  for i in range(n):
    t=i/5;k=int(t);w_=t-k;p=E[k%nE].lerp(E[(k+1)%nE],w_);tn=(E[(k+2)%nE]-E[(k-2)%nE]);out=V((tn.z,0,-tn.x)).normalized()
    wv=math.sin(i*.74+2.2*noise.noise(V((i*.03,0,5))))
    for k in range(5):
      z_=k/4;vs.append(p+out*(.036*z_-.002)+V((0,1,0))*wv*.013*z_**.7+tn.normalized()*.006*z_*math.sin(i*.37))
  fs=[(i*5+k,((i+1)%n)*5+k,((i+1)%n)*5+k+1,i*5+k+1) for i in range(n) for k in range(4)]
  obj('frill',vs,fs,frill,mx=mx);PIL.append(o)
PIL=[]
R=lambda x,y,z:M.Rotation(z,4,'Z')@M.Rotation(x,4,'X')@M.Rotation(y,4,'Y')
pillow(P(2500,1706,440),.42,image('stripe',T+'stripe.png',.9,0,.3,.3),R(-.22,.12,-.5),plain('fr1','#1f8a4c',.9))
pillow(P(2400,1712,560),.40,image('sun',T+'sun.png',.9,0,.3,.3),R(-.3,-.13,-.62),plain('fr2','#d9882f',.9))
# throw over the near arm
ar=SZ+SL-107.5
BL=plain
o=grid(40,116,lambda u,v:P(2700-v*1010,1835+6*math.sin(u*9),SZ+1640+u*290+8*math.sin(v*9)),'throw',BLUE,False)
cols=[]
for q in [q for q in sc.objects if q.name in('seatB','plinth.001')]:
  me_=bake(q).copy();w_=bpy.data.objects.new('kol',me_);sc.collection.objects.link(w_);d_=w_.modifiers.new('d','DECIMATE');d_.ratio=.08
  m2=bake(w_);w_.modifiers.clear();w_.data=m2;w_.modifiers.new('k','COLLISION');w_.collision.thickness_outer=.004;w_.collision.cloth_friction=25;cols.append(w_)
cloth(o,bend=.05,tens=10,mass=.35,coll=True,shrink=-.03);run(44,[o],True)
for q in cols: bpy.data.objects.remove(q)
THROW=o;sub=o.modifiers.new('s','SUBSURF');sub.levels=sub.render_levels=1;so_=o.modifiers.new('t','SOLIDIFY');so_.thickness=.006;so_.offset=1
for e_ in(0,116):
  for i in range(41):
    for _ in(0,1,2):
      p=o.data.vertices[e_*41+i].co+V((random.uniform(-.004,.004),0,.003));k=V((random.uniform(-.014,.014),random.uniform(-.012,.004) if e_ else random.uniform(-.004,.02),0))
      tube([p,p+k*.4+V((0,0,-.045)),p+k+V((0,0,-.12 if e_ else -.01))],.0024,BLUE,1)
# ---- womb chair
A=M.Translation(P(126,FL-15,642))@M.Rotation(math.radians(-62),4,'Z')
# the rim, from the middle of the back round to the middle of the front lip, and three rings inside it
H=[[(-.465,0,.888),(-.43,0,.72),(-.35,0,.50),(-.22,0,.30)],
[(-.462,.20,.882),(-.425,.15,.72),(-.345,.12,.50),(-.22,.07,.295)],
[(-.452,.345,.862),(-.41,.26,.69),(-.335,.20,.48),(-.21,.12,.29)],
[(-.428,.435,.79),(-.38,.34,.63),(-.31,.255,.45),(-.19,.155,.285)],
[(-.378,.47,.68),(-.335,.395,.57),(-.27,.30,.415),(-.165,.18,.28)],
[(-.315,.503,.58),(-.27,.43,.512),(-.215,.335,.38),(-.13,.20,.272)],
[(-.215,.505,.522),(-.185,.435,.492),(-.14,.352,.365),(-.09,.21,.266)],
[(-.08,.487,.503),(-.07,.42,.487),(-.05,.35,.355),(-.03,.215,.26)],
[(.06,.475,.503),(.045,.40,.478),(.04,.34,.345),(.03,.21,.257)],
[(.185,.445,.492),(.15,.385,.455),(.11,.325,.325),(.08,.20,.254)],
[(.262,.39,.415),(.22,.335,.36),(.175,.285,.285),(.12,.18,.252)],
[(.315,.315,.308),(.27,.275,.283),(.22,.22,.26),(.145,.14,.25)],
[(.362,.18,.277),(.315,.16,.263),(.25,.12,.253),(.165,.07,.248)],
[(.377,0,.272),(.33,0,.26),(.26,0,.251),(.17,0,.247)]]
loop=H+[[(x,-y,z) for x,y,z in r_] for r_ in H[-2:0:-1]];nl=len(loop)
vs=[V(loop[i][k]) for k in range(4) for i in range(nl)]+[V((-.02,0,.25))]
fs=[(k*nl+i,k*nl+(i+1)%nl,(k+1)*nl+(i+1)%nl,(k+1)*nl+i) for k in range(3) for i in range(nl)]+[(3*nl+i,3*nl+i+1,3*nl+(i+2)%nl,4*nl) for i in range(0,nl,2)]
ORB=plain('orb','#a8431a',.95,Sheen_Weight=.3)
sh=obj('wshell',vs,fs,ORB,mx=A)
bm=bmesh.new();bm.from_mesh(sh.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(sh.data);bm.free();sh.data.shade_smooth()
for t_,k in(('SUBSURF',2),('SOLIDIFY',0),('SUBSURF',2)):
  mo=sh.modifiers.new(t_,t_)
  if k: mo.levels=mo.render_levels=k
  else: mo.thickness=.036;mo.offset=0
def cush(a,b_,h,loc,tilt,nm,e=.33,crown=.25):
  T_=A@M.Translation(V(loc))@M.Rotation(tilt,4,'Y');sg=lambda x,p:math.copysign(abs(x)**p,x)
  def f(u,v):
    t=u*2*math.pi;q=(v-.5)*math.pi;c=abs(math.cos(q))**.55;x,y=c*sg(math.cos(t),e),c*sg(math.sin(t),e)
    z=h*sg(math.sin(q),.75)*(1+crown*(1-x*x)*(1-y*y))+.003*noise.noise(V((x*3,y*3,q)));return V((a*x,b_*y,z))
  o=grid(120,60,f,nm,ORB,False,mx=T_);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.calc_volume(signed=True)<0 and bmesh.ops.reverse_faces(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.shade_smooth()
  tube([T_@V((a*1.008*sg(math.cos(t),e),b_*1.008*sg(math.sin(t),e),0)) for t in [i*2*math.pi/96 for i in range(97)]],.0042,ORB,2);return o
SC=cush(.285,.295,.047,(.085,0,.348),-.06,'wseat');BC_=cush(.145,.215,.062,(-.235,0,.515),math.pi/2-.42,'wback')
CH=N('chrome').set(Base_Color=(.82,.82,.84,1),Metallic=1,Roughness=.07).m
for sg in(1,-1):
  p=lambda x,y,z:A@V((x,sg*y,z))
  tube([p(.275,.335,.006),p(.25,.305,.11),p(.215,.262,.222)],.0085,CH,4);tube([p(-.385,.375,.006),p(-.30,.392,.20),p(-.195,.412,.412)],.0085,CH,4)
  tube([p(.215,.262,.222),p(.10,.275,.222),p(-.03,.315,.255),p(-.13,.372,.325),p(-.195,.412,.412)],.0075,CH,4)
  for q in((.275,.335,.004),(-.385,.375,.004)): ball(p(*q),.016,CH,(1,1,.35),20)
tube([A@V((.215,-.262,.221)),A@V((.215,0,.217)),A@V((.215,.262,.221))],.0075,CH,4)
WOMB=[sh,SC,BC_]
# ---- coffee table, books, vase
# Pinna, 35in round: 88.9 across, 33.7 high
m=N('stone');v=m.co();n1=m.noise(v,3,9,.9);n2=m.noise(v,26,8,.8);ad=m.n('Math',operation='MULTIPLY_ADD',_Value=n2);ad.inputs[1].default_value=.35;m.t.links.new(n1,ad.inputs[2])
m.set(Base_Color=m.ramp(ad.outputs[0],(.45,lin('#6a6154')),(.60,lin('#8f826e')),(.72,lin('#a69882')),(.85,lin('#83765f'))),Roughness=m.ramp(n2,(.3,(.22,)*3+(1,)),(.7,(.38,)*3+(1,))),Specular_IOR_Level=.5);STONE=m.m
def pinna(TC,TR,TH,rot):
  tt=.026;f_=TR/.4445
  def top(u,v):
    a_=u*2*math.pi;k=v*4
    if k<1: r_,z_=(TR-tt/2)*k,TH
    elif k<3: q=(k-1)/2*math.pi;r_,z_=TR-tt/2+tt/2*math.sin(q),TH-tt/2+tt/2*math.cos(q)
    else: r_,z_=(TR-tt/2)*(4-k),TH-tt
    return TC+V((r_*math.cos(a_),r_*math.sin(a_),z_))
  o=grid(180,40,top,'top',STONE,False);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.shade_smooth()
  ht=TH-tt
  def slab(pts,th,mx,nm='fin'):
    k=len(pts);vs=[V((x,s*th/2,z)) for s in(-1,1) for x,z in pts];fs=[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i+k,(i+1)%k+k,(i+1)%k,i) for i in range(k)]
    o=obj(nm,vs,fs,WALV,False,mx=mx);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free()
    q=o.modifiers.new('b','BEVEL');q.width=.005;q.segments=4;q.limit_method='ANGLE';q.angle_limit=math.radians(40);o.data.shade_smooth();return o
  for k in range(4):
    R_=M.Translation(TC)@M.Rotation(math.radians(rot+90*k),4,'Z');c_=[(f_*.283-.022+.022*math.cos(t),.030-.022*math.sin(t)) for t in [math.pi/2*(1-i/6) for i in range(7)]]
    slab([(.017,.008)]+c_+[(f_*.178,ht-.03),(f_*.30,ht-.016),(f_*.305,ht),(.017,ht)],.034,R_)
  for z in(.075,ht-.03): slab([(-.03,z-.02),(.03,z-.02),(.03,z+.02),(-.03,z+.02)],.03,M.Translation(TC)@M.Rotation(math.radians(rot),4,'Z'),'tie')
pinna(P(1142,FL-13,1340),.597,.406,30)        # 47in, 16in high
pinna(P(560,FL-13,1560),.4445,.337,52)       # 35in, 13 1/4in high, its edge tucked under the larger one
stack(1210,FL-13-.406/U-.5,1300)
print('model',round(time.time()-T0),flush=True)
# ---- fibres
FR=fibre('fr','#b0440f','#d8601f','#ee8644');FT=fibre('ft','#7f9fc2','#a3bddb','#c9dbee');FG=fibre('fg','#b3a489','#cdc0a6','#e3d9c4')
for o in WOMB: fuzz(o,QF*170000,.006,.00042,FR,curl=.0032,pts=6)
fuzz(THROW,QF*130000,.014,.00013,FT,lay=1.3,pts=5)
ins=lambda p,d:(p[:,2]>.003)&mk(1,p[:,0],p[:,1])
fuzz(RUGO,QF*210000,.0125,.00105,fibre('rh','#581e19','#762c26','#903f36'),lay=.45,pts=4,up=True,keep=lambda p,d:ins(p,d)&mk(0,p[:,0],p[:,1]))
fuzz(RUGO,QF*210000,.0065,.00105,fibre('rl','#8c4438','#a55a4c','#b97162'),lay=.5,pts=4,up=True,seed=2,keep=lambda p,d:ins(p,d)&~mk(0,p[:,0],p[:,1]))
# ---- Nelson Cigar Lotus floor lamp, large: 61 1/2in high, 15in across, brushed nickel base
NI=N('nickel').set(Base_Color=(.62,.61,.59,1),Metallic=1,Roughness=.3).m
LSH=thin('lshade','#f8f6ef',.03,.38)
LP=P(-618,FL-1,612);LH=1.562;SH=.833;RB=28
def cigar(u,v):
  t=v;q=(t-.54)/(.54 if t<.54 else .46);r_=.190-(.190-(.074 if t<.54 else .080))*abs(q)**2.05
  a_=u*2*math.pi;f_=(u*RB)%1;r_*=1-.022*math.sin(math.pi*f_)**.8        # the skin pulls in a little between the wires
  return LP+V((r_*math.cos(a_),r_*math.sin(a_),LH-t*SH))
o=grid(RB*10,90,cigar,'lshade',LSH,False)
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.shade_smooth()
for k in range(RB):
  c_=[cigar(k/RB,j/30)+V((math.cos(k/RB*2*math.pi),math.sin(k/RB*2*math.pi),0))*.0002 for j in range(31)];tube(c_,.0006,plain('lrib','#e6e2d6',.7),1,'lcap')
def disc(z0,z1,r_,nm,mat):
  bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=96,radius1=r_,radius2=r_,depth=z1-z0);me=bpy.data.meshes.new(nm);bm.to_mesh(me);bm.free();me.materials.append(mat);o=bpy.data.objects.new(nm,me);sc.collection.objects.link(o);o.location=LP+V((0,0,(z0+z1)/2));m_=o.modifiers.new('b','BEVEL');m_.width=min(.003,(z1-z0)*.3);m_.segments=3;me.shade_smooth();m_.limit_method='ANGLE';return o
disc(LH-.004,LH,.076,'lcap',NI);disc(LH-SH-.004,LH-SH+.002,.082,'lcap',NI);disc(0,.016,.1207,'lbase',NI)
disc(.016,LH-SH,.0065,'lpole',NI)
for q in [q for q in sc.objects if q.name.split('.')[0] in('pillow','frill')]: bpy.data.objects.remove(q)      # no cushions on the sofa
# ---- paper lantern
lc=P(2840,-136,700);Rl=375*U
o=ball(lc,Rl,PAPER,(1,1,.95),192,'lantern')
for v in o.data.vertices:
  z=v.co.z/(Rl*.95);v.co*=1-.02*(1-abs(math.sin(z*26)))**2;v.co*=1+.006*noise.noise(v.co*9)
tube([lc+V((0,0,Rl*.9)),lc+V((0,0,2.5))],.004,IRON)
# ---- light
def area(loc,tgt,sx,sy,e,col,cam=False):
  l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=cam;o.visible_glossy=True;return o
win=[area(P(CO-150,700,1900),P(800,1100,1000),3.6,3.0,265,(1,.95,.88)),
  area(P(CO-20,500,2100),P(0,500,2100),4.6,3.6,26,(1,.95,.86))]
area(P(-1500,-900,3800),P(900,1300,300),3.5,3.0,34,(.93,.96,1))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,.97,.93,1);w.node_tree.nodes['Background'].inputs[1].default_value=.33
l=bpy.data.lights.new('sun','SUN');l.energy=6.5;l.angle=.018;l.color=(1,.84,.6);so=bpy.data.objects.new('sun',l);sc.collection.objects.link(so)
tgt=P(2230,1050,0);src=V((.40,-2.9,1.45)).normalized();so.rotation_euler=src.to_track_quat('Z','Y').to_euler()
m=N('gobo');i=m.n('TexImage');i.image=bpy.data.images.load(T+'gobo.png');i.extension='CLIP';mx=m.n('MixShader',_Fac=i.outputs[0]);m.t.links.new(m.n('BsdfDiffuse',_Color=(0,0,0,1)).outputs[0],mx.inputs[1]);m.t.links.new(m.n('BsdfTransparent').outputs[0],mx.inputs[2]);m.t.links.new(mx.outputs[0],m.t.nodes['Material Output'].inputs[0])
ct=tgt+src*3.2;rt=src.cross(V((0,0,1))).normalized()*-1;up=rt.cross(src).normalized()*(1 if rt.cross(src).z>0 else -1)
vs=[];uv=[];fs=[]
for a in(-9,-.95,.95,9):
  for b_ in(-9,-1.15,1.15,9): vs.append(ct+rt*a+up*b_);uv.append((.5+a/1.9 if abs(a)<2 else (0 if a<0 else 1),.5+b_/2.3 if abs(b_)<2 else(0 if b_<0 else 1)))
bk=N('black').set(Base_Color=(0,0,0,1)).m
for i_ in range(3):
  for j in range(3):
    q=[i_*4+j,i_*4+j+4,i_*4+j+5,i_*4+j+1];o=obj('gobo',[vs[k] for k in q],[(0,1,2,3)],m.m if i_==j==1 else bk,False,[uv[k] for k in q])
    o.visible_camera=o.visible_diffuse=o.visible_glossy=o.visible_transmission=False
    # only the sun should see it
# the window lights stand so close to the sheer curtain that they cut across its folds in hard spikes, so they skip it: it glows softly from behind instead
crt=[q for q in sc.objects if q.name.split('.')[0]=='curtain'];nc=bpy.data.collections.new('notcurtain');[nc.objects.link(q) for q in sc.objects if q.type in('MESH','CURVE','CURVES') and q not in crt]
for q in win: q.light_linking.receiver_collection=nc
glow=area(P(CO+900,300,1500),P(CO-95,500,1500),1.8,1.44,62,(1,.92,.80));glow.name='glow';gc=bpy.data.collections.new('glow');[gc.objects.link(q) for q in crt];glow.light_linking.receiver_collection=gc
# keep the gobo's shadow for the sun only
col=bpy.data.collections.new('block');[col.objects.link(o) for o in sc.objects if o.name.startswith('gobo')]
for o in sc.objects:
  if o.type=='LIGHT' and o.name not in('sun','glow'):
    ex=bpy.data.collections.new('ex');[ex.objects.link(q) for q in sc.objects if q.type in('MESH','CURVE') and not q.name.startswith('gobo')];o.light_linking.blocker_collection=ex
glow.light_linking.blocker_collection=gc
bpy.data.images and [im.pack() for im in bpy.data.images if im.filepath]
for q in [q for q in sc.objects if q.type in('MESH','CURVE','CURVES') and q.data.materials and q.data.materials[0].name.split('.')[0] in('blue','ft')]: bpy.data.objects.remove(q)      # the throw has slipped out of sight
bpy.ops.wm.save_as_mainfile(filepath=D+'room.blend',compress=False);print('built',round(time.time()-T0),flush=True)
