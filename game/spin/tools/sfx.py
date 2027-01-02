# 把 CC0 真实录音叠成游戏音效。用法：python3 -I tools/sfx.py 素材资料夹
import sys,subprocess,os,numpy as np
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sfx');SR=44100;rng=np.random.default_rng(7)
IX={os.path.splitext(f)[0]:os.path.join(a,f) for a,_,c in os.walk(SRC) for f in c if f.endswith(('.ogg','.wav'))}
def load(n,p=1.0):
    r=subprocess.run(['ffmpeg','-v','error','-i',IX[n],'-ac','1','-af',f'asetrate={{}}'.format(int(SR*p)) if 0 else 'anull','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(r,np.float32).astype(float)
    if p!=1:x=np.interp(np.arange(0,len(x)-1,p),np.arange(len(x)),x)
    e=np.abs(x);k=max(0,int(np.argmax(e>e.max()*.25))-90);x=x[k:];return x/(np.abs(x).max()+1e-9)
def filt(x,lo=0,hi=99999):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(lo/np.maximum(f,1))**4)**.5 if lo else 1;h=1/(1+(f/hi)**4)**.5;return np.fft.irfft(F*g*h,len(x))
def thump(a,b,t):
    n=int(t*SR);k=np.arange(n)/SR;f=b+(a-b)*np.exp(-k*28);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-k*(5/t))
def room(x,w,t=.28):
    n=int(t*1.6*SR);h=filt(rng.standard_normal(n)*np.exp(-np.arange(n)/SR*6/t),180,3200);h/=np.sqrt((h*h).sum());N=len(x)+n;F=np.fft.rfft(x,N)*np.fft.rfft(h,N);y=np.fft.irfft(F,N);y[:len(x)]+=0;o=np.zeros(N);o[:len(x)]=x;return o+y*w
def mix(L,dur,drive=1.6,wet=.16,lo=45,hi=9000):
    n=int(dur*SR);y=np.zeros(n)
    for it in L:
        x,g=it[0],it[1];d=int((it[2] if len(it)>2 else 0)*SR);m=min(n-d,len(x));y[d:d+m]+=x[:m]*g
    y=filt(y,lo,hi);y=y*.62+filt(y,420,5200)*1.5;y/=np.abs(y).max();y=np.tanh(y*drive)/np.tanh(drive);y=room(y,wet);y=y[:int((dur+.12)*SR)];k=int(.09*SR);y[-k:]*=np.linspace(1,0,k)**2;y[:40]*=np.linspace(0,1,40);return y/np.abs(y).max()*.95
def save(n,y):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','96k',os.path.join(OUT,n+'.mp3')],input=y.astype(np.float32).tobytes(),check=True)
# 厚铁的余音：两块铁叠在一起，都降低音高，听起来是「哐、锵」，不是「叮」
def iron(a,b,p,g=1,lo=260,hi=6500):
    x,y=load(a,p),load(b,p*1.13);n=int(.8*SR);o=np.zeros(n);o[:min(n,len(x))]+=x[:n];o[:min(n,len(y))]+=y[:n]*.7
    o=filt(np.tanh(o*2.2),lo,hi);k=np.arange(n)/SR;return o/np.abs(o).max()*np.exp(-k*3.2)*g
IR=[('metal_05','metal_sheet_03',.72),('metal_04','metal_hit_03',.66),('metal_07','metal_sheet_06',.8),('metal_hit_03','metal_sheet_05',.62),('metal_01','metal_05',.64)]
# 重击「砰」：爆响 + 金属重砸 + 闷响 + 低音
for i,(a,b,c,p) in enumerate([('bang_01','metal_slam_01','bfh1_metal_hit_04',.92),('bang_07','metal_08','bfh1_metal_hit_03',.84),('bang_09','slam_02','bfh1_metal_hit_02',.9),('cannon_04','metal_09','metal_hit_01',1.0),('bang_02','slam_04','bfh1_metal_hit_06',.8)]):
    save(f'big{i}',mix([(load(a,p),.9),(load(b,.9),.85),(filt(load(c,.82),300,6000),.6),(iron(*IR[i]),.72,.006),(thump(175,62,.3),1.35)],.72,2.1,.24))
# 中等：结实的一下
for i,(a,b,p) in enumerate([('bfh1_hit_08','bfh1_metal_hit_05',.95),('bfh1_hit_06','metal_06',.9),('sfx100v2_hit_01','bfh1_metal_hit_02',.85),('wood_slam_01','bfh1_metal_hit_03',.9),('slam_06','metal_hit_01',.88)]):
    save(f'mid{i}',mix([(load(a,p),1),(filt(load(b,.85),250,6500),.6),(iron(IR[i][0],IR[i][1],IR[i][2]*1.22),.7,.004),(thump(200,85,.18),.9)],.46,1.8,.18))
# 轻碰：短短的「咔」
for i,(a,p) in enumerate([('hit_03',.9),('wood_slam_04',1.1),('bfh1_wood_hit_03',1.1),('wood_hit_08',1.15)]):
    save(f'low{i}',mix([(load(a,p),1),(iron(IR[i][0],IR[i][1],IR[i][2]*1.5,1,350),.6)],.24,1.5,.12))
for i,(a,p) in enumerate([('wood_close_01',.85),('wood_close_02',.8),('metal_slam_01',1.1)]):save(f'rim{i}',mix([(load(a,p),1),(iron(IR[i+2][0],IR[i+2][1],.6),.7,.004),(thump(150,70,.14),.5)],.3,1.7,.14))
for i,(a,p) in enumerate([('swish-7',.42),('swish-9',.45),('swish-3',.4)]):save(f'dash{i}',mix([(load(a,p),1),(filt(load('sfx100v2_air_03',.7),0,3500),.35)],.34,1.2,.1,90))
save('ko',mix([(load('bang_03',.85),1),(iron('metal_07','metal_slam_01',.5),.9,.01),(load('slam_07',.7),.8),(load('bfh1_rock_breaking_01',.8),.4,.05),(thump(140,38,.55),.9)],.95,2.2,.26))
save('boom',mix([(load('cannon_01',.72),1),(load('muff',1.0),.9),(load('bfh1_rock_breaking_01',.7),.35,.08),(thump(120,32,.7),1)],1.3,2.4,.3))
save('vent',mix([(load('cannon_02',.8),1),(load('bang_06',.7),.6),(load('sfx100v2_thunder_01',1.1),.4),(thump(110,36,.5),.8)],1.0,2,.26))
save('ult',mix([(load('sfx100v2_thunder_01',.9),.8),(load('swish-9',.3),.8),(load('bang_04',.7),.9,.16),(thump(100,45,.5),.7,.16)],.8,1.9,.26))
save('wall',mix([(load('slam_02',.6),1),(load('bfh1_rock_falling_04',.8),.6,.05),(thump(100,40,.5),.7)],.9,1.8,.24))
save('crack',mix([(load('bfh1_glass_breaking_01',.7),.7),(load('bfh1_breaking_01',.7),1),(load('bfh1_rock_breaking_03',.7),.7,.07),(thump(110,45,.4),.7)],.9,1.7,.24))
save('pin',mix([(load('sfx100v2_hit_02',1.15),1),(iron('metal_04','metal_sheet_06',.95),.7),(filt(load('metal_spring_02',.7),300,4500),.4),(thump(240,110,.16),.7)],.3,1.9,.14))
save('guard',mix([(load('metal_close_01',.8),.6),(load('bfh1_hit_07',1.1),1)],.32,1.5,.2,60,5000))
save('pop',mix([(load('shot_03',.9),1),(load('bfh1_hit_02',1.3),.7)],.26,1.6,.14))
save('drum',mix([(load('wood_hit_09',.7),1),(load('bfh1_wood_hit_02',.75),.6),(thump(130,62,.3),.9)],.42,1.8,.24,40,4000))
save('go',mix([(load('gong_01',.72),.75),(load('bang_03',.8),1),(thump(120,45,.5),.8)],1.5,1.7,.28))
D=load('wood_hit_09',.7);B=load('bang_07',.8);save('win',mix([(D,.7,0),(D,.7,.16),(D,.8,.32),(B,1,.5),(load('gong_01',.9),.55,.5),(thump(120,45,.5),.9,.5),(load('fw_01',1),.5,.85),(load('fw_06',1),.5,1.25)],2.3,1.7,.28))
save('gift',mix([(load('swish-9',.5),.7),(filt(load('shot_01',1.3),300,5000),.45,.1),(load('bfh1_wood_hit_01',1.25),.9,.1)],.32,1.4,.2))
save('warn',mix([(load('wood_hammer_02',.9),1),(load('wood_hammer_02',.9),1,.14)],.34,1.5,.14))
save('crown',mix([(load('gong_02',1.5),.8),(load('bfh1_hit_07',1.1),.7)],.7,1.4,.3))
