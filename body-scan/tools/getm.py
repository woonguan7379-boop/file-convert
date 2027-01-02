import pandas as pd,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
jobs=[]
for s in ['train','testA','testB']:
    m=pd.read_csv(f'{s}/subject_to_photo_map.csv').drop_duplicates()
    m=m.groupby('subject_id').head(3)
    for p in m.photo_id:
        for k in ['mask','mask_left']: jobs.append(f'{s}/{k}/{p}.png')
def g(j):
    if os.path.exists(j): return 0
    for _ in range(3):
        try:
            b=urllib.request.urlopen('https://amazon-bodym.s3.amazonaws.com/'+j,timeout=30).read(); open(j,'wb').write(b); return 0
        except Exception as e: err=e
    return repr(err)
r=list(ThreadPoolExecutor(48).map(g,jobs)); bad=[x for x in r if x]; print(len(jobs),len(bad),bad[:2])
