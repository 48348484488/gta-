"""V3 modular artwork: original pixel polygons designed around the rig pivots.
No parts are cropped from a full-body image. Eight separately drawn directions,
15 body cards per direction, consistent palette, nearest-neighbor 3x export.
This is an experimental hand-specified procedural art candidate, not final art.
"""
from PIL import Image,ImageDraw
from pathlib import Path
import json,base64,io,math
P=Path(__file__).resolve().parents[1]
old=json.loads((P.parent/'android/adrian-assets/atlas-v11.json').read_text())
atlas={}
ink='#29232c';skin=['#70433c','#9a6050','#ba8065','#d6a080','#edbc91'];shirt=['#777d85','#abb1b4','#d9dad3','#f0eee3'];denim=['#262b37','#383e4c','#4e5664','#68717d'];shoe=['#45454d','#858c90','#c6c9c7','#e6e5dc'];cap=['#252732','#373b47','#525665']
# Relative coordinate drawings use an anatomical local origin; no resampling except 3x.
def make(name,pivot,end,fn):
 im=Image.new('RGBA',(80,80));d=ImageDraw.Draw(im)
 def poly(points,col,outline=None):d.polygon([(round(x+40),round(y+40)) for x,y in points],fill=col,outline=outline)
 def line(points,col,width=1):d.line([(round(x+40),round(y+40)) for x,y in points],fill=col,width=width)
 def ell(box,col):d.ellipse(tuple(round(z+40) for z in box),fill=col)
 fn(poly,line,ell)
 box=im.getbbox();assert box,name
 # Keep pivot and endpoint inside the image even if the articulation is transparent.
 anchors=[pivot]+([tuple(pivot[i]+end[i] for i in range(2))] if end else [])
 box=(min(box[0],*(int(a[0]+40) for a in anchors))-1,min(box[1],*(int(a[1]+40) for a in anchors))-1,max(box[2],*(int(a[0]+41) for a in anchors))+1,max(box[3],*(int(a[1]+41) for a in anchors))+1)
 im=im.crop(box);im=im.resize((im.width*3,im.height*3),Image.Resampling.NEAREST)
 p=[int((pivot[i]+40-box[i])*3) for i in range(2)]
 b=io.BytesIO();im.save(b,format='PNG',optimize=True)
 v={'w':im.width,'h':im.height,'p':p,'src':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()}
 if end:v['end']=[int(x*3) for x in end]
 atlas[name]=v
# Sector 0 looks from profile, sector 2 front, sector 6 back.
for direction in range(8):
 a=direction*math.pi/4
 front=math.sin(a);side=math.cos(a)
 # Signed screen-space face offset; rear directions do not show eyes.
 face=round(3*side);headw=8 if abs(front)>.8 else 7
 bodyw=round(7+5*abs(front));hipw=round(6+4*abs(front))
 prefix=f'D{direction}_'
 def head(p,l,e):
  w=headw
  p([(-w+2,-24),(w-2,-24),(w,-20),(w,-8),(w-3,-3),(2,0),(-3,-1),(-w,-8),(-w,-20)],skin[1],ink)
  p([(-w+2,-20),(w-2,-20),(w-1,-10),(w-4,-5),(0,-3),(-w+2,-9)],skin[2])
  p([(-w+3,-19),(w-3,-19),(w-3,-13),(-w+3,-12)],skin[3])
  if front>-.4:
   x=face
   l([(x-4,-13),(x-2,-13)],ink);l([(x+2,-13),(x+4,-13)],ink)
   l([(x,-12),(x+1,-9),(x-1,-9)],skin[1]);l([(x-2,-6),(x+2,-6)],skin[0])
   l([(x-4,-14),(x-2,-15)],skin[0])
  else:
   p([(-w+1,-20),(w-1,-20),(w-1,-10),(w-4,-8),(-w+1,-11)],cap[0])
   l([(-3,-9),(2,-9)],cap[2])
  p([(-w-1,-20),(-w+1,-25),(-w+4,-27),(w-3,-27),(w,-24),(w+1,-20),(w-1,-17),(-w,-17)],cap[0],ink)
  p([(-w+2,-25),(w-4,-25),(w-2,-22),(-w+1,-22)],cap[1])
  l([(-w+4,-26),(w-4,-26)],cap[2])
  if abs(side)>.4:
   s=1 if side>0 else -1
   p([(s*(w-2),-20),(s*(w+6),-19),(s*(w+5),-17),(s*(w-2),-17)],cap[1],ink)
  p([(-3,-5),(3,-5),(4,2),(-4,2)],skin[2])
 make(prefix+'head',(0,0),None,head)
 def torso(p,l,e):
  w=bodyw
  # bone runs upward from waist to neck. Transparent shoulder caps drawn separately.
  p([(-w+2,-25),(-4,-29),(4,-29),(w-2,-25),(w,-20),(w-2,-8),(w-3,3),(-w+3,3),(-w+2,-8),(-w,-20)],shirt[0],ink)
  p([(-w+3,-24),(-4,-27),(4,-27),(w-3,-23),(w-3,-8),(w-4,2),(-w+4,2),(-w+3,-9)],shirt[2])
  p([(-w+4,-22),(-4,-25),(-2,-19),(3,-19),(5,-25),(w-4,-22),(w-4,-16),(-w+4,-15)],shirt[3])
  if front>-.4:p([(-4,-28),(4,-28),(5,-23),(1,-20),(-3,-21),(-5,-23)],skin[2])
  else:l([(-4,-25),(4,-25)],shirt[1],2)
  l([(-w+4,-13),(-w+5,-7),(-w+4,-1)],shirt[1],2)
  l([(w-5,-13),(w-7,-6),(w-5,-2)],shirt[1])
  l([(-w+4,1),(w-4,1)],shirt[1])
 make(prefix+'torso',(0,0),(0,-29),torso)
 def pelvis(p,l,e):
  w=hipw
  p([(-w+2,-15),(w-2,-15),(w,-6),(w,5),(4,7),(0,3),(-4,7),(-w,5),(-w,-6)],denim[0],ink)
  p([(-w+2,-12),(w-2,-12),(w-1,-5),(w-2,4),(3,4),(0,1),(-4,4),(-w+2,4)],denim[1])
  l([(-w+1,-11),(w-1,-11)],cap[0],2)
  if front>-.4:
   l([(-w+3,-8),(-w+5,-5)],denim[2]);l([(w-3,-8),(w-5,-5)],denim[2]);l([(0,-8),(0,0)],denim[0])
   l([(-1,-11),(1,-11)],shoe[2])
  else:
   for x in (-w+3,w-5):l([(x,-7),(x+3,-7),(x+3,-2),(x+1,0),(x,-2),(x,-7)],denim[2])
 make(prefix+'pelvis',(0,0),(0,-15),pelvis)
 for k in range(2):
  # Independently drawn rounded caps extend past the joint; no black line through cap.
  for kind,length,r1,r2,colors in [('upper',17,5,4,skin),('lower',16,4,3,skin),('thigh',25,6,5,denim),('calf',25,5,4,denim)]:
   def limb(p,l,e,length=length,r1=r1,r2=r2,colors=colors,kind=kind,k=k):
    r1=max(3,r1-(1 if abs(front)<.2 and kind in ('thigh','calf') else 0))
    r2=max(2,r2-(1 if abs(front)<.2 and kind in ('thigh','calf') else 0))
    p([(-r1+1,-4),(r1-1,-4),(r1,0),(r1-1,length//2),(r2,length-1),(r2-1,length+4),(-r2+1,length+4),(-r2,length-1),(-r1,length//2),(-r1,0)],colors[1])
    l([(-r1,0),(-r1,length//2),(-r2,length-1)],colors[0])
    l([(r1,0),(r1-1,length//2),(r2,length-1)],colors[0])
    # Long coherent highlights, not transverse outlines at elbow or knee.
    p([(-r1+2,0),(1,-2),(r2-1,length//2),(r2-1,length+2),(-r2+1,length+2),(-r1+2,length//2)],colors[2])
    l([(-r1+2,3),(-r1+2,length//2),(-r2+1,length-3)],colors[3])
    if colors is denim:
     l([(r1-2,3),(r2-1,length-3)],denim[0])
     l([(-1,length//2+2),(2,length//2+4)],denim[2])
   make(prefix+kind+str(k),(0,0),(0,length),limb)
  def hand(p,l,e):
   p([(-3,-3),(3,-3),(4,1),(4,7),(2,10),(-2,10),(-4,6),(-5,2),(-3,0)],skin[1],ink)
   p([(-2,-2),(2,-2),(3,1),(2,8),(-2,8),(-3,5)],skin[2])
   l([(-1,4),(2,4)],skin[3]);l([(0,7),(2,7)],skin[0])
  make(prefix+'hand'+str(k),(0,0),None,hand)
  def foot(p,l,e):
   toe=round(side*7);left=min(-5,toe-4);right=max(5,toe+4)
   p([(-4,-4),(4,-4),(5,0),(right,3),(right,7),(left,7),(left,3),(-5,0)],shoe[0],ink)
   p([(-3,-3),(3,-3),(4,1),(right-1,3),(right-1,5),(left+1,5),(left+1,3)],shoe[2])
   l([(left+1,5),(right-1,5)],shoe[3],2)
   l([(toe-2,2),(toe+2,2)],shoe[1])
  make(prefix+'foot'+str(k),(0,0),None,foot)
assert len(atlas)==120,len(atlas)
(P/'app/src/main/cpp/generated').mkdir(parents=True,exist_ok=True)
out=P/'app/src/main/cpp/generated/modular.json'
out.write_text(json.dumps(atlas,separators=(',',':')))
print('MODULAR_V3_READY',len(atlas),'parts / 8 directions')
