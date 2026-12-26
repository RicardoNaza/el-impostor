# Zorro: malla continua, colores por distancia, huesos y pesos. Lo usa ligero.py
import numpy as np
from malla import Modelo,Junta
HC=np.array([0,1.36,.10]); h=lambda x,y,z:(x,y+1.36,z+.10)           # medidas de la cabeza respecto a su hueso
S0=np.array([.205,.78,.15]); D0=np.array([.03,-.64,.77]); D0/=np.linalg.norm(D0); X0=np.cross(D0,[0,.77,.64]); X0/=np.linalg.norm(X0); X0*=np.sign(X0[0]); B0=np.cross(X0,D0); B0*=-np.sign(B0[1]) # brazo: hombro, dirección, lado y revés (codo)
SE,SW,SP=.36,.72,.94                                                  # codo, muñeca y punta, medidos desde el hombro
A=lambda s,x=0,b=0:tuple(S0+D0*s+X0*x+B0*b)
EJ=np.array([.14,-.02,1.]); EJ/=np.linalg.norm(EJ); OJ=np.array(h(.168,.088,.243)); RO,KY=.122,1.14   # ojo: hacia dónde ve, centro, radio y alto
ORE=(np.array(h(.215,.24,-.04)),np.array(h(.365,.745,-.085)))
def hocico(m,k0=0):
    e=dict(g='cab'); q=dict(sim=1,g='cab')
    m.cono(h(0,-.105,.18),h(0,-.140,.50),.165,.098,(1.10,.86),(0,1,0),k=k0,**e); m.cono(h(0,.035,.27),h(0,-.062,.565),.075,.046,(1.05,.9),(0,1,0),k=.07,**e); m.elip(h(.055,-.158,.515),(.078,.066,.074),k=.03,**q); return m
def cabeza(m):
    e=dict(g='cab'); q=dict(sim=1,g='cab')
    m.elip(h(0,.03,-.01),(.40,.35,.365),k=0,**e); m.elip(h(.205,-.10,.08),(.215,.185,.215),k=.09,**q); hocico(m,.09)
    m.cono(h(.28,-.07,.03),h(.56,-.165,-.04),.145,.015,(1,.6),k=.05,n='mechon',**q); m.cono(h(.26,-.17,.05),h(.47,-.335,-.0),.125,.015,(1,.6),k=.03,n='mechon',**q); m.cono(h(.30,.03,-.03),h(.51,.01,-.10),.11,.015,(1,.6),k=.04,n='mechon',**q)
    m.elip(h(0,.17,.09),(.30,.16,.215),k=.08,**e); m.elip(OJ,(.158,.158*KY,.158),k=.085,**q)
    r=dict(sim=1,g='ore'); fr=(.22,0,1); a,b=ORE; m.cono(a,b,.178,.026,(1,.46),fr,k=.05,**r); m.cono(h(.236,.285,.030),h(.350,.665,-.052),.125,.014,(.92,.50),fr,op=1,k=.02,col='r',**r)
    for p,f,w in[((.165,.27,.02),(.235,.50,.022),.045),((.205,.26,.03),(.275,.46,.035),.05),((.25,.25,.02),(.315,.395,.03),.04)]: m.cono(h(*p),h(*f),w,.006,(1,.55),fr,k=.012,col='c',**r)
    return m
def ojos(m):
    m.elip(OJ,(RO*1.10,RO*1.10*KY,RO*1.10),k=.004,op=1,sim=1,g='cab'); m.elip(OJ+EJ*.170+np.array([0,.016,0]),(.157,.150*KY,.157),k=.030,op=1,sim=1,g='cab')
    m.elip(h(0,-.212,.375),(.086,.060,.150),k=.014,op=1,col='b',g='cab'); return m
def cuerpo(m):
    m.elip((0,.27,-.10),(.40,.30,.37),k=0); m.elip((0,.52,-.01),(.33,.36,.315),k=.10); m.elip((0,.86,.04),(.285,.27,.265),k=.10); m.cono((0,.98,.03),(0,1.30,.08),.225,.205,k=.10)
    m.elip((0,.99,.11),(.235,.21,.205),k=.06); m.elip((0,.80,.17),(.15,.17,.155),k=.06)
    m.elip((.335,.275,.055),(.165,.285,.315),(0,.22,.10),sim=1,k=.05,g='anca'); m.cono((.37,.078,.18),(.385,.07,.46),.08,.084,(1.15,.85),(0,1,0),sim=1,k=.05,g='pie')
    for o,z in[(-.078,.505),(-.028,.53),(.028,.532),(.08,.508)]: m.cono((.385+o*.8,.066,z-.07),(.385+o,.05,z),.042,.045,(1,1),(0,1,0),sim=1,k=.016,g='pie')
    return m
def brazos(m):
    q=dict(sim=1,g='bra'); m.elip(S0,(.125,.14,.125),k=.09,**q); m.cono(A(0),A(SE),.118,.086,k=.05,**q); m.cono(A(SE),A(SW-.04),.09,.064,k=.04,**q); m.elip(A(SE,0,.03),(.068,.07,.068),k=.05,**q)
    m.elip(A(SW),(.072,.066,.07),k=.03,**q); m.cono(A(SW+.01),A(SW+.10),.070,.090,(1.14,.80),tuple(-B0),k=.04,**q)
    for o,s in[(-.090,.880),(-.031,.905),(.031,.905),(.090,.880)]: m.cono(A(s-.075,o*.78,.002),A(s,o,.004),.043,.049,(1,.95),tuple(-B0),k=.014,**q); m.elip(A(s-.018,o,.036),(.027,.029,.018),k=.006,col='r',**q)
    m.elip(A(SW+.095,0,.060),(.062,.044,.024),k=.010,col='r',**q); return m
def mandibula(): # el labio de abajo embona con el hocico: se le resta el hocico completo
    a=Modelo(); a.cono(h(0,-.185,.14),h(0,-.214,.478),.142,.076,(1.12,.84),(0,1,0),k=0,col='c'); b=hocico(Modelo()); return a,b,Junta(a,b,lambda x,y:np.maximum(x,-(y-.003)))
# ----- colores: cada punto guarda qué tan lejos está de cada color; la página pinta el más cercano, con borde nítido -----
SONRISA=np.stack([np.interp(np.linspace(0,1,14),[0,.3,.65,1],q) for q in([.112,.148,.186,.205],[-.208,-.203,-.172,-.128],[.43,.37,.33,.31])],1)
def pega(m,q): # lleva los puntos a la superficie
    q=np.array(q)+HC
    for _ in range(12): q=q-m.d(q)[:,None]*m.grad(q)*.8
    return q-HC
tri=lambda x:4*abs(x-np.floor(x+.5))-1
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def colores(m,v,arriba):
    d=m.cada(v); D={c:np.full(len(v),9.) for c in'ncorb'}; de=lambda g:np.min([d[:,i] for i,q in enumerate(m.P) if q['g']==g and q['op']==0],0)
    for i,q in enumerate(m.P):
        if q['op']==0: D[q['col']]=np.minimum(D[q['col']],d[:,i])
    p=v-HC; ax=abs(p[:,0]); cab,cue,bra,pie,ore=[de(g) for g in('cab','cuerpo','bra','pie','ore')]; bas=np.min(list(D.values()),0); esc=(cab<cue)&(cab<bra)&(cab<ore+.02)
    # cara: naranja arriba y una franja que baja por el puente hasta la nariz; lo demás crema
    franja=ax-(.045+.085*sm(.56,.30,p[:,2])); yb=np.interp(ax,[0,.13,.20,.30,.40,.56],[-.07,-.085,-.09,-.055,-.035,-.075]); zz=.026*tri(ax*9.5+.15)*sm(.20,.30,ax)
    fo=np.minimum(np.maximum(franja,-.078-p[:,1]),yb+zz-p[:,1]); atras=-(p[:,2]+.02+.03*tri(p[:,1]*10)); D['c']=np.minimum(D['c'],np.where(esc,bas+np.maximum(-fo,atras)*.8,9))
    # cuello y panza
    w=np.interp(v[:,1],[.16,.30,.50,.65,.80,.95,1.15],[-.02,.075,.125,.158,.200,.240,.25])+.012*tri(v[:,1]*6.3+.1)+.008*tri(v[:,1]*10.7+.37); f=np.maximum(np.maximum(np.abs(v[:,0])-w,.03-v[:,2]),(cue-bra)*1.2); D['c']=np.minimum(D['c'],np.where(cue<=cab+.02,bas+f*.8,9))
    # patas: calcetín crema con orilla de pelo
    sx=np.where(v[:,0]<0,-1.,1.); q=v*np.stack([sx,sx*0+1,sx*0+1],1)-S0; s=q@D0; u=q@X0; b=q@B0; an=np.arctan2(b,u)/(2*np.pi)
    D['c']=np.minimum(D['c'],np.where((bra<cue)&(s>.3),bas+.565+.034*tri(an*6)-s,9)); an=np.arctan2(v[:,1]-.07,abs(v[:,0])-.38)/(2*np.pi); D['c']=np.minimum(D['c'],np.where((pie<cue)&(v[:,1]<.25),bas+.285+.03*tri(an*6)-v[:,2],9))
    ma,_,_=mandibula(); D['b']=np.where((cab<.02)&(p[:,1]<-.12)&(p[:,2]>.18),np.minimum(D['b'],bas+ma.d(v)-.0065),D['b'])
    q3=np.stack([ax,p[:,1],p[:,2]],1); L=pega(arriba,np.array(SONRISA)); seg=[np.linalg.norm(q3-a-np.clip((q3-a)@(b-a)/((b-a)@(b-a)),0,1)[:,None]*(b-a),axis=1)-g for a,b,g in zip(L[:-1],L[1:],np.linspace(.009,.0045,len(L)-1))]; D['b']=np.where(cab<.05,np.minimum(D['b'],bas+np.min(seg,0)),D['b'])
    # orejas: punta oscura
    oj=ORE[1]-ORE[0]; Lo=np.linalg.norm(oj); qo=v*np.stack([sx,sx*0+1,sx*0+1],1)-ORE[0]; to=(qo@oj)/Lo**2; lat=qo[:,0]-to*oj[0]
    D['o']=np.minimum(D['o'],np.where((ore<cab+.02)&(to>.3),bas+(.72+.045*tri(lat*11)-to)*Lo,9))
    for i,z in enumerate(m.P): # lo tallado toma el color de su herramienta
        if z['op']==1 and z['col']!='n': hondo=-arriba.d(v)-(.004 if z['col']=='b' else .0035); k=(abs(d[:,i])<.03)&(hondo>-.03); oth=np.min([D[c] for c in D if c!=z['col']],0); D[z['col']]=np.where(k,np.minimum(D[z['col']],oth-hondo),D[z['col']])
    for a in[(.085,-.135,.545),(.108,-.165,.50),(.075,-.18,.565)]: D['o']=np.minimum(D['o'],np.where(esc,np.linalg.norm(np.stack([ax,p[:,1],p[:,2]],1)-a,axis=1)-.0+bas*0-.03+.02,9)) if 0 else D['o'] # (puntos del bigote, apagados)
    return D
# ----- huesos y pesos -----
HU=['raiz','cadera','lomo','pecho','cuello','cabeza','comL','comR']+[f'ore{l}{i}' for l in'LR' for i in range(3)]+[f'bra{l}{i}' for l in'LR' for i in range(8)]
SB=[0,.12,.24,.36,.48,.60,.72,.80]; TO=[.07,.40,.70]; COM=np.array([.172,-.170,.335])
def nodos(x,X): # reparte el peso entre los dos nodos vecinos, con entrada y salida suaves
    X=np.array(X,float); W=np.zeros((len(x),len(X))); i=np.clip(np.searchsorted(X,x)-1,0,len(X)-2); u=np.clip((x-X[i])/(X[i+1]-X[i]),0,1); u=u*u*(3-2*u)*.6+u*.4; k=np.arange(len(x)); W[k,i]=1-u; W[k,i+1]+=u; return W
def pesos(m,v):
    d=m.cada(v); de=lambda g:np.min([d[:,i] for i,q in enumerate(m.P) if q['g']==g and q['op']==0],0); cab,cue,bra,pie,ore,anc=[de(g) for g in('cab','cuerpo','bra','pie','ore','anca')]; ix={n:i for i,n in enumerate(HU)}; W=np.zeros((len(v),len(HU)))
    W[:,1:6]=nodos(v[:,1],[.18,.52,.86,1.13,1.33]); t=sm(-.06,.05,np.minimum(cue,anc)-np.minimum(cab,ore)); t=np.maximum(t,(v[:,1]>1.42)*1.); W*=(1-t)[:,None]; W[:,5]+=t
    t=sm(-.03,.05,np.minimum(cue,anc)-pie)*sm(.30,.12,v[:,1]); W*=(1-t)[:,None]; W[:,0]+=t
    sx=np.where(v[:,0]<0,-1.,1.); q=v*np.stack([sx,sx*0+1,sx*0+1],1)-S0; s=q@D0; a=sm(-.045,.045,np.minimum(np.minimum(cue,cab),np.minimum(anc,pie))-bra)*sm(-.10,.02,s)*(1-sm(.05,.10,bra)); n=nodos(s,SB)
    for l,c in(('L',sx>0),('R',sx<0)): W[c]*=(1-a[c])[:,None]; W[np.ix_(np.where(c)[0],[ix[f'bra{l}{i}'] for i in range(8)])]+=n[c]*a[c][:,None]
    oj=ORE[1]-ORE[0]; to=(v*np.stack([sx,sx*0+1,sx*0+1],1)-ORE[0])@oj/(oj@oj); n=nodos(to,[-.02,.16,.45,.78]); k=sm(-.03,.04,cab-ore)*(v[:,1]>1.5)
    for l,c in(('L',sx>0),('R',sx<0)): e=W[:,5]*k*c; W[:,5]-=e; W[:,5]+=e*n[:,0]; W[:,[ix[f'ore{l}{i}'] for i in range(3)]]+=e[:,None]*n[:,1:]
    for l,g in(('L',1),('R',-1)): e=W[:,5]*.92*np.exp(-(np.linalg.norm(v-HC-COM*[g,1,1],axis=1)/.088)**2)*(np.minimum(cue,bra)>.02); W[:,5]-=e; W[:,ix['com'+l]]+=e
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); return o.astype(np.uint8),w.astype(np.float32)
def suelta(n): # piezas que no doblan: (modelo, caja, paso, lado)
    a=Modelo()
    if n=='nariz': a.elip(h(0,-.052,.605),(.064,.040,.044),k=0); a.elip(h(.026,-.044,.605),(.040,.034,.042),sim=1,k=.03); a.elip(h(0,-.082,.605),(.030,.030,.036),k=.03); a.elip(h(.032,-.062,.648),(.012,.009,.02),sim=1,op=1,k=.01); return a,(h(-.1,-.15,.52),h(.1,.02,.69)),.005,.0085
    if n=='ceja': a.cono((-.080,-.010,-.014),(.005,.016,.004),.027,.031,(1,.62),k=0); a.cono((.0,.016,.004),(.108,-.014,-.036),.031,.007,(1,.62),k=.03); a.cono((-.055,-.002,-.006),(-.095,.028,-.018),.024,.006,(1,.62),k=.02); a.cono((.03,.018,.0),(.100,.028,-.028),.024,.006,(1,.62),k=.018); return a,((-.14,-.06,-.075),(.15,.08,.06)),.005,.0085
    a.elip((0,.060,0),(.148,.085,.080),k=0); a.elip((0,.000,0),(.152,.055,.092),k=.05) # cresta: un guante de hule con los dedos abiertos y el puño enrollado
    for q,l,w in[(-.98,.150,.050),(-.42,.205,.053),(.0,.225,.055),(.42,.205,.053),(1.12,.125,.052)]: a.cono((.105*np.sin(q),.055+.03*np.cos(q),0),((.10+l)*np.sin(q),.055+(.03+l)*np.cos(q),.010),w*.98,w*.90,k=.035)
    a.elip((0,-.030,0),(.172,.030,.112),k=.012); return a,((-.36,-.10,-.16),(.36,.42,.16)),.007,.0115
def hilo(base): # el hilo del pico rodea la cabeza pegado al pelo, de esquina a esquina
    cb=Modelo(); cb.P=[q for q in base.P if q['g']=='cab' and q['n']!='mechon']; H0=[]
    for an in np.linspace(.62,np.pi,40):
        c=np.array(h(0,-.075+.10*np.sin((an-.62)/(np.pi-.62)*np.pi*.5),.0)); u=np.array([np.sin(an),0,np.cos(an)]); x=.9
        for _ in range(80): x-=max(0,float(cb.d((c+u*x)[None])[0])-.006)*.8
        H0.append(c+u*x-HC)
    return np.array(H0)
def frente(base): # por dónde sube la ceja: puntos y normales sobre la frente
    q=np.array([h(.172,y,.60) for y in np.linspace(.215,.375,17)])
    for _ in range(60): q[:,2]-=np.clip(base.d(q),0,.03)*.9
    return np.hstack([q-HC,base.grad(q)])
