# Gallina: cuerpo continuo, ala y pata; colores por distancia, filas de plumas, huesos y pesos. Lo usa ligero.py
import numpy as np
from malla import Modelo,Junta
HC=np.array([0,1.80,.42]); h=lambda x,y,z:(x,y+1.80,z+.42)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
AZ=.44; EJ=np.array([np.sin(AZ),.02,np.cos(AZ)]); EJ/=np.linalg.norm(EJ); OJ=np.array(h(.146,.052,.212)); RO,KY=.099,1.16      # ojo: eje, centro, radio, alto
HOM=np.array([.535,1.085,.250])                                                                                                # hombro del ala
CAD=np.array([.185,.52,.045]); TOB=np.array([.185,.300,-.075]); PIE=np.array([.185,.055,.045])                                  # cadera, tobillo (el que parece rodilla al revés) y pie
def cabeza(m):
    e=dict(g='cab'); q=dict(sim=1,g='cab')
    m.elip(h(0,.010,-.010),(.272,.268,.282),k=.08,**e); m.elip(h(.128,-.082,.085),(.152,.138,.150),k=.06,**q)                    # cráneo y cachetes esponjados
    m.elip(OJ-EJ*.030,(.128,.128*KY,.128),k=.05,**q)                                                                             # bulto del párpado
    return m
def pico(m):
    r=dict(g='pico',col='b'); m.cono(h(0,-.082,.200),h(0,-.080,.315),.090,.070,(1.06,.84),(0,1,0),k=.014,**r); m.cono(h(0,-.078,.305),h(0,-.128,.462),.069,.013,(1.,1.),(0,1,0),k=.05,**r)
    m.elip(h(.036,-.046,.322),(.012,.010,.024),(.30,.35,.35),sim=1,op=1,k=.008,col='o',g='pico'); return m
def cresta(m):
    r=dict(g='cre',col='r'); A=[(.222,.135),(.150,.230),(.040,.282),(-.080,.276),(-.185,.206),(-.258,.100)]
    for (z0,y0),(z1,y1),r0,r1 in zip(A[:-1],A[1:],(.046,.064,.074,.072,.060),(.064,.074,.072,.060,.040)): m.cono(h(0,y0,z0),h(0,y1,z1),r0,r1,(.78,1.),(1,0,0),k=.03,**r)
    for z,y,a,l,w in[(.188,.205,.66,.085,.064),(.088,.275,.32,.112,.074),(-.030,.300,.0,.122,.080),(-.145,.258,-.34,.116,.073),(-.232,.165,-.74,.092,.058)]: m.cono(h(0,y,z),h(0,y+l*np.cos(a),z+l*np.sin(a)),w*1.08,w*.62,(.76,1.),(1,0,0),k=.026,**r)
    return m
def barbas(m):
    r=dict(sim=1,g='bar',col='r'); m.cono(h(.050,-.158,.200),h(.076,-.290,.212),.032,.056,(1.,.60),(.30,0,1),k=.012,**r); return m
def cuerpo(m):
    e=dict(g='cue'); q=dict(sim=1,g='cue')
    m.elip((0,.895,.00),(.545,.455,.590),k=0,**e); m.elip((0,1.00,.255),(.455,.430,.400),k=.14,**e); m.elip((0,.99,-.38),(.405,.36,.36),k=.14,**e); m.elip((0,.625,-.16),(.41,.255,.40),k=.12,**e)
    m.cono((0,1.06,-.40),(0,1.33,-.70),.285,.125,(1.,1.),(0,0,1),k=.12,**e)                                                          # rabadilla: de aquí sale el abanico
    m.elip((.205,.560,.050),(.185,.225,.225),(.10,0,.06),k=.09,**q); m.cono((.187,.48,.03),(.185,.335,-.045),.120,.062,k=.05,**q)    # muslos con plumón
    m.cono((0,1.08,.205),(0,1.62,.375),.410,.215,k=.13,g='cuello'); return m                                                           # cuello: se abre como capa sobre los hombros
def ojos(m): m.elip(OJ+EJ*.146+np.array([0,.008,0]),(.134,.128*KY,.134),k=.022,op=1,sim=1,g='cab'); return m   # solo una cuenca suave: el globo y los párpados asoman y el corte lo hace la profundidad, no la malla
def quijada():
    a=Modelo(); a.cono(h(0,-.122,.175),h(0,-.140,.392),.078,.024,(1.04,.66),(0,1,0),k=0,col='b'); b=pico(Modelo()); return a,b,Junta(a,b,lambda x,y:np.maximum(x,-(y-.004)))
def pata():
    m=Modelo(); q=dict(col='b'); m.cono(TOB+[0,.075,.045],TOB,.043,.047,k=0,**q); m.cono(TOB,PIE,.046,.037,k=.02,**q); m.elip(PIE+[0,-.008,.012],(.050,.040,.052),k=.03,**q)
    for i in range(4): u=.2+i*.17; c=TOB*(1-u)+PIE*u; m.elip(c+[0,0,.004],(.049,.011,.049),(.45,0,0),k=.012,**q)                       # anillos de la canilla
    for a,l in((-.52,.205),(.02,.235),(.56,.200),(np.pi-.08,.120)):
        d=np.array([np.sin(a),0,np.cos(a)]); p=PIE+[0,-.018,.01]+d*.02; e=PIE+d*l; e[1]=.033; m.cono(p,e,.038,.031,(1,.95),(0,1,0),k=.022,**q); m.elip(p*.45+e*.55+[0,.004,0],(.036,.034,.036),k=.02,**q); g=e+d*.012; f=e+d*.066; f[1]=.012; m.cono(g,f,.021,.006,(1,.9),(0,1,0),k=.006,col='o')
    return m
def ala(): # placa de cobertoras, también acostada: hombro en el origen, hacia +X
    m=Modelo(); m.elip((.165,-.015,0),(.285,.235,.080),k=0); m.elip((.03,.02,-.005),(.165,.185,.088),k=.06); m.elip((.34,-.03,-.004),(.200,.185,.060),k=.05); return m
# ----- colores: n plumaje · c plumón claro · o oscuro · r piel roja · b pico y patas -----
CARA=('c',.150)
def colores(m,v,arriba):
    d=m.cada(v); D={c:np.full(len(v),9.) for c in'ncorb'}
    for i,q in enumerate(m.P):
        if q['op']==0: D[q['col']]=np.minimum(D[q['col']],d[:,i])
    bas=np.min(list(D.values()),0); p=v-HC; ax=abs(p[:,0]); de=lambda *g:np.min([d[:,i] for i,q in enumerate(m.P) if q['g'] in g and q['op']==0],0)
    for i,z in enumerate(m.P):
        if z['op']==1 and z['col']!='n': hondo=-arriba.d(v)-.0030; k=(abs(d[:,i])<.03)&(hondo>-.03); oth=np.min([D[c] for c in D if c!=z['col']],0); D[z['col']]=np.where(k,np.minimum(D[z['col']],oth-hondo),D[z['col']])
    # cara: piel roja alrededor del ojo, que se junta con el pico
    sx=np.where(v[:,0]<0,-1.,1.); q=np.stack([ax,p[:,1],p[:,2]],1)-(OJ-HC); al=q@EJ; lat=q-al[:,None]*EJ; r=np.hypot(np.linalg.norm(lat*[1,1/KY,1],axis=1),0); an=np.arctan2(lat[:,1],np.cross(EJ,[0,1,0])@lat.T*-1)
    cara=r-CARA[1]; cara=np.minimum(cara,np.linalg.norm((np.stack([ax,p[:,1],p[:,2]],1)-[.080,-.080,.200])/[1.,.66,1.],axis=1)-.084); cab=de('cab')<de('cue','cuello')+.02
    D[CARA[0]]=np.where(cab&(al>-.09),np.minimum(D[CARA[0]],bas+cara*.9),D[CARA[0]])
    qj,_,_=quijada(); D['o']=np.where(de('pico')<.03,np.minimum(D['o'],bas+qj.d(v)-.004),D['o'])
    return D
# ----- por dónde corren las plumas: s baja del cuello a la cola y th da la vuelta (0 = pecho) -----
EJE=np.array([[2.16,.50],[1.98,.455],[1.80,.41],[1.62,.365],[1.45,.31],[1.28,.225],[1.13,.10],[1.03,-.06],[.985,-.24],[1.01,-.42],[1.08,-.58],[1.19,-.74],[1.32,-.90]])
NC=18
def corriente(v,t):
    import potpourri3d as pp3, scipy.sparse.linalg as sl
    C=EJE; from scipy.interpolate import CubicSpline
    u=np.linspace(0,len(C)-1,240); C=CubicSpline(range(len(EJE)),EJE)(u); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; th=np.empty(len(v))
    for a in range(0,len(v),4000):
        p=v[a:a+4000]; q=p[:,None,1:]-C[None]; d2=(q**2).sum(2)+p[:,:1]**2; w=np.exp(-(d2-d2.min(1,keepdims=True))/.028); w/=w.sum(1,keepdims=True); c=w@C; tt=w@T; tt/=np.linalg.norm(tt,axis=1)[:,None]; n=np.stack([-tt[:,1],tt[:,0]],1); th[a:a+4000]=np.arctan2(p[:,0],((p[:,1:]-c)*n).sum(1))
    corte=v[:,1]-(1.655-.10*(v[:,2]-.38)/.25); ok=(corte[t]<.02).all(1); usa=np.unique(t[ok]); mapa=-np.ones(len(v),int); mapa[usa]=np.arange(len(usa)); f=mapa[t[ok]]; w=v[usa].astype(np.float64); L=pp3.cotan_laplacian(w,f,denom_eps=1e-9).tocsr()
    def resuelve(fijo,val):
        l=~fijo; x=np.where(fijo,val,0.); x[l]=sl.spsolve(L[l][:,l].tocsc(),-(L[l][:,fijo]@x[fijo])); return x
    arr=corte[usa]>-.004; punta=np.linalg.norm(w-[0,.80,-.665],axis=1)<.075; U=resuelve(arr|punta,np.where(punta,1.,0.)); e=np.median(np.linalg.norm(w[f[:,0]]-w[f[:,1]],axis=1)); medio=abs(w[:,0])<e*.5; vientre=np.cos(th[usa])>0; F=resuelve(medio,np.where(vientre,0.,np.pi))
    A=np.cross(w[f[:,1]]-w[f[:,0]],w[f[:,2]]-w[f[:,0]]); ar=np.linalg.norm(A,axis=1); N=A/ar[:,None]; gr=lambda x:sum(x[f[:,i]][:,None]*np.cross(N,w[f[:,(i+2)%3]]-w[f[:,(i+1)%3]]) for i in range(3))/ar[:,None]
    g0=np.linalg.norm(gr(F),axis=1); gv=np.zeros(len(w)); ct=np.zeros(len(w)); bien=~medio[f].any(1)
    for i in range(3): np.add.at(gv,f[:,i],g0*ar*bien); np.add.at(ct,f[:,i],ar*bien)
    import scipy.sparse as sp; E=sp.coo_matrix((np.ones(len(f)*3),(f.ravel(),np.roll(f,1,1).ravel())),shape=(len(w),)*2).tocsr(); E=E+E.T; dg=np.asarray(E.sum(1)).ravel()
    for _ in range(12): gv=(gv+E@gv/dg*1.)*.5; ct=(ct+E@ct/dg)*.5
    gm=gv/np.maximum(ct,1e-12); F=resuelve(medio,np.where(vientre,abs(w[:,0])*gm,np.pi-abs(w[:,0])*gm)); ax=abs(w[:,0]); d0=np.where(vientre,F,np.pi-F); G=resuelve(ax>.055,d0/np.maximum(ax,1e-6)); F=np.where(ax>.055,F,np.where(vientre,G*ax,np.pi-G*ax))   # junto a la raya de en medio la vuelta es proporcional a x: así la pluma del centro sale derecha
    gu,gf=np.linalg.norm(gr(U),axis=1),np.linalg.norm(gr(F),axis=1); z=(abs(w[f].mean(1)[:,0])>.08)&(gu>1e-4); c=np.sum(gf[z]*ar[z])/np.sum(gu[z]*ar[z]); q=np.full(len(v),-1.); q[usa]=U*c*NC/(2*np.pi)/.82; q[corte>0]=-(corte[corte>0]/.07); g=th.copy(); g[usa]=np.where(w[:,0]<0,-1,1)*F; return q,g,q.max()
HU=['raiz','cuerpo','cola','cue0','cue1','cue2','cabeza','pico','cresta','barL','barR','tibL','tibR']; NB=[1.10,1.27,1.44,1.62]
def nodos(x,X):
    X=np.array(X,float); W=np.zeros((len(x),len(X))); i=np.clip(np.searchsorted(X,x)-1,0,len(X)-2); u=np.clip((x-X[i])/(X[i+1]-X[i]),0,1); k=np.arange(len(x)); W[k,i]=1-u; W[k,i+1]+=u; return W
def pesos(m,v):
    d=m.cada(v); de=lambda *g:np.min([d[:,i] for i,q in enumerate(m.P) if q['g'] in g and q['op']==0],0); ix={n:i for i,n in enumerate(HU)}; W=np.zeros((len(v),len(HU)))
    y=v[:,1]-(v[:,2]-.25)*.28*0; N=nodos(y,[1.06,1.18,1.31,1.46,1.62]); fr=np.maximum(sm(-.06,.09,de('cue')-de('cuello')),sm(1.36,1.46,v[:,1])) # solo lo que es cuello gira con él: ni la pechuga ni el lomo
    N0=N.copy(); N[:,0]=1-(1-N0[:,0])*fr; N[:,1:]=N0[:,1:]*fr[:,None]; W[:,ix['cuerpo']]=N[:,0]; W[:,ix['cue0']]=N[:,1]; W[:,ix['cue1']]=N[:,2]; W[:,ix['cue2']]=N[:,3]; W[:,ix['cabeza']]=N[:,4]
    for l,g in(('L',v[:,0]>0),('R',v[:,0]<=0)): k=sm(.56,.36,v[:,1])*sm(.05,.12,abs(v[:,0]))*g*.92; W*=(1-k)[:,None]; W[:,ix['tib'+l]]+=k
    c=sm(-.42,-.74,v[:,2])*sm(.85,1.12,v[:,1]); W*=(1-c)[:,None]; W[:,ix['cola']]+=c
    k=sm(.015,-.03,de('cre')-de('cab','cue','cuello'))*sm(.12,.26,v[:,1]-HC[1]+.0)*.9; e=W[:,ix['cabeza']]*k; W[:,ix['cabeza']]-=e; W[:,ix['cresta']]+=e
    k=sm(.01,-.03,de('bar')-de('cab','pico','cue','cuello'))*sm(-.13,-.22,v[:,1]-HC[1])
    for l,g in(('L',v[:,0]>0),('R',v[:,0]<=0)): e=W.sum(1)*k*g; W*=(1-k*g)[:,None]; W[:,ix['bar'+l]]+=e
    t=sm(.03,-.02,de('pico')-de('cab')); W*=(1-t)[:,None]; W[:,ix['cabeza']]+=t
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); return o.astype(np.uint8),w.astype(np.float32)
def una_pieza(v,t,n): # se queda con el pedazo más grande y tira las migajas
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
    k,l=cc(sp.coo_matrix((np.ones(len(t)*3),(t.astype(int).ravel(),np.roll(t.astype(int),1,1).ravel())),shape=(len(v),)*2),directed=False); g=np.bincount(l).argmax(); u=l==g; m=np.cumsum(u)-1; print('   pedazos',k,'puntos tirados',int((~u).sum())); return v[u],m[t[u[t].all(1)]].astype(np.uint32),n[u]
