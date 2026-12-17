"""Compile host simulations and validate identity in each deployable Intel HEX."""
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parent
for index, (kind, label) in enumerate([("toggle","Toggle Switch"),("button","Button"),("limit","Limit Switch")],1):
    with tempfile.TemporaryDirectory() as tmp:
        exe = Path(tmp) / kind
        subprocess.run(["cc", "-std=c99", "-Wall","-Werror", f"-DCONTACT_KIND={index}",
                        "-I", root.parent / "buzzer", root / "test.c", "-o", exe],check=True)
        subprocess.run([exe],check=True)
    image = bytearray([255]*0x3800)
    lines = (root.parent / "build-contacts" / f"{kind}-1.0.0.hex").read_text().splitlines()
    assert lines[-1]==":00000001FF"
    for line in lines[:-1]:
        data = bytes.fromhex(line[1:])
        assert line.startswith(":") and data[3]==0 and len(data)==data[0]+5 and sum(data)%256==0
        addr = int.from_bytes(data[1:3],"big")
        assert addr+data[0]<=len(image)
        image[addr:addr+data[0]]=data[4:-1]
    assert f"DEVICE tscircuit {kind} 1.0.0".encode() in image
    for text in ["tscircuit", "tscircuit "+label]:
        value=text.encode("utf-16le")
        assert bytes([len(value)+2,3])+value in image
