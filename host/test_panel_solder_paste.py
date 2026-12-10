import json
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class PanelSolderPasteTests(unittest.TestCase):
    def test_rotated_pill_paste_rotates_with_its_module(self):
        paste = {'type': 'pcb_solder_paste', 'pcb_solder_paste_id': 'paste_test',
                 'layer': 'top', 'shape': 'rotated_pill', 'radius': .5,
                 'ccw_rotation': 45, 'width': 1, 'height': 2, 'x': 1, 'y': 2,
                 'subcircuit_id': 'subcircuit_test'}
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / 'test.circuit.json'
            file.write_text(json.dumps([paste]))
            script = f'''
const {{composePanel}}=await import({json.dumps(str(ROOT/"compose-panel.ts"))})
const placed=composePanel([{{x:10,y:20,rotation:90,name:"test",file:{json.dumps(str(file))}}}])
console.log(JSON.stringify(placed))
'''
            result=subprocess.run(['bun','-e',script],cwd=tmp,check=True,capture_output=True,text=True)
        placed=json.loads(result.stdout)[0]
        self.assertEqual(placed['pcb_solder_paste_id'],'test_paste_test')
        self.assertAlmostEqual(placed['x'],8)
        self.assertAlmostEqual(placed['y'],21)
        self.assertEqual(placed['ccw_rotation']%360,135)

if __name__=='__main__':
    unittest.main()
