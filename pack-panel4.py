from functools import lru_cache
import json
names=['limit','button','toggle','dial','position','distance','hub','display','resetter','buzzer']
sizes=[(24,30)]*6+[(44,42),(32,42),(42,42),(24,30)]
@lru_cache(None)
def solve(mask):
 if mask&(mask-1)==0:
  i=mask.bit_length()-1;w,h=sizes[i]
  return {(w,h):[(i,0,0,w,h,0)],(h,w):[(i,0,0,h,w,90)]}
 out={};sub=(mask-1)&mask
 while sub:
  other=mask^sub
  if other and sub<other:
   for (w1,h1),a in solve(sub).items():
    for (w2,h2),b in solve(other).items():
     for vertical in [False,True]:
      w,h=(max(w1,w2),h1+h2+3) if vertical else (w1+w2+3,max(h1,h2))
      if (w,h) in out:continue
      dx,dy=(0,h1+3) if vertical else (w1+3,0)
      out[w,h]=a+[(i,x+dx,y+dy,bw,bh,r) for i,x,y,bw,bh,r in b]
  sub=(sub-1)&mask
 # Pareto frontier
 best={};lowh=99999
 for (w,h),p in sorted(out.items()):
  if h<lowh:best[w,h]=p;lowh=h
 return best
best=sorted(solve(1023).items(),key=lambda a:((a[0][0]+16)*(a[0][1]+16),abs(a[0][0]-a[0][1])))
for (w,h),p in best[:5]:print(w+16,h+16,(w+16)*(h+16),p)
(w,h),p=best[0]
media = [('camera',44,39),('audio',32,32)]
row_width = sum(width for _,width,_ in media) + 3
row_height = max(height for _,_,height in media)
assert row_width <= w
# Each row has a 3 mm routing slot. Leave 3 mm of solid handling rail between them.
row_gap = 9
module_height = h + row_gap + row_height
modules = [dict(name=names[i],x=x+bw/2-w/2,y=y+bh/2-module_height/2,w=bw,h=bh,rotation=r)
           for i,x,y,bw,bh,r in p]
left = -row_width/2
for name,width,height in media:
    modules.append(dict(name=name,x=left+width/2,y=h+row_gap+height/2-module_height/2,w=width,h=height,rotation=0))
    left += width+3
with open('panel4-layout.json','w') as f:
    json.dump({'panelSize':{'width':w+16,'height':module_height+16},'modules':modules,
               'method':'Preserve the packed ten-device group. Add a media row with 3 mm routing channels, a 3 mm solid rail between the groups, and 8 mm board-to-outline margins.'},f,indent=2)
    f.write('\n')
