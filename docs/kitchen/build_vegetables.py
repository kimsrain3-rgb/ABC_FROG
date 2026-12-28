"""Author and bake the kitchen vegetables with Blender 4.3.

From the project root run blender --background --factory-startup --python-exit-code 1
--python docs/kitchen/build_vegetables.py. Writes only test/kitchen/vegetables.js.
The modelling helpers use the game's Y-up coordinates. Blender meshes use Z up.
"""
import base64
import json
import struct
from math import cos, sin, pi, tau
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("Run in a separate Blender background process.")

dest = Path(__file__).resolve().parents[2] / "test/kitchen/vegetables.js"
models = {}
mats = {}


def material(color):
    if color not in mats:
        mat = bpy.data.materials.new(name="Kitchen " + color)
        # Blender swatches are linear. Keep the sRGB swatch for the JS vertex palette.
        rgb = [v / 255 for v in bytes.fromhex(color)]
        mat.diffuse_color = [v / 12.92 if v < .04045 else ((v+.055)/1.055)**2.4 for v in rgb] + [1]
        mat["swatch"] = color
        mats[color] = mat
    return mats[color]


def begin(key, part, pivot=(0, 0, 0)):
    global collection, objects
    collection = bpy.data.collections.new(key+"_"+part)
    bpy.context.scene.collection.children.link(collection)
    models.setdefault(key, []).append((part, pivot, collection))


def to_blender(point):
    x, y, z = point
    return (x, -z, y)


def to_game(point):
    x, y, z = point
    return (x, z, -y)


def sweep(name, rings, color, ink=True):
    """Sweep closed rings with two single-vertex poles, retaining smooth normals."""
    n = len(rings[1])
    verts, faces, swatches = [], [], []
    for j, ring in enumerate(rings):
        start = len(verts)
        verts.extend([to_blender(p) for p in ring])
        if not j:
            continue
        for i in range(n):
            k = (i+1) % n
            if j == 1:
                faces.append((0, start+k, start+i))
            elif j == len(rings)-1:
                faces.append((start-n+i, start-n+k, start))
            else:
                faces.append((start-n+i, start-n+k, start+k, start+i))
            swatches.append(color(j, i) if callable(color) else color)

    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    assert not geo.validate(), name
    palette = list(dict.fromkeys(swatches))
    for code in palette:
        geo.materials.append(material(code))
    for poly, code in zip(geo.polygons, swatches):
        poly.material_index = palette.index(code)
        poly.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(geo)
    assert all(e.is_manifold for e in bm.edges), name
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(geo)
    bm.free()
    geo.update()
    obj = bpy.data.objects.new(name, geo)
    obj["ink"] = ink
    collection.objects.link(obj)


def rings_at(surface, levels, n):
    return [[surface(t, tau * i / n) for i in range(1 if t in (0, len(levels)-1) else n)]
            for t in range(len(levels))]


def tube(name, center, width, color, count=10, n=7, flat=1, axis=(0, 0, 1), ink=False):
    """Taper a path along the local tangent. Use for stems, veins and paint strokes."""
    paths = []
    for i in range(count+1):
        t = i/count
        p = Vector(center(t))
        if i in (0, count):
            paths.append([p])
            continue
        tangent = (Vector(center(t+.001))-Vector(center(t-.001))).normalized()
        side = tangent.cross(Vector(axis)).normalized()
        height = tangent.cross(side)
        paths.append([p + width(t)*(side*cos(a*tau/n) + height*flat*sin(a*tau/n)) for a in range(n)])
    sweep(name, paths, color, ink)


def interp(profile, t):
    i = max(0, min(len(profile)-2, int(t)))
    return tuple(a+(b-a)*(t-i) for a,b in zip(profile[i],profile[i+1]))


def leaf(stem, tip, broad, arch, side, main_color, stripe, lobes=0):
    stem, tip, side = Vector(stem), Vector(tip), Vector(side).normalized()
    normal = (tip-stem).cross(side).normalized()
    if normal.z+normal.y*.5 < 0:
        normal = -normal
    def center(t):
        return stem.lerp(tip, t) + Vector(arch)*sin(t*pi)
    rings = [[stem]]
    count = 12 if not lobes else 20
    for j in range(1, count):
        t = j/count
        w = broad * sin(pi*t)**.68 * (1+.20*sin(lobes*t*tau) if lobes else 1)
        ring = []
        for i in range(8):
            a = tau*i/8
            ring.append(center(t) + side*(cos(a)*w) + normal*(w*(.30*sin(a)-.18*cos(a)**2)))
        rings.append(ring)
    sweep("Leaf", rings+[[tip]], main_color)
    tube("Leaf vein", lambda t:center(.13+.70*t) + normal*(.29*broad*sin(pi*(.13+.70*t))**.68),
         lambda t:.024*(1-t*.74), stripe, count=7, n=5, axis=side)


def tomato():
    begin("tomato","fruit")
    profile = [(0,0),(.035,.34),(.112,.56),(.24,.74),(.43,.9),(.64,.98),
               (.87,1),(1.06,.975),(1.235,.908),(1.395,.793),(1.52,.645),
               (1.592,.48),(1.59,.324),(1.55,.20),(1.49,0)]
    def fruit(t,a):
        y,r = interp(profile,t)
        d = cos(a*7+.2*y)
        return (sin(a)*r*(1+.018*d), y+.026*d*r, cos(a)*r*(.965+.018*d))
    sweep("Valley tomato",rings_at(fruit,profile,42),
          lambda j,i:"df4235" if j<4 else "fa5340" if j<9 else "ff6140")
    for start,span,a,b,r,c in [(7.0,2.95,-.94,.48,.079,"ffcf99"),(7.4,1.9,-.91,.27,.035,"fff1cb"),
                                (9.2,.72,-.29,.08,.063,"ffe9bd"),(4.2,1.8,.74,.19,.043,"ff8161")]:
        tube("Glaze",lambda t:fruit(start+span*t,a+b*t),lambda t:r*sin(pi*t)**.4,c,8)
    for i in range(6):
        a = i*tau/6+.27
        leaf((0,1.58,0),(.762*sin(a),1.47+.096*sin(5*a),.77*cos(a)),
             .169,(0,.205,.01),(cos(a),.055,-sin(a)),
             ["549332","68ae3d","4c993a"][i%3],"b2d751")
    tube("Curled stem",lambda t:(-.16*t*t,1.49+.59*t,.03*sin(pi*t)),
         lambda t:.089+.025*cos(2*pi*t), "639a32", 10, 10, ink=True)


def onion():
    profile = [(0,0),(.05,.33),(.118,.555),(.26,.759),(.455,.906),(.666,.978),
               (.89,1),(1.098,.964),(1.291,.881),(1.45,.747),(1.62,.57),
               (1.75,.407),(1.915,.235),(2.045,.142),(2.195,.069),(2.26,0)]
    for skin in (False,True):
        begin("onion","skin" if skin else "core")
        def bulb(t,a):
            y,r = interp(profile,t)
            r *= 1+.014*cos(a*10+.45*y)
            k = 1 if skin else .924
            y = y*k+(.0 if skin else .017)
            neck = max(0,y-1.74)
            return (k*r*sin(a)+.54*neck*neck, y, k*r*cos(a))
        sweep("Silken skin" if skin else "Pearl onion",rings_at(bulb,profile,40),
              lambda j,i:("a85488" if j<4 else "c475af" if j<9 else "d58abd") if skin
              else ("f4d294" if j<4 else "ffeab9" if j<9 else "fff4d9"))
        for i in range(10):
            a = (i+.47)*tau/10
            for shift,stroke,paint in [(-.08,.020,"965180" if skin else "e2b980"),
                                       (0,.023,"efaed8" if skin else "fffcf0")]:
                tube("Petal seam",lambda t:bulb(1+12.9*t,a+shift+.065*sin(t*pi)),
                     lambda t:stroke*sin(t*pi)**.56, paint, 20, 5)
        for a,start in [(-.54,6.42),(-.48,7.5),(-.25,7.8)]:
            tube("Pearlescence", lambda t:bulb(start+(2.22 if a<-.4 else .64)*t, a-.035*cos(t*pi)),
                 lambda t:.047*sin(t*pi)**.5, "f8cce4" if skin else "fffef4", 7, 6)
        if skin:
            for direction in [-1,1]:
                tube("Onion tuft",lambda t:(.05+t*.26*direction,1.96+.35*t-.098*t*t,.03*cos(pi*t)),
                     lambda t:.085*(1-t)**.55,"a95c82",8,6,flat=.65,ink=True)


def carrot():
    # X stations and radius of the continuous body, with matching cut planes.
    sections = [
        ("base",-1.2,[(-2,0),(-1.996,.223),(-1.939,.427),(-1.805,.552),(-1.612,.614),
                      (-1.375,.619),(-1.17,.609),(-.9,.579),(-.62,.551),(-.40,.526)]),
        ("middle",.25,[(-.40,.526),(-.11,.493),(.18,.45),(.47,.405),(.685,.371),(.90,.331)]),
        ("tip",1.45,[(.90,.331),(1.21,.274),(1.46,.229),(1.69,.176),(1.865,.134),(1.96,.088),(2,0)])]
    def section(x,r):
        return [(x,0),(x,.31*r),(x,.455*r),(x,.53*r),(x,.84*r),(x,.96*r)]
    def carrot_xyz(x,r,a):
        r = r*(1+.009*cos(a*5+.6*x))
        return (x,.612-r*sin(a),r*cos(a))
    for name,pivot,body in sections:
        begin("carrot",name,(pivot,.61,0))
        front = section(*body[0]) if name!="base" else []
        back = section(*body[-1])[::-1] if name!="tip" else []
        profile = front+body+back
        def paint(j,i):
            index = j if j<=len(front) else len(profile)-j if j>=len(profile)-len(back) else 0
            if index:
                return ["ff9b3f","ff9b3f","ff8526","ffbe51","ffad38" if i%4 else "ffbf4b","eb7726"][index-1]
            return "ff9234" if i in range(10,21) else "fc832b"
        sweep("Carrot "+name,rings_at(lambda t,a:carrot_xyz(*profile[t],a),profile,28),paint)
        for idx,(x,r) in enumerate(body[1:-1]):
            if x>1.86:
                continue
            a0 = [-.18,-1.35,-.66,.12,-.94][idx%5]
            width = [.94,.59,.84,1,.66][idx%5]
            for delta,tone in [(0,"d85b20"),(-.052,"ffc164")]:
                tube("Carrot fleck",lambda t:carrot_xyz(x+delta+.032*sin(pi*t),r+.008,a0+width*(t-.5)),
                     lambda t:min(.027,r*.10)*sin(pi*t)**.62, tone, 8, 5, axis=(1,0,0))
        if name=="base":
            for i,(y,z) in enumerate([(1.40,-.04),(.87,.32),(.35,-.15)]):
                leaf((-1.93,.61,0),(-3.06-i*.08,y,z),.245,(0,.16,.018),(y-.61,1,.16),
                     ["5b9c39","7db438","468747"][i],"c1d957",4)
            tube("Shoulder highlight",lambda t:carrot_xyz(-1.67+.51*t,.618,-.89-.076*sin(pi*t)),
                 lambda t:.055*sin(pi*t)**.61,"ffdf88",9)


def encode(pivot, group):
    """Merge Blender meshes by movable piece, with ink geometry first.

    Position uses signed 1/8192 units, normals signed 8-bit, RGB sRGB8, index u16.
    Only the closed main volumes get the expanded back-face outline in Three.
    """
    points, indices, outline = bytearray(), [], 0
    for obj in sorted(group.objects,key=lambda ob:not ob["ink"]):
        mesh = obj.data
        mesh.calc_loop_triangles()
        lookup = {}
        for tri in mesh.loop_triangles:
            mat = mesh.materials[tri.material_index]
            rgb = bytes.fromhex(mat["swatch"])
            for idx in tri.vertices:
                key = (idx, mat.name)
                if key not in lookup:
                    lookup[key] = len(points)//12
                    v = mesh.vertices[idx]
                    xyz = [round((x-p)*8192) for x,p in zip(to_game(v.co), pivot)]
                    normal = [round(k*127) for k in to_game(v.normal)]
                    points.extend(struct.pack("<3h3b3B",*xyz,*normal,*rgb))
                indices.append(lookup[key])
        if obj["ink"]:
            outline = len(indices)
    nv = len(points)//12
    assert 0 < max(indices) < nv < 65536
    assert 0 < outline <= len(indices)
    print(group.name, nv, "vertices", len(indices)//3, "triangles")
    packed = bytes(points)+struct.pack("<%dH"%len(indices),*indices)
    return [pivot, nv, outline, base64.b64encode(packed).decode("ascii")]


tomato()
onion()
carrot()
parts = {key:{name:encode(pivot,group) for name,pivot,group in items}
         for key,items in models.items()}
header = """// Generated with Blender 4.3 by docs/kitchen/build_vegetables.py.
import * as T from './three.module.min.js';
const models = """
runtime = """
const cache = new Map();
const bands = new T.DataTexture(new Uint8Array([44,108,191,255]),4,1,T.RedFormat);
bands.minFilter = bands.magFilter = T.NearestFilter;
bands.needsUpdate = true;
const paint = new T.MeshToonMaterial({vertexColors:true,gradientMap:bands});
const ink = new T.MeshBasicMaterial({color:0x60392e,side:T.BackSide});

function piece(name,[origin,count,stroke,encoded]) {
  const packet = Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  const view = new DataView(packet.buffer);
  const positions = new Float32Array(count*3), normals = new Float32Array(count*3);
  const outline = new Float32Array(count*3), colors = new Float32Array(count*3);
  const swatch = new T.Color();
  for(let i=0; i<count; ++i) {
    const offset = 12*i;
    for(let k=0;k<3;++k) {
      const j=3*i+k;
      positions[j]=view.getInt16(offset+2*k,true)/8192;
      normals[j]=view.getInt8(offset+6+k)/127;
      outline[j]=positions[j]+normals[j]*.027;
    }
    swatch.setRGB(packet[offset+9]/255,packet[offset+10]/255,packet[offset+11]/255,T.SRGBColorSpace);
    swatch.toArray(colors,i*3);
  }
  const indices = new Uint16Array(packet.buffer,12*count);
  const body = new T.BufferGeometry(), hull = new T.BufferGeometry();
  body.setAttribute('position',new T.BufferAttribute(positions,3));
  body.setAttribute('normal',new T.BufferAttribute(normals,3));
  body.setAttribute('color',new T.BufferAttribute(colors,3));
  body.setIndex(new T.BufferAttribute(indices,1));
  hull.setAttribute('position',new T.BufferAttribute(outline,3));
  hull.setIndex(new T.BufferAttribute(indices.subarray(0,stroke),1));
  const group = new T.Group();
  group.name=name;
  group.position.set(...origin);
  group.add(new T.Mesh(body,paint),new T.Mesh(hull,ink));
  return group;
}

export function vegetable(key) {
  if(!cache.has(key)) {
    const prototype=new T.Group();
    prototype.name=key;
    for(const [name,data] of Object.entries(models[key])) prototype.add(piece(name,data));
    cache.set(key,prototype);
  }
  return cache.get(key).clone();
}
"""
source = header+json.dumps(parts, separators=(",",":"))+";\n"+runtime
assert len(source.encode())<500*1024
dest.parent.mkdir(parents=True,exist_ok=True)
dest.write_text(source,encoding="utf-8",newline="\n")
print("Baked",dest.name,len(source),"bytes")
