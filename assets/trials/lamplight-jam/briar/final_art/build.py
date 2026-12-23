"""Paints foes.png and the frame table for foes_view.js, in the forest's palette. About 25 seconds."""
import json, sys, numpy as np
from PIL import Image
import foes, vine
from nina import *
K=.6; L=[]
def add_(k,im,ox,oy,sc):
    b=im.getbbox(); b=(b[0]-2,b[1]-2,b[2]+3,b[3]+3); c=im.crop(b); w,h=max(1,round(c.width*sc)),max(1,round(c.height*sc)); L.append((k,c.resize((w,h),Image.LANCZOS),(ox-b[0])*sc,(oy-b[1])*sc))
for k,fs in foes.frames().items():
    for F in fs: add_(k,foes.img(F),OX,OY-330 if k=='heart' else OY,K)
vine.BARK=vine.hx('04100f 0a1f20 12332f 1c4a42 2c6354 437f6a 669c80 95bd97 c6d8b0 f1ecc9'); vine.FLE=vine.hx('1c0606 3a0c0a 6a1610 9c2415 c93a1c ec6236 ffa678')
red=vine.hx('4a0d0a 7c1f14 b42c16 e8431f f76b3c ff9a68 ffd0a8 fff2e0'); au=vine.hx('7a3a08 b5650f dc9018 ffc53c ffd763 ffe9a8 fff6d0 ffffff')
def raw(k,im,ax,ay): L.append((k,im,ax,ay))
for n,cr in(('head_r',red),('head_g',au)):
    vine.CRY=cr
    for i in([0,2,3,5,6] if n=='head_r' else [1,3]): raw(n,vine.head(i/6),34,100)
    if n=='head_r': raw('vroot',vine.root(),140,20); raw('vthorn',vine.thorns(),36,18)
raw('vbody',vine.body(),24,0)
vine.BARK=vine.hx('3a1e06 5c3408 87520c b27812 dc9c20 f6bf3e ffd668 ffe796 fff4c8 ffffff'); raw('vbody',vine.body(),24,0)
x=y=rh=0; AW=2048; pos=[]; out={}
for k,im,ax,ay in L:
    if x+im.width+2>AW: x=0; y+=rh; rh=0
    pos.append((im,x,y)); out.setdefault(k,[]).append([x,y,im.width,im.height,round(float(ax),1),round(float(ay),1)]); x+=im.width+2; rh=max(rh,im.height+2)
S=Image.new('RGBA',(AW,y+rh)); [S.paste(i,(a,b)) for i,a,b in pos]; S.save('/home/claude/jam/final/foes.png'); json.dump(out,open('frames.json','w'),separators=(',',':')); print(S.size)
B=Image.new('RGB',S.size,(22,58,56)); B.paste(S,(0,0),S); B.save('prev.png')
