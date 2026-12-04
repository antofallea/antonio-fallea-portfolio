"""
Antonio Fallea Portfolio World — Blender 4.5 Asset & Studio Render Pipeline
Builds 19 sculpted PBR GLB models and renders 10 Cycles studio showcase graphics.
Run with:
  blender --background --python blender/build_assets.py
"""

import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(ROOT_DIR, "public", "models")
RENDERS_DIR = os.path.join(ROOT_DIR, "public", "renders")
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Scene & Material Helpers
# ---------------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0


def hex_to_rgba(hex_str, alpha=1.0):
    hex_str = hex_str.lstrip('#')
    r = int(hex_str[0:2], 16) / 255.0
    g = int(hex_str[2:4], 16) / 255.0
    b = int(hex_str[4:6], 16) / 255.0
    # sRGB to Linear conversion for accurate Blender 4.5 colors
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), alpha)


def make_pbr_mat(name, color_hex, metallic=0.0, roughness=0.45,
                 emissive_hex=None, emissive_strength=0.0, alpha=1.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color_hex, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emissive_hex and emissive_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emissive_hex, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emissive_strength
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def make_palette(accent_hex, secondary_hex="#00f0ff"):
    return {
        "obsidian": make_pbr_mat("Mat_Obsidian", "#0d1421", metallic=0.25, roughness=0.32),
        "basalt": make_pbr_mat("Mat_Basalt", "#182334", metallic=0.15, roughness=0.58),
        "titanium": make_pbr_mat("Mat_Titanium", "#3b4c63", metallic=0.82, roughness=0.28),
        "silver": make_pbr_mat("Mat_Silver", "#a9bdd4", metallic=0.88, roughness=0.22),
        "white_arch": make_pbr_mat("Mat_WhiteArch", "#dde7f2", metallic=0.12, roughness=0.30),
        "dark_glass": make_pbr_mat("Mat_DarkGlass", "#0c2238", metallic=0.55, roughness=0.08, alpha=0.86),
        "glass_glow": make_pbr_mat("Mat_GlassGlow", "#174d6e", metallic=0.30, roughness=0.08,
                                   emissive_hex="#156b9c", emissive_strength=0.55, alpha=0.72),
        "gold": make_pbr_mat("Mat_Gold", "#e8b44c", metallic=0.95, roughness=0.22),
        "copper": make_pbr_mat("Mat_Copper", "#d97a4a", metallic=0.92, roughness=0.25),
        "pcb_dark": make_pbr_mat("Mat_PCBDark", "#0c241e", metallic=0.20, roughness=0.35),
        "warm_light": make_pbr_mat("Mat_WarmLight", "#ffd496", metallic=0.0, roughness=0.2,
                                   emissive_hex="#ffb35c", emissive_strength=3.2),
        "white_light": make_pbr_mat("Mat_WhiteLight", "#eef9ff", metallic=0.0, roughness=0.15,
                                    emissive_hex="#dff6ff", emissive_strength=4.0),
        "accent": make_pbr_mat(f"Mat_Accent_{accent_hex.strip('#')}", accent_hex,
                               metallic=0.15, roughness=0.18,
                               emissive_hex=accent_hex, emissive_strength=4.2),
        "accent_soft": make_pbr_mat(f"Mat_AccentSoft_{accent_hex.strip('#')}", accent_hex,
                                    metallic=0.35, roughness=0.22,
                                    emissive_hex=accent_hex, emissive_strength=1.4),
        "secondary": make_pbr_mat(f"Mat_Sec_{secondary_hex.strip('#')}", secondary_hex,
                                  metallic=0.15, roughness=0.18,
                                  emissive_hex=secondary_hex, emissive_strength=3.6),
        "foliage_a": make_pbr_mat("Mat_FoliageA", "#0f6e68", metallic=0.05, roughness=0.55,
                                  emissive_hex="#0c595c", emissive_strength=0.25),
        "foliage_b": make_pbr_mat("Mat_FoliageB", "#179c8c", metallic=0.05, roughness=0.50,
                                  emissive_hex="#148a7e", emissive_strength=0.35),
        "trunk": make_pbr_mat("Mat_Trunk", "#242c38", metallic=0.10, roughness=0.72),
    }


# ---------------------------------------------------------------------------
# Geometry Primitive Builders (Sculpted with Bevels & Clean Normals)
# ---------------------------------------------------------------------------

def finalize_mesh_obj(name, bm, mat, location=(0, 0, 0), rotation=(0, 0, 0),
                      smooth=False, bevel_width=0.0, bevel_segments=1, parent=None):
    if bevel_width > 0.0 and len(bm.edges) > 0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_width,
            segments=bevel_segments,
            affect='EDGES',
            clamp_overlap=True,
        )
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    if mat is not None:
        obj.data.materials.append(mat)
    if smooth:
        mod = obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
        mod.split_angle = math.radians(38)
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(name, size, location, mat, rotation=(0, 0, 0), bevel=0.03, segments=1, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    return finalize_mesh_obj(name, bm, mat, location, rotation, smooth=False,
                             bevel_width=bevel, bevel_segments=segments, parent=parent)


def add_cylinder(name, r_bottom, r_top, height, segs, location, mat,
                 rotation=(0, 0, 0), bevel=0.0, smooth=True, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bottom,
        radius2=r_top,
        depth=height,
    )
    return finalize_mesh_obj(name, bm, mat, location, rotation, smooth=smooth,
                             bevel_width=bevel, bevel_segments=1, parent=parent)


def add_torus(name, major_r, minor_r, major_segs, minor_segs, location, mat,
              rotation=(0, 0, 0), smooth=True, parent=None):
    bm = bmesh.new()
    ring_verts = []
    for i in range(major_segs):
        theta = 2.0 * math.pi * i / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = 2.0 * math.pi * j / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            x = (major_r + minor_r * cp) * ct
            y = (major_r + minor_r * cp) * st
            z = minor_r * sp
            ring.append(bm.verts.new((x, y, z)))
        ring_verts.append(ring)

    for i in range(major_segs):
        ni = (i + 1) % major_segs
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            bm.faces.new((ring_verts[i][j], ring_verts[ni][j],
                          ring_verts[ni][nj], ring_verts[i][nj]))
    return finalize_mesh_obj(name, bm, mat, location, rotation, smooth=smooth, parent=parent)


def add_icosphere(name, radius, subdivisions, location, mat,
                  scale=(1, 1, 1), smooth=False, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    return finalize_mesh_obj(name, bm, mat, location, (0, 0, 0), smooth=smooth, parent=parent)


def add_tube_between(name, p1, p2, radius, segs, mat, parent=None):
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    length = diff.length
    if length < 1e-5:
        return None
    mid = (v1 + v2) * 0.5
    quat = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    return add_cylinder(name, radius, radius, length, segs, mid, mat,
                        rotation=quat.to_euler('XYZ'), smooth=True, parent=parent)


def add_empty(name, location=(0, 0, 0), rotation=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    if parent is not None:
        obj.parent = parent
    return obj


def add_architectural_plinth(pal, radius=3.3, segs=8, height=0.55):
    """Sculpted two-step chamfered architectural pedestal with recessed neon channel."""
    objs = []
    # Lower stepped granite apron
    objs.append(add_cylinder("Plinth_Base", radius + 0.35, radius + 0.22, height * 0.48,
                             segs, (0, 0, height * 0.24), pal["obsidian"], bevel=0.04, smooth=False))
    # Recessed emissive perimeter ring
    objs.append(add_cylinder("Plinth_GlowRing", radius + 0.06, radius + 0.06, 0.09,
                             segs, (0, 0, height * 0.52), pal["accent"], smooth=False))
    # Upper titanium deck
    objs.append(add_cylinder("Plinth_Deck", radius, radius - 0.12, height * 0.42,
                             segs, (0, 0, height * 0.77), pal["basalt"], bevel=0.04, smooth=False))
    # Subtle metallic inner trim ring
    objs.append(add_torus("Plinth_Trim", radius - 0.45, 0.045, max(segs * 2, 24), 8,
                          (0, 0, height + 0.01), pal["titanium"]))
    # Front entry staircase facing -Y (front in glTF +Z)
    for step in range(3):
        sw = 2.0 - step * 0.14
        sd = 0.42
        sh = height * (0.33 * (step + 1))
        sy = -(radius + 0.55 - step * 0.30)
        objs.append(add_box(f"Plinth_Step_{step}", (sw, sd, sh), (0, sy, sh * 0.5),
                            pal["titanium"] if step == 2 else pal["obsidian"], bevel=0.02))
    return objs


def add_corner_pylons(pal, radius=2.7, count=4, height=4.4, tilt=0.09, angle_offset=math.pi / 4):
    """Angled architectural structural buttress pylons with integrated neon veins."""
    for i in range(count):
        ang = angle_offset + i * (2 * math.pi / count)
        x = math.cos(ang) * radius
        y = math.sin(ang) * radius
        p_root = add_empty(f"Pylon_{i}", (x, y, 0.52), (0, 0, ang))
        # Outer tapered column leaning slightly inward
        add_box(f"PylonBody_{i}", (0.36, 0.52, height), (0, 0, height * 0.5),
                pal["titanium"], rotation=(0, -tilt, 0), bevel=0.04, parent=p_root)
        # Glowing vertical light strip facing center
        add_box(f"PylonLight_{i}", (0.08, 0.12, height * 0.84), (-0.18, 0, height * 0.5),
                pal["accent"], rotation=(0, -tilt, 0), bevel=0.01, parent=p_root)
        # Base foot shoe
        add_box(f"PylonFoot_{i}", (0.56, 0.68, 0.35), (0.04, 0, 0.18),
                pal["obsidian"], bevel=0.03, parent=p_root)


# ---------------------------------------------------------------------------
# Export & Cycles Studio Renderer
# ---------------------------------------------------------------------------

def export_glb(filename):
    filepath = os.path.join(MODELS_DIR, filename)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
        use_selection=True,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"  [GLB] {filename:<28} ({size_kb:6.1f} KB)")


def render_studio_shot(render_filename, accent_hex, cam_loc=(9.5, -10.5, 6.2),
                       look_at=(0.0, 0.0, 3.6), lens=32.0, res=(960, 600), samples=36):
    """Set up a dramatic Cycles obsidian-floor 3-point studio lighting rig + Fog Glow bloom."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3

    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'AgX'
    try:
        scene.view_settings.look = 'AgX - Punchy'
    except Exception:
        pass
    scene.view_settings.exposure = 0.25

    # Deep sapphire atmospheric studio world
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = hex_to_rgba("#061124")
    bg.inputs["Strength"].default_value = 0.55

    # Reflective obsidian studio floor (added ONLY for studio render, never in GLB!)
    floor_mat = make_pbr_mat("Studio_Floor", "#071020", metallic=0.38, roughness=0.14)
    add_cylinder("Studio_Floor_Disc", 75.0, 75.0, 0.1, 64, (0, 0, -0.055), floor_mat, smooth=True)

    # 3-Point Architectural Studio Area Lights
    def add_area_light(name, loc, target, energy, size, color_hex):
        ldata = bpy.data.lights.new(name=name, type='AREA')
        ldata.energy = energy
        ldata.size = size
        ldata.color = hex_to_rgba(color_hex)[:3]
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = Vector(loc)
        direction = Vector(target) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return lobj

    add_area_light("KeyLight", (12.0, -10.5, 13.0), look_at, 3200.0, 6.5, "#dff1ff")
    add_area_light("RimAccent", (-11.0, 10.0, 10.5), look_at, 2600.0, 6.0, accent_hex)
    add_area_light("WarmFill", (-10.0, -8.0, 6.0), look_at, 1250.0, 5.0, "#ffbe7a")
    add_area_light("TopRim", (0.0, 3.0, 18.0), look_at, 1500.0, 6.0, "#8ee2ff")

    # Camera
    cam_data = bpy.data.cameras.new("StudioCam")
    cam_data.lens = lens
    cam_data.dof.use_dof = False
    cam_obj = bpy.data.objects.new("StudioCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = Vector(cam_loc)
    direction = Vector(look_at) - Vector(cam_loc)
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_obj

    # Compositor Fog Glow Bloom
    scene.use_nodes = True
    c_nt = scene.node_tree
    c_nt.nodes.clear()
    rl = c_nt.nodes.new("CompositorNodeRLayers")
    glare = c_nt.nodes.new("CompositorNodeGlare")
    glare.glare_type = 'FOG_GLOW'
    glare.quality = 'HIGH'
    glare.threshold = 1.15
    glare.size = 7
    glare.mix = -0.28
    comp = c_nt.nodes.new("CompositorNodeComposite")
    c_nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
    c_nt.links.new(glare.outputs["Image"], comp.inputs["Image"])

    out_path = os.path.join(RENDERS_DIR, render_filename)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"  [PNG] {render_filename:<28} ({size_kb:6.1f} KB)")


# ===========================================================================
# HERO LANDMARK & PROJECT PAVILION BUILDERS
# ===========================================================================

def build_hq_monolith():
    """Central Plaza AF_ Citadel Spire — 15m soaring neo-architectural monument."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ffb84d")

    # Grand octagonal amphitheater stepped plaza
    add_cylinder("HQ_Step1", 5.2, 5.0, 0.28, 8, (0, 0, 0.14), pal["obsidian"], bevel=0.04, smooth=False)
    add_cylinder("HQ_Ring1", 4.65, 4.65, 0.08, 8, (0, 0, 0.31), pal["accent"], smooth=False)
    add_cylinder("HQ_Step2", 4.4, 4.1, 0.34, 8, (0, 0, 0.50), pal["basalt"], bevel=0.04, smooth=False)
    add_cylinder("HQ_Ring2", 3.6, 3.6, 0.07, 8, (0, 0, 0.70), pal["secondary"], smooth=False)
    add_cylinder("HQ_CorePlinth", 3.2, 2.5, 0.55, 8, (0, 0, 0.96), pal["titanium"], bevel=0.05, smooth=False)

    # 4 Soaring curved architectural rib-buttresses rising to a spire
    for i in range(4):
        ang = math.pi / 4 + i * math.pi / 2
        p = add_empty(f"HQ_Buttress_{i}", (0, 0, 0), (0, 0, ang))
        pts = [(2.65, 0, 0.9), (2.25, 0, 3.8), (1.45, 0, 7.6), (0.62, 0, 11.4), (0.16, 0, 14.5)]
        for k in range(len(pts) - 1):
            t_r = 0.26 - k * 0.045
            add_tube_between(f"Rib_{i}_{k}", pts[k], pts[k + 1], t_r, 8, pal["titanium"], parent=p)
            # Glowing inner rib vein
            inner_a = (pts[k][0] - 0.18, 0, pts[k][2])
            inner_b = (pts[k + 1][0] - 0.14, 0, pts[k + 1][2])
            add_tube_between(f"RibGlow_{i}_{k}", inner_a, inner_b, 0.055, 6,
                             pal["accent"] if i % 2 == 0 else pal["secondary"], parent=p)

    # Upper crown collar & spire needle
    add_torus("HQ_CrownCollar", 0.95, 0.12, 24, 10, (0, 0, 10.6), pal["silver"])
    add_cylinder("HQ_Needle", 0.20, 0.02, 4.6, 8, (0, 0, 13.8), pal["silver"], smooth=False)
    add_icosphere("HQ_BeaconTip", 0.24, 1, (0, 0, 16.2), pal["accent"], scale=(1, 1, 1.8))

    # Animated Floating Faceted Diamond Core
    core = add_empty("Anim_Float_Core", (0, 0, 5.4))
    add_icosphere("Core_Crystal", 1.12, 1, (0, 0, 0), pal["obsidian"], scale=(0.85, 0.85, 1.75), parent=core)
    add_icosphere("Core_InnerGlow", 0.88, 1, (0, 0, 0), pal["accent"], scale=(0.72, 0.72, 1.55), parent=core)
    add_torus("Core_Belt", 1.15, 0.06, 24, 8, (0, 0, 0), pal["gold"], parent=core)

    # Animated Counter-Rotating Gyroscopic Rings
    ring_a = add_empty("Anim_RingA", (0, 0, 5.4), (math.radians(24), math.radians(15), 0))
    add_torus("Gyro_A_Frame", 2.05, 0.08, 36, 10, (0, 0, 0), pal["gold"], parent=ring_a)
    add_torus("Gyro_A_Glow", 1.92, 0.035, 36, 8, (0, 0, 0), pal["accent"], parent=ring_a)

    ring_b = add_empty("Anim_RingB", (0, 0, 5.4), (math.radians(-30), math.radians(22), 0))
    add_torus("Gyro_B_Frame", 2.65, 0.07, 40, 10, (0, 0, 0), pal["silver"], parent=ring_b)
    for k in range(4):
        a = k * math.pi / 2
        add_box(f"GyroNode_{k}", (0.24, 0.24, 0.24),
                (math.cos(a) * 2.65, math.sin(a) * 2.65, 0), pal["secondary"], bevel=0.03, parent=ring_b)

    # Perimeter light bollards
    for i in range(8):
        ang = i * math.pi / 4
        bx, by = math.cos(ang) * 4.55, math.sin(ang) * 4.55
        add_cylinder(f"Bollard_{i}", 0.14, 0.11, 0.95, 6, (bx, by, 0.72), pal["obsidian"], smooth=False)
        add_cylinder(f"BollardGlow_{i}", 0.12, 0.12, 0.18, 6, (bx, by, 1.12), pal["accent"], smooth=False)

    export_glb("hq_monolith.glb")

    # Add flanking silhouette towers ONLY for the panoramic hero cover render
    bg_pal = make_palette("#ff2e97", "#00f0ff")
    for (tx, ty, w, d, h) in [(-11, 9, 4.2, 4.2, 19), (12, 11, 4.8, 4.4, 23),
                               (-16, 2, 3.6, 3.6, 13), (15, 1, 3.8, 3.8, 15)]:
        add_box(f"HeroBg_{tx}_{ty}", (w, d, h), (tx, ty, h * 0.5), bg_pal["obsidian"], bevel=0.08)
        for fl in range(2, int(h) - 1, 2):
            add_box(f"HeroWin_{tx}_{fl}", (w + 0.06, d * 0.72, 0.22), (tx, ty, fl),
                    bg_pal["accent_soft"] if fl % 4 == 0 else pal["accent_soft"], bevel=0.0)
    render_studio_shot("render_hero_citadel.png", "#00f0ff",
                       cam_loc=(17.5, -21.5, 9.5), look_at=(0.0, 0.0, 7.6),
                       lens=28.0, res=(1600, 900), samples=44)


def build_info_pavilion():
    """About Me Gallery Pavilion — sleek curved titanium-and-glass architectural studio."""
    reset_scene()
    pal = make_palette("#ff2e97", "#00f0ff")
    add_architectural_plinth(pal, radius=3.5, segs=12, height=0.48)

    # Glass pavilion enclosure & warm atrium interior
    add_cylinder("Gallery_Wall", 2.65, 2.65, 3.3, 12, (0, 0, 2.13), pal["dark_glass"], smooth=True)
    add_cylinder("Gallery_CoreFloor", 2.55, 2.55, 0.12, 12, (0, 0, 0.54), pal["white_arch"], smooth=False)

    # Sculpted exterior structural titanium fins
    for i in range(12):
        ang = i * (2 * math.pi / 12)
        if abs(ang - 1.5 * math.pi) < 0.45:  # Leave open glass entrance facing front (-Y)
            continue
        fx, fy = math.cos(ang) * 2.82, math.sin(ang) * 2.82
        add_box(f"Fin_{i}", (0.14, 0.36, 3.55), (fx, fy, 2.25),
                pal["white_arch"], rotation=(0, 0, ang), bevel=0.02)

    # Dramatic cantilevered sculptural wing roof
    add_cylinder("Roof_Disc", 3.95, 3.65, 0.28, 24, (0, -0.35, 3.95), pal["white_arch"], bevel=0.05, smooth=True)
    add_torus("Roof_NeonEdge", 3.85, 0.06, 36, 10, (0, -0.35, 3.96), pal["accent"])
    add_cylinder("Roof_Skylight", 1.85, 1.65, 0.36, 16, (0, 0, 4.18), pal["obsidian"], bevel=0.04, smooth=True)
    add_cylinder("Roof_WarmGlow", 1.45, 1.45, 0.08, 16, (0, 0, 3.78), pal["warm_light"], smooth=True)

    # Entrance portal arch facing -Y
    add_box("DoorPillarL", (0.24, 0.34, 3.3), (-1.15, -2.75, 2.13), pal["titanium"], bevel=0.03)
    add_box("DoorPillarR", (0.24, 0.34, 3.3), (1.15, -2.75, 2.13), pal["titanium"], bevel=0.03)
    add_box("DoorLintel", (2.6, 0.36, 0.24), (0, -2.75, 3.72), pal["accent"], bevel=0.03)

    # Floating holographic emblem above roof
    holo = add_empty("Anim_Float_Holo", (0, 0, 5.4))
    add_torus("Holo_Outer", 1.05, 0.055, 32, 8, (0, 0, 0), pal["accent"], rotation=(math.radians(72), 0, 0), parent=holo)
    add_icosphere("Holo_Diamond", 0.55, 1, (0, 0, 0), pal["secondary"], scale=(1, 1, 1.45), parent=holo)

    export_glb("info_pavilion.glb")


def build_chronoweave():
    """01 — ChronoWeave: Intertwined Temporal Vector Helix & Hourglass Crystal Pavilion."""
    reset_scene()
    pal = make_palette("#ff2e97", "#00f0ff")
    add_architectural_plinth(pal, radius=3.3, segs=16, height=0.52)
    add_corner_pylons(pal, radius=2.65, count=4, height=4.8, tilt=0.10)

    # Timeline radial ticks inlaid on pedestal deck
    for i in range(16):
        ang = i * (2 * math.pi / 16)
        r = 2.35
        add_box(f"Tick_{i}", (0.32 if i % 4 == 0 else 0.16, 0.06, 0.05),
                (math.cos(ang) * r, math.sin(ang) * r, 0.54),
                pal["secondary"] if i % 4 == 0 else pal["silver"], rotation=(0, 0, ang), bevel=0.01)

    # Upper crown ring linking the 4 pylons
    add_torus("Crown_Ring", 2.25, 0.12, 32, 10, (0, 0, 5.35), pal["titanium"])
    add_torus("Crown_Glow", 2.12, 0.04, 32, 8, (0, 0, 5.35), pal["accent"])

    # Rotating Double-Helix Temporal Strands + Vector Embedding Nodes
    helix = add_empty("Anim_Spin_Helix", (0, 0, 0.6))
    steps = 18
    for strand in range(2):
        phase = strand * math.pi
        mat_strand = pal["accent"] if strand == 0 else pal["secondary"]
        prev_pt = None
        for s in range(steps):
            t = s / (steps - 1)
            ang = t * 2.6 * math.pi + phase
            rad = 1.25 - 0.45 * math.sin(t * math.pi)
            pt = (math.cos(ang) * rad, math.sin(ang) * rad, 0.4 + t * 6.4)
            if prev_pt is not None:
                add_tube_between(f"Helix_{strand}_{s}", prev_pt, pt, 0.07, 8, mat_strand, parent=helix)
            if s % 3 == 0:
                add_icosphere(f"VecNode_{strand}_{s}", 0.19, 1, pt, pal["white_light"], parent=helix)
            prev_pt = pt
        # Horizontal temporal rungs
    for s in range(0, steps, 3):
        t = s / (steps - 1)
        ang = t * 2.6 * math.pi
        rad = 1.25 - 0.45 * math.sin(t * math.pi)
        p1 = (math.cos(ang) * rad, math.sin(ang) * rad, 0.4 + t * 6.4)
        p2 = (-p1[0], -p1[1], p1[2])
        add_tube_between(f"Rung_{s}", p1, p2, 0.035, 6, pal["silver"], parent=helix)

    # Central Floating Temporal Hourglass Core
    core = add_empty("Anim_Float_Hourglass", (0, 0, 4.1))
    add_cylinder("Glass_Top", 0.06, 0.72, 1.35, 8, (0, 0, 0.68), pal["dark_glass"], smooth=False, parent=core)
    add_cylinder("Glass_Bot", 0.72, 0.06, 1.35, 8, (0, 0, -0.68), pal["dark_glass"], smooth=False, parent=core)
    add_icosphere("Time_Seed", 0.32, 1, (0, 0, 0), pal["accent"], parent=core)
    add_torus("Cap_Top", 0.74, 0.06, 16, 8, (0, 0, 1.38), pal["gold"], parent=core)
    add_torus("Cap_Bot", 0.74, 0.06, 16, 8, (0, 0, -1.38), pal["gold"], parent=core)

    # Orbital temporal ring
    ring_a = add_empty("Anim_RingA", (0, 0, 6.9), (math.radians(18), 0, 0))
    add_torus("Orbital_Time", 1.75, 0.055, 32, 8, (0, 0, 0), pal["secondary"], parent=ring_a)

    export_glb("proj_chronoweave.glb")
    render_studio_shot("render_chronoweave.png", "#ff2e97",
                       cam_loc=(8.5, -9.8, 5.8), look_at=(0, 0, 3.8))


def build_ris():
    """02 — Relational Identity Structure: Geodesic Graph Observatory & Entity Network."""
    reset_scene()
    pal = make_palette("#00f0ff", "#7b61ff")
    add_architectural_plinth(pal, radius=3.3, segs=6, height=0.52)

    # 6 Hexagonal arch ribs forming a sleek open crystal observatory dome
    for i in range(6):
        ang = i * math.pi / 3
        p = add_empty(f"ArchRib_{i}", (0, 0, 0), (0, 0, ang))
        pts = [(2.75, 0, 0.52), (2.55, 0, 2.7), (1.75, 0, 4.9), (0.65, 0, 6.2)]
        for k in range(len(pts) - 1):
            add_tube_between(f"RibSeg_{i}_{k}", pts[k], pts[k + 1], 0.13, 8, pal["titanium"], parent=p)
            add_tube_between(f"RibGlow_{i}_{k}",
                             (pts[k][0] - 0.10, 0, pts[k][2]),
                             (pts[k + 1][0] - 0.10, 0, pts[k + 1][2]),
                             0.035, 6, pal["accent"], parent=p)
    add_torus("Dome_Apex", 0.68, 0.11, 24, 8, (0, 0, 6.25), pal["silver"])

    # Rotating 3D Relational Entity Graph Cluster inside the observatory
    graph = add_empty("Anim_Spin_Graph", (0, 0, 3.5))
    center_pos = (0, 0, 0)
    add_icosphere("Graph_Center", 0.52, 2, center_pos, pal["accent"], smooth=True, parent=graph)
    add_torus("Graph_Halo", 0.78, 0.04, 24, 8, center_pos, pal["white_light"],
              rotation=(math.radians(45), math.radians(30), 0), parent=graph)

    node_coords = [
        (1.45, 0.2, 0.95), (-1.40, 0.35, 1.05), (0.3, 1.48, 0.75), (-0.25, -1.45, 0.85),
        (1.20, -1.05, -0.95), (-1.25, -0.90, -0.85), (0.95, 1.15, -1.05), (-1.05, 1.00, -0.95),
    ]
    for idx, pt in enumerate(node_coords):
        mat = pal["secondary"] if idx % 2 == 0 else pal["accent"]
        add_icosphere(f"EntityNode_{idx}", 0.25 if idx < 4 else 0.20, 1, pt, mat, parent=graph)
        add_tube_between(f"EdgeC_{idx}", center_pos, pt, 0.032, 6, pal["silver"], parent=graph)
        # Cross-relational signature edges between neighboring entities
        nxt = node_coords[(idx + 1) % len(node_coords)]
        add_tube_between(f"EdgeR_{idx}", pt, nxt, 0.022, 6, pal["accent_soft"], parent=graph)

    # Floating signature crown ring
    ring_b = add_empty("Anim_RingB", (0, 0, 6.75), (math.radians(12), math.radians(-10), 0))
    add_torus("Sig_Crown", 1.35, 0.06, 24, 8, (0, 0, 0), pal["secondary"], parent=ring_b)

    export_glb("proj_ris.glb")
    render_studio_shot("render_ris.png", "#00f0ff",
                       cam_loc=(8.4, -9.5, 5.4), look_at=(0, 0, 3.5))


def build_riscv():
    """03 — RISC-TO Architecture Processor: Monumental Angled Silicon CPU & Gold Pins."""
    reset_scene()
    pal = make_palette("#ffb84d", "#00f0ff")
    add_architectural_plinth(pal, radius=3.4, segs=4, height=0.52)

    # Rear architectural heatsink fin wall
    for i in range(-4, 5):
        add_box(f"HeatsinkFin_{i}", (0.14, 1.05, 4.6 + (4 - abs(i)) * 0.28),
                (i * 0.46, 1.85, 2.75), pal["titanium"], bevel=0.02)
    add_box("HeatsinkBar", (4.2, 0.24, 0.22), (0, 1.32, 4.35), pal["accent"], bevel=0.02)

    # Pedestal riser cradle holding the monumental angled CPU package
    add_box("CPU_Stand", (1.6, 1.4, 1.55), (0, 0.15, 1.25), pal["obsidian"], bevel=0.05)

    # Angled CPU Assembly (tilted toward front visitor at 28 deg!)
    cpu = add_empty("CPU_Package", (0, -0.15, 2.85), (math.radians(32), 0, 0))
    # Dark emerald-obsidian PCB substrate
    add_box("PCB_Substrate", (3.6, 3.6, 0.26), (0, 0, 0), pal["pcb_dark"], bevel=0.04, parent=cpu)
    add_box("PCB_GoldBorder", (3.72, 3.72, 0.09), (0, 0, -0.02), pal["gold"], bevel=0.02, parent=cpu)

    # Gleaming Metallic Gold Contact Pins around all 4 edges
    for side in range(4):
        sp = add_empty(f"PinSide_{side}", (0, 0, 0), (0, 0, side * math.pi / 2), parent=cpu)
        for p in range(-6, 7):
            add_box(f"Pin_{side}_{p}", (0.12, 0.42, 0.07), (p * 0.25, -1.96, -0.04),
                    pal["gold"], bevel=0.01, parent=sp)

    # Integrated Heat Spreader frame + Glowing ALU / CU / Register File Silicon Die blocks
    add_box("IHS_Frame_N", (2.8, 0.26, 0.28), (0, 1.27, 0.24), pal["silver"], bevel=0.03, parent=cpu)
    add_box("IHS_Frame_S", (2.8, 0.26, 0.28), (0, -1.27, 0.24), pal["silver"], bevel=0.03, parent=cpu)
    add_box("IHS_Frame_W", (0.26, 2.3, 0.28), (-1.27, 0, 0.24), pal["silver"], bevel=0.03, parent=cpu)
    add_box("IHS_Frame_E", (0.26, 2.3, 0.28), (1.27, 0, 0.24), pal["silver"], bevel=0.03, parent=cpu)

    # 4 Glowing Sub-unit Die Blocks (ALU, Control Unit, Register File, Datapath)
    die_specs = [
        ("ALU", (-0.52, 0.52), pal["accent"]),
        ("CU", (0.52, 0.52), pal["secondary"]),
        ("REG", (-0.52, -0.52), pal["secondary"]),
        ("MEM", (0.52, -0.52), pal["accent"]),
    ]
    for name, (dx, dy), mat in die_specs:
        add_box(f"Die_{name}", (0.86, 0.86, 0.24), (dx, dy, 0.22), pal["obsidian"], bevel=0.02, parent=cpu)
        add_box(f"DieGlow_{name}", (0.64, 0.64, 0.08), (dx, dy, 0.35), mat, bevel=0.01, parent=cpu)

    # Glowing Golden Bus Traces radiating on substrate
    for k in range(-3, 4):
        if k == 0:
            continue
        add_box(f"BusX_{k}", (3.2, 0.05, 0.04), (0, k * 0.42, 0.14), pal["gold"], bevel=0.0, parent=cpu)
        add_box(f"BusY_{k}", (0.05, 3.2, 0.04), (k * 0.42, 0, 0.14), pal["gold"], bevel=0.0, parent=cpu)

    # Floating holographic clock-cycle crystal hovering above the CPU die
    clk = add_empty("Anim_Float_Clock", (0, -0.2, 5.55))
    add_icosphere("Clk_Core", 0.48, 1, (0, 0, 0), pal["accent"], scale=(1.1, 1.1, 1.1), parent=clk)
    add_torus("Clk_Ring", 0.95, 0.05, 4, 8, (0, 0, 0), pal["secondary"],
              rotation=(0, 0, math.pi / 4), parent=clk)

    export_glb("proj_riscv.glb")
    render_studio_shot("render_riscv.png", "#ffb84d",
                       cam_loc=(7.8, -9.2, 5.2), look_at=(0, 0, 3.1))


def build_cafeteria_ipc():
    """04 — Concurrent Cafeteria OS Simulation: 6-Process System V IPC Reactor."""
    reset_scene()
    pal = make_palette("#9d6bff", "#00f0ff")
    add_architectural_plinth(pal, radius=3.4, segs=6, height=0.52)

    # Central Shared Memory Core Chamber
    add_cylinder("SHM_Base", 1.15, 1.05, 0.45, 12, (0, 0, 0.75), pal["titanium"], bevel=0.03)
    add_cylinder("SHM_GlassTube", 0.88, 0.88, 4.2, 16, (0, 0, 3.05), pal["dark_glass"], smooth=True)
    add_cylinder("SHM_Cap", 1.18, 0.95, 0.42, 12, (0, 0, 5.32), pal["titanium"], bevel=0.03)

    # Rotating Shared-Memory Segment Rings inside the glass chamber
    shm_spin = add_empty("Anim_Spin_SHM", (0, 0, 3.05))
    for k in range(4):
        z_off = -1.35 + k * 0.9
        add_torus(f"SHM_Seg_{k}", 0.56, 0.11, 12, 8, (0, 0, z_off),
                  pal["accent"] if k % 2 == 0 else pal["secondary"], parent=shm_spin)
    add_cylinder("SHM_Axle", 0.16, 0.16, 3.6, 10, (0, 0, 0), pal["silver"], parent=shm_spin)

    # 6 Process Conduit Towers (responsabile, primi, secondi, coffee, cassa, utente)
    for i in range(6):
        ang = i * (2 * math.pi / 6)
        r = 2.45
        px, py = math.cos(ang) * r, math.sin(ang) * r
        h = 3.6 if i == 0 else 2.85  # Process 0 = responsabile (taller)
        add_cylinder(f"ProcTower_{i}", 0.36, 0.30, h, 8, (px, py, 0.52 + h * 0.5),
                     pal["obsidian"], bevel=0.03, smooth=False)
        # Semaphore indicator band on each process tower
        add_cylinder(f"SemRing_{i}", 0.39, 0.39, 0.16, 8, (px, py, 0.52 + h * 0.72),
                     pal["accent"] if i % 2 == 0 else pal["secondary"], smooth=False)
        # Overhead Message Queue Conduit Pipe arching into central Shared Memory
        top_tower = (px, py, 0.52 + h)
        elbow = (px * 0.72, py * 0.72, 0.52 + h + 0.95)
        hub_port = (math.cos(ang) * 0.92, math.sin(ang) * 0.92, 4.65)
        add_tube_between(f"MsgPipeA_{i}", top_tower, elbow, 0.085, 8, pal["silver"])
        add_tube_between(f"MsgPipeB_{i}", elbow, hub_port, 0.085, 8, pal["silver"])
        # Packet glowing collar mid-pipe
        mid_p = ((elbow[0] + hub_port[0]) * 0.5, (elbow[1] + hub_port[1]) * 0.5, (elbow[2] + hub_port[2]) * 0.5)
        add_icosphere(f"MsgPacket_{i}", 0.16, 1, mid_p, pal["secondary"])

    # Floating Synchronization Semaphore Gate Crown
    gate = add_empty("Anim_Float_SemGate", (0, 0, 6.25))
    add_torus("SemGate_Ring", 1.15, 0.07, 6, 8, (0, 0, 0), pal["accent"], parent=gate)
    add_icosphere("SemGate_Node", 0.32, 1, (0, 0, 0), pal["white_light"], parent=gate)

    export_glb("proj_cafeteria_ipc.glb")
    render_studio_shot("render_cafeteria_ipc.png", "#9d6bff",
                       cam_loc=(8.6, -9.6, 5.5), look_at=(0, 0, 3.2))


def build_db_blinkin():
    """05 — Blinkin' Park Relational Database: Multi-Tier Smart Parking & DB Platter Tower."""
    reset_scene()
    pal = make_palette("#38bdf8", "#10f5a8")
    add_architectural_plinth(pal, radius=3.3, segs=16, height=0.52)

    # Central elevator / primary-key spine
    add_cylinder("DB_CoreSpine", 0.75, 0.75, 5.8, 12, (0, 0, 3.4), pal["obsidian"], smooth=True)
    for i in range(4):
        ang = i * math.pi / 2 + math.pi / 4
        add_box(f"SpineCol_{i}", (0.24, 0.24, 5.9),
                (math.cos(ang) * 2.18, math.sin(ang) * 2.18, 3.45), pal["titanium"], bevel=0.03)

    # 4 Stacked Cantilevered Relational Database / Parking Platter Decks
    deck_heights = [1.45, 2.70, 3.95, 5.20]
    for idx, dz in enumerate(deck_heights):
        r = 2.55 - idx * 0.12
        add_cylinder(f"DeckSlab_{idx}", r, r, 0.26, 24, (0, 0, dz), pal["white_arch"], bevel=0.03, smooth=True)
        add_cylinder(f"DeckGlass_{idx}", r - 0.18, r - 0.18, 0.62, 24, (0, 0, dz + 0.44),
                     pal["dark_glass"], smooth=True)
        # Real-time availability LED rim strip (alternating cyan / emerald)
        add_torus(f"DeckLED_{idx}", r + 0.02, 0.045, 32, 8, (0, 0, dz),
                  pal["secondary"] if idx % 2 == 0 else pal["accent"])

    # Sweeping Helical Parking Ramp Ribbon wrapping the outside of the tower
    ramp_steps = 28
    prev = None
    for s in range(ramp_steps):
        t = s / (ramp_steps - 1)
        ang = t * 2.0 * math.pi - math.pi * 0.5
        rad = 2.75 - t * 0.35
        pt = (math.cos(ang) * rad, math.sin(ang) * rad, 0.65 + t * 4.65)
        if prev is not None:
            add_tube_between(f"HelixRamp_{s}", prev, pt, 0.12, 8, pal["titanium"])
        prev = pt

    # Rotating Relational Schema Crown Ring & Floating Key Node
    crown = add_empty("Anim_Spin_Schema", (0, 0, 6.55))
    add_torus("Schema_Ring", 1.55, 0.06, 24, 8, (0, 0, 0), pal["accent"], parent=crown)
    for k in range(3):
        a = k * (2 * math.pi / 3)
        add_box(f"TableBlock_{k}", (0.42, 0.26, 0.52),
                (math.cos(a) * 1.55, math.sin(a) * 1.55, 0),
                pal["secondary"], rotation=(0, 0, a), bevel=0.03, parent=crown)
    add_icosphere("PK_Crystal", 0.38, 1, (0, 0, 0.1), pal["gold"], scale=(1, 1, 1.5), parent=crown)

    export_glb("proj_db_blinkin.glb")
    render_studio_shot("render_db_blinkin.png", "#38bdf8",
                       cam_loc=(8.6, -9.8, 5.5), look_at=(0, 0, 3.5))


def build_oraperora():
    """06 — OraPerOra (TWEB): Neo-Solarpunk Monumental Chronograph Archway Pavilion."""
    reset_scene()
    pal = make_palette("#10f5a8", "#ffb84d")
    add_architectural_plinth(pal, radius=3.5, segs=16, height=0.52)

    # Monumental Vertical Chronograph Portal Arch (faces front -Y!)
    add_torus("ClockArch_Outer", 2.75, 0.28, 40, 12, (0, 0, 3.65),
              pal["white_arch"], rotation=(math.radians(90), 0, 0))
    add_torus("ClockArch_InnerGlow", 2.42, 0.075, 40, 8, (0, 0, 3.65),
              pal["accent"], rotation=(math.radians(90), 0, 0))
    add_torus("ClockArch_GoldTrim", 3.04, 0.06, 40, 8, (0, 0, 3.65),
              pal["secondary"], rotation=(math.radians(90), 0, 0))

    # 12 Sculpted Architectural Hour Marker Fins around the chronograph ring
    for h in range(12):
        ang = h * (2 * math.pi / 12)
        hx = math.cos(ang) * 2.22
        hz = 3.65 + math.sin(ang) * 2.22
        is_cardinal = (h % 3 == 0)
        add_box(f"HourFin_{h}", (0.42 if is_cardinal else 0.22, 0.24, 0.10 if is_cardinal else 0.06),
                (hx, 0, hz), pal["secondary"] if is_cardinal else pal["titanium"],
                rotation=(0, -ang, 0), bevel=0.01)

    # Twin Grounded Exchange Buttresses anchoring the ring into the plinth
    for side in (-1, 1):
        add_box(f"ArchAnchor_{side}", (0.72, 1.15, 2.25), (side * 2.42, 0, 1.55),
                pal["obsidian"], bevel=0.05)
        # Community Exchange Totem Pedestals ("1 Hour = 1 Hour")
        add_cylinder(f"ExchangeTotem_{side}", 0.34, 0.28, 1.45, 8,
                     (side * 1.45, -1.35, 1.24), pal["titanium"], bevel=0.03)
        add_icosphere(f"ExchangeOrb_{side}", 0.22, 1, (side * 1.45, -1.35, 2.22),
                      pal["accent"] if side == -1 else pal["secondary"])

    # Rotating Sculptural Clock Hands centered in the portal arch (Y axis rotation!)
    hands_hub = add_empty("Anim_Float_ClockHub", (0, 0, 3.65))
    add_cylinder("Hub_Pin", 0.26, 0.26, 0.34, 16, (0, 0, 0), pal["gold"],
                 rotation=(math.radians(90), 0, 0), parent=hands_hub)
    # Minute hand (pointing 1:30)
    add_box("Hand_Minute", (0.10, 0.10, 1.75), (0.48, -0.14, 0.62), pal["accent"],
            rotation=(0, math.radians(38), 0), bevel=0.01, parent=hands_hub)
    # Hour hand (pointing 10:00)
    add_box("Hand_Hour", (0.14, 0.10, 1.25), (-0.42, -0.18, 0.30), pal["secondary"],
            rotation=(0, math.radians(-55), 0), bevel=0.01, parent=hands_hub)

    # Rear curved glass pergola canopy
    add_cylinder("RearCanopy", 2.35, 2.15, 0.18, 16, (0, 1.65, 3.15), pal["dark_glass"], smooth=True)
    add_cylinder("RearColL", 0.16, 0.16, 2.65, 8, (-1.45, 2.15, 1.82), pal["titanium"])
    add_cylinder("RearColR", 0.16, 0.16, 2.65, 8, (1.45, 2.15, 1.82), pal["titanium"])

    export_glb("proj_oraperora.glb")
    render_studio_shot("render_oraperora.png", "#10f5a8",
                       cam_loc=(8.2, -9.8, 5.2), look_at=(0, 0, 3.5))


def build_vue_showroom():
    """07 — Vue 3 + Directus Automotive Showroom: Bold Geometric Emerald V-Prism."""
    reset_scene()
    pal = make_palette("#42d392", "#38bdf8")
    add_architectural_plinth(pal, radius=3.3, segs=6, height=0.52)

    # Iconic Monumental Sculpted Architectural V-Chevron Monolith (homage to Vue!)
    # Outer Emerald-Titanium V Wings
    add_box("V_Wing_OuterL", (0.68, 1.35, 5.4), (-1.42, 0.15, 3.15),
            pal["obsidian"], rotation=(0, math.radians(-23), 0), bevel=0.05)
    add_box("V_Wing_OuterR", (0.68, 1.35, 5.4), (1.42, 0.15, 3.15),
            pal["obsidian"], rotation=(0, math.radians(23), 0), bevel=0.05)
    # Glowing Emerald Edge Strips on Outer V
    add_box("V_Glow_OuterL", (0.12, 1.42, 5.2), (-1.12, 0.15, 3.15),
            pal["accent"], rotation=(0, math.radians(-23), 0), bevel=0.01)
    add_box("V_Glow_OuterR", (0.12, 1.42, 5.2), (1.12, 0.15, 3.15),
            pal["accent"], rotation=(0, math.radians(23), 0), bevel=0.01)

    # Inner Slate-Silver Nested V Chevron
    add_box("V_Wing_InnerL", (0.46, 0.92, 3.4), (-0.76, -0.18, 3.85),
            pal["titanium"], rotation=(0, math.radians(-23), 0), bevel=0.04)
    add_box("V_Wing_InnerR", (0.46, 0.92, 3.4), (0.76, -0.18, 3.85),
            pal["titanium"], rotation=(0, math.radians(23), 0), bevel=0.04)

    # Showroom Display Glass Vitrines flanking the base
    for side in (-1, 1):
        add_box(f"VitrineBase_{side}", (1.15, 1.15, 0.45), (side * 1.95, -1.25, 0.74), pal["titanium"], bevel=0.03)
        add_box(f"VitrineGlass_{side}", (1.02, 1.02, 1.15), (side * 1.95, -1.25, 1.54), pal["dark_glass"], bevel=0.02)
        add_torus(f"VitrineWheel_{side}", 0.30, 0.09, 16, 8, (side * 1.95, -1.25, 1.45),
                  pal["secondary"], rotation=(math.radians(90), 0, math.radians(30)))

    # Floating Reactive State Prism Cube hovering inside the V apex
    state_node = add_empty("Anim_Float_State", (0, -0.25, 5.65))
    add_box("State_Cube", (0.85, 0.85, 0.85), (0, 0, 0), pal["accent"],
            rotation=(math.radians(35), math.radians(45), 0), bevel=0.06, parent=state_node)
    add_torus("State_Ring", 1.25, 0.05, 24, 8, (0, 0, 0), pal["secondary"],
              rotation=(math.radians(65), math.radians(15), 0), parent=state_node)

    export_glb("proj_vue_shop.glb")
    render_studio_shot("render_vue_shop.png", "#42d392",
                       cam_loc=(8.2, -9.4, 5.2), look_at=(0, 0, 3.4))


def build_elo_arena():
    """08 — ELO Clan War Discord Bot: Esports Cyber-Arena Trophy Spire & Rank Chevrons."""
    reset_scene()
    pal = make_palette("#6366f1", "#ff2e97")
    add_architectural_plinth(pal, radius=3.4, segs=8, height=0.52)

    # Twin Dramatic Esports Arena Banner Obelisks flanking the dais
    for side in (-1, 1):
        ob_mat = pal["accent"] if side == -1 else pal["secondary"]
        add_box(f"Obelisk_{side}", (0.78, 1.25, 5.8), (side * 2.25, 0.35, 3.42),
                pal["obsidian"], rotation=(0, side * math.radians(-8), 0), bevel=0.05)
        # 3 Glowing Upward Rank Chevrons stacked up each obelisk
        for c in range(3):
            cz = 2.05 + c * 1.15
            add_box(f"ChevL_{side}_{c}", (0.42, 0.14, 0.12), (side * 2.25 - 0.16, -0.30, cz),
                    ob_mat, rotation=(0, math.radians(-28), 0), bevel=0.01)
            add_box(f"ChevR_{side}_{c}", (0.42, 0.14, 0.12), (side * 2.25 + 0.16, -0.30, cz),
                    ob_mat, rotation=(0, math.radians(28), 0), bevel=0.01)

    # Central Octagonal Matchmaking Dais
    add_cylinder("MatchDais", 1.55, 1.35, 0.45, 8, (0, 0, 0.74), pal["titanium"], bevel=0.04, smooth=False)
    add_torus("DaisRing", 1.42, 0.06, 8, 8, (0, 0, 0.98), pal["secondary"])

    # Floating Sculpted Championship ELO Crystal Trophy & Crown
    trophy = add_empty("Anim_Float_Trophy", (0, 0, 3.75))
    # Pedestal stem
    add_cylinder("Trophy_Foot", 0.52, 0.22, 0.65, 8, (0, 0, -1.25), pal["gold"], smooth=False, parent=trophy)
    add_cylinder("Trophy_Stem", 0.18, 0.26, 0.75, 8, (0, 0, -0.55), pal["silver"], smooth=False, parent=trophy)
    # Faceted chalice cup
    add_cylinder("Trophy_Cup", 0.35, 0.92, 1.45, 8, (0, 0, 0.48), pal["gold"], bevel=0.03, smooth=False, parent=trophy)
    add_icosphere("Trophy_Core", 0.56, 1, (0, 0, 0.95), pal["accent"], scale=(1, 1, 1.35), parent=trophy)
    # Floating Crown Ring
    add_torus("Trophy_Crown", 0.98, 0.065, 8, 8, (0, 0, 1.85), pal["secondary"], parent=trophy)

    # Orbital Leaderboard Spin Ring
    ring_a = add_empty("Anim_RingA", (0, 0, 3.9), (math.radians(15), 0, 0))
    add_torus("Rank_Orbit", 2.05, 0.05, 32, 8, (0, 0, 0), pal["accent"], parent=ring_a)

    export_glb("proj_elo_arena.glb")
    render_studio_shot("render_elo_arena.png", "#6366f1",
                       cam_loc=(8.4, -9.6, 5.2), look_at=(0, 0, 3.4))


def build_portfolio_world():
    """09 — Antonio Fallea 3D Portfolio World: Holographic City Globe & Camera Orrery."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ff48c8")
    add_architectural_plinth(pal, radius=3.2, segs=16, height=0.52)

    # Sculpted Curved Observatory Pedestal Base
    add_cylinder("Obs_Pedestal", 1.85, 1.25, 1.55, 16, (0, 0, 1.30), pal["obsidian"], bevel=0.04, smooth=True)
    add_torus("Obs_Collar", 1.32, 0.08, 24, 10, (0, 0, 2.08), pal["accent"])

    # Rotating Holographic 3D Wireframe Globe + Miniature City Skyline inside!
    orrery = add_empty("Anim_Spin_Globe", (0, 0, 4.45))
    # Latitude & Longitude Holographic Wireframe Rings
    for lat in (-0.95, 0.0, 0.95):
        r = math.sqrt(max(0.1, 1.58 * 1.58 - lat * lat))
        add_torus(f"Globe_Lat_{lat:.1f}", r, 0.032, 32, 8, (0, 0, lat), pal["accent"], parent=orrery)
    for m in range(4):
        add_torus(f"Globe_Lon_{m}", 1.58, 0.032, 32, 8, (0, 0, 0), pal["accent_soft"],
                  rotation=(math.radians(90), 0, m * math.pi / 4), parent=orrery)

    # Miniature Glowing Architectural Skyline floating inside the globe!
    add_cylinder("MiniGround", 1.05, 1.05, 0.08, 16, (0, 0, -0.35), pal["titanium"], parent=orrery)
    mini_towers = [
        (0.0, 0.0, 0.22, 1.35, pal["secondary"]),
        (-0.48, 0.25, 0.18, 0.78, pal["accent"]),
        (0.45, -0.22, 0.20, 0.92, pal["accent"]),
        (0.28, 0.42, 0.16, 0.65, pal["white_light"]),
        (-0.32, -0.40, 0.18, 0.72, pal["secondary"]),
    ]
    for idx, (mx, my, mw, mh, mmat) in enumerate(mini_towers):
        add_box(f"MiniTower_{idx}", (mw, mw, mh), (mx, my, -0.31 + mh * 0.5),
                mmat, bevel=0.015, parent=orrery)

    # Dual Inclined Orbital Camera Rings
    ring_a = add_empty("Anim_RingA", (0, 0, 4.45), (math.radians(32), math.radians(18), 0))
    add_torus("CamRing_A", 2.25, 0.06, 36, 10, (0, 0, 0), pal["silver"], parent=ring_a)
    add_box("CamNode_A", (0.28, 0.18, 0.20), (2.25, 0, 0), pal["secondary"], bevel=0.02, parent=ring_a)

    ring_b = add_empty("Anim_RingB", (0, 0, 4.45), (math.radians(-28), math.radians(-22), 0))
    add_torus("CamRing_B", 2.55, 0.045, 36, 8, (0, 0, 0), pal["secondary"], parent=ring_b)

    export_glb("proj_portfolio_world.glb")
    render_studio_shot("render_portfolio_world.png", "#00f0ff",
                       cam_loc=(8.4, -9.4, 5.4), look_at=(0, 0, 3.8))


# ===========================================================================
# MODULAR NEO-ARCHITECTURAL CITY BUILDINGS & LIVING PROPS
# ===========================================================================

def build_city_tower_a():
    """Stepped Glass-and-Titanium Office Skyscraper (~17m tall) with lit facade bands & helipad."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ffb84d")

    # Granite podium base
    add_box("TowerA_Podium", (6.6, 6.6, 2.2), (0, 0, 1.1), pal["obsidian"], bevel=0.08)
    add_box("TowerA_PodiumTrim", (6.75, 6.75, 0.14), (0, 0, 2.22), pal["accent"], bevel=0.02)

    # Lower glass & titanium shaft
    add_box("TowerA_Shaft1", (5.4, 5.4, 8.6), (0, 0, 6.5), pal["dark_glass"], bevel=0.06)
    # Stepped upper shaft
    add_box("TowerA_Shaft2", (4.1, 4.1, 5.2), (0, 0, 13.4), pal["obsidian"], bevel=0.06)

    # Structural corner titanium fins
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(f"CornerFin_{sx}_{sy}", (0.48, 0.48, 13.8), (sx * 2.68, sy * 2.68, 7.2),
                    pal["titanium"], bevel=0.04)
            add_box(f"CornerGlow_{sx}_{sy}", (0.10, 0.10, 13.2), (sx * 2.94, sy * 2.94, 7.2),
                    pal["accent_soft"], bevel=0.0)

    # Illuminated architectural window bands
    for fl in range(3, 15, 2):
        w = 5.52 if fl < 11 else 4.22
        mat = pal["warm_light"] if fl % 4 == 1 else pal["accent_soft"]
        add_box(f"WinBand_{fl}", (w, w * 0.72, 0.24), (0, 0, fl), mat, bevel=0.0)
        add_box(f"WinBandY_{fl}", (w * 0.72, w, 0.24), (0, 0, fl), mat, bevel=0.0)

    # Rooftop crown & comms spire
    add_box("Roof_Parapet", (4.35, 4.35, 0.45), (0, 0, 16.2), pal["titanium"], bevel=0.04)
    add_torus("Roof_Heli", 1.35, 0.06, 20, 8, (0, 0, 16.46), pal["accent"])
    add_cylinder("Roof_Spire", 0.14, 0.03, 3.6, 8, (1.1, 1.1, 18.2), pal["silver"])
    add_icosphere("Roof_Beacon", 0.16, 1, (1.1, 1.1, 20.05), pal["warm_light"])

    export_glb("city_tower_a.glb")


def build_city_tower_b():
    """Terraced Neo-Tech Residential Tower (~13m tall) with cantilevered sky balconies."""
    reset_scene()
    pal = make_palette("#ff48c8", "#00f0ff")

    add_box("TowerB_Base", (6.2, 5.4, 2.0), (0, 0, 1.0), pal["basalt"], bevel=0.07)
    add_box("TowerB_Core", (5.2, 4.6, 10.6), (0, 0, 7.3), pal["obsidian"], bevel=0.06)

    # Stacked cantilevered terraced balcony slabs with glowing under-strips
    for lvl in range(4):
        z = 3.2 + lvl * 2.45
        shift = 0.35 if lvl % 2 == 0 else -0.35
        add_box(f"Balcony_{lvl}", (5.95, 5.25, 0.28), (shift, 0, z), pal["white_arch"], bevel=0.04)
        add_box(f"BalcLight_{lvl}", (5.6, 4.9, 0.10), (shift, 0, z - 0.18),
                pal["warm_light"] if lvl % 2 == 0 else pal["secondary"], bevel=0.0)
        add_box(f"GlassBay_{lvl}", (4.85, 4.82, 1.45), (0, 0, z + 0.9), pal["dark_glass"], bevel=0.02)

    # Roof mechanical penthouse
    add_box("Penthouse", (3.6, 3.0, 1.4), (-0.4, 0.2, 13.3), pal["titanium"], bevel=0.05)
    add_box("RoofNeon", (3.72, 0.12, 0.14), (-0.4, -1.32, 13.85), pal["accent"], bevel=0.01)

    export_glb("city_tower_b.glb")


def build_city_tower_c():
    """Background Mega-Spire Skyscraper (~26m tall) for dramatic perimeter skyline."""
    reset_scene()
    pal = make_palette("#7b61ff", "#00f0ff")

    add_box("Mega_Base", (8.4, 8.4, 6.0), (0, 0, 3.0), pal["obsidian"], bevel=0.10)
    add_box("Mega_Mid", (6.6, 6.6, 11.5), (0, 0, 11.75), pal["basalt"], bevel=0.08)
    add_box("Mega_Top", (4.6, 4.6, 7.5), (0, 0, 21.25), pal["obsidian"], bevel=0.08)

    # Vertical glowing plasma veins running full height
    for side in (-1, 1):
        add_box(f"VeinX_{side}", (0.18, 6.75, 22.0), (side * 2.1, 0, 13.5), pal["secondary"], bevel=0.0)
        add_box(f"VeinY_{side}", (6.75, 0.18, 16.5), (0, side * 2.1, 10.5), pal["accent_soft"], bevel=0.0)

    # Crown fins & twin sky needles
    add_box("CrownFinL", (0.5, 4.8, 3.2), (-2.1, 0, 26.2), pal["titanium"], bevel=0.04)
    add_box("CrownFinR", (0.5, 4.8, 3.2), (2.1, 0, 26.2), pal["titanium"], bevel=0.04)
    add_cylinder("NeedleL", 0.16, 0.03, 5.2, 6, (-1.2, 0, 27.6), pal["silver"])
    add_cylinder("NeedleR", 0.16, 0.03, 4.0, 6, (1.2, 0, 27.0), pal["silver"])
    add_icosphere("MegaBeacon", 0.24, 1, (-1.2, 0, 30.3), pal["accent"])

    export_glb("city_tower_c.glb")


def build_arch_gate():
    """Futuristic Boulevard District Archway spanning 9.6m across cardinal avenues."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ff48c8")

    # Twin swept aerodynamic side pylons
    for side in (-1, 1):
        add_box(f"GateBase_{side}", (1.1, 1.8, 1.2), (side * 4.9, 0, 0.6), pal["obsidian"], bevel=0.06)
        add_box(f"GateLeg_{side}", (0.68, 1.25, 5.8), (side * 4.65, 0, 3.7),
                pal["titanium"], rotation=(0, side * math.radians(10), 0), bevel=0.05)
        add_box(f"GateVein_{side}", (0.12, 1.32, 5.2), (side * 4.25, 0, 3.65),
                pal["accent"], rotation=(0, side * math.radians(10), 0), bevel=0.01)

    # Sleek cantilevered top beam spanning the road
    add_box("GateBeam", (9.2, 1.15, 0.72), (0, 0, 6.55), pal["obsidian"], bevel=0.06)
    add_box("GateBeamGlow", (8.6, 1.22, 0.14), (0, 0, 6.26), pal["accent"], bevel=0.01)
    add_box("GateCap", (6.8, 0.75, 0.35), (0, 0, 7.05), pal["white_arch"], bevel=0.04)

    export_glb("arch_gate.glb")


def build_street_lamp():
    """Sculpted Swept-Arm Futuristic Street Lamp (~4.4m tall)."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ffd496")

    add_cylinder("LampBase", 0.24, 0.16, 0.55, 8, (0, 0, 0.275), pal["obsidian"], bevel=0.02, smooth=False)
    add_cylinder("LampAccent", 0.18, 0.18, 0.08, 8, (0, 0, 0.58), pal["accent"], smooth=False)
    add_cylinder("LampPole", 0.09, 0.065, 3.45, 10, (0, 0, 2.3), pal["titanium"], smooth=True)
    # Swept angled lamp head arm pointing toward +X (roadway)
    add_box("LampArm", (1.25, 0.14, 0.12), (0.52, 0, 4.18), pal["titanium"],
            rotation=(0, math.radians(-14), 0), bevel=0.02)
    add_box("LampHousing", (0.72, 0.26, 0.12), (1.05, 0, 4.30), pal["obsidian"], bevel=0.02)
    add_box("LampLED", (0.60, 0.18, 0.06), (1.05, 0, 4.22), pal["white_light"], bevel=0.0)

    export_glb("street_lamp.glb")


def build_cyber_tree():
    """Stylized Architectural Bio-Tree in an Illuminated Hexagonal Stone Planter."""
    reset_scene()
    pal = make_palette("#10f5a8", "#00f0ff")

    # Hexagonal beveled planter with glowing base groove
    add_cylinder("PlanterBase", 0.92, 0.86, 0.44, 6, (0, 0, 0.22), pal["basalt"], bevel=0.04, smooth=False)
    add_cylinder("PlanterRim", 0.88, 0.88, 0.07, 6, (0, 0, 0.46), pal["accent_soft"], smooth=False)
    add_cylinder("Soil", 0.74, 0.74, 0.08, 6, (0, 0, 0.44), pal["obsidian"], smooth=False)

    # Forked architectural trunk & branches
    add_tube_between("TrunkMain", (0, 0, 0.42), (0.04, 0.02, 1.85), 0.14, 7, pal["trunk"])
    add_tube_between("BranchA", (0.03, 0.01, 1.55), (0.52, 0.28, 2.38), 0.075, 6, pal["trunk"])
    add_tube_between("BranchB", (0.02, 0.02, 1.65), (-0.48, 0.25, 2.45), 0.075, 6, pal["trunk"])
    add_tube_between("BranchC", (0.02, 0.0, 1.72), (0.08, -0.45, 2.48), 0.07, 6, pal["trunk"])

    # Layered sculpted low-poly organic canopy clusters
    add_icosphere("Canopy_Top", 0.82, 1, (0.0, 0.04, 2.95), pal["foliage_b"], scale=(1.15, 1.15, 0.85))
    add_icosphere("Canopy_A", 0.65, 1, (0.58, 0.30, 2.45), pal["foliage_a"], scale=(1.1, 1.0, 0.82))
    add_icosphere("Canopy_B", 0.62, 1, (-0.54, 0.28, 2.52), pal["foliage_b"], scale=(1.05, 1.05, 0.80))
    add_icosphere("Canopy_C", 0.58, 1, (0.10, -0.50, 2.55), pal["foliage_a"], scale=(1.1, 1.0, 0.85))

    export_glb("cyber_tree.glb")


def build_hover_car():
    """Sleek Futuristic Electric Cyber-Coupe / Hover-Cruiser (~4.1m long, facing -Y / glTF +Z)."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ff2e97")

    # Lower aero chassis
    add_box("Car_Underbody", (1.76, 4.05, 0.42), (0, 0, 0.54), pal["obsidian"], bevel=0.07)
    # Sculpted wedge main hull
    add_box("Car_Hull", (1.88, 3.85, 0.44), (0, 0.05, 0.78), pal["titanium"], bevel=0.09)
    # Smoked panoramic glass canopy
    add_box("Car_Canopy", (1.42, 2.05, 0.46), (0, 0.18, 1.15), pal["dark_glass"], bevel=0.12)
    # Sleek rear aero spoiler wing
    add_box("Car_Spoiler", (1.82, 0.36, 0.08), (0, 1.78, 1.18), pal["obsidian"], bevel=0.02)
    add_box("Car_WingStrutL", (0.08, 0.24, 0.24), (-0.65, 1.75, 1.04), pal["titanium"], bevel=0.01)
    add_box("Car_WingStrutR", (0.08, 0.24, 0.24), (0.65, 1.75, 1.04), pal["titanium"], bevel=0.01)

    # Full-width Cyberpunk LED Headlight Bar (-Y front) & Crimson Tailbar (+Y rear)
    add_box("Car_Headlight", (1.68, 0.08, 0.10), (0, -1.96, 0.78), pal["accent"], bevel=0.01)
    add_box("Car_Taillight", (1.72, 0.08, 0.12), (0, 1.98, 0.84), pal["secondary"], bevel=0.01)

    # 4 Glowing Hover-Thruster Pods underneath
    for sx in (-0.72, 0.72):
        for sy in (-1.22, 1.22):
            add_cylinder(f"Thruster_{sx}_{sy}", 0.28, 0.34, 0.16, 12, (sx, sy, 0.30), pal["obsidian"], smooth=True)
            add_torus(f"ThrusterGlow_{sx}_{sy}", 0.24, 0.04, 16, 8, (sx, sy, 0.22), pal["accent"])

    export_glb("hover_car.glb")


def build_drone_courier():
    """Autonomous Quad-Ring Patrol Drone with Glowing Optic Eye."""
    reset_scene()
    pal = make_palette("#00f0ff", "#ff48c8")

    add_icosphere("Drone_Core", 0.38, 2, (0, 0, 0.42), pal["white_arch"], scale=(1.1, 1.25, 0.75), smooth=True)
    add_icosphere("Drone_Eye", 0.17, 2, (0, -0.40, 0.42), pal["accent"], smooth=True)
    add_torus("Drone_Belt", 0.42, 0.035, 20, 8, (0, 0, 0.42), pal["secondary"])

    # 4 Ducted Hover Rotor Rings
    for sx in (-1, 1):
        for sy in (-1, 1):
            rx, ry = sx * 0.62, sy * 0.56
            add_tube_between(f"Arm_{sx}_{sy}", (0, 0, 0.44), (rx, ry, 0.48), 0.045, 6, pal["titanium"])
            add_torus(f"RotorRing_{sx}_{sy}", 0.26, 0.045, 16, 8, (rx, ry, 0.48), pal["obsidian"])
            add_torus(f"RotorGlow_{sx}_{sy}", 0.20, 0.025, 16, 6, (rx, ry, 0.48), pal["accent"])

    export_glb("drone_courier.glb")


# ---------------------------------------------------------------------------
# Main Pipeline Execution
# ---------------------------------------------------------------------------

def main():
    import sys
    renders_only = "--renders-only" in sys.argv
    print("=== Antonio Fallea Portfolio — Blender 4.5 Build Pipeline ===")
    builders = [
        ("HQ Monolith + Hero Cover", build_hq_monolith),
        ("Info Pavilion", build_info_pavilion),
        ("01 ChronoWeave", build_chronoweave),
        ("02 RIS Observatory", build_ris),
        ("03 RISC-TO Processor", build_riscv),
        ("04 Cafeteria IPC Reactor", build_cafeteria_ipc),
        ("05 Blinkin' Park DB Tower", build_db_blinkin),
        ("06 OraPerOra Chronograph", build_oraperora),
        ("07 Vue V-Prism Showroom", build_vue_showroom),
        ("08 ELO Cyber-Arena", build_elo_arena),
        ("09 Portfolio World Orrery", build_portfolio_world),
    ]
    if not renders_only:
        builders += [
            ("City Tower A", build_city_tower_a),
            ("City Tower B", build_city_tower_b),
            ("City Tower C", build_city_tower_c),
            ("District Arch Gate", build_arch_gate),
            ("Street Lamp", build_street_lamp),
            ("Cyber Tree", build_cyber_tree),
            ("Hover Car", build_hover_car),
            ("Drone Courier", build_drone_courier),
        ]
    for label, fn in builders:
        if renders_only and label == "Info Pavilion":
            continue
        print(f"--> Building {label}...")
        fn()
    print("=== PIPELINE COMPLETE ===")


if __name__ == "__main__":
    main()
