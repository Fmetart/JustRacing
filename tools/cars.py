"""Original Kaito R and Nami S. Run in Blender background mode. Metres, Y up in game."""
import bpy, math, os, json, gzip, struct
from mathutils import Vector, Matrix
from math import pi, sin, cos, sqrt
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','model')
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
colors=dict(paint='aabed8',black='11141e',trim='212533',rubber='111113',rim='60647a',glass='0b1828',chrome='c8c9ce',red='ff1337',lamp='fffaff',lens='700411',gold='d18528',mirror='6387ac',matte='28282e')
for n,c in colors.items():
 m=bpy.data.materials.new(n);m.diffuse_color=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,);m.metallic=.64;m.roughness=.23;materials[n]=m

def pt(p):return Vector((p[0],-p[2],p[1]))
def add(ob,m,b=0,smooth=False):
 ob.data.materials.append(materials[m]);ob['group']=group
 if b:
  mod=ob.modifiers.new('Radiused edge','BEVEL');mod.width=b;mod.segments=3;mod.harden_normals=True
  w=ob.modifiers.new('Weighted','WEIGHTED_NORMAL');w.keep_sharp=True
 if smooth:
  for p in ob.data.polygons:p.use_smooth=True
 ob.name=group+' / '+m;return ob

def box(m,p,d,b=0,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pt(p));o=bpy.context.object;o.data.transform(Matrix.Diagonal((d[0],d[2],d[1],1)));o.rotation_euler=pt(rot);return add(o,m,b)
def ball(m,p,d):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=pt(p));o=bpy.context.object;o.scale=d[0],d[2],d[1];return add(o,m,0,True)
def cyl(m,p,r,h,axis='z',b=0,count=48):
 bpy.ops.mesh.primitive_cylinder_add(vertices=count,radius=r,depth=h,location=pt(p),rotation={'x':(0,pi/2,0),'y':(0,0,0),'z':(pi/2,0,0)}[axis]);return add(bpy.context.object,m,b)
def ring(m,p,r,w,axis='z'):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=56,minor_segments=8,location=pt(p),rotation=(0,pi/2,0) if axis=='x' else (pi/2,0,0));add(bpy.context.object,m,0,True)
def mesh(m,v,f,b=0,sm=False):
 me=bpy.data.meshes.new(m);me.from_pydata([pt(p) for p in v],[],f);me.update();o=bpy.data.objects.new(m,me);bpy.context.collection.objects.link(o);add(o,m,b,sm);return o
def line(m,pts,r,loop=False,ns=6):
 vs=[];fs=[];up=None
 for i,p in enumerate(pts):
  t=(Vector(pts[(i+1)%len(pts) if loop else min(i+1,len(pts)-1)])-Vector(pts[i-1 if i or loop else 0])).normalized()
  if up is None:up=Vector((0,1,0)) if abs(t.y)<.9 else Vector((1,0,0))
  side=t.cross(up).normalized();up=side.cross(t).normalized()
  for j in range(ns):
   a=j*2*pi/ns;vs.append(Vector(p)+r*(up*cos(a)+side*sin(a)))
   k=i*ns+j;kk=i*ns+(j+1)%ns
   if i or loop:fs.append(((k-ns)%(ns*len(pts)),k,kk,(kk-ns)%(ns*len(pts))))
 mesh(m,vs,fs,0,True)
def patch(m,arr,rev=False):
 n=len(arr[0]);f=[]
 for i in range(len(arr)-1):
  for j in range(n-1):
   k=i*n+j;face=(k,k+1,k+n+1,k+n);f.append(face if rev else face[::-1])
 return mesh(m,sum(arr,[]),f,0,True)
def poly(m,pts,z,d=.02,b=.005):
 n=len(pts);vs=[(x,y,z+a) for a in [-d/2,d/2] for x,y in pts];f=[tuple(range(n))[::-1],tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)];mesh(m,vs,f,b)
def interp(pts,x):
 for i in range(1,len(pts)):
  if x<=pts[i][0]:
   x1,a=pts[i-1];x2,b=pts[i];t=max(0,(x-x1)/(x2-x1));m=(b-pts[max(0,i-2)][1])/(x2-pts[max(0,i-2)][0])*(x2-x1);n=(pts[min(len(pts)-1,i+1)][1]-a)/(pts[min(len(pts)-1,i+1)][0]-x1)*(x2-x1)
   return a+(b-a)*t*t*(3-2*t)+t*(1-t)*((1-t)*m-t*n)
 return pts[-1][1]

def build(alt):
 global group
 group='Coachwork'; rear=1.37;front=-1.36
 # Hand-shaped cross sections, rolled lips and actual open arches.
 def width(z):return interp([(-2.29,.78),(-2.14,.929),(-1.52,.996),(-.74,.94),(0,.922),(.65,.975),(1.3,1.034),(1.96,1.01),(2.18,.957),(2.245,.89)],z)
 def deck(z):return interp([(-2.29,.57),(-2.06,.668),(-1.42,.765),(-.88,.811),(-.2,.832),(.6,.857),(1.4,.905),(1.88,.937),(2.19,.921),(2.245,.89)],z)-(.045 if alt else 0)
 def section(z,s):
  w=width(z);top=deck(z);dist=min(abs(z-rear),abs(z-front));a=max(0,1-(dist/.705)**2)**2;h=max(top-.065,.716)+a*.115
  edge=.342+sqrt(max(0,.393**2-dist**2)) if dist<.393 else max(.164,.342-(dist-.393)*4)
  h=max(edge+.079,h);line=[(0,top+.012),(.49*w,top),(.705*w,top-.018),(.815*w,top*.54+h*.46),(.91*w,h+.026),(.962*w,h+.017),(.987*w,h),(.999*w,h-.021),(.994*w,h-.041),(.977*w,h-.062),(.972*w,.78*(h-.08)+.22*edge),(.978*w,.4*(h-.08)+.6*edge),(w,edge+.022),(.995*w,edge),(.958*w,edge-.004)]
  return [(s*x,y,z) for x,y in line]
 zs=sorted(set([-2.29,-2.278,2.245,2.236]+[round(-2.265+i*.03,5) for i in range(151)]+[round(c+.393*cos(pi*i/40),6) for c in [rear,front] for i in range(41)]))
 for s in [1,-1]:
  sec=[section(z,s) for z in zs];patch('paint',sec,s<0);patch('black',[[r[-1],(s*.69,r[-1][1]-.022,r[0][2])] for r in sec],s<0)
  for z in [rear,front]:
   path=[(z+.393*cos(i*pi/48),.342+.393*sin(i*pi/48)) for i in range(49)]
   line('paint',[(s*width(a),y+.009,a) for a,y in path],.012);patch('rubber',[[(s*.958*width(a),y,a),(s*.625,y,a)] for a,y in path],s<0)
  # rocker panel and shut lines
  box('black',(s*.927,.13,0),(.124,.066,1.924),.02);line('paint',[(s*.944,.208,-.94),(s*.929,.18,-.37),(s*.939,.18,.37),(s*.985,.243,.92)],.031)
  line('trim',[(s*width(z)*k,y,z) for z,y,k in [(-.834,.782,.981),(-.867,.665,.982),(-.89,.28,.996),(-.84,.22,.998),(.534,.22,.999),(.666,.29,.995),(.765,.697,.981),(.74,.821,.965)]],.0045)
  box('chrome',(s*.954,.715,.535),(.036,.029,.178),.014,(0,s*.084,0))
  line('black',[(s*.796,.856,-.706),(s*.96,.91,-.68),(s*1.045,.926,-.717)],.031);ball('black',(s*1.028,.94,-.722),(.132,.068,.102));ball('paint',(s*1.032,.958,-.731),(.136,.058,.103));ball('mirror',(s*1.034,.94,-.66),(.108,.045,.029))
  line('trim',[(s*width(z)*u,deck(z)+v,z) for z,u,v in [(-2.25,.54,-.003),(-1.93,.58,-.006),(-1.46,.65,-.009),(-1,.704,-.013)]],.004)
 box('black',(0,.265,0),(1.52,.277,4.37),.07)
 # cabin: bowed roof, recessed glazing, C pillars
 profile=[(-1.06,.784,.815),(-.85,.885,.801),(-.27,1.232,.684),(-.105,1.291,.651),(.2,1.314,.645),(.57,1.296,.658),(.726,1.252,.673),(1.38,1.013,.796),(1.7,.912,.84)]
 if alt:profile=[(-1.17,.728,.79),(-.8,.932,.753),(-.412,1.17,.666),(-.22,1.227,.637),(.17,1.25,.651),(.405,1.229,.673),(.61,1.191,.688),(1.438,.922,.779),(1.77,.862,.817)]
 def roof(z,u):
  y=interp([(z,y) for z,y,w in profile],z);w=interp([(z,w) for z,y,w in profile],z);return (u*w,y-u*u*.041,z)
 def sill(z,s):return (s*(.853+.037*cos(z*2)),deck(z)-.013,z)
 for i,(l,h) in enumerate([(0,3),(3,5),(5,8)]):
  a,b=profile[l][0],profile[h][0];zz=[a+(b-a)*j/28 for j in range(29)]
  patch(['glass','paint','glass'][i],[[roof(z,u/18) for u in range(-18,19)] for z in zz]);
  for s in [-1,1]:
   patch('paint',[[roof(z,s*u) for u in [.9,.954,1,1.022]] for z in zz],s<0)
   patch('paint',[[roof(z,1.022*s),sill(z,s)] for z in zz],s<0)
   line('black',[roof(z,s*.903) for z in zz],.008)
 for s in [-1,1]:
  pts=[]
  for i in range(51):
   z=(-.875 if not alt else -.978)+i*(2.126 if not alt else 2.32)/50;r=Vector(roof(z,1.022*s));b=Vector(sill(z,s));v=1-min(.96,(i+1)*.191,(51-i)*.142);u=r.lerp(b,v);d=b.lerp(r,.09);u.x+=s*.012;d.x+=s*.012;pts.append([d,u])
  patch('glass',pts,s>0);line('black',[p[0] for p in pts]+[p[1] for p in pts[::-1]],.012,True);line('black',pts[33],.026)
 for z in [profile[3][0],profile[5][0],profile[8][0]-.068]:line('black',[roof(z,i/20) for i in range(-18,19)],.008)
 # rear wing with curved airfoil, mounting hardware
 if not alt:
  for s in [1,-1]:
   for a,b in [(1.84,2.002),(2.04,2.081)]:line('trim',[(s*.646,.935,a),(s*.661,1.088,b)],.027)
   box('black',(s*.646,.942,1.954),(.082,.026,.29),.011);box('trim',(s*.974,1.098,2.068),(.026,.121,.344),.011,(-.1,0,0))
  rows=[]
  for i in range(-24,25):
   x=i*.04;y=1.085+.032*x*x;z=2.056-.066*x*x;rows.append([(x,y+dy,z+dz) for dy,dz in [(0,-.118),(.02,-.096),(.023,.026),(.036,.123),(.013,.133),(-.008,.032),(-.013,-.08),(0,-.118)]])
  patch('trim',rows);line('black',[r[3] for r in rows],.007)
 else:box('paint',(0,.894,2.184),(1.843,.066,.151),.028,(-.12,0,0))
 # rear fascia
 box('paint',(0,.545,2.133),(1.926,.692,.235),.109);box('paint',(0,.384,2.189),(1.944,.303,.199),.081)
 box('black',(0,.711,2.217),(1.914,.301,.115),.056);box('paint',(0,.901-(.04 if alt else 0),2.173),(1.863,.062,.158),.027)
 poly('black',[(-.958,.155),(-.914,.302),(-.726,.316),(-.491,.365),(.491,.365),(.726,.316),(.914,.302),(.958,.155),(.844,.11),(.531,.09),(-.531,.09),(-.844,.11)],2.263,.104,.021)
 poly('trim',[(-.42,.377),(-.36,.544),(.36,.544),(.42,.377),(.281,.306),(-.281,.306)],2.286,.031,.014)
 box('black',(0,.45,2.313),(.404,.229,.024),.012)
 for i in [-3,-2,-1,0,1,2,3]:box('trim',(i*.133,.196,2.275),(.021,.176,.22),.008,(-.18,0,0))
 for s in [1,-1]:
  if not alt:
   for x,r in [(.494,.092),(.762,.114)]:
    p=(s*x,.716);cyl('trim',(*p,2.273),r+.023,.027,'z',.006);cyl('lens',(*p,2.292),r+.007,.016,'z',.005);ring('red',(*p,2.306),r-.009,.012);ring('red',(*p,2.306),r-.03,.003);cyl('black',(*p,2.304),r-.036,.012,'z',.004);ring('lens',(*p,2.315),r-.053,.005)
  else:
   for y in [.697,.749]:line('red',[(s*.128,y,2.28),(s*.651,y,2.281),(s*.853,y+.039,2.278),(s*.929,y+.017,2.266)],.013)
  for x in ([.647,.816] if not alt else [.728]):
   r=.079 if not alt else .104;cyl('chrome',(s*x,.211,2.297),r,.165,'z',.007);cyl('rubber',(s*x,.211,2.385),r-.009,.015);ring('rim',(s*x,.211,2.39),r-.009,.005)
  box('lens',(s*.782,.412,2.286),(.23,.036,.021),.01);box('red',(s*.782,.412,2.3),(.198,.008,.009),.003)
  for j in range(3):box('black',(s*(.764+j*.051),.516,2.28),(.02,.06,.018),.005,(0,0,s*.36))
  # front grille, splitters, sweeping projector lights
  box('black',(s*.701,.342,-2.24),(.427,.25,.105),.05);box('black',(s*.679,.581,-2.239),(.464,.148,.123),.053,(0,-s*.14,s*.115))
  for j in range(3):box('trim',(s*.709,.276+.055*j,-2.299),(.325,.014,.028),.005)
  line('lamp',[(s*.473,.552,-2.343),(s*.728,.573,-2.31),(s*.874,.626,-2.272)],.012)
  for x in [.58,.719]:cyl('lamp',(s*x,.605,-2.328+(x-.58)*.16),.031,.025)
 box('paint',(0,.382,-2.15),(1.861,.48,.279),.105);box('black',(0,.307,-2.264),(.967,.268,.107),.043);box('trim',(0,.142,-2.206),(1.926,.07,.382),.028)
 for j in range(6):box('trim',(0,.219+j*.034,-2.323),(.877,.009,.012),.004)
 line('chrome',[(-.064,.743,2.292),(0,.675,2.302),(.064,.743,2.292),(0,.724,2.302)],.009,True)
 # wheel authored once, instanced four times
 group='Wheel';cyl('rubber',(0,0,0),.347,.274,'x',.035,64);ring('rubber',(.101,0,0),.308,.042,'x');ring('matte',(.138,0,0),.295,.004,'x');cyl('black',(.14,0,0),.269,.013,'x');ring('rim',(.152,0,0),.256,.014,'x');ring('chrome',(.162,0,0),.264,.003,'x');cyl('rim',(.145,0,0),.21,.014,'x');box('gold',(.156,0,-.181),(.025,.19,.075),.01)
 for j in range(10 if not alt else 7):
  a=j*2*pi/(10 if not alt else 7)
  for s in [-1,1]:line('rim',[(.158,.042*cos(a),.042*sin(a)),(.179,.133*cos(a+.035*s),.133*sin(a+.035*s)),(.166,.25*cos(a+.145*s),.25*sin(a+.145*s))],.013 if not alt else .017)
 cyl('trim',(.163,0,0),.062,.042,'x',.005);cyl('chrome',(.187,0,0),.031,.008,'x')
 for j in range(5):cyl('rim',(.19,.048*cos(j*1.257),.048*sin(j*1.257)),.008,.009,'x',0,8)

def export(name):
 bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();groups={}
 for obj in bpy.context.scene.objects:
  ob=obj.evaluated_get(dg);me=ob.to_mesh();M=ob.matrix_world;N=M.to_3x3().inverted().transposed();me.calc_loop_triangles();out=groups.setdefault(obj['group']+':'+obj.data.materials[0].name,({},[]));vs,ix=out
  for t in me.loop_triangles:
   for j in t.loops:
    p=M@me.vertices[me.loops[j].vertex_index].co;n=(N@me.corner_normals[j].vector).normalized();a=tuple(round(k*10000) for k in (p.x,p.z,-p.y,n.x,n.z,-n.y));ix.append(vs.setdefault(a,len(vs)))
  ob.to_mesh_clear()
 data=bytearray();meta=[]
 for k,(vs,ix) in groups.items():
  meta.append((k,len(vs),len(ix)));data+=b''.join(struct.pack('<6h',*v) for v in vs);data+=struct.pack('<%dH'%len(ix),*ix)
 with gzip.open(os.path.join(root,name+'.bin.gz'),'wb') as f:f.write(json.dumps(meta).encode()+b'\n'+data)
 print(name,len(data),'bytes',sum(len(ix) for vs,ix in groups.values())//3,'triangles')
 for s in [1,-1]:
  for z in [-1.36,1.37]:
   for ob in list(bpy.context.scene.objects):
    if ob['group']=='Wheel':
     new=ob.copy();new['group']='Mounted';bpy.context.collection.objects.link(new);new.matrix_world=Matrix.Translation(pt((s*.86,.35,z)))@Matrix.Rotation(pi if s<0 else 0,4,'Z')@ob.matrix_world
 for ob in list(bpy.context.scene.objects):
  if ob['group']=='Wheel':bpy.data.objects.remove(ob,do_unlink=True)
 bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(root,name+'.blend')),compress=True)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for i,name in enumerate(['Kaito-R','Nami-S']):build(i);export(name)
