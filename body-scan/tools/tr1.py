import json,numpy as np,pandas as pd,warnings
from sklearn.linear_model import RidgeCV,LogisticRegression
warnings.filterwarnings('ignore')
F=json.load(open('work/feat.json'));D=pd.concat([pd.read_csv(f'work/{s}.csv').drop_duplicates('subject_id').assign(s=s) for s in ['train','testA','testB']])
n=lambda a,k=5:np.round(a,k).tolist();M={}
for view,d in [('front','mask'),('side','mask_left')]:
  for ext,key in [('Body','body'),('Torso','torso')]:
    R=[];I=[]
    for i,(p,s) in enumerate(zip(D.photo_id,D.s)):
        q=F.get(f'{s}/{d}/{p}.png')
        if not q or 'why' in q or (q['side']>.5)!=(view=='side') or q[key] is None: continue
        R.append(q[key]);I.append(i)
    X=np.array(R);m=D.iloc[I].reset_index(drop=True);h=m.height_cm.values/100;g=(m.gender=='male').values*1.;tr=(m.s=='train').values
    lo,hi=np.quantile(X[tr],[.005,.995],axis=0);keep=((X>=lo*.9)&(X<=hi*1.1)).all(1)
    Y=np.c_[m.weight_kg/h**2,m.waist/h,m.hip/h]
    Z=np.c_[X,g,h];k=tr&keep;mu,sd=Z[k].mean(0),Z[k].std(0)+1e-9;ym,ys=Y[k].mean(0),Y[k].std(0)
    q_=lambda Z:(lambda z:np.c_[z,z*z-1])(np.clip((Z-mu)/sd,-4,4))
    r=RidgeCV(np.logspace(-1,3,9)).fit(q_(Z[k]),(Y[k]-ym)/ys);P=lambda Z:r.predict(q_(Z))*ys+ym
    sm,ss=X[k].mean(0),X[k].std(0)+1e-9;lr=LogisticRegression(C=.3).fit(np.clip((X[k]-sm)/ss,-4,4),g[k]);pg=lr.predict(np.clip((X-sm)/ss,-4,4))
    avg=np.array([h[k&(g==0)].mean(),h[k&(g==1)].mean()]);err=[]
    te=~tr
    for nm,G,Hh in [('性别身高已知',g,h),('都不知道',pg*1.,avg[pg.astype(int)])]:
        w=P(np.c_[X,G,Hh])[:,0]*Hh**2;e=w-m.weight_kg.values;rel=abs(e/m.weight_kg.values)
        B=te&(m.s=='testB').values;err.append(float(np.quantile(rel[B],.68)))
        print(view,ext,nm,'n',te.sum(),'A %.1f B %.1f kg 偏差 %.1f 68%%±%.1f%%'%(abs(e[te&(m.s=="testA").values]).mean(),abs(e[B]).mean(),e[B].mean(),err[-1]*100),'性别对 %.0f%%'%((pg==g)[te].mean()*100))
    print('   只猜平均体型',abs(ym[0]*h**2-m.weight_kg)[te].mean().round(1))
    M[view+ext]=dict(mean=n(mu),scale=n(sd),ym=n(ym),ys=n(ys),w=n(r.coef_),b=n(r.intercept_),err=n(err,3),sex=dict(mean=n(sm),scale=n(ss),w=n(lr.coef_[0]),b=float(round(lr.intercept_[0],5))))
json.dump(M,open('/home/user/file-convert/body-scan/model.json','w'),separators=(',',':'))
