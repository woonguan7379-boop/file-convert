import sys,numpy as np,pandas as pd
sys.path.insert(0,'work')
from feat import *
from PIL import Image
from multiprocessing import Pool
def f(a):
    s,p=a
    try:
        F=np.array(Image.open(f'bodym/{s}/mask/{p}.png'))>127;L=np.array(Image.open(f'bodym/{s}/mask_left/{p}.png'))>127
        cut=F[-2:].any() or F[:2].any() or L[-2:].any() or L[:2].any()
        return front(F)+side(L)+[float(cut)]
    except Exception as e: return None
out={}
with Pool(4) as P:
  for s in ['train','testA','testB']:
    m=pd.read_csv(f'bodym/{s}/subject_to_photo_map.csv').drop_duplicates().groupby('subject_id').head(3)
    h=pd.read_csv(f'bodym/{s}/hwg_metadata.csv').merge(pd.read_csv(f'bodym/{s}/measurements.csv'),on='subject_id')
    m=m.merge(h,on='subject_id').reset_index(drop=True)
    X=P.map(f,[(s,p) for p in m.photo_id],chunksize=40)
    ok=[x is not None for x in X];m=m[ok].reset_index(drop=True);X=np.array([x for x in X if x is not None],np.float32)
    m['cut']=X[:,-1];np.save(f'work/{s}.npy',X[:,:-1]);m.to_csv(f'work/{s}.csv',index=False)
    print(s,X.shape,'cut',m.cut.mean(),m.groupby('gender')[['height_cm','weight_kg','waist','hip']].describe().loc[:,(slice(None),['mean','min','max'])].round(1).to_string())
