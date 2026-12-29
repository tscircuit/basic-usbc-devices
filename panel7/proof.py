import json,base64,os
from pathlib import Path
os.chdir('output')
read=lambda f:json.load(open(f))
mods=read('panel7.layout.json')
j=read('panel7.circuit.json')
bg='#eff3f1';green='#145147';gold='#f0bf6a';silver='#cbd5d6';ink='#17232b'
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1968" height="1512" viewBox="-82 -63 164 126" font-family="DejaVu Sans">']
add=svg.append
def rect(x,y,w,h,c,r=.08):add(f'<rect x="{x-w/2}" y="{-y-h/2}" width="{w}" height="{h}" fill="{c}" rx="{r}"/>')
def dot(x,y,r,c):add(f'<circle cx="{x}" cy="{-y}" r="{r}" fill="{c}"/>')
def text(x,y,t,s=1,c='white',a='middle'):add(f'<text x="{x}" y="{-y}" fill="{c}" font-size="{s}" font-weight="bold" text-anchor="{a}">{t}</text>')
rect(0,0,164,126,bg)
text(-74,54,'Panel 7   /   USB-C sensors',4.7,ink,'start')
text(74,55,'C1    •    ASSEMBLY STUDY',2,green,'end')
text(74,51.8,'148 × 93 mm   /   2 layers   /   1.6 mm FR-4',1.6,green,'end')
rect(0,0,148,93,green,.2)
for e in j:
 t=e['type'];x=e.get('x');y=e.get('y')
 if t=='pcb_cutout':add('<polygon fill="'+bg+'" points="'+' '.join(str(p['x'])+','+str(-p['y']) for p in e['points'])+'"/>')
 if t=='pcb_hole':dot(x,y,e['hole_diameter']/2,bg)
 if t=='pcb_trace':
  for a,b in zip(e['route'],e['route'][1:]):
   if a.get('layer')==b.get('layer')=='top':add(f'<path d="M{a["x"]},{-a["y"]}L{b["x"]},{-b["y"]}" stroke="#347867" stroke-width="{a["width"]}" stroke-linecap="round"/>')
 if t=='pcb_via':dot(x,y,.25,'#548f78');dot(x,y,.14,ink)
 if t=='pcb_plated_hole':dot(x,y,e.get('outer_diameter',1.35)/2,gold);dot(x,y,e.get('hole_diameter',.9)/2,ink)
 if t=='pcb_smtpad':
  if x==None:continue
  if 'width' in e:rect(x,y,e['width'],e['height'],gold if not e.get('is_covered_with_solder_mask') else '#388469')
  else:dot(x,y,e.get('radius',.5),gold)
text(0,43.45,'PANEL 7     /     USB-C SENSORS     /     C1     /     ENGINEERING SAMPLE',1.35)
dims=[(3,3),(6.8,2.35),(3,2.5),(2.9,1.6),(2.4,2),(12,12),(9.9,3.9),(4.4,5),(4.9,3.9),(4.4,5)]
for i,m in enumerate(mods):
 x,y=m['x'],m['y']
 text(x,y+m['h']/2-1.1,m['id'].upper(),1.14)
 text(x,y-m['h']/2-1.85,m['mpn'],1.4,ink)
 items=read(m['id']+'.circuit.json')
 names={e['source_component_id']:e['name'] for e in items if e['type']=='source_component'}
 for e in sorted(items,key=lambda item:i==5 and names.get(item.get('source_component_id'))=='U3'):
  if e['type']!='pcb_component':continue
  n=names[e['source_component_id']]
  a=x+e['center']['x'];b=y+e['center']['y']
  if n=='J2':continue
  if n[0] in 'RC':rect(a,b,1.6,.81,'#ba9668' if n[0]=='C' else ink);continue
  w,h={'J1':(9,7.2),'Y1':(2.5,3.2),'U1':(7.2,5.3),'U2':(1.7,2.9),'U3':dims[i],'U4':(3,3),'D1':(1.7,2.9)}[n]
  if n=='U3' and i==5:
   for r,c in [(6,ink),(5.7,silver),(5.15,'#e5eceb'),(3.65,'#f8fafa')]:dot(a,b,r,c)
   continue
  if n=='J1':b=y-m['h']/2+3.35
  rect(a,b,w,h,silver if n in ('J1','Y1') else ink,.22)
  if n=='J1':rect(a,b-3.03,8.5,.63,'#536067');rect(a,b+.6,3,1.4,'#abb7bb')
  if n=='U1':text(a,b-.31,'CH341T',.97,silver);dot(a-2.9,b-1.92,.23,silver)
  if n=='U3' and i==8:
   text(a,b-.32,'AS5600',.86,silver)
   for dx in (-4,4):text(a+dx,b-.42,'+',1.2)
   dot(a-1.9,b-1.35,.21,silver)
  if n=='U3' and i==0:dot(a,b,.63,'#857465')
  if n=='U3' and i in (1,4):dot(a,b,.65,'#5b6672')
 if i==9:text(x-2,y+18.7,'T-    T+',.83)
text(-74,-53,'01–05    24 × 30 mm',1.95,green,'start')
text(-74,-57,'06–10    24 × 44 mm',1.95,green,'start')
text(74,-53,'USB-C to I²C   /   Separate boards before use',1.85,ink,'end')
text(74,-57,'Illustrative component bodies   •   Engineering review only',1.6,ink,'end')
add('</svg>')
Path('overview.svg').write_text(''.join(svg))
