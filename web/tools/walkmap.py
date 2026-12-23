"""Build the walkable ground map from the decoded scan. Input: pts.npz (p, a). Metres, y up, 1 scan unit = 6 m."""
import sys,json,base64
import numpy as np
from PIL import Image
z=np.load(sys.argv[1]);out=sys.argv[2];k=z['a']>.5
P=z['p'][k]*np.array([6,-6,-6]);C=z['rgb'][k]
cs=.3;x0,z0=-34.,-34.;n=227
ix=((P[:,0]-x0)/cs).astype(int);iz=((P[:,2]-z0)/cs).astype(int)
ok=(ix>=0)&(ix<n)&(iz>=0)&(iz<n);P,C,ix,iz=P[ok],C[ok],ix[ok],iz[ok];c=iz*n+ix
o=np.lexsort((P[:,1],c));c,Y=c[o],P[o,1];st=np.searchsorted(c,np.arange(n*n));en=np.searchsorted(c,np.arange(n*n),'right')
G=np.full(n*n,np.nan)
for i in range(n*n):
    m=en[i]-st[i]
    if m<3:continue
    y=Y[st[i]:en[i]];y=y[(y>-1.7)&(y<2.6)]
    if len(y)<3:continue
    hh,e=np.histogram(y,bins=22,range=(-1.7,2.7));j=int(np.argmax(hh>=max(2,hh.max()*.45)));G[i]=e[j]+.1
G=G.reshape(n,n);print('ground pct',np.nanpercentile(G,[1,10,25,50,75,90]).round(2))
def pad(A,r):return np.pad(A,r,mode='edge')
def med(A,r):
    B=pad(A,r);S=np.stack([B[r+dy:r+dy+n,r+dx:r+dx+n] for dy in range(-r,r+1) for dx in range(-r,r+1)])
    return np.nanmedian(S,0)
import warnings;warnings.simplefilter('ignore')
F=G.copy()
for _ in range(6):
    M=med(F,2);F=np.where(np.isnan(F),M,F)
F=np.where(np.isnan(F),np.nanmedian(G),F);S=med(med(F,3),2)
F=np.where(np.abs(F-S)>.22,S,F);B=pad(F,1);F=sum(B[1+dy:1+dy+n,1+dx:1+dx+n] for dy in(-1,0,1) for dx in(-1,0,1))/9
g=F[iz,ix];h=P[:,1]-g
cnt=np.zeros((n,n));np.add.at(cnt,(iz[(h>.45)&(h<1.7)],ix[(h>.45)&(h<1.7)]),1)
dens=np.zeros((n,n));np.add.at(dens,(iz[np.abs(h)<.4],ix[np.abs(h)<.4]),1)
blk=(cnt>5)
gy,gx=np.gradient(F,cs);slope=np.hypot(gx,gy);blk|=slope>.75
B=pad(blk,1);blk=np.max([B[1+dy:1+dy+n,1+dx:1+dx+n] for dy in(-1,0,1) for dx in(-1,0,1)],0) if False else blk
near=med(np.where(dens>0,1.,0.),1)>0
free=~blk
poly=np.array([(105,385),(355,215),(470,60),(530,90),(760,440),(900,690),(690,745),(480,895),(420,905),(300,660),(180,480)])/4.
yy,xx=np.mgrid[0:n,0:n]+.5;ins=np.zeros((n,n),bool)
for (ax,ay),(bx,by) in zip(poly,np.roll(poly,-1,0)):
    m=(ay>yy)!=(by>yy);ins^=m&(xx<(bx-ax)*(yy-ay)/((by-ay) or 1e-9)+ax)
free&=ins
seed=(int((4-z0)/cs),int((2-x0)/cs));print('seed free',free[seed],'ground',F[seed].round(2))
R=np.zeros((n,n),bool);q=[seed];R[seed]=True
while q:
    y,x=q.pop()
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        v,u=y+dy,x+dx
        if 0<v<n-1 and 0<u<n-1 and free[v,u] and not R[v,u] and abs(F[v,u]-F[y,x])<.35:R[v,u]=True;q.append((v,u))
print('walkable m2',R.sum()*cs*cs,'height range',F[R].min().round(2),F[R].max().round(2))
lo=F[R].min()-1;q8=np.clip((F-lo)*1000,0,65534).astype('<u2')
json.dump({'n':n,'cell':cs,'x0':x0,'z0':z0,'lo':round(float(lo),3),'h':base64.b64encode(q8.tobytes()).decode(),'w':base64.b64encode(np.packbits(R).tobytes()).decode()},open(out,'w'),separators=(',',':'))
I=np.zeros((n,n,3));cc=np.zeros((n,n,1));m=np.abs(h)<3
np.add.at(I,(iz[m],ix[m]),C[m]);np.add.at(cc,(iz[m],ix[m]),1);I/=np.maximum(cc,1)
J=I*.55;J[R]=I[R]*.6+np.array([.1,.3,.45])
V=np.concatenate([I,J],1);Image.fromarray((np.clip(V,0,1)*255).astype('u1')).resize((n*8,n*4),0).save(sys.argv[3])
