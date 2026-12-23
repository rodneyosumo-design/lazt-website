"""Trace the hand-drawn Lazt Studios logo PNG into outlines (JSON for Three.js, SVG for the page)."""
import json,sys
import numpy as np
from PIL import Image,ImageFilter
src=sys.argv[1]
im=Image.open(src).convert('RGBA');A=im.getchannel('A');W0=im.width
N=500;A=A.filter(ImageFilter.GaussianBlur(5)).resize((N,N),Image.LANCZOS)
a=np.asarray(A).astype(float)/255-.5
rgb=np.asarray(im)[np.asarray(im)[...,3]>250][:,:3];print('logo colour','#%02x%02x%02x'%tuple(np.median(rgb,0).astype(int)))
def ip(p,q,vp,vq):t=vp/(vp-vq);return(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
seg={}
for y in range(N-1):
    r=a[y:y+2]
    if not((r>0).any() and (r<=0).any()):continue
    for x in range(N-1):
        v=[a[y,x],a[y,x+1],a[y+1,x+1],a[y+1,x]];c=sum((v[i]>0)<<i for i in range(4))
        if c in(0,15):continue
        P=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
        E={}
        for i in range(4):
            j=(i+1)%4
            if (v[i]>0)!=(v[j]>0):
                k=('h',x,y) if i==0 else('v',x+1,y) if i==1 else('h',x,y+1) if i==2 else('v',x,y)
                E[i]=(k,ip(P[i],P[j],v[i],v[j]),v[i]>0)
        outs=[i for i in E if E[i][2]];ins=[i for i in E if not E[i][2]]
        for o in outs:
            q=min(ins,key=lambda i:(i-o)%4);seg[E[o][0]]=(E[o][1],E[q][0])
loops=[]
while seg:
    k=next(iter(seg));L=[]
    while k in seg:
        p,k2=seg.pop(k);L.append(p);k=k2
    if len(L)>20:loops.append(np.array(L))
def smooth(L,step=5):
    d=np.r_[0,np.cumsum(np.hypot(*(np.roll(L,-1,0)-L).T))];n=max(16,int(d[-1]/step))
    C=np.r_[L,L[:1]];t=np.linspace(0,d[-1],n,endpoint=False)
    R=np.c_[np.interp(t,d,C[:,0]),np.interp(t,d,C[:,1])]
    return .25*np.roll(R,1,0)+.5*R+.25*np.roll(R,-1,0)
ar=lambda L:.5*np.sum(L[:,0]*np.roll(L[:,1],-1)-np.roll(L[:,0],-1)*L[:,1])
def inside(p,L):
    x,y=p;q=np.roll(L,-1,0);m=(L[:,1]>y)!=(q[:,1]>y)
    return (np.sum(x<(q[m,0]-L[m,0])*(y-L[m,1])/(q[m,1]-L[m,1])+L[m,0])%2)==1
loops=[smooth(L) for L in loops];loops.sort(key=lambda L:-abs(ar(L)))
sh=[]
for L in loops:
    for s in sh:
        if inside(L[0],s['o']):s['h'].append(L);break
    else:sh.append({'o':L,'h':[]})
big=sorted([s for s in sh if s['o'][:,1].mean()<N*.6],key=lambda s:s['o'][:,0].mean())
small=sorted([s for s in sh if s['o'][:,1].mean()>=N*.6],key=lambda s:s['o'][:,0].mean())
print(len(big),'big',len(small),'small')
f=lambda L:[[round(float(x),2),round(float(y),2)] for x,y in L]
json.dump({'lazt':[{'o':f(s['o']),'h':[f(h) for h in s['h']]} for s in big],'studios':[{'o':f(s['o']),'h':[f(h) for h in s['h']]} for s in small]},open('src/logo.json','w'),separators=(',',':'))
def path(L):
    m=(L+np.roll(L,-1,0))/2;s='M%.1f %.1f'%tuple(m[-1])
    for p,q in zip(L,m):s+='Q%.1f %.1f %.1f %.1f'%(*p,*q)
    return s+'Z'
d=''.join(path(L) for s in sh for L in [s['o']]+s['h'])
al=np.concatenate([s['o'] for s in sh]);x0,y0=al.min(0)-2;x1,y1=al.max(0)+2
svg=lambda d,b,c:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{b[0]:.0f} {b[1]:.0f} {b[2]-b[0]:.0f} {b[3]-b[1]:.0f}"><path fill="{c}" fill-rule="evenodd" d="{d}"/></svg>'
open('public/img/logo.svg','w').write(svg(d,(x0,y0,x1,y1),'#0a0a0b'))
z=big[2]['o'];zc=z.mean(0);r=max(z.max(0)-z.min(0))*.72
b=(zc[0]-r,zc[1]-r,zc[0]+r,zc[1]+r)
open('public/img/favicon.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{b[0]:.0f} {b[1]:.0f} {2*r:.0f} {2*r:.0f}"><rect x="{b[0]:.0f}" y="{b[1]:.0f}" width="{2*r:.0f}" height="{2*r:.0f}" rx="{r*.45:.0f}" fill="#8fb4dc"/><path fill="#0a0a0b" d="{path(z)}"/></svg>')
