{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function aviso(t){const a=$('#aviso');a.textContent=t||'';a.classList.toggle('hide',!t)}
let msgT=null;function msg(t,ms){const m=$('#msg');m.textContent=t||'';m.classList.toggle('hide',!t);clearTimeout(msgT);if(t&&ms)msgT=setTimeout(()=>msg(''),ms)}
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const aBlob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
const scan={pags:[],modo:'gris',dpi:200};
let scanCola=Promise.resolve();
async function aOrig(file){
 const b=await createImageBitmap(file),k=Math.min(1,3000/Math.max(b.width,b.height));
 const c=lienzo(Math.round(b.width*k),Math.round(b.height*k));c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close&&b.close();
 return aBlob(c,.92);
}
async function rotado(p){
 const b=await createImageBitmap(p.src),r=((p.rot%360)+360)%360,w=r%180?b.height:b.width,h=r%180?b.width:b.height;
 const c=lienzo(w,h),x=c.getContext('2d');x.translate(w/2,h/2);x.rotate(r*Math.PI/180);x.drawImage(b,-b.width/2,-b.height/2);b.close&&b.close();return c;
}
function detectar(c){
 const k=240/Math.max(c.width,c.height),w=Math.max(2,Math.round(c.width*k)),h=Math.max(2,Math.round(c.height*k)),n=w*h;
 const t=lienzo(w,h),x=t.getContext('2d');x.drawImage(c,0,0,w,h);const D=x.getImageData(0,0,w,h).data;
 const g=new Uint8Array(n),hist=new Uint32Array(256);
 for(let i=0;i<n;i++){const v=(D[i*4]*.299+D[i*4+1]*.587+D[i*4+2]*.114)|0;g[i]=v;hist[v]++}
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];
 let sB=0,wB=0,best=0,th=128;
 for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*hist[i];const b=wB*wF*((sB/wB)-(sum-sB)/wF)**2;if(b>best){best=b;th=i}}
 const lab=new Int32Array(n).fill(-1),st=[];let bN=0,bL=-1;
 for(let s=0;s<n;s++){
  if(g[s]<=th||lab[s]>=0)continue;let m=0;lab[s]=s;st.push(s);
  while(st.length){const p=st.pop();m++;const px=p%w,py=(p/w)|0;
   if(px>0&&lab[p-1]<0&&g[p-1]>th){lab[p-1]=s;st.push(p-1)}
   if(px<w-1&&lab[p+1]<0&&g[p+1]>th){lab[p+1]=s;st.push(p+1)}
   if(py>0&&lab[p-w]<0&&g[p-w]>th){lab[p-w]=s;st.push(p-w)}
   if(py<h-1&&lab[p+w]<0&&g[p+w]>th){lab[p+w]=s;st.push(p+w)}}
  if(m>bN){bN=m;bL=s}}
 if(bN<n*.25||bN>n*.96)return null;
 let a=1e9,b=-1e9,cc=-1e9,d=1e9,tl,tr,br,bl;
 for(let p=0;p<n;p++){if(lab[p]!==bL)continue;const px=p%w,py=(p/w)|0;
  if(px+py<a){a=px+py;tl=[px,py]}if(px-py>b){b=px-py;tr=[px,py]}if(px+py>cc){cc=px+py;br=[px,py]}if(px-py<d){d=px-py;bl=[px,py]}}
 let bt=0,bb=0,blf=0,brt=0;
 for(let px=0;px<w;px++){if(lab[px]===bL)bt++;if(lab[(h-1)*w+px]===bL)bb++}
 for(let py=0;py<h;py++){if(lab[py*w]===bL)blf++;if(lab[py*w+w-1]===bL)brt++}
 if([bt/w,bb/w,blf/h,brt/h].filter(f=>f>.3).length>=2)return null;
 const q=[tl,tr,br,bl];let ar=0;for(let i=0;i<4;i++){const[a1,b1]=q[i],[a2,b2]=q[(i+1)%4];ar+=a1*b2-a2*b1}ar=Math.abs(ar)/2;
 if(ar<bN*.85||ar>bN*1.2)return null;
 return q.map(([px,py])=>[px/k,py/k]);
}
function homog(dst,src){
 const A=[],b=[];
 for(let i=0;i<4;i++){const[u,v]=dst[i],[x,y]=src[i];A.push([u,v,1,0,0,0,-u*x,-v*x]);b.push(x);A.push([0,0,0,u,v,1,-u*y,-v*y]);b.push(y)}
 for(let i=0;i<8;i++){let m=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];[b[i],b[m]]=[b[m],b[i]];
  for(let r=0;r<8;r++){if(r===i)continue;const f=A[r][i]/A[i][i];for(let c=i;c<8;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 return b.map((v,i)=>v/A[i][i]);
}
function enderezar(src,q,W,H){
 const sw=src.width,sh=src.height,S=src.getContext('2d').getImageData(0,0,sw,sh).data;
 const m=homog([[0,0],[W,0],[W,H],[0,H]],q),out=lienzo(W,H),ox=out.getContext('2d'),od=ox.createImageData(W,H),D=od.data;
 for(let v=0;v<H;v++)for(let u=0;u<W;u++){
  const z=m[6]*u+m[7]*v+1,x=Math.min(sw-1.001,Math.max(0,(m[0]*u+m[1]*v+m[2])/z)),y=Math.min(sh-1.001,Math.max(0,(m[3]*u+m[4]*v+m[5])/z));
  const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=(y0*sw+x0)*4,j=i+sw*4,o=(v*W+u)*4;
  for(let k=0;k<3;k++)D[o+k]=(S[i+k]*(1-fx)+S[i+4+k]*fx)*(1-fy)+(S[j+k]*(1-fx)+S[j+4+k]*fx)*fy;
  D[o+3]=255;}
 ox.putImageData(od,0,0);return out;
}
function mejorar(c,modo){
 const x=c.getContext('2d'),W=c.width,H=c.height,id=x.getImageData(0,0,W,H),D=id.data,n=W*H,g=new Float32Array(n);
 for(let i=0;i<n;i++)g[i]=.299*D[i*4]+.587*D[i*4+1]+.114*D[i*4+2];
 const B=32,bw=Math.ceil(W/B),bh=Math.ceil(H/B);let bg=new Float32Array(bw*bh);
 for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){
  const hi=new Uint32Array(256);let cnt=0;
  for(let y=by*B;y<Math.min(H,by*B+B);y+=2)for(let xx=bx*B;xx<Math.min(W,bx*B+B);xx+=2){hi[g[y*W+xx]|0]++;cnt++}
  let acc=0,v=255;for(let k=0;k<256;k++){acc+=hi[k];if(acc>=cnt*.9){v=k;break}}
  bg[by*bw+bx]=Math.max(v,40);
 }
 const filtro=(a,max)=>{const o=new Float32Array(a.length);for(let y=0;y<bh;y++)for(let xx=0;xx<bw;xx++){let s=0,c2=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy,x2=xx+dx;if(yy<0||x2<0||yy>=bh||x2>=bw)continue;const v=a[yy*bw+x2];if(max)s=Math.max(s,v);else{s+=v;c2++}}o[y*bw+xx]=max?s:s/c2}return o};
 bg=filtro(filtro(filtro(bg,true),false),false);
 for(let y=0;y<H;y++){
  const fy=Math.min(bh-1,Math.max(0,y/B-.5)),y0=fy|0,y1=Math.min(bh-1,y0+1),ty=fy-y0;
  for(let xx=0;xx<W;xx++){
   const fx=Math.min(bw-1,Math.max(0,xx/B-.5)),x0=fx|0,x1=Math.min(bw-1,x0+1),tx=fx-x0;
   const b=(bg[y0*bw+x0]*(1-tx)+bg[y0*bw+x1]*tx)*(1-ty)+(bg[y1*bw+x0]*(1-tx)+bg[y1*bw+x1]*tx)*ty,i=(y*W+xx)*4;
   if(modo==='color'){const f=250/b;for(let k=0;k<3;k++)D[i+k]=Math.min(255,D[i+k]*f);continue}
   let d=1-Math.min(1,g[y*W+xx]/b),o;
   if(modo==='bn')o=d>.2?0:255;
   else{d=d<.035?0:Math.min(1,(d-.035)*2.1);o=255*(1-Math.pow(d,.8))}
   D[i]=D[i+1]=D[i+2]=o;
  }
 }
 x.putImageData(id,0,0);
}
async function procesarPag(p,r){
 r=r||await rotado(p);
 const corto=Math.round(8.27*scan.dpi);let c;
 if(p.quad){
  const q=p.quad,ds=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let W=(ds(q[0],q[1])+ds(q[3],q[2]))/2,H=(ds(q[0],q[3])+ds(q[1],q[2]))/2;const k=Math.min(1.5,corto/Math.min(W,H));
  c=enderezar(r,q,Math.max(10,Math.round(W*k)),Math.max(10,Math.round(H*k)));
 }else{
  const k=Math.min(1,corto/Math.min(r.width,r.height));c=lienzo(Math.round(r.width*k),Math.round(r.height*k));
  const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r,0,0,c.width,c.height);
 }
 mejorar(c,scan.modo);
 p.out=await aBlob(c,scan.modo==='color'?.72:.7);p.w=c.width;p.h=c.height;
 if(p.url)URL.revokeObjectURL(p.url);p.url=URL.createObjectURL(p.out);
}
const IC={izq:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',der:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',rec:'<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',sub:'<path d="M19 12H5M12 19l-7-7 7-7"/>',del:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',pdf:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
function pintarPags(){
 const P=scan.pags;
 $('#sPags').innerHTML=P.length?P.map((p,i)=>`<div class="pg${p.out?'':' ocup'}" data-i="${i}">${p.url?`<img src="${p.url}" alt="Página ${i+1}">`:'<div class="pgw">Procesando…</div>'}<span class="pgn">${i+1}</span><div class="pgb"><button data-a="izq" aria-label="Girar a la izquierda">${ic('izq')}</button><button data-a="der" aria-label="Girar a la derecha">${ic('der')}</button><button data-a="rec" aria-label="Recortar">${ic('rec')}</button><button data-a="sub" aria-label="Mover antes">${ic('sub')}</button><button data-a="del" aria-label="Quitar página">${ic('del')}</button></div></div>`).join(''):'<div class="vacio">Sin páginas todavía. Toma una foto o elige de la galería.</div>';
 const tot=P.reduce((s,p)=>s+(p.out?p.out.size:0),0),listo=P.length&&P.every(p=>p.out);
 $('#sInfo').textContent=P.length?`${P.length} página(s) · PDF de aprox. ${(tot/1048576).toFixed(1)} MB${listo?'':' · procesando…'}`:'';
 $('#sGuardar').disabled=!listo;
 $('#sDock').classList.toggle('hide',!P.length);
}
function scanAgregar(files){
 for(const f of files){
  const p={rot:0,quad:null};scan.pags.push(p);
  scanCola=scanCola.then(async()=>{
   try{p.src=await aOrig(f);const r=await rotado(p);if($('#sAuto').checked)p.quad=detectar(r);await procesarPag(p,r)}
   catch(e){scan.pags=scan.pags.filter(x=>x!==p);aviso('No se pudo procesar una foto: '+(e.message||e))}
   pintarPags();
  });
 }
 pintarPags();
}
function reproc(p){
 p.out=null;pintarPags();
 scanCola=scanCola.then(async()=>{if(scan.pags.includes(p)){try{await procesarPag(p)}catch(e){aviso('Error al procesar: '+(e.message||e))}}pintarPags()});
}
$('#sGal').onchange=e=>{scanAgregar([...e.target.files]);e.target.value=''};
const MH={color:'Conserva los colores y quita sombras. Pesa un poco más.',gris:'Ideal para hojas a lápiz: quita sombras y oscurece el trazo tenue.',bn:'El más liviano, pero puede borrar anotaciones muy suaves.'};
function ponerModo(m,re){scan.modo=m;document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===m));$('#modoHint').textContent=MH[m];try{localStorage.setItem('scan-modo',m)}catch(e){}if(re)scan.pags.forEach(reproc)}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{if(scan.modo!==b.dataset.modo)ponerModo(b.dataset.modo,true)});
try{const m=localStorage.getItem('scan-modo');if(MH[m])ponerModo(m,false)}catch(e){}
$('#sDpi').onchange=()=>{scan.dpi=+$('#sDpi').value;scan.pags.forEach(reproc)};
$('#sPags').addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const i=+b.closest('.pg').dataset.i,p=scan.pags[i];if(!p||!p.src)return;
 const a=b.dataset.a;
 if(a==='izq'||a==='der'){p.rot+=a==='izq'?-90:90;p.quad=null;reproc(p)}
 else if(a==='del'){scan.pags.splice(i,1);if(p.url)URL.revokeObjectURL(p.url);pintarPags()}
 else if(a==='sub'&&i>0){[scan.pags[i-1],scan.pags[i]]=[scan.pags[i],scan.pags[i-1]];pintarPags()}
 else if(a==='rec')abrirRecorte(p);
});
/* recorte manual */
let cP=null,cS=1,cQ=null;
async function abrirRecorte(p){
 cP=p;const r=await rotado(p);
 $('#crop').classList.remove('hide');
 const wr=$('#cWrap'),cv=$('#cCan');cS=Math.min((wr.clientWidth-24)/r.width,(wr.clientHeight-24)/r.height);
 cv.width=Math.round(r.width*cS);cv.height=Math.round(r.height*cS);cv.getContext('2d').drawImage(r,0,0,cv.width,cv.height);
 const a=r.width*.03,b=r.height*.03;
 cQ=(p.quad||detectar(r)||[[a,b],[r.width-a,b],[r.width-a,r.height-b],[a,r.height-b]]).map(([x,y])=>[x*cS,y*cS]);
 pintarQ();
}
function pintarQ(){document.querySelectorAll('.hd').forEach((h,i)=>{h.style.left=cQ[i][0]+'px';h.style.top=cQ[i][1]+'px'});$('#cPoly').setAttribute('points',cQ.map(q=>q.join(',')).join(' '))}
document.querySelectorAll('.hd').forEach((h,i)=>{
 h.addEventListener('pointerdown',e=>{h.setPointerCapture(e.pointerId);e.preventDefault()});
 h.addEventListener('pointermove',e=>{if(!h.hasPointerCapture(e.pointerId))return;const r=$('#cCan').getBoundingClientRect();cQ[i]=[Math.max(0,Math.min(r.width,e.clientX-r.left)),Math.max(0,Math.min(r.height,e.clientY-r.top))];pintarQ()});
});
const cerrarRec=()=>{$('#crop').classList.add('hide');cP=null};
$('#cOk').onclick=()=>{const p=cP;p.quad=cQ.map(([x,y])=>[x/cS,y/cS]);cerrarRec();reproc(p)};
$('#cReset').onclick=()=>{const p=cP;p.quad=null;cerrarRec();reproc(p)};
$('#cCancel').onclick=cerrarRec;

/* PDF */
async function hacerPdf(){
 const J=window.jspdf.jsPDF;let doc=null;
 for(const p of scan.pags){
  const s=595.28/Math.min(p.w,p.h),W=p.w*s,H=p.h*s,o=W>H?'l':'p';
  if(!doc)doc=new J({unit:'pt',format:[W,H],orientation:o,compress:true});else doc.addPage([W,H],o);
  doc.addImage(new Uint8Array(await p.out.arrayBuffer()),'JPEG',0,0,W,H,undefined,'NONE');
 }
 return doc.output('blob');
}
const limpiarNom=s=>String(s||'').replace(/[^\p{L}\p{N} ._-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,80);
function ahora(){const d=new Date(),z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}${z(d.getMinutes())}`}

$('#sCam').onchange=e=>{scanAgregar([...e.target.files]);e.target.value=''};
pintarPags();

/* ---------- almacenamiento en el teléfono (IndexedDB) ---------- */
const DBP=new Promise((ok,no)=>{const r=indexedDB.open('escaner-campo',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdfs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,fn){const d=await DBP;return new Promise((ok,no)=>{const t=d.transaction('pdfs',mode),r=fn(t.objectStore('pdfs'));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})}
const idbAll=()=>tx('readonly',s=>s.getAll()),idbPut=o=>tx('readwrite',s=>s.put(o)),idbDel=id=>tx('readwrite',s=>s.delete(id));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

/* ---------- guardar PDF ---------- */
$('#sGuardar').onclick=async()=>{
 const btn=$('#sGuardar');btn.disabled=true;btn.textContent='Creando PDF…';
 try{
  const nombre=limpiarNom($('#sNom').value)||'Escaneo '+ahora();
  const blob=await hacerPdf();
  const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),nombre,paginas:scan.pags.length,bytes:blob.size,modo:scan.modo,creado:new Date().toLocaleString('es-EC',{dateStyle:'short',timeStyle:'short'}),ts:Date.now(),estado:'pendiente',url:'',blob};
  await idbPut(rec);
  scan.pags.forEach(p=>p.url&&URL.revokeObjectURL(p.url));scan.pags=[];$('#sNom').value='';pintarPags();
  msg(`PDF «${nombre}» guardado en el teléfono.`+(navigator.onLine?' Subiendo a Drive…':' Se subirá a Drive cuando haya señal.'),6000);
  await pintarLista();ir('pdfs');sincronizar();
 }catch(e){aviso('No se pudo crear el PDF: '+(e.message||e))}
 btn.disabled=false;btn.textContent='Guardar PDF';
};
let descartar=false;
$('#sDescartar').onclick=()=>{
 if(!descartar){descartar=true;$('#sDescartar').textContent='¿Seguro? Toca otra vez';setTimeout(()=>{descartar=false;$('#sDescartar').textContent='Descartar'},4000);return}
 descartar=false;$('#sDescartar').textContent='Descartar';scan.pags.forEach(p=>p.url&&URL.revokeObjectURL(p.url));scan.pags=[];pintarPags();
};
window.addEventListener('beforeunload',e=>{if(scan.pags.length){e.preventDefault();e.returnValue=''}});

/* ---------- lista ---------- */
let borrar=null;
async function pintarLista(){
 let L=[];try{L=(await idbAll()).sort((a,b)=>b.ts-a.ts)}catch(e){aviso('No se pudo leer el almacenamiento del teléfono: '+(e.message||e))}
 const pend=L.filter(p=>p.estado!=='subido').length,b=$('#badge');b.textContent=pend;b.classList.toggle('hide',!pend);
 const mb=L.reduce((s,p)=>s+(p.blob?p.bytes:0),0)/1048576;
 $('#lInfo').textContent=L.length?`${L.length} PDF · ${mb.toFixed(1)} MB en el teléfono`:'';
 $('#lista').innerHTML=L.length?L.map(p=>`<div class="pdf card"><span class="fi">${ic('pdf')}</span><div style="flex:1"><h3>${esc(p.nombre)}</h3><span class="m">${p.paginas} pág. · ${(p.bytes/1048576).toFixed(1)} MB · ${esc(p.creado)}</span><br><span class="chip ${p.estado==='subido'?'c-ok':'c-pend'}">${p.estado==='subido'?'En Drive':'Pendiente de subir'}</span>${p.blob?'':'<span class="chip" style="background:var(--sf2);color:var(--mut);margin-left:6px">Solo en Drive</span>'}<div class="row">${p.blob?`<button data-a="comp" data-id="${esc(p.id)}">Compartir</button><button data-a="ver" data-id="${esc(p.id)}">Abrir</button>`:''}${p.url&&/^https:\/\//.test(p.url)?`<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Ver en Drive</a>`:''}<button data-a="del" data-id="${esc(p.id)}">${borrar===p.id?'¿Seguro?':'Quitar'}</button></div></div></div>`).join(''):'<div class="vacio">Aún no hay PDF. Escanea tu primera hoja en «Escanear».</div>';
 const esp=$('#aEsp');if(esp)esp.textContent=`Ocupan ${mb.toFixed(1)} MB en el teléfono. Los PDF ya subidos a Drive pueden quitarse del teléfono para liberar espacio.`;
}
$('#lista').addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]');if(!b)return;
 const L=await idbAll(),p=L.find(x=>x.id===b.dataset.id);if(!p)return;
 const a=b.dataset.a,file=p.blob?new File([p.blob],p.nombre+'.pdf',{type:'application/pdf'}):null;
 if(a==='comp'){
  try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:p.nombre});else bajar(file)}catch(err){if(err.name!=='AbortError')bajar(file)}
 }else if(a==='ver'){
  const u=URL.createObjectURL(file);const w=window.open(u,'_blank');if(!w)bajar(file);setTimeout(()=>URL.revokeObjectURL(u),60000);
 }else if(a==='del'){
  if(borrar!==p.id){borrar=p.id;pintarLista();setTimeout(()=>{if(borrar===p.id){borrar=null;pintarLista()}},4000);return}
  borrar=null;
  if(p.estado==='subido'){await idbDel(p.id);msg('Quitado del teléfono. Sigue guardado en tu Drive.',5000)}
  else{await idbDel(p.id);msg('PDF eliminado (no se había subido a Drive).',5000)}
  pintarLista();
 }
});
function bajar(file){const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}

/* ---------- conexión con Apps Script ---------- */
const CK='escaner-conf';
function conf(){let c={};try{c=JSON.parse(localStorage.getItem(CK)||'{}')}catch(e){}return{url:c.url||(window.CONFIG&&window.CONFIG.servidor)||'',clave:c.clave||''}}
function b64(blob){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(blob)})}
async function llamar(datos){
 const{url,clave}=conf();if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url))throw new Error('Falta la dirección del servidor (Ajustes).');
 if(!clave)throw new Error('Falta la clave de la app (Ajustes).');
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...datos,clave})});
 let j;try{j=await r.json()}catch(e){throw new Error('El servidor no respondió bien. ¿La implementación tiene acceso «Cualquier persona»?')}
 if(!j.ok)throw new Error(j.error==='clave'?'La clave no coincide con la de tu hoja.':(j.error||'Error del servidor'));
 return j;
}
let subiendo=false;
async function sincronizar(manual){
 if(subiendo)return;if(!navigator.onLine){if(manual)msg('Sin señal. Se subirá cuando vuelva la conexión.',5000);return}
 const{url,clave}=conf();if(!url||!clave){if(manual)aviso('Primero llena la dirección del servidor y la clave en Ajustes.');return}
 subiendo=true;
 try{
  const P=(await idbAll()).filter(p=>p.estado!=='subido'&&p.blob).sort((a,b)=>a.ts-b.ts);
  if(!P.length&&manual)msg('No hay nada pendiente: todo está en Drive.',4000);
  for(const[i,p]of P.entries()){
   msg(`Subiendo a Drive ${i+1} de ${P.length}: «${p.nombre}»…`);
   const j=await llamar({accion:'subir',id:p.id,nombre:p.nombre,paginas:p.paginas,bytes:p.bytes,modo:p.modo,creado:p.creado,datos:await b64(p.blob)});
   p.estado='subido';p.url=j.url||'';await idbPut(p);await pintarLista();
  }
  if(P.length){msg(P.length===1?'PDF subido a Drive.':`${P.length} PDF subidos a Drive.`,5000);aviso('')}
 }catch(e){msg('');aviso('No se pudo subir a Drive: '+(e.message||e)+' Se reintentará solo.')}
 subiendo=false;
}
$('#aUrl').value=conf().url;$('#aClave').value=conf().clave;
$('#aGuardar').onclick=async()=>{
 const url=$('#aUrl').value.trim(),clave=$('#aClave').value.trim().toUpperCase();
 try{localStorage.setItem(CK,JSON.stringify({url,clave}))}catch(e){}
 $('#aMsg').textContent='Probando conexión…';
 try{await llamar({accion:'ping'});$('#aMsg').textContent='Conectado con tu hoja de Google.';aviso('');sincronizar()}
 catch(e){$('#aMsg').textContent='No conectó: '+(e.message||e)}
};
$('#aSync').onclick=()=>sincronizar(true);
$('#aLiberar').onclick=async()=>{const L=await idbAll();let n=0;for(const p of L)if(p.estado==='subido'&&p.blob){delete p.blob;await idbPut(p);n++}msg(n?`Se liberó el espacio de ${n} PDF. Siguen en tu Drive.`:'No hay PDF subidos que quitar.',5000);pintarLista()};
$('#lConv').href=(window.CONFIG&&window.CONFIG.convertidor)||'https://claude.ai';

/* ---------- red y pestañas ---------- */
function red(){const r=$('#red');r.textContent=navigator.onLine?'En línea':'Sin señal';r.classList.toggle('off',!navigator.onLine)}
window.addEventListener('online',()=>{red();sincronizar()});window.addEventListener('offline',red);red();
const VISTAS=['escanear','pdfs','ajustes'];
function ir(t){if(!VISTAS.includes(t))t='escanear';VISTAS.forEach(v=>$('#v-'+v).classList.toggle('hide',v!==t));document.querySelectorAll('nav.tabs a').forEach(a=>a.dataset.t===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(location.hash.slice(1)!==t)history.replaceState(null,'','#'+t);window.scrollTo(0,0)}
document.querySelectorAll('nav.tabs a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();ir(a.dataset.t)}));
window.addEventListener('hashchange',()=>ir(location.hash.slice(1)));
ir(location.hash.slice(1));
pintarLista().then(()=>sincronizar());
setInterval(()=>sincronizar(),120000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
