"""Generate the editable Blender clearing and its web-ready glTF asset."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector


BASE = Path(__file__).resolve().parents[1]
output = Path(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else BASE / "assets/clareira.glb"
rng = random.Random(41)
scene = bpy.context.scene

# Build in a new collection so a script run from the editor keeps other work.
collection = bpy.data.collections.new("Clareira · Raposa de Pedra")
scene.collection.children.link(collection)
for obj in list(scene.objects):
    obj.select_set(False)

def surface(name, rgb, roughness=.8):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return mat

grass = [surface("Grama " + str(i), color) for i,color in enumerate([
    (.20,.35,.12),(.24,.40,.15),(.27,.43,.16),(.31,.46,.18),(.34,.47,.21)
])]
loam = surface("Trilha de areia",(.61,.42,.24))
shore = surface("Margem úmida",(.41,.33,.19))
water = surface("Água verde-petróleo",(.045,.25,.28),.23)
shallows = surface("Água rasa",(.10,.38,.34),.29)
ripple = surface("Reflexos na água",(.37,.61,.56),.43)
bark = surface("Casca",(.25,.13,.075))
wood = surface("Madeira talhada",(.45,.24,.11))
roof = surface("Telhado verde",(.18,.28,.17))
soil = surface("Terra da horta",(.19,.092,.045))
leaf = [surface("Folhagem " + str(i),color) for i,color in enumerate([
    (.030,.165,.065),(.060,.235,.083),(.10,.32,.093),(.19,.40,.113)
])]
stone = surface("Rocha morna",(.33,.37,.33))
stone_light = surface("Arestas claras",(.49,.53,.46))
petal = surface("Flores claras",(.96,.71,.46))
lilac = surface("Flores lilás",(.59,.37,.69))
fruit = surface("Fruta madura",(.83,.19,.046),.43)
seed = surface("Semente",(.92,.53,.14),.5)
frog_green = surface("Verde do sapinho",(.22,.56,.032),.39)
frog_light = surface("Verde claro do sapinho",(.42,.65,.12),.55)
frog_eyes = surface("Olhos claros do sapinho",(.94,.94,.78),.39)
frog_lip = surface("Sorriso do sapinho",(.045,.13,.026),.49)
pad_green = surface("Vitória-régia",(.20,.43,.065),.47)
pad_edge = surface("Borda da vitória-régia",(.43,.57,.13),.52)
belly = surface("Barriga clara",(.75,.78,.42))
bird_blue = surface("Pena azul",(.09,.34,.53),.6)
bird_wing = surface("Pena escura",(.05,.21,.32))
fish_orange = surface("Escamas cobre",(.94,.33,.075),.31)
black = surface("Olhos",(.017,.027,.025),.4)

def group(name):
    obj = bpy.data.objects.new(name,None)
    collection.objects.link(obj)
    return obj

def add(obj, name, mat, parent):
    obj.name = name
    old = list(obj.users_collection)
    collection.objects.link(obj)
    for source in old:
        source.objects.unlink(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    return obj

def mesh(name, coords, faces, mat, parent):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for x,y,z in coords],[],faces)
    data.update()
    obj = bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.parent=parent
    obj.data.materials.append(mat)
    return obj

def sphere(name,x,y,z,dimensions,mat,parent,detail=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail,location=(x,-z,y))
    obj=add(bpy.context.object,name,mat,parent)
    obj.scale=dimensions
    obj.rotation_euler.z=rng.uniform(0,math.tau)
    return obj

def cube(name,x,y,z,dimensions,mat,parent):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    obj=add(bpy.context.object,name,mat,parent)
    width,height,depth=dimensions
    obj.scale=(width,depth,height)
    return obj

def cone(name,x,y,z,r1,r2,height,mat,parent,sides=7):
    bpy.ops.mesh.primitive_cone_add(vertices=sides,radius1=r1,radius2=r2,depth=height,location=(x,-z,y))
    return add(bpy.context.object,name,mat,parent)

def disc(name,x,y,z,rx,rz,mat,parent,irregular=0):
    coords=[]
    for i in range(40):
        angle=i*math.tau/40
        edge=1+irregular*(.56*math.sin(i*1.9)+.44*math.sin(i*.36))
        coords.append((x+math.cos(angle)*rx*edge,y,z+math.sin(angle)*rz*edge))
    return mesh(name,coords,[tuple(reversed(range(40)))],mat,parent)

def trail(points,parent):
    coords=[]
    for i,(x,z,width) in enumerate(points):
        ax,az,_=points[max(0,i-1)]
        bx,bz,_=points[min(i+1,len(points)-1)]
        dx,dz=bx-ax,bz-az
        length=math.hypot(dx,dz)
        coords.extend([(x-dz*width/length,.015,z+dx*width/length),
                       (x+dz*width/length,.015,z-dx*width/length)])
    return mesh("Trilha",coords,[(i+2,i+3,i+1,i) for i in range(0,len(coords)-2,2)],loam,parent)

world=group("Clareira")
pond=group("Lago")
ripples=group("Reflexos")
garden=group("HortaModelo")
garden_fruit=group("FrutasModelo")
den=group("TocaModelo")
shelter=group("AbrigoModelo")
seed_model=group("SementeModelo")
frog_model=group("SapoModelo")
bird_model=group("PassaroModelo")
fish_model=group("PeixeModelo")

# Faces grandes com manchas sutis mantêm o chão legível na câmera baixa.
for i in range(len(grass)):
    coords=[]
    faces=[]
    for x in range(-22,22):
        for z in range(-22,22):
            value=math.sin(x*.31+z*.21)+math.cos(z*.44-x*.23)
            if i != min(4,max(0,round(2+value+(.23 if (x+z)%3==0 else 0)))):
                continue
            index=len(coords)
            coords.extend([(x,0,z),(x,0,z+1),(x+1,0,z+1),(x+1,0,z)])
            faces.append(tuple(range(index,index+4)))
    mesh("Tapete de grama",coords,faces,grass[i],world)
trail([(-7,-9,.87),(-5.5,-6,.92),(-3.9,-4.35,.77),(-2.2,-2.55,.9),
       (-1.1,-.9,.82),(.75,-.89,.71),(2.4,-1.95,.82),(3.7,-2.9,.82),(5,-4,.78)],world)
trail([(-1.2,-.75,.6),(-2.4,.13,.57),(-3.8,1.35,.55),(-5,2,.52)],world)
trail([(.70,-.88,.56),(1.51,.30,.53),(1.65,1.60,.54),(1.84,2.9,.47),(2,4,.4)],world)

def rock(x,z,w,h,d,parent):
    sphere("Pedra",x,h*.39,z,(w,h*.61,d),stone,parent)
    sphere("Musgo",x-.09,h*.83,z+.05,(w*.82,h*.24,d*.88),leaf[3],parent)

def tree(x,z,h,parent):
    cone("Tronco",x,h*.325,z,.32,.095,h*.67,bark,parent,9)
    for dx,dz,level in [(-.66,.21,.68),(.66,.32,.70),(.10,-.73,.72)]:
        start=Vector((x,-z,h*.39))
        end=Vector((x+dx,-z-dz,h*level))
        center=(start+end)*.5
        branch=cone("Galho",center.x,center.z,-center.y,.125,.038,(end-start).length,bark,parent)
        branch.rotation_euler=(end-start).to_track_quat('Z','Y').to_euler()
    for i,(dx,dz,level,scale) in enumerate([
        (-.52,.06,.64,.27),(.55,.10,.68,.26),(.09,-.52,.70,.25),
        (-.18,.29,.83,.29),(.33,-.19,.89,.28),(.0,.07,.99,.23)
    ]):
        crown=sphere("Copa arredondada",x+dx*h*.41,h*level,z+dz*h*.40,
                     (h*scale,h*scale*.83,h*scale*.91),leaf[min(3,i//2)],parent,2)
        for face in crown.data.polygons:
            face.use_smooth=True
    for i in range(3):
        angle=i*math.tau/3
        root=sphere("Raiz",x+math.cos(angle)*.20,.08,z+math.sin(angle)*.20,(.33,.105,.13),bark,parent)
        root.rotation_euler.z=-angle

for i,(x,z) in enumerate([(-8,3),(7,2),(-5,-8),(5,-9),(9,-4),(-9,-5),(2,10),(-6,8),(10,8)]):
    tree(x,z,5.8 if i==2 else 4.6+i%3*.55,world)
for i in range(30):
    angle=i*math.tau/30
    distance=15.8+(i%3)*1.55
    tree(math.cos(angle)*distance,math.sin(angle)*distance,rng.uniform(3.2,5.1),world)

# Colinas e árvores externas completam o horizonte.
for i in range(13):
    angle=i*math.tau/13
    x,z=math.cos(angle)*23,math.sin(angle)*23
    hill=sphere("Colina",x,-.22,z,(8.5,4.4+(i%3)*.9,7.7),grass[1+i%2],world,2)
    for face in hill.data.polygons:
        face.use_smooth=True

def ferns(x,z,scale,parent):
    coords=[]
    faces=[]
    for i in range(6):
        angle=i*math.tau/6
        dx,dz=math.cos(angle),math.sin(angle)
        start=len(coords)
        coords.extend([(x,.015,z),(x+scale*(dx*.54-dz*.20),scale*.43,z+scale*(dz*.54+dx*.20)),
                       (x+scale*dx,scale*.36,z+scale*dz),
                       (x+scale*(dx*.54+dz*.20),scale*.43,z+scale*(dz*.54-dx*.20))])
        faces.extend([(start,start+2,start+1),(start,start+3,start+2)])
    mesh("Folhas largas",coords,faces,leaf[2],parent)

for i in range(94):
    x,z=rng.uniform(-13.8,13.8),rng.uniform(-13.8,13.8)
    if math.hypot((x-4.15)/3.15,(z-3.05)/2.35)<1 or abs(z+x*.8)<1.1:
        continue
    if min(math.hypot(x-px,z-pz) for px,pz in [(-5,2),(5,-4),(2,4),(0,1)])<1.5:
        continue
    if i%3==0:
        sphere("Arbusto baixo",x,.20,z,(.46,.29,.35),leaf[1],world,2)
    else:
        ferns(x,z,rng.uniform(.25,.65),world)
for x,z in [(-3.7,-1.2),(-2.4,1.8),(1.4,-2.6),(6.35,4.35),(7.30,3.85),(2.2,5.2)]:
    ferns(x,z,.74,world)

for x,z,w,h,d in [(5.8,13.4,1.7,2.0,1.2),(8.6,14,2.4,3,1.6),(11.6,13.5,2.1,2.45,1.3),
                   (-8.5,-3.4,.65,.55,.5),(-4.2,-4.7,.4,.30,.34),(7.8,-5.9,.52,.5,.49)]:
    rock(x,z,w,h,d,world)

disc("Barro",4.15,.023,3.05,2.71,1.88,shore,pond,.09)
disc("Água rasa",4.15,.028,3.05,2.27,1.57,shallows,pond,.065)
disc("Água",4.23,.034,3.01,1.94,1.25,water,pond,.065)
for i in range(11):
    angle=i*2.399
    x=4.15+math.cos(angle)*2.44
    z=3.05+math.sin(angle)*1.71
    if i%3==0:
        rock(x,z,.29,.28,.25,pond)
    else:
        for j in range(3):
            reed=cone("Junco",x+(j-1)*.075,.21,z,.036,0,.44+j*.09,leaf[1+j%3],pond,5)
            reed.rotation_euler.y=(j-1)*.25
for i in range(6):
    x=3.30+i*.26
    z=3.63+.21*math.sin(i*1.18)
    disc("Folha flutuante",x,.05,z,.15,.115,leaf[3],pond)
    if i%2==0:
        sphere("Flor d'água",x,.10,z,(.062,.047,.062),petal,pond)
# Broad, raised leaf with a small notch on the water-facing edge.
pad_x,pad_z=2.65,3.42
pad_angles=[.27+i*(math.tau-.54)/36 for i in range(37)]
pad_outline=[(pad_x+.49*math.cos(a),.071,pad_z+.39*math.sin(a)) for a in pad_angles]
pad_coords=[(pad_x+.18,.071,pad_z),*pad_outline]
mesh("Vitória-régia",pad_coords,
     [(0,i+1,i) for i in range(1,len(pad_coords)-1)],pad_green,pond)
rim_coords=[coord for x,_,z in pad_outline for coord in [(x,.071,z),(x,.109,z)]]
mesh("Borda levantada da folha",rim_coords,
     [(i,i+2,i+3,i+1) for i in range(0,len(rim_coords)-2,2)],pad_edge,pond)
for delta in (-.16,.12):
    disc("Nervura da folha",pad_x-.13,.073,pad_z+delta,.225,.012,pad_edge,pond)
for i in range(7):
    x=4.13+math.sin(i*2.4)*1.45
    z=3.05+math.cos(i*2.4)*.74
    disc("Reflexo",x,.041,z,.18+i%3*.047,.022,ripple,ripples)

for cx,cz in [(-4.2,1.4),(-3.5,-3.2),(1.45,-1.35),(3,-3.4),(6,-3.4),(1.8,4.8),(-7.5,3.8)]:
    for i in range(5):
        x=cx+rng.uniform(-.37,.37)
        z=cz+rng.uniform(-.33,.33)
        h=rng.uniform(.15,.27)
        cone("Haste",x,h*.48,z,.018,.011,h,leaf[2],world,5)
        sphere("Pétala",x,h,z,(.060,.035,.060),petal if i%2 else lilac,world)

cube("Canteiro de terra",0,.10,0,(1.53,.20,1.28),soil,garden)
for side in (-1,1):
    cube("Borda",0,.15,side*.67,(1.72,.24,.10),wood,garden)
    cube("Borda",side*.80,.15,0,(.10,.24,1.38),wood,garden)
for x in (-.46,0,.46):
    sphere("Folhas",x,.30,0,(.27,.25,.38),leaf[2],garden,2)
    for z in (-.16,.18):
        sphere("Frutas",x-.07,.49,z,(.089,.090,.089),fruit,garden_fruit,2)

for side in (-1,1):
    cube("Parede de madeira",side*.70,.57,0,(.35,1.14,1.33),wood,den)
    panel=cube("Telhado",side*.44,1.33,0,(1.05,.16,1.83),roof,den)
    panel.rotation_euler.y=side*.36
    rock(side*.74,0,.28,1.12,.71,shelter)
cube("Soleira",0,.055,-.72,(1.12,.11,.34),bark,den)
sphere("Teto de rocha",0,1.25,0,(1.07,.37,.91),stone_light,shelter)
sphere("Tapete de musgo",-.13,1.53,.04,(.72,.17,.62),leaf[3],shelter)
sphere("Semente",0,.07,0,(.093,.091,.086),seed,seed_model,2)

def smooth_sphere(name,x,y,z,dimensions,mat,parent):
    obj=sphere(name,x,y,z,dimensions,mat,parent,2)
    for face in obj.data.polygons:
        face.use_smooth=True
    return obj

def frog_part(name, x, y, z, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=(x,-z,y))
    obj=add(bpy.context.object,name,mat,frog_model)
    width,height,depth=size
    obj.scale=(width,depth,height)
    for face in obj.data.polygons:
        face.use_smooth=True
    return obj

frog_model.scale=(.57,)*3
frog_part("Corpo do sapo",0,.177,-.048,(.208,.181,.177),frog_green)
frog_part("Barriga do sapo",0,.150,.044,(.158,.135,.105),frog_light)
frog_part("Cabeça do sapo",0,.301,.090,(.287,.135,.199),frog_green)
for side in (-1,1):
    frog_part("Coxa do sapo",side*.208,.116,-.112,(.111,.107,.143),frog_green)
    arm=frog_part("Braço do sapo",side*.150,.112,.117,(.053,.101,.057),frog_green)
    arm.rotation_euler.y=side*.15
    frog_part("Pata traseira do sapo",side*.245,.031,-.054,(.104,.031,.091),frog_green)
    for toe in (-1,0,1):
        frog_part("Dedo do sapo",side*.153+toe*.037,.026,.178-.014*abs(toe),
                  (.029,.026,.051),frog_green)
    frog_part("Pálpebra do sapo",side*.168,.400,.145,(.107,.105,.096),frog_green)
    frog_part("Branco do olho",side*.168,.412,.200,(.084,.083,.066),frog_eyes)
    frog_part("Pupila do sapo",side*.168,.413,.250,(.057,.059,.032),black)
    frog_part("Reflexo do sapo",side*.168-.017,.435,.276,(.016,.016,.009),frog_eyes)
    frog_part("Narina do sapo",side*.047,.325,.283,(.008,.007,.006),frog_lip)

# Follow the surface of the head so the smile reads as one continuous curve.
mouth=[]
for i in range(29):
    x=(i-14)*.016
    y=.263+.025*(x/.224)**2
    for edge in (-.005,.005):
        lip_y=y+edge
        z=.090+.199*math.sqrt(1-(x/.287)**2-((lip_y-.301)/.135)**2)+.003
        mouth.append((x,lip_y,z))
mesh("Sorriso",mouth,[(i,i+2,i+3,i+1) for i in range(0,len(mouth)-2,2)],frog_lip,frog_model)

smooth_sphere("Corpo do pássaro",0,0,0,(.118,.12,.235),bird_blue,bird_model)
smooth_sphere("Cabeça do pássaro",0,.04,.143,(.097,.098,.115),bird_blue,bird_model)
smooth_sphere("Peito do pássaro",0,-.045,.105,(.099,.087,.144),belly,bird_model)
smooth_sphere("Bico",0,.036,.248,(.044,.030,.070),seed,bird_model)
for side,label in [(-1,'AsaEsq'),(1,'AsaDir')]:
    wing=smooth_sphere(label,side*.17,0,-.065,(.193,.042,.112),bird_wing,bird_model)
    wing.rotation_euler.z=side*.28
    smooth_sphere("Olho do pássaro",side*.074,.064,.183,(.027,.026,.025),black,bird_model)

smooth_sphere("Corpo do peixe",0,0,0,(.067,.055,.156),fish_orange,fish_model)
smooth_sphere("Faixa do peixe",0,.023,.015,(.065,.043,.055),belly,fish_model)
mesh("Nadadeira caudal",[(-.078,.055,-.24),(.078,.055,-.24),(0,.005,-.13),
                       (-.078,-.035,-.24),(.078,-.035,-.24)],
     [(0,1,2),(3,2,4),(0,2,3),(1,4,2)],fish_orange,fish_model)
for side in (-1,1):
    smooth_sphere("Olho do peixe",side*.046,.024,.108,(.019,.018,.020),black,fish_model)

# Merge same-material props within each group to keep browser draw calls small.
def batch(parent):
    groups={}
    for obj in parent.children:
        if obj.type=="MESH":
            groups.setdefault(obj.data.materials[0],[]).append(obj)
    for material,objects in groups.items():
        if len(objects)<2:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        objects[0].name=material.name

for obj in (world,pond,ripples,garden,garden_fruit,den,shelter,seed_model):
    batch(obj)

# Only the generated collection is exported, including template pivots.
bpy.ops.object.select_all(action='DESELECT')
for obj in collection.objects:
    obj.select_set(True)
output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True)
if "--" in sys.argv and len(sys.argv[sys.argv.index("--")+1:])>1:
    blend_path=sys.argv[sys.argv.index("--")+2]
    garden.location = garden_fruit.location = (-5,-2,0)
    shelter.location = (5,4,0)
    # Display a few animals in the editable scene as well.
    frog_model.location=(2.65,-3.42,.071)
    bird_model.location=(1.7,1.8,3.8)
    fish_model.location=(3.6,-3.25,.06)
    for obj in (den,seed_model):
        obj.hide_set(True)
        for child in obj.children_recursive:
            child.hide_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_location=(0,0,0)
                space.region_3d.view_distance=22
                space.region_3d.view_rotation=Vector((6,-9,7)).to_track_quat('Z','Y')
                space.shading.color_type='MATERIAL'
                space.overlay.show_floor=False
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
