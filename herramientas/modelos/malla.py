# Superficie implícita -> malla con normales exactas. Las piezas se describen con elipsoides y conos redondeados.
import ctypes,numpy as np,os,subprocess,tempfile
from skimage.measure import marching_cubes
_so=os.path.join(tempfile.mkdtemp(),'sdf.so'); subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',os.path.join(os.path.dirname(os.path.abspath(__file__)),'sdf.c'),'-o',_so,'-lm'],check=True); L=ctypes.CDLL(_so); F=ctypes.POINTER(ctypes.c_float); I=ctypes.POINTER(ctypes.c_int)
f=lambda a:a.ctypes.data_as(F)
def Rm(r):
    x,y,z=r; cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
class Modelo:
    def __init__(s): s.P=[]
    def pon(s,t,R,c,S,par,op=0,k=.05,col='n',g='cuerpo',n='',lado=0):
        M=np.diag(1/np.asarray(S,float))@R.T; s.P.append(dict(t=t,op=op,k=k,m=np.hstack([M,-M.dot(np.asarray(c,float))[:,None]]).ravel(),p=par,sc=min(S),col=col,g=g,n=n,lado=lado))
    def elip(s,c,r,rot=(0,0,0),sim=0,**kw):
        for l in ([1,-1] if sim else [0]):
            e=l or 1; s.pon(0,Rm((rot[0],rot[1]*e,rot[2]*e)),(c[0]*e,c[1],c[2]),(1,1,1),list(r)+[0],lado=l,**kw)
    def cono(s,a,b,ra,rb,plano=(1,1),frente=(0,0,1),sim=0,**kw): # plano = escala a lo ancho y a lo profundo; frente = hacia dónde queda lo profundo
        for l in ([1,-1] if sim else [0]):
            e=l or 1; A,B,Fz=[np.array([v[0]*e,v[1],v[2]],float) for v in(a,b,frente)]; y=B-A; h=np.linalg.norm(y); y/=h; x=np.cross(y,Fz); x/=np.linalg.norm(x); z=np.cross(x,y)
            s.pon(1,np.stack([x,y,z],1),A,(plano[0],1,plano[1]),[h,ra,rb,0],lado=l,**kw)
    def arr(s): return np.array([[q['t'],q['op'],q['k'],q['sc'],*q['m'],*q['p']] for q in s.P],np.float32)
    def vol(s,lo,h,N): V=np.empty(tuple(N),np.float32); a=s.arr(); L.grid(f(a),len(a),f(lo),ctypes.c_float(h),N.ctypes.data_as(I),f(V)); return V
    def d(s,v): v=np.ascontiguousarray(v,np.float32); o=np.empty(len(v),np.float32); a=s.arr(); L.pts(f(a),len(a),f(v),len(v),f(o)); return o
    def cada(s,v): v=np.ascontiguousarray(v,np.float32); a=s.arr(); o=np.empty((len(v),len(a)),np.float32); L.cada(f(a),len(a),f(v),len(v),f(o)); return o
    def grad(s,v,e=.0015):
        g=np.stack([s.d(v+np.eye(3)[i]*e)-s.d(v-np.eye(3)[i]*e) for i in range(3)],1); return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    def malla(s,lo,hi,h,lado):
        lo,hi=np.array(lo,np.float32),np.array(hi,np.float32); N=np.ceil((hi-lo)/h).astype(np.int32)+1; V=s.vol(lo,h,N)
        v,t,_,_=marching_cubes(V,0.); v=v*h+lo; n0=len(t)
        import pymeshlab as ml # triángulos parejos: así dobla limpio y no salen astillas
        ms=ml.MeshSet(); ms.add_mesh(ml.Mesh(v.astype(np.float64),t.astype(np.int32))); ms.meshing_isotropic_explicit_remeshing(iterations=7,targetlen=ml.PureValue(lado),featuredeg=180,checksurfdist=False)
        v,t=ms.current_mesh().vertex_matrix().copy(),ms.current_mesh().face_matrix().astype(np.int64)
        for _ in range(4): v=v-s.d(v)[:,None]*s.grad(v)*.9
        n=s.grad(v); A=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
        if (A*n[t].mean(1)).sum()<0: t=t[:,[0,2,1]]
        q=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1); e=np.stack([np.linalg.norm(v[t[:,i]]-v[t[:,(i+1)%3]],axis=1) for i in range(3)],1); print(f'   calidad mínima {(2*3**.5*q/(e**2).sum(1)).min():.2f}, media {(2*3**.5*q/(e**2).sum(1)).mean():.2f}'); print(f'   {n0} -> {len(t)} triángulos, {len(v)} puntos, lejos de la superficie {abs(s.d(v)).max():.4f}'); return v,t.astype(np.uint32),n
    def ao(s,v,n,pasos=(.02,.05,.1,.17),q=1.):
        o=np.zeros(len(v))
        for i,h in enumerate(pasos): o+=np.clip(h-s.d(v+n*h),0,None)/h*[.35,.3,.2,.15][i]
        return np.clip(1-q*o,0,1)

class Junta(Modelo): # combina dos campos: por ejemplo, la mandíbula menos el hocico
    def __init__(s,a,b,fn): s.a,s.b,s.fn=a,b,fn
    def vol(s,lo,h,N): return s.fn(s.a.vol(lo,h,N),s.b.vol(lo,h,N))
    def d(s,v): return s.fn(s.a.d(v),s.b.d(v))
