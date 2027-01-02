import numpy as np
from scipy import ndimage
N=64
def clean(m):
    l,n=ndimage.label(m)
    if n>1:
        c=np.bincount(l.ravel());c[0]=0;m=l==c.argmax()
    return m
def rows(m):
    ys=np.where(m.any(1))[0];t,b=ys[0],ys[-1]+1;H=b-t
    return t,H,[min(b-1,t+int((i+.5)*H/N)) for i in range(N)]
def front(m):
    m=clean(m);t,H,ys=rows(m)
    # body axis: centroid of torso rows 20-50%
    xs=np.where(m[t+int(.2*H):t+int(.5*H)])[1];cx=int(xs.mean())
    run=[];tot=[]
    for y in ys:
        r=m[y];tot.append(r.sum()/H)
        if not r[cx]: run.append(0);continue
        a=cx
        while a>0 and r[a-1]:a-=1
        b=cx
        while b<len(r)-1 and r[b+1]:b+=1
        run.append((b-a+1)/H)
    return run+tot+[m.sum()/H/H]
def side(m):
    m=clean(m);t,H,ys=rows(m);run=[];tot=[]
    for y in ys:
        r=np.concatenate([[0],m[y].astype(int),[0]]);d=np.diff(r);L=np.where(d==-1)[0]-np.where(d==1)[0]
        run.append(L.max()/H if len(L) else 0);tot.append(m[y].sum()/H)
    return run+tot+[m.sum()/H/H]
