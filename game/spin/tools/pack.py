# 把整个游戏打包成一个网页文件 + 开播脚本，给没装任何东西的 Windows 电脑用
# 用法：python3 -I tools/pack.py esbuild路径 three资料夹 字体.ttf 输出.zip
import sys,os,re,base64,subprocess,zipfile,tempfile
es,three,font,out=sys.argv[1:5];R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');P=lambda *a:os.path.join(R,*a)
h=open(P('index.html'),encoding='utf8').read();js=subprocess.run([es,P('js/main.js'),'--bundle','--format=iife','--minify-whitespace','--charset=utf8','--legal-comments=inline','--alias:three='+three+'/build/three.module.js','--alias:three/addons='+three+'/examples/jsm','--log-level=error'],capture_output=True,text=True,check=True).stdout.replace('</script','<\\/script')
txt=h+''.join(open(P('js',f),encoding='utf8').read() for f in os.listdir(P('js')));t=tempfile.mktemp('.woff2')
subprocess.run([sys.executable,'-m','fontTools.subset',font,'--text='+''.join(sorted(set(c for c in txt if ord(c)>31))),'--flavor=woff2','--output-file='+t],check=True)
b=lambda p:base64.b64encode(open(p,'rb').read()).decode();sfx='{'+','.join('"%s":"%s"'%(f[:-4],b(P('sfx',f))) for f in sorted(os.listdir(P('sfx'))))+'}'
h=re.sub(r'<script type="importmap">.*?</script>\n','',h,flags=re.S);h=h.replace('<style>','<style>\n@font-face{font-family:HY;src:url(data:font/woff2;base64,'+b(t)+')}',1)
i=h.index('<script type="module">');j=h.index('</script>',i)
obs=h[h.index('new ResizeObserver',i):j]
h=h[:i]+'<script>window.__PC=1;window.__SFX='+sfx+';</script>\n<script>'+js+'</script>\n<script>'+obs+h[j:]
z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED);z.writestr('game.html',h)
for f in sorted(os.listdir(P('pc'))):
    d=open(P('pc',f),encoding='utf8').read().replace('\r\n','\n').replace('\n','\r\n');z.writestr(f,('\ufeff' if f.endswith('.txt') else '')+d)
z.writestr('tool/把小工具解压到这里.txt','\ufeff把下载的小工具解压后，里面所有文件放进这个 tool 资料夹。\r\n');z.close();print(out,os.path.getsize(out)//1024,'KB','网页',len(h)//1024,'KB')
