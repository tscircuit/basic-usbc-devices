"""Generate and verify independent breakaway carrier geometry for Panel5."""
import json
from pathlib import Path
from shapely.geometry import Point, Polygon, box
from shapely.affinity import translate
from shapely.ops import unary_union

OUT = Path("output/panel5-build")
layout = json.loads(Path("panel5-layout.json").read_text())
size = layout["panelSize"]
frame = box(-size["width"]/2, -size["height"]/2, size["width"]/2, size["height"]/2)
outlines, slots, drills, bridges, rings = [], [], [], [], []
elements = []

def hole(x,y,d,name):
    drills.append(Point(x,y).buffer(d/2))
    elements.append(dict(type="pcb_hole",pcb_hole_id=name,x=x,y=y,hole_shape="circle",hole_diameter=d,is_covered_with_solder_mask=False))

for m in layout["modules"]:
    data = json.loads(Path(m["file"]).read_text())
    board, = (e for e in data if e["type"] == "pcb_board")
    assert (board["width"],board["height"],board["thickness"]) == (m["w"],m["h"],1.6), m["name"]
    assert m["rotation"] == 0
    local = Polygon([(p["x"],p["y"]) for p in board["outline"]]) if board.get("outline") else box(-m["w"]/2,-m["h"]/2,m["w"]/2,m["h"]/2)
    assert local.is_valid
    outline = translate(local,m["x"],m["y"])
    outlines.append(outline)
    ring = outline.buffer(3,join_style=2).difference(outline)
    rings.append(outline.buffer(3,join_style=2))
    tab_boxes = []
    for sign, edge in [(-1,m.get("leftEdge",-m["w"]/2)),(1,m.get("rightEdge",m["w"]/2))]:
        for n,y in enumerate(m["tabs"]):
            x0,x1=sorted([edge-sign*.25,edge+sign*3.5])
            bridge=translate(box(x0,y-2,x1,y+2),m["x"],m["y"])
            tab_boxes.append(bridge)
            # Check the full carrier-side tab beyond the perforation row.
            a,b=sorted([edge+sign*.5,edge+sign*3.5])
            bridges.append((m["name"],translate(box(a,y-2,b,y+2),m["x"],m["y"])))
            for k,d in enumerate([-1.6,-.8,0,.8,1.6]):
                hole(m["x"]+edge+sign*.15,m["y"]+y+d,.5,f"panel_tab_{m['name']}_{sign}_{n}_{k}")
    cut=ring.difference(unary_union(tab_boxes))
    assert cut.is_valid
    for p in getattr(cut,"geoms",[cut]):
        assert p.geom_type=="Polygon" and not p.interiors
        slots.append(p)
        elements.append(dict(type="pcb_cutout",pcb_cutout_id=f"panel_slot_{len(slots)}",shape="polygon",points=[dict(x=x,y=y) for x,y in list(p.exterior.coords)[:-1]]))

for i,ring in enumerate(rings):
    assert frame.contains(ring),layout["modules"][i]["name"]
    for other in rings[:i]:
        assert ring.distance(other)>=5-1e-7,"insufficient 5 mm carrier web"

w,h=size["width"],size["height"]
for i,(x,y) in enumerate([(-w/2+3,h/2-3),(w/2-3,h/2-3),(-w/2+3,-h/2+3)]):
    hole(x,y,3,f"panel_tool_{i}")
for i,(x,y) in enumerate([(-w/2+10,h/2-3),(w/2-10,h/2-3),(w/2-10,-h/2+3)]):
    elements.append(dict(type="pcb_smtpad",pcb_smtpad_id=f"panel_fid_{i}",shape="circle",x=x,y=y,radius=.5,layer="top",is_covered_with_solder_mask=False,soldermask_margin=.5))
material=frame.difference(unary_union(slots+drills))
carrier=material.difference(unary_union(outlines))
assert material.is_valid and material.geom_type=="Polygon","unattached island"
assert carrier.is_valid and carrier.geom_type=="Polygon","carrier relies on neighboring modules"
for name,bridge in bridges:
    assert bridge.difference(carrier).area<1e-7,f"unsupported tab: {name}"
OUT.mkdir(parents=True,exist_ok=True)
(OUT/"mechanics.json").write_text(json.dumps(elements,indent=2)+"\n")
print(f"{len(outlines)} boards; {len(bridges)} tabs independently reach the continuous carrier; {len(slots)} slots")
