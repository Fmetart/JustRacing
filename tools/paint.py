"""Paint building and road atlases, synthesize aggregate normals and integrate a cloud layer."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps
import numpy as np,random,math,os
from scipy.ndimage import gaussian_filter, map_coordinates
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','model'))
R=random.Random(873);pick=R.choice;ri=R.randint;u=R.uniform;np.random.seed(22)
font='C:/Windows/Fonts/YuGothB.ttc';latin='C:/Windows/Fonts/arialbd.ttf';heavy='C:/Windows/Fonts/impact.ttf'
def rect(x,y,w,h,f):d.rectangle((x,y,x+w-1,y+h-1),fill=f)
def txt(s,x,y,w,h,c='white',f=font,edge=0):
 F=ImageFont.truetype(f,128);b=F.getbbox(s,stroke_width=edge);t=Image.new('L',(b[2]-b[0],b[3]-b[1]));ImageDraw.Draw(t).text((-b[0],-b[1]),s,font=F,fill=255,stroke_width=edge);t=t.crop(t.getbbox()).resize((int(w),int(h)),Image.Resampling.LANCZOS);im.paste(c,(int(x),int(y),int(x+w),int(y+h)),t)
def canvas(w,h,bg):
 global im,d
 im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im)
def done(x,y,grain=4,glow=0):
 a=np.asarray(im,dtype=float)
 if glow:
  b=im.filter(ImageFilter.GaussianBlur(6));a+=np.array(b)*glow
 a+=np.random.randn(*a.shape[:2],1)*grain;atlas.paste(Image.fromarray(np.uint8(a.clip(0,255))),(x,y))
atlas=Image.new('RGB',(4096,4096),'#ffffff')
for k in range(8):
 wall=['#4c5064','#202738','#555975','#323a53','#181c30','#555264','#243454','#28293b'][k];canvas(1024,1024,wall);nx=[8,12,6,9,8,5,14,7][k];ny=[5,6,5,6,6,5,5,5][k]
 for j in range(ny):
  y=round(j*1024/ny);h=round(1024/ny);rect(0,y,1024,3,'#101523');rect(0,y+3,1024,3,'#6c6880');rect(0,y+h-16,1024,12,'#191e32');warm=pick([True,False]);lit=R.random()>.26
  for i in range(nx):
   x=round(i*1024/nx);w=round(1024/nx);rect(x,y,2,h,'#161727');pad=14 if k in [0,2,5] else 4;t=y+(28 if k in [0,2,3,5,7] else 9);wh=h-(55 if k in [0,2,3,5,7] else 26);q=x+pad;ww=w-pad*2
   rect(q-5,t-6,ww+10,wh+10,'#101328');rect(q,t,ww,wh,'#0b172c');on=lit and R.random()>.32
   base=np.array(pick([(252,201,139),(196,145,86),(215,176,132)]) if warm else pick([(185,208,239),(94,137,178),(169,181,203)])) if on else np.array(pick([(39,52,76),(18,31,51),(46,50,76),(21,32,52)]))
   for r in range(wh):rect(q,t+r,ww,1,tuple(np.uint8(np.clip(base*((.6+.4*(1-r/wh)) if r>wh*.24 else .45),0,255))))
   if on:
    rect(q+6,t+int(wh*.158),ww-13,5,'#fffceb');rect(q+9,t+int(wh*.24),ww-18,2,'#f4faff')
    for l in range(ri(1,5)):
     hh=ri(5,int(wh*.52));rect(q+ri(1,ww-18),t+wh-hh,ri(5,21),hh,pick(['#2f3951','#373544','#52515b']))
   if R.random()<.47:
    for r in range(0,ri(4,wh-1),5):rect(q,t+r,ww,2,tuple(map(int,base*.42)))
   if k in [2,5,7]:rect(q+ww*.51,t,4,wh,'#1b2033')
   rect(q,t+wh-8,ww,7,'#11172a');rect(q-5,t+wh,ww+10,3,'#696f83');rect(q-2,t,3,wh,'#151c2d')
  if k in [2,5]:
   rect(0,y+h-50,1024,5,'#191c28');rect(0,y+h-45,1024,2,'#8e8998');
   for i in range(0,1024,10):rect(i,y+h-45,3,39,'#1e2737')
 done((k%4)*1024,(k//4)*1024,4,.07)
colors=['#ff243b','#16bce4','#ff9620','#2b4cfa','#fc326e','#ff4921','#f3f7ff','#67f7cc']
for i in range(16):
 canvas(512,256,'#121424');warm=i%3==0;light='#fff2b9' if warm else '#e0f6ff';frame='#413237' if warm else '#22334c'
 rect(5,5,502,242,'#89705a' if warm else '#46536b');
 for x in range(-90,512,116):
  d.polygon([(x,0),(x+52,0),(x+82,70),(x+53,70)],fill='#494044');d.line((x+4,10,x+45,10),light,5);d.line((x+20,42,x+62,42),light,5)
 rect(0,69,512,131,'#241d27')
 for k in range(4):
  for x in range(0,512,11):
   hh=ri(11,25);rect(x+1,98+k*31-hh,9,hh,pick(colors+['#94857a','#47413d','#ded3a7']*2));rect(x+1,91+k*31,8,4,'#ffefbf')
  rect(0,99+k*31,512,3,light);rect(0,103+k*31,512,4,'#44424b')
 rect(0,218,512,37,frame);rect(147,45,108,193,'#615752' if warm else '#414753');rect(158,61,86,91,'#282837');rect(174,99,55,26,'#f17542');txt('営業中',178,102,46,19);rect(241,123,4,49,light)
 for j in range(5):
  x=ri(261,464) if j>1 else ri(4,82);y=ri(35,165);rect(x,y,41,58,pick(colors));txt(pick(['生','氷','食','祭','新','¥']),x+2,y+3,37,31);rect(x+4,y+46,32,4,light)
 for x in [3,76,144,255,340,427,503]:rect(x,0,9,256,frame);rect(x,0,2,256,'#888b91')
 rect(0,0,512,18,frame);rect(0,41,512,7,frame);rect(0,14,512,5,light);rect(0,208,512,5,frame)
 if warm:
  for x in range(2,512,51):rect(x,0,47,63,pick(['#aa2927','#a72525','#952321']));txt(pick('麺酒鮨屋'),x+5,11,35,37)
 done(i%8*512,2048+i//8*256,4,.16)
vertical=['居酒屋','カラオケ','大黒薬局','新宿一番街','焼肉横丁','ホテル','ゲーム','中華料理','ラーメン','喫茶室','免税店','美術館','寿司','東京電機','鉄板焼','書店','珈琲','焼鳥','文化劇場','天然温泉','レンタル','立飲み','深夜食堂','映画館']
pal=[('#ae0a21','#fff5cd'),('#101737','#09e0ff'),('#e6edf0','#db0c29'),('#0f1930','#ff3955'),('#ffcb49','#201633'),('#2253cc','#d9ffff'),('#24234c','#ff4c9b'),('#c22106','#fff0a1')]
for i,s in enumerate(vertical):
 bg,fg=pal[i%8];canvas(128,768,bg);d.rectangle((5,6,122,762),outline=fg,width=3);d.ellipse((23,24,105,106),fill=fg);txt('光星京東夢空丸力'[i%8],36,37,56,56,bg,edge=2);dh=min(157,537//len(s));
 for j,c in enumerate(s):txt(c,17,410-dh*len(s)//2+dh*j,94,min(dh-10,123),fg,edge=3)
 txt(pick(['24H','3F','B1','5F','2F','1F']),25,694,78,46,fg,heavy);done(i*128,2560,2,.24)
for i,(s,en) in enumerate([('らーめん 源','MENYA GEN'),('東 都 銀 行','TOHTO BANK'),('大黒薬局','DAIKOKU DRUG'),('星野カメラ','HOSHINO CAMERA'),('松屋書店','BOOKS'),('東京酒場','TOKYO BAR'),('新宿百貨店','SHINJUKU STORE'),('炭火 焼肉','SUMIBI'),('夜桜横丁','YOZAKURA'),('青空市場','AOZORA MART'),('寿 司','SUSHI'),('電気商会','ELECTRIC'),('一番珈琲','COFFEE'),('牛丼 まる','MARU'),('富士スポーツ','FUJI SPORTS'),('桜 ゲーム','ARCADE')]):
 bg,fg=pal[i%8];canvas(512,128,bg);rect(0,4,512,4,fg);rect(0,116,512,6,fg);txt(s,27,14,458,69,fg,edge=3);txt(en,133,89,246,18,fg,latin);done(i%8*512,3328+i//8*128,2,.2)
# Graphic billboards: original railway, soda, electronics, radio and cosmetics campaigns
for i in range(8):
 bg,fg=pal[(i+1)%8];canvas(512,512,bg)
 for r in range(510,0,-5):
  c=tuple(int(a*(.31+.69*(1-r/511))) for a in Image.new('RGB',(1,1),bg).getpixel((0,0)));d.ellipse((170-r,212-r,170+r,212+r),fill=c)
 if i%2==0:
  d.ellipse((158,53,428,323),fill=fg);d.polygon([(0,366),(241,126),(277,126),(512,356),(512,512),(0,512)],fill=bg);d.polygon([(152,221),(241,126),(277,126),(359,203),(302,175),(289,209),(237,168),(217,199),(219,173)],fill='white');
  for j in range(14):d.line((0,351+j*11,512,351+j*11),fg,ri(1,6))
  txt(['富士','光速','東京','未来'][i//2],18,22,96,187,'white',edge=3)
 else:
  for j in range(16):d.arc((82+j*7,7+j*7,538-j*7,458-j*7),j*11,j*11+242,fg,4)
  txt(['01','FM','氷','夜'][i//2],156,98,269,199,'white',heavy if i<4 else font,5)
 txt(['FUJI RAIL','HIKARI','SHINKAI','98.2 MHz','TOKYO','SODA','MIRAI','MIDNIGHT'][i],27,367,452,91,'#ffffff',heavy);txt('新宿 ・ 東京 ・ 渋谷    2 0 2 6',44,476,414,16,fg);done(i*512,3584,3,.15)
for k in range(2):
 canvas(1024,384,'#0b438e' if not k else '#126048');d.rounded_rectangle((5,5,1018,378),radius=18,outline='#e6fafa',width=9)
 for i,(s,en) in enumerate(([('渋谷','Shibuya'),('新宿','Shinjuku'),('上野','Ueno')],[('池袋','Ikebukuro'),('銀座','Ginza'),('神田','Kanda')])[k]):
  x=66+i*349;txt(s,x,34,188,73);txt(en,x,117,178,37,'white',latin)
 for p in [[(513,347),(513,181)],[(513,273),(241,273)],[(513,273),(786,273)]]:d.line(p,'white',14)
 for pts in [[(482,206),(513,165),(544,206)],[(257,240),(212,273),(257,306)],[(770,240),(815,273),(770,306)]]:d.polygon(pts,'white')
 d.ellipse((56,218,161,323),outline='white',width=5);txt('20',77,242,63,56,'white',latin);done(3072,2560+k*384,2)
atlas.save('city.webp',quality=94,method=5)
# 112 m repeat, intersection at centre. Pixel space Y follows world Z.
canvas(4096,4096,'black');S=4096/112
def paint(x,z,w,h,c='#c4c8ca'):rect(2048+(x-w/2)*S,2048+(z-h/2)*S,w*S,h*S,c)
for turn in range(2):
 for s in [-1,1]:
  paint(s*.098,34,.088,44,'#ff9917');paint(s*.098,-34,.088,44,'#ff9917');paint(7.97*s,33,.143,46);paint(7.97*s,-33,.143,46)
  for i in range(7):
   paint(s*4.07,15+7*i,.137,3.3);paint(s*4.07,-15-7*i,.137,3.3)
  paint(-4.12*s,13*s,7.8,.41)
  for j in range(17):paint(-7.12+.89*j,10.22*s,.43,3.04)
  for x in [2.05,6.04]:
   for z in [20,41]:
    paint(-x*s,z*s,.19,3.28);d.polygon([(2048+(-x+dx)*s*S,2048+(z+dz)*s*S) for dx,dz in [(0,-2.4),(.43,-.58),(0,-1),(-.43,-.58)]],fill='#d0d6dc')
    if x>4:d.line([(2048+(-x+dx)*s*S,2048+(z+dz)*s*S) for dx,dz in [(0,.53),(-.78,-.42),(-.78,.03)]],'#d0d6dc',7)
 im=im.transpose(Image.Transpose.ROTATE_90);d=ImageDraw.Draw(im)
im.save('lines.webp',lossless=True)
N=1024
def noise(s):
 a=gaussian_filter(np.random.randn(N,N),s,mode='wrap');return a/a.std()
raw=noise(0);micro=noise(.72);mid=noise(2.6);low=noise(13);l=noise(49);pool=low*.36+l*.76+mid*.15+micro*.08;grain=raw*.65+micro*.48+mid*.21+low*.12+l*.16
field=np.stack([(np.roll(grain,1,axis=i)-grain)*39+128 for i in (0,1)]+[pool*54+128,grain*39+116],axis=2);Image.fromarray(np.uint8(field.clip(0,255))).save('stone.webp',lossless=True)
# Integrate a periodic 3D cloud volume along elevation rays for a cylindrical sky probe.
N=128
field=np.zeros((N,N,N),np.float32)
for sm,weight in [(10,.65),(4,.31),(2,.17),(.8,.088),(0,.04)]:
 v=gaussian_filter(np.random.randn(N,N).astype('f'),sm,mode='wrap');field+=v/v.std()*weight
Y,X=np.mgrid[0:448,0:1792];ang=X*np.pi/896;el=(448-Y)/448*np.pi/2;ray=np.stack([np.cos(ang)*np.cos(el),np.sin(ang)*np.cos(el),np.sin(el)]);T=np.ones_like(el);C=np.zeros((*el.shape,3));glare=np.maximum(0,ray[1]*.87+ray[2]*.49)**11
for dist in np.geomspace(12,240,58):
 h=ray[2]*dist;mask=np.maximum(0,1-abs(h-23)/11);p=(ray*dist).astype('f');density=np.maximum(0,map_coordinates(field,p,mode='grid-wrap',order=1)*.68+mask*1.54-1.26)*mask;opacity=1-np.exp(-density*.31);C+=(T*opacity)[:,:,None]*(np.array([22,27,54])+(np.maximum(0,h-16)*2.7+glare*65)[:,:,None]*[.6,.76,1]);T*=1-opacity
C+=T[:,:,None]*([23,45,92]+glare[:,:,None]*[85,84,80]);a=np.exp(-el*4.7)[:,:,None];C=C*(1-a)+a*[116,105,153];Image.fromarray(np.uint8(C.clip(0,255))).save('sky.webp',quality=96)
