"""First-order four-layer DC sheet model. No ampacity or temperature prediction.
35 um outer and 17.5 um inner copper at 20 C, ideal pad injections, idealized plated barrels.
The model omits drill voids, solder/contact loss, shell currents and thermal feedback.
"""

import json

import numpy as np
import scipy.sparse as sp
import shapely
from scipy.sparse.linalg import spsolve
from shapely.ops import unary_union
from verify import ROOT, elements, layers, metal


def mesh(net, origin, target, step):
    rho = 1.724e-5  # ohm mm
    thickness = np.array([0.035, 0.0175, 0.0175, 0.035])
    N = int(36 / step) + 1
    paints = [[] for layer in range(4)]
    holes = []
    via_drills = {e["pcb_via_id"]: e["hole_diameter"] for e in elements("pcb_via")}
    for label, n, geom, faces in metal:
        if n != net:
            continue
        for face in faces:
            paints[layers.index(face)].append(geom)
        if label in via_drills:
            holes.append((geom.centroid.x, geom.centroid.y, via_drills[label]))
    coord = np.arange(N) * step - 18
    mask = np.array(
        [
            shapely.contains_xy(unary_union(a), coord[None, :], coord[:, None])
            for a in paints
        ]
    )
    ids = np.full(mask.shape, -1, dtype=np.int32)
    ids[mask] = np.arange(mask.sum())
    src = []
    dst = []
    weight = []
    for axis in [1, 2]:
        b = np.roll(ids, -1, axis=axis)
        active = (ids >= 0) & (b >= 0)
        src.append(ids[active])
        dst.append(b[active])
        weight.append(thickness[np.nonzero(active)[0]] / rho)
    for x, y, h in holes:
        loc = ids[:, round((y + 18) / step), round((x + 18) / step)]
        assert min(loc) >= 0
        src.append(loc[:-1])
        dst.append(loc[1:])
        weight.append(np.pi * h * 0.020 / (rho * np.array([0.11, 0.54, 0.11])))
    a, b, w = map(np.concatenate, [src, dst, weight])
    # Remove unused islands and solve the weighted graph Laplacian.
    graph = sp.coo_matrix((w, (a, b)), shape=(mask.sum(),) * 2).tocsr()
    graph += graph.T

    def pins(ref):
        return sorted(
            set(
                ids[
                    0,
                    round((g.centroid.y + 18) / step),
                    round((g.centroid.x + 18) / step),
                ]
                for label, n, g, faces in metal
                if label.startswith(ref + ".") and n == net and len(faces) == 1
            )
        )

    P, Q = pins(origin), pins(target)
    assert min(P + Q) >= 0
    _, labels = sp.csgraph.connected_components(graph)
    assert len(set(labels[P + Q])) == 1, (net, step, "mesh resolution")
    keep = labels == labels[P[0]]
    keep[Q[0]] = False
    rhs = np.zeros(len(keep))
    rhs[P] = 1 / len(P)
    rhs[Q] = -1 / len(Q)
    M = sp.csgraph.laplacian(graph).tocsr()[keep, :][:, keep]
    volts = spsolve(M, rhs[keep])
    return round(float(1000 * volts.dot(rhs[keep])), 3)


I, O, G = "VBUS_IN", "VBUS_OUT", "GND"
out = {}
for step in (0.125, 0.09):
    d = {
        n: mesh(n, o, t, step)
        for n, o, t in [(I, "J1", "U1"), (O, "U1", "J2"), (G, "J2", "J1")]
    }
    d["loop_mohm"] = round(sum(d.values()), 3)
    print(step, d, flush=True)
    out[str(step)] = d
(ROOT / "output/resetter-v3-resistance.json").write_text(
    json.dumps(out, indent=2) + "\n"
)
