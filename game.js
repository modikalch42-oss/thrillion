/*UI*/
const TIERS=[
 {n:'Shadow',k:'#9aa3c8',p:10,c:'#9aa3c8',sq:'⬜',l:'what everyone sees on the cave wall'},
 {n:'Too Clever',k:'#c6e65a',p:15,c:'#c6e65a',sq:'🟩',l:'clever… but so was everyone else'},
 {n:'Firelight',k:'#ff9a3c',p:30,c:'#ff9a3c',sq:'🟧',l:'solid. the fire shows a little more'},
 {n:'Rare',k:'#ff5d7a',p:60,c:'#ff5d7a',sq:'🟥',l:'properly uncommon. well read'},
 {n:'Illumination',k:'#b48cff',p:85,c:'#b48cff',sq:'🟪',l:'hardly anyone climbs this far'},
 {n:'One in a Thrillion',k:'#ffd166',p:100,c:'#ffd166',sq:'🟨',l:'the Form of the Good. nobody else is up here'}];

/* ================= pixel toolkit (art drawn at 2x detail) ================= */
const AQ=2;
const B4=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const th=(x,y)=>(B4[y&3][x&3]+.5)/16;
function rp(R,v,x,y){v=Math.max(0,Math.min(.9999,v));const f=v*(R.length-1),i=Math.floor(f);return R[Math.min(R.length-1,i+(f-i>th(x,y)?1:0))]}
const L=(()=>{const a=-.55,b=-.62,c=.56,m=Math.hypot(a,b,c);return[a/m,b/m,c/m]})();
const sph=(dx,dy)=>{const z=Math.sqrt(Math.max(0,1-dx*dx-dy*dy));return Math.max(0,dx*L[0]+dy*L[1]+z*L[2])};
/* mk: w,h in base units; f(u,v,x,y) gets continuous base coords (u,v) and real pixel coords (x,y) */
function mk(w,h,f,ol,skip){const W2=Math.round(w*AQ),H2=Math.round(h*AQ),P=ol?1:0,c=document.createElement('canvas');c.width=W2+2*P;c.height=H2+2*P;const g=c.getContext('2d'),id=g.createImageData(c.width,c.height),d=id.data;
  const set=(x,y,col)=>{const i=(y*c.width+x)*4,n=parseInt(col.slice(1),16);d[i]=n>>16;d[i+1]=n>>8&255;d[i+2]=n&255;d[i+3]=255};const sk=new Uint8Array(c.width*c.height);
  for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const u=(x+.5)/AQ,v=(y+.5)/AQ,col=f(u,v,x,y);if(col){set(x+P,y+P,col);if(skip&&skip(u,v))sk[(y+P)*c.width+x+P]=1}}
  if(ol){const a=i=>d[i*4+3]&&!sk[i],nb=[];for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=y*c.width+x;if(d[i*4+3])continue;if((x>0&&a(i-1))||(x<c.width-1&&a(i+1))||(y>0&&a(i-c.width))||(y<c.height-1&&a(i+c.width)))nb.push([x,y])}nb.forEach(([x,y])=>set(x,y,ol))}
  g.putImageData(id,0,0);return c}
const url=c=>c.toDataURL();
const RAMP={
 red:['#4a1028','#8e1f3c','#d4344b','#ff5e5e','#ffa79a'],hull:['#4f5466','#868c9e','#bfc4d0','#e9ebf0','#ffffff'],glass:['#0f2a52','#1b5698','#3597dc','#86d3ff','#e9fbff'],
 metal:['#262a38','#454c5f','#6d768c','#9ea7ba','#d0d6e2'],moon:['#34384b','#565b70','#81879c','#adb2c4','#dcdfea'],vio:['#24154a','#3f2b80','#6248b8','#9479ec','#cbb8ff'],
 sun:['#ff8f2a','#ffb83a','#ffdc5e','#fff1a6','#fffbe6'],gold:['#5e3600','#a86300','#f2a300','#ffd45e','#fff4c9'],teal:['#1e6f63','#3fb39c','#7fe9d1','#d8fff6','#ffffff'],
 lime:['#34490f','#5f7d1c','#97bd34','#cbe86a','#f1ffc0'],comet:['#6e1a29','#cc3540','#ff7448','#ffbe5c','#fff2c6'],cloud:['#8aa6c8','#b9cfe6','#e4eef8','#ffffff'],
 grass:['#1f4f2c','#2e6b36','#3f8a40','#5aab4b','#86cf63'],far:['#234e4a','#2f6656','#3f7f62','#559a6c'],dirt:['#160f0b','#24180f','#352315','#4a311c'],
 smoke:['#5d6273','#8c91a1','#babecb','#e2e4ec'],fire:['#5a1e33','#c2303c','#ff6a2a','#ffb52e','#fff09a','#ffffff'],roof:['#5c1e22','#9c3532','#d9574a','#f08a6a'],wall:['#8f7d64','#c9b896','#efe2c8','#fff6e2'],
 leaf:['#173f24','#256334','#3a8a45','#62b25a']};
const OL='#14162a';

RAMP.robe=['#4a3a2a','#7d6648','#b39a72','#dcc8a0','#f4e8cc'];RAMP.skin=['#7a4a30','#b8785a','#e8b48a','#f8d6b4'];RAMP.wood=['#3a2414','#6b4424','#94643a'];
RAMP.cloud=['#8a5a7a','#c88a98','#f4c0b0','#fff0e4'];RAMP.rock=['#1a1210','#2b1f1a','#3d2c22','#57402e','#7a5a3c'];
RAMP.owl=['#34490f','#5f7d1c','#97bd34','#cbe86a','#f1ffc0'];RAMP.parch=['#7a5a2a','#b8925a','#e8d0a0','#fff0d0'];RAMP.dove=['#4a3a7a','#8a70d0','#c8b8ff','#f4f0ff','#ffffff'];
const SP={};
/* freed prisoner: hand-placed pixel map, 4-frame walk + stand */
const PPAL={"o": "#1c1222", "H": "#2a1a12", "h": "#4a2f1f", "g": "#6e4a30", "S": "#9a5c40", "s": "#cf8d64", "k": "#f0b88c", "E": "#1c1222", "T": "#54452f", "t": "#85704f", "u": "#b29a70", "v": "#d8c49a", "R": "#5a3418", "W": "#4a2c16", "w": "#8a5a2e", "C": "#55556a", "c": "#a8a8bc", "F": "#2a1a10"};
const PFR=[["........................Ww..", "........................Ww..", "........................Ww..", "...........ooooo........Ww..", ".........ooHHHHHoo......Ww..", "........oHHhhghhHHo.....Ww..", ".......oHHhhgghhhHHo....Ww..", ".......oHHhhhhhhhskko...Ww..", "......oHHHhhhhHskkkko...Ww..", "......oHhHhhhHsskEkkko..Ww..", "......oHHhhhHHsskkkkkko.Ww..", "......oHhHhhHHSsskkkoo..Ww..", ".......oHHhHhhhhhhhho..oWwo.", ".......oHhhhhhhhhhhho.oskkso", "........oHhhhhhhhhhooossssSo", "........ooHhhhhHHooossSSSSo.", ".......ootTSssssoossSSooWw..", "......ottuTtSsskssSSoo..Ww..", ".....ottuuvTtSssSSoo....Ww..", ".....otuuvvutTSSoo......Ww..", ".....otuuvvutttTo.......Ww..", ".....oTtuuvuttttTo..........", ".....oTtuuuuttttTo..........", ".....oRRRRRRRRRRRo..........", ".....oTtuuuuttttTTo.........", "....oTtuuvuuttttTTo.........", "....oTtuuuuutttttTo.........", "....oTTtuuuttttttTTo........", "...oTTtttuttttttTTTo........", "...oToTTotTTotTTooTo........", "...oo.oo.oo.o.oo..oo........", "......oSso....okso..........", ".....oSSso....oksso.........", ".....oSso......oksso........", "....oSSo.......okkso........", "....oSso........okso........", "...oSso.........oksso.......", "...oSso..........okso.......", "..oSso...........oksso......", "..oCco...........okkso......", ".oFFFo...........oFFFFo.....", "oFFFo.cC.Cc......oFFFFFo....", ".oo.......Cc......ooooo....."], ["........................Ww..", "........................Ww..", "........................Ww..", "...........ooooo........Ww..", ".........ooHHHHHoo......Ww..", "........oHHhhghhHHo.....Ww..", ".......oHHhhgghhhHHo....Ww..", ".......oHHhhhhhhhskko...Ww..", "......oHHHhhhhHskkkko...Ww..", "......oHhHhhhHsskEkkko..Ww..", "......oHHhhhHHsskkkkkko.Ww..", "......oHhHhhHHSsskkkoo..Ww..", ".......oHHhHhhhhhhhho..oWwo.", ".......oHhhhhhhhhhhho.oskkso", "........oHhhhhhhhhhooossssSo", "........ooHhhhhHHooossSSSSo.", ".......ootTSssssoossSSooWw..", "......ottuTtSsskssSSoo..Ww..", ".....ottuuvTtSssSSoo....Ww..", ".....otuuvvutTSSoo......Ww..", ".....otuuvvutttTo.......Ww..", ".....oTtuuvuttttTo..........", ".....oTtuuuuttttTo..........", ".....oRRRRRRRRRRRo..........", ".....oTtuuuuttttTTo.........", "....oTtuuvuuttttTTo.........", "....oTtuuuuutttttTo.........", "....oTTtuuuttttttTTo........", "...oTTtttuttttttTTTo........", "...oToTTotTTotTTooTo........", "...oo.oo.oo.o.oo..oo........", ".......oSso.okso............", ".......oSso.oksso...........", "......oSSso..okso...........", "......oSso...okso...........", ".....oSso....okso...........", ".....oSso....oksso..........", "....oSso.....oksso..........", "....oFCco....okkso..........", "....oFFo.....okkso..........", ".....oo.cC...oFFFFo.........", "..........Cc.oFFFFFo........", "...........c..ooooo........."], ["........................Ww..", "........................Ww..", "........................Ww..", "...........ooooo........Ww..", ".........ooHHHHHoo......Ww..", "........oHHhhghhHHo.....Ww..", ".......oHHhhgghhhHHo....Ww..", ".......oHHhhhhhhhskko...Ww..", "......oHHHhhhhHskkkko...Ww..", "......oHhHhhhHsskEkkko..Ww..", "......oHHhhhHHsskkkkkko.Ww..", "......oHhHhhHHSsskkkoo..Ww..", ".......oHHhHhhhhhhhho..oWwo.", ".......oHhhhhhhhhhhho.oskkso", "........oHhhhhhhhhhooossssSo", "........ooHhhhhHHooossSSSSo.", ".......ootTSssssoossSSooWw..", "......ottuTtSsskssSSoo..Ww..", ".....ottuuvTtSssSSoo....Ww..", ".....otuuvvutTSSoo......Ww..", ".....otuuvvutttTo.......Ww..", ".....oTtuuvuttttTo..........", ".....oTtuuuuttttTo..........", ".....oRRRRRRRRRRRo..........", ".....oTtuuuuttttTTo.........", "....oTtuuvuuttttTTo.........", "....oTtuuuuutttttTo.........", "....oTTtuuuttttttTTo........", "...oTTtttuttttttTTTo........", "...oToTTotTTotTTooTo........", "...oo.oo.oo.o.oo..oo........", "......okso....oSso..........", ".....oksso....oSSso.........", ".....okso......oSSso........", "....okkso.......oSso........", "....okso.........oSso.......", "...oksso.........oSso.......", "...okso...........oSso......", "..oksso...........oSso......", "..okkso...........oCco......", ".oFFFFo...........oFFFo.....", "oFFFFFo.........cC.oFFFo....", ".ooooo.........Cc...ooo....."], ["........................Ww..", "........................Ww..", "........................Ww..", "...........ooooo........Ww..", ".........ooHHHHHoo......Ww..", "........oHHhhghhHHo.....Ww..", ".......oHHhhgghhhHHo....Ww..", ".......oHHhhhhhhhskko...Ww..", "......oHHHhhhhHskkkko...Ww..", "......oHhHhhhHsskEkkko..Ww..", "......oHHhhhHHsskkkkkko.Ww..", "......oHhHhhHHSsskkkoo..Ww..", ".......oHHhHhhhhhhhho..oWwo.", ".......oHhhhhhhhhhhho.oskkso", "........oHhhhhhhhhhooossssSo", "........ooHhhhhHHooossSSSSo.", ".......ootTSssssoossSSooWw..", "......ottuTtSsskssSSoo..Ww..", ".....ottuuvTtSssSSoo....Ww..", ".....otuuvvutTSSoo......Ww..", ".....otuuvvutttTo.......Ww..", ".....oTtuuvuttttTo..........", ".....oTtuuuuttttTo..........", ".....oRRRRRRRRRRRo..........", ".....oTtuuuuttttTTo.........", "....oTtuuvuuttttTTo.........", "....oTtuuuuutttttTo.........", "....oTTtuuuttttttTTo........", "...oTTtttuttttttTTTo........", "...oToTTotTTotTTooTo........", "...oo.oo.oo.o.oo..oo........", ".......okso.oSso............", ".......oksso.oSso...........", "......okkso..oSso...........", "......okso....oSso..........", ".....okso.....oSso..........", ".....oksso....oSso..........", "....okkso.....oCco..........", "....oFFFo....oFFFo..........", "....oFFFFo..cC.oo...........", ".....oooo.Cc................", "...........c................", "............................"], ["........................Ww..", "........................Ww..", "........................Ww..", "...........ooooo........Ww..", ".........ooHHHHHoo......Ww..", "........oHHhhghhHHo.....Ww..", ".......oHHhhgghhhHHo....Ww..", ".......oHHhhhhhhhskko...Ww..", "......oHHHhhhhHskkkko...Ww..", "......oHhHhhhHsskEkkko..Ww..", "......oHHhhhHHsskkkkkko.Ww..", "......oHhHhhHHSsskkkoo..Ww..", ".......oHHhHhhhhhhhho..oWwo.", ".......oHhhhhhhhhhhho.oskkso", "........oHhhhhhhhhhooossssSo", "........ooHhhhhHHooossSSSSo.", ".......ootTSssssoossSSooWw..", "......ottuTtSsskssSSoo..Ww..", ".....ottuuvTtSssSSoo....Ww..", ".....otuuvvutTSSoo......Ww..", ".....otuuvvutttTo.......Ww..", ".....oTtuuvuttttTo..........", ".....oTtuuuuttttTo..........", ".....oRRRRRRRRRRRo..........", ".....oTtuuuuttttTTo.........", "....oTtuuvuuttttTTo.........", "....oTtuuuuutttttTo.........", "....oTTtuuuttttttTTo........", "...oTTtttuttttttTTTo........", "...oToTTotTTotTTooTo........", "...oo.oo.oo.o.oo..oo........", ".......oSso.okso............", ".......oSso.okso............", ".......oSso.okso............", ".......oSso.okso............", ".......oSso.okso............", ".......oSso.okso............", ".......oSso.okso............", ".......oCco.okso............", "......oFFFooFFFFo...........", "......oFFFFoFFFFFo..........", "...cC..oooo.ooooo...........", "..Cc........................"]];
function pmap(rows){const c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const g=c.getContext('2d');rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const k=PPAL[r[x]];if(k){g.fillStyle=k;g.fillRect(x,y,1,1)}}});return c}
SP.walkF=PFR.slice(0,4).map(pmap);SP.rocket=pmap(PFR[4]);SP.walk=SP.walkF[0];
const TORCH=[25,1];
function flameUp(len,w,seed,ramp){let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;const n=[...Array(Math.ceil(len*AQ)+2)].map(()=>r());
  return mk(w,len,(u,v,x,y)=>{const t=(len-v)/len,hw=(1-t)*(w/2-.4)*(.85+n[y]*.3)+.25,dx=Math.abs(u-w/2);if(dx>hw)return null;return rp(ramp||RAMP.fire,1-(dx/hw)*.55-t*.7+n[y]*.08,x,y)})}
SP.fl=[flameUp(5,5,7),flameUp(6,5,99),flameUp(5,5,421)];SP.FL=[flameUp(7,6,5),flameUp(8,6,77),flameUp(7,6,333)];
SP.fire=[flameUp(16,12,11),flameUp(18,12,57),flameUp(15,12,203)];
SP.shadow=mk(15,15,(u,v,x,y)=>{const hd=Math.hypot(u-7.5,v-4)<2.8,bd=v>6&&v<15&&Math.abs(u-7.5)<2+(v-6)*.45;if(!hd&&!bd)return null;return rp(['#2a2d40','#454a66','#6a7090','#9aa3c8'],.5+(u<7.5?.2:-.1)+(v<4?.15:0),x,y)});
SP.owl=mk(15,16,(u,v,x,y)=>{const bx=(u-7.5)/5.6,by=(v-9)/6.4;const inB=bx*bx+by*by<=1;const tuft=(v<4.5&&v>1&&(Math.abs(u-3.6-(v-1)*.4)<.9||Math.abs(u-11.4+(v-1)*.4)<.9));
  for(const ex of[5.2,9.8]){const d=Math.hypot(u-ex,v-6.6);if(d<.9)return '#13200a';if(d<2.1)return d<1.4&&u<ex&&v<6.6?'#ffffff':'#f4ffd8'}
  if(Math.abs(u-7.5)<.7&&v>7.6&&v<9.6)return '#ffb020';if(tuft)return RAMP.owl[1];if(!inB)return null;if(v>10&&(Math.round(u*2+v*2)%3===0)&&Math.abs(u-7.5)<3)return RAMP.owl[3];return rp(RAMP.owl,sph(bx,by)*1.05,x,y)},OL);
SP.flame=flameUp(16,11,31,RAMP.fire);
SP.scroll=mk(21,13,(u,v,x,y)=>{for(const cx of[2,19]){const dx=(u-cx)/1.8;if(Math.abs(dx)<=1&&v>.5&&v<12.5)return rp(RAMP.parch,.55+Math.sqrt(1-dx*dx)*.45-(cx>10?.15:0),x,y)}
  if(u>2&&u<19&&v>1.5&&v<11.5){if(v>3.2&&v<10&&(Math.floor(v*AQ)%3===0)&&u>4.5&&u<16.5-(Math.floor(v)%2)*3)return '#6a4a2a';if(u<6.5&&v>2.5&&v<5.5)return '#c8372d';return rp(RAMP.parch,.85-(v-1.5)*.02,x,y)}return null},OL);
SP.dove=mk(21,14,(u,v,x,y)=>{const bx=(u-10)/6,by=(v-8.5)/3.2;if(bx*bx+by*by<=1)return rp(RAMP.dove,sph(bx,by)*1.1+.1,x,y);const hx=(u-16.5)/2.2,hy=(v-6.5)/2.2;if(hx*hx+hy*hy<=1){if(Math.hypot(u-17.2,v-6)<.45)return '#2a1a40';return rp(RAMP.dove,sph(hx,hy)*1.1+.15,x,y)}
  if(u>18.4&&u<20.4&&Math.abs(v-7.2)<.5)return '#ffb020';if(v<8&&v>.5&&u>5&&u<13&&v>(13-u)*.2+1&&v>8-(u-5)*1.1)return rp(RAMP.dove,.6+(8-v)*.05,x,y);if(u<4.5&&u>.5&&Math.abs(v-8.5)<(4.5-u)*.5+.6)return rp(RAMP.dove,.45,x,y);
  if(Math.abs(u-15)<.4&&v>10&&v<12.5)return '#ffb020';return null},OL);
SP.sunTier=mk(25,25,(u,v,x,y)=>{const dx=u-12.5,dy=v-12.5,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);if(r<6.5)return rp(RAMP.sun,1-r/6.5*.5-(dx+dy)/40,x,y);const k=((a/(Math.PI*2))*16+16)%1,long=Math.floor(((a/(Math.PI*2))*16+16))%2===0;if(r<(long?12:9.5)&&Math.abs(k-.5)<.22-(r-6.5)*.02)return rp(RAMP.gold,.9-(r-6.5)*.06,x,y);return null});
SP.moon=mk(30,30,(u,v,x,y)=>{const dx=(u-15)/15,dy=(v-15)/15;if(dx*dx+dy*dy>1)return null;let l=sph(dx,dy)*1.05;for(const[a,b,c]of[[-.35,-.25,.22],[.3,-.45,.14],[.2,.3,.27],[-.4,.45,.12]]){const q=Math.hypot(dx-a,dy-b)/c;if(q<1)l=q>.78?l+.12:l*.72}return rp(RAMP.moon,l,x,y)});
SP.sunBig=mk(80,80,(u,v,x,y)=>{const dx=u-40,dy=v-40,r=Math.hypot(dx,dy);if(r<=24)return rp(RAMP.sun,1-r/24*.45-(dx+dy)/120,x,y);if(r<27)return RAMP.sun[3];const a=Math.atan2(dy,dx),k=((a/(Math.PI*2))*24+24)%1;if(r<40&&Math.abs(k-.5)<.18&&(1-(r-27)/13)>th(x,y))return RAMP.sun[r<33?3:2];return null});
function cloudSpr(w,h,seed){let s=seed;const r=()=>(s=(s*9301+49297)%233280)/233280;const cs=[...Array(6)].map(()=>[w*.15+r()*w*.7,h*.55+r()*h*.15,h*.26+r()*h*.3]);
  return mk(w,h,(u,v,x,y)=>{let best=0;for(const[a,b,c]of cs){const q=1-Math.hypot((u-a)*.62,v-b)/c;if(q>best)best=q}if(best<=0||v>=h-.6)return null;return rp(RAMP.cloud,.32+(1-v/h)*.78+best*.2,x,y)})}
SP.clouds=[cloudSpr(46,15,9),cloudSpr(34,12,80),cloudSpr(58,17,151),cloudSpr(28,10,222)];
const TS=[SP.shadow,SP.owl,SP.flame,SP.scroll,SP.dove,SP.sunTier];
const TU=TS.map(url);
const timg=(i,w)=>`<img src="${TU[i]}" alt="" style="width:${Math.round(w)}px;image-rendering:pixelated;display:block">`;
const tw=i=>TS[i].width/AQ;
const SPK=on=>{const m=on?['...k.......','..kk...k...','kkkk.k..k..','kkkk.k..k..','kkkk.k..k..','..kk...k...','...k.......']:['...k.......','..kk.......','kkkk.k...k.','kkkk..k.k..','kkkk...k...','..kk..k.k..','...k.k...k.'];const c=document.createElement('canvas');c.width=11;c.height=7;const g=c.getContext('2d');g.fillStyle='#d6e4fb';m.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='k')g.fillRect(x,y,1,1)}));return `<img alt="" src="${url(c)}" style="width:22px;image-rendering:pixelated">`};

/* ground drawn directly at stage resolution (1 art px = PX css px) */
function groundSpr(w,pad){const H=150,P=92;const c=document.createElement('canvas');c.width=w;c.height=H;const gg=c.getContext('2d'),id=gg.createImageData(w,H),d=id.data,set=(x,y,col)=>{if(x<0||y<0||x>=w||y>=H)return;const i=(y*w+x)*4,n=parseInt(col.slice(1),16);d[i]=n>>16;d[i+1]=n>>8&255;d[i+2]=n&255;d[i+3]=255};
  const fl=[...Array(w)].map((_,x)=>Math.abs(x-pad)<26?P:Math.round(P-1-3*Math.sin(x*.07+2)-1.5*Math.sin(x*.23)-.8*Math.sin(x*.61)));
  for(let x=0;x<w;x++)for(let y=fl[x];y<H;y++){const dd=y-fl[x];set(x,y,dd===0?RAMP.rock[4]:dd<4?rp(RAMP.rock,.75-dd*.05,x,y):rp(RAMP.rock,.45-dd*.006+((x*7+y*13)%23===0?.2:0),x,y))}
  const wx=pad+34;for(let y=P-12;y<P;y++)for(let x=wx;x<wx+34;x++){const brick=((y-(P-12))%4===0)||((x-wx+(Math.floor((y-P)/4)%2)*4)%8===0);set(x,y,brick?RAMP.rock[1]:rp(RAMP.rock,.7-(y-(P-12))*.02,x,y))}
  for(let i=0;i<4;i++){const px=Math.max(8,pad-150)+i*26;const base=fl[px+4];for(let y=0;y<16;y++)for(let x=0;x<11;x++){const hx=x-6.5,hy=y-3;const head=hx*hx+hy*hy<7;const body=y>5&&y<16&&x>1&&x<10-(y>11?0:1);if(head||body)set(px+x,base-16+y,head&&x>6?'#3a2618':'#22150e')}for(let k=0;k<14;k++)set(px+11+k,base-1+(k%3===1?-1:0),k%3===0?'#7a7a88':'#55556a')}
  for(let k=0;k<5;k++)for(let y=0;y<3;y++)set(pad-30+k*2,P-30-y+(k%2),'#55556a');
  gg.putImageData(id,0,0);c.padY=P;c.light=[wx+52,P];return c}

/* ================= sound ================= */
const AU={ctx:null,on:true,init(){if(!this.ctx){try{this.ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()},
  t(f,d=.12,type='sine',v=.06,slide=0,delay=0){if(!this.on||!this.ctx)return;try{const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f*slide),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.05)}catch(e){}},
  noise(d=1,v=.08,f=500,f2=0){if(!this.on||!this.ctx)return;try{const c=this.ctx,n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;s.buffer=b;fl.type='lowpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(c.destination);s.start(t)}catch(e){}},
  tick(){this.t(620,.05,'square',.025)},go(){this.t(880,.09,'square',.035);this.t(1320,.12,'square',.03,0,.08)},
  plop(){this.t(320,.35,'square',.035,3.2);this.noise(.4,.05,2500,600)},wrong(){this.t(160,.22,'sawtooth',.04,.7)},
  pass(i){this.t(300+i*90,.06,'triangle',.045)},miss(){this.t(500,.6,'sine',.07,.4)},click(){this.t(500,.05,'square',.02)},
  liftoff(){this.noise(2.8,.14,700,160);this.t(70,2.4,'sawtooth',.045,.6)},
  land(k){const n=[523,659,784,1047,1319,1568,2093];for(let i=0;i<=k+1;i++)this.t(n[i],.32,'triangle',.06,0,i*.075);this.t(1800,.5,'sine',.03,1.3,.1)}};
try{AU.on=localStorage.getItem('thrillion:mute')!=='1'}catch(e){}

/* ================= stage ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const muteBtn=$('#mute');const paintMute=()=>{muteBtn.innerHTML=SPK(AU.on);muteBtn.setAttribute('aria-pressed',String(!AU.on))};paintMute();
muteBtn.onclick=()=>{AU.on=!AU.on;try{localStorage.setItem('thrillion:mute',AU.on?'0':'1')}catch(e){}AU.init();AU.click();paintMute()};
const stage=$('#stage'),g=stage.getContext('2d'),world=$('#world'),marks=$('#marks'),lines=$('#lines'),you=$('#you');
const MARKS=[[40,'the fire behind the prisoners'],[300,'THE STEEP AND ROUGH ASCENT',1],[700,'eyes ache: the firelight was easier'],[1000,'Aristotle: the Prime Mover, unmoved'],[1500,'Anselm: that than which nothing greater'],[2000,'THE DARK PASSAGE',1],[2500,'Augustine: our heart is restless'],[3000,'Aquinas: the Five Ways'],[3500,'Boethius: an eternal present'],[4000,'Kant: the moral law within'],[4500,'Paley: a watch found on a heath'],[5000,'FIRST GLIMMER OF DAYLIGHT',1],[5500,'Hick: a vale of soul-making'],[6000,'Otto: the numinous, tremendous and fascinating'],[6500,'the light grows dazzling'],[7000,'THE CAVE MOUTH · the Form of the Good',1]];
let W,H,PX=2,cw,ch,img,buf,camX=0,camY=0,camXT=0,camYT=0,CX0=260,CAVE_W=200,XM=460,BW=40,stars=[],trees=[],props;
const PX_=a=>CX0+a;
const altOf=wx=>wx-CX0;
const st={phase:'title',mode:'daily',dive:[],i:0,alt:0,altF:0,score:0,res:[],end:0,drop:null,launch:null,no:1,dispA:0,dispS:0};
const mas={x:0,y:0,tx:0,vx:0,step:0};
const RW=SP.rocket.width,RH=SP.rocket.height;
const parts=[];let swirl=null;
const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]};
const toI=c=>{const[r,g2,b]=Array.isArray(c)?c:hex(c);return 255<<24|b<<16|g2<<8|r};
const mixc=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k].map(Math.round);
const ROCK=RAMP.rock.map(toI),CAVEI=['#0e0a0b','#1a1213','#2c1a12','#4a2612','#743a16'].map(toI),EARTH=['#120c08','#1c130c','#2a1c12','#3a2818'].map(toI);
const GRASSN=['#0e2416','#163420','#22482a','#2e5e34'].map(hex),GRASSD=['#1f4f2c','#2e6b36','#3f8a40','#5aab4b'].map(hex);
const DARK=[14,10,11],FIREC=[150,72,24],DAYC=[255,242,208],SKYT=hex('#8cc8f0'),SKYH=hex('#fff4dc');
const dq=(arr,v,x,y)=>{v=Math.max(0,Math.min(.9999,v));const f=v*(arr.length-1),i=Math.floor(f);return arr[Math.min(arr.length-1,i+(f-i>(B4[y&3][x&3]+.5)/16?1:0))]};
function gY(wx){if(wx<CX0)return 0;const a=wx-CX0,k=Math.min(1,a/80);return Math.round(-Math.min(a,7000)*.03-k*(4*Math.sin(wx*.021)+2*Math.sin(wx*.067)))}
function ceilY(wx){const sp=Math.pow(Math.max(0,Math.sin(wx*.093)),9)*16+Math.pow(Math.max(0,Math.sin(wx*.041+2)),12)*10;let c=gY(wx)-(112+14*Math.sin(wx*.013)+8*Math.sin(wx*.047))+sp;if(wx>XM-40)c-=(wx-(XM-40))**2*.02;return c}
function hillY(wx){return gY(wx)-(XM+110-wx)*1.6}
function layout(){W=innerWidth;H=innerHeight;cw=Math.ceil(W/PX);ch=Math.ceil(H/PX);stage.width=cw;stage.height=ch;stage.style.width=cw*PX+'px';stage.style.height=ch*PX+'px';
  img=g.createImageData(cw,ch);buf=new Uint32Array(img.data.buffer);XM=PX_(7000);
  let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;stars=[];
  trees=[];for(let a=7110;a<7900;a+=60+Math.floor(r()*90))trees.push({x:PX_(a),s:r(),k:0});
  props=caveProps();
  marks.innerHTML=MARKS.map(([a,t,z],i)=>{const wx=PX_(a);return `<div class="mark${z?' z':''}" style="left:${wx*PX}px;top:${(gY(wx)-(z?96:80)-(i%2)*12)*PX}px">${t}</div>`}).join('')+[...Array(15)].map((_,i)=>{const a=100+i*500,wx=PX_(a);return `<div class="rl" style="left:${wx*PX}px;top:${(gY(wx)+5)*PX}px">${a.toLocaleString()} m</div>`}).join('');
  if(st.phase==='drop'||st.phase==='land')drawLines();aim(true)}
function caveProps(){const w=200,h=40,c=document.createElement('canvas');c.width=w;c.height=h;const gg=c.getContext('2d');
  for(let i=0;i<4;i++){const px=8+i*24;gg.fillStyle='#1b100a';gg.beginPath();gg.arc(px+5,h-14,3.2,0,6.283);gg.fill();gg.fillRect(px+1,h-11,9,11);gg.fillStyle='#2e1c10';gg.fillRect(px+1,h-11,2,11);gg.fillStyle='#6a6a7a';for(let k=0;k<12;k+=3)gg.fillRect(px+10+k,h-2,2,1)}
  const wx=118;for(let y=0;y<12;y++)for(let x=0;x<30;x++){const brick=(y%4===0)||((x+(Math.floor(y/4)%2)*4)%8===0);gg.fillStyle=brick?'#24180f':(y<2?'#5a3e28':'#3d2a1c');gg.fillRect(wx+x,h-12+y,1,1)}
  for(const[ox,oy]of[[124,-2],[136,-4]]){gg.fillStyle='#120b08';gg.fillRect(wx+ox-118,h-12+oy-8,3,8);gg.fillRect(wx+ox-120,h-12+oy-12,7,4)}
  return c}
const NT=(()=>{const S=256,a=new Float32Array(S*S);const oct=(cell,amp,seed)=>{let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;const n=S/cell,gv=[];for(let i=0;i<n*n;i++)gv.push(r());const v=(i,j)=>gv[((j%n+n)%n)*n+((i%n+n)%n)];
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const gx=x/cell,gy=y/cell,x0=Math.floor(gx),y0=Math.floor(gy),fx=gx-x0,fy=gy-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);const t0=v(x0,y0)+(v(x0+1,y0)-v(x0,y0))*sx,b0=v(x0,y0+1)+(v(x0+1,y0+1)-v(x0,y0+1))*sx;a[y*S+x]+=(t0+(b0-t0)*sy)*amp}};
  oct(64,.42,3);oct(32,.26,7);oct(16,.16,11);oct(8,.1,13);oct(4,.06,17);return a})();
const nz=(x,y)=>NT[(y&255)*256+(x&255)];
const RW8=['#060408','#140d10','#261813','#3e2619','#5e3a22','#87552e','#b77c43','#e8b06a'].map(toI);
const RC8=['#05060b','#10131b','#1d2230','#2f3647','#485062','#6a7384','#959dab','#ccd1d8'].map(toI);
const HILL1=hex('#9cc0dc'),HILL2=hex('#6f9a7c');
function texR(wx,wy){let t=nz(wx,wy)*.62+nz((wx>>2)+57,wy*2)*.38;const c=nz(wx*2+77,wy*2+33);if(Math.abs(c-.5)<.006)t*=.6;return t}
const hsh=n=>{n=(n^61)^(n>>>16);n=n+(n<<3);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);n=n^(n>>>15);return(n>>>0)/4294967296};
function spk(p,w,seed){const c=Math.floor(p/w),f=p/w-c,tri=1-Math.abs(f-.5)*2;return Math.pow(tri,1.5)*hsh(c*7919+seed)*(.35+.65*hsh(c*104729+seed*3))}
const spike=(p,w,seed)=>Math.max(spk(p,w,seed),.65*spk(p+w*.37,w*.46,seed+11),.4*spk(p+w*.71,w*.27,seed+23));
const LAY=[['#4a3c74','#664a78','#9c6470'],['#382c62','#523c6a','#885a62'],['#271f4c','#422e5a','#744a52'],['#17122e','#2e2040','#5a3638'],['#08060f','#140c14','#24140f']].map(r=>r.map(hex));
const RIM=hex('#6c5aa8'),RIMW=hex('#e8a060'),DAYP=[hex('#d8d4e8'),hex('#bdb8d6'),hex('#9e98c0'),hex('#7a7498'),hex('#3a3650')];
function paintBG(t){const cx=Math.round(camX),cy=Math.round(camY),fl=.9+.1*Math.sin(t*.011)*Math.sin(t*.017);
  const LS=[{x:CX0-26,y:-14,r:190,i:1.4*fl}];for(let a=500;a<=6500;a+=500){const wx=PX_(a);if(wx>cx-90&&wx<cx+cw+90)LS.push({x:wx,y:gY(wx)-64,r:84,i:1.1*fl})}
  if(st.phase!=='results'){const[tx,ty]=torchW();LS.push({x:tx,y:ty,r:100,i:1.2*fl})}
  if(st.drop&&st.drop.cx)LS.push({x:st.drop.cx,y:st.drop.cy,r:76,i:1});
  const rayK=Math.max(0,Math.min(1,(altOf(cx+cw/2)-5400)/1400));
  for(let x=0;x<cw;x++){const wx=cx+x,a=altOf(wx),gy=gY(wx),cl=ceilY(wx),hl=hillY(wx),inCave=wx<XM;
    const dayK=Math.pow(Math.max(0,Math.min(1,(a-4900)/2100)),1.4);
    const P=LAY.map((r,li)=>r.map(c=>toI(mixc(c,DAYP[li],dayK*(li===4?.3:li===3?.45:.85))))),rim=toI(mixc(RIM,[240,236,250],dayK*.7)),rimW=toI(RIMW);
    const Lc=LS.filter(l=>Math.abs(l.x-wx)<l.r);
    const p1=Math.round(cx*.5)+x,p2=Math.round(cx*.75)+x,pf=Math.round(cx*1.35)+x;
    const t1=spike(p1,46,1)*58,b1=spike(p1+999,52,2)*34,t2=spike(p2,64,3)*78,b2=spike(p2+555,70,4)*52,fgB=inCave?spike(pf,96,5)*70:0,fgT=inCave?spike(pf+333,120,6)*46:0;
    const S9=[];if(!inCave||wx>XM-80)for(let k=0;k<=8;k++)S9.push(toI(mixc(SKYT,SKYH,k/8)));const skyTop=gy-ch*1.15;
    const h1=gy-(46+30*nz((Math.round(cx*.35)+x)>>1,300)),h2=gy-(20+22*nz((Math.round(cx*.6)+x),400)),gI=GRASSD.map(toI);
    for(let y=0;y<ch;y++){const wy=cy+y,i=y*cw+x,bay=(B4[wy&3][x&3]+.5)/16;let li=-1,col=0;
      if(inCave&&(y>=ch-fgB||y<fgT)){buf[i]=P[4][0];continue}
      if(wx<BW)li=3;
      else if(wy>=gy){if(inCave||wx<XM+110){const d=wy-gy;if(d===0){buf[i]=rim;continue}li=3}else{const d=wy-gy;buf[i]=d===0?gI[3]:d<5?dq(gI,.75-d*.1,wx,wy):dq(EARTH,.95-(d-5)*.03,wx,wy);continue}}
      else if(wx<XM-40&&wy<cl){if(cl-wy<1){buf[i]=rim;continue}li=3}
      else if(wx>=XM-40&&wx<XM+110&&wy<cl&&wy>hl){li=3}
      else if(inCave&&wy>=cl&&!(wx>XM-80&&bay<(wx-(XM-80))/80)){li=(wy<cl+t2||wy>gy-b2)?2:(wy<cl+t1||wy>gy-b1)?1:0}
      else{if(wy>h2){buf[i]=dq([toI(mixc(HILL2,[255,255,255],.1)),toI(HILL2),toI(mixc(HILL2,[0,0,0],.2))],(wy-h2)/30,wx,wy);continue}if(wy>h1){buf[i]=toI(mixc(HILL1,SKYH,.25));continue}
        const k=Math.max(0,Math.min(.9999,(wy-skyTop)/(gy-skyTop)))*8,lv=Math.floor(k);buf[i]=(k-lv)>bay&&lv<8?S9[lv+1]:S9[lv];continue}
      let b=0;for(const l of Lc){const dx=wx-l.x,dy=wy-l.y,d2=dx*dx+dy*dy;if(d2<l.r*l.r){const q=1-Math.sqrt(d2)/l.r;b+=q*q*l.i}}
      if(li<=1&&rayK>0&&((wx+Math.round(wy*1.25))&55)<6)b+=.45*rayK;
      const s=b>.72+bay*.2?2:b>.22+bay*.18?1:0;if(li===3&&s===0&&((wy+Math.round(9*Math.sin(wx*.031)+5*Math.sin(wx*.11)))%27===0)&&hsh((wx>>2)*131+(wy>>3))<.55){buf[i]=P[3][1];continue}buf[i]=P[li][s]}}
  g.putImageData(img,0,0)}
const SIL=[SP.shadow,SP.owl].map(s=>{const c=document.createElement('canvas');c.width=s.width*2;c.height=s.height*2;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(s,0,0,c.width,c.height);q.globalCompositeOperation='source-in';q.fillStyle='#07040a';q.fillRect(0,0,c.width,c.height);return c});
function spr(c,x,y){g.drawImage(c,Math.round(x),Math.round(y))}
const TREEN=mk(14,22,(u,v,x,y)=>{if(v>15&&Math.abs(u-7)<.9)return '#0a0c14';const dx=(u-7)/6,dy=(v-8)/8;if(dx*dx+dy*dy<=1)return rp(['#070912','#0d1220','#152036'],sph(dx,dy),x,y);return null});
const TREED=mk(14,22,(u,v,x,y)=>{if(v>15&&Math.abs(u-7)<.9)return u<7?'#6b4a2e':'#4a311c';const dx=(u-7)/6,dy=(v-8)/8;if(dx*dx+dy*dy<=1)return rp(RAMP.leaf,sph(dx,dy)*1.1,x,y);return null});
function draw(t){const cx=Math.round(camX),cy=Math.round(camY);paintBG(t);
  {const wx=PX_(7230),c=SP.sunBig;spr(c,wx-cx-c.width/2,gY(wx)-150-cy)}
  [[7150,180,0],[7400,240,2],[7650,200,1]].forEach(([a,h,k],i)=>{const c=SP.clouds[k],wx=PX_(a)+((t*.004*(i%2?1:-1))%120),x=wx-cx;if(x>cw||x+c.width<0)return;spr(c,x,gY(PX_(a))-h-cy)});
  for(let a=500;a<=6500;a+=500){const wx=PX_(a),x=wx-cx;if(x<-20||x>cw+20)continue;const y=gY(wx)-62-cy;g.fillStyle='#24180f';g.fillRect(x-1,y,3,9);g.fillRect(x-3,y,7,2);const F=SP.fl[Math.floor(t/90+a)%3];spr(F,x-F.width/2,y-F.height+1)}
  for(const tr of trees){const x=tr.x-cx;if(x<-30||x>cw+30)continue;const c=TREED;spr(c,x-c.width/2,gY(tr.x)-c.height+2-cy)}
  {const px=CX0-226-cx;if(px<cw&&px+props.width>0)spr(props,px+60,-props.height-cy+1)}
  {for(let i=0;i<2;i++){const sx=BW+10+i*44+Math.sin(t*.0017+i)*5-cx,sy=-72-cy+Math.sin(t*.0023+i*2)*3;if(sx<cw&&sx>-40){g.globalAlpha=.7;spr(SIL[i],sx,sy);g.globalAlpha=1}}}
  const fr=Math.floor(t/90)%3;
  {const fx=CX0-26-cx;if(fx>-30&&fx<cw+30){const F=SP.fire[fr];spr(F,fx-F.width/2,-F.height+2-cy);if(Math.random()<.25)parts.push({kind:'ex',x:CX0-26+(Math.random()-.5)*10,y:-F.height*.6,vx:(Math.random()-.5)*14,vy:-20-Math.random()*30,life:.6+Math.random()*.8,age:0,s:Math.random()<.3?2:1})}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];if(p.back)drawP(p,cx,cy)}
  if(st.phase!=='results'){const moving=Math.abs(mas.vx)>4,wf=Math.floor(mas.step*2)&3,bob=moving&&(wf&1)?-1:0,c=moving?SP.walkF[wf]:SP.rocket;
    const rx0=Math.round(mas.x-RW/2-cx),ry0=Math.round(gY(Math.round(mas.x))-RH-cy+bob+1);const F=(moving?SP.FL:SP.fl)[fr];spr(F,rx0+TORCH[0]-F.width/2,ry0+TORCH[1]-F.height+1);spr(c,rx0,ry0)}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];if(!p.back)drawP(p,cx,cy)}
  for(let i=rings.length-1;i>=0;i--){const R0=rings[i],k=(t-R0.t0)/700;if(k>=1){rings.splice(i,1);continue}const r=8+k*70,ccx=Math.round(R0.x-cx),ccy=Math.round(R0.y-cy);g.fillStyle=R0.c;for(let a=0;a<128;a++){const an=a/128*6.283,x=Math.round(ccx+Math.cos(an)*r*.6),y=Math.round(ccy+Math.sin(an)*r*1.1);if(1-k>th(x,y))g.fillRect(x,y,1,1)}}
  if(swirl){const k=(t-swirl.t0)/1600;if(k>=1)swirl=null;else{const c=TS[swirl.tier];g.globalAlpha=k<.75?1:1-(k-.75)/.25;for(let i=0;i<6;i++){const a=i/6*6.283+k*5.5,r=16+k*56;spr(c,swirl.x-cx+Math.cos(a)*r-c.width/2,swirl.y-cy+Math.sin(a)*r*.7-c.height/2)}g.globalAlpha=1}}
  you.style.opacity=0}
function drawP(p,cx,cy){const k=p.age/p.life;if(p.kind==='smoke'){const r=p.r,px=Math.round(p.x-cx),py=Math.round(p.y-cy),dens=1-k;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){if(x*x+y*y>r*r)continue;if(dens<th(px+x,py+y))continue;g.fillStyle=rp(RAMP.smoke,.95-(y+r)/(2*r)*.6,px+x,py+y);g.fillRect(px+x,py+y,1,1)}return}
  g.fillStyle=p.kind==='ex'?RAMP.fire[Math.max(0,5-Math.floor(k*6))]:p.c;if(p.kind!=='ex')g.globalAlpha=1-k;g.fillRect(Math.round(p.x-cx),Math.round(p.y-cy),p.s,p.s);g.globalAlpha=1}
function torchW(){return[mas.x-RW/2+TORCH[0],gY(Math.round(mas.x))-RH+TORCH[1]-6]}
function emitEx(n,pw){const[tx,ty]=torchW();for(let i=0;i<n;i++)parts.push({kind:'ex',back:true,x:tx+(Math.random()-.5)*4,y:ty,vx:(Math.random()-.5)*14*pw-mas.vx*.3,vy:-(14+Math.random()*26)*pw,life:.25+Math.random()*.35*pw,age:0,s:Math.random()<.3?3:2})}
function smoke(n){for(let i=0;i<n;i++)parts.push({kind:'smoke',back:true,x:mas.x+(Math.random()-.5)*RW,y:gY(Math.round(mas.x))-3,vx:(Math.random()-.5)*50,vy:-4-Math.random()*8,life:1.2+Math.random(),age:0,r:3+Math.floor(Math.random()*4)})}
function burst(x,y,n,col,spd=50){spd*=AQ;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=spd*(.3+Math.random()*.7);parts.push({kind:'sp',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.6+Math.random()*.7,age:0,c:col,s:Math.random()<.3?2:1})}}
function stepParts(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.age+=dt;if(p.age>p.life){parts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.kind==='sp'){p.vx*=.95;p.vy*=.95}if(p.kind==='smoke'){p.vx*=.97;if(Math.random()<dt*3)p.r++}}}
function aim(now){const cur=st.dive[st.i],dockTop=(H-(cur&&cur.p.w?136:184))/PX;let fx=.3,gyS=dockTop-14,ax=PX_(st.alt);
  if(st.phase==='title'||st.phase==='launch0'){ax=PX_(0);fx=.62;gyS=ch*(H<700?.6:.64)}
  else if(st.phase==='launch'){ax=PX_(st.altF);fx=.4}
  else if(st.phase==='count'||st.phase==='answer'){fx=.24}
  else if(st.phase==='reveal'||st.phase==='land'){fx=.5;gyS=ch*.86}
  else if(st.phase==='results'){fx=.5;gyS=ch*.8}
  if(st.phase!=='launch'&&st.phase!=='drop'&&st.phase!=='land')mas.tx=ax;
  camXT=ax-cw*fx;camYT=gY(Math.round(ax))-gyS;if(now){camX=camXT;camY=camYT;mas.x=mas.tx}}
/* ================= loop ================= */
let last=performance.now(),shake=0;const rings=[];
function loop(t){requestAnimationFrame(loop);try{tick(t)}catch(e){console.error(e)}}
function tick(t){const dt=Math.min(.05,(t-last)/1000);last=t;
  if(st.launch){const Lc=st.launch,k=Math.max(0,Math.min(1,(t-Lc.t0)/Lc.dur)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;st.altF=100*e;mas.tx=PX_(st.altF);camXT=mas.tx-cw*.4;camYT=gY(Math.round(mas.tx))-ch*.62;if(k<.2&&Math.random()<.4)smoke(1);if(k>=1){st.launch=null;st.alt=100;st.altF=100;Lc.done()}}
  if(st.drop){const d=st.drop,k=Math.max(0,Math.min(1,(t-d.t0)/d.dur)),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,x=d.x0+(d.x1-d.x0)*e,y=gY(Math.round(x))-52;d.chip.style.left=x*PX+'px';d.chip.style.top=y*PX+'px';d.cx=x;d.cy=y;camXT=x-cw*.62;camYT=gY(Math.round(x))-ch*.72;
    for(let i=d.passed;i<d.tier;i++){if(x>=PX_(st.alt+TIERS[i].p*10)){const l=lines.children[i];if(l){l.classList.remove('flash');void l.offsetWidth;l.classList.add('flash')}AU.pass(i);d.passed=i+1}}
    if(k>0&&k<1)for(let q=0;q<2;q++)parts.push({kind:'sp',x:x-10,y:y+(Math.random()-.5)*8,vx:-20-Math.random()*30,vy:(Math.random()-.5)*14,life:.4+Math.random()*.4,age:0,c:Math.random()<.5?'#ffc46a':'#ff8a4a',s:Math.random()<.3?2:1});
    mas.tx=Math.max(mas.tx,x-70);if(k>=1){st.drop=null;land(d)}}
  const kc=Math.min(1,dt*(st.drop||st.launch?6:3));camX+=(camXT-camX)*kc;camY+=(camYT-camY)*kc;
  shake=Math.max(0,shake-dt*18);const sh=shake>0?Math.round((Math.random()-.5)*shake):0;world.style.transform=`translate3d(${(-Math.round(camX)+sh)*PX}px,${-Math.round(camY)*PX}px,0)`;stage.style.transform=`translateX(${sh*PX}px)`;
  const px0=mas.x,dx=mas.tx-mas.x,sp=st.launch?1e9:Math.min(Math.abs(dx)*2.4,160);mas.x=st.launch?mas.tx:mas.x+Math.sign(dx)*Math.min(Math.abs(dx),sp*dt);mas.vx=(mas.x-px0)/Math.max(dt,.001);mas.step+=Math.abs(mas.vx)*dt/9;
  if(st.phase!=='title'&&st.phase!=='launch0')emitEx(Math.random()<.5?1:0,.6);
  if(Math.random()<dt*2.2){const wx=Math.round(camX+Math.random()*cw);if(wx<XM-40&&wx>BW)parts.push({kind:'sp',x:wx,y:ceilY(wx)+2,vx:0,vy:150,life:Math.max(.1,(gY(wx)-ceilY(wx))/150),age:0,c:'#a8c4d8',s:1})}
  if(Math.random()<dt*6){const wx=camX+Math.random()*cw,a=altOf(wx);if(a>4800&&wx<XM){const yy=gY(Math.round(wx))-Math.random()*90;parts.push({kind:'sp',x:wx,y:yy,vx:4+Math.random()*6,vy:-3+Math.random()*2,life:2+Math.random()*2,age:0,c:'#fff2d0',s:1})}}
  stepParts(dt);
  if(st.phase==='answer'){const left=Math.max(0,st.end-t),s=Math.ceil(left/1000);$('#secs').textContent=s;$('#dial').style.setProperty('--p',left/25000);$('#bar').style.width=left/250+'%';const low=s<=5;$('#dial').classList.toggle('low',low);$('#dock').style.setProperty('--dc',low?'#e2553f':'#e0b44a');
    if(s!==st.lastS){st.lastS=s;if(low&&s>0)AU.tick()}if(left<=0)timeout()}
  const shownA=st.launch?st.altF:st.alt;if(Math.round(st.dispA)!==Math.round(shownA)){st.dispA+=(shownA-st.dispA)*Math.min(1,dt*(st.launch?20:4));if(Math.abs(shownA-st.dispA)<1)st.dispA=shownA;$('#hd').textContent=km(st.dispA)}
  if(st.dispS!==st.score){st.dispS+=Math.sign(st.score-st.dispS)*Math.max(1,Math.round(Math.abs(st.score-st.dispS)*dt*4));$('#hs').textContent=st.dispS}
  draw(t)}


/* ================= Claude judge (autocorrect + rarity for unknown answers) =================
   Artifact: Claude in the page (sample capability). Website: POST /api/judge (server holds the API key). */
let SAMPLE=null,AIOFF=false;const HAS_CLAUDE=!!(window.claude&&window.claude.use);
try{if(HAS_CLAUDE)window.claude.use('sample').then(s=>{SAMPLE=s}).catch(()=>{})}catch(e){}
const SITE=!HAS_CLAUDE&&/^https?:/.test(location.protocol);
const aiOn=()=>!AIOFF&&(SAMPLE||SITE);
function within(p,ms){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))])}
async function aiAsk(kind,p,input){const prompt=aiPrompt(kind,p.q,input);if(!prompt)return null;
  if(SAMPLE){const o={modelTier:'quick',model:'claude-haiku-5-5'};if(SAMPLE.json)return await within(SAMPLE.json(prompt,o),9000);const r=await within(SAMPLE(prompt,o),9000);const m=(r.text||'').match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}
  if(SITE){const r=await within(fetch('/api/judge',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,q:p.q,input:input.trim().slice(0,80)})}),9000);if(r.status>=400&&r.status!==429){AIOFF=true;return null}if(!r.ok)return null;const j=await r.json();return j&&j.result||null}
  return null}
async function judgeAsync(p,input,busy){const r=judge(p,input);if(r.ok||!aiOn()||!input.trim())return r;
  const kind=p.w&&r.code==='nomatch'?'word':!p.w&&r.code==='lex'?'num':null;if(!kind)return r;
  const ck='thrillion:ai:'+p.q+'|'+input.trim().toLowerCase();const hit=ls.get(ck);if(hit)return hit;
  busy();let v=null;try{v=await aiAsk(kind,p,input)}catch(e){v=null}
  if(!v||typeof v!=='object')return r;let out=r;
  if(kind==='word'){if(v.match){const e=p.E.find(e=>!e.bad&&e.name===v.match)||matchW(p,String(v.match));if(e&&!e.bad)out={ok:true,t:e.t,shown:e.name,note:''}}
    else if(v.valid===true&&v.name){const t=Math.max(0,Math.min(5,Math.round(+v.tier||0)));out={ok:true,t,shown:String(v.name).slice(0,60),note:'judged by Claude'}}
    else if(v.valid===false)out={ok:false,why:String(v.why||r.why).slice(0,120)}}
  else{if(typeof v.expr==='string'&&v.expr.length<80){const r2=judge(p,v.expr);out=r2.ok?{...r2,shown:input.trim(),note:`read as ${v.expr}${r2.note?' · '+r2.note:''}`}:{...r2,why:`Read as ${v.expr}: ${r2.why}`}}else out={ok:false,why:"I couldn't turn that into a number. Try digits."}}
  ls.set(ck,out);return out}

/* ================= flow ================= */
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function today(){const d=new Date();return{key:`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`,no:Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(2026,11,1))/864e5)+1}}
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const shuf=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function makeDive(seed){const r=rng(seed);return shuf(WORD,r).slice(0,7).map(p=>({p,deepPick:p.w?(()=>{const ks=p.E.filter(e=>e.t===5);return ks[Math.floor(r()*ks.length)].name})():p.deep}))}
const zone=a=>a<300?'still beside the fire':a<2000?'on the steep, rough ascent':a<5000?'deep in the dark passage':a<7000?'where daylight leaks in':'out into the full light of the sun';
const km=a=>Math.round(a).toLocaleString()+' m';
const T0=today();$('#diveno').textContent=`DAY ${T0.no}`;$('#stub').textContent=`DIES ${T0.no}`;$('#mdate').textContent=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long'});
function paintBest(){const b=ls.get('thrillion:best');$('#bestm').textContent=b?`BEST ${b} PTS`:'BEST —'}paintBest();
$('#tierkey').innerHTML=TIERS.map((t,i)=>`<span>${timg(i,Math.min(TS[i].width*2,46))}</span><b style="color:${t.k}">${t.n.toUpperCase()}</b><span style="color:${t.k}">${t.p}</span>`).join('');
function show(id){document.body.classList.toggle('rv',id==='#reveal'||id==='#results');document.body.classList.toggle('ttl',id==='#title'||id==='#how');for(const s of ['#title','#reveal','#results','#how'])$(s).classList.toggle('on',s===id);if(id==='#title')$('#hud').hidden=true}
function popBox(id){const b=$(id).parentElement;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}
function hud(){$('#sqs').innerHTML=st.dive.map((_,i)=>{const r=st.res[i];return `<i class="${i===st.i&&!r?'cur':''}" style="${r?`background:${r.t<0?'#2a2f45':TIERS[r.t].c};box-shadow:0 0 6px ${r.t<0?'transparent':TIERS[r.t].c}`:''}"></i>`}).join('');$('#pl').textContent=!st.dive.length?'SEVEN QUESTIONS':st.i<7?`QUESTION ${st.i+1} OF 7`:'ASCENT COMPLETE'}
function drawLines(){lines.innerHTML=TIERS.map((t,i)=>{const wx=PX_(st.alt+t.p*10),g0=gY(Math.round(wx)),top=g0-(92+(i%3)*26);return `<div class="tl" style="left:${wx*PX}px;top:${top*PX}px;height:${(g0-top)*PX}px;--c:${t.c}"><span>${timg(i,Math.min(tw(i)*1.6,32))}${t.n.toUpperCase()} · ${t.p}</span></div>`}).join('')}
function setDailyBtn(){$('#go').textContent=ls.get('thrillion:'+today().key)?'Today’s record':'Begin the ascent'}

function start(mode){AU.init();AU.click();st.mode=mode;let seed;clearTimeout(st.tm);clearInterval(st.iv);
  if(mode==='daily'){const t=today(),done=ls.get('thrillion:'+t.key);st.no=t.no;st.dive=makeDive(+t.key);if(done){st.res=done.res;st.score=done.score;st.alt=done.depth;st.dispA=st.alt;st.dispS=st.score;st.phase='results';aim(true);results();return}seed=+t.key}
  else{seed=(Math.random()*2**31)|0;st.no=(ls.get('thrillion:endless')||0)+1;ls.set('thrillion:endless',st.no);st.dive=makeDive(seed)}
  st.i=0;st.alt=0;st.altF=0;st.score=0;st.res=[];st.dispA=0;st.dispS=0;$('#hd').textContent='0 m';$('#hs').textContent='0';lines.innerHTML='';
  st.phase='launch0';show(null);$('#hud').hidden=false;hud();aim(true);
  const pill=$('#pill'),seq=['3','2','1','Unchained!'];let i=0;pill.className='big on';
  const step=()=>{pill.textContent=seq[i];if(i<3)AU.tick();else{AU.go();AU.liftoff()}
    if(i===3){st.phase='launch';smoke(12);st.launch={t0:performance.now()+150,dur:3200,done:()=>{pill.className='';nextPrompt()}};return}i++;st.tm=setTimeout(step,700)};step()}
function nextPrompt(){const {p}=st.dive[st.i];st.phase='count';show(null);$('#hud').hidden=false;hud();lines.innerHTML='';
  $('#pn').textContent=`QUESTION ${st.i+1} OF 7`;typeQ(p.q);$('#ans').placeholder=p.w?'type one answer…':'a number or expression…';
  $('#keys').innerHTML=p.w?'':['π','√','^','/','(',')','!','e'].map(k=>`<button type="button" data-k="${k}" aria-label="insert ${k}">${k}</button>`).join('');$('#keys').classList.toggle('on',!p.w);
  const card=$('#card');card.classList.remove('on','out');void card.offsetWidth;card.classList.add('on');$('#dock').classList.remove('on');$('#err').classList.remove('on');
  aim();
  let n=3;const pill=$('#pill');pill.className='on';pill.innerHTML=`eyes adjusting · the clock starts in <b>${n}</b>`;AU.tick();
  clearInterval(st.iv);st.iv=setInterval(()=>{n--;if(n>0){pill.innerHTML=`eyes adjusting · the clock starts in <b>${n}</b>`;AU.tick();return}clearInterval(st.iv);pill.className='';openDock()},850)}
function typeQ(q){const el=$('#pq');clearInterval(st.tw);let i=0;el.innerHTML='<span></span><i class="cur"></i>';const sp=el.firstChild;st.tw=setInterval(()=>{i++;sp.textContent=q.slice(0,i);if(i%3===0)AU.t(1200+Math.random()*300,.02,'square',.012);if(i>=q.length){clearInterval(st.tw);setTimeout(()=>{const c=el.querySelector('.cur');c&&c.remove()},900)}},18)}
function openDock(){st.phase='answer';st.tries=0;st.res3=false;paintTries();$('#dock').classList.remove('busy');const a=$('#ans');a.value='';a.disabled=false;$('#divebtn').disabled=false;$('#dock').classList.add('on');a.focus({preventScroll:true});st.end=performance.now()+25000;st.lastS=25;AU.go()}
function timeout(){if(st.phase!=='answer')return;const v=$('#ans').value;if(v.trim()){const r=judge(st.dive[st.i].p,v);if(r.ok)return accept(r)}st.res3=false;accept(null)}
async function submit(e){e&&e.preventDefault();if(st.phase!=='answer')return;const val=$('#ans').value;if(!val.trim())return;
  let left=0;const busy=()=>{left=Math.max(0,st.end-performance.now());st.phase='checking';$('#dock').classList.add('busy');$('#ans').disabled=true};
  const r=await judgeAsync(st.dive[st.i].p,val,busy);
  if(st.phase==='checking'){st.phase='answer';st.end=performance.now()+left;$('#dock').classList.remove('busy');$('#ans').disabled=false;$('#ans').focus({preventScroll:true})}
  if(st.phase!=='answer')return;
  if(!r.ok){st.tries++;paintTries();const er=$('#err');er.textContent=r.why;er.classList.remove('on');void er.offsetWidth;er.classList.add('on');const d=$('#dock');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');AU.wrong();
    if(st.tries>=3){st.res3=true;st.phase='struck';$('#ans').disabled=true;setTimeout(()=>{if(st.phase==='struck')accept(null)},700)}return}accept(r)}
function paintTries(){$('#tries').innerHTML=[0,1,2].map(i=>`<i class="${i<st.tries?'x':''}"></i>`).join('')}
function accept(r){st.phase='drop';$('#ans').disabled=true;$('#ans').blur();$('#dock').classList.remove('on');const cd=$('#card');cd.classList.add('out');setTimeout(()=>cd.classList.remove('on','out'),350);
  st.res[st.i]=r?{q:st.dive[st.i].p.q,a:r.shown,t:r.t,note:r.note}:{q:st.dive[st.i].p.q,a:'',t:-1,note:''};
  if(!r){AU.miss();setTimeout(reveal,500);return}
  AU.plop();const chip=document.createElement('div');chip.className='chip zip';chip.style.setProperty('--c',TIERS[r.t].c);chip.textContent=`“${r.shown}” ▸`;const x0=PX_(st.alt)+16,y0=gY(Math.round(x0))-52;chip.style.left=x0*PX+'px';chip.style.top=y0*PX+'px';drawLines();lines.appendChild(chip);const[tx,ty]=torchW();burst(tx,ty,14,'#ffd27a',30);
  st.drop={t0:performance.now()+420,dur:900+24*TIERS[r.t].p,x0,x1:PX_(st.alt+TIERS[r.t].p*10),tier:r.t,passed:0,chip}}
function land(d){st.phase='land';const T=TIERS[d.tier],l=lines.children[d.tier];l&&l.classList.add('hit');d.chip.classList.remove('zip');d.chip.classList.add('land');d.chip.textContent=d.chip.textContent.replace(' ▸','');const ly=gY(Math.round(d.x1))-52;
  burst(d.x1,ly,40,T.c,60);swirl={t0:performance.now(),tier:d.tier,x:d.x1,y:ly};AU.land(d.tier);
  st.alt+=T.p*10;st.score+=T.p;hud();popBox('#hs');popBox('#hd');shake=10;rings.push({x:d.x1,y:ly,t0:performance.now(),c:T.c});setTimeout(reveal,1350)}
function reveal(){st.phase='reveal';aim();lines.querySelectorAll('.chip').forEach(c=>c.remove());const r=st.res[st.i],{p,deepPick}=st.dive[st.i],last=st.i===6,T=r.t<0?null:TIERS[r.t];hud();
  const dj=judge(p,deepPick);st.res[st.i].deep=deepPick+(dj.ok?` · ${TIERS[dj.t].n}`:'');
  const big=i=>{const c=TS[i],k=Math.min(5,104/c.width,84/c.height);return timg(i,c.width*k)};const note=r.note&&r.note.replace(/\s/g,'')!==r.a.replace(/\s/g,'')?r.note:'';
  $('#reveal').innerHTML=(T?`<div class="rep paper" data-n="${st.i+1}" style="--c:${T.c};--k:${T.k}"><div class="photo">${big(r.t)}</div><div class="tn">${T.n.toUpperCase()}</div><div class="ra st" style="animation-delay:.55s">“${esc(r.a)}”</div><div class="rp st" style="animation-delay:.7s"><em>+<b id="ptsUp">0</b> PTS</em> · walk ${T.p*10} m</div><div class="rf st" style="animation-delay:.85s">${T.l}</div>${note?`<div class="rn st" style="animation-delay:1s">${esc(note)}</div>`:''}</div>`
    :`<div class="rep paper" data-n="${st.i+1}" style="--c:#8aa0c0;--k:#8aa0c0"><div class="tn">NO ASCENT</div><div class="rp"><em>+0 PTS</em> · ${st.res3?'three wrong answers':'the torch went out'}</div><div class="rf">A higher pick was waiting: <b>${esc(deepPick)}</b></div></div>`)+`<button class="btn" id="nx">${last?'See the record':'Walk on →'}</button>`;
  show('#reveal');$('#hud').hidden=false;if(T){const el=$('#ptsUp');let v=0;const iv=setInterval(()=>{v=Math.min(T.p,v+Math.ceil(T.p/12));el.textContent=v;if(v>=T.p)clearInterval(iv)},40)}const nx=$('#nx');nx.classList.add('st');nx.style.animationDelay='1.1s';setTimeout(()=>nx.focus({preventScroll:true}),50);
  nx.onclick=()=>{AU.click();lines.innerHTML='';if(last)finish();else{st.i++;nextPrompt()}}}
function finish(){if(st.mode==='daily'){const t=today();ls.set('thrillion:'+t.key,{res:st.res,score:st.score,depth:st.alt});setDailyBtn()}st.phase='results';results()}
function shareText(){return `THRILLION ${st.mode==='daily'?'#'+st.no:'∞ '+st.no}\n${st.res.map(r=>r.t<0?'⬛':TIERS[r.t].sq).join('')}\n${st.score} pts · ${km(st.alt)} · ${zone(st.alt)}`}
function results(){st.phase='results';st.i=7;lines.innerHTML='';show('#results');$('#hud').hidden=false;hud();aim();
  const best=Math.max(st.score,ls.get('thrillion:best')||0);ls.set('thrillion:best',best);
  $('#results').innerHTML=`<div class="rs paper"><div class="rh">${st.mode==='daily'?`DAY ${st.no} · RECORDED`:`UNLIMITED ASCENT ${st.no} · RECORDED`}</div>
    <div class="rd">${Math.round(st.alt).toLocaleString()}<small> m</small></div><div class="rz">you reached <b>${zone(st.alt)}</b></div>
    <div class="rsc">${st.score} PTS</div>
    <div class="sq">${st.res.map((r,i)=>`<i style="--c:${r.t<0?'#2a2f45':TIERS[r.t].c};animation-delay:${.2+i*.07}s"></i>`).join('')}</div>
    <ol class="list">${st.res.map((r,i)=>{const T=r.t<0?null:TIERS[r.t];return `<li class="it" style="--c:${T?T.c:'#4a5570'};--k:${T?T.k:'#6d6a5e'};animation-delay:${.35+i*.08}s"><span class="n">${i+1}</span><div><div class="q">${esc(r.q)}</div><div class="y">${T?`“${esc(r.a)}”`:'—'}</div>${r.deep?`<div class="dp">higher: ${esc(r.deep)}</div>`:''}</div><div class="t">${T?`<span class="ti">${timg(r.t,Math.min(TS[r.t].width*2,44))}</span>`:''}${T?`${T.n.toUpperCase()}<br>${T.p}`:'NO ASCENT'}</div></li>`}).join('')}</ol>
    <div class="row"><button class="btn" id="cp">Copy result</button><button class="btn alt" id="again">Walk again ∞</button></div>
    <div class="row r2"><button class="mini" id="up">▼ BACK TO THE CAVE</button><span class="meta">BEST ${best} PTS</span></div>
    <div class="fine">${st.mode==='daily'?'A new ascent appears at midnight. Unlimited climbs never run out.':'Every unlimited climb is a fresh draw of seven questions.'}</div></div>`;
  $('#results').scrollTop=0;
  $('#cp').onclick=async e=>{AU.click();const t=shareText(),b=e.currentTarget;try{await navigator.clipboard.writeText(t);b.textContent='Copied ✓'}catch(err){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');b.textContent='Copied ✓'}catch(x){b.textContent='Copy failed'}ta.remove()}};
  $('#again').onclick=()=>start('unlimited');$('#up').onclick=home}
function home(){AU.click();st.phase='title';st.alt=0;st.dispA=0;st.res=[];st.dive=[];lines.innerHTML='';show('#title');hud();paintBest();aim()}

$('#go').onclick=()=>start('daily');$('#unl').onclick=()=>start('unlimited');
$('#howbtn').onclick=()=>{AU.init();AU.click();show('#how')};$('#howx').onclick=()=>{AU.click();show('#title')};
$('#dock').addEventListener('submit',submit);
$('#keys').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();const a=$('#ans');if(a.disabled)return;const s=a.selectionStart??a.value.length,en=a.selectionEnd??s;a.value=a.value.slice(0,s)+b.dataset.k+a.value.slice(en);a.setSelectionRange(s+b.dataset.k.length,s+b.dataset.k.length);a.focus({preventScroll:true});AU.click()});
$('#ans').addEventListener('input',()=>$('#err').classList.remove('on'));
addEventListener('keydown',e=>{if(e.key==='Enter'&&st.phase==='reveal'&&document.activeElement!==$('#nx')){e.preventDefault();$('#nx').click()}});
if(window.visualViewport){const vv=window.visualViewport,fix=()=>{const off=Math.max(0,innerHeight-vv.height-vv.offsetTop);$('#dock').style.bottom=(16+off)+'px';$('#pill').style.bottom=(30+off)+'px'};vv.addEventListener('resize',fix);vv.addEventListener('scroll',fix)}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,120)});
layout();show('#title');aim(true);setDailyBtn();requestAnimationFrame(loop);
document.fonts&&document.fonts.ready.then(()=>{layout()});

