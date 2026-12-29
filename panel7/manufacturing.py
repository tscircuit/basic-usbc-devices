"""Pack only the reviewed manufacturing layers. Keep fabrication and assembly separate."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

out = Path("output")
layers = [s+"_"+l+".gbr" for s in "FB" for l in ("Cu","Mask","SilkScreen","Paste")]
layers += ["Edge_Cuts.gbr","drill-L1-L2.drl","drill_npth.drl"]

def archive(files):
    stream = BytesIO()
    with ZipFile(stream, "w") as z:
        for name, data in sorted(files.items()):
            z.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    with ZipFile(stream) as z:
        assert z.testzip() is None and set(z.namelist()) == set(files)
    return stream.getvalue()

files = {"panel7-C2-fabrication.zip": archive({n:(out/"panel7-gerbers"/n).read_bytes() for n in layers})}
for item in ("panel7-bom.csv","panel7-cpl.csv","panel7-manual.csv","overview.png","panel7.layout.json"):
    files[item] = (out/item).read_bytes()
for item in ("README.md","FIRST-ARTICLE.md","footprints.csv"):
    files[item] = Path(item).read_bytes()
files["SHA256SUMS"] = "".join(f"{sha256(d).hexdigest()}  {n}\n" for n,d in sorted(files.items())).encode()
path = out/"panel7-C2-pilot.zip"
if "--check" in sys.argv:
    with ZipFile(path) as z:
        assert sorted(z.namelist()) == sorted(files)
        for name, data in files.items():
            if name.endswith(".zip"):
                with ZipFile(BytesIO(z.read(name))) as actual, ZipFile(BytesIO(data)) as expected:
                    assert sorted(actual.namelist()) == sorted(layers)
                    for layer in layers:
                        assert actual.read(layer) == expected.read(layer), layer
            elif name != "SHA256SUMS":
                assert z.read(name) == data, name
        assert z.read("SHA256SUMS") == "".join(
            f"{sha256(z.read(n)).hexdigest()}  {n}\n" for n in sorted(files) if n != "SHA256SUMS").encode()
else:
    path.write_bytes(archive(files))
print(path, "checked", len(layers), "fabrication files")
