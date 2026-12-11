"""Optional Blender step. The cropped vertex data ships with the film."""

from pathlib import Path

import bpy
import numpy as np

root = Path(__file__).resolve().parents[1]
obj = bpy.data.objects["GEO-body_female_realistic"]
# Extract only the portrait. Origin is at eye height, +Z faces the viewer.
dg = bpy.context.evaluated_depsgraph_get()
obj = obj.evaluated_get(dg)
mesh = obj.to_mesh()
mesh.calc_loop_triangles()
v = np.zeros((len(mesh.vertices), 3), np.float32)
n = np.zeros_like(v)
mesh.vertices.foreach_get("co", v.ravel())
mesh.vertices.foreach_get("normal", n.ravel())
f = np.zeros((len(mesh.loop_triangles), 3), np.int32)
mesh.loop_triangles.foreach_get("vertices", f.ravel())


def orient(a):
    return a[:, [0, 2, 1]] * np.array([1, 1, -1], np.float32)


p = orient(v - np.array([0.000028, -0.1209, 1.53444], np.float32)) * 10
p[:, 2] += 0.68
normal = orient(n)
f = f[(p[f, 1].min(axis=1) > -2.45) & (np.abs(p[f, 0]).max(axis=1) < 2.15)]
ix, rev = np.unique(f.ravel(), return_inverse=True)
np.savez_compressed(
    root / "assets" / "head.npz",
    pos=p[ix],
    normal=normal[ix],
    faces=rev.reshape(-1, 3).astype("i4"),
)
print(len(ix), len(f), p[ix].min(0), p[ix].max(0))
obj.to_mesh_clear()
