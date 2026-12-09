"""Desktop GLES replay of the Android scene shaders and vertex data (no Android HUD)."""
import os, re, ast, ctypes as C, numpy as np
from pathlib import Path
from PIL import Image
os.environ.setdefault('EGL_PLATFORM','surfaceless')
I,U,F,V=C.c_int,C.c_uint,C.c_float,C.c_void_p
def call(lib,name,ret,*params):
    f=getattr(lib,name);f.restype=ret;f.argtypes=params;return f
e=C.CDLL('libEGL.so.1')
try:g=C.CDLL('libGLESv2.so.2')
except OSError:g=C.CDLL('libGL.so.1')
def E(n,r,*p):return call(e,'egl'+n,r,*p)
def G(n,r,*p):return call(g,'gl'+n,r,*p)
def ints(*n):return (I*len(n))(*n)
display=E('GetDisplay',V,V)(None)
assert E('Initialize',U,V,V,V)(display,None,None)
assert E('BindAPI',U,U)(0x30A0)
config=V();num=I()
assert E('ChooseConfig',U,V,V,V,I,V)(display,ints(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,int(os.environ.get("VALE_DEPTH_BITS","24")),0x3038),C.byref(config),1,C.byref(num)) and num.value
w,h=1120,630
surface=E('CreatePbufferSurface',V,V,V,V)(display,config,ints(0x3057,w,0x3056,h,0x3038))
context=E('CreateContext',V,V,V,V,V)(display,config,None,ints(0x3098,2,0x3038))
assert E('MakeCurrent',U,V,V,V,V)(display,surface,surface,context)
src=Path('src/dev/valepaz/game')
def source(file,name):
    s=(src/file).read_text()
    x=re.search(r'\b'+name+r'\s*=\s*((?:"(?:\\.|[^"\\])*"\s*\+?\s*)+);',s)
    assert x,name
    return ''.join(ast.literal_eval(k) for k in re.findall(r'"(?:\\.|[^"\\])*"',x[1])).encode()
def shader(kind, code):
    s=G('CreateShader',U,U)(kind);a=C.c_char_p(code)
    G('ShaderSource',None,U,I,V,V)(s,1,C.byref(a),None);G('CompileShader',None,U)(s)
    ok=I();G('GetShaderiv',None,U,U,V)(s,0x8B81,C.byref(ok))
    if not ok.value:
        msg=C.create_string_buffer(12000);G('GetShaderInfoLog',None,U,I,V,V)(s,len(msg),None,msg);raise RuntimeError(msg.value)
    return s
def program(file,v,f,prefix=b'',vertex_prefix=b''):
    a=shader(0x8B31,vertex_prefix+source(file,v));b=shader(0x8B30,prefix+source(file,f))
    p=G('CreateProgram',U)()
    G('AttachShader',None,U,U)(p,a);G('AttachShader',None,U,U)(p,b);G('LinkProgram',None,U)(p)
    ok=I();G('GetProgramiv',None,U,U,V)(p,0x8B82,C.byref(ok))
    if not ok.value:
        msg=C.create_string_buffer(12000);G('GetProgramInfoLog',None,U,I,V,V)(p,len(msg),None,msg);raise RuntimeError(msg.value)
    return p
world_fallback=program('Valley.java','WORLD_V','WORLD_F');world=program('Valley.java','WORLD_V','WORLD_F',source('Valley.java','RELIEF_PREFIX'),source('Valley.java','RELIEF_VERTEX_PREFIX'));shadow=program('Valley.java','SHADOW_V','SHADOW_F')
tone=program('Valley.java','SKY_V','TONE_F');sky=program('Valley.java','SKY_V','SKY_F');rainprog=program('Valley.java','SKY_V','RAIN_F');water=program('Water.java','VERTEX','FRAGMENT')
use=G('UseProgram',None,U);vp=G('Viewport',None,I,I,I,I);draw=G('DrawArrays',None,U,I,I)
enable=G('Enable',None,U);disable=G('Disable',None,U)
bindbuf=G('BindBuffer',None,U,U)
def uniform(p,n):return G('GetUniformLocation',I,U,C.c_char_p)(p,n.encode())
def si(p,n,v):G('Uniform1i',None,I,I)(uniform(p,n),v)
def s(p,n,*v):G('Uniform'+str(len(v))+'f',None,I,*([F]*len(v)))(uniform(p,n),*v)
def mat(p,n,m):
    m=np.ascontiguousarray(m.T,dtype=np.float32)
    G('UniformMatrix4fv',None,I,I,C.c_ubyte,V)(uniform(p,n),1,0,m.ctypes.data)
def generated(n):
    obj=U();G('Gen'+n,None,I,V)(1,C.byref(obj));return obj.value
def buf(a):
    o=generated('Buffers');bindbuf(0x8892,o)
    G('BufferData',None,U,C.c_ssize_t,V,U)(0x8892,a.nbytes,a.ctypes.data,0x88E4);return o
def attrib(p,n,sz,stride,offset=0):
    i=G('GetAttribLocation',I,U,C.c_char_p)(p,n.encode())
    if i!=-1:
        G('EnableVertexAttribArray',None,U)(i)
        G('VertexAttribPointer',None,U,I,U,C.c_ubyte,I,V)(i,sz,0x1406,0,stride,offset)
    return i
def clearattrib(*x):
    for i in x:
        if i>=0:G('DisableVertexAttribArray',None,U)(i)
clear=G('Clear',None,U);cc=G('ClearColor',None,F,F,F,F)
active=G('ActiveTexture',None,U);bindtex=G('BindTexture',None,U,U)
def tex(n,pix,height=None,linear=False):
    o=generated('Textures');bindtex(0x0DE1,o)
    f=G('TexParameteri',None,U,U,I)
    for param,val in [(0x2800,0x2601 if pix is not None or linear else 0x2600),(0x2801,0x2703 if pix is not None else (0x2601 if linear else 0x2600)),(0x2802,0x2901 if pix is not None else 0x812F),(0x2803,0x2901 if pix is not None else 0x812F)]:
        f(0x0DE1,param,val)
    G('TexImage2D',None,U,I,I,I,I,I,U,U,V)(0x0DE1,0,0x1908,n,height or n,0,0x1908,0x1401,None if pix is None else pix.ctypes.data)
    if pix is not None:G('GenerateMipmap',None,U)(0x0DE1)
    return o
def normalize(a):return a/np.linalg.norm(a)
def look(eye,focus,up=[0,1,0]):
    f=normalize(np.array(focus)-np.array(eye));r=normalize(np.cross(f,up));u=np.cross(r,f)
    m=np.eye(4);m[:3,:3]=[r,u,-f];m[:3,3]=-m[:3,:3]@eye
    return m,f,r,u
meshes=[np.fromfile('build/host/mesh%d.bin'%i,dtype='<f4').reshape(-1,7) for i in range(5)]
objs=[buf(m) for m in meshes]
chunks=[np.loadtxt('build/host/chunks%d.csv'%i,delimiter=',',ndmin=2) for i in range(5)]
def draw_chunks(i,matrix,cull,eye,lod=True):
    if not cull and (i!=3 or not lod):draw(4,0,len(meshes[i]));return len(meshes[i])
    planes=np.array([matrix[3]+sign*matrix[j] for j in range(3) for sign in (1,-1)])
    count=0
    for first,n,*box in chunks[i]:
        positive=np.where(planes[:,:3]>=0,box[3:],box[:3]);keep=np.all((planes[:,:3]*positive).sum(axis=1)+planes[:,3]>=0)
        dx=max(0,box[0]-eye[0],eye[0]-box[3]);dz=max(0,box[2]-eye[2],eye[2]-box[5]);near=(i!=3 or not lod or dx*dx+dz*dz<=32**2)
        if (keep or not cull) and near:draw(4,int(first),int(n));count+=int(n)
    return count

vsky=buf(np.array([-1,-1,1,-1,-1,1,1,1],dtype=np.float32));vwater=buf(np.array([-19,0,6,39,0,6,-19,0,-32,39,0,-32],dtype=np.float32))
pix=np.fromfile('build/host/detail.rgba',dtype=np.uint8).reshape(512,512,4)
detail=tex(512,pix);objecttex=tex(512,np.fromfile("build/host/object.rgba",dtype=np.uint8).reshape(512,512,4));G("TexParameteri",None,U,U,I)(0x0DE1,0x2801,0x2601);G("TexParameteri",None,U,U,I)(0x0DE1,0x2802,0x812F);G("TexParameteri",None,U,U,I)(0x0DE1,0x2803,0x812F);normaltex=tex(512,np.fromfile("build/host/normal.rgba",dtype=np.uint8).reshape(512,512,4));G("TexParameteri",None,U,U,I)(0x0DE1,0x2801,0x2601);G("TexParameteri",None,U,U,I)(0x0DE1,0x2802,0x812F);G("TexParameteri",None,U,U,I)(0x0DE1,0x2803,0x812F);maptex=tex(2048,None)
conifertex=tex(512,np.fromfile('build/host/conifers.rgba',dtype=np.uint8).reshape(512,512,4),linear=True)
fb=generated('Framebuffers');rb=generated('Renderbuffers');bf=G('BindFramebuffer',None,U,U)
G('BindRenderbuffer',None,U,U)(0x8D41,rb);G('RenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,2048,2048)
bf(0x8D40,fb)
G('FramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,maptex,0)
G('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,rb)
assert G('CheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
rw,rh=w//2,h//2
reftex=tex(rw,None,rh,True);rfb=generated('Framebuffers');rrb=generated('Renderbuffers')
G('BindRenderbuffer',None,U,U)(0x8D41,rrb);G('RenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,rw,rh)
bf(0x8D40,rfb);G('FramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,reftex,0);G('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,rrb)
assert G('CheckFramebufferStatus',U,U)(0x8D40)==0x8CD5
bf(0x8D40,0)
# Match the Android half-float target and verify framebuffer completeness.
hdrtex=generated('Textures');bindtex(0x0DE1,hdrtex)
for param,val in [(0x2800,0x2600),(0x2801,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:
    G('TexParameteri',None,U,U,I)(0x0DE1,param,val)
G('TexImage2D',None,U,I,I,I,I,I,U,U,V)(0x0DE1,0,0x1908,w,h,0,0x1908,0x8D61,None)
hdrfb=generated('Framebuffers');hdrrb=generated('Renderbuffers')
G('BindRenderbuffer',None,U,U)(0x8D41,hdrrb);G('RenderbufferStorage',None,U,U,I,I)(0x8D41,0x81A5,w,h)
bf(0x8D40,hdrfb);G('FramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,hdrtex,0);G('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,hdrrb)
hdr_status=G('CheckFramebufferStatus',U,U)(0x8D40);hdr_error=G('GetError',U)()
hdr_ready=hdr_status==0x8CD5 and hdr_error==0
# Try the same depth texture path as Android; retain the renderbuffer if unsupported.
ao_ready=False;hdrdepth=0
if hdr_ready:
    hdrdepth=generated('Textures');bindtex(0x0DE1,hdrdepth)
    for param,val in [(0x2800,0x2600),(0x2801,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:G('TexParameteri',None,U,U,I)(0x0DE1,param,val)
    G('TexImage2D',None,U,I,I,I,I,I,U,U,V)(0x0DE1,0,0x1902,w,h,0,0x1902,0x1403,None)
    G('FramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8D00,0x0DE1,hdrdepth,0)
    ao_status=G('CheckFramebufferStatus',U,U)(0x8D40);ao_error=G('GetError',U)()
    ao_ready=ao_status==0x8CD5 and ao_error==0
    if not ao_ready:G('FramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,hdrrb)
    print('AO depth texture',ao_ready,hex(ao_status),hex(ao_error))
bf(0x8D40,0)
print('HDR half-float framebuffer',hdr_ready,hex(hdr_status),hex(hdr_error))
climates=np.loadtxt('build/host/climate.csv',delimiter=',')
from pathlib import Path
specular_path=Path('build/host/specular.rgba')
speculartex=tex(128,np.fromfile(specular_path,dtype=np.uint8).reshape(128,128,4),linear=True) if specular_path.is_file() else 0
if speculartex:
    G("TexParameteri",None,U,U,I)(0x0DE1,0x2801,0x2601)
    G("TexParameteri",None,U,U,I)(0x0DE1,0x2802,0x812F)
    G("TexParameteri",None,U,U,I)(0x0DE1,0x2803,0x812F)
irradiance_path=Path('build/host/irradiance.bin')
irradiance=np.fromfile(irradiance_path,dtype='>f4').reshape(2,6,3) if irradiance_path.is_file() else None
def frame(eye,yaw,pitch,t,cast,mode=2,wind_override=None,reflection=True,cull=True,lod=True,relief=True,fauna=None,hdr=True,ao=True):
    hdr=hdr and hdr_ready
    world=globals()["world"] if relief else world_fallback
    sunx,suny,sunz,day,rain,wind=climates[mode]
    def env(p):
        s(p,'sunDir',sunx,suny,sunz);s(p,'daylight',day);s(p,'rain',rain);s(p,'wind',wind)
    tan=np.tan(np.radians(57/2));near,far=.22,360
    projection=np.zeros((4,4));projection[0,0]=h/w/tan;projection[1,1]=1/tan
    projection[2,2]=(far+near)/(near-far);projection[2,3]=2*far*near/(near-far);projection[3,2]=-1
    f=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)])
    view,f,right,up=look(np.array(eye),np.array(eye)+f);cam=projection@view
    # Same sun-following orthographic shadow pass as the Android renderer.
    center=np.array([np.floor(eye[0]/8+.5)*8,0,np.floor(eye[2]/8+.5)*8]);sun=np.array([sunx,suny,sunz]);lm=np.diag([1/64,1/64,-2/258,1.]);lm[2,3]=-262/258
    lm=lm@look(center+130*sun,center,[0,0,1] if abs(suny)>.95 else [0,1,0])[0]
    near_lm=np.diag([64/18,64/18,1.,1.])@lm
    if suny>=.08 and rain<=.97 and cast:
        bf(0x8D40,fb);vp(0,0,2048,2048);cc(1,1,1,1);enable(0x0B71);clear(0x4100);use(shadow);active(0x84C5);bindtex(0x0DE1,conifertex);si(shadow,'coniferAtlas',5);active(0x84C0);mat(shadow,'light',lm);s(shadow,'clock',t);s(shadow,'wind',wind if wind_override is None else wind_override)
        enable(0x8037);G('PolygonOffset',None,F,F)(1.5,3)
        for cascade,matrix in enumerate([lm,near_lm]):
            vp(cascade*1024,0,1024,2048);mat(shadow,'light',matrix)
            for i,(o,m) in enumerate(zip(objs[:4],meshes[:4])):
                bindbuf(0x8892,o);a=attrib(shadow,'pos',3,28);b=attrib(shadow,'flex',1,28,24);col=attrib(shadow,'rgb',3,28,12);draw_chunks(i,matrix,cull,eye,lod);clearattrib(a,b,col)
        disable(0x8037)
    else:cast=0
    fauna_obj=buf(fauna) if fauna is not None else None
    def scene(reflected):
        mirror=np.diag([1,-1,1,1]);flip=np.array([1,-1,1]) if reflected else np.ones(3)
        clear(0x4100);disable(0x0B71);use(sky);bindbuf(0x8892,vsky);a=attrib(sky,'pos',2,0)
        s(sky,'look',*(f*flip));s(sky,'side',*right);s(sky,'up',*(up*flip));s(sky,'scale',.543*w/h,.543);s(sky,'time',t);env(sky);draw(5,0,4);clearattrib(a)
        enable(0x0B71);use(world);mat(world,'vp',cam@mirror if reflected else cam);mat(world,'light',lm);mat(world,'lightNear',near_lm)
        s(world,'eye',*(np.array(eye)*flip));s(world,'shadowEnabled',cast);s(world,'clipWater',float(reflected));s(world,'hdrOutput',float(hdr and not reflected));env(world);s(world,'hasIrradiance',float(irradiance is not None));
        if irradiance is not None:
            for name,value in zip(('PX','NX','PY','NY','PZ','NZ'),irradiance[0]*(1-rain)+irradiance[1]*rain):s(world,'irradiance'+name,*value)
        s(world,'clock',t);s(world,'wind',wind if wind_override is None else wind_override)
        active(0x84C0);bindtex(0x0DE1,detail);si(world,'detail',0);active(0x84C3);bindtex(0x0DE1,objecttex);si(world,'objectAtlas',3);active(0x84C4);bindtex(0x0DE1,normaltex);si(world,'normalAtlas',4);active(0x84C5);bindtex(0x0DE1,conifertex);si(world,'coniferAtlas',5);active(0x84C6);bindtex(0x0DE1,speculartex);si(world,'specularAtlas',6);s(world,'hasSpecular',float(speculartex!=0))
        active(0x84C1);bindtex(0x0DE1,maptex);si(world,'shadow',1)
        for i,(o,m) in enumerate(zip(objs,meshes)):
            bindbuf(0x8892,o);a=attrib(world,'pos',3,28);b=attrib(world,'rgb',3,28,12)
            flex=attrib(world,'flex',1,28,24);s(world,'material',1 if i==3 else i);draw_chunks(i,cam@mirror if reflected else cam,cull,eye,lod);clearattrib(a,b,flex)
        if fauna_obj is not None:
            bindbuf(0x8892,fauna_obj);a=attrib(world,'pos',3,28);b=attrib(world,'rgb',3,28,12);flex=attrib(world,'flex',1,28,24);s(world,'material',3);draw(4,0,len(fauna));clearattrib(a,b,flex)
    if reflection:
        bf(0x8D40,rfb);vp(0,0,rw,rh);scene(True)
    bf(0x8D40,hdrfb if hdr else 0);vp(0,0,w,h);scene(False)
    active(0x84C0);use(water);bindbuf(0x8892,vwater);a=attrib(water,'aPosition',3,0)
    active(0x84C2);bindtex(0x0DE1,reftex);si(water,'reflection',2);s(water,'reflectionEnabled',float(reflection));active(0x84C0);mat(water,'uViewProjection',cam);s(water,'uEye',*eye);s(water,'uTime',t);env(water);enable(0x0BE2);G('BlendFunc',None,U,U)(0x0302,0x0303);G('DepthMask',None,C.c_ubyte)(0);draw(5,0,4);G('DepthMask',None,C.c_ubyte)(1);disable(0x0BE2);clearattrib(a)
    if rain>.02 and not(abs(eye[0]+29)<3.75 and abs(eye[2]-2)<2.85):
        disable(0x0B71);enable(0x0BE2);G('DepthMask',None,C.c_ubyte)(0);use(rainprog);bindbuf(0x8892,vsky);a=attrib(rainprog,'pos',2,0);s(rainprog,'time',t);s(rainprog,'rain',rain);s(rainprog,'wind',wind);s(rainprog,'aspect',w/h);s(rainprog,'daylight',day);draw(5,0,4);clearattrib(a);disable(0x0BE2);G('DepthMask',None,C.c_ubyte)(1);enable(0x0B71)
    if hdr:
        bf(0x8D40,0);vp(0,0,w,h);disable(0x0B71);disable(0x0BE2);G('DepthMask',None,C.c_ubyte)(0)
        use(tone);active(0x84C0);bindtex(0x0DE1,hdrtex);si(tone,'scene',0);active(0x84C1);bindtex(0x0DE1,hdrdepth if ao_ready else hdrtex);si(tone,'sceneDepth',1);s(tone,'aoEnabled',float(ao and ao_ready));s(tone,'texel',1/w,1/h);s(tone,'projectionScale',tan*w/h,tan);active(0x84C0);bindbuf(0x8892,vsky);a=attrib(tone,'pos',2,0);draw(5,0,4);clearattrib(a)
        G('DepthMask',None,C.c_ubyte)(1);enable(0x0B71)
    a=np.empty((h,w,4),dtype=np.uint8);G('ReadPixels',None,I,I,I,I,U,U,V)(0,0,w,h,0x1908,0x1401,a.ctypes.data)
    assert G('GetError',U)()==0
    if fauna_obj is not None:G('DeleteBuffers',None,I,C.POINTER(U))(1,(U*1)(fauna_obj))
    return a[::-1,:,:3].copy()
a=frame([-26,4.22,29],.24,-.105,1,1)
b=frame([-26,4.22,29],.24,-.105,1,0)
c=frame([-14,3.45,6],.76,-.04,1,1)
d=frame([-14,3.45,6],.76,-.04,5,1)
assert np.any(a!=b) and np.any(c!=d) and a.std()>12 and c.std()>12
print('PASS shaders GLES2 linked, FBO complete, shadows and animated scene change pixels:',np.count_nonzero(np.any(a!=b,axis=-1)),np.count_nonzero(np.any(c!=d,axis=-1)))
Image.fromarray(a).save('build/Vale-da-Bruma-Cabana.png')
Image.fromarray(c).save('build/Vale-da-Bruma-Lago.png')

inside=frame([-29.35,3.97,4.05],0.0,-.08,1,1)
assert inside.std()>10
Image.fromarray(inside).save("build/Vale-da-Bruma-Interior.png")

for name,mode in [('Meio-dia',1),('Entardecer',2),('Noite',3),('Chuva',4)]:
    f=frame([-26,4.22,29],.24,-.105,12,1,mode)
    l=frame([-14,3.45,6],.76,-.04,12,1,mode)
    Image.fromarray(f).save('build/Cabana-'+name+'.png');Image.fromarray(l).save('build/Lago-'+name+'.png')
    print(name,'mean RGB',f.mean(axis=(0,1)).round(1),'lake',l.mean().round(1))
noon=frame([-26,4.22,29],.24,-.105,12,1,1);night=frame([-26,4.22,29],.24,-.105,12,1,3);wet=frame([-26,4.22,29],.24,-.105,12,1,4)
assert night.mean()<noon.mean()*.7 and np.abs(wet.astype(float)-noon).mean()>6
still=frame([-26,4.22,29],.24,-.105,12,1,2,0);gust=frame([-26,4.22,29],.24,-.105,12,1,2,1)
assert np.count_nonzero(np.any(still!=gust,axis=-1))>1000
print('PASS noon/night/rain differ; wind changes pixels; all frames GL_NO_ERROR')

no_refl=frame([-14,3.45,6],.76,-.04,1,1,reflection=False)
with_refl=frame([-14,3.45,6],.76,-.04,1,1,reflection=True)
changed=np.count_nonzero(np.any(no_refl!=with_refl,axis=-1));assert changed>1000
Image.fromarray(no_refl).save('build/Lago-Sem-Reflexo.png');Image.fromarray(with_refl).save('build/Lago-Com-Reflexo.png')
print('PASS planar reflection toggle changes',changed,'pixels; no GL errors')

for eye,yaw,pitch in [([-14,3.45,6],.76,-.04),([-26,4.22,29],.24,-.105),([-41,17,39],.59,-.29),([-29.35,3.97,4.05],0,-.08)]:
    on=frame(eye,yaw,pitch,12,1,1,cull=True);off=frame(eye,yaw,pitch,12,1,1,cull=False)
    assert np.array_equal(on,off),(eye,np.count_nonzero(on!=off))
    tan=np.tan(np.radians(57/2));near,far=.22,360;pr=np.zeros((4,4));pr[0,0]=h/w/tan;pr[1,1]=1/tan;pr[2,2]=(far+near)/(near-far);pr[2,3]=2*far*near/(near-far);pr[3,2]=-1
    direction=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)]);matrix=pr@look(np.array(eye),np.array(eye)+direction)[0]
    # Count visible triangles without additional GL draw calls.
    planes=np.array([matrix[3]+sign*matrix[j] for j in range(3) for sign in (1,-1)])
    submitted=0
    full=0
    for i,group in enumerate(chunks):
        for first,n,*box in group:
            if np.all((planes[:,:3]*np.where(planes[:,:3]>=0,box[3:],box[:3])).sum(axis=1)+planes[:,3]>=0):
                full+=int(n);dx=max(0,box[0]-eye[0],eye[0]-box[3]);dz=max(0,box[2]-eye[2],eye[2]-box[5]);
                if i!=3 or dx*dx+dz*dz<=32**2:submitted+=int(n)
    print('PASS exact pixels with culling',eye,'main pass vertices',submitted,'of',sum(map(len,meshes)), 'without LOD',full)

close=frame([-32,3.5,27],-.54,.36,12,1,1)
Image.fromarray(close).save("build/Arvore-Detalhe.png")

for name,eye,yaw,pitch in [('Cabana',[-26,4.22,29],.24,-.105),('Lago',[-14,3.45,6],.76,-.04)]:
    enhanced=frame(eye,yaw,pitch,12,1,1);basic=frame(eye,yaw,pitch,12,1,1,relief=False);full=frame(eye,yaw,pitch,12,1,1,lod=False)
    changes=np.count_nonzero(np.any(enhanced!=basic,axis=-1));assert changes>1000
    print('PASS relief and GLES2 fallback',name,changes,'pixels; LOD differing pixels',np.count_nonzero(np.any(enhanced!=full,axis=-1)))
    Image.fromarray(basic).save('build/'+name+'-Sem-Relevo.png')
    Image.fromarray(full).save('build/'+name+'-Sem-LOD.png')

fall_eye=[-6,3.5,-19];fall_yaw=.785;fall_pitch=.055
fa=frame(fall_eye,fall_yaw,fall_pitch,12,1,1,wind_override=0);fb2=frame(fall_eye,fall_yaw,fall_pitch,12.7,1,1,wind_override=0)
Image.fromarray(fa).save('build/Cachoeira.png')
mask=(fa[:,:,2].astype(int)-fa[:,:,0]>12)&(fa[:,:,1]>125);mask[:h//4]=False
changed=np.count_nonzero(np.any(fa!=fb2,axis=-1)&mask);assert changed>100
print('PASS waterfall view animation, water-colored region:',changed,'changed pixels')
Image.fromarray(frame(fall_eye,fall_yaw,fall_pitch,12,1,4)).save('build/Cachoeira-Chuva.png')

# Wildlife render regression, identical world/camera with and without animals.
import csv
for name,k,t,x,y,z,yaw,pitch in csv.reader(open('build/host/fauna.csv')):
    verts=np.fromfile('build/host/'+name+k+'.bin',dtype='<f4').reshape(-1,7)
    eye=list(map(float,[x,y,z]));t,yaw,pitch=map(float,[t,yaw,pitch]);
    a=frame(eye,yaw,pitch,t,1,1,fauna=verts);b=frame(eye,yaw,pitch,t,1,1)
    diff=np.count_nonzero(np.any(a!=b,axis=-1));print('FAUNA',name,k,'vertices',len(verts),'changed pixels',diff)
    if k=='0':
        Image.fromarray(a).save('build/Fauna-'+name+'.png');Image.fromarray(b).save('build/Sem-Fauna-'+name+'.png')
    else:Image.fromarray(a).save('build/Fauna-'+name+'-Movimento.png')
    assert diff>10, (name,k,diff)

# Compare the same camera and lighting with imported and procedural resources.
bench_eye=[-16.8,2.65,3.8];bench_yaw=2.395;bench_pitch=-.23
imported=frame(bench_eye,bench_yaw,bench_pitch,12,1,1)
Image.fromarray(imported).save('build/Banco-Importado.png')
# Normal-only A/B, unchanged camera, geometry and weather.
real_normaltex=normaltex
flat=np.zeros((512,512,4),dtype=np.uint8);flat[:]=[128,128,255,255]
normaltex=tex(512,flat);G('TexParameteri',None,U,U,I)(0x0DE1,0x2801,0x2601)
flat_frame=frame(bench_eye,bench_yaw,bench_pitch,12,1,1)
Image.fromarray(flat_frame).save('build/Banco-Sem-Normal.png')
normal_changed=np.count_nonzero(np.any(imported!=flat_frame,axis=-1));assert normal_changed>100
print('PASS normal-only atlas toggle:',normal_changed,'changed pixels')
normaltex=real_normaltex
# Reverse UV coordinates of just the mapped bench without changing positions or material slots.
saved=meshes[2];saved_obj=objs[2];flipped=saved.copy();mask=flipped[:,3]<-3;flipped[mask,4]=1-flipped[mask,4];meshes[2]=flipped;objs[2]=buf(flipped)
flip_frame=frame(bench_eye,bench_yaw,bench_pitch,12,1,1)
flip_changed=np.count_nonzero(np.any(imported!=flip_frame,axis=-1));assert flip_changed>100
print('PASS UV-only V flip:',flip_changed,'changed pixels');meshes[2]=saved;objs[2]=saved_obj
# Render the same imported geometry with a neutral atlas to verify actual UV sampling.
real_objecttex=objecttex
neutral=np.full((512,512,4),128,dtype=np.uint8)
objecttex=tex(512,neutral);G('TexParameteri',None,U,U,I)(0x0DE1,0x2801,0x2601)
neutral_frame=frame(bench_eye,bench_yaw,bench_pitch,12,1,1)
Image.fromarray(neutral_frame).save('build/Banco-Neutro.png')
uv_changed=np.count_nonzero(np.any(imported!=neutral_frame,axis=-1));assert uv_changed>100
print('PASS same geometry UV atlas toggle:',uv_changed,'changed pixels')
objecttex=real_objecttex
original_path=Path('build/original')
if original_path.exists():
    for idx in (1,2):
        original=np.fromfile(original_path/f'mesh{idx}.bin',dtype='<f4').reshape(-1,7)
        meshes[idx]=original;objs[idx]=buf(original);chunks[idx]=np.loadtxt(original_path/f'chunks{idx}.csv',delimiter=',',ndmin=2)
    detail=tex(512,np.fromfile(original_path/'detail.rgba',dtype=np.uint8).reshape(512,512,4))
    before=frame(bench_eye,bench_yaw,bench_pitch,12,1,1)
    Image.fromarray(before).save('build/Banco-Procedural.png')
    changed=np.count_nonzero(np.any(imported!=before,axis=-1));assert changed>1000
    print('PASS imported vs original assets render',changed,'changed pixels')
