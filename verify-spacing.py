"""JLCPCB spacing limits, measured on the built copper of the selected panel and every board on it.

Via hole to copper of another net: 0.2 mm. Pads of different nets: 0.15 mm.
Break-off holes: 0.3 mm, edge to edge. JLCPCB moves holes that are closer.
Holes of parts and slots to via holes: 0.25 mm. Screw holes to copper: 0.2 mm (0.17 mm for the pegs in the USB socket footprints of JLCPCB).
Slots: 1 mm wide. No via hole in the solder paste of a part.
"""
import json, math, sys
from shapely.geometry import Point,LineString,Polygon,box
from shapely.affinity import rotate
from shapely.strtree import STRtree
failed=0
boards = sys.argv[1:] or ('panel6','resetter-v3','motor','programmer',*[f'display-{n}' for n in ('slate','marquee','ticker','baton','tile','speck')])
for f in boards:
    j=json.load(open(f'output/{f}.circuit.json')); by=lambda k:[e for e in j if e['type']==k]
    comp={e['source_component_id']:e.get('name') for e in by('source_component')}; sp={e['source_port_id']:f"{comp.get(e.get('source_component_id'))}.{e.get('pin_number')}" for e in by('source_port')}; port={e['pcb_port_id']:sp.get(e['source_port_id']) for e in by('pcb_port')}
    A=['top','inner1','inner2','bottom']; it=[]
    for p in by('pcb_smtpad'):
        g=Polygon([(q['x'],q['y']) for q in p['points']]) if 'points' in p else Point(p['x'],p['y']).buffer(p['radius'],32) if p['shape']=='circle' else rotate(box(p['x']-p['width']/2,p['y']-p['height']/2,p['x']+p['width']/2,p['y']+p['height']/2),p.get('ccw_rotation') or 0)
        it.append(('pad',port.get(p.get('pcb_port_id')),p['layer'],g))
    for i,v in enumerate(by('pcb_via')):
        for l in A: it.append(('via',f'via{i}',l,Point(v['x'],v['y']).buffer(v['outer_diameter']/2,32)))
    for i,p in enumerate(by('pcb_plated_hole')):
        a,b=p.get('outer_width') or p['outer_diameter'],p.get('outer_height') or p['outer_diameter']; q=min(a,b)/2; c=(p['x'],p['y'])
        g=rotate(LineString([(c[0]-a/2+q,c[1]-b/2+q),(c[0]+a/2-q,c[1]+b/2-q)]).buffer(q,32) if abs(a-b)>1e-6 else Point(c).buffer(q,32),p.get('ccw_rotation') or 0,origin=c)
        for l in A: it.append(('pth',f'pth{i}',l,g))
    for k,t in enumerate(by('pcb_trace')):
        for a,b in zip(t['route'],t['route'][1:]):
            if a['route_type']==b['route_type']=='wire' and a['layer']==b['layer']: it.append(('trace',t['pcb_trace_id'],a['layer'],LineString([(a['x'],a['y']),(b['x'],b['y'])]).buffer(a['width']/2,16)))
    for p in by('pcb_copper_pour'):
        s=p.get('brep_shape'); r=lambda r:[(v['x'],v['y']) for v in r['vertices']]
        it.append(('pour','',p['layer'],Polygon(r(s['outer_ring']),[r(x) for x in s['inner_rings']]) if s else Polygon([(q['x'],q['y']) for q in p['points']])))
    P=list(range(len(it)))
    def fd(x):
        while P[x]!=x:P[x]=P[P[x]];x=P[x]
        return x
    T=STRtree([i[3] for i in it]); first={}
    for a,i in enumerate(it):
        if i[0] in('via','pth'):
            if i[1] in first:P[fd(a)]=fd(first[i[1]])
            first.setdefault(i[1],a)
        for b in T.query(i[3]):
            if b>a and it[b][2]==i[2] and i[3].intersects(it[b][3]):P[fd(int(b))]=fd(a)
    bad=[]
    for i,v in enumerate(by('pcb_via')):
        h=Point(v['x'],v['y']).buffer(v['hole_diameter']/2,32)
        for b in T.query(h.buffer(.2)):
            o=it[b]
            if fd(int(b))!=fd(first[f'via{i}']) and o[0]!='via':
                d=h.distance(o[3])
                if d<.1995: bad.append((round(d,3),o[2],o[0],o[1],round(v['x'],2),round(v['y'],2)))
    paste=[rotate(box(p['x']-p['width']/2,p['y']-p['height']/2,p['x']+p['width']/2,p['y']+p['height']/2),p.get('ccw_rotation') or 0) for p in by('pcb_solder_paste') if p.get('layer')=='top' and 'width' in p and 'x' in p]
    wet=[(v['x'],v['y']) for v in by('pcb_via') if any(g.distance(Point(v['x'],v['y']))<.17 for g in paste)]
    pp=[]
    for a,i in enumerate(it):
        if i[0]!='pad':continue
        for b in T.query(i[3].buffer(.16)):
            if b>a and it[b][0]=='pad' and it[b][2]==i[2] and fd(int(b))!=fd(a):
                d=i[3].distance(it[b][3])
                if d<.1495:pp.append((round(d,3),i[1],it[b][1]))
    holes=[(e['x'],e['y'],e['hole_diameter']/2) for e in by('pcb_hole')]
    close=[(round(math.dist(a[:2],c[:2])-a[2]-c[2],3),a[:2]) for i,a in enumerate(holes) for c in holes[i+1:] if math.dist(a[:2],c[:2])-a[2]-c[2]<.3]
    drill=[]
    for p in by('pcb_plated_hole'):
        w=p.get('hole_width') or p['hole_diameter']; t=p.get('hole_height') or p['hole_diameter']; q=min(w,t)/2; c=(p['x'],p['y'])
        drill.append(rotate(LineString([(c[0]-w/2+q,c[1]-t/2+q),(c[0]+w/2-q,c[1]+t/2-q)]).buffer(q,32) if abs(w-t)>1e-6 else Point(c).buffer(q,32),p.get('ccw_rotation') or 0,origin=c))
    drill+=[Point(x,y).buffer(r,32) for x,y,r in holes]
    touch=[(round(d,3),(round(v['x'],2),round(v['y'],2))) for v in by('pcb_via') for g in drill for d in [g.distance(Point(v['x'],v['y']))-v['hole_diameter']/2] if d<.25]
    peg=[]
    for x,y,r in holes:
        h=Point(x,y).buffer(r,64); lim=.17 if r<.35 else .1985
        for b in T.query(h.buffer(.2)):
            d=h.distance(it[b][3])
            if d<lim: peg.append((round(d,3),it[b][0],it[b][2],round(x,2),round(y,2)))
    for what,found in (('via hole touches another hole',touch),('screw hole to copper',peg),('via in solder paste',wet),('via hole to copper',bad),('pad to pad',pp),('hole to hole',close)):
        if found: print('  FAIL',f,what,len(found),sorted(found)[:3]); failed+=1
panel=json.load(open(f'output/{boards[0]}.circuit.json')); slots=[Polygon([(q['x'],q['y']) for q in e['points']]) for e in panel if e['type']=='pcb_cutout']
gap=min(g.distance(Point(e['x'],e['y']))-e['hole_diameter']/2 for e in panel if e['type']=='pcb_hole' for g in slots); print(f'break-off holes at least {gap:.2f} mm from the slots')
if gap<.1: print('  FAIL a hole touches a slot'); failed+=1
for e in panel:
    if e['type']=='pcb_cutout':
        g=Polygon([(q['x'],q['y']) for q in e['points']]); left=g.difference(g.buffer(-.49,join_style=2).buffer(.4901,join_style=2))
        if left.area>.05: print('  FAIL slot narrower than 1 mm at',[round(v,1) for v in left.bounds]); failed+=1
print('FAILED' if failed else 'JLCPCB spacing: vias, pads, slots and break-off holes pass on the panel and every board'); raise SystemExit(bool(failed))
