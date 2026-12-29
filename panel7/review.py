from pathlib import Path
import json,base64,os
os.chdir('output')
def emb(file):
 return 'data:image/svg+xml;base64,'+base64.b64encode(Path(file).read_bytes()).decode()
mods=json.load(open('panel7.layout.json'))
notes=['Non-contact surface temperature. Keep the IR aperture clear and fill the field of view with the target.','Ambient light in lux. Align the optical window with the enclosure.','Acceleration and angular rate. Load the Bosch configuration at startup.','Three-axis magnetic field. Use nonmagnetic mounting hardware.','RGBC under external illumination. Calibrate with a white reference.','AM312 PIR motion input on TCA9536 P0. Check the module lead order before fitting.','Bridge input for an external load cell. Wire E+, E−, A−, A+ from left to right.','Low-current bench prototype only. Do not connect a load until conductor widths and protection have been reviewed.','12-bit absolute angle. Center a diametrically magnetized magnet above U3. Check field strength before reading the shaft angle.','MAX31856 via TCA9536 software SPI. Connect T− on the left, T+ on the right. Configure the probe type.']
for i,m in enumerate(mods):
 k=m['id']
 m.update(note=notes[i],pcb=emb(k+'.pcb.svg'),sch=emb(k+'.schematic.svg'),findings=len(json.load(open(k+'.checks.json'))))
html="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Panel 7 · Design review</title>
<style>body{background:#eff3f1;margin:0;color:#152a2a;font:16px system-ui}header,footer{padding:15px 3vw;display:flex;align-items:center;gap:12px;flex-wrap:wrap}header{background:white;border-bottom:1px solid #cad9d6}strong{margin-right:auto}button,select{background:#fff;border:1px solid #c7d6d2;color:inherit;border-radius:8px;font:inherit;padding:8px;cursor:pointer}main{height:calc(100dvh - 188px);display:grid;place-items:center;overflow:auto}img{width:100%;height:100%;object-fit:contain;min-height:0;cursor:zoom-in}img.big{width:220vw;height:180vh;cursor:zoom-out}footer{font-size:14px;line-height:1.5}b{color:#155d51}#note{max-width:850px}@media(max-width:680px){main{height:54vh}strong{width:100%}}</style>
<header><strong>Panel 7 / Engineering review · C1</strong><select aria-label="Board" id="board"><option>Full panel</option></select><select aria-label="Drawing" id="drawing"></select><button id="zoom">Zoom in</button></header><main><img alt="Design drawing"></main><footer><b></b><span id="note"></span></footer>
<script>const data=DATAHERE;const $=s=>document.querySelector(s),pic=$('img'),sel=$('#board'),view=$('#drawing')
data.mods.forEach((m,i)=>sel.add(new Option((i+1)+' · '+m.id.toUpperCase()+' / '+m.mpn)))
function show(){let m=data.mods[sel.selectedIndex-1];pic.className='';$('#zoom').textContent='Zoom in';pic.src=(m||data)[view.value];$('b').textContent=m?m.w+' × '+m.h+' mm · I²C '+m.address+' · '+m.findings+' check entries':'148 × 93 mm · Prototype';$('#note').textContent=m?m.note:'Select a board to inspect its layout or schematic. Component bodies in the assembly view are illustrative. Fabrication review pending.'}
sel.onchange=()=>{view.replaceChildren();const panel=!sel.selectedIndex;view.add(new Option(panel?'Assembly':'PCB',panel?'overview':'pcb'));view.add(new Option(panel?'PCB':'Schematic',panel?'pcb':'sch'));show()};view.onchange=show
pic.onclick=$('#zoom').onclick=()=>{pic.classList.toggle('big');$('#zoom').textContent=pic.className?'Fit':'Zoom in'};sel.onchange()</script>"""
Path('review.html').write_text(html.replace('DATAHERE',json.dumps(dict(mods=mods,overview=emb('overview.svg'),pcb=emb('panel7.svg')))))
