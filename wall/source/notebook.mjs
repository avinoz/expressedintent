// Draws the notebook and pencil onto the sofa: two more layers for room.js (note-fall, their shadow; note), and their depths on the end of depth.bin.
// usage, from the repo: node wall/source/notebook.mjs <folder that has puppeteer-core>      The pages are printed from the site itself, so run it again if they change.
import {createRequire} from 'module';import {pathToFileURL} from 'url';import http from 'http';import fs from 'fs';import path from 'path';
const r=createRequire(path.resolve(process.argv[2],'x.js'));const p=(await import(pathToFileURL(r.resolve('puppeteer-core')).href)).default;
const root=path.resolve('.'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg'};
const srv=http.createServer((q,a)=>{let f=path.join(root,decodeURI(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{a.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(b)})}).listen(0);
const b=await p.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
const g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));await g.setViewport({width:1300,height:800,deviceScaleFactor:2});
await g.goto(`http://127.0.0.1:${srv.address().port}/?plain`);
await g.evaluate(async()=>{document.body.innerHTML=`<div id="two" style="position:absolute;left:0;top:0;display:flex">${[document.getElementById('doodle').innerHTML,'<p>How <br>we work</p>'].map((h,i)=>`<div class="nb ${i?'front':''}" style="width:600px;height:790px;overflow:hidden">${h}</div>`).join('')}</div>`;await document.fonts.load('700 50px Caveat');await document.fonts.ready});
const shot=await (await g.$('#two')).screenshot({encoding:'base64'});
const SOFA=164801,old=384543;                          // where the sofa's depths start, and where the room's own depths end
const raw=fs.readFileSync('wall/room/depth.bin').subarray(0,old*2),d=[...new Uint16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)).subarray(SOFA,SOFA+375*173)];
const out=await g.evaluate(async(shot,d)=>{
  const opt={x:2235,y:1880,z:1330,yaw:-14};                        // the middle of the notebook on the seat, and how far it is turned: the same numbers as notebook.js and room.js
  const R=Math.PI/180,D=5118.75,c=Math.cos(4*R),s=Math.sin(4*R),C=Math.cos(2*R),S=Math.sin(2*R),M=[[c,0,s],[-S*s,C,S*c],[-C*s,-S,C*c]];
  const proj=P=>{const a=P[0]-1100,b=P[1]-1593,e=P[2],v=M.map(r=>r[0]*a+r[1]*b+r[2]*e),z=D-v[2];return[1300+1500*v[0]/z,984+1500*v[1]/z,z]};
  const depth=(x,y)=>{const i=(x-1460)/2,j=(y-976)/2,a=Math.floor(i),b=Math.floor(j),f=i-a,g=j-b,q=(i,j)=>d[j*375+i]/6;return(q(a,b)*(1-f)+q(a+1,b)*f)*(1-g)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*g};
  const room=(x,y,z)=>{const v=[(x-1300)/1500*z,(y-984)/1500*z,D-z];return[0,1,2].map(i=>M[0][i]*v[0]+M[1][i]*v[1]+M[2][i]*v[2]+[1100,1593,0][i])};
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
  const load=async u=>{const i=new Image;i.src=u;await i.decode();const k=Object.assign(document.createElement('canvas'),{width:i.width,height:i.height}).getContext('2d',{willReadFrequently:true});k.drawImage(i,0,0);return k.getImageData(0,0,i.width,i.height)};
  const pages=await load('data:image/png;base64,'+shot),sofa=await load('wall/room/sofa.webp');
  // the sun on the sofa's arm, read off its own picture, so the same patches fall across the pages
  const sun=(x,y)=>{let n=0,t=0;for(let b=-3;b<4;b++)for(let a=-3;a<4;a++){const i=(Math.round((y-976+b*1.5)*2.4)*sofa.width+Math.round((x-1460+a*1.5)*2.4))*4;t+=sofa.data[i+1]||0;n++}t/=n;const k=Math.min(1,Math.max(0,(t-78)/60));return k*k*(3-2*k)};
  // where things are: the same numbers as notebook.js
  const Z=.285,Y=opt.yaw*R,T=12,acr=[Math.cos(Y),0,-Math.sin(Y)],down=[Math.sin(Y),0,Math.cos(Y)],up=[0,-1,0],MIDP=[opt.x,opt.y-T*Z,opt.z];
  const spot=(x,y,h)=>[0,1,2].map(i=>MIDP[i]+Z*(x*acr[i]+(y-395)*down[i]+h*up[i]));
  const W=600,BEND=q=>58*Math.exp(-q/.15)-10.5*Math.sin(Math.PI*Math.min(1,q*1.02))-2*q,prof=[[0,0]];          // and the same bend
  for(let u=.5;u<=W;u+=.5){const a=BEND(u/W)*R,l=prof.at(-1);prof.push([l[0]+.5*Math.cos(a),l[1]+.5*Math.sin(a)])}
  // sheet k of a side (0 on top), u along it, y down it: the lower ones lie flatter and stick out a little, the top one lifts at its edge, and its near corner curls
  const out_=[0,5,-3,7,2,9],S3=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
  const page=(e,k,u,y)=>{const q=u/W,v=y/790,[x,h]=prof[Math.min(prof.length-1,Math.round(u*2))];let z=h*(1-.035*k)-k*3.2,X=x+out_[k]*q;
    if(e>0){const c=Math.max(0,q-.45)/.55,n=Math.max(0,q*.62+v*.62-.66)/.58;z+=[26,9,2,0,0,0][k]*c*c+[62,10,0,0,0,0][k]*n*n;X-=[14,2,0,0,0,0][k]*n*n}
    else{z+=[9,5,1,0,0,0][k]*q*q*(1.2-v)+[5,0,0,0,0,0][k]*Math.sin(v*5+q*3)*q}
    return spot(e*X,y+out_[k]*.25*q,z)};
  const sunny=norm([.62,-.5,.6]),K=8;                            // K: picture pixels per pixel of the render
  function layer(box,draw){const w=box[2]*K,h=box[3]*K,col=new Float32Array(w*h*3),zs=new Float32Array(w*h).fill(1e9),cnt=new Uint32Array(w*h);
    const put=(P,rgb)=>{const q=proj(P),x=(q[0]-box[0])*K|0,y=(q[1]-box[1])*K|0;if(x<0||y<0||x>=w||y>=h)return;const i=y*w+x;if(q[2]>zs[i]+2.5)return;if(q[2]<zs[i]-2.5){col[i*3]=col[i*3+1]=col[i*3+2]=cnt[i]=0}zs[i]=Math.min(zs[i],q[2]);for(let n=0;n<3;n++)col[i*3+n]+=rgb[n];cnt[i]++};
    draw(put);const im=new ImageData(w,h);for(let i=0;i<w*h;i++)if(cnt[i]){for(let n=0;n<3;n++)im.data[i*4+n]=Math.min(255,col[i*3+n]/cnt[i]);im.data[i*4+3]=255}return im};
  const shade=(rgb,k,warm)=>[rgb[0]*k*(1+.02*warm),rgb[1]*k*(1-.015*(1-warm)),rgb[2]*k*(1-.1*warm-.05)];
  const save=async(im,k)=>{const a=Object.assign(document.createElement('canvas'),{width:im.width,height:im.height});a.getContext('2d').putImageData(im,0,0);const o=Object.assign(document.createElement('canvas'),{width:im.width/k,height:im.height/k}),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,o.width,o.height);return o.toDataURL('image/webp',.9).split(',')[1]};
  const res=[];
  const corners=[[-612,-10],[612,-10],[-612,800],[612,800]].flatMap(c=>[spot(...c,-T),spot(...c,90)]).map(proj),xs=corners.map(c=>c[0]),ys=corners.map(c=>c[1]),ev=v=>Math.floor(v/2)*2;
  const X0=ev(Math.min(...xs)-46),Y0=ev(Math.min(...ys)-16),BX=[X0,Y0,ev(Math.max(...xs)+46-X0)+2,ev(Math.max(...ys)+22-Y0)+2];
  const E0=spot(-545,655,52),E1=spot(-40,752,70);
  const ax=norm(E1.map((v,i)=>v-E0[i])),sd=norm([ax[2],0,-ax[0]]),tp=[ax[1]*sd[2]-ax[2]*sd[1],ax[2]*sd[0]-ax[0]*sd[2],ax[0]*sd[1]-ax[1]*sd[0]],L=Math.hypot(...E1.map((v,i)=>v-E0[i])),eye=room(1300,984,1);
  const lift=P=>P;
  const im=layer(BX,put=>{
    const light=n=>.6+.44*Math.max(0,dot(n,sunny))+.1*Math.max(0,-n[1]);
    for(const e of[-1,1])for(let k=0;k<4;k++)for(let y=.25;y<790;y+=k?1:.5)for(let u=k?40:.5;u<W;u+=k?1:.5){
      const P=page(e,k,u,y),a=page(e,k,Math.min(W,u+3),y),b=page(e,k,Math.max(0,u-3),y),c=page(e,k,u,y+3),f=page(e,k,u,y-3),A=a.map((v,i)=>(v-b[i])*e),B=c.map((v,i)=>v-f[i]);
      let n=norm([B[1]*A[2]-B[2]*A[1],B[2]*A[0]-B[0]*A[2],B[0]*A[1]-B[1]*A[0]]);if(n[1]>0)n=n.map(v=>-v);
      const q=u/W,ao=1-.58*Math.exp(-q/.035)-.14*Math.exp(-q/.14);let px=[246,243,234],s=light(n)*ao;
      if(!k){const i=((y*2|0)*pages.width+Math.min(2399,1200+e*u*2|0))*4;px=[pages.data[i],pages.data[i+1],pages.data[i+2]];
        // seen from underneath, where the corner has curled over, paper is plain and in shade
        if(dot(n,norm(eye.map((v,i)=>v-P[i])))<0){px=[246,243,234];s*=.72}}
      else s*=.5+.3*S3(.9,1,q)+.12*S3(.95,1,y/790);              // the rest are in the shade of the one above, but for their very edge
      if(!k&&e<0){const w=[P[0]-E0[0]+5,P[2]-E0[2]-3],l=[E1[0]-E0[0],E1[2]-E0[2]],m=Math.min(1,Math.max(0,(w[0]*l[0]+w[1]*l[1])/(l[0]**2+l[1]**2))),far=Math.hypot(w[0]-l[0]*m,w[1]-l[1]*m);s*=1-.42*Math.exp(-((far/8)**2))}      // the pencil's shadow
      put(P,shade(px,s,.5))}
    // the cut edges: loose sheets on top, then the block, its lines running together into the fold
    for(const[y,sg]of[[790,1],[0,-1]])for(const e of[-1,1])for(let u=0;u<=W;u+=.5){
      for(let k=0;k<4;k++){const P=page(e,k,u,y);for(let q=0;q<1.8;q+=.45)put([P[0],P[1]+q*Z,P[2]],shade([250,246,236],.9-.05*k,.4))}
      const h=prof[Math.round(u*2)][1]*.88-9;for(let q=-T+5;q<=h;q+=.4){const r=(q+T-5)/(h+T-5),line=.06*Math.sin(r*75)+.04*Math.sin(r*31+1);put(spot(e*(prof[Math.round(u*2)][0]+3*Math.sin(r*9)*u/W),y-1,q),shade([232,225,209],(.7+line-.2*r**6)*(1-.25*Math.exp(-u/40)),.4))}}
    const end=prof.at(-1);for(const e of[-1,1])for(let y=0;y<=790;y+=.6){
      for(let k=0;k<4;k++){const P=page(e,k,W,y);for(let q=0;q<1.8;q+=.45)put([P[0],P[1]+q*Z,P[2]],shade([250,246,236],e>0?.95:.75,.4))}
      const h=end[1]*.88-9;for(let q=-T+5;q<=h;q+=.4){const r=(q+T-5)/(h+T-5);put(spot(e*(end[0]+3*Math.sin(r*9)),y,q),shade([232,225,209],(e>0?.82:.58)+.06*Math.sin(r*75)+.04*Math.sin(r*31+1)-.2*r**6,.4))}}
    for(let y=-10;y<=800;y+=.8)for(let x=-612;x<=612;x+=.8)put(spot(x,y,-T+5),shade([39,71,160],.8,.2));
    for(let q=-T;q<=-T+5;q+=.4){for(let x=-612;x<=612;x+=.5)for(const y of[-10,800])put(spot(x,y,q),shade([39,71,160],.62,.2));for(let y=-10;y<=800;y+=.5)for(const x of[-612,612])put(spot(x,y,q),shade([39,71,160],.7,.2))}
    for(let t=0;t<L;t+=.05)for(let f=0;f<360;f+=1.5){let rad=4.7,rgb,round=false;const end=L-t;
      if(t<9){rgb=[226,128,120];round=true;rad=4.3}else if(t<19){rgb=(t*1.2|0)%3?[176,172,160]:[120,116,106];round=true}else if(end<22){rad=4.7*end/22;rgb=end<6?[48,46,48]:[224,186,140];round=true}else{rgb=[240,172,38];if(end<22+2.5*Math.abs(Math.cos(f*3*R)))rgb=[224,186,140]}
      const fa=round?f:Math.floor(f/60)*60+30,hex=round?1:Math.cos(30*R)/Math.cos((f-fa)*R),n=[0,1,2].map(i=>Math.cos(fa*R)*sd[i]+Math.sin(fa*R)*tp[i]),P=[0,1,2].map(i=>E0[i]+ax[i]*t+rad*hex*(Math.cos(f*R)*sd[i]+Math.sin(f*R)*tp[i]));
      if(dot(n,norm(eye.map((v,i)=>v-P[i])))<=0)continue;put(P,shade(rgb,.5+.5*Math.max(0,-n[1])+.16*Math.max(0,n[0]),.3))}
  });
  res.push({n:'note',box:BX,img:await save(im,2)});
  // what they shade: from each point of sofa, how much of the room's light the notebook and the pencil are in the way of
  const rays=[];for(let i=0;i<220;i++){const y=(i+.5)/220,a=i*2.39996,q=Math.sqrt(1-y*y),v=[q*Math.cos(a),-y,q*Math.sin(a)];rays.push([v,y*.5+2.2*Math.max(0,dot(v,sunny))**4])}
  const all=rays.reduce((n,r)=>n+r[1],0);
  const fall=async(n,box,hit,most)=>{const k=2,w=box[2]*k,h=box[3]*k,im=new ImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=box[0]+(x+.5)/k,Y=box[1]+(y+.5)/k,P=room(X,Y,depth(X,Y));let t=0;for(const[v,m]of rays)if(hit(P,v))t+=m;const e=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/14);im.data.set([8,16,8,255*Math.min(most,t/all*most*1.25)*e],(y*w+x)*4)}res.push({n,box,img:await save(im,1)})};
  const pen=(P,v)=>{const w=P.map((q,i)=>q-E0[i]),b=dot(v,ax),d1=dot(v,w),e=dot(ax,w),q=1-b*b;if(q<1e-5)return false;let t=(b*e-d1)/q,u=(e-b*d1)/q;u=Math.min(L,Math.max(0,u));t=Math.max(0,b*u-d1);return Math.hypot(...w.map((m,i)=>m+v[i]*t-ax[i]*u))<4.5};
  const slab=(P,v)=>{for(const h of[-T+6,-T/2,0,20]){const M=spot(0,395,h),n=dot(v,up);if(n<1e-3)continue;const t=dot(M.map((q,i)=>q-P[i]),up)/n;if(t<-.5)continue;const r=P.map((q,i)=>q+v[i]*t-M[i]);if(Math.abs(dot(r,acr))<606*Z&&Math.abs(dot(r,down))<400*Z)return true}return false};
  await fall('note-fall',BX,(P,v)=>slab(P,v)||pen(P,v),.85);
  // depths: flat for the notebook, just proud of the sofa for the rest
  for(const q of res){const[x,y,w,h]=q.box;q.d=[];for(let j=0;j<=h;j+=2)for(let i=0;i<=w;i+=2){const z=depth(x+i,y+j)-(q.n==='note'?24:3);q.d.push(Math.round(z*6))}}
  return res},shot,d);
const ORDER=['note-fall','note'];let at=old,blob=[raw];
for(const n of ORDER){const q=out.find(o=>o.n===n),[x,y,w,h]=q.box;fs.writeFileSync(`wall/room/${n}.webp`,Buffer.from(q.img,'base64'));console.log(`  ["${n}", ${x}, ${y}, ${w/2}, ${h/2}, 2, ${at}],`);at+=q.d.length;blob.push(Buffer.from(Uint16Array.from(q.d).buffer))}
fs.writeFileSync('wall/room/depth.bin',Buffer.concat(blob));process.exit(0);
