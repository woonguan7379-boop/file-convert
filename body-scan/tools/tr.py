import numpy as np,pandas as pd
from sklearn.linear_model import Ridge
from sklearn.neural_network import MLPRegressor
from sklearn.preprocessing import StandardScaler
D={s:(np.load(f'work/{s}.npy'),pd.read_csv(f'work/{s}.csv')) for s in ['train','testA','testB']}
def mk(X,m):
    h=m.height_cm.values/100;g=(m.gender=='male').values*1.
    return np.c_[X,g,h]
def Y(m):
    h=m.height_cm.values/100
    return np.c_[m.weight_kg/h**2, m.waist/h, m.hip/h]
X,m=D['train'];k=(m.cut==0).values;A=mk(X,m)[k];T=Y(m)[k];sc=StandardScaler().fit(A);ym,ys=T.mean(0),T.std(0)
print('n',k.sum())
import warnings;warnings.filterwarnings('ignore')
ms={'ridge':[Ridge(30)],'mlp':[MLPRegressor(hidden_layer_sizes=(48,),alpha=3,learning_rate_init=1e-3,max_iter=60,early_stopping=True,random_state=r) for r in range(4)]}
P={}
for n,l in ms.items():
    for q in l:q.fit(sc.transform(A),(T-ym)/ys)
    for s in ['testA','testB']:
        X2,m2=D[s];P[n,s]=np.mean([q.predict(sc.transform(mk(X2,m2))) for q in l],0)*ys+ym
for s in ['testA','testB']:
    P['avg',s]=(P['ridge',s]+P['mlp',s])/2
    m2=D[s][1];h=m2.height_cm.values/100;c=(m2.cut==0).values
    for n in ['ridge','mlp','avg']:
        p=P[n,s];e=p[:,0]*h*h-m2.weight_kg.values;ws=p[:,1]*h-m2.waist;hp=p[:,2]*h-m2.hip
        print(s,n,'clean',c.sum(),'weight MAE %.2f bias %.2f p90 %.1f | waist %.2f hip %.2f | cut-MAE %.2f'%(abs(e[c]).mean(),e[c].mean(),np.quantile(abs(e[c]),.9),abs(ws[c]).mean(),abs(hp[c]).mean(),abs(e[~c]).mean() if (~c).any() else 0))
    print('  baseline mean BMI',abs(ym[0]*h*h-m2.weight_kg).mean())
import json
r=lambda a:[float('%.4g'%v) for v in np.asarray(a).ravel()]
out={'mean':r(sc.mean_),'scale':r(np.where(sc.scale_==0,1,sc.scale_)),'ym':r(ym),'ys':r(ys),'ridge':{'w':r(ms['ridge'][0].coef_),'b':r(ms['ridge'][0].intercept_)},
'mlp':[{'w1':r(q.coefs_[0].T),'b1':r(q.intercepts_[0]),'w2':r(q.coefs_[1].T),'b2':r(q.intercepts_[1])} for q in ms['mlp']]}
json.dump(out,open('work/model.json','w'),separators=(',',':'))
rel=[];
for s in ['testA','testB']:
    m2=D[s][1];h=m2.height_cm.values/100;e=abs(P['avg',s][:,0]*h*h/m2.weight_kg.values-1);rel.append(e[(m2.cut==0).values]);print(s,'rel err q50/68/80/90',np.quantile(rel[-1],[.5,.68,.8,.9]).round(3))
    b=P['avg',s];
    for g in ['male','female']:
        k=(m2.gender==g).values;print(' ',g,'MAE',abs(b[:,0]*h*h-m2.weight_kg.values)[k].mean().round(2))
    bmi=m2.weight_kg.values/h**2
    for lo,hi in [(0,18.5),(18.5,25),(25,30),(30,99)]:
        k=(bmi>=lo)&(bmi<hi);print('  BMI',lo,hi,k.sum(),'bias',(b[:,0]*h*h-m2.weight_kg.values)[k].mean().round(2))
json.dump([[p,g,float(h),*map(float,v)] for p,g,h,v in zip(D['testB'][1].photo_id,D['testB'][1].gender,D['testB'][1].height_cm,P['avg','testB'])],open('work/parity.json','w'))
