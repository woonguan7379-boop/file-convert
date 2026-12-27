# 造人工具：把 VRoid 官方示范模型（允许修改、再分发、商用）变成游戏里的角色
# 用法：python3 -I tools/people.py [角色...]   输出 js/p_<名字>.js 和 art/p_<名字>.webp
import gzip,json,struct,io,sys,os,math,base64,numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageChops
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=os.path.join(R,'..','assets')
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
B=dict(hips=0,s2=1,s1=2,s0=3,neck=4,head=5,shL=8,arL=9,foL=10,haL=11,shR=12,arR=13,foR=14,haR=15,thL=16,caL=17,ftL=18,toL=19,thR=20,caR=21,ftR=22,toR=23,tail=24)
HB=dict(hips='hips',spine='s2',chest='s1',upperChest='s0',neck='neck',head='head',leftShoulder='shL',leftUpperArm='arL',leftLowerArm='foL',leftHand='haL',rightShoulder='shR',rightUpperArm='arR',rightLowerArm='foR',rightHand='haR',leftUpperLeg='thL',leftLowerLeg='caL',leftFoot='ftL',leftToes='toL',rightUpperLeg='thR',rightLowerLeg='caR',rightFoot='ftR',rightToes='toR')
FL=np.array([-1,1,-1.])
class Src:
 def __init__(s,n):
  b=gzip.open(f'{A}/{n}.vrm.gz').read();L=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+L]);s.b=b[28+L:];j=s.j;N=j['nodes'];s.par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
  s.wp={}
  for i in range(len(N)):
   p=np.zeros(3);k=i
   while k is not None:p=p+N[k].get('translation',[0,0,0]);k=s.par.get(k)
   s.wp[i]=p*FL
  s.H={h['bone']:h['node'] for h in j['extensions']['VRM']['humanoid']['humanBones']};s.map={}
  inv={v:B[HB[k]] for k,v in s.H.items() if k in HB}
  for i in range(len(N)):
   k=i
   while k is not None and k not in inv:k=s.par.get(k)
   s.map[i]=inv.get(k,0)
 def acc(s,i):
  a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']]
  o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);sz=np.dtype(t).itemsize*c
  if st and st!=sz:return np.stack([np.frombuffer(s.b,t,c,o+k*st) for k in range(a['count'])]).reshape(-1,c)
  return np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c)
 def img(s,i):
  v=s.j['bufferViews'][s.j['images'][s.j['textures'][i]['source']]['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(s.b[o:o+v['byteLength']])).convert('RGBA')
def rotm(ax,a):
 ax=ax/np.linalg.norm(ax);x,y,z=ax;c,s=math.cos(a),math.sin(a);C=1-c;return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def fist(s):# 手指弯成握刀的样子
 M={}
 for side,sg in(('left',-1),('right',1)):
  for f,ang in(('Index',(66,80,48)),('Middle',(72,84,50)),('Ring',(76,86,50)),('Little',(80,86,50))):
   P=np.eye(3);T=np.zeros(3)
   for seg,a in zip(('Proximal','Intermediate','Distal'),ang):
    n=s.H.get(side+f+seg)
    if n is None:continue
    r=rotm(np.array([0,0,1.]),sg*math.radians(a));o=s.wp[n];P2=P@r;T=P@o+T-P2@o;P=P2;M[n]=(P.copy(),T.copy())
  P=np.eye(3);T=np.zeros(3)
  for seg,(az,ax) in zip(('Proximal','Intermediate','Distal'),((34,30),(10,30),(6,34))):
   n=s.H.get(side+'Thumb'+seg)
   if n is None:continue
   r=rotm(np.array([0,0,1.]),sg*math.radians(ax))@rotm(np.array([0,1.,0]),sg*math.radians(-az));o=s.wp[n];P2=P@r;T=P@o+T-P2@o;P=P2;M[n]=(P.copy(),T.copy())
 return M
# ---------- 贴图 ----------
W=2048
CELL=dict(face=(0,0,768,768),body=(768,0,1024,1024),top=(0,768,768,768),bot=(768,1024,640,512),shoe=(1408,1024,384,384),eye=(0,1536,512,256),white=(512,1536,256,128),hl=(512,1664,256,128),line=(0,1792,512,128),lash=(0,1920,512,128),brow=(512,1792,512,128),mouth=(512,1920,256,128),x=(1792,0,256,256),pat=(1792,256,256,256),pat2=(1792,512,256,256),pat3=(1792,768,256,256))
for i in range(6):CELL['h%d'%i]=(1024+(i%3)*192,1536+(i//3)*256,192,256)
def lum(a):return (a[...,:3]*[.3,.59,.11]).sum(-1)
def blur(a,r):return np.asarray(Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),float)
def erode(al,n):
 im=Image.fromarray(al.astype(np.uint8))
 while n>0:k=min(n,4);im=im.filter(ImageFilter.MinFilter(k*2+1));n-=k
 return np.asarray(im,float)
def tint(im,col,k=1.,gain=1.,soft=0,trim=None,tw=8,pat=None,top=None):# 换颜色，留住布料的明暗
 a=np.asarray(im,float).copy();al=a[...,3];l=lum(a)
 if soft:l=blur(l,soft)
 m=al>128;md=np.median(l[m]) if m.any() else 128;f=np.clip(1+(l-md)/max(60,md)*gain,.35,1.7)[...,None];c=np.broadcast_to(col,a[...,:3].shape).copy()
 if top is not None:g=np.linspace(0,1,a.shape[0])[:,None,None];c=top*(1-g)+c*g
 o=c*f
 if pat is not None:
  P,pc,pk=pat;P=np.tile(P,(a.shape[0]//P.shape[0]+1,a.shape[1]//P.shape[1]+1))[:a.shape[0],:a.shape[1],None]*pk;o=o*(1-P)+pc*f*P
 if trim is not None:
  e=erode(np.where(m,255,0),tw)>128;t=(m&~e)[...,None];o=np.where(t,trim*np.clip(f,.75,1.4),o)
 a[...,:3]=a[...,:3]*(1-k)+o*k;return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def motif(kind,n=128):
 im=Image.new('L',(n*4,n*4));d=ImageDraw.Draw(im);q=n*4
 if kind=='wave':
  for y in range(0,5):
   for x in range(-1,5):
    cx=x*q/4+(q/8 if y%2 else 0);cy=y*q/4+q/8
    for r in(60,42,24):d.arc((cx-r,cy-r,cx+r,cy+r),180,360,fill=255,width=7)
 elif kind=='star':
  for x,y in((q/4,q/4),(3*q/4,3*q/4)):
   for k in range(3):a=k*math.pi/3;d.line((x-60*math.cos(a),y-60*math.sin(a),x+60*math.cos(a),y+60*math.sin(a)),fill=255,width=9)
 elif kind=='flower':
  for x,y in((q/4,q/4),(3*q/4,3*q/4)):
   for k in range(5):a=k*6.283/5;c=(x+34*math.cos(a),y+34*math.sin(a));d.ellipse((c[0]-24,c[1]-24,c[0]+24,c[1]+24),fill=255)
   d.ellipse((x-12,y-12,x+12,y+12),fill=0)
 elif kind=='flame':
  for x in(q/4,3*q/4):d.polygon([(x,30),(x+50,200),(x+20,270),(x+70,400),(x,480),(x-70,400),(x-20,250),(x-46,180)],fill=255)
 elif kind=='scale':
  for y in range(0,9):
   for x in range(0,9):cx=x*q/8+(q/16 if y%2 else 0);cy=y*q/8;d.arc((cx-32,cy-32,cx+32,cy+32),0,180,fill=255,width=6)
 elif kind=='stripe':
  for x in range(0,q,64):d.rectangle((x,0,x+14,q),fill=255)
 return np.asarray(im.resize((n,n)),float)/255
def huel(im,col,dark=.45,light=1.35,streak=1.):# 头发、眼睛：按明暗重新上色
 a=np.asarray(im,float).copy();l=lum(a);m=a[...,3]>40;lo,hi=np.percentile(l[m],[4,97]) if m.any() else(0,255);t=np.clip((l-lo)/max(hi-lo,1),0,1)[...,None]*streak
 a[...,:3]=col*dark*(1-t)+np.minimum(col*light+18,255)*t;return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def cloth(col,trim,pat,pk,n=256,edge=1):
 y=np.linspace(0,1,n)[:,None,None];x=np.linspace(0,1,n)[None,:,None];o=np.broadcast_to(col,(n,n,3))*(1.12-.34*y)*(1+.13*np.sin(x*58)*(.35+y*.65))
 if pat is not None:P=np.tile(motif(pat,64),(4,4))[...,None]*pk;o=o*(1-P)+trim*P
 if edge:
  t=(y>.93)|(x<.03)|(x>.97)|((y>.88)&(y<.9));o=np.where(t,trim*(1+.1*np.sin(x*58)),o)
 return Image.fromarray(np.clip(np.dstack([o,np.full((n,n),255.)]),0,255).astype(np.uint8))
# ---------- 角色 ----------
from collections import OrderedDict as O
PEOPLE=O(
 # 冷静的冰枪手，白蓝短外套
 shuang=dict(src='girl',hair='#cfe0f5',hd=.55,eye='#4fa8ff',top='#e9f1fb',trim='#3f7fd0',inner='#28406e',leg='#1c2742',bot='#2c4a86',shoe='#e8eef7',mot='star',skirt=dict(len=.34,col='#2c4a86',slit=.5),scarf='#5fb4ff',pin='#bfe2ff',brow='#8ea4c4'),
 # 热血双刀，红黑运动外套
 hong=dict(src='violet',hair='#c3261c',hd=.4,eye='#ffae2a',top='#a81d1d',trim='#f1b745',inner='#1b1416',leg='#1a1416',bot='#c62a22',shoe='#241a1a',mot='flame',scarf='#ffb52e',brow='#5c1712',guard=1),
 # 镰刀，紫色哥特
 zi=dict(src='girl',hair='#6d4bb0',hd=.34,eye='#c65cff',top='#3a2160',trim='#c9a2ff',inner='#1c1128',leg='#160f20',bot='#2b1745',shoe='#241634',mot='flower',skirt=dict(len=.46,col='#2b1745',slit=.35),horn='#d8c6ff',brow='#33215c',choker='#c9a2ff'),
 # 铁伞，青绿优雅
 qing=dict(src='girl',hair='#1f3b3a',hd=.35,eye='#38d6a0',top='#1f7a68',trim='#f3d68a',inner='#0f3d35',leg='#ece7d6',bot='#14564b',shoe='#14463f',mot='wave',skirt=dict(len=.6,col='#14564b',slit=.75),sleeve='#f2efe2',pin='#f3d68a',brow='#17302f'),
 # 居合，黑色长发，黑金外套
 fei=dict(src='violet',hair='#15131c',hd=.35,eye='#ff3b52',top='#17161f',trim='#d8a63a',inner='#7b0f1c',leg='#131218',bot='#7b0f1c',shoe='#17161f',mot='flower',skirt=dict(len=.5,col='#1a1822',slit=.9),pin='#ff3b52',brow='#15131c'),
 # 大剑，工装猛男
 cang=dict(src='boy',hair='#b5642c',hd=.4,eye='#ff9a2e',top='#6b4524',trim='#e4b04e',inner='#2a2320',leg='#2c2a2a',bot='#38352f',shoe='#2a211b',mot='scale',pauld='#8d939c',brow='#5e3317',belt='#4a2f1b',wide=1.10),
 # 影子刺客，蒙面
 ying=dict(src='boy',hair='#23262e',hd=.45,eye='#5dff9a',top='#20262b',trim='#3ddc84',inner='#14181b',leg='#14181b',bot='#1b2024',shoe='#101416',mot='scale',mask='#14181b',scarf='#1f9a5a',brow='#1a1c22',hood=1),
 # 最终魔王
 xuan=dict(src='boy',hair='#f1eef6',hd=.55,eye='#ff2036',top='#120e14',trim='#c3172b',inner='#2a0a10',leg='#120e14',bot='#17111a',shoe='#120e14',mot='flame',coat=dict(len=.78,col='#160f18',slit=.95),pauld='#2a2430',horn='#c3172b',brow='#c9c2d4',belt='#c3172b',wide=1.06))
def build(name):
 c=PEOPLE[name];s=Src(c['src']);j=s.j;F=fist(s);girl=c['src']!='boy';atl=Image.new('RGBA',(W,W),(0,0,0,0));bg=Image.new('RGB',(W,W),(30,26,30))
 def put(cell,im):x,y,w,h=CELL[cell];im=im.resize((w,h),Image.LANCZOS);atl.paste(im,(x,y));bg.paste(im.convert('RGB'),(x,y),im.split()[3])
 hx=lambda k,d='#888888':hexc(c.get(k,d));tr=hx('trim')
 V=[];parts=[]
 def cell(m):
  for k,q in(('FaceMouth','mouth'),('EyeWhite','white'),('FaceEyeline','line'),('FaceEyelash','lash'),('FaceBrow','brow'),('EyeIris','eye'),('EyeHighlight','hl'),('EyeExtra',None),('Face_00_SKIN','face'),('Body_00_SKIN','body'),('Tops','top'),('Bottoms','bot'),('Shoes','shoe')):
   if k in m:return q
  if 'HAIR' in m:return 'h%d'%(int(m[-1])-1 if m[-1].isdigit() else 0)
 mats=[(cell(m['name']),m['pbrMetallicRoughness']['baseColorTexture']['index']) for m in j['materials']];hidebot=bool(c.get('skirt')) and c['src']=='girl'
 for q,t in mats:
  if not q:continue
  im=s.img(t);a=np.asarray(im,float)
  if q[0]=='h':im=huel(im,hx('hair'),c['hd'],1.25)
  elif q=='eye':im=huel(im,hx('eye'),.22,1.25)
  elif q=='brow':im=tint(im,hx('brow'),1,.2)
  elif q=='top':im=tint(im,hx('top'),1,.95 if girl else .42,3,tr,9,(motif(c['mot'],112 if girl else 52),tr,.2 if girl else .13))
  elif q=='bot':im=tint(im,hx('bot'),1,1.,2 if girl else 5,tr,7,(motif(c['mot'],90),tr,.12))
  elif q=='shoe':im=tint(im,hx('shoe'),1,.8,5,tr*.8,5)
  elif q=='body':
   n=a.shape[0];o=np.asarray(im).copy();l=blur(lum(a),4);k=n/376
   def reg(x0,y0,x1,y1,col,t2=None):
    y0,y1,x0,x1=[int(v*k) for v in(y0,y1,x0,x1)];r=l[y0:y1,x0:x1];md=np.median(r);f=np.clip(1+(r-md)/255*1.1,.6,1.5)[...,None]
    P=np.tile(motif(c['mot'],int(24*k)),(20,20))[:r.shape[0],:r.shape[1],None]*.10;o[y0:y1,x0:x1,:3]=np.clip((col*(1-P)+tr*P)*f,0,255)
    if t2 is not None:o[y0:y0+int(3*k),x0:x1,:3]=t2
   if girl:
    reg(161,43,216,86,hx('inner'),tr);reg(89,50,119,86,hx('inner'));reg(258,50,288,86,hx('inner'))
   reg(89,(74 if c['src']=='violet' else 84) if girl else 60,288,186,hx('inner'));reg(89,175,288,235,hx('leg'))
   for x in(0,287):reg(x,187,x+89.5,376,hx('leg'),tr);reg(x,128,x+89.5,184,hx('inner')*.8+tr*.05,tr)
   # 头皮跟头发同色
   for y in range(int(290*k),n):
    for x in range(int(140*k),int(237*k)):
     if ((x/k-188)/48)**2+((y/k-(344 if girl else 340))/52)**2<1:o[y,x,:3]=hx('hair')*c['hd']*.9
   im=Image.fromarray(o)
  elif q=='line' and not girl:im=tint(im,np.array([40,24,28.]),1,.2)
  put(q,im)
 put('pat',cloth(hexc((c.get('skirt') or c.get('coat') or dict(col=c['bot']))['col']),tr,c['mot'],.22));put('pat2',cloth(hexc(c.get('sleeve') or c.get('scarf') or c['top']),tr,None,0))
 sw=Image.new('RGBA',(256,256),(0,0,0,255));d=ImageDraw.Draw(sw)
 sws=[c.get('pauld','#8a8f98'),c.get('horn','#ffffff'),c.get('pin','#ffffff'),c.get('mask','#111111'),c.get('belt','#2a1c18'),c['trim'],c['inner'],c.get('choker','#222222')]
 for i,h in enumerate(sws):
  b0=hexc(h)
  for y in range(64):d.line(((i%4)*64,(i//4)*64+y,(i%4)*64+63,(i//4)*64+y),fill=tuple(int(v) for v in np.clip(b0*(1.2-.5*y/64),0,255))+(255,))
 put('x',sw)
 # ---------- 网格 ----------
 P0,N0,UV,JO,WE,IN,LA=[],[],[],[],[],[],[];nv=0;mor={'blink':[],'open':[],'angry':[],'pain':[]};idx={0:[],1:[],2:[]}
 def uvc(q,u):x,y,w,h=CELL[q];u=np.clip(u,0,1);return np.stack([(x+1+u[:,0]*(w-2))/W,(y+1+u[:,1]*(h-2))/W],1)
 jn=j['skins'];head=s.wp[s.H['head']];neck=s.wp[s.H['neck']];top=0
 for mi,node in[(x['mesh'],x) for x in j['nodes'] if 'mesh' in x]:
  me=j['meshes'][mi];joints=jn[node['skin']]['joints'];jm=np.array([s.map[k] for k in joints]);cache={}
  for pr in me['primitives']:
   q=mats[pr['material']][0]
   if not q or(q=='bot' and hidebot):continue
   at=pr['attributes'];key=(at['POSITION'],q)
   I=s.acc(pr['indices']).reshape(-1).astype(int)
   if len(I)<3:continue
   used=np.unique(I);re=np.full(I.max()+1,-1);re[used]=np.arange(len(used))
   p=s.acc(at['POSITION'])[used].astype(float)*FL;nn=s.acc(at['NORMAL'])[used].astype(float)*FL;u=s.acc(at['TEXCOORD_0'])[used].astype(float);J=s.acc(at['JOINTS_0'])[used].astype(int);w=s.acc(at['WEIGHTS_0'])[used].astype(float);w=w/np.maximum(w.sum(1,keepdims=True),1e-6)
   if q not in('face','mouth','white','line','lash','brow','eye','hl') and u.max()>1.001:u=u-np.floor(u)
   # 手指先弯好
   Jn=np.array(joints)[J];hit=np.isin(Jn,list(F)).any(1)
   for v in np.where(hit)[0]:
    np_=np.zeros(3);nn_=np.zeros(3)
    for a in range(4):
     if w[v,a]<=0:continue
     m=F.get(Jn[v,a])
     if m:np_+=w[v,a]*(m[0]@p[v]+m[1]);nn_+=w[v,a]*(m[0]@nn[v])
     else:np_+=w[v,a]*p[v];nn_+=w[v,a]*nn[v]
    p[v]=np_;nn[v]=nn_
   g=jm[J];
   if q[0]=='h':# 长发：越往下越跟着飘
    t=np.clip((head[1]+.02-p[:,1])/.16,0,1)*np.clip((-p[:,2]+.06)/.08,0,1);t=t*t*(3-2*t);g=np.zeros_like(g);g[:,0]=5;g[:,1]=24;w=np.zeros_like(w);w[:,0]=1-t;w[:,1]=t
    top=max(top,p[:,1].max())
   layer=0 if q not in('line','lash','brow','hl') else 1
   if c.get('wide') and q in('body','top','bot'):
    m=(np.abs(p[:,0])<.62);p[:,2]=p[:,2]*(1+(c['wide']-1)*.6);p[:,1]+=0
   P0.append(p);N0.append(nn);UV.append(uvc(q,u));JO.append(g);WE.append(w);IN.append(np.full(len(p),0. if q in('face','mouth','white','line','lash','brow','eye','hl') else .9));
   tg=pr.get('targets');names=pr.get('extras',{}).get('targetNames') or me.get('extras',{}).get('targetNames') or []
   for k,pats in dict(blink=['EYE_Close'],open=['MTH_A'],angry=['BRW_Angry','EYE_Angry'],pain=['BRW_Sorrow','MTH_E']).items():
    dl=np.zeros_like(p)
    if tg:
     for pt in pats:
      for ti,nm in enumerate(names):
       if nm.endswith('_'+pt):dl+=s.acc(tg[ti]['POSITION'])[used]*FL*(.55 if k=='pain' and pt[0]=='M' else 1)
    mor[k].append(dl)
   idx[layer].append(re[I]+nv);nv+=len(p)
 # ---------- 加的零件 ----------
 bone=lambda k:s.wp[s.H[[a for a,b in HB.items() if b==k][0]]]
 def add(p,u,g,w,I,cellq='x',ink=.9,ds=0):
  nonlocal nv
  p=np.array(p,float);I=np.array(I,int);n=np.zeros_like(p);T=I.reshape(-1,3);fn=np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]])
  for a in range(3):np.add.at(n,T[:,a],fn)
  n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);g=np.array(g);w=np.array(w,float)
  P0.append(p);N0.append(n);UV.append(uvc(cellq,np.array(u,float)));JO.append(g);WE.append(w);IN.append(np.full(len(p),float(ink)))
  for k in mor:mor[k].append(np.zeros_like(p))
  idx[0].append(I+nv);nv+=len(p)
 def grid(fn,nu,nvv,closed=0,cellq='x',uvb=None,ink=.9):
  p,u,g,w=[],[],[],[]
  for b in range(nvv+1):
   for a in range(nu+1):
    q=fn(a/nu,b/nvv);p.append(q[0]);g.append((list(q[1])+[0,0,0,0])[:4]);w.append((list(q[2])+[0,0,0,0])[:4]);U=(a/nu,b/nvv);u.append(U if uvb is None else(uvb[0]+U[0]*uvb[2],uvb[1]+U[1]*uvb[3]))
  I=[]
  for b in range(nvv):
   for a in range(nu):k=b*(nu+1)+a;I+=[k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2]
  add(p,u,g,w,I,cellq,ink)
 sbx=lambda i:((i%4)*.25+.03,(i//4)*.25+.03,.19,.19)
 hips=bone('hips');leg=bone('caL')[1]
 def skirt(d,cl='pat',y0=None):# 分片的战裙：左右两边跟着各自的大腿走
  y0=y0 or hips[1]+(.10 if girl else .13);L=d['len'];rx,rz=(.125,.098) if girl else(.158,.122);n=4
  for k in range(n):
   gap=.035+d['slit']*.05;a0=(k+gap)*math.tau/n+math.pi/4*1;a1=(k+1-gap)*math.tau/n+math.pi/4*1
   def f(u,v):
    a=a0+(a1-a0)*u;fl=1+v*(.62 if girl else .5)*(L/.5)**.5+.028*math.sin(a*16)*v;x=math.sin(a)*rx*fl;z=math.cos(a)*rz*fl-.004;y=y0-L*v
    t=min(1,v*1.25);sx=max(0,min(1,.5+x/(.10)));t*=.86;return((x,y,z),(0,16,20),(1-t,t*sx,t*(1-sx)))
   grid(f,14,10,cellq=cl)
  belt(y0,.05,rx+.008,rz+.008)
 def belt(y,h,rx,rz,sw_=4):
  grid(lambda u,v:((math.sin(u*math.tau)*rx*(1+.03*math.sin(v*math.pi)),y+h*(.5-v),math.cos(u*math.tau)*rz*(1+.03*math.sin(v*math.pi))-.004),(0,1),(.6,.4)),28,2,uvb=sbx(sw_));grid(lambda u,v:((( u-.5)*.07,y+(.5-v)*(h+.014),rz+.012-abs(u-.5)*.02),(0,1),(.6,.4)),4,2,uvb=sbx(5))
 if c.get('skirt'):skirt(c['skirt'])
 elif c.get('belt'):belt(hips[1]+.13,.055,.170,.135)
 if c.get('coat'):# 风衣下摆：前面打开
  d=c['coat'];y0=hips[1]+.14;L=d['len']
  for a0,a1 in((.55,2.9),(3.38,5.73)):
   def f(u,v):
    a=a0+(a1-a0)*u;fl=1+v*.62;x=math.sin(a)*.166*fl;z=math.cos(a)*.128*fl-.03*v;t=min(1,v*1.2)*.8;sx=max(0,min(1,.5+x/.12));return((x,y0-L*v,z),(0,16,20),(1-t,t*sx,t*(1-sx)))
   grid(f,16,12,cellq='pat')
 for k,sg in(('L',1),('R',-1)):
  ar,fo,ha=bone('ar'+k),bone('fo'+k),bone('ha'+k)
  if c.get('sleeve'):# 宽袖
   def f(u,v):
    a=u*math.tau;r=.036+v*.072;x=fo[0]+(ha[0]-fo[0])*(-.05+v*.95);return((x,fo[1]+math.cos(a)*r*(.9 if math.cos(a)>0 else 1.75)*1,fo[2]+math.sin(a)*r*.8),(B['fo'+k],B['ar'+k]),(min(1,.6+v),max(0,.4-v)))
   grid(f,18,8,cellq='pat2')
  if c.get('pauld'):# 护肩三片
   for q in range(3):
    def f(u,v,q=q):
     a=(u-.5)*2.7;r=.092+q*.004+(.012*math.sin(v*math.pi));x=ar[0]+sg*(-.045+q*.052+v*.062);return((x,ar[1]+.005+math.cos(a)*r-(q*.010+v*.016),ar[2]+math.sin(a)*r*1.02),(B['ar'+k],B['sh'+k]),(.72,.28))
    grid(f,14,3,uvb=sbx(0));grid(lambda u,v,q=q:((lambda a,r,x:(x,ar[1]+.005+math.cos(a)*r-(q*.010+.016),ar[2]+math.sin(a)*r*1.02))((u-.5)*2.74,.0935+q*.004,ar[0]+sg*(-.045+q*.052+.052+v*.013)),(B['ar'+k],B['sh'+k]),(.72,.28)),14,1,uvb=sbx(5))
  if c.get('guard') or c.get('wide'):# 护腕
   def f(u,v):a=u*math.tau;r=(.034 if girl else .046)+.007*(1-v);x=fo[0]+(ha[0]-fo[0])*(.42+v*.5);return((x,fo[1]+math.cos(a)*r,fo[2]+(ha[2]-fo[2])*(.42+v*.5)+math.sin(a)*r),(B['fo'+k],),(1,))
   grid(f,14,3,uvb=sbx(5 if c.get('guard') else 4))
  if c.get('horn'):# 角
   for r0 in(1,):
    b0=np.array([sg*.052,top-.075,.052])
    def f(u,v):a=u*math.tau;r=.0135*(1-v)**.8+.0004;ce=b0+np.array([sg*(.030*math.sin(v*1.9)),.115*v,.030*math.sin(v*2.6)+.018*v]);return(ce+np.array([math.cos(a)*r,0,math.sin(a)*r]),(5,),(1,))
    grid(f,10,9,uvb=sbx(1))
 if c.get('pin'):# 发饰：花瓣加垂饰
  b0=np.array([.088,head[1]+.155,.012])
  for k in range(5):
   a=k*math.tau/5;ce=b0+np.array([.004,math.cos(a)*.017,math.sin(a)*.017]);grid(lambda u,v:(ce+np.array([.007*math.cos((v-.5)*math.pi),math.cos(u*math.tau)*.0145*v,math.sin(u*math.tau)*.0145*v]),(5,),(1,)),10,2,uvb=sbx(2),ink=.5)
  grid(lambda u,v:(b0+np.array([.008*math.sin(u*math.tau)*(1-v*.5),-.02-.085*v,.008*math.cos(u*math.tau)*(1-v*.5)]),(5,24),(.8,.2)),6,3,uvb=sbx(5),ink=.5)
 if c.get('scarf') or c.get('hood'):# 围巾
  hh=neck[1]-.012
  def f(u,v):a=u*math.tau;b=v*math.tau;r=(.062 if girl else .078);q=(.022 if girl else .030)*(1+.12*math.sin(a*5));return((math.sin(a)*(r+q*math.cos(b)),hh+q*math.sin(b)*1.15+.012*math.cos(a)*-1,math.cos(a)*(r*.95+q*math.cos(b))+.012),(3,4),(.75,.25))
  grid(f,26,9,cellq='pat2')
 if c.get('choker'):grid(lambda u,v:((math.sin(u*math.tau)*.041,neck[1]+.030-.014*v,math.cos(u*math.tau)*.041+.013),(4,),(1,)),18,1,uvb=sbx(7),ink=.3)
 # 整片透明的三角形不要（不然会被描边）
 AL=np.asarray(atl)[...,3]
 for l in idx:
  out=[]
  UVa=np.concatenate(UV)
  for I in idx[l]:
   t=I.reshape(-1,3);b=[]
   for w3 in((1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(0,.5,.5),(.5,0,.5),(.34,.33,.33),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)):
    u=UVa[t[:,0]]*w3[0]+UVa[t[:,1]]*w3[1]+UVa[t[:,2]]*w3[2];px=np.clip((u*W).astype(int),0,W-1);b.append(AL[px[:,1],px[:,0]])
   out.append(t[np.max(b,0)>(100 if l==0 else 4)].reshape(-1))
  idx[l]=out
 # 合起来
 P0=np.concatenate(P0);N0=np.concatenate(N0);UV=np.concatenate(UV);JO=np.concatenate(JO);WE=np.concatenate(WE);IN=np.concatenate(IN);mor={k:np.concatenate(v) for k,v in mor.items()}
 if c.get('mask'):# 面罩：脸的下半直接上色
  fx,fy,fw,fh=CELL['face'];im=np.asarray(atl).copy()
  # 找出脸上高度在鼻梁以下的贴图范围
  m=(UV[:,0]*W<fw)&(UV[:,1]*W<fh)&(JO[:,0]<=5);y=P0[:,1];sel=m&(y<head[1]+.043)
  M=Image.new('L',(W,W));dr=ImageDraw.Draw(M);T=np.concatenate(idx[0]).reshape(-1,3)
  for t in T:
   if m[t].all():
    pu=[(UV[k,0]*W,UV[k,1]*W) for k in t];h=[y[k]-(head[1]+.040)+abs(P0[k,0])*-.22 for k in t]
    if max(h)<0:dr.polygon(pu,fill=255)
    elif min(h)<0:
     pts=[]
     for a in range(3):
      b=(a+1)%3
      if h[a]<0:pts.append(pu[a])
      if h[a]*h[b]<0:r=h[a]/(h[a]-h[b]);pts.append((pu[a][0]+(pu[b][0]-pu[a][0])*r,pu[a][1]+(pu[b][1]-pu[a][1])*r))
     if len(pts)>2:dr.polygon(pts,fill=255)
  M=np.asarray(M)[...,None]>0;sh=lum(im[...,:3].astype(float))[...,None]/220;im[...,:3]=np.where(M,np.clip(hx('mask')*(.7+.5*sh),0,255),im[...,:3]);atl=Image.fromarray(im.astype(np.uint8))
 # 透明的地方填上边缘颜色，缩小时才不会有白边
 a=np.asarray(atl).copy();bl=np.asarray(bg.filter(ImageFilter.GaussianBlur(6)));z=a[...,3]<8;a[z,:3]=bl[z]
 Image.fromarray(a).save(f'{R}/art/p_{name}.webp',quality=86,alpha_quality=85,method=5,exact=True)
 T=lambda l:np.concatenate(idx[l]) if idx[l] else np.zeros(0,int)
 IA=np.concatenate([T(0),T(1)]);assert nv<65536,nv
 rest=np.zeros((25,3))
 for k,b in HB.items():
  if k in s.H:rest[B[b]]=s.wp[s.H[k]]
 rest[6]=rest[7]=rest[5]+[0,.1,0];rest[24]=head+[0,.02,-.055]
 b64=lambda x:base64.b64encode(x.tobytes()).decode()
 fm=(np.abs(np.stack(list(mor.values()))).sum((0,2))>1e-5);fi=np.where(fm)[0]
 o=dict(n=int(nv),pos=b64(np.round(P0/2*32767).astype('<i2')),nor=b64(np.clip(np.round(N0/np.maximum(np.linalg.norm(N0,axis=1,keepdims=True),1e-9)*127),-127,127).astype(np.int8)),uv=b64(np.round(np.clip(UV,0,1)*65535).astype('<u2')),j=b64(JO.astype(np.uint8)),i=b64(IA.astype('<u2')),ink=b64(np.round(IN*255).astype(np.uint8)),nb=int(len(T(0))),fi=b64(fi.astype('<u2')),mor={k:b64(np.clip(np.round(v[fi]/.05*32767),-32767,32767).astype('<i2')) for k,v in mor.items()})
 we=np.floor(WE/np.maximum(WE.sum(1,keepdims=True),1e-6)*255+.5);we[np.arange(len(we)),we.argmax(1)]+=255-we.sum(1);o['w']=b64(we.astype(np.uint8))
 o['rest']=[[round(float(v),5) for v in q] for q in rest];hs=1 if girl else 1.12
 o['grip']=dict(L=dict(y=[1,0,0],s=[0,0,1],g=[.071*hs,-.027*hs,-.004]),R=dict(y=[-1,0,0],s=[0,0,1],g=[-.071*hs,-.027*hs,-.004]));o['tail']=[0,-.98,-.2];o['top']=round(float(top),4)
 js='// 由 tools/people.py 生成。原模型：VRoid Project 官方示范模型 AvatarSample（允许修改、再分发、商用）\nexport default '+json.dumps(o,separators=(',',':'))+';\n'
 open(f'{R}/js/p_{name}.js','w').write(js);print(name,'顶点',nv,'三角',len(IA)//3,'js',len(js)//1024,'KB','图',os.path.getsize(f'{R}/art/p_{name}.webp')//1024,'KB 高',round(top,3))
for n in(sys.argv[1:] or PEOPLE):build(n)
