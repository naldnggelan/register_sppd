// PENGAMAN TOMBOL: (1) ID di dalam jendela dicari di jendela paling atas dulu (dua jendela serupa tidak lagi saling mengambil tombol); (2) tombol yang aksinya masih berjalan (async) tidak bisa diklik lagi sampai selesai - tidak ada klik ganda / jendela dobel
const $=s=>{if(s.charCodeAt(0)===35){const ms=document.querySelectorAll('.modal');for(let i=ms.length-1;i>=0;i--){const e=ms[i].querySelector(s);if(e)return e}}return document.querySelector(s)},esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
(()=>{try{const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'onclick');if(!d||!d.set)return;const st=document.createElement('style');st.textContent='[data-pend="1"]{opacity:.6;cursor:progress;pointer-events:none}';document.head.appendChild(st);Object.defineProperty(HTMLElement.prototype,'onclick',{configurable:true,enumerable:d.enumerable,get:d.get,set(fn){if(typeof fn!=='function')return d.set.call(this,fn);const w=function(ev){if(this.dataset&&this.dataset.pend==='1')return;const r=fn.call(this,ev);if(r&&typeof r.then==='function'&&this.dataset){const el=this;el.dataset.pend='1';const rel=()=>{delete el.dataset.pend},tm=setTimeout(rel,150000);r.then(()=>{clearTimeout(tm);rel()},()=>{clearTimeout(tm);rel()})}return r};d.set.call(this,w)}})}catch(e){}})();
async function apiOnce_(f,a,ms){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);try{const res=await fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:f,args:a}),signal:ctrl.signal});const text=await res.text();try{return JSON.parse(text)}catch(e){return{success:false,net_:true,message:'Server membalas format tidak dikenal (kode '+res.status+').'}}}catch(e){return{success:false,net_:true,abort_:e.name==='AbortError',message:e.name==='AbortError'?'Server terlalu lama merespons.':'Koneksi terputus.'}}finally{clearTimeout(timer)}}
// Pembuatan dokumen (pratinjau/PDF/Word/Excel) memang butuh waktu lebih lama: diberi batas tunggu 2 menit dan TIDAK diulang otomatis
// saat waktu tunggu habis - sebelumnya dipotong di 12-15 detik lalu diulang dari awal sampai 4x, sehingga totalnya jauh lebih lama.
const SLOW_FN=/^(login|boot|preview|previewST|previewSP|pimPreviewST|pimPreviewSP|pimPreviewSPB|pimXlsx|stXlsx|pimPdfST|pimPdfSP|pdf|pdfST|pdfSP|kwiPreview|kwiPdf|kwiPdfBulan|lapPreview|lapPdf|bkuPreview|bkuPdf|exportDoc|exportRekapXlsx|exportDpaXlsx|exportBkuXlsx|exportRegisterXlsx|exportRiwayatXlsx|kwiXlsx|arsipkanTahun|rrpdPreview|rrpdPdf|previewSPB|pdfSPB|xlsSPB|lapXlsx|ttdbInfo|rrpdGenerate|backupSekarang)$/;
const RRPD_MENU=['rrpd','request_page','Rincian Rencana Penggunaan Dana (RRPD)'];
// Pembatas permintaan bersamaan ke server (Google membatasi eksekusi serentak; kelebihan permintaan ditolak tanpa balasan -> "Koneksi terputus"). Dokumen berat tidak ikut antre.
let _gasAktif=0;const _gasAntri=[],GAS_MAKS=5;
const gasSlot_=()=>new Promise(ok=>{if(_gasAktif<GAS_MAKS){_gasAktif++;ok()}else _gasAntri.push(ok)});
const gasLepas_=()=>{const n=_gasAntri.shift();if(n)n();else _gasAktif--};
async function diagKoneksi_(){ // setelah semua percobaan gagal: bedakan internet putus vs server Google menolak
 if(navigator.onLine===false)return'Perangkat tidak tersambung ke internet.';
 const ok=await new Promise(res=>{const c=new AbortController(),t=setTimeout(()=>{c.abort();res(false)},8000);fetch(GAS_URL+'?w=1',{mode:'no-cors',cache:'no-store',signal:c.signal}).then(()=>{clearTimeout(t);res(true)},()=>{clearTimeout(t);res(false)})});
 return ok?'Server menolak permintaan ini (internet Anda normal). Tunggu sebentar lalu coba lagi.':'Server Google tidak dapat dijangkau. Periksa internet/VPN/antivirus, lalu coba lagi.'}
const api0_=async(f,...a)=>{const t0=Date.now(),slow=SLOW_FN.test(f);let r;for(let i=0;i<4;i++){if(i)await new Promise(ok=>setTimeout(ok,[0,900,2500,4000][i]));if(!slow)await gasSlot_();try{r=await apiOnce_(f,a,slow?120000:(i<2?12000:15000))}finally{if(!slow)gasLepas_()}if(r.success)break;if(!r.net_&&r.message!=='Gunakan POST untuk semua permintaan.')break;if(slow&&r.abort_)break}if(!r.success&&r.net_&&!r.abort_&&/^Koneksi terputus/.test(r.message||''))r.message=await diagKoneksi_();Perf.add(f,Date.now()-t0,r.ms,r.success);if(!r.success)throw new Error(r.message||'Terjadi kesalahan.');return r.data};
// ---------- TURBO (gas-scale-turbo): pengukur, gabung permintaan identik, batch otomatis, pemanasan ----------
// Perf.table() / Perf.summary() di Console browser: waktu total, waktu kerja server, jaringan.
const Perf={log:[],add(f,tot,srv,ok){this.log.push({aksi:f,total_ms:tot,server_ms:srv??'',jaringan_ms:srv!=null?tot-srv:'',ok});if(this.log.length>200)this.log.shift()},
 table(){console.table(this.log)},summary(){const g={};this.log.forEach(x=>{const o=g[x.aksi]=g[x.aksi]||{n:0,total:0,server:0};o.n++;o.total+=x.total_ms;o.server+=+x.server_ms||0});console.table(Object.keys(g).map(k=>({aksi:k,kali:g[k].n,rata_total_ms:Math.round(g[k].total/g[k].n),rata_server_ms:Math.round(g[k].server/g[k].n)})))}};
const READ_FN=/^(boot|dpaGet|getDpa|pencairanEligible|pengajuanList|pengajuanRincian|rrpdList|waInfo|arsipInfo|logList|pegawaiList|bkuList|getCfg|publicInfo|notifST|backupInfo)$/;
const _inflight={};let _writeEpoch=0;
const api=(f,...a)=>{ // permintaan BACA yang identik & bersamaan cukup dikirim 1x; setiap aksi TULIS menaikkan "epoch" supaya bacaan sesudahnya tidak menumpang data lama
 if(!READ_FN.test(f)){_writeEpoch++;return api0_(f,...a)}
 const k=_writeEpoch+'|'+f+'|'+JSON.stringify(a);if(_inflight[k])return _inflight[k];
 const p=api0_(f,...a);_inflight[k]=p;const del=()=>{delete _inflight[k]};p.then(del,del);return p};
let _bq=null,_batchOff=false;
const apiQ=(f,...a)=>new Promise((res,rej)=>{ // aksi BACA yang dipanggil pada saat yang sama digabung jadi 1 eksekusi server ('batch')
 if(_batchOff||!READ_FN.test(f)||f==='boot')return api(f,...a).then(res,rej);
 if(!_bq){_bq=[];setTimeout(flushQ_,0)}_bq.push({f,a,res,rej})});
async function flushQ_(){const q=_bq;_bq=null;if(!q||!q.length)return;
 if(q.length===1){const x=q[0];return api(x.f,...x.a).then(x.res,x.rej)}
 for(let i=0;i<q.length;i+=10){const part=q.slice(i,i+10);
  try{const out=await api0_('batch',part.map(x=>[x.f,x.a]));part.forEach((x,j)=>{const o=out[j];o&&o.success?x.res(o.data):x.rej(new Error((o&&o.message)||'Terjadi kesalahan.'))})}
  catch(e){if(/Aksi tidak dikenal/.test(e.message||''))_batchOff=true; // server lama belum punya 'batch' -> kirim satu per satu seperti biasa
   part.forEach(x=>api(x.f,...x.a).then(x.res,x.rej))}}}
function warmPing(){try{if(Date.now()-(+sessionStorage.getItem('sppd_warm')||0)<240000)return;sessionStorage.setItem('sppd_warm',String(Date.now()))}catch(e){}
 try{fetch(GAS_URL+'?w=1',{mode:'no-cors'}).catch(()=>{})}catch(e){}} // bangunkan server selagi pengguna mengetik sandi
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const BID=['Trantibum','Sekretariat','Linmas','Damkar'];
const idn=s=>{if(!s)return'-';const[y,m,d]=s.split('-');return d+' '+BL[m-1].slice(0,3)+' '+y};
const addD=(s,n)=>{const[y,m,d]=s.split('-').map(Number),t=new Date(y,m-1,d+n);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const clash=(nip,s,l,ex)=>{l=+l;if(!s||!l)return;const e=addD(s,l-1);return S.jadwal.find(r=>String(r.NIP)===String(nip)&&r.NoST!==ex&&r.Berangkat<=e&&r.Kembali>=s)};
function warn(a){const w=$('#warn');if(!w)return;w.innerHTML=a.length?`<div class="glass p-3 mb-3" role="alert" style="border:1px solid var(--red);color:var(--red);font-weight:600">${a.map(x=>'⚠ '+esc(x)).join('<br>')}</div>`:'';if(a.length)toast(a[0],1)}
const msgClash=(n,c)=>{const p=S.pg.find(x=>String(x.NIP)===String(n));return'Pegawai '+(p?p.Nama:n)+' sedang bertugas di Bidang '+c.Bidang+' ('+idn(c.Berangkat)+' – '+idn(c.Kembali)+', No. ST: '+c.NoST+')'};
const warnToast=m=>toast(m,1);
function refreshPs(){const s=$('#f2').value,l=$('#f3').value,w=[];
 S.pick.filter(n=>clash(n,s,l)).forEach(n=>{w.push(msgClash(n,clash(n,s,l))+' dan dikeluarkan dari daftar.');S.pick=S.pick.filter(x=>x!==n)});
 const q=(($('#pq')||{}).value||'').toLowerCase().trim().split(/\s+/).filter(Boolean),list=q.length?S.pg.filter(p=>{const h=((p.Nama||'')+' '+(p.NIP||'')+' '+(p.Jabatan||'')+' '+(p.Pangkat||'')).toLowerCase();return q.every(k=>h.includes(k))}):S.pg;
 $('#ps').innerHTML=(q.length&&!list.length?'<option value="">— Tidak ada pegawai yang cocok —</option>':'<option value="">— Pilih pegawai —</option>')+list.map(p=>{const c=clash(p.NIP,s,l);return`<option value="${esc(p.NIP)}" ${c?'disabled':''}>${esc(p.Nama)}${c?' (sedang bertugas'+(c.Bidang?' dari Bidang '+esc(c.Bidang):'')+')':''}</option>`}).join('');
 if(q.length){const f=[...$('#ps').options].find(o=>o.value&&!o.disabled);if(f)$('#ps').value=f.value} // hasil cari: pegawai pertama yang tersedia langsung terpilih (Enter / Tambah)
 const pn=$('#pqn');if(pn)pn.textContent=q.length?list.length+' pegawai cocok':'';
 chips();warn(w)}
const today=()=>new Date(Date.now()+8*36e5).toISOString().slice(0,10); // tanggal hari ini WITA (UTC+8, sama dengan server) - sebelumnya memakai UTC sehingga pukul 00.00-08.00 WITA masih terbaca tanggal kemarin
const badge=b=>`<span class="bd" style="background:color-mix(in srgb,var(--b-${(b||'').toLowerCase()}) 12%,transparent);color:var(--b-${(b||'').toLowerCase()})">● ${esc(b)}</span>`;
const S0=()=>({t:'',role:'',nama:'',d:[],pg:[],us:[],jadwal:[],bidang:'',lap:[],wil:[],foto:'',kwi:[],tarif:{luar:170000,dalam:70000,luarDaerah:450000},logo:'',footer:'',view:'dash',page:1,q:'',fb:'',fm:'',yr:String(new Date().getFullYear()),pick:[],cfgCache:null,dpaCache:{},bkuCache:null,pegCache:null,maintenance:false});
let S=S0(),charts=[];
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
function keluarTanya(){ // pesan konfirmasi Keluar: gembok menutup, lalu layar perpisahan "Anda telah keluar" (keluar otomatis karena sesi berakhir tetap tanpa pesan)
 if(document.querySelector('.kxm'))return;
 const m=document.createElement('div');m.className='modal kxm';
 m.innerHTML=`<div class="glass2 kx p-5" style="max-width:380px;width:100%;text-align:center"><svg class="kxic" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="kxshk"><path d="M8 11V7a4 4 0 0 1 8 0v4"/></g><rect x="5" y="11" width="14" height="10" rx="2"/></svg><b class="text-lg" style="display:block;margin-top:.5rem">Keluar dari aplikasi?</b><p class="text-sm mt-1" style="color:var(--text-2);white-space:pre-line">Anda akan keluar dari akun ini.\nData yang sudah tersimpan tidak akan hilang.</p><div class="flex justify-center gap-2 mt-4"><button class="btn2" id="kxNo">Batal</button><button class="btn-d" id="kxYes">Keluar</button></div></div>`;
 document.body.appendChild(m);
 const tutup=()=>m.remove();
 m.querySelector('#kxNo').onclick=tutup;m.onclick=e=>{if(e.target===m)tutup()};
 m.querySelector('#kxYes').onclick=()=>{tutup();
  const b=document.createElement('div');b.className='kxbye kx';
  b.innerHTML='<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="#22c55e"/><path class="kxck" stroke="#22c55e" d="M7.5 12.5l3 3 6-6.5"/></svg><b class="kxt1">Anda telah keluar</b><small>Data Anda aman</small>';
  document.body.appendChild(b);logout();
  setTimeout(()=>{b.classList.add('out');setTimeout(()=>b.remove(),450)},1700)}}
async function logout(){const t=S.t;clearInterval(window._pv);store.del('sppd_t');store.del('sppd_v');store.del('sppd_boot');charts.forEach(c=>c.destroy());charts=[];document.querySelectorAll('.modal').forEach(m=>m.remove());S=S0();window._lampOn=false;loginView();if(t)api('logout',t).catch(()=>{})}
const izin=k=>{if(S.role==='Super Admin')return true;const h=(S.akses||{})[S.role];return!(Array.isArray(h)&&h.includes(k))}, // Hak Akses Fitur: false = fitur disembunyikan Super Admin untuk peran ini (bawaan: semua tampil)
 BIDX=()=>sup()?BID:[S.bidang],adm=()=>S.role==='Admin'||S.role==='Super Admin',sup=()=>S.role==='Super Admin',dpaRO=()=>['Kasubag Keuangan','KABID','KASI','SEKRETARIS'].includes(S.role); // Kasubag Keuangan: DPA hanya bisa dilihat, tidak bisa diubah
const dl=(u,n)=>{const A=document.createElement('a');A.href=u;A.download=n;document.body.appendChild(A);A.click();A.remove()};
const ava=(u,n,s)=>u?`<img src="${esc(u)}" alt="Foto ${esc(n)}" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover">`:`<span style="width:${s}px;height:${s}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--primary);color:#fff;font-weight:700">${esc((n||'?')[0])}</span>`;
function setTheme(t,save){document.documentElement.dataset.theme=t;const i=$('#thi');if(i)i.textContent=t==='dark'?'light_mode':'dark_mode';if(save)try{localStorage.setItem('theme',t)}catch(e){}}
let _t0;try{_t0=localStorage.getItem('theme')}catch(e){}
setTheme(_t0||'dark');
function look(r){if(!r)return;const s=document.documentElement.style;s.removeProperty('--bg-img');document.documentElement.classList.remove('hasbg');if(/^#[0-9a-f]{3,8}$/i.test(r.warna||''))s.setProperty('--brand',r.warna);['--lq-a','--lq-b','--lq-c'].forEach((k,i)=>{const w=(r.tema||[])[i];if(/^#[0-9a-f]{6}$/i.test(w||''))s.setProperty(k,w);else s.removeProperty(k)});const hpMati=r.animHp==='1'&&(matchMedia('(hover:none) and (pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));document.documentElement.classList.toggle('hp-mati',hpMati);if(window.Partikel)Partikel.set(hpMati?'':(r.partikel||''));if(window.Hewan)Hewan.set(hpMati?'off':(r.hewan||'lebah'));if(/^https:\/\//.test(r.bg||'')){s.setProperty('--bg-img','url("'+r.bg+'")');document.documentElement.classList.add('hasbg')}}
const flip=()=>{setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',1);if(S.t&&S.view==='dash')dash()};
let _clk;function tick(){const e=$('#ck');if(!e){clearInterval(_clk);return}const d=new Date(),H=d.getHours(),
 [g,i]=H>=5&&H<11?['Selamat Pagi','wb_twilight']:H>=11&&H<15?['Selamat Siang','wb_sunny']:H>=15&&H<18?['Selamat Sore','partly_cloudy_day']:['Selamat Malam','bedtime'];
 $('#gr').textContent=g;$('#ci').textContent=i;e.textContent=d.toLocaleTimeString('id-ID',{hour12:false}).replace(/\./g,':');
 $('#cd').textContent=d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function toast(m,e){const t=$('#toast');t.innerHTML=`<div class="toast ${e?'err':''}" role="status"><span class="ms" aria-hidden="true">${e?'warning':'check_circle'}</span><span>${esc(m)}</span></div>`;clearTimeout(window._tt);clearTimeout(window._tt2);window._tt=setTimeout(()=>{const d=t.firstElementChild;if(d)d.classList.add('keluar');window._tt2=setTimeout(()=>t.innerHTML='',300)},e?8000:3500)} // animasi: muncul memantul (+ bergetar bila error), lalu menghilang halus
function confirmDlg(msg,judul){return new Promise(res=>{const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-4" style="max-width:420px;width:100%"><b>${esc(judul||'Konfirmasi')}</b><p class="text-sm mt-2" style="white-space:pre-line">${esc(msg)}</p><div class="flex justify-end gap-2 mt-3"><button class="btn2" id="cdNo">Batal</button><button class="btn-d" id="cdYes">OK</button></div></div>`;
 document.body.appendChild(m);const done=v=>{m.remove();res(v)};m.querySelector('#cdNo').onclick=()=>done(false);m.querySelector('#cdYes').onclick=()=>done(true);m.onclick=e=>{if(e.target===m)done(false)}})}
let _pb=0;
function pbarShow(){_pb++;const b=$('#pbar');if(!b)return;b.classList.remove('done');requestAnimationFrame(()=>b.classList.add('show'))}
function pbarHide(){_pb=Math.max(0,_pb-1);if(_pb)return;const b=$('#pbar');if(!b)return;b.classList.add('done');setTimeout(()=>{b.classList.remove('show','done')},350)}
function maintScreen(msg){msg=String(msg).replace(/^\[MAINT\]/,'');$('#app').innerHTML=`<div class="min-h-screen flex items-center justify-center p-4"><div class="glass2 p-8" style="max-width:420px;width:100%;text-align:center"><span class="ms" style="font-size:52px;color:var(--accent-text)">build</span><h1 class="text-xl font-bold mt-3" style="color:var(--heading)">Sistem Sedang Dalam Perbaikan</h1><p class="mt-2" style="color:var(--text-2)">${esc(msg)}</p><button class="btn mt-5" id="mcb">Coba Lagi</button></div></div>`;$('#mcb').onclick=()=>S.t?restore():loginView()}
const run=async(fn,ok)=>{pbarShow();try{const r=await fn();if(ok)toast(ok);return r}catch(e){const m=e.message||String(e);if(/Sesi berakhir/.test(m)){await logout();toast(m,1)}else if(/^\[MAINT\]|dalam perbaikan/.test(m)){S._maint=true;maintScreen(m)}else toast(m,1)}finally{pbarHide()}};
function busy(el,label){if(!el)return()=>{};const old=el.innerHTML,dis=el.disabled;el.disabled=true;el.innerHTML=`<span class="spin"></span> ${esc(label||'Memproses…')}`;return()=>{el.disabled=dis;el.innerHTML=old}}

function applyLogin(L){if(!L)return;const q=s=>document.querySelector(s),t=(s,v)=>{const e=q(s);if(e)e.textContent=v};
 const b=q('#lb');if(b){b.textContent=L.badge||'';b.style.display=L.badge?'':'none'}
 t('#lt',L.judul);t('#ls',L.sub);t('#lu',L.lblUser);t('#lp',L.lblPass);t('#go',L.tombol);
 const w=q('#lw');if(w){w.style.justifyContent=L.posisi==='Kiri'?'flex-start':L.posisi==='Kanan'?'flex-end':'center';w.style.paddingInline='clamp(1rem,6vw,5rem)'}
 const g=q('#lg');if(g&&L.logoSize){g.style.width=g.style.height=L.logoSize+'px'}
 if(/^https:\/\//.test(L.bg||'')){const s=document.documentElement.style;s.setProperty('--bg-img','url("'+L.bg+'")');document.documentElement.classList.add('hasbg')}}
// Layar proses di tengah layar (dipakai saat Penerbitan Surat Tugas & SPPD): menutup seluruh layar supaya Admin tahu proses sedang
// berjalan dan tidak menekan tombol dua kali. Mengembalikan {step(teks), tutup()}.
function prosesLayar(judul,teks){
 if(!document.getElementById('prosesCss')){const st=document.createElement('style');st.id='prosesCss';st.textContent='@keyframes prosesBar{0%{left:-40%}100%{left:100%}}@keyframes prosesDenyut{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.08);opacity:.85}}@media(prefers-reduced-motion:reduce){.proses-bar i,.proses-ikon{animation:none!important}}';document.head.appendChild(st)}
 const m=document.createElement('div');m.className='modal';m.style.cssText='z-index:97;background:rgba(0,0,0,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)';m.setAttribute('role','alertdialog');m.setAttribute('aria-live','assertive');
 m.innerHTML=`<div class="glass2 p-8" style="width:min(360px,100%);text-align:center"><div style="position:relative;width:76px;height:76px;margin:0 auto 18px"><div class="spin-lg" style="width:76px;height:76px;margin:0;position:absolute;inset:0"></div><span class="ms proses-ikon" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;color:var(--accent-text);animation:prosesDenyut 1.4s ease-in-out infinite">edit_document</span></div>
 <div class="font-bold text-lg" style="color:var(--heading)">${esc(judul)}</div><div id="prosesTeks" class="text-sm mt-1" style="color:var(--text-2)">${esc(teks||'')}</div>
 <div class="proses-bar" style="position:relative;height:6px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:18px"><i style="position:absolute;top:0;left:-40%;width:40%;height:100%;border-radius:9px;background:var(--accent-text);animation:prosesBar 1.1s ease-in-out infinite"></i></div>
 <div class="text-xs mt-3" style="color:var(--text-2)">Mohon tunggu, jangan tutup atau muat ulang halaman ini.</div></div>`;
 document.body.appendChild(m);
 return{step:t=>{const e=m.querySelector('#prosesTeks');if(e)e.textContent=t},tutup:()=>m.remove()}}
function loadingCard(msg,steps){ // animasi loading: logo berdenyut di dalam cincin berputar + bar berjalan + keterangan langkah yang berganti
 const lg=S.logo||store.get('sppd_logo')||'';
 $('#app').innerHTML=`<div class="min-h-screen flex items-center justify-center p-4"><div class="glass2 p-8 ldx" style="min-width:270px"><div class="ldx-ring"><div class="ldx-logo">${lg?`<img src="${esc(lg)}" alt="">`:'<span class="ms" style="font-size:38px;color:var(--accent-text)">assignment_turned_in</span>'}</div></div>
 <div class="font-semibold" style="color:var(--heading)">${esc(msg)}</div><div class="ldx-bar"></div><div class="ldx-step" id="ldxs">${esc((steps||['REGISTER SPPD'])[0])}</div></div></div>`;
 clearInterval(window._ldx);if(steps&&steps.length>1){let i=0;window._ldx=setInterval(()=>{const e=$('#ldxs');if(!e)return clearInterval(window._ldx);i=Math.min(i+1,steps.length-1);e.style.opacity=0;setTimeout(()=>{e.textContent=steps[i];e.style.opacity=1},200)},1400)}}
// ===== Lampu interaktif di halaman login: tarik tali -> lampu menyala -> kartu login muncul. Hanya tampilan; proses login (#u, #p, #go, api('login')) tidak diubah. =====
window._lampOn=false; // status lampu selama halaman belum dimuat ulang (setelah salah sandi, kartu tidak tersembunyi lagi)
function lampuCss(){if(document.getElementById('lampuCss'))return;const st=document.createElement('style');st.id='lampuCss';st.textContent=`
#lw.lampmode{gap:clamp(8px,4vw,64px)}
.lmp-wrap{position:relative;flex:0 0 auto;width:min(270px,64vw);touch-action:none;user-select:none;-webkit-user-select:none}
.lmp-wrap svg{position:relative;z-index:1;width:100%;height:auto;overflow:visible;display:block;touch-action:none}
.lmp-hint{position:relative;z-index:1}
.lmp-wrap::before{content:"";position:absolute;inset:-18% -30% -10% -30%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--accent) 34%,transparent),transparent 72%);opacity:0;transition:opacity 1s ease;pointer-events:none}
#lw[data-lamp=on] .lmp-wrap::before{opacity:1}
.lmp-bulb{opacity:.15;transition:opacity .5s ease}
#lw[data-lamp=on] .lmp-bulb{opacity:1}
.lmp-halo{opacity:0;transition:opacity .5s}
#lw[data-lamp=on] .lmp-halo{opacity:1}
.lmp-pull{cursor:grab;outline:none;touch-action:none}.lmp-pull:active{cursor:grabbing}
.lmp-pull:focus-visible .lmp-bead{stroke:#fff;stroke-width:3}
.lmp-hint{display:table;margin:8px auto 0;padding:6px 14px;border-radius:999px;background:rgba(5,15,20,.82);border:1px solid rgba(255,255,255,.18);font-size:12px;font-weight:500;color:#e3f4ef;transition:opacity .6s}
#lw[data-lamp=on] .lmp-hint{opacity:0}
#lcard{transition:opacity .8s ease .25s,transform .8s cubic-bezier(.2,.8,.2,1) .25s,visibility 0s}
#lcard.lampoff{opacity:0;visibility:hidden;transform:translateY(18px) scale(.97);pointer-events:none;transition:opacity .5s ease,transform .5s ease,visibility 0s linear .5s}
@media(max-width:820px){#lw.lampmode{flex-direction:column;justify-content:flex-start!important;padding-top:1.6rem}.lmp-wrap{width:min(210px,52vw)}}
@media(prefers-reduced-motion:reduce){#lcard,#lcard.lampoff,.lmp-wrap::before,.lmp-bulb,.lmp-halo,.lmp-hint{transition-duration:.01ms!important;transition-delay:0s!important}}`;document.head.appendChild(st)}
function lampuHtml(){return `<div class="lmp-wrap"><svg id="lmpSvg" viewBox="0 0 280 400" role="group" aria-label="Lampu meja dengan tali tarik"><defs>
<radialGradient id="lmpBg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".45" style="stop-color:var(--accent)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/></radialGradient>
<radialGradient id="lmpHg" cx=".5" cy=".5" r=".5"><stop offset="0" style="stop-color:var(--accent)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="140" cy="372" rx="70" ry="12" fill="#02080b" opacity=".7"/><ellipse cx="140" cy="362" rx="56" ry="10" fill="#16282a" stroke="#c9a24a" stroke-width="3"/>
<line x1="140" y1="356" x2="98" y2="218" stroke="#2b3d3b" stroke-width="9" stroke-linecap="round"/><circle cx="140" cy="354" r="7" fill="#0e1a1b" stroke="#c9a24a" stroke-width="3"/>
<g id="lmpHead"><line x1="98" y1="218" x2="150" y2="122" stroke="#2b3d3b" stroke-width="8" stroke-linecap="round"/><path d="M98 134 C98 76 128 54 152 54 C178 54 206 78 206 134 Z" fill="#1a2124" stroke="#2c373b" stroke-width="2"/>
<ellipse cx="152" cy="134" rx="54" ry="9" fill="#0b1214" stroke="#c9a24a" stroke-width="3"/><ellipse class="lmp-bulb" cx="152" cy="136" rx="42" ry="6" fill="url(#lmpBg)"/><circle class="lmp-bulb" cx="152" cy="140" r="17" fill="url(#lmpBg)"/><circle cx="152" cy="131" r="4" fill="#0b1214" stroke="#2c373b"/></g>
<circle cx="98" cy="218" r="10" fill="#0e1a1b" stroke="#c9a24a" stroke-width="4"/>
<g class="lmp-pull" id="lmpPull" role="button" tabindex="0" aria-pressed="false" aria-label="Tarik tali untuk menyalakan lampu"><line id="lmpStr" x1="152" y1="131" x2="152" y2="224" stroke="#c9a24a" stroke-width="2" stroke-linecap="round"/>
<circle id="lmpHalo" class="lmp-halo" cx="152" cy="224" r="20" fill="url(#lmpHg)"/><circle id="lmpGrab" cx="152" cy="224" r="26" fill="transparent"/><circle id="lmpBead" class="lmp-bead" cx="152" cy="224" r="8" fill="#c9a24a" stroke="#f3d27a" stroke-width="1.5"/></g></svg>
<p class="lmp-hint" id="lmpHint">Tarik tali untuk menyalakan</p></div>`}
function lampuInit(){
 const lw=$('#lw'),card=$('#lcard'),pull=$('#lmpPull'),bead=$('#lmpBead'),str=$('#lmpStr'),halo=$('#lmpHalo'),grab=$('#lmpGrab'),head=$('#lmpHead'),svg=$('#lmpSvg'),hint=$('#lmpHint');
 if(!lw||!card||!pull)return;
 const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let on=!!window._lampOn;
 const setOn=(v,anim)=>{on=v;window._lampOn=v;lw.dataset.lamp=v?'on':'off';card.classList.toggle('lampoff',!v);if(v)card.removeAttribute('inert');else card.setAttribute('inert','');
  pull.setAttribute('aria-pressed',v?'true':'false');pull.setAttribute('aria-label',v?'Tarik tali untuk mematikan lampu':'Tarik tali untuk menyalakan lampu');hint.textContent=v?'Tarik lagi untuk mematikan':'Tarik tali untuk menyalakan';
  if(v&&anim)setTimeout(()=>{const u=$('#u');if(u&&on&&!matchMedia('(pointer:coarse)').matches)u.focus({preventScroll:true})},900)};
 setOn(on,false);
 const AX=152,AY=131,RX=152,RY=224,L=RY-AY;let bx=RX,by=RY,vx=0,vy=0,tilt=0,dragging=false,fired=false,raf=0;
 const render=()=>{const dx=bx-RX,dy=by-RY,tt=Math.max(-10,Math.min(16,dx*.1+dy*.11));tilt+=(tt-tilt)*.35;head.setAttribute('transform','rotate('+tilt.toFixed(2)+' 98 218)');
  const r=tilt*Math.PI/180,c=Math.cos(r),s2=Math.sin(r),ox=AX-98,oy=AY-218,ax=98+ox*c-oy*s2,ay=218+ox*s2+oy*c;
  str.setAttribute('x1',ax.toFixed(1));str.setAttribute('y1',ay.toFixed(1));str.setAttribute('x2',bx.toFixed(1));str.setAttribute('y2',by.toFixed(1));
  [bead,halo,grab].forEach(e=>{e.setAttribute('cx',bx.toFixed(1));e.setAttribute('cy',by.toFixed(1))})};
 const loop=()=>{raf=0;if(!svg.isConnected)return;if(!dragging){vx+=(RX-bx)*.16;vy+=(RY-by)*.16;vx*=.82;vy*=.82;bx+=vx;by+=vy}render();
  if(!dragging&&Math.abs(vx)<.02&&Math.abs(vy)<.02&&Math.abs(bx-RX)<.05&&Math.abs(by-RY)<.05&&Math.abs(tilt)<.05){bx=RX;by=RY;tilt=0;render();return}raf=requestAnimationFrame(loop)};
 const wake=()=>{if(!raf)raf=requestAnimationFrame(loop)},kick=()=>{if(!reduce){vy+=9;wake()}};
 const toPt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
 pull.addEventListener('pointerdown',e=>{dragging=true;fired=false;vx=vy=0;pull.setPointerCapture(e.pointerId);e.preventDefault();wake()});
 pull.addEventListener('pointermove',e=>{if(!dragging)return;const p=toPt(e),max=L+64;let dx=p.x-AX,dy=Math.max(L*.6,p.y-AY),d=Math.hypot(dx,dy)||1;if(d>max){dx*=max/d;dy*=max/d;d=max}bx=AX+dx;by=AY+dy;
  if(!fired&&d>L+36){fired=true;setOn(!on,true)}wake()});
 pull.addEventListener('pointerup',()=>{if(!dragging)return;dragging=false;if(!fired&&Math.hypot(bx-RX,by-RY)<6){setOn(!on,true);kick()}wake()});
 pull.addEventListener('pointercancel',()=>{dragging=false;wake()});
 pull.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setOn(!on,true);kick()}});
 render()}
function loginView(){warmPing();lampuCss();if(window.Partikel)Partikel.halaman('login');$('#app').innerHTML=`<button class="btn2" id="th" aria-label="Ganti Tema" title="Ganti Tema" style="position:fixed;top:12px;right:12px;z-index:5"><span class="ms" id="thi"></span></button><div id="lw" class="min-h-screen flex items-center justify-center p-4 lampmode">${lampuHtml()}<div id="lcard" class="glass2 p-8 w-full max-w-md${window._lampOn?'':' lampoff'}">
<div class="text-center"><div id="lg" style="width:84px;height:84px;margin:0 auto" class="flex items-center justify-center"><div style="background:var(--primary);color:#fff;width:64px;height:64px;border-radius:16px" class="flex items-center justify-center"><span class="ms" style="font-size:34px">assignment_turned_in</span></div></div>
<div id="lb" class="text-xs font-bold mt-3" style="letter-spacing:.1em;color:var(--accent-text);display:none"></div><h1 id="lt" class="text-2xl font-bold mt-1" style="color:var(--heading)">REGISTER SPPD</h1><p id="ls" style="color:var(--text-2)">Penomoran & Registrasi Surat Tugas / SPPD</p></div>
<label id="lu" for="u">Username / NIP</label><input id="u" class="inp" autocomplete="username"><label id="lp" for="p">Kata Sandi</label><div style="position:relative"><input id="p" type="password" class="inp" autocomplete="current-password" style="padding-right:2.6rem"><button type="button" id="pv" class="ms" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi" style="position:absolute;right:.4rem;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;color:var(--text-2);padding:.3rem;line-height:1">visibility</button></div>
<button class="btn w-full mt-5" id="go">Masuk ke Sistem</button><div id="lf" class="text-center text-xs mt-5" style="color:var(--text-2)"></div></div></div>`;
 const go=async()=>{const uname=$('#u').value,pass=$('#p').value;loadingCard('Masuk ke sistem…',['Memeriksa akun…','Mengambil data…','Menyiapkan dashboard…','Hampir selesai…']);
  const r=await run(()=>api('login',uname,pass));
  if(!r){if(S._maint){S._maint=false;return}loginView();const iu=$('#u');if(iu){iu.value=uname;iu.focus()}return}
  Object.assign(S,{t:r.t,role:r.role,nama:r.nama});store.set('sppd_t',r.t);fill(r);
  await loginSuccessAnim();shell()};
 lampuInit();$('#th').onclick=flip;setTheme(document.documentElement.dataset.theme);$('#go').onclick=go;$('#p').onkeydown=e=>{if(e.key==='Enter')go()};
 $('#pv').onclick=()=>{const ip=$('#p'),show=ip.type==='password';ip.type=show?'text':'password';const b=$('#pv');b.textContent=show?'visibility_off':'visibility';b.title=b.ariaLabel=show?'Sembunyikan kata sandi':'Tampilkan kata sandi'};
 try{applyLogin(JSON.parse(store.get('sppd_login')||'null'))}catch(e){} // pulihkan judul/subjudul tersimpan secara instan, sebelum menunggu jaringan
 try{look(JSON.parse(store.get('sppd_look')||'null'))}catch(e){} // pulihkan warna & latar tersimpan secara instan juga (sebelumnya hanya teks yang dipulihkan dari cache, warna & logo selalu menunggu publicInfo() - itu sebabnya terasa lama di HP/koneksi lambat)
 const cl=store.get('sppd_logo');if(cl&&$('#lg'))$('#lg').innerHTML=`<img src="${cl}" alt="Logo" style="max-width:100%;max-height:100%">`; // pulihkan logo tersimpan secara instan juga
 {const cf=store.get('sppd_foot');if(cf&&$('#lf'))$('#lf').textContent=cf} // pulihkan tulisan footer tersimpan secara instan juga (sebelumnya baru muncul setelah server membalas)
 api('publicInfo').then(r=>{if(!r)return;look(r.look);store.set('sppd_look',JSON.stringify(r.look||{}));if(r.login){store.set('sppd_login',JSON.stringify(r.login));applyLogin(r.login)}if($('#lf'))$('#lf').textContent=r.footer||'';store.set('sppd_foot',r.footer||'');if(r.logo&&$('#lg')){$('#lg').innerHTML=`<img src="${r.logo}" alt="Logo" style="max-width:100%;max-height:100%">`;store.set('sppd_logo',r.logo)}}).catch(()=>{})}
function loginSuccessAnim(){return new Promise(res=>{const d=document.createElement('div');d.className='loksucc';
 d.innerHTML=`<div class="lokcheck"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6"/></svg></div><div class="lokt">LOGIN SUCCESS!!</div>`;
 document.body.appendChild(d);setTimeout(()=>{d.remove();res()},700)})}
function stamp(){const e=$('#sy');if(e&&S.at)e.textContent='Diperbarui '+S.at.toLocaleTimeString('id-ID',{hour12:false}).replace(/\./g,':')}
function fill(r){S._sig=bootSig(r);if(r.look&&!S._twPrev){look(r.look);store.set('sppd_look',JSON.stringify(r.look))} // warna tampilan dari Control Panel ikut terbarui untuk pengguna yang sudah login
 S.cfgCache=null;S.dpaCache={};S.bkuCache=null;S.pegCache=null;S.ajuanElig=null;S.ajuanList=null;S.maintenance=!!r.maintenance;S.maintPesan=r.maintPesan||'';S.ver=r.ver;S.sync=r.sync||60;S.at=new Date();if(r.role){S.role=r.role;S.nama=r.nama}S.bidang=r.bidang||'';S.jadwal=r.jadwal||[];S.d=r.data;S.pg=r.pegawai;S.us=r.users;S.kwi=r.kwi||[];S.lap=r.lap||[];S.wil=r.wilayah||[];S.foto=r.foto||'';S.tarif=r.tarif||S.tarif;S.logo=r.logo;S.footer=r.footer;S.akses=r.akses||{};look(r.look);
 if(S.t&&!r._t){try{localStorage.setItem('sppd_boot',JSON.stringify(Object.assign({},r,{_t:S.t,t:undefined})))}catch(e){store.del('sppd_boot')}}} // simpan data terakhir di perangkat ini untuk pembukaan berikutnya yang instan
async function load(){const r=await run(()=>api('boot',S.t));if(!r)return;fill(r);shell()}
/* Sinkron otomatis: periksa perubahan Spreadsheet secara berkala; muat ulang data bila berubah */
const bootSig=r=>{try{const o=Object.assign({},r);delete o.ver;delete o.t;delete o._t;return JSON.stringify(o)}catch(e){return''}}; // tanda isi data (tanpa token & penanda waktu) - untuk tahu apakah perlu digambar ulang
function ldxOverlay(msg,steps,okTxt){ // animasi seperti saat login, tampil di atas halaman (dipakai tombol Update Data)
 const lg=S.logo||store.get('sppd_logo')||'',d=document.createElement('div');d.className='ldx-ov';
 d.innerHTML=`<div class="glass2 p-8 ldx" style="min-width:270px"><div class="ldx-ring"><div class="ldx-logo">${lg?`<img src="${esc(lg)}" alt="">`:'<span class="ms" style="font-size:38px;color:var(--accent-text)">sync</span>'}</div></div><div class="font-semibold" style="color:var(--heading)">${esc(msg)}</div><div class="ldx-bar"></div><div class="ldx-step">${esc(steps[0])}</div></div>`;
 document.body.appendChild(d);const st=d.querySelector('.ldx-step'),t0=Date.now();let i=0;
 const iv=setInterval(()=>{i=Math.min(i+1,steps.length-1);st.style.opacity=0;setTimeout(()=>{st.textContent=steps[i];st.style.opacity=1},200)},1200);
 return ok=>{clearInterval(iv);setTimeout(()=>{if(ok){st.style.opacity=1;st.textContent=okTxt||'Data terbaru siap ✓';st.style.color='#22c55e'}d.classList.add('out');setTimeout(()=>d.remove(),ok?650:250)},Math.max(0,700-(Date.now()-t0)))}}
function onlineDot(){const e=$('#ond');if(!e)return;const on=navigator.onLine!==false;e.classList.toggle('off',!on);const b=$('#rf');if(b)b.title=on?'Update Data - terhubung ke Spreadsheet':'Update Data - tidak ada koneksi internet'}
addEventListener('online',onlineDot);addEventListener('offline',onlineDot);
async function refresh(silent){if(silent)return refresh0_(true); // tombol Update Data: tampilkan animasi, data tetap diambil langsung dari Spreadsheet
 const done=ldxOverlay('Memperbarui data…',['Menghubungkan ke Spreadsheet…','Mengambil data terbaru…','Menyiapkan tampilan…']);const at=S.at;
 try{await refresh0_(false)}finally{done(S.at!==at)}} // S.at berubah = data berhasil diambil
async function refresh0_(silent){let r;try{r=await api('boot',S.t,!silent)}catch(e){const m=e.message||'';if(/Sesi berakhir/.test(m))return logout();if(/^\[MAINT\]|dalam perbaikan/.test(m))return maintScreen(m);if(!silent)toast(m||'Gagal memuat data',1);return}
 if(silent&&S._sig&&bootSig(r)===S._sig){S.at=new Date();stamp();return} // pembaruan di belakang layar: data sama persis -> tidak perlu menggambar ulang
 fill(r);stamp();if(!silent)toast('Data diperbarui dari Spreadsheet');setTimeout(onlineDot,0);
 if(S.view==='input'&&$('#ps')){refreshPs();return} // form Input Surat Tugas dilindungi terpisah - tidak di-render ulang penuh supaya draft yang sedang diisi tidak hilang
 if(document.querySelector('.modal'))return; // ada modal (mis. Ubah Surat Tugas) sedang terbuka - jangan ganggu
 // CATATAN: sebelumnya di sini juga ditahan kalau fokus sedang ada di input/select mana pun (mis. kolom cari di Rekap),
 // tapi itu bikin tombol "Update Data" terlihat tidak melakukan apa-apa saat fokus masih ada di kolom cari - padahal
 // data di baliknya sebenarnya sudah ter-update, cuma tabelnya tidak ikut digambar ulang. Kolom cari sendiri sudah
 // menyimpan isiannya di S.q dan menggambar ulang nilainya setiap render, jadi aman untuk digambar ulang di sini.
 const y=scrollY;shell();scrollTo(0,y)}
async function restore(){const t=store.get('sppd_t'); // pulihkan sesi setelah halaman di-refresh
 if(!t)return loginView();S.t=t;
 let snap=null;try{snap=JSON.parse(store.get('sppd_boot')||'null')}catch(e){}
 if(snap&&snap._t===t){try{fill(snap);const v=store.get('sppd_v');if(v&&menu().some(m=>m[0]===v))S.view=v;shell();refresh(true);return}catch(e){S=S0();S.t=t}} // buka seketika dari data terakhir di perangkat ini, lalu diperbarui dari server di belakang layar
 loadingCard('Memuat…',['Memeriksa sesi…','Mengambil data…','Menyiapkan dashboard…']);
 try{const r=await api('boot',t);fill(r);const v=store.get('sppd_v');if(v&&menu().some(m=>m[0]===v))S.view=v;shell()}catch(e){const m=e.message||'';if(/^\[MAINT\]|dalam perbaikan/.test(m))return maintScreen(m);store.del('sppd_t');store.del('sppd_v');S=S0();loginView()}}

const menu0=()=>S.role==='Pegawai'?[['dash','dashboard','Dashboard & Statistik']]:S.role==='Kasubag Keuangan'?[['dash','dashboard','Dashboard & Statistik'],['dpa','account_balance_wallet','DPA Perjalanan Dinas'],['pencairan','request_quote','Pengajuan Pencairan'],RRPD_MENU,['kwi','receipt_long','Cetak Kwitansi'],['bku','menu_book','Buku Kas Umum (BKU)']]:['KABID','KASI','SEKRETARIS'].includes(S.role)?[['dash','dashboard','Dashboard & Statistik'],['dpa','account_balance_wallet','DPA Perjalanan Dinas']]:[['dash','dashboard','Dashboard & Statistik'],['rekap','table','Rekap & Data SPPD'],['riwayat','person_search','Riwayat Perjalanan Petugas'],['input','edit_document','Input Surat Tugas & SPPD'],['kalk','calculate','Kalkulator Perjalanan'],['pim','workspace_premium','Surat Tugas Pimpinan'],['kwi','receipt_long','Cetak Kwitansi'],['dpa','account_balance_wallet','DPA Perjalanan Dinas'],['pencairan','request_quote','Pengajuan Pencairan'],RRPD_MENU,['lap','summarize','Laporan Perjalanan Dinas'],...(sup()?[['bku','menu_book','Buku Kas Umum (BKU)'],['pegawai','badge','Data Master Pegawai'],['tampilan','palette','Warna Tampilan'],['users','manage_accounts','Manajemen Pengguna'],['pjb','draw','Pejabat Penandatangan'],['cfg','print','Pengaturan Cetak'],['akses','lock_person','Hak Akses Fitur'],['log','history','Log Aktivitas'],['dbsheet','table','Database Spreadsheet']]:[])];
const menu=()=>menu0().filter(m=>izin(m[0])); // menu yang disembunyikan lewat Hak Akses Fitur tidak ditampilkan
const BNAV_LABEL={dash:'Dashboard',rekap:'Rekap',riwayat:'Riwayat',tampilan:'Warna',input:'Input',pim:'Pimpinan',akses:'Akses',kwi:'Kwitansi',dpa:'DPA',pencairan:'Pencairan',rrpd:'RRPD',lap:'Laporan',bku:'BKU',pegawai:'Pegawai',users:'Pengguna',pjb:'TTD',cfg:'Cetak',log:'Log',dbsheet:'Database'};
fetch('app-data.json').then(r=>r.json()).then(j=>{if(j&&j.navLabels)Object.assign(BNAV_LABEL,j.navLabels)}).catch(()=>{}); // opsional - timpa label navigasi bawah bila app-data.json ada isinya; gagal/tidak ada file = tetap pakai label bawaan di atas, tidak memengaruhi apa pun
const bLbl=m=>BNAV_LABEL[m[0]]||m[2].split(' ')[0];
const bitemHtml=(m,cls)=>`<div class="${cls||'bitem'} ${S.view===m[0]?'on':''}" data-v="${m[0]}" role="button" tabindex="0"><span class="ms">${m[1]}</span><span>${bLbl(m)}</span></div>`;
function bmenuSheet(){const mi=menu();const ov=document.createElement('div');ov.className='bscrim';
 const sh=document.createElement('div');sh.className='bsheet';
 sh.innerHTML=`<div class="flex items-center justify-between mb-3"><b style="color:var(--heading)">Menu</b><button class="btn2" id="bsx" aria-label="Tutup">Tutup</button></div><div class="grid4">${mi.map(m=>bitemHtml(m,'bitem2')).join('')}</div>`;
 document.body.appendChild(ov);document.body.appendChild(sh);
 document.body.classList.add('bopen');const close=()=>{ov.remove();sh.remove();document.body.classList.remove('bopen')};
 ov.onclick=close;sh.querySelector('#bsx').onclick=close;
 sh.querySelectorAll('.bitem2').forEach(n=>n.onclick=()=>{close();if(n.classList.contains('on'))return;S.view=n.dataset.v;S.page=1;shell()})}
// ---------- Menu grup di sidebar (submenu buka-tutup) - hanya tampilan; halaman & izin tetap dari menu() ----------
const NAV_GRUP=[{id:'pengajuan',ikon:'assignment',nama:'Pengajuan',isi:['kwi','lap','pencairan']},{id:'cp',ikon:'tune',nama:'Control Panel',isi:['tampilan','users','pjb','cfg','akses','log','dbsheet']}];
function sideNav(mi){const item=(m,sub)=>`<div class="nav${sub?' sub':''} ${S.view===m[0]?'on':''}" data-v="${m[0]}" role="button" tabindex="0" title="${m[2]}"><span class="ms">${m[1]}</span><span class="nav-label">${m[2]}</span></div>`;
 const pakai={};NAV_GRUP.forEach(g=>{const a=g.isi.map(k=>mi.find(m=>m[0]===k)).filter(Boolean);if(a.length>=2)pakai[g.id]={g,a}}); // grup dipakai bila peran ini punya minimal 2 halamannya
 const sudah={};return mi.map(m=>{const gid=Object.keys(pakai).find(k=>pakai[k].g.isi.includes(m[0]));if(!gid)return item(m);if(sudah[gid])return'';sudah[gid]=1;
  const {g,a}=pakai[gid],aktif=a.some(x=>x[0]===S.view),buka=aktif||store.get('sppd_grp_'+g.id)!=='0';
  return`<div class="navgrp${buka?' open':''}${aktif?' act':''}"><div class="navg" data-g="${g.id}" role="button" tabindex="0" aria-expanded="${buka}" title="${g.nama}"><span class="ms">${g.ikon}</span><span class="nav-label">${g.nama}</span><span class="ms navchev nav-label">expand_more</span></div><div class="navsub">${a.map(x=>item(x,1)).join('')}</div></div>`}).join('')}
function shell(){if(!izin(S.view))S.view='dash';store.set('sppd_v',S.view);if(window.Partikel)Partikel.halaman(S.view);if(S._twPrev&&S.view!=='tampilan'){S._twPrev=0;try{look(JSON.parse(store.get('sppd_look')||'null'))}catch(e){}} // pratinjau Warna Tampilan yang belum disimpan dikembalikan saat pindah menu
 const mi=menu(),sc=store.get('sppd_side')==='1';$('#app').innerHTML=`<div class="flex gap-3 p-3" style="min-height:100vh"><aside id="side" class="glass p-3 shrink-0 flex flex-col${sc?' collapsed':''}">
<div class="p-3 mb-2 flex items-center gap-3 sb-brand">${S.logo?`<img src="${S.logo}" alt="Logo" style="width:40px;height:40px;object-fit:contain;flex:none">`:''}<div class="sb-text"><b style="color:var(--heading);font-size:16px">REGISTER SPPD</b><div class="text-xs" style="color:var(--text-2)">Satpol PP & Damkar</div></div></div>
${sideNav(mi)}
<div class="glass p-3 mt-auto text-xs sb-foot"><div class="flex items-center gap-3">${ava(S.foto,S.nama,40)}<div class="sb-text"><b>${esc(S.nama)}</b><br>${esc(S.role)}${S.bidang?' · '+esc(S.bidang):''}</div></div></div></aside>
<main class="flex-1 min-w-0"><div class="glass flex items-center flex-wrap gap-2 px-3 py-2 mb-3" style="border-radius:1rem"><button class="btn2" id="tg" aria-label="Ciutkan atau perluas sidebar" title="Ciutkan atau perluas sidebar"><span class="ms" id="tgi">${sc?'menu':'menu_open'}</span></button>
<b class="text-lg sm:text-xl" style="min-width:0">${esc(menu().find(m=>m[0]===S.view)[2])}</b><div class="flex items-center gap-2" style="margin-left:auto"><button class="btn2" id="rf" aria-label="Update Data" title="Update Data - terhubung ke Spreadsheet"><span class="ondot" id="ond"></span> <span class="hidden sm:inline">Update Data</span></button><button class="btn2" id="th" aria-label="Ganti Tema" title="Ganti Tema"><span class="ms" id="thi"></span></button><button class="btn2" onclick="keluarTanya()" aria-label="Keluar" title="Keluar"><span class="ms">logout</span> Keluar</button></div></div><div id="main" class="fadein"></div><footer class="text-center text-xs mt-10 pb-2" style="color:var(--text-2)">${esc(S.footer)}</footer></main>
${mi.length>1?`<nav id="bnav">${mi.slice(0,2).map(m=>bitemHtml(m)).join('')}<div class="bfab" id="bmore" role="button" tabindex="0" aria-label="Menu lainnya" title="Menu lainnya"><span class="ms">apps</span></div>${mi.slice(-2).map(m=>bitemHtml(m)).join('')}</nav>`:''}</div>`;
 function sideToggle(){const s=$('#side');s.classList.toggle('collapsed');const on=s.classList.contains('collapsed');store.set('sppd_side',on?'1':'0');const ic=$('#tgi');if(ic)ic.textContent=on?'menu':'menu_open'}
 $('#tg').onclick=sideToggle;
 if($('#bmore'))$('#bmore').onclick=bmenuSheet;
 document.querySelectorAll('.nav,.bitem').forEach(n=>n.onclick=()=>{if(n.classList.contains('on'))return;S.view=n.dataset.v;S.page=1;shell()});
 document.querySelectorAll('.navg').forEach(g=>g.onclick=()=>{const w=g.parentElement,o=!w.classList.contains('open');w.classList.toggle('open',o);g.setAttribute('aria-expanded',o);store.set('sppd_grp_'+g.dataset.g,o?'1':'0')});
 $('#th').onclick=flip;setTheme(document.documentElement.dataset.theme);$('#rf').onclick=()=>refresh(false);stamp();onlineDot();
 ({dash,rekap,input:inputV,pegawai:pegV,users:usrV,cfg:cfgV,kwi:kwiV,dpa:dpaV,pencairan:pencairanV,rrpd:rrpdV,lap:lapV,riwayat:riwayatV,tampilan:tampilanV,pjb:pjbV,bku:bkuV,log:logV,pim:pimV,akses:aksesV,dbsheet:dbsheetV,kalk:kalkV})[S.view]();animMenu_();if(!S._pf){S._pf=1;setTimeout(prefetchKeu,1500);setTimeout(prefetchPim_,2500)}}
// ---------- Animasi pindah menu (Opsi 3 - Kartu Bertahap) + warna menu yang ditekan ----------
// Hanya tampilan: judul, kartu & baris tabel muncul berurutan; menu yang ditekan berganti warna. Tidak dijalankan saat data diperbarui di belakang layar.
function animMenu_(){const pindah=S._lastView!==S.view;S._lastView=S.view;if(!pindah)return;
 try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return}catch(e){}
 const side=$('#side'),bn=$('#bnav');if(side)side.classList.add('nanim');if(bn)bn.classList.add('nanim');
 const m=$('#main');if(!m)return;const t0=Date.now();
 const jalan=()=>{let n=0;const el=[...m.children].flatMap(ch=>{const kartu=ch.querySelectorAll(':scope>.grid>*,:scope .grid>.glass,:scope .grid>.glass2,:scope tbody>tr');return kartu.length?[ch].concat([...kartu].slice(0,15)):[ch]});
  el.slice(0,24).forEach(e=>{if(e.classList.contains('stg'))return;e.classList.add('stg');e.style.animationDelay=Math.min(n++*40,700)+'ms'})};
 jalan();const ob=new MutationObserver(()=>{if(Date.now()-t0>1800||!m.isConnected)return ob.disconnect();jalan()});ob.observe(m,{childList:true});setTimeout(()=>ob.disconnect(),1900)} // halaman yang datanya menyusul (memuat) tetap ikut beranimasi
const dlXlsx=p=>dl('data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,'+p.b64,p.name);
async function dbsheetV(){ // Control Panel > Database Spreadsheet (Super Admin): tombol buka Spreadsheet; link hanya tampil, tidak bisa diedit/disalin dari sini
 const r=await run(()=>api('dbInfo',S.t));if(!r)return;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Database Spreadsheet</h1>
 <div class="glass p-4" style="max-width:720px"><div class="flex items-center gap-3 mb-3"><div class="glass2 flex items-center justify-center" style="width:44px;height:44px;border-radius:12px"><span class="ms">table</span></div><div><b>${esc(r.nama)}</b><div class="text-xs" style="color:var(--text-2)">Google Sheets · tempat semua data aplikasi disimpan</div></div></div>
 <div class="glass2 flex items-center gap-2 p-2 text-xs" style="color:var(--text-2);cursor:not-allowed;user-select:none" title="Link ditetapkan otomatis dan tidak bisa diubah"><span class="ms" style="font-size:16px">lock</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.url)}</span></div>
 <div class="mt-3"><button class="btn" id="dbOpen"><span class="ms">open_in_new</span> Buka Spreadsheet</button></div>
 <p class="text-xs mt-3" style="color:var(--amber,#f3d27a)"><span class="ms" style="font-size:16px;vertical-align:-3px">warning</span> Hati-hati: mengubah atau menghapus data langsung di spreadsheet dapat merusak aplikasi.</p></div>`;
 $('#dbOpen').onclick=()=>window.open(r.url,'_blank','noopener')}
async function logV(){const r=await run(()=>api('logList',S.t));if(!r)return;
 $('#main').innerHTML=`<div class="flex items-center justify-between flex-wrap gap-2 mb-3"><div><h1 class="text-2xl font-bold">Log Aktivitas</h1><p class="text-xs" style="color:var(--text-2)">Riwayat login, penerbitan/ubah/hapus Surat Tugas, Kwitansi, Laporan, dan manajemen pengguna. Menampilkan ${r.length} aktivitas terakhir.</p></div><button class="btn2" id="logClr" ${r.length?'':'disabled'}><span class="ms">delete_sweep</span> Hapus Log</button></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:860px"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>
 ${r.map(x=>`<tr><td class="t"><b>${esc(x.waktu)}</b></td><td class="t">${esc(x.pengguna)}</td><td class="t">${esc(x.peran)}</td><td class="t">${esc(x.aksi)}</td><td class="t">${esc(x.detail)}</td></tr>`).join('')||'<tr><td class="t" colspan="5">Belum ada aktivitas tercatat.</td></tr>'}</tbody></table></div>`;
 $('#logClr').onclick=async()=>{if(!await confirmDlg('Peringatan!! Seluruh riwayat Log Aktivitas akan dikosongkan dan tidak bisa dipulihkan kembali.\n\nHapus semua data Log Aktivitas?'))return;await run(()=>api('logClear',S.t),'Log Aktivitas dikosongkan');logV()}}

function yrs(){const y=[...new Set(S.d.map(r=>String(r.TglST).slice(0,4)))];if(!y.includes(S.yr))y.push(S.yr);return y.sort()}
function dash(){const d=S.d.filter(r=>String(r.TglST).startsWith(S.yr)),st=new Set(d.map(r=>r.NoST)).size,pg=new Set(d.map(r=>r.NIP)).size,avg=d.length?(d.reduce((a,r)=>a+Number(r.Lama),0)/d.length).toFixed(1):0;
 const per=(S.bidang?[S.bidang]:BID).map(b=>{const rs=d.filter(r=>r.Bidang===b),m={};rs.forEach(r=>m[r.Nama]=(m[r.Nama]||0)+1);return{b,st:new Set(rs.map(r=>r.NoST)).size,pg:Object.entries(m).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0]))}});
 const card=(i,l,v,u,k)=>`<div class="stat3d ${k}"><div class="itile3"><span class="ms" style="font-size:22px">${i}</span></div><div class="text-xs mt-3" style="opacity:.9;font-weight:600">${l}</div><div class="text-3xl font-bold mt-1">${v} <span class="text-sm font-normal" style="opacity:.85">${u}</span></div></div>`;
 $('#main').innerHTML=`<div class="hero mb-5 flex flex-wrap justify-between items-center gap-3"><span class="ms" aria-hidden="true" style="position:absolute;right:-22px;top:-30px;font-size:180px;opacity:.12;pointer-events:none;color:#fff">shield</span><div class="flex items-center gap-4" style="position:relative;z-index:1">${S.logo?`<img src="${S.logo}" alt="Logo" style="width:56px;height:56px;object-fit:contain">`:''}<div><div class="text-xs font-bold" style="letter-spacing:.12em;opacity:.85">REGISTER SPPD · SATPOL PP &amp; DAMKAR${S.bidang?' · '+esc(S.bidang).toUpperCase():''}</div><h1 class="text-3xl font-bold"><span id="gr"></span>, ${esc(S.nama)}</h1><p style="color:var(--text-2)">Ringkasan perjalanan dinas tahun ${S.yr}</p></div></div>
 <div class="flex items-center gap-2 flex-wrap" style="position:relative;z-index:1"><div class="glass2 px-4 py-2 flex items-center gap-3"><span class="ms" id="ci" style="font-size:34px;color:var(--accent-text)"></span><div><div id="ck" class="text-2xl font-bold" style="font-variant-numeric:tabular-nums"></div><div id="cd" class="text-xs" style="color:var(--text-2)"></div></div></div></div>
 <div class="flex gap-2" style="position:relative;z-index:1"><select id="yr" class="inp" style="width:auto" aria-label="Tahun">${yrs().map(y=>`<option ${y==S.yr?'selected':''}>${y}</option>`).join('')}</select>${adm()&&izin('btn')?'<button class="btn" id="nb">+ Buat Surat Tugas</button>':''}${sup()?`<button class="${S.maintenance?'btn-d':'btn2'}" id="mtBtn"><span class="ms">build</span> ${S.maintenance?'Nonaktifkan Mode Perbaikan':'Aktifkan Mode Perbaikan'}</button>`:''}</div></div>
 ${sup()&&S.maintenance?'<div class="glass p-4 mb-4" style="border:1px solid var(--red);color:var(--red);font-weight:600"><span class="ms" style="vertical-align:-4px">build</span> Mode Perbaikan sedang AKTIF — semua pengguna selain Super Admin tidak dapat menggunakan sistem sampai Anda menonaktifkannya kembali.</div>':''}
 ${sup()?'<div id="notifBox" class="mb-4"></div>':''}
 ${adm()&&izin('ping')?'<div id="lkBox" class="mb-4"></div>':''}
 ${sup()?`<div class="glass p-4 mb-4"><b>Pesan Mode Perbaikan</b><p class="text-xs" style="color:var(--text-2)">Teks ini tampil di layar pengguna lain saat Mode Perbaikan aktif. Kosongkan lalu Simpan untuk kembali ke pesan bawaan.</p><textarea id="mtMsg" class="inp mt-2" rows="2" maxlength="300" aria-label="Pesan Mode Perbaikan">${esc(S.maintPesan)}</textarea><div class="flex justify-end mt-2"><button class="btn2" id="mtSave"><span class="ms">save</span> Simpan Pesan</button></div></div>`:''}
 ${sup()?`<div class="glass p-4 mb-4"><div class="flex flex-wrap justify-between items-center gap-3"><div><b>Register Perjalanan Dinas</b><p class="text-xs" style="color:var(--text-2)">Download seluruh Surat Tugas &amp; SPPD satu tahun (semua bidang) dalam bentuk Excel, lengkap dengan kop, kertas Legal - Landscape.</p></div><div class="flex gap-2 items-center"><select id="regYr" class="inp" style="width:auto" aria-label="Tahun Register">${yrs().map(y=>`<option ${y==S.yr?'selected':''}>${y}</option>`).join('')}</select><button class="btn" id="regDl"><span class="ms">download</span> Download Excel</button></div></div></div>`:''}
 ${sup()?'<div id="arsipBox" class="mb-4"></div>':''}
 ${sup()?'<div id="backupBox" class="mb-4"></div>':''}
 ${sup()?'<div id="waBox" class="mb-4"></div>':''}
 <div class="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-5"${izin('stat')?'':' style="display:none"'}>${card('description','Total SPPD',d.length,'','s-blue')}${card('mail','Surat Tugas Terbit',st,'','s-green')}${card('directions_walk','Pegawai Bertugas',pg,'orang','s-amber')}${card('schedule','Rata-rata Durasi',avg,'hari','s-rose')}</div>
 ${izin('dpab')?'<div id="dpaBox" class="mb-5"></div>':''}
 <div class="grid gap-4 lg:grid-cols-3 mb-5"><div class="glass p-5 min-w-0 ${['Admin','Kasubag Keuangan','KABID','KASI'].includes(S.role)||!izin('perb')?'lg:col-span-3':'lg:col-span-2'}"${izin('tren')?'':' style="display:none"'}><b>Tren Penerbitan SPPD Bulanan</b><div style="position:relative;height:240px;max-width:100%;margin-top:.5rem"><canvas id="c1"></canvas></div></div>
 ${['Admin','Kasubag Keuangan','KABID','KASI'].includes(S.role)?'':'<div class="glass p-5 min-w-0"'+(izin('perb')?'':' style="display:none"')+'><b>Per Bidang</b><div style="position:relative;height:240px;max-width:100%;margin-top:.5rem"><canvas id="c2"></canvas></div></div>'}</div>
 ${['Kasubag Keuangan','SEKRETARIS'].includes(S.role)?'':`<div class="glass p-5"${izin('rkp')?'':' style="display:none"'}><b>Rekap Perjalanan Petugas</b><p class="text-xs" style="color:var(--text-2)">Surat Tugas yang diterbitkan dan jumlah perjalanan setiap pegawai tahun ${S.yr}</p>
 <div class="grid gap-4 md:grid-cols-2 mt-3">${per.map(o=>`<div class="glass p-4"><div class="flex justify-between items-center">${badge(o.b)}<div class="text-right"><span class="text-2xl font-bold">${o.st}</span> <small>perjalanan</small></div></div><div class="text-xs mt-1" style="color:var(--text-2)">${o.pg.length} pegawai bertugas</div>
 <div class="mt-2" style="max-height:220px;overflow:auto">${o.pg.map(([n,c])=>`<div class="flex justify-between py-1" style="border-bottom:1px solid var(--line)"><span>${esc(n)}</span><b>${c}×</b></div>`).join('')||'<small style="color:var(--text-2)">Belum ada perjalanan.</small>'}</div></div>`).join('')}</div></div>`}`;
 if(adm()||['Kasubag Keuangan','KABID','KASI','SEKRETARIS'].includes(S.role))dpaBox();tick();clearInterval(_clk);_clk=setInterval(tick,1000);$('#yr').onchange=e=>{S.yr=e.target.value;dash()};if($('#nb'))$('#nb').onclick=()=>{S.view='input';shell()};
 if($('#mtBtn'))$('#mtBtn').onclick=async()=>{const turnOn=!S.maintenance;
  if(turnOn&&!await confirmDlg('Semua pengguna selain Super Admin (Admin, KABID, KASI, SEKRETARIS, Kasubag Keuangan, Pegawai) tidak akan bisa menggunakan sistem sampai Anda menonaktifkan Mode Perbaikan ini kembali.\n\nAktifkan Mode Perbaikan sekarang?','Aktifkan Mode Perbaikan'))return;
  const done=busy($('#mtBtn'),'Memproses…');
  try{const ok=await run(()=>api('setMaintenance',S.t,turnOn),turnOn?'Mode Perbaikan diaktifkan':'Mode Perbaikan dinonaktifkan');if(ok!==undefined){S.maintenance=turnOn;dash()}}finally{done()}};
 if($('#mtSave'))$('#mtSave').onclick=async()=>{const done=busy($('#mtSave'),'Menyimpan…');try{const p=await run(()=>api('setMaintPesan',S.t,$('#mtMsg').value),'Pesan Mode Perbaikan disimpan');if(p!==undefined){S.maintPesan=p;$('#mtMsg').value=p}}finally{done()}};
 if($('#notifBox'))notifBox();
 if($('#lkBox'))lkBox();
 if($('#waBox'))waBox();
 if($('#arsipBox'))arsipBox();
 if($('#backupBox'))backupBox();
 if($('#regDl'))$('#regDl').onclick=async()=>{const done=busy($('#regDl'),'Membuat Excel…');try{const p=await run(()=>api('exportRegisterXlsx',S.t,$('#regYr').value),'Excel Register siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 charts.forEach(c=>c.destroy());const m=Array(12).fill(0),b=BID.map(x=>d.filter(r=>r.Bidang===x).length);d.forEach(r=>m[+String(r.TglST).slice(5,7)-1]++);
 const css=getComputedStyle(document.documentElement),col=v=>css.getPropertyValue(v).trim();
 Chart.defaults.color=col('--text-2');Chart.defaults.borderColor=col('--line');
 charts=[new Chart($('#c1'),{type:'line',data:{labels:BL.map(x=>x.slice(0,3)),datasets:[{label:'SPPD',data:m,borderColor:col('--accent-text'),backgroundColor:'rgba(16,185,129,.15)',fill:true,tension:.4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}}}),
 ...($('#c2')?[new Chart($('#c2'),{type:'doughnut',data:{labels:BID,datasets:[{data:b,backgroundColor:[col('--blue'),col('--teal'),col('--amber'),col('--red')]}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}})]:[])]}

function filt(){const q=S.q.toLowerCase();return S.d.filter(r=>(!q||[r.Nama,r.NIP,r.NoST,r.NoSPPD,r.Tujuan].join(' ').toLowerCase().includes(q))&&(!S.fb||r.Bidang===S.fb)&&(!S.fm||String(r.TglST).slice(0,7)===S.fm)).sort((a,b)=>String(b.TglST).localeCompare(a.TglST))}
const waktuInput=r=>{const m=String(r.Dibuat||'').match(/(\d{4}-\d{2}-\d{2}T[\d:.]+Z)\s*$/);return m?m[1]:''}; // jam & tanggal penginputan (kolom Dibuat)
// Rekap: Surat Tugas yang PALING BARU DIINPUT tampil paling atas - diurutkan menurut jam & tanggal penginputan (bukan Tanggal Surat Tugas).
// Data lama tanpa catatan jam input ditaruh di bawahnya, urut dari baris sheet paling bawah (paling baru) ke atas.
function urutInput(keys){const w={},u={};S.d.forEach((r,i)=>{const t=waktuInput(r);if(t&&(!w[r.NoST]||t<w[r.NoST]))w[r.NoST]=t;if(u[r.NoST]==null||i<u[r.NoST])u[r.NoST]=i});
 return keys.sort((a,b)=>(w[b]||'').localeCompare(w[a]||'')||u[b]-u[a])} // daftar No. ST diurutkan: paling baru diinput di atas (dipakai Rekap & Cetak Kwitansi)
function groups(){const m=new Map();filt().forEach(r=>{if(!m.has(r.NoST))m.set(r.NoST,[]);m.get(r.NoST).push(r)});return urutInput([...m.keys()])}
function rekap(){const g=groups(),n=10,pgs=Math.max(1,Math.ceil(g.length/n));S.page=Math.min(S.page,pgs);const v=g.slice((S.page-1)*n,S.page*n);
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3 flex items-center gap-2 flex-wrap">Rekapitulasi Surat Tugas & SPPD<button class="btn2" id="xx" style="font-size:.8rem"><span class="ms">download</span> Export Excel</button></h1><div class="glass p-4 mb-4 grid gap-3 md:grid-cols-3">
 <div class="md:col-span-3"><input id="q" class="inp" placeholder="Cari nama pegawai, NIP, nomor surat/SPPD, atau tujuan…" value="${esc(S.q)}" aria-label="Cari"></div>
 <select id="fb" class="inp" aria-label="Bidang"><option value="">Semua Bidang</option>${BID.map(b=>`<option ${S.fb==b?'selected':''}>${b}</option>`).join('')}</select>
 <input id="fm" type="month" class="inp" value="${S.fm}" aria-label="Bulan"><button class="btn2" id="rs">Reset Filter</button></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:980px"><thead><tr><th>No</th><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>No. SPPD</th><th>Bidang</th><th>Tujuan</th><th>Maksud Perjalanan Dinas</th><th>Lama</th><th>Aksi</th></tr></thead><tbody>
 ${v.map((k,i)=>{const all=S.d.filter(r=>r.NoST===k),x=all[0],nm=all.map(r=>+String(r.NoSPPD).split(' / ')[2]).filter(Boolean),un=[...new Set(nm)],kh=all.length>1&&un.length===1,rg=un.length>1?Math.min(...nm)+' – '+Math.max(...nm):(un[0]||'-'); // kh = Surat Tugas Khusus (satu SPPD untuk semua petugas)
 return`<tr><td class="t">${(S.page-1)*n+i+1}</td><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(k)}</td><td class="t">${rg}<br><small>${all.length} pegawai</small>${kh?'<br><span class="bd" style="background:rgba(245,158,11,.15);color:#d97706">Khusus · 1 SPPD</span>':''}</td><td class="t">${badge(x.Bidang)}</td><td class="t">${esc(x.Tujuan)}</td><td class="t">${esc(x.Maksud)}</td><td class="t">${x.Lama} hr</td>
 <td class="t"><div class="flex gap-1 flex-wrap"><button class="btn2" data-a="pv" data-i="${esc(k)}" aria-label="Generate Surat Tugas dan SPPD" title="Generate Surat Tugas dan SPPD"><span class="ms">auto_awesome</span></button><button class="btn2" data-a="pvst" data-i="${esc(k)}" aria-label="Cetak Surat Tugas" title="Cetak Surat Tugas"><span class="ms">assignment</span></button><button class="btn2" data-a="ttdb" data-i="${esc(k)}" aria-label="TTD Belakang SPPD" title="TTD Belakang SPPD"><span class="ms">draw</span></button>${adm()?`<button class="btn2" data-a="ed" data-i="${esc(k)}" aria-label="Ubah" title="Ubah"><span class="ms">edit</span></button>${sup()?`<button class="btn-d" data-a="dl" data-i="${esc(k)}" aria-label="Hapus" title="Hapus"><span class="ms">delete</span></button>${loncat(k)?`<button class="btn2" data-a="rn" data-i="${esc(k)}" aria-label="Rapikan Nomor" title="Rapikan Nomor — nomor Surat Tugas ini meloncat, geser supaya melanjutkan nomor sebelumnya" style="color:#d97706;border-color:#d97706"><span class="ms">format_list_numbered</span></button>`:''}`:''}`:''}</div></td></tr>`}).join('')||`<tr><td class="t" colspan="9">Tidak ada data.</td></tr>`}</tbody></table></div>
 <div class="flex justify-between items-center mt-3"><small>${g.length} surat tugas</small><div class="flex gap-2 items-center"><button class="btn2" id="pv">‹</button><b>${S.page} / ${pgs}</b><button class="btn2" id="nx">›</button></div></div>`;
 const re=()=>{S.page=1;rekap()};$('#q').oninput=e=>{S.q=e.target.value;S.page=1;clearTimeout(window._d);window._d=setTimeout(()=>{rekap();const q=$('#q');q.focus();q.setSelectionRange(99,99)},300)};
 $('#fb').onchange=e=>{S.fb=e.target.value;re()};$('#fm').onchange=e=>{S.fm=e.target.value;re()};$('#rs').onclick=()=>{S.q=S.fb=S.fm='';re()};
 $('#pv').onclick=()=>{S.page=Math.max(1,S.page-1);rekap()};$('#nx').onclick=()=>{S.page=Math.min(pgs,S.page+1);rekap()};
 $('#xx').onclick=async()=>{const done=busy($('#xx'),'Membuat Excel…');try{const p=await run(()=>api('exportRekapXlsx',S.t),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b.dataset.i,b))}
async function act(a,k,btn){const rs=S.d.filter(x=>x.NoST===k);
 const LDX_DOK=['Mengambil data Surat Tugas…','Menyusun dokumen…','Memasang kop & tanda tangan…','Hampir selesai…']; // animasi loading seperti saat login
 if(a==='pv'){const done=busy(btn,'Menyiapkan dokumen…'),ov=ldxOverlay('Generate Surat Tugas & SPPD…',LDX_DOK,'Dokumen siap ✓');let v;try{v=await run(()=>api('preview',S.t,k));if(v)prev(v,k)}finally{ov(!!v);done()}}
 if(a==='ttdb'){const done=busy(btn,'Menyiapkan…');try{const v=await run(()=>api('ttdbInfo',S.t,k));if(v)ttdbDlg(v,k)}finally{done()}}
 if(a==='pvsb'){const done=busy(btn,'Menyiapkan dokumen…'),ov=ldxOverlay('Cetak Belakang SPPD…',LDX_DOK,'Belakang SPPD siap ✓');let v;try{v=await run(()=>api('previewSPB',S.t,k));if(v)prev(v,k,'pdfSPB')}finally{ov(!!v);done()}}
 else if(a==='pvst'){const done=busy(btn,'Menyiapkan dokumen…'),ov=ldxOverlay('Cetak Surat Tugas…',LDX_DOK,'Surat Tugas siap ✓');let v;try{v=await run(()=>api('previewST',S.t,k));if(v)prev(v,k,'pdfST')}finally{ov(!!v);done()}}
 if(a==='pvsp'){const done=busy(btn,'Menyiapkan dokumen…'),ov=ldxOverlay('Cetak SPPD…',['Mengambil data SPPD…','Menyusun SPPD tiap pegawai…','Memasang kop…','Hampir selesai…'],'SPPD siap ✓');let v;try{v=await run(()=>api('previewSP',S.t,k));if(v)prev(v,k,'pdfSP')}finally{ov(!!v);done()}}
 if(a==='dl'&&await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus Surat Tugas '+k+' beserta '+rs.length+' SPPD pegawai?')){const r=await run(()=>api('delST',S.t,k));if(r!==undefined)toast(r&&r.berikutnya?'Surat Tugas dihapus. Nomor berikutnya: '+r.berikutnya:'Surat Tugas dihapus');await load()}
 if(a==='ed')edit(rs);
 if(a==='rn'){const g=loncat(k);if(!g)return;if(!await confirmDlg('Nomor Surat Tugas '+k+' meloncat dari nomor sebelumnya ('+g.sebelum+').\n\nRapikan menjadi Surat Tugas '+(g.st)+' dan SPPD mulai '+(g.st+1)+'?\nKwitansi, Laporan, dan Pengajuan ikut disesuaikan.\n\nPerhatian: dokumen yang sudah dicetak dengan nomor lama perlu dicetak ulang.','Rapikan Nomor'))return;
  const done=busy(btn,'');try{const r=await run(()=>api('rapikanNomor',S.t,k));if(r){toast('Nomor dirapikan: '+r.baru+'. Nomor berikutnya: '+r.berikutnya);await load()}}finally{done()}}}
// Surat Tugas TERAKHIR yang nomornya meloncat dari nomor sebelumnya (hanya Super Admin) -> {st: nomor ST baru, sebelum: nomor terakhir sebelumnya}
function loncat(k){if(!sup())return null;const no=v=>+String(v||'').split('/').map(x=>x.trim()).slice(-3)[0]||0,th=v=>String(v||'').split('/').map(x=>x.trim()).pop();
 const y=th(k),mine=[],oth=[];(S.d||[]).forEach(r=>{if(th(r.NoST)!==y)return;(r.NoST===k?mine:oth).push(no(r.NoST),no(r.NoSPPD))});
 if(!mine.length)return null;const mn=Math.min(...mine),mx=oth.length?Math.max(...oth):0;return mn>mx+1?{st:mx+1,sebelum:mx}:null}
// saat dicetak: halaman dokumen memenuhi kertas (tanpa latar abu-abu, bayangan, jarak tepi tambahan, dan tanpa pengecilan tampilan HP)
const PRINT_CSS='<style>@media print{@page{margin:0}html{zoom:1!important}body{background:#fff!important;padding:0!important;margin:0!important}body>div{box-shadow:none!important;margin:0 auto!important;min-height:0!important;break-after:page;page-break-after:always}body>div:last-of-type{break-after:auto;page-break-after:auto}}</style>';
// ---------- TTD Belakang SPPD: isian pejabat yang menandatangani kotak II-V (bagian lain sama dengan Cetak Belakang SPPD) ----------
function ttdbDlg(v,key){const SEK=['II','III','IV','V'],d=JSON.parse(JSON.stringify(v.data||{})),m=document.createElement('div');let mode='lengkap';m.className='modal pvm';
 const val=(k,f)=>esc((d[k]&&d[k][f])||''),JB='<datalist id="tbj1"><option value="Camat '+esc(String(v.tujuan||'').replace(/^Kecamatan\s+/i,''))+'"><option value="Camat"><option value="Lurah"><option value="Kepala Desa"></datalist><datalist id="tbj2"><option value="Sekretaris Camat"><option value="Kepala Seksi Pemerintahan"><option value="Kepala Seksi Trantibum"><option value="Kepala Seksi Pelayanan Umum"><option value="Sekretaris Desa"></datalist>';
 m.innerHTML=`<div class="glass2 p-4 w-full" style="max-width:1180px;height:92vh;display:flex;flex-direction:column"><div class="flex justify-between items-center mb-2 gap-2 flex-wrap"><b>TTD Belakang SPPD</b><div class="flex gap-2 flex-wrap items-center">
 <div class="tb-mode"><button data-m="lengkap" class="on">Cetak lengkap</button><button data-m="isian">Isian saja</button></div>
 <button class="btn" id="tbs"><span class="ms">save</span> Simpan</button><button class="btn2" id="tbx"><span class="ms">table_view</span> Excel</button><button class="btn2" id="tbp"><span class="ms">print</span> Cetak</button><button class="btn2" id="tbc">Tutup</button></div></div>
 <div class="tb-isi"><div class="tb-form"><p class="tb-hint">Yang bisa diubah hanya <b>pejabat yang menandatangani</b> di kotak tanda tangan II–V. Bila bukan pimpinan yang tanda tangan, centang <b>an.</b> lalu isi jabatan penanda tangan. Isi lainnya sama dengan Cetak Belakang SPPD.</p>
 ${SEK.map((k,j)=>`<div class="tb-sek"><div class="tb-h"><b>${k}. ${j?'Tempat singgah berikutnya':'Tempat tujuan'}</b><small>${j?'opsional':esc(v.tujuan||'')}</small></div>
 <label class="tb-l">Jabatan pimpinan<input class="inp" list="tbj1" placeholder="mis. Camat Riung" data-k="${k}" data-f="jab" value="${val(k,'jab')}"></label>
 <label class="tb-cek"><input type="checkbox" data-k="${k}" data-f="an" ${val(k,'an')?'checked':''}><span>Bukan pimpinan yang tanda tangan (atas nama / <b>an.</b>)</span></label>
 <label class="tb-l tb-j2" style="${val(k,'an')?'':'display:none'}">Jabatan penanda tangan<input class="inp" list="tbj2" placeholder="mis. Kepala Seksi Pemerintahan" data-k="${k}" data-f="jab2" value="${val(k,'jab2')}"></label>
 <label class="tb-l">Nama<input class="inp" placeholder="Nama lengkap & gelar" data-k="${k}" data-f="nama" value="${val(k,'nama')}"></label>
 <label class="tb-l">NIP<input class="inp" placeholder="NIP (boleh kosong)" data-k="${k}" data-f="nip" value="${val(k,'nip')}"></label></div>`).join('')}${JB}</div>
 <iframe id="tbf" title="TTD Belakang SPPD" style="border:0;border-radius:.5rem;background:#cfd8d3;width:100%;height:100%;min-height:420px"></iframe></div></div>`;
 document.body.appendChild(m);const fr=m.querySelector('#tbf');
 const baca=()=>{m.querySelectorAll('[data-k]').forEach(e=>{const o=d[e.dataset.k]=d[e.dataset.k]||{};o[e.dataset.f]=e.type==='checkbox'?(e.checked?'1':''):e.value.trim()})};
 const isi=q=>!q||!(q.nama||q.jab)?'':'<span class="tbi">'+(q.an?'an. '+esc((q.jab||'').toUpperCase())+(q.jab2?'<br>'+esc(q.jab2):''):esc(q.jab||''))+'</span><span class="tbi">'+(q.nama?'<b><u>'+esc(q.nama)+'</u></b>':'')+(q.nip?'<br>NIP. '+esc(q.nip):'')+'</span>';
 const gambar=()=>{const doc=fr.contentDocument;if(!doc)return;doc.querySelectorAll('[data-tb]').forEach(x=>{x.innerHTML=isi(d[x.dataset.tb])});
  let st=doc.getElementById('tbm');if(!st){st=doc.createElement('style');st.id='tbm';doc.head.appendChild(st)}
  st.textContent=mode==='isian'?'body *{visibility:hidden!important}body>div,.tbi,.tbi *{visibility:visible!important}':''};
 const pas=()=>{try{const doc=fr.contentDocument;doc.documentElement.style.zoom='';const k=fr.clientWidth/Math.max(doc.documentElement.scrollWidth,840);doc.documentElement.style.zoom=k<1?k.toFixed(3):''}catch(e){}};
 fr.addEventListener('load',()=>{gambar();pas();setTimeout(pas,300)});fr.srcdoc=PRINT_CSS+v.html;addEventListener('resize',pas);
 m.querySelectorAll('[data-k]').forEach(e=>e.oninput=e.onchange=()=>{if(e.dataset.f==='an')e.closest('.tb-sek').querySelector('.tb-j2').style.display=e.checked?'':'none';baca();gambar()});
 m.querySelectorAll('.tb-mode button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;m.querySelectorAll('.tb-mode button').forEach(x=>x.classList.toggle('on',x===b));gambar()});
 m.querySelector('#tbs').onclick=async()=>{baca();const b=m.querySelector('#tbs'),done=busy(b,'Menyimpan…');try{const r=await run(()=>api('ttdbSave',S.t,key,d),'TTD Belakang tersimpan ✓');if(r)v.data=r}finally{done()}};
 m.querySelector('#tbx').onclick=async()=>{baca();const b=m.querySelector('#tbx'),done=busy(b,'Membuat Excel…');try{const p=await run(()=>api('xlsSPB',S.t,key,d,mode==='isian'),mode==='isian'?'Excel isian tanda tangan siap diunduh':'Excel Belakang SPPD siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 m.querySelector('#tbp').onclick=()=>{try{const w=fr.contentWindow;try{w.document.documentElement.style.zoom=''}catch(e){}w.focus();w.print();setTimeout(pas,500)}catch(e){toast('Perangkat ini tidak mendukung cetak langsung.',1)}};
 m.querySelector('#tbc').onclick=()=>{removeEventListener('resize',pas);m.remove()}}
function prev(v,key,fn){const m=document.createElement('div');m.className='modal pvm';
 const tp=fn==='kwiPdf'?'KWI':fn==='lapPdf'?'LAP':fn==='bkuPdf'?'BKU':fn==='rrpdPdf'?'RRPD':'ST',
 judul=fn==='pdfSPB'?'Cetak Belakang SPPD':fn==='pimPdfST'?'Cetak Surat Tugas Pimpinan':fn==='pimPdfSP'?'Cetak SPPD Pimpinan':fn==='pdfST'?'Cetak Surat Tugas':fn==='pdfSP'?'Cetak SPPD':tp==='KWI'?'Generate Kwitansi':tp==='LAP'?'Generate Laporan Perjalanan Dinas':tp==='BKU'?'Generate Buku Kas Umum (BKU)':tp==='RRPD'?'Generate RRPD':'Generate Surat Tugas dan SPPD',
 partial=fn==='pdfST'||fn==='pdfSP'||fn==='pdfSPB'||fn==='pimPdfST'||fn==='pimPdfSP'; // dokumen sebagian (ST saja / SPPD saja) tidak punya opsi Word/Edit di Docs
 m.innerHTML=`<div class="glass2 p-4 w-full" style="max-width:920px;height:92vh;display:flex;flex-direction:column"><div class="flex justify-between items-center mb-2 gap-2 flex-wrap"><b>${judul}</b><div class="flex gap-2 flex-wrap">${fn==='pdfSPB'?'':'<button class="btn" id="dl" aria-label="Unduh PDF" title="Unduh PDF"><span class="ms pv-ico">download</span><span class="pv-lbl">Unduh PDF</span></button>'}${tp==='KWI'||tp==='LAP'||fn==='pdfSPB'||fn==='pdfST'||fn==='pimPdfST'||fn==='pimPdfSP'?'<button class="btn2" id="dx" aria-label="Unduh Excel" title="Unduh Excel"><span class="ms">table_view</span> Excel</button>':''}${tp==='ST'&&fn!=='pdfSP'&&fn!=='pdfSPB'?'<button class="btn2" id="wa" aria-label="Kirim ke WhatsApp" title="Kirim ke WhatsApp" style="color:#fff;background:#25D366;border-color:#25D366;padding-left:.7rem;padding-right:.7rem"><span class="ms">chat</span></button>':''}<button class="btn2" id="pr"><span class="ms">print</span> Cetak</button>${partial||tp==='KWI'||tp==='LAP'?'':'<button class="btn2" id="dw"><span class="ms">description</span> Word</button><button class="btn2" id="dg"><span class="ms">edit</span> Edit di Docs</button>'}<button class="btn2" id="cl" aria-label="Tutup" title="Tutup"><span class="ms pv-ico">close</span><span class="pv-lbl">Tutup</span></button></div></div><iframe id="fr" title="${judul}" style="flex:1;border:0;border-radius:.5rem;background:#cfd8d3"></iframe></div>`;
 document.body.appendChild(m);if((/^pim/.test(fn||'')||/^PIM:/.test(key))&&$('#wa'))$('#wa').remove();$('#fr').srcdoc=PRINT_CSS+v;$('#cl').onclick=()=>{removeEventListener('resize',pas);m.remove();if(S._animKey===key){S._animKey='';document.querySelectorAll('.lv-mata').forEach(e=>{if(e.dataset.kv===key||e.dataset.lv===key){e.classList.remove('lv-baru');void e.offsetWidth;e.classList.add('lv-baru')}})}}; // setelah Generate: ikon mata muncul memantul saat pratinjau ditutup
 // HP: halaman dokumen (lebar 216 mm) dikecilkan otomatis supaya SELURUH halaman terlihat seperti di PC - termasuk tanda tangan & CAP di sisi kanan
 const fr=$('#fr'),pas=()=>{try{const d=fr.contentDocument;if(!d||!d.documentElement)return;d.documentElement.style.zoom='';const lebar=Math.max(d.documentElement.scrollWidth,840),k=fr.clientWidth/lebar;d.documentElement.style.zoom=k<1?k.toFixed(3):''}catch(e){}};
 fr.addEventListener('load',()=>{pas();setTimeout(pas,300)});addEventListener('resize',pas);
 $('#pr').onclick=()=>{try{const w=$('#fr').contentWindow;try{w.document.documentElement.style.zoom=''}catch(e){}w.focus();w.print();setTimeout(pas,500)}catch(e){toast('Perangkat ini tidak mendukung cetak langsung. Gunakan Unduh PDF lalu cetak dari situ.',1)}};
 if($('#dx'))$('#dx').onclick=async()=>{const done=busy($('#dx'),'Membuat Excel…'),spb=fn==='pdfSPB',lap=tp==='LAP',pim=/^pimPdf/.test(fn||''),stx=fn==='pdfST';try{const p=pim?await run(()=>api('pimXlsx',S.t,key,fn==='pimPdfSP'?'sp':'st'),'Excel siap diunduh'):stx?await run(()=>api('stXlsx',S.t,key),'Excel Surat Tugas siap diunduh'):await run(()=>api(spb?'xlsSPB':lap?'lapXlsx':'kwiXlsx',S.t,key),spb?'Excel Belakang SPPD siap diunduh':lap?'Excel Laporan siap diunduh':'Excel Kwitansi siap diunduh');if(p)dlXlsx(p)}finally{done()}}; // Kwitansi: Export Excel (menggantikan Word & Edit di Docs)
 if($('#dw'))$('#dw').onclick=async()=>{const done=busy($('#dw'),'Membuat Word…');try{const p=await run(()=>api('exportDoc',S.t,tp,key,'docx'),'Dokumen Word siap diunduh');if(p)dl('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,'+p.b64,p.name)}finally{done()}};
 if($('#dg'))$('#dg').onclick=async()=>{const done=busy($('#dg'),'Menyiapkan Docs…');try{const p=await run(()=>api('exportDoc',S.t,tp,key,'gdoc'),'Dokumen dibuat di Google Docs');if(!p)return;$('#dg').outerHTML=`<a class="btn2" href="${p.url}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px">Buka di Docs ↗</a>`;window.open(p.url,'_blank')}finally{done()}};
 // PDF disiapkan di LATAR BELAKANG begitu pratinjau terbuka (hanya Surat Tugas/SPPD), sehingga tombol Unduh PDF/Kirim WhatsApp langsung siap. Gagal diam-diam: tombol tetap bekerja seperti biasa.
 const pre=(fn==='pdfST'||fn==='pdfSP'||!fn)&&$('#dl')?api(fn||'pdf',S.t,key).catch(()=>null):null,getPdf=async()=>{const q=pre&&await pre;return q||api(fn||'pdf',S.t,key)};
 const pdfOv=()=>['ST','KWI','LAP'].includes(tp)?ldxOverlay('Membuat PDF…',['Menyusun dokumen…','Mengubah ke PDF…','Hampir selesai…'],'PDF siap ✓'):null; // animasi loading untuk Surat Tugas & SPPD
 if($('#wa'))$('#wa').onclick=async()=>{const done=busy($('#wa'),'Menyiapkan PDF…'),ov=pdfOv();let p;try{p=await run(()=>getPdf());if(p)stWaDlg(p,key)}finally{if(ov)ov(!!p);done()}};
 if($('#dl'))$('#dl').onclick=async()=>{const done=busy($('#dl'),'Membuat PDF…'),ov=pdfOv();let p;try{p=await run(()=>getPdf(),'PDF siap diunduh');if(!p)return;const A=document.createElement('a');A.href='data:application/pdf;base64,'+p.b64;A.download=p.name;document.body.appendChild(A);A.click();A.remove()}finally{if(ov)ov(!!p);done()}}}
// ---------- Kirim Surat Tugas ke WhatsApp ----------
// HP: file PDF dibagikan langsung lewat menu Bagikan (pilih WhatsApp). Komputer/peramban lama: PDF diunduh + WhatsApp dibuka dengan pesan ringkas, lalu PDF dilampirkan manual.
function stWaTeks(noST){const rs=(S.d||[]).filter(r=>r.NoST===noST),x=rs[0];if(!x)return'Surat Tugas Nomor: '+noST;
 const tg=x.Berangkat===x.Kembali?idnF(x.Berangkat):idnF(x.Berangkat)+' s.d. '+idnF(x.Kembali);
 return`*SURAT TUGAS*\nNomor: ${noST}\nTanggal: ${idnF(x.TglST)}\n\nMaksud: ${x.Maksud}\nTujuan: ${x.Tujuan}\nWaktu: ${tg} (${x.Lama} hari)\n\nPetugas (${rs.length} orang):\n${rs.map((r,i)=>(i+1)+'. '+r.Nama).join('\n')}\n\nFile PDF Surat Tugas terlampir.\n_${S.nama}${S.bidang?' - Bidang '+S.bidang:''}_`}
function stWaDlg(p,noST){const bin=atob(p.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
 const file=new File([u8],p.name,{type:'application/pdf'}),teks=stWaTeks(noST);let bisaFile=false;try{bisaFile=!!(navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
 const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg" style="max-height:92vh;overflow:auto"><h2 class="text-lg font-bold">Kirim Surat Tugas ke WhatsApp</h2>
 <p class="text-xs mt-1" style="color:var(--text-2)">${bisaFile?'Tekan <b>Bagikan PDF</b>, lalu pilih <b>WhatsApp</b> dan kontak/grup tujuan. File PDF dan pesan ikut terkirim.':'Perangkat ini tidak bisa membagikan file langsung. PDF akan diunduh dan WhatsApp dibuka dengan pesan di bawah - lampirkan file PDF yang terunduh ke chat.'}</p>
 <label for="waT">Pesan</label><textarea id="waT" class="inp" rows="9">${esc(teks)}</textarea>
 <div class="text-xs mt-2" style="color:var(--text-2)"><span class="ms" style="font-size:16px">picture_as_pdf</span> ${esc(p.name)}</div>
 <div class="flex gap-2 justify-end mt-4 flex-wrap"><button class="btn2" id="waX">Tutup</button>${bisaFile?'<button class="btn" id="waS" style="background:#25D366;border-color:#25D366"><span class="ms">share</span> Bagikan PDF</button>':''}<button class="btn2" id="waL"><span class="ms">chat</span> ${bisaFile?'Kirim Pesan Saja':'Unduh PDF &amp; Buka WhatsApp'}</button></div></div>`;
 document.body.appendChild(m);$('#waX').onclick=()=>m.remove();
 if($('#waS'))$('#waS').onclick=async()=>{try{await navigator.share({files:[file],title:p.name,text:$('#waT').value});m.remove()}catch(e){if(e&&e.name!=='AbortError')toast('Gagal membagikan: '+(e.message||e),1)}};
 $('#waL').onclick=()=>{if(!bisaFile)dl('data:application/pdf;base64,'+p.b64,p.name);window.open('https://wa.me/?text='+encodeURIComponent($('#waT').value),'_blank','noopener');m.remove()}}
function muatGbr(u){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('gambar tidak bisa dibaca'));i.src=u})}
async function gabungTtdCap(ttd,cap,uk){ // CAP di kiri, menimpa sebagian tanda tangan (seperti dicap manual); hasil PNG transparan
 const a=await muatGbr(ttd),b=await muatGbr(cap),k=Math.min(1,600/a.naturalWidth),sw=a.naturalWidth*k,sh=a.naturalHeight*k;
 const ch=Math.max(sh*uk,40),cw=b.naturalWidth*(ch/b.naturalHeight),sx=cw*0.45,W=Math.max(cw,sx+sw),H=Math.max(ch,sh);
 const cv=document.createElement('canvas');cv.width=Math.round(W);cv.height=Math.round(H);const g=cv.getContext('2d');
 g.globalAlpha=.88;g.drawImage(b,0,(H-ch)/2,cw,ch);g.globalAlpha=1;g.drawImage(a,sx,(H-sh)/2,sw,sh);
 return{data:cv.toDataURL('image/png'),skala:W/sw}}
const rpf=n=>'Rp '+Math.round(n).toLocaleString('en-US');
const dotN=n=>String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'),rpd=n=>'Rp '+dotN(n),dotIn_=el=>{const d=el.value.slice(el.selectionStart||0).replace(/\D/g,'').length;el.value=dotN(String(el.value).replace(/\D/g,''));let p=el.value.length,c=0;while(p>0&&c<d){p--;if(/\d/.test(el.value[p]))c++}try{el.setSelectionRange(p,p)}catch(e){}}; // titik pemisah ribuan (format Indonesia) untuk kolom angka uang
function pimSegar_(){S.dpaCache={};const b=$('#pmBody');if(b&&S._pimL)b.innerHTML=pimTbody_(S._pimL)} // Pimpinan: tanpa muat ulang seluruh data; cukup perbarui daftar di layar & kosongkan simpanan DPA agar dihitung ulang saat dibuka
function pimRs_(k){const x=(S._pimL||[]).find(z=>'PIM:'+z.ID===k)||{},lm=+x.Lama||1;let kb=x.Berangkat||'';try{const d=new Date(kb+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+lm-1);kb=d.toISOString().slice(0,10)}catch(e){}
 return[{NoST:k,Nama:'Kepala Satuan',Lama:lm,Maksud:x.Maksud||'',Tujuan:x.Tujuan||'',TglST:x.TglST||'',Berangkat:x.Berangkat||'',Kembali:kb,SubKegiatan:'',JenisPerjalanan:'Luar Kota',Bidang:'Pimpinan'}]} // data petugas Surat Tugas Pimpinan (Kepala Satuan) untuk dialog Kwitansi & Laporan
function dpaDet(b,y){if(b==='Pimpinan')return(S._pimL||[]).map(p=>{const k=S.kwi.find(z=>z.NoST==='PIM:'+p.ID);if(!k||String(p.TglST).slice(0,4)!==String(y))return null;const rs=pimRs_('PIM:'+p.ID);return{k,rs,t:Object.assign({},rs[0],{NoST:'Surat Tugas Pimpinan'})}}).filter(Boolean).sort((a,b)=>String(b.t.TglST).localeCompare(String(a.t.TglST)));
 return S.kwi.map(k=>{const rs=S.d.filter(r=>r.NoST===k.NoST);return rs.length&&rs[0].Bidang===b&&String(rs[0].TglST).slice(0,4)===String(y)?{k,rs,t:rs[0]}:null}).filter(Boolean).sort((a,b)=>String(b.t.TglST).localeCompare(String(a.t.TglST)))}
function dpaDetail(x,y){if(x.Bidang==='Pimpinan'&&!S._pimL){api('pimList',S.t).then(l=>{S._pimL=l;dpaDetail(x,y)}).catch(()=>{S._pimL=[];dpaDetail(x,y)});return}
 const L=dpaDet(x.Bidang,y),m=document.createElement('div');m.className='modal';
 const tot=L.reduce((a,o)=>a+o.rs.reduce((s,r)=>s+r.Lama*o.k.Tarif,0),0);
 m.innerHTML=`<div class="glass2 p-5 w-full" style="max-width:980px;max-height:92vh;overflow:auto"><div class="flex justify-between items-start gap-3 flex-wrap"><div><h2 class="text-lg font-bold">Detail Perjalanan Dinas — ${badge(x.Bidang)} ${y}</h2>
 <small style="color:var(--text-2)">Surat Tugas yang kwitansinya sudah terbit · Pagu ${rpd(x.Pagu)} · Jumlah ${rpd(x.Jumlah)} · Sisa <b style="color:${x.Sisa<0?'var(--red)':'inherit'}">${rpd(x.Sisa)}</b></small></div><button class="btn2" id="dx">Tutup</button></div>
 <div class="overflow-x-auto mt-3"><table class="w-full" style="min-width:760px"><thead><tr><th>No</th><th>Tanggal</th><th>Surat Tugas / Kwitansi</th><th>Tujuan</th><th>Pegawai (hari × tarif)</th><th>Total</th></tr></thead><tbody>
 ${L.map((o,i)=>{const t=o.rs.reduce((s,r)=>s+r.Lama*o.k.Tarif,0);return`<tr><td class="t">${i+1}</td><td class="t"><b>${idn(o.t.TglST)}</b><br><small>${o.t.Lama} hr</small></td><td class="t">${esc(o.t.NoST)}<br><small>Bukti: ${esc(o.k.Nomor||'-')} · ${esc(o.k.Jenis)}</small></td><td class="t">${esc(o.t.Tujuan)}</td>
 <td class="t">${o.rs.map(r=>`${esc(r.Nama)} <small style="color:var(--text-2)">${r.Lama} hr × ${rpd(o.k.Tarif)} = ${rpd(r.Lama*o.k.Tarif)}</small>`).join('<br>')}</td><td class="t"><b>${rpd(t)}</b></td></tr>`}).join('')||'<tr><td class="t" colspan="6">Belum ada kwitansi yang terbit untuk bidang ini.</td></tr>'}
 ${L.length?`<tr><td class="t" colspan="5"><b>TOTAL</b></td><td class="t"><b>${rpd(tot)}</b></td></tr>`:''}</tbody></table></div></div>`;
 document.body.appendChild(m);$('#dx').onclick=()=>m.remove()}
async function dpaBox(){const el=$('#dpaBox');if(!el)return;let r=S.dpaCache[S.yr];
 if(!r){el.innerHTML='<div class="glass p-5" style="color:var(--text-2)">Memuat DPA…</div>';try{r=await apiQ('dpaGet',S.t,S.yr);S.dpaCache[S.yr]=r}catch(e){el.innerHTML='';return}}if(!el.isConnected)return; // halaman sudah digambar ulang -> pemanggilan yang lebih baru yang mengisi
 const P=r.reduce((a,x)=>a+x.Pagu,0),J=r.reduce((a,x)=>a+x.Jumlah,0),tile=(l,v,c)=>`<div class="glass p-3"><div class="text-xs" style="color:var(--text-2)">${l}</div><div class="text-xl font-bold" style="color:${c||'inherit'}">${rpd(v)}</div></div>`;
 el.innerHTML=`<div class="glass p-5"><div class="flex flex-wrap justify-between items-center gap-3 mb-3"><b>DPA Perjalanan Dinas ${S.yr}${S.role==='SEKRETARIS'?' — Semua Bidang':''}</b><button class="btn2" id="dk">${dpaRO()?'Lihat DPA →':'Kelola DPA →'}</button></div>
 <div class="grid gap-3 grid-cols-1 sm:grid-cols-3 mb-4">${tile('Pagu Anggaran',P)}${tile('Jumlah (Realisasi)',J)}${tile('Sisa',P-J,P-J<0?'var(--red)':'')}</div>
 <div class="grid gap-3 md:grid-cols-2">${r.map(x=>{const pc=x.Pagu?Math.min(100,x.Jumlah/x.Pagu*100):0;return`<button class="glass p-3" data-d="${x.Bidang}" style="cursor:pointer;color:inherit;text-align:left" aria-label="Detail ${x.Bidang}"><div class="flex justify-between items-center">${badge(x.Bidang)}<small>${x.Pagu?(x.Jumlah/x.Pagu*100).toFixed(1)+'%':'-'}</small></div>
 <div class="text-xs mt-2" style="color:var(--text-2)">Pagu ${rpd(x.Pagu)} · Jumlah ${rpd(x.Jumlah)}</div><div class="mt-1" style="height:6px;border-radius:9px;background:var(--line)"><div style="height:6px;border-radius:9px;background:${x.Sisa<0?'var(--red)':'var(--accent-text)'};width:${pc}%"></div></div>
 <div class="text-sm mt-1">Sisa <b style="color:${x.Sisa<0?'var(--red)':'inherit'}">${rpd(x.Sisa)}</b></div></button>`}).join('')}</div></div>`;
 el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>dpaDetail(r.find(z=>z.Bidang===b.dataset.d),S.yr));$('#dk').onclick=()=>{S.dy=S.yr;S.view='dpa';shell()}}
// ---------- RRPD (Rincian Rencana Penggunaan Dana) - satu RRPD per Sub Kegiatan DPA, baris = Pengajuan Pencairan yang sudah disetujui ----------
// KECEPATAN: buka menu RRPD langsung menampilkan data terakhir yang tersimpan di browser (tanpa menunggu server),
// lalu diperbarui diam-diam di belakang layar; kunjungan pertama menampilkan tanda "Memuat…" seketika.
async function rrpdV(){const y=S.ry=S.ry||S.yr;S.rrpdCache=S.rrpdCache||{};const c=S.rrpdCache[y];
 if(c)rrpdRender(c,y);else $('#main').innerHTML='<h1 class="text-2xl font-bold mb-3">Rincian Rencana Penggunaan Dana (RRPD)</h1><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat RRPD…</div>';
 const r=c?await api('rrpdList',S.t,y).catch(()=>null):await run(()=>api('rrpdList',S.t,y));if(!r)return;
 S.rrpdCache[y]=r;const ae=document.activeElement;
 if(S.view==='rrpd'&&S.ry===y&&!document.querySelector('.modal')&&!(ae&&/^rj\d/.test(ae.id||''))&&JSON.stringify(r)!==JSON.stringify(c))rrpdRender(r,y)}
function rrpdRender(r,y){
 const gen=S.role==='Admin'||sup(); // Admin & Super Admin: Generate (1x) + lihat; Kasubag Keuangan, KABID, KASI, SEKRETARIS: hanya lihat (ikon mata)
 const key=(b,s)=>b+'|'+y+'|'+s.nama,pick=v=>{const [bi,si]=v.split('|').map(Number);return{b:r[bi],s:r[bi].subs[si]}};
 const mata=(bi,si,s)=>`<button class="btn2" data-rv="${bi}|${si}" aria-label="Lihat RRPD" title="${s.gen?'Lihat RRPD':'Belum di-generate'}" ${s.gen?'':'disabled'}><span class="ms">visibility</span></button>`;
 const aksi=(bi,si,s)=>!s.rows.length&&!s.gen?'<small style="color:var(--text-2)">Belum Ada Perjalanan untuk Sub Kegiatan ini</small>' // belum ada perjalanan (pengajuan disetujui): tanpa tombol Generate & ikon mata, untuk semua peran
  :s.gen?`<div class="flex gap-2 items-center flex-wrap">${mata(bi,si,s)}${sup()?`<button class="btn2" data-ru="${bi}|${si}" title="Generate Ulang (khusus Super Admin)"><span class="ms">refresh</span> Generate Ulang</button>`:''}<span><span class="bd" style="background:rgba(16,185,129,.15);color:var(--accent-text)">Sudah di-generate</span><br><small style="color:var(--text-2)">${esc(s.gen.tgl)} · ${esc(s.gen.oleh)}</small></span></div>`
  :`<div class="flex gap-2 items-center flex-wrap">${gen?`<button class="btn" data-rg="${bi}|${si}"><span class="ms">auto_awesome</span> Generate</button>`:''}${mata(bi,si,s)}${gen?'':'<small style="color:var(--text-2)">Belum di-generate Admin</small>'}</div>`;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Rincian Rencana Penggunaan Dana (RRPD)</h1>
 <p class="text-xs mb-3" style="color:var(--text-2)">Satu RRPD per Sub Kegiatan DPA. Baris pengeluaran diambil dari Pengajuan Pencairan yang sudah <b>disetujui Kasubag Keuangan</b>. ${gen?'Generate hanya bisa 1 kali per Sub Kegiatan; setelah itu lihat lewat ikon mata.':'Klik ikon mata untuk melihat RRPD yang sudah di-generate Admin bidang.'}</p>
 <div class="glass p-4 mb-4 flex flex-wrap items-end gap-3"><div><label for="ry">Tahun Anggaran</label><select id="ry" class="inp" style="width:auto">${yrs().map(t=>`<option ${t==y?'selected':''}>${t}</option>`).join('')}</select></div></div>
 <div class="grid gap-4" style="grid-template-columns:minmax(0,1fr)">${r.map((b,bi)=>`<div class="glass p-4" style="min-width:0"><div class="flex flex-wrap justify-between items-end gap-3 mb-3">${badge(b.bidang)}${gen?`<div class="flex flex-wrap items-end gap-2" style="flex:1;min-width:240px;justify-content:flex-end"><div style="flex:1;min-width:min(200px,100%);max-width:460px"><label for="rj${bi}">Jabatan penandatangan kanan (Kepala Bidang)</label><input id="rj${bi}" class="inp" value="${esc(b.jabatan)}"></div><button class="btn2" data-rj="${bi}">Simpan Jabatan</button></div>`:''}</div>
 <div class="text-xs mb-1 lg:hidden" style="color:var(--text-2)"><span class="ms" style="font-size:16px">swipe</span> Geser tabel ke samping untuk melihat Pengeluaran, Sisa Kas &amp; Aksi</div>
 <div class="overflow-x-auto" style="-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;touch-action:pan-x pan-y"><table class="w-full" style="min-width:820px"><thead><tr><th>Sub Kegiatan</th><th>Kode Rekening</th><th>Pagu DPA</th><th>Pengeluaran (disetujui)</th><th>Sisa Kas</th><th>${gen?'Aksi':'Lihat'}</th></tr></thead><tbody>
 ${b.subs.map((s,si)=>`<tr><td class="t"><b>${esc(s.nama)}</b><br><small>${esc(s.jenis)} · ${s.rows.length} pengajuan disetujui</small></td><td class="t">${esc(s.kode||'-')}</td><td class="t">${rpf(s.pagu)}</td><td class="t">${rpf(s.jumlah)}</td><td class="t" style="color:${s.sisa<0?'var(--red)':'inherit'}"><b>${rpf(s.sisa)}</b></td><td class="t">${aksi(bi,si,s)}</td></tr>`).join('')||`<tr><td class="t" colspan="6">Belum ada Sub Kegiatan di DPA bidang ini untuk tahun ${y}. Isi dulu di menu DPA Perjalanan Dinas.</td></tr>`}
 </tbody></table></div></div>`).join('')}</div>`;
 $('#ry').onchange=e=>{S.ry=e.target.value;rrpdV()};
 document.querySelectorAll('[data-rj]').forEach(bt=>bt.onclick=async()=>{const b=r[+bt.dataset.rj],ip=$('#rj'+bt.dataset.rj),done=busy(bt,'Menyimpan…');try{const j=await run(()=>api('rrpdSaveJabatan',S.t,b.bidang,ip.value),'Jabatan penandatangan disimpan');if(j!==undefined){b.jabatan=j;ip.value=j}}finally{done()}});
 document.querySelectorAll('[data-rv]').forEach(bt=>bt.onclick=async()=>{const {b,s}=pick(bt.dataset.rv),k=key(b.bidang,s),done=busy(bt,'');try{const v=await run(()=>api('rrpdPreview',S.t,k));if(v)prev(v,k,'rrpdPdf')}finally{done()}});
 document.querySelectorAll('[data-rg]').forEach(bt=>bt.onclick=async()=>{const {b,s}=pick(bt.dataset.rg),k=key(b.bidang,s);
  if(!await confirmDlg('Generate RRPD '+b.bidang+' tahun '+y+'\nSub Kegiatan: '+s.nama+'\n\nGenerate hanya bisa dilakukan 1 kali. Setelah itu RRPD dilihat lewat ikon mata.','Generate RRPD'))return;
  const done=busy(bt,'Menyusun RRPD…');try{const g=await run(()=>api('rrpdGenerate',S.t,k),'RRPD berhasil di-generate');if(!g)return;s.gen=g;rrpdRender(r,y);const v=await run(()=>api('rrpdPreview',S.t,k));if(v)prev(v,k,'rrpdPdf');rrpdV()}finally{done()}});
 document.querySelectorAll('[data-ru]').forEach(bt=>bt.onclick=async()=>{const {b,s}=pick(bt.dataset.ru),k=key(b.bidang,s); // Generate Ulang - khusus Super Admin
  if(!await confirmDlg('Generate ulang RRPD '+b.bidang+' tahun '+y+'\nSub Kegiatan: '+s.nama+'\n\nRRPD akan disusun ulang dengan fungsi terbaru dan catatan generate sebelumnya ('+s.gen.tgl+' oleh '+s.gen.oleh+') diganti.','Generate Ulang RRPD'))return;
  const done=busy(bt,'Menyusun ulang…');try{const g=await run(()=>api('rrpdGenerate',S.t,k,true),'RRPD berhasil di-generate ulang');if(!g)return;s.gen=g;rrpdRender(r,y);const v=await run(()=>api('rrpdPreview',S.t,k));if(v)prev(v,k,'rrpdPdf');rrpdV()}finally{done()}})}
async function bkuV(){let bl=S.bkuCache;if(!bl){bl=S.bkuCache=S.bidang&&BID.includes(S.bidang)?[S.bidang]:BID.slice()} // daftar bidang BKU dihitung langsung (sama seperti server: bidang sendiri, atau semua bidang) - tanpa menunggu server
 S.bb=S.bb&&bl.includes(S.bb)?S.bb:bl[0];S.by=S.by||S.yr;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Buku Kas Umum (BKU) Perjalanan Dinas</h1>
 <p class="text-xs mb-3" style="color:var(--text-2)">Disusun otomatis dari Pagu DPA dan Kwitansi yang sudah terbit, jadi selalu tersinkron dengan Surat Tugas dan Kwitansi.</p>
 <div class="glass p-4 mb-4 flex flex-wrap items-end gap-3">${bl.length>1?`<div><label for="bb">Bidang</label><select id="bb" class="inp" style="width:auto">${bl.map(b=>`<option ${b==S.bb?'selected':''}>${b}</option>`).join('')}</select></div>`:''}
 <div><label for="by">Tahun</label><select id="by" class="inp" style="width:auto">${yrs().map(y=>`<option ${y==S.by?'selected':''}>${y}</option>`).join('')}</select></div>
 <button class="btn" id="bg"><span class="ms">auto_awesome</span> Generate BKU</button><button class="btn2" id="xx"><span class="ms">download</span> Export Excel</button></div>`;
 if($('#bb'))$('#bb').onchange=e=>{S.bb=e.target.value;bkuV()};$('#by').onchange=e=>{S.by=e.target.value;bkuV()};
 $('#bg').onclick=async()=>{const done=busy($('#bg'),'Menyusun BKU…');try{const key=S.bb+'|'+S.by;const v=await run(()=>api('bkuPreview',S.t,key));if(v)prev(v,key,'bkuPdf')}finally{done()}};
 $('#xx').onclick=async()=>{const done=busy($('#xx'),'Membuat Excel…');try{const p=await run(()=>api('exportBkuXlsx',S.t,S.bb+'|'+S.by),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}}}
function dpaSubRow(s){const jn=s.jenis||'Luar Kota',ro=dpaRO(),dis=ro?'disabled':'';return `<tr data-sub="${esc(s.id||'')}"><td class="t" data-label="Sub Kegiatan"><input class="inp" data-f="nama" value="${esc(s.nama||'')}" placeholder="mis. Pembinaan Ketentraman Masyarakat" style="min-width:220px" aria-label="Nama Sub Kegiatan" ${dis}></td><td class="t" data-label="Jenis Perjalanan"><select class="inp" data-f="jenis" style="min-width:130px" aria-label="Jenis Perjalanan" ${dis}><option ${jn=='Dalam Kota'?'selected':''}>Dalam Kota</option><option ${jn=='Luar Kota'?'selected':''}>Luar Kota</option><option ${jn=='Luar Daerah'?'selected':''}>Luar Daerah</option></select></td><td class="t" data-label="Kode Rekening"><input class="inp" data-f="kode" value="${esc(s.kode||'')}" placeholder="mis. 1 05 02 2 01 04 5 1 02 04 01 0001" style="min-width:230px" aria-label="Kode Rekening" ${dis}></td><td class="t" data-label="Pagu"><input type="text" inputmode="numeric" class="inp" data-f="pagu" value="${s.pagu?dotN(s.pagu):''}" placeholder="0" style="min-width:140px" aria-label="Pagu" ${dis}></td><td class="t">${ro?'':'<button class="btn-d" data-del aria-label="Hapus baris"><span class="ms">delete</span></button>'}</td></tr>`}
function dpaCard(x){const pc=x.Pagu?Math.min(100,x.Jumlah/x.Pagu*100):0;
 return `<div class="glass p-4" data-card="${esc(x.Bidang)}">
 <div class="flex flex-wrap justify-between items-start gap-3 mb-2"><button class="btn2" data-d="${esc(x.Bidang)}" style="padding:2px 6px;border-radius:9999px" aria-label="Detail ${esc(x.Bidang)}">${badge(x.Bidang)}</button>
 <div class="text-right text-sm"><div>Pagu: <b id="tp-${esc(x.Bidang)}">${rpd(x.Pagu)}</b></div><div>Jumlah: <b>${rpd(x.Jumlah)}</b></div><div>Sisa: <b id="ts-${esc(x.Bidang)}" style="color:${x.Sisa<0?'var(--red)':'inherit'}">${rpd(x.Sisa)}</b></div></div></div>
 <small style="color:var(--text-2)">${x.ST} surat tugas · klik lencana bidang untuk detail</small>
 <div class="mt-2 mb-3" style="height:6px;border-radius:9px;background:var(--line)"><div id="bar-${esc(x.Bidang)}" style="height:6px;border-radius:9px;background:${x.Sisa<0?'var(--red)':'var(--accent-text)'};width:${pc}%"></div></div>
 <div class="overflow-x-auto"><table class="w-full dpaSubTbl" style="min-width:680px"><thead><tr><th>Sub Kegiatan</th><th>Jenis Perjalanan</th><th>Kode Rekening</th><th>Pagu</th><th></th></tr></thead><tbody id="subs-${esc(x.Bidang)}">${x.Subs.map(dpaSubRow).join('')||''}</tbody></table></div>
 ${dpaRO()?'':`<div class="flex gap-2 justify-between items-center mt-3"><button class="btn2" data-add="${esc(x.Bidang)}"><span class="ms">add</span> Tambah Sub Kegiatan</button><button class="btn" data-save="${esc(x.Bidang)}">Simpan</button></div>`}</div>`}
function dpaRecalc(bidang,jumlah){const rows=[...document.querySelectorAll(`#subs-${CSS.escape(bidang)} tr`)];const p=rows.reduce((a,tr)=>a+(Number(String(tr.querySelector('[data-f=pagu]').value).replace(/\D/g,''))||0),0),s=p-jumlah;
 $('#tp-'+bidang).textContent=rpd(p);$('#ts-'+bidang).textContent=rpd(s);$('#ts-'+bidang).style.color=s<0?'var(--red)':'';const bar=$('#bar-'+bidang);if(bar){bar.style.width=(p?Math.min(100,jumlah/p*100):0)+'%';bar.style.background=s<0?'var(--red)':'var(--accent-text)'}}
function wireDpaCard(x,y){const bidang=x.Bidang,card=document.querySelector(`[data-card="${CSS.escape(bidang)}"]`);if(!card)return;
 if(dpaRO()){card.querySelector(`[data-d="${bidang}"]`).onclick=()=>dpaDetail(x,y);return} // Kasubag Keuangan: hanya lihat - tidak ada baris/tombol untuk diubah
 const wireRow=tr=>{tr.querySelectorAll('input').forEach(i=>i.oninput=()=>{if(i.dataset.f==='pagu')dotIn_(i);dpaRecalc(bidang,x.Jumlah)});tr.querySelector('[data-del]').onclick=()=>{tr.remove();dpaRecalc(bidang,x.Jumlah);toast('Baris Sub Kegiatan dihapus. Klik Simpan untuk menerapkan perubahan.')}};
 card.querySelectorAll(`#subs-${CSS.escape(bidang)} tr`).forEach(wireRow);
 card.querySelector(`[data-add="${bidang}"]`).onclick=()=>{const tb=$('#subs-'+bidang),d=document.createElement('tbody');d.innerHTML=dpaSubRow({});const tr=d.firstElementChild;tb.appendChild(tr);wireRow(tr);toast('Baris Sub Kegiatan baru ditambahkan. Klik Simpan untuk menerapkan perubahan.')};
 card.querySelector(`[data-d="${bidang}"]`).onclick=()=>dpaDetail(x,y);
 card.querySelector(`[data-save="${bidang}"]`).onclick=async(e)=>{const done=busy(e.currentTarget,'Menyimpan…');try{
  const subs=[...card.querySelectorAll(`#subs-${CSS.escape(bidang)} tr`)].map(tr=>({id:tr.dataset.sub||'',nama:tr.querySelector('[data-f=nama]').value,jenis:tr.querySelector('[data-f=jenis]').value,kode:tr.querySelector('[data-f=kode]').value,pagu:String(tr.querySelector('[data-f=pagu]').value).replace(/\D/g,'')||'0'}));
  const r2=await run(()=>api('saveDpaSub',S.t,y,bidang,subs),'Alokasi DPA bidang '+bidang+' tersimpan');if(r2){S.dpaCache[y]=null;dpaV()}}finally{done()}}}
async function dpaV(){const y=S.dy=S.dy||S.yr;let r=S.dpaCache[y];if(!r){r=await run(()=>api('getDpa',S.t,y));if(!r)return;S.dpaCache[y]=r}
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3 flex items-center gap-2 flex-wrap">DPA Perjalanan Dinas<button class="btn2" id="xx" style="font-size:.8rem"><span class="ms">download</span> Export Excel</button></h1><div class="glass p-4 mb-4 flex flex-wrap items-end gap-3"><div><label for="dy">Tahun Anggaran</label><select id="dy" class="inp" style="width:auto">${yrs().map(t=>`<option ${t==y?'selected':''}>${t}</option>`).join('')}</select></div>
 <p class="text-xs" style="color:var(--text-2);flex:1;min-width:220px">Satu Bidang dapat memiliki beberapa Sub Kegiatan, masing-masing dengan Pagu dan Kode Rekening sendiri. Jumlah (Realisasi) dan Sisa tetap dihitung total per Bidang dari Kwitansi yang sudah diatur (menu Cetak Kwitansi). Data tersimpan di sheet <b>DPA</b>.</p></div>
 <div class="grid gap-4">${r.map(dpaCard).join('')}</div>`;
 r.forEach(x=>wireDpaCard(x,y));
 $('#dy').onchange=e=>{S.dy=e.target.value;dpaV()};
 $('#xx').onclick=async()=>{const done=busy($('#xx'),'Membuat Excel…');try{const p=await run(()=>api('exportDpaXlsx',S.t,y),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}}}
function ajuanBadge(s){const st={Diajukan:'background:rgba(245,158,11,.15);color:var(--amber)',Disetujui:'background:rgba(16,185,129,.15);color:var(--accent-text)',Ditolak:'background:rgba(220,38,38,.1);color:var(--red)'}[s]||'';return `<span class="bd" style="${st}">${esc(s)}</span>`}
function pengajuanRincianDlg(judul,rincian){document.querySelectorAll('.modal:has(#rdx)').forEach(x=>x.remove());const m=document.createElement('div');m.className='modal';
 const tot=rincian.reduce((a,o)=>a+o.total,0);
 m.innerHTML=`<div class="glass2 p-5 w-full" style="max-width:900px;max-height:92vh;overflow:auto"><div class="flex justify-between items-start gap-3"><h2 class="text-lg font-bold">${esc(judul)}</h2><button class="btn2" id="rdx">Tutup</button></div>
 <div class="overflow-x-auto mt-3"><table class="w-full" style="min-width:860px"><thead><tr><th>Tgl ST</th><th>No. Surat Tugas</th><th>Tujuan</th><th>Maksud Perjalanan Dinas</th><th>Jml Petugas</th><th>Pegawai (hari × tarif)</th><th>Total</th></tr></thead><tbody>
 ${rincian.map(o=>`<tr><td class="t"><b>${idn(o.tglST)}</b></td><td class="t">${esc(o.noST)}</td><td class="t">${esc(o.tujuan)}</td><td class="t">${esc(o.maksud||'-')}</td><td class="t">${o.jumlahPetugas??o.pegawai.length} orang</td><td class="t">${o.pegawai.map(p=>`${esc(p.nama)} <small style="color:var(--text-2)">${p.lama} hr × ${rpf(o.tarif)} = ${rpf(p.total)}</small>`).join('<br>')}</td><td class="t"><b>${rpf(o.total)}</b></td></tr>`).join('')||'<tr><td class="t" colspan="7">Tidak ada data.</td></tr>'}
 ${rincian.length?`<tr><td class="t" colspan="6"><b>TOTAL</b></td><td class="t"><b>${rpf(tot)}</b></td></tr>`:''}</tbody></table></div></div>`;
 document.body.appendChild(m);m.querySelector('#rdx').onclick=()=>m.remove()}
function pengajuanTolakDlg(id){const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg"><h2 class="text-lg font-bold">Tolak Pengajuan Pencairan</h2><label for="tc1">Catatan / Alasan Penolakan</label><textarea id="tc1" class="inp" rows="3" placeholder="Wajib diisi…"></textarea><div class="flex gap-2 justify-end mt-4"><button class="btn2" id="tcx">Batal</button><button class="btn-d" id="tck">Tolak Pengajuan</button></div></div>`;
 document.body.appendChild(m);$('#tcx').onclick=()=>m.remove();
 $('#tck').onclick=async()=>{const c=$('#tc1').value.trim();if(!c)return warnToast('Catatan alasan penolakan wajib diisi.');const done=busy($('#tck'),'Memproses…');try{const ok=await run(()=>api('pengajuanProses',S.t,id,false,c),'Pengajuan ditolak');if(ok){m.remove();S.ajuanList=null;S.kasSnap=null;pencairanV()}}finally{done()}}}
async function pencairanV(){S.role==='Admin'?await pencairanAdminV():await pencairanKasubagV()}
// ---------- Ajukan Pencairan lewat WhatsApp ----------
// Super Admin mengatur (Dashboard): aktif/nonaktif, nomor WhatsApp Kasubag Keuangan, template pesan.
// Admin Bidang: tombol WhatsApp di Riwayat Pengajuan (status Diajukan) + tawaran kirim otomatis setelah Ajukan Pencairan.
// ---------- Kartu Pemberitahuan: Surat Tugas baru dari Admin Bidang (Super Admin) ----------
const nfWaktu=w=>{const[d,j]=String(w).split(' ');return idnF(d)+' · '+String(j||'').slice(0,5).replace(':','.')};
// ---------- Kartu Pengingat Kelengkapan (Super Admin & Admin Bidang): ST yang sudah selesai tetapi belum ada Kwitansi / Laporan ----------
const hariIniLokal=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const selisihHari=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
function lkBox(){const el=$('#lkBox');if(!el)return;const hi=hariIniLokal(),G=grupD_(),K=idxST_(S.kwi),Lp=idxST_(S.lap);
 const L=[...G.values()].map(a=>{const x=a[0],kmb=x.Kembali||x.Berangkat;return{x,n:a.length,kmb,kw:K.has(x.NoST),lp:Lp.has(x.NoST),lalu:selisihHari(kmb,hi)}})
  .filter(o=>o.kmb&&o.kmb<hi&&(!o.kw||!o.lp)).sort((a,b)=>b.lalu-a.lalu); // hanya ST yang perjalanannya SUDAH SELESAI (tanggal kembali sudah lewat), paling lama di atas
 const tl=L.filter(o=>o.lalu>3).length,nk=L.filter(o=>!o.kw).length,nl=L.filter(o=>!o.lp).length;
 el.innerHTML=`<div class="glass p-5"><div class="nf-hd"><div class="nf-ic lk-ic"><span class="ms">assignment_late</span>${L.length?`<span class="nf-cnt">${L.length}</span>`:''}</div><div><b>Pengingat Kelengkapan Dokumen</b><small class="nf-sub">${L.length?`${L.length} Surat Tugas belum lengkap · ${nk} belum Kwitansi · ${nl} belum Laporan${tl?` · <b style="color:var(--red)">${tl} lewat 3 hari</b>`:''}`:'Semua Surat Tugas yang sudah selesai telah lengkap Kwitansi & Laporannya ✓'}</small></div></div>
 ${L.length?`<div class="nf-list">${(S.lkAll?L:L.slice(0,15)).map(o=>`<div class="nf-it ${o.lalu>3?'lk-telat':''}"><div class="nf-mid"><div class="nf-no">${esc(o.x.NoST)} ${badge(o.x.Bidang)}</div><div class="nf-mk">${esc(o.x.Maksud)} — ${esc(o.x.Tujuan)} · ${o.n} pegawai</div>
 <div class="lk-chips"><span class="lk-c ${o.kw?'ok':'no'}"><span class="ms">${o.kw?'check_circle':'cancel'}</span> Kwitansi</span><span class="lk-c ${o.lp?'ok':'no'}"><span class="ms">${o.lp?'check_circle':'cancel'}</span> Laporan</span></div></div>
 <div class="nf-rt">Kembali ${idn(o.kmb)}<br><b class="${o.lalu>3?'lk-merah':''}">${o.lalu} hari lalu${o.lalu>3?' · terlambat':''}</b><div class="lk-btn">${o.kw?'':`<button class="btn2" data-lkk="${esc(o.x.NoST)}"><span class="ms">receipt_long</span> Kwitansi</button>`}${o.lp?'':`<button class="btn2" data-lkl="${esc(o.x.NoST)}"><span class="ms">summarize</span> Laporan</button>`}</div></div></div>`).join('')}</div>${L.length>15?`<div style="text-align:center;margin-top:10px"><button class="btn2" id="lkMore">${S.lkAll?'Tampilkan lebih sedikit':'Tampilkan semua ('+L.length+')'}</button></div>`:''}`:''}</div>`;
 if($('#lkMore'))$('#lkMore').onclick=()=>{S.lkAll=!S.lkAll;lkBox()};
 el.querySelectorAll('[data-lkk]').forEach(b=>b.onclick=()=>kwiDlg(b.dataset.lkk));el.querySelectorAll('[data-lkl]').forEach(b=>b.onclick=()=>lapDlg(b.dataset.lkl))}
async function notifBox(){const el=$('#notifBox');if(!el)return;
 const simpan=r=>store.set('sppd_nf',JSON.stringify({_t:S.t,r}));
 const gambar=r=>{if(!el.isConnected)return;const L=r.list||[],n=L.length; // hanya yang belum dibaca; yang sudah dibaca tidak ditampilkan lagi
  el.innerHTML=`<div class="glass p-5"><div class="nf-hd"><div class="nf-ic"><span class="ms">notifications</span>${n?`<span class="nf-cnt">${n}</span>`:''}</div><div><b>Pemberitahuan Surat Tugas</b><small class="nf-sub">${n?n+' Surat Tugas baru dari Admin Bidang':'Tidak ada Surat Tugas baru'} · 7 hari terakhir</small></div><span style="flex:1"></span>${n?'<button class="btn2" id="nfBaca"><span class="ms">done_all</span> Tandai sudah dibaca</button>':''}</div>
 ${n?`<div class="nf-list">${L.map(x=>`<div class="nf-it baru"><span class="nf-dot"></span><div class="nf-mid"><div class="nf-no">${esc(x.noST)} ${badge(x.bidang)}${x.khusus?' <span class="nf-kh">Khusus</span>':''} <span class="nf-new">BARU</span></div><div class="nf-mk">${esc(x.maksud)}${x.tujuan?' — '+esc(x.tujuan):''}</div></div><div class="nf-rt">${esc(x.oleh)} · ${x.jml} pegawai<br>${nfWaktu(x.waktu)}<br><a class="nf-lihat" data-nf="${esc(x.noST)}" role="button" tabindex="0">Lihat Surat Tugas →</a></div></div>`).join('')}</div>`:''}</div>`;
  el.querySelectorAll('[data-nf]').forEach(b=>b.onclick=()=>{const no=b.dataset.nf;if(!S.d.some(x=>x.NoST===no))return toast('Surat Tugas tidak ada di data tahun ini. Tekan Update Data lalu coba lagi.',1);
   act('pvst',no,b);api('notifBaca',S.t,no).catch(()=>{}); // dibuka = dianggap sudah dibaca, hilang dari daftar
   r.list=r.list.filter(x=>x.noST!==no);simpan(r);setTimeout(()=>gambar(r),700)});
  const bb=$('#nfBaca');if(bb)bb.onclick=()=>{r.list=[];simpan(r);gambar(r);api('notifBaca',S.t).catch(()=>{toast('Gagal menyimpan penanda baca. Coba lagi.',1);notifBox()})}}; // langsung hilang di layar, disimpan ke server di belakang layar
 try{const c=JSON.parse(store.get('sppd_nf')||'null');if(c&&c._t===S.t&&c.r)gambar(c.r);else el.innerHTML='<div class="glass p-5"><div class="nf-hd"><div class="nf-ic"><span class="ms">notifications</span></div><div><b>Pemberitahuan Surat Tugas</b><small class="nf-sub">Memuat…</small></div></div></div>'}catch(e){} // tampil seketika dari data terakhir, lalu disegarkan
 let r;try{r=await apiQ('notifST',S.t)}catch(e){return}if(!el.isConnected)return;simpan(r);gambar(r)}
// ---------- Kartu Backup Data Otomatis (Super Admin) ----------
async function backupBox(r){const el=$('#backupBox');if(!el)return;if(!r){try{r=await apiQ('backupInfo',S.t)}catch(e){return}}if(!el.isConnected)return;
 el.innerHTML=`<div class="glass p-4"><div class="flex flex-wrap justify-between items-center gap-3"><div><b>Backup Data Otomatis</b> <span class="bd" style="background:${r.aktif?'rgba(16,185,129,.15);color:var(--accent-text)':'rgba(220,38,38,.15);color:var(--red)'}">${r.aktif?'● Aktif':'● Nonaktif'}</span>
 <p class="text-xs" style="color:var(--text-2)">Setiap hari ± pukul ${r.jam}.00 seluruh data disimpan sebagai file Excel ke folder Google Drive "Backup REGISTER SPPD" (hanya ${r.simpan} backup terbaru yang disimpan). Backup terakhir: <b>${r.terakhir?nfWaktu(r.terakhir)+' ('+esc(r.oleh)+')':'belum ada'}</b> · Tersimpan: <b>${r.jumlah}</b> file</p></div>
 <div class="flex gap-2 flex-wrap"><button class="btn" id="bkNow"><span class="ms">backup</span> Backup Sekarang</button><button class="btn2" id="bkTog"><span class="ms">${r.aktif?'pause_circle':'play_circle'}</span> ${r.aktif?'Matikan Otomatis':'Aktifkan Otomatis'}</button>${r.url?`<a class="btn2" href="${esc(r.url)}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px"><span class="ms">folder_open</span> Buka Folder</a>`:''}</div></div></div>`;
 $('#bkNow').onclick=async()=>{const done=busy($('#bkNow'),'Membuat backup…');try{const x=await run(()=>api('backupSekarang',S.t),'Backup berhasil disimpan ke Google Drive');if(x)backupBox(x)}finally{done()}};
 $('#bkTog').onclick=async()=>{const on=!r.aktif;if(!on&&!await confirmDlg('Matikan backup otomatis harian?\n\nBackup yang sudah tersimpan tidak dihapus.','Matikan'))return;const done=busy($('#bkTog'),'Menyimpan…');try{const x=await run(()=>api('backupAtur',S.t,on),on?'Backup otomatis diaktifkan':'Backup otomatis dimatikan');if(x)backupBox(x)}finally{done()}}}
async function waBox(){const el=$('#waBox');if(!el)return;let c;try{c=await apiQ('waInfo',S.t)}catch(e){return}if(!el.isConnected)return;S.waCfg=c;
 el.innerHTML=`<div class="glass p-4"><div class="flex flex-wrap justify-between items-center gap-2"><b>Ajukan Pencairan lewat WhatsApp</b><label for="waOn" style="display:flex;align-items:center;gap:8px;margin:0;font-size:13px;color:var(--text)"><input type="checkbox" id="waOn" ${c.aktif?'checked':''}> Aktifkan</label></div>
 <p class="text-xs" style="color:var(--text-2)">Bila aktif, Admin Bidang dapat mengirim rincian Pengajuan Pencairan langsung ke WhatsApp Kasubag Keuangan dari menu Pengajuan Pencairan.</p>
 <label for="waNo">Nomor WhatsApp Kasubag Keuangan</label><input id="waNo" class="inp" inputmode="tel" placeholder="mis. 081234567890" value="${esc(c.nomor)}">
 <label for="waTpl">Template Pesan</label><textarea id="waTpl" class="inp" rows="12">${esc(c.template)}</textarea>
 <p class="text-xs mt-1" style="color:var(--text-2)">Kode isian otomatis: <b>{bidang}</b> <b>{tanggal}</b> <b>{jumlah}</b> <b>{jumlah_st}</b> <b>{rincian}</b> <b>{admin}</b> <b>{salam}</b>. Salam (Selamat Pagi/Siang/Sore/Malam) otomatis tampil di baris paling atas sesuai jam kirim; tulis <b>{salam}</b> di template bila ingin meletakkannya di tempat lain. Kosongkan template lalu Simpan untuk kembali ke template bawaan.</p>
 <div class="flex justify-end mt-2"><button class="btn2" id="waSave"><span class="ms">save</span> Simpan Pengaturan WhatsApp</button></div></div>`;
 $('#waSave').onclick=async()=>{const done=busy($('#waSave'),'Menyimpan…');try{const r=await run(()=>api('saveWa',S.t,{aktif:$('#waOn').checked,nomor:$('#waNo').value,template:$('#waTpl').value}),'Pengaturan WhatsApp disimpan');if(r){S.waCfg=r;$('#waNo').value=r.nomor;$('#waTpl').value=r.template}}finally{done()}}}
// ---------- Arsip Data per Tahun (Super Admin) ----------
// Data tahun yang sudah lewat dipindahkan ke spreadsheet arsip, supaya spreadsheet utama ringan & aplikasi tetap cepat.
async function arsipBox(){const el=$('#arsipBox');if(!el)return;let r;try{r=await apiQ('arsipInfo',S.t)}catch(e){return}if(!el.isConnected)return;
 const ry=$('#regYr');if(ry)r.arsip.forEach(a=>{if(![...ry.options].some(o=>o.value===a.tahun)){const o=document.createElement('option');o.textContent=a.tahun+' (arsip)';o.value=a.tahun;ry.appendChild(o)}}); // Register bisa diunduh juga untuk tahun yang sudah diarsipkan
 const ar=r.arsip.map(a=>`<div class="glass2 p-3 flex flex-wrap justify-between items-center gap-2"><span><b>Tahun ${esc(a.tahun)}</b><br><small style="color:var(--text-2)">Diarsipkan ${a.tgl?idnF(a.tgl):''}</small></span><a class="btn2" href="${esc(a.url)}" target="_blank" rel="noopener" style="text-decoration:none"><span class="ms">open_in_new</span> Buka Arsip</a></div>`).join('');
 el.innerHTML=`<div class="glass p-4"><b>Arsip Data per Tahun</b>
 <p class="text-xs" style="color:var(--text-2)">Pindahkan data tahun yang sudah lewat (Surat Tugas &amp; SPPD, Kwitansi, Laporan, Pengajuan Pencairan, RRPD) ke spreadsheet arsip tersendiri, supaya aplikasi tetap cepat. Tahun berjalan (${esc(r.tahunIni)}) tidak dapat diarsipkan. Saat login, aplikasi hanya memuat data tahun ${esc(r.tahunMin)} s.d. ${esc(r.tahunIni)}.</p>
 <div class="overflow-x-auto mt-2"><table class="w-full"><thead><tr><th>Tahun</th><th>Surat Tugas</th><th>Baris SPPD</th><th>Aksi</th></tr></thead><tbody>
 ${r.data.map(d=>`<tr><td class="t"><b>${esc(d.tahun)}</b></td><td class="t">${d.st}</td><td class="t">${d.baris}</td><td class="t">${d.bisa?`<button class="btn2" data-ar="${esc(d.tahun)}"><span class="ms">inventory_2</span> Arsipkan ${esc(d.tahun)}</button>`:'<small style="color:var(--text-2)">Tahun berjalan</small>'}</td></tr>`).join('')||'<tr><td class="t" colspan="4">Belum ada data.</td></tr>'}
 </tbody></table></div>
 ${ar?`<div class="mt-3"><b class="text-sm">Spreadsheet Arsip</b><div class="grid gap-2 mt-2 sm:grid-cols-2">${ar}</div></div>`:''}</div>`;
 el.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>arsipDlg(b.dataset.ar))}
function arsipDlg(y){const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">Arsipkan Data Tahun ${esc(y)}</h2>
 <p class="text-sm mt-2">Seluruh Surat Tugas &amp; SPPD tahun <b>${esc(y)}</b> beserta Kwitansi, Laporan, Pengajuan Pencairan, dan status RRPD-nya akan <b>dipindahkan</b> ke spreadsheet <b>"Arsip REGISTER SPPD ${esc(y)}"</b>. Data tidak hilang dan tetap bisa dibuka dari Dashboard ini, tapi tidak tampil lagi di menu aplikasi. Register Excel tahun ${esc(y)} tetap bisa di-download.</p>
 <label for="ap1">Masukkan sandi Anda untuk melanjutkan</label><input id="ap1" type="password" class="inp" autocomplete="current-password"><small id="ap2" style="color:var(--red)"></small>
 <div class="flex gap-2 justify-end mt-4"><button class="btn2" id="apx">Batal</button><button class="btn" id="apk"><span class="ms">inventory_2</span> Arsipkan Sekarang</button></div></div>`;
 document.body.appendChild(m);$('#ap1').focus();$('#apx').onclick=()=>m.remove();
 $('#apk').onclick=async()=>{const pass=$('#ap1').value;if(!pass){$('#ap2').textContent='Sandi wajib diisi.';return}
  const done=busy($('#apk'),'Memindahkan data…');try{const r=await run(()=>api('arsipkanTahun',S.t,y,pass));
   if(r){m.remove();S.rrpdCache={};S.ajuSnap=null;S.kasSnap=null;toast('Data tahun '+y+' berhasil diarsipkan ('+r.hasil.DATA_SPPD+' baris SPPD).');await refresh(true)}else if(document.body.contains(m))$('#ap1').value=''}finally{done()}}}
const waSiap=()=>S.waCfg&&S.waCfg.aktif&&S.waCfg.nomor;
function waPesan(p,rin){const rincian=rin.map((o,i)=>`${i+1}. No. ST: ${o.noST}\n   Tanggal: ${idnF(o.tglST)} · Tujuan: ${o.tujuan}\n   Maksud: ${o.maksud||'-'}\n   Petugas: ${o.jumlahPetugas??o.pegawai.length} orang · ${rpf(o.total)}`).join('\n\n');
 const isi={bidang:p.bidang||S.bidang,tanggal:idnF(p.tglAjukan),jumlah:rpf(p.jumlah),jumlah_st:String(p.noSTList.length),rincian,admin:S.nama,status:p.status,salam:salamWaktu()};
 const tpl=/\{salam\}/.test(S.waCfg.template)?S.waCfg.template:'{salam},\n\n'+S.waCfg.template; // salam otomatis di baris paling atas (kecuali {salam} sudah diletakkan sendiri di template)
 return tpl.replace(/\{(\w+)\}/g,(m,k)=>k in isi?isi[k]:m)}
const salamWaktu=()=>{const h=new Date().getHours();return h>=4&&h<11?'Selamat Pagi':h>=11&&h<15?'Selamat Siang':h>=15&&h<18?'Selamat Sore':'Selamat Malam'}; // mengikuti jam di perangkat pengirim
async function waKirimDlg(id){if(!waSiap())return toast('Fitur WhatsApp belum diaktifkan oleh Super Admin.',1);
 const p=(S.ajuanList||[]).find(x=>x.id===id);if(!p)return;const rin=await run(()=>api('pengajuanRincian',S.t,id));if(!rin)return;
 const link=t=>'https://api.whatsapp.com/send?phone='+S.waCfg.nomor+'&text='+encodeURIComponent(t), // api.whatsapp.com (bukan wa.me): emoji tidak rusak jadi "�" di WhatsApp Desktop/Web
 m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-2xl" style="max-height:92vh;overflow:auto"><h2 class="text-lg font-bold">Kirim Pengajuan lewat WhatsApp</h2><p class="text-xs mt-1" style="color:var(--text-2)">Ke Kasubag Keuangan (+${esc(S.waCfg.nomor)}). ${sup()?'Periksa pesan di bawah, boleh diubah sebelum dikirim.':'Isi pesan mengikuti template dari Super Admin (tidak dapat diubah).'}</p>
 <textarea id="waMsg" class="inp mt-3" rows="14" aria-label="Isi pesan WhatsApp"${sup()?'':' readonly style="opacity:.85;cursor:default"'}>${esc(waPesan(p,rin))}</textarea>
 <div class="flex gap-2 justify-end mt-4 flex-wrap"><button class="btn2" id="waX">Tutup</button><a class="btn" id="waGo" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none;background:#25D366"><span class="ms">chat</span> Buka WhatsApp &amp; Kirim</a></div></div>`;
 document.body.appendChild(m);const go=$('#waGo'),ta=$('#waMsg');go.href=link(ta.value);if(sup())ta.oninput=()=>go.href=link(ta.value);
 $('#waX').onclick=()=>m.remove();go.onclick=()=>setTimeout(()=>m.remove(),300)}
// ---------- Percepatan halaman Pengajuan Pencairan & RRPD ----------
// Tampil seketika dari data terakhir (snapshot per akun), lalu diperbarui diam-diam di belakang layar; semua permintaan dikirim bersamaan.
const ajuK=()=>S.role+'|'+S.bidang+'|'+S.nama;
const ajuLoad=()=>{$('#main').innerHTML='<h1 class="text-2xl font-bold mb-3">Pengajuan Pencairan Perjalanan Dinas</h1><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat Pengajuan Pencairan…</div>'};
const ajuBebas=()=>S.view==='pencairan'&&!document.querySelector('.modal')&&!document.querySelector('.ajuanChk:checked'); // jangan render ulang saat admin sedang memilih/membuka dialog
const ajuAmbilA=()=>Promise.all([apiQ('pencairanEligible',S.t),apiQ('pengajuanList',S.t),apiQ('waInfo',S.t).catch(()=>null)]); // 3 bacaan -> 1 eksekusi server
const ajuAmbilK=y=>Promise.all([apiQ('pengajuanList',S.t),apiQ('dpaGet',S.t,y).catch(()=>[])]); // 2 bacaan -> 1 eksekusi server
async function pencairanAdminV(){
 const k=ajuK(),c=S.ajuSnap&&S.ajuSnap.k===k?S.ajuSnap:null,wa0=JSON.stringify(S.waCfg||null);
 if(c)pencairanAdminR(c.elig,c.riw);else ajuLoad();
 const p=ajuAmbilA(),r=c?await p.catch(()=>null):await run(()=>p);if(!r||ajuK()!==k)return;
 const [elig,riw,wa]=r;S.ajuanElig=elig;S.ajuanList=riw;if(wa)S.waCfg=wa;S.ajuSnap={k,elig,riw};
 if(!c){if(S.view==='pencairan')pencairanAdminR(elig,riw);return}
 if(ajuBebas()&&(JSON.stringify([elig,riw])!==JSON.stringify([c.elig,c.riw])||JSON.stringify(S.waCfg||null)!==wa0))pencairanAdminR(elig,riw)}
function pencairanAdminR(elig,riw){
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Pengajuan Pencairan Perjalanan Dinas</h1>
 <div class="glass p-4 mb-4"><b>Ajukan Pencairan Baru</b><p class="text-xs mb-3" style="color:var(--text-2)">Pilih Surat Tugas yang Kwitansinya sudah diatur, untuk diajukan pencairannya ke Kasubag Keuangan.</p>
 <div class="overflow-x-auto"><table class="w-full" style="min-width:920px"><thead><tr><th><input type="checkbox" id="selAll" aria-label="Pilih semua"></th><th>Tgl ST</th><th>No. Surat Tugas</th><th>Tujuan</th><th>Maksud Perjalanan Dinas</th><th>Jml Petugas</th><th>Jenis</th><th>Jumlah</th></tr></thead><tbody>
 ${elig.map(x=>`<tr><td class="t"><input type="checkbox" class="ajuanChk" value="${esc(x.noST)}" data-t="${x.total}"></td><td class="t"><b>${idn(x.tglST)}</b></td><td class="t">${esc(x.noST)}</td><td class="t">${esc(x.tujuan)}</td><td class="t">${esc(x.maksud||'-')}</td><td class="t">${x.jumlahPetugas??x.pegawai.length} orang</td><td class="t">${esc(x.jenis)}</td><td class="t">${rpf(x.total)}</td></tr>`).join('')||'<tr><td class="t" colspan="8">Tidak ada Surat Tugas yang siap diajukan (Kwitansi belum diatur, atau sudah termasuk pengajuan lain).</td></tr>'}
 </tbody></table></div>
 <div class="flex flex-wrap justify-between items-center gap-3 mt-3"><span>Total dipilih: <b id="ajuanTot">Rp 0</b></span><button class="btn" id="ajuanBtn" disabled><span class="ms">send</span> Ajukan Pencairan</button></div></div>
 <div class="glass p-2 overflow-x-auto"><div class="p-3"><b>Riwayat Pengajuan Bidang Saya</b></div><table class="w-full" style="min-width:760px"><thead><tr><th>Tgl Ajukan</th><th>Surat Tugas</th><th>Jumlah</th><th>Status</th><th>Tanggal &amp; Jam Approve</th><th>Catatan</th><th>Aksi</th></tr></thead><tbody>
 ${riw.map(x=>`<tr><td class="t"><b>${idn(x.tglAjukan)}</b></td><td class="t">${x.noSTList.length} ST</td><td class="t">${rpf(x.jumlah)}</td><td class="t">${ajuanBadge(x.status)}${x.status!=='Diajukan'&&x.diprosesOleh?`<br><small style="color:var(--text-2)">${x.status==='Ditolak'?'Ditolak':'Disetujui'} oleh ${esc(x.diprosesOleh)}</small>`:''}</td><td class="t">${x.tglProses?`<b>${idn(x.tglProses)}</b>${x.jamProses?`<br><small>Jam ${esc(x.jamProses)} Wita</small>`:''}`:'<small style="color:var(--text-2)">-</small>'}</td><td class="t">${esc(x.catatan||'-')}</td><td class="t"><div class="flex gap-1 flex-wrap"><button class="btn2" data-r="${esc(x.id)}">Lihat Rincian</button>${waSiap()&&x.status==='Diajukan'?`<button class="btn2" data-wa="${esc(x.id)}" title="Kirim ke WhatsApp Kasubag Keuangan" style="color:#128C7E"><span class="ms">chat</span> WhatsApp</button>`:''}</div></td></tr>`).join('')||'<tr><td class="t" colspan="7">Belum ada pengajuan.</td></tr>'}
 </tbody></table></div>`;
 const recalc=()=>{const ch=[...document.querySelectorAll('.ajuanChk:checked')],tot=ch.reduce((a,c)=>a+(+c.dataset.t||0),0);$('#ajuanTot').textContent=rpf(tot);$('#ajuanBtn').disabled=!ch.length};
 document.querySelectorAll('.ajuanChk').forEach(c=>c.onchange=recalc);
 if($('#selAll'))$('#selAll').onchange=e=>{document.querySelectorAll('.ajuanChk').forEach(c=>c.checked=e.target.checked);recalc()};
 $('#ajuanBtn').onclick=async()=>{const keys=[...document.querySelectorAll('.ajuanChk:checked')].map(c=>c.value);if(!keys.length)return;
  if(!await confirmDlg('Ajukan pencairan untuk '+keys.length+' Surat Tugas senilai '+$('#ajuanTot').textContent+' ke Kasubag Keuangan?','Konfirmasi Pengajuan'))return;
  const done=busy($('#ajuanBtn'),'Mengajukan…');try{const r=await run(()=>api('pengajuanAjukan',S.t,keys),'Pengajuan Pencairan terkirim');if(r){S.ajuanElig=null;S.ajuanList=null;S.ajuSnap=null;await pencairanV();if(waSiap())waKirimDlg(r.id)}}finally{done()}};
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{if(b.dataset.bz)return;const k=b.dataset.r,c=(S.rinMemo=S.rinMemo||{})[k];if(c&&Date.now()-c.t<60000)return pengajuanRincianDlg('Rincian Pengajuan Pencairan',c.r);b.dataset.bz='1';const tx=b.textContent;b.textContent='Memuat…';b.style.opacity='.7';try{const r=await run(()=>api('pengajuanRincian',S.t,k));if(r){S.rinMemo[k]={t:Date.now(),r};pengajuanRincianDlg('Rincian Pengajuan Pencairan',r)}}finally{delete b.dataset.bz;b.textContent=tx;b.style.opacity=''}});
 document.querySelectorAll('[data-wa]').forEach(b=>b.onclick=async()=>{const done=busy(b,'');try{await waKirimDlg(b.dataset.wa)}finally{done()}})}
async function pencairanKasubagV(){
 const y=S.yr,k=ajuK()+'|'+y,c=S.kasSnap&&S.kasSnap.k===k?S.kasSnap:null;
 if(c)pencairanKasubagR(c.riw,c.dpa);else ajuLoad();
 const p=ajuAmbilK(y),r=c?await p.catch(()=>null):await run(()=>p);if(!r||ajuK()+'|'+y!==k)return;
 const [riw,dpa]=r;S.ajuanList=riw;if(dpa&&dpa.length)S.dpaCache[y]=dpa;S.kasSnap={k,riw,dpa:dpa||[]};
 if(!c){if(S.view==='pencairan')pencairanKasubagR(riw,dpa||[]);return}
 if(ajuBebas()&&JSON.stringify([riw,dpa])!==JSON.stringify([c.riw,c.dpa]))pencairanKasubagR(riw,dpa||[])}
async function prefetchKeu(){ // muat data Pengajuan Pencairan & RRPD di belakang layar sesaat setelah masuk, supaya saat menu dibuka langsung tampil
 const ms=menu().map(m=>m[0]),k=ajuK(),y=S.yr;
 try{
  if(ms.includes('pencairan')&&S.view!=='pencairan'){
   if(S.role==='Admin'){if(!(S.ajuSnap&&S.ajuSnap.k===k)){const [elig,riw,wa]=await ajuAmbilA();if(ajuK()!==k)return;S.ajuanElig=elig;S.ajuanList=riw;if(wa)S.waCfg=wa;S.ajuSnap={k,elig,riw}}}
   else if(!(S.kasSnap&&S.kasSnap.k===k+'|'+y)){const [riw,dpa]=await ajuAmbilK(y);if(ajuK()!==k)return;S.ajuanList=riw;S.kasSnap={k:k+'|'+y,riw,dpa:dpa||[]}}
  }
  if((ms.includes('cfg')||ms.includes('pjb'))&&!['cfg','pjb'].includes(S.view)&&!(S.cfgSnap&&S.cfgSnap.k===k)){const c=await api('getCfg',S.t);if(ajuK()===k&&!S.cfgSnap)S.cfgSnap={k,c}} // Pejabat & Pengaturan Cetak siap seketika
  if(ms.includes('rrpd')&&S.view!=='rrpd'){S.rrpdCache=S.rrpdCache||{};if(!S.rrpdCache[y]){const r=await api('rrpdList',S.t,y);if(ajuK()===k)S.rrpdCache[y]=r}}
 }catch(e){}}
function pencairanKasubagR(riw,dpa){
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Pengajuan Pencairan Perjalanan Dinas</h1>
 <div class="glass p-4 mb-4"><b>Sisa Anggaran Tiap Bidang (${S.yr})</b><div class="grid gap-3 grid-cols-2 lg:grid-cols-4 mt-3">
 ${dpa.map(x=>`<div class="glass2 p-3">${badge(x.Bidang)}<div class="text-xl font-bold mt-2" style="color:${x.Sisa<0?'var(--red)':'var(--accent-text)'}">${rpf(x.Sisa)}</div><div class="text-xs" style="color:var(--text-2)">dari Pagu ${rpf(x.Pagu)}</div></div>`).join('')||'<small style="color:var(--text-2)">Data DPA belum tersedia.</small>'}
 </div></div>
 ${S.role==='Super Admin'?`<div class="glass p-4 mb-4"><b>Ajukan Pencairan Baru</b><p class="text-xs mb-3" style="color:var(--text-2)">Super Admin dapat mengajukan untuk Bidang mana pun. Pilih Bidang, lalu Surat Tugas yang Kwitansinya sudah diatur (satu pengajuan = satu Bidang).</p>
 <div class="flex gap-2 items-center mb-3"><label for="saBd" class="text-sm">Bidang</label><select id="saBd" class="inp" style="max-width:260px"><option value="">— Pilih Bidang —</option>${BID.map(b=>`<option value="${b}">${b}</option>`).join('')}</select></div><div id="saEl"></div></div>`:''}
 <p class="text-xs mb-3" style="color:var(--text-2)">Daftar pengajuan pencairan dari semua Bidang. Setujui atau tolak (wajib disertai catatan) sebelum dana dicairkan.</p>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:900px"><thead><tr><th>Tgl Ajukan</th><th>Bidang</th><th>Surat Tugas</th><th>Jumlah</th><th>Diajukan Oleh</th><th>Status</th><th>Diproses</th><th>Aksi</th></tr></thead><tbody>
 ${riw.map(x=>`<tr><td class="t"><b>${idn(x.tglAjukan)}</b></td><td class="t">${badge(x.bidang)}</td><td class="t">${x.noSTList.length} ST</td><td class="t">${rpf(x.jumlah)}</td><td class="t">${esc(x.diajukanOleh)}</td><td class="t">${ajuanBadge(x.status)}${x.status==='Ditolak'&&x.catatan?`<br><small style="color:var(--text-2)">${esc(x.catatan)}</small>`:''}</td><td class="t">${x.tglProses?`<small>${idn(x.tglProses)}<br>${esc(x.diprosesOleh)}</small>`:'<small style="color:var(--text-2)">-</small>'}</td>
 <td class="t"><div class="flex gap-1 flex-wrap"><button class="btn2" data-r="${esc(x.id)}">Lihat Rincian</button>${x.status==='Diajukan'?`<button class="btn" data-ok="${esc(x.id)}">Setujui</button><button class="btn-d" data-no="${esc(x.id)}">Tolak</button>`:''}</div></td></tr>`).join('')||'<tr><td class="t" colspan="8">Belum ada pengajuan.</td></tr>'}
 </tbody></table></div>`;
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{if(b.dataset.bz)return;const k=b.dataset.r,c=(S.rinMemo=S.rinMemo||{})[k];if(c&&Date.now()-c.t<60000)return pengajuanRincianDlg('Rincian Pengajuan Pencairan',c.r);b.dataset.bz='1';const tx=b.textContent;b.textContent='Memuat…';b.style.opacity='.7';try{const r=await run(()=>api('pengajuanRincian',S.t,k));if(r){S.rinMemo[k]={t:Date.now(),r};pengajuanRincianDlg('Rincian Pengajuan Pencairan',r)}}finally{delete b.dataset.bz;b.textContent=tx;b.style.opacity=''}});
 document.querySelectorAll('[data-ok]').forEach(b=>b.onclick=async()=>{if(!await confirmDlg('Setujui pengajuan pencairan ini?'))return;const done=busy(b,'Memproses…');try{const ok=await run(()=>api('pengajuanProses',S.t,b.dataset.ok,true,''),'Pengajuan disetujui');if(ok){S.ajuanList=null;S.kasSnap=null;S.dpaCache={};pencairanV()}}finally{done()}});
 document.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>pengajuanTolakDlg(b.dataset.no));
 if(S.role==='Super Admin'){const sel=$('#saBd');sel.value=S.saBd||'';
  const muat=async()=>{const bd=sel.value;S.saBd=bd;const box=$('#saEl');if(!bd){box.innerHTML='';return}
   box.innerHTML='<div style="color:var(--text-2)"><span class="spin"></span> Memuat Surat Tugas '+esc(bd)+'…</div>';
   const el=await run(()=>api('pencairanEligible',S.t,bd));if(sel.value!==bd||!el)return;
   box.innerHTML=`<div class="overflow-x-auto"><table class="w-full" style="min-width:920px"><thead><tr><th><input type="checkbox" id="saAll" aria-label="Pilih semua"></th><th>Tgl ST</th><th>No. Surat Tugas</th><th>Tujuan</th><th>Maksud Perjalanan Dinas</th><th>Jml Petugas</th><th>Jenis</th><th>Jumlah</th></tr></thead><tbody>
   ${el.map(x=>`<tr><td class="t"><input type="checkbox" class="ajuanChk" value="${esc(x.noST)}" data-t="${x.total}"></td><td class="t"><b>${idn(x.tglST)}</b></td><td class="t">${esc(x.noST)}</td><td class="t">${esc(x.tujuan)}</td><td class="t">${esc(x.maksud||'-')}</td><td class="t">${x.jumlahPetugas??x.pegawai.length} orang</td><td class="t">${esc(x.jenis)}</td><td class="t">${rpf(x.total)}</td></tr>`).join('')||'<tr><td class="t" colspan="8">Tidak ada Surat Tugas Bidang ini yang siap diajukan (Kwitansi belum diatur, atau sudah termasuk pengajuan lain).</td></tr>'}
   </tbody></table></div><div class="flex flex-wrap justify-between items-center gap-3 mt-3"><span>Total dipilih: <b id="saTot">Rp 0</b></span><button class="btn" id="saBtn" disabled><span class="ms">send</span> Ajukan Pencairan</button></div>`;
   const recalc=()=>{const ch=[...document.querySelectorAll('.ajuanChk:checked')],tot=ch.reduce((a,c)=>a+(+c.dataset.t||0),0);$('#saTot').textContent=rpf(tot);$('#saBtn').disabled=!ch.length};
   document.querySelectorAll('.ajuanChk').forEach(c=>c.onchange=recalc);
   if($('#saAll'))$('#saAll').onchange=e=>{document.querySelectorAll('.ajuanChk').forEach(c=>c.checked=e.target.checked);recalc()};
   $('#saBtn').onclick=async()=>{const keys=[...document.querySelectorAll('.ajuanChk:checked')].map(c=>c.value);if(!keys.length)return;
    if(!await confirmDlg('Ajukan pencairan Bidang '+bd+' untuk '+keys.length+' Surat Tugas senilai '+$('#saTot').textContent+'?\n\nPengajuan akan masuk ke daftar di bawah dan menunggu persetujuan.','Konfirmasi Pengajuan'))return;
    const done=busy($('#saBtn'),'Mengajukan…');try{const r=await run(()=>api('pengajuanAjukan',S.t,keys),'Pengajuan Pencairan terkirim');if(r){S.ajuanElig=null;S.ajuanList=null;S.ajuSnap=null;S.kasSnap=null;await pencairanV()}}finally{done()}}};
  sel.onchange=muat;if(sel.value)muat()}}
const idnF=s=>{if(!s)return'-';const[y,m,d]=s.split('-');return d+' '+BL[m-1]+' '+y};
function lapGen(rs,vi){const x=rs[0],tg=x.Berangkat===x.Kembali?idnF(x.Berangkat):idnF(x.Berangkat)+' s.d. '+idnF(x.Kembali);
 const mk=String(x.Maksud||'').trim(),kj=/^(Me[a-z]+|Mengikuti|Menghadiri|Ber[a-z]+)\s/i.test(mk)?mk.charAt(0).toUpperCase()+mk.slice(1):'Melaksanakan '+mk, // Maksud sudah diawali kata kerja -> tidak ditambah "Melaksanakan" lagi
  di=x.Tujuan&&mk.toLowerCase().includes(String(x.Tujuan).toLowerCase())?'':` di ${x.Tujuan}`; // tempat tujuan sudah tertulis di Maksud -> tidak diulang
 return{kegiatan:`${kj}${di} pada tanggal ${tg} (${x.Lama} hari) dengan melibatkan ${rs.length} personel sesuai Surat Tugas.`,
 ...lapIsi_(mk,di,x.Tujuan,rs.length,vi)}}
// ===== Isi "Hasil yang dicapai" & "Kesimpulan dan saran" menurut JENIS KEGIATAN (dikenali dari kata di Maksud), tiap klik = variasi berikutnya =====
const LAP_JENIS=[
 ['kebakaran',/kebakaran|pemadam|memadamkan|terbakar|\bapi\b|karhutla/],
 ['rescue',/penyelamatan|menyelamatkan|evakuasi|rescue|pertolongan|pencarian korban|\bsar\b|bencana|banjir|longsor/],
 ['monitoring',/monitoring|monev|evaluasi|pemantauan|memantau|verifikasi|pengawasan|peninjauan|meninjau|survei|survey|pendataan|inspeksi/],
 ['pengamanan',/pengamanan|mengamankan|pengawalan|mengawal/],
 ['patroli',/patroli|razia|operasi/],
 ['penertiban',/penertiban|menertibkan|penegakan|\bperda\b|\bpkl\b|pedagang kaki lima|reklame|yustisi|pembongkaran|bangunan liar/],
 ['sosialisasi',/sosialisasi|penyuluhan|edukasi|kampanye/],
 ['rapat',/rapat|koordinasi|konsultasi|audiensi|pertemuan|menghadiri|undangan|konsolidasi/],
 ['bimtek',/bimtek|bimbingan teknis|pelatihan|diklat|workshop|lokakarya|seminar|kursus|simulasi|gladi/]];
function lapJenis_(mk){const t=mk.toLowerCase();let best='umum',pos=1e9;LAP_JENIS.forEach(([j,re])=>{const m=t.match(re);if(m&&m.index<pos){pos=m.index;best=j}});return best} // jenis = kata kunci yang PALING AWAL muncul di Maksud
function lapIsi_(mk,di,tj,n,vi){const K=(mk.replace(/^(Melakukan|Melaksanakan|Mengikuti|Menghadiri)\s+/i,'').replace(/^./,c=>c.toUpperCase())+(/\s(di|ke)\s/i.test(mk)?'':di)).replace(/[.\s]+$/,''),T=tj||'lokasi tujuan';
 const D={
 kebakaran:[[`${K} telah dilaksanakan secara cepat dan tepat oleh ${n} personel. Api berhasil dipadamkan dan dilokalisir sehingga tidak merambat ke bangunan sekitar, serta situasi di lokasi kembali kondusif.`,`Respons cepat petugas sangat menentukan keberhasilan pemadaman. Disarankan peningkatan sosialisasi pencegahan kebakaran kepada masyarakat serta pemeriksaan rutin kesiapan armada dan peralatan pemadam.`],
  [`Tim pemadam berhasil menangani kejadian kebakaran di ${T} hingga api padam sepenuhnya. Pendinginan dan pemeriksaan sisa bara telah dilakukan untuk mencegah api menyala kembali, dan data kejadian telah dicatat untuk pelaporan.`,`Penanganan kebakaran berjalan sesuai prosedur dan dapat meminimalkan kerugian. Disarankan masyarakat lebih waspada terhadap instalasi listrik dan sumber api di rumah, serta segera melapor ke Damkar bila terjadi kebakaran.`],
  [`${K} terlaksana dengan baik; petugas tiba di lokasi, melakukan pemadaman, pendinginan, serta pengamanan area sehingga tidak terdapat perluasan kebakaran.`,`Kesiapsiagaan personel dan armada perlu terus dijaga. Disarankan pelatihan rutin bagi petugas serta penambahan sarana proteksi kebakaran dan sosialisasi nomor darurat kepada warga.`]],
 rescue:[[`${K} telah dilaksanakan oleh ${n} personel dengan cepat dan aman. Korban/objek berhasil ditangani dan dievakuasi ke tempat yang aman, serta situasi di lokasi dapat dikendalikan.`,`Kecepatan dan koordinasi tim sangat mendukung keberhasilan penyelamatan. Disarankan peningkatan kemampuan teknis personel dan kelengkapan peralatan penyelamatan, serta koordinasi dengan instansi terkait.`],
  [`Tim berhasil melakukan tindakan penyelamatan di ${T} sesuai prosedur keselamatan, tanpa menimbulkan korban tambahan, dan kondisi lokasi telah dinyatakan aman.`,`Kegiatan penyelamatan berjalan sesuai standar operasional. Disarankan edukasi kepada masyarakat tentang langkah awal saat keadaan darurat serta pemeliharaan rutin peralatan rescue.`],
  [`${K} terlaksana dengan baik melalui koordinasi bersama aparat dan masyarakat setempat sehingga penanganan dapat diselesaikan dengan tuntas.`,`Sinergi lintas pihak terbukti mempercepat penanganan. Disarankan pemetaan daerah rawan serta latihan kesiapsiagaan bersama secara berkala.`]],
 monitoring:[[`${K} telah dilaksanakan dengan baik. Tim memperoleh gambaran langsung mengenai kondisi dan perkembangan di lapangan serta mencatat hal-hal yang perlu ditindaklanjuti.`,`Secara umum kegiatan yang dimonitor berjalan sesuai rencana. Disarankan hasil monitoring dijadikan bahan evaluasi dan tindak lanjut, serta monitoring dilakukan secara berkala.`],
  [`Melalui kegiatan ini telah diperoleh data dan informasi terkini di ${T}, termasuk kendala yang dihadapi di lapangan, yang selanjutnya dilaporkan kepada pimpinan sebagai bahan pengambilan keputusan.`,`Monitoring dan evaluasi efektif untuk mengetahui kesiapan serta permasalahan di lapangan. Disarankan koordinasi yang lebih intensif dengan pihak terkait agar setiap kendala dapat segera diselesaikan.`],
  [`${K} terlaksana sesuai jadwal; tim melakukan peninjauan, wawancara dengan pihak terkait, dan pencatatan temuan sebagai dasar evaluasi.`,`Hasil peninjauan menunjukkan kondisi yang cukup baik dengan beberapa catatan perbaikan. Disarankan catatan tersebut segera ditindaklanjuti dan dipantau kembali pada kegiatan berikutnya.`]],
 pengamanan:[[`${K} telah dilaksanakan oleh ${n} personel. Kegiatan berjalan aman, tertib, dan lancar tanpa adanya gangguan keamanan dan ketertiban umum.`,`Kehadiran petugas mampu menciptakan suasana aman dan kondusif. Disarankan koordinasi dengan TNI/Polri dan panitia terus ditingkatkan pada kegiatan pengamanan berikutnya.`],
  [`Pengamanan di ${T} berjalan dengan baik; petugas melakukan penjagaan, pengaturan, dan pengawasan sehingga seluruh rangkaian acara terlaksana sesuai jadwal.`,`Situasi keamanan selama kegiatan terkendali. Disarankan penyusunan rencana pengamanan yang lebih rinci serta pembagian tugas personel yang jelas untuk kegiatan serupa.`],
  [`${K} terlaksana dengan kondusif; tidak ditemukan kejadian yang mengganggu ketenteraman dan ketertiban masyarakat selama kegiatan berlangsung.`,`Pelaksanaan pengamanan sudah efektif. Disarankan evaluasi titik-titik rawan dan penambahan personel bila skala kegiatan lebih besar.`]],
 patroli:[[`${K} telah dilaksanakan oleh ${n} personel. Selama patroli situasi wilayah terpantau aman dan kondusif, serta dilakukan himbauan kepada masyarakat untuk menjaga ketertiban.`,`Patroli rutin efektif mencegah gangguan ketenteraman dan ketertiban umum. Disarankan patroli dilaksanakan secara berkala dengan menyasar titik-titik rawan.`],
  [`Patroli di ${T} berjalan lancar; petugas melakukan pemantauan, teguran persuasif terhadap pelanggaran ringan, dan pencatatan kondisi wilayah.`,`Kegiatan patroli memberikan rasa aman bagi masyarakat. Disarankan peningkatan koordinasi dengan aparat desa/kelurahan dan pelaporan rutin hasil patroli.`],
  [`${K} terlaksana sesuai rencana dan tidak ditemukan gangguan berarti; setiap temuan di lapangan telah ditangani secara humanis.`,`Situasi wilayah secara umum aman dan terkendali. Disarankan patroli dilanjutkan secara konsisten dan didukung sarana mobilitas yang memadai.`]],
 penertiban:[[`${K} telah dilaksanakan oleh ${n} personel secara humanis dan persuasif. Pelanggar telah diberikan teguran/pembinaan dan lokasi kembali tertib sesuai ketentuan Peraturan Daerah.`,`Penertiban berjalan aman dan dapat diterima masyarakat. Disarankan pengawasan lanjutan agar pelanggaran tidak terulang, serta sosialisasi Peraturan Daerah secara berkelanjutan.`],
  [`Penegakan ketentuan di ${T} terlaksana dengan baik; dilakukan pendataan, pemberian surat teguran, dan penertiban terhadap pelanggaran yang ditemukan.`,`Kegiatan ini meningkatkan kepatuhan masyarakat terhadap Peraturan Daerah. Disarankan koordinasi dengan perangkat daerah terkait untuk penyelesaian permasalahan secara tuntas.`],
  [`${K} terlaksana tanpa hambatan berarti; kondisi ketertiban umum di lokasi menjadi lebih baik setelah penertiban.`,`Pendekatan persuasif efektif dalam penertiban. Disarankan monitoring rutin pasca-penertiban dan penyediaan solusi bagi pihak yang terdampak.`]],
 sosialisasi:[[`${K} telah dilaksanakan dengan baik. Peserta/masyarakat menerima informasi dengan antusias dan memperoleh pemahaman yang lebih baik mengenai materi yang disampaikan.`,`Sosialisasi efektif meningkatkan pengetahuan dan kesadaran masyarakat. Disarankan kegiatan serupa dilaksanakan secara berkelanjutan dan menjangkau wilayah lainnya.`],
  [`Penyampaian materi di ${T} berjalan lancar dan interaktif; terjadi diskusi dan tanya jawab yang menunjukkan meningkatnya kepedulian peserta.`,`Masyarakat menyambut positif kegiatan ini. Disarankan penyediaan media informasi (leaflet/spanduk) serta tindak lanjut di tingkat desa/kelurahan.`],
  [`${K} terlaksana sesuai rencana dengan kehadiran peserta yang baik, dan pesan utama kegiatan telah tersampaikan dengan jelas.`,`Kegiatan sosialisasi telah mencapai tujuannya. Disarankan evaluasi pemahaman peserta dan pelaksanaan secara rutin agar dampaknya lebih luas.`]],
 rapat:[[`${K} telah dilaksanakan dengan baik. Diperoleh kesepakatan dan informasi penting yang akan menjadi pedoman pelaksanaan tugas pada Satuan Polisi Pamong Praja dan Kebakaran.`,`Rapat/koordinasi berjalan lancar dan menghasilkan kesamaan persepsi. Disarankan hasil kesepakatan segera ditindaklanjuti dan dilaporkan kepada pimpinan.`],
  [`Koordinasi di ${T} terlaksana dengan efektif; berbagai permasalahan dibahas bersama pihak terkait dan disepakati langkah-langkah tindak lanjut.`,`Koordinasi lintas instansi sangat penting untuk kelancaran tugas. Disarankan komunikasi dijaga secara berkelanjutan dan tindak lanjut dipantau secara berkala.`],
  [`${K} terlaksana sesuai agenda; seluruh materi telah dibahas dan dicatat sebagai bahan laporan kepada pimpinan.`,`Kegiatan memberikan masukan yang bermanfaat bagi pelaksanaan program. Disarankan informasi yang diperoleh disebarluaskan kepada bidang terkait.`]],
 bimtek:[[`${K} telah diikuti dengan baik oleh ${n} personel. Peserta memperoleh tambahan pengetahuan dan keterampilan sesuai materi yang diberikan.`,`Kegiatan ini bermanfaat untuk meningkatkan kapasitas aparatur. Disarankan ilmu yang diperoleh diterapkan dalam pelaksanaan tugas dan dibagikan kepada rekan kerja.`],
  [`Selama kegiatan di ${T}, peserta mengikuti seluruh sesi materi dan praktik sehingga pemahaman terhadap tugas dan fungsi menjadi lebih baik.`,`Pelatihan berjalan sesuai jadwal dan tujuan. Disarankan pelatihan lanjutan secara berkala serta dukungan sarana untuk menerapkan hasil pelatihan.`],
  [`${K} terlaksana dengan lancar; peserta aktif berdiskusi dan memperoleh materi/modul sebagai bahan pembelajaran.`,`Kegiatan meningkatkan kompetensi personel. Disarankan evaluasi penerapan hasil pelatihan di lingkungan kerja.`]],
 umum:[[`Kegiatan perjalanan dinas ke ${T} terlaksana dengan baik dan lancar sesuai dengan maksud dan tujuan yang ditetapkan.`,`Kegiatan berjalan aman dan terkendali. Disarankan kegiatan serupa dapat terus dilaksanakan secara berkelanjutan dengan koordinasi yang baik.`],
  [`${K} telah dilaksanakan oleh ${n} personel sesuai rencana, dan seluruh tahapan kegiatan dapat diselesaikan dengan baik.`,`Kegiatan telah mencapai sasaran yang diharapkan. Disarankan hasil kegiatan ditindaklanjuti dan dilaporkan kepada pimpinan.`],
  [`Pelaksanaan kegiatan di ${T} berjalan tertib dan lancar dengan dukungan pihak terkait, sehingga tujuan perjalanan dinas tercapai.`,`Koordinasi yang baik mendukung kelancaran kegiatan. Disarankan kegiatan serupa direncanakan lebih matang untuk hasil yang lebih optimal.`]]};
 const a=D[lapJenis_(mk)],v=a[(vi||0)%a.length];return{hasil:v[0],kesimpulan:v[1]}}
// indeks bantu (optimasi tampilan): data Surat Tugas dikelompokkan SEKALI per No. ST, bukan disaring ulang untuk setiap baris tabel
let _gd=null,_gdSrc=null;function grupD_(){if(_gdSrc!==S.d){_gd=new Map();(S.d||[]).forEach(r=>{const a=_gd.get(r.NoST);a?a.push(r):_gd.set(r.NoST,[r])});_gdSrc=S.d}return _gd}
const idxST_=arr=>{const m=new Map();(arr||[]).forEach(q=>{if(!m.has(q.NoST))m.set(q.NoST,q)});return m};
// ---------- Riwayat Perjalanan Petugas (Super Admin & Admin Bidang) - untuk pemerataan tugas; dihitung dari data yang sudah dimuat ----------
function rwData_(){const y=String(S.rwY||S.yr),bd=S.rwB||'',K=idxST_(S.kwi),M=new Map();
 (S.d||[]).forEach(r=>{if(String(r.Berangkat||r.TglST).slice(0,4)!==y)return;if(bd&&r.Bidang!==bd)return;const k=K.get(r.NoST),tf=k&&Number(k.Tarif)>0?Number(k.Tarif):0,b=tf?tf*Number(r.Lama):null;
  let o=M.get(String(r.NIP));if(!o){o={nip:String(r.NIP),nama:r.Nama,jab:r.Jabatan,trip:[],hari:0,biaya:0,belum:0};M.set(o.nip,o)}
  o.trip.push({noST:r.NoST,tgl:r.Berangkat,kmb:r.Kembali,tujuan:r.Tujuan,maksud:r.Maksud,lama:Number(r.Lama)||0,biaya:b,bidang:r.Bidang});o.hari+=Number(r.Lama)||0;if(b==null)o.belum++;else o.biaya+=b});
 const L=[...M.values()];L.forEach(o=>o.trip.sort((a,b)=>String(b.tgl).localeCompare(String(a.tgl))));
 const sort=S.rwS||'banyak';L.sort(sort==='nama'?(a,b)=>a.nama.localeCompare(b.nama):sort==='sedikit'?(a,b)=>a.trip.length-b.trip.length||a.nama.localeCompare(b.nama):(a,b)=>b.trip.length-a.trip.length||b.hari-a.hari||a.nama.localeCompare(b.nama));
 const pernah=new Set((S.jadwal||[]).filter(j=>String(j.Berangkat).slice(0,4)===y).map(j=>String(j.NIP))),nol=(S.pg||[]).filter(p=>String(p.Aktif||'Ya')!=='Tidak'&&!pernah.has(String(p.NIP)));
 return{y,L,nol}}
function riwayatV(){const yrsAda=[...new Set((S.d||[]).map(r=>String(r.Berangkat||r.TglST).slice(0,4)))].filter(Boolean).sort().reverse();if(!yrsAda.includes(String(S.yr)))yrsAda.unshift(String(S.yr));
 const{y,L,nol}=rwData_(),q=(S.rwQ||'').toLowerCase(),F=q?L.filter(o=>o.nama.toLowerCase().includes(q)||o.nip.includes(q)):L,mx=Math.max(1,...L.map(o=>o.trip.length)),tot=L.reduce((a,o)=>a+o.trip.length,0),rata=L.length?tot/L.length:0;
 const tile=(i,l,v,u)=>`<div class="glass p-4"><div class="rw-tl"><span class="ms">${i}</span>${l}</div><div class="text-2xl font-bold mt-1">${v} <small class="rw-u">${u||''}</small></div></div>`;
 $('#main').innerHTML=`<div class="flex flex-wrap items-center gap-3 mb-3"><h1 class="text-2xl font-bold">Riwayat Perjalanan Petugas</h1><button class="btn2" id="rwXl"><span class="ms">download</span> Download Excel</button></div>
 <div class="glass p-4 mb-4"><div class="rw-ctl"><div><label for="rwY">Tahun</label><select id="rwY" class="inp">${yrsAda.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('')}</select></div>
 ${sup()?`<div><label for="rwB">Bidang</label><select id="rwB" class="inp"><option value="">Semua Bidang</option>${BID.map(b=>`<option ${b===S.rwB?'selected':''}>${b}</option>`).join('')}</select></div>`:''}
 <div><label for="rwS">Urutkan</label><select id="rwS" class="inp"><option value="banyak">Perjalanan terbanyak</option><option value="sedikit">Perjalanan tersedikit</option><option value="nama">Nama (A–Z)</option></select></div>
 <div style="flex:1;min-width:200px"><label for="rwQ">Cari pegawai</label><input id="rwQ" class="inp" placeholder="Nama atau NIP…" value="${esc(S.rwQ||'')}"></div></div>
 <p class="text-xs mt-2" style="color:var(--text-2)">Klik nama pegawai untuk melihat seluruh perjalanannya. Biaya = tarif Kwitansi × lama hari${sup()?'':' · Data Bidang '+esc(S.bidang)}.</p></div>
 <div class="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-4">${tile('groups','Pegawai Bertugas',L.length,'orang')}${tile('flight_takeoff','Total Perjalanan',tot,'kali')}${tile('balance','Rata-rata per Pegawai',rata.toFixed(1).replace('.',','),'kali')}${tile('payments','Total Biaya',rpf(L.reduce((a,o)=>a+o.biaya,0)),'')}</div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:760px"><thead><tr><th>No</th><th>Nama Pegawai</th><th>Jumlah Perjalanan</th><th>Total Hari</th><th>Total Biaya</th><th>Terakhir Bertugas</th></tr></thead><tbody>
 ${F.map((o,i)=>{const n=o.trip.length,lv=n>rata*1.3?'rw-hi':n<rata*0.7?'rw-lo':'';return`<tr><td class="t">${i+1}</td><td class="t"><a class="rw-nm" data-rw="${esc(o.nip)}" role="button" tabindex="0">${esc(o.nama)}</a><br><small style="color:var(--text-2)">${esc(o.jab||'')}</small></td>
 <td class="t"><div class="rw-bar"><span class="${lv}" style="width:${Math.max(6,n/mx*100)}%"></span></div><b>${n}×</b> ${lv==='rw-hi'?'<small class="rw-tag hi">di atas rata-rata</small>':lv==='rw-lo'?'<small class="rw-tag lo">di bawah rata-rata</small>':''}</td>
 <td class="t">${o.hari} hari</td><td class="t">${rpf(o.biaya)}${o.belum?`<br><small style="color:var(--text-2)">${o.belum} perjalanan belum ada Kwitansi</small>`:''}</td><td class="t">${idn(o.trip[0].tgl)}<br><small style="color:var(--text-2)">${esc(o.trip[0].tujuan)}</small></td></tr>`}).join('')||`<tr><td class="t" colspan="6">${q?'Pegawai tidak ditemukan.':'Belum ada perjalanan dinas pada tahun '+y+'.'}</td></tr>`}
 </tbody></table></div>
 ${!S.rwB&&!q&&nol.length?`<details class="glass p-4 mt-4"><summary style="cursor:pointer;font-weight:700">Belum pernah bertugas tahun ${y} (semua bidang): ${nol.length} pegawai</summary><div class="rw-nol">${nol.map(p=>`<span>${esc(p.Nama)}</span>`).join('')}</div><p class="text-xs mt-2" style="color:var(--text-2)">Dapat dipertimbangkan untuk penugasan berikutnya agar tugas lebih merata.</p></details>`:''}`;
 $('#rwS').value=S.rwS||'banyak';
 $('#rwXl').onclick=async()=>{const done=busy($('#rwXl'),'Membuat Excel…');try{const p=await run(()=>api('exportRiwayatXlsx',S.t,y,S.rwB||''),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 $('#rwY').onchange=e=>{S.rwY=e.target.value;riwayatV()};if($('#rwB'))$('#rwB').onchange=e=>{S.rwB=e.target.value;riwayatV()};$('#rwS').onchange=e=>{S.rwS=e.target.value;riwayatV()};
 let tq;$('#rwQ').oninput=e=>{clearTimeout(tq);tq=setTimeout(()=>{S.rwQ=e.target.value;const c=e.target.selectionStart;riwayatV();const n=$('#rwQ');n.focus();try{n.setSelectionRange(c,c)}catch(x){}},250)};
 document.querySelectorAll('[data-rw]').forEach(b=>b.onclick=()=>rwDetail(L.find(o=>o.nip===b.dataset.rw),y))}
function rwDetail(o,y){if(!o)return;const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full" style="max-width:920px;max-height:92vh;overflow:auto"><div class="flex justify-between items-start gap-3"><div><h2 class="text-lg font-bold">${esc(o.nama)}</h2><small style="color:var(--text-2)">NIP ${esc(o.nip)} · ${esc(o.jab||'')}</small></div><button class="btn2" id="rwX">Tutup</button></div>
 <div class="rw-sum"><span><b>${o.trip.length}×</b> perjalanan</span><span><b>${o.hari}</b> hari</span><span><b>${rpf(o.biaya)}</b> biaya</span><span>Tahun <b>${y}</b></span></div>
 <div class="overflow-x-auto"><table class="w-full" style="min-width:720px"><thead><tr><th>No</th><th>Tanggal</th><th>No. Surat Tugas</th><th>Tujuan / Maksud</th><th>Lama</th><th>Biaya</th><th></th></tr></thead><tbody>
 ${o.trip.map((t,i)=>`<tr><td class="t">${i+1}</td><td class="t"><b>${idn(t.tgl)}</b>${t.kmb&&t.kmb!==t.tgl?'<br><small>s.d. '+idn(t.kmb)+'</small>':''}</td><td class="t">${esc(t.noST)}<br>${badge(t.bidang)}</td><td class="t">${esc(t.tujuan)}<br><small style="color:var(--text-2)">${esc(t.maksud||'')}</small></td><td class="t">${t.lama} hr</td><td class="t">${t.biaya==null?'<small style="color:var(--text-2)">belum ada Kwitansi</small>':rpf(t.biaya)}</td><td class="t"><button class="btn2" data-rst="${esc(t.noST)}" title="Lihat Surat Tugas" aria-label="Lihat Surat Tugas"><span class="ms">assignment</span></button></td></tr>`).join('')}
 </tbody></table></div></div>`;
 document.body.appendChild(m);m.onclick=e=>{if(e.target===m)m.remove()};$('#rwX').onclick=()=>m.remove();
 m.querySelectorAll('[data-rst]').forEach(b=>b.onclick=()=>{m.remove();act('pvst',b.dataset.rst,b)})}
// ---------- Control Panel > Warna Tampilan (Super Admin): 3 warna tema Liquid Glass untuk semua pengguna ----------
const TEMA_PRESET=[['Cyan Biru (bawaan)','#06b6d4','#2563eb','#14b8a6'],['Ungu Aurora','#8b5cf6','#06b6d4','#ec4899'],['Hijau Zamrud','#10b981','#0ea5e9','#84cc16'],['Merah Damkar','#ef4444','#f97316','#f59e0b'],['Biru Samudra','#3b82f6','#6366f1','#06b6d4'],['Emas Senja','#f59e0b','#ef4444','#8b5cf6'],['Toska Daun','#14b8a6','#22c55e','#0ea5e9'],['Merah Muda','#ec4899','#8b5cf6','#f43f5e']];
function temaKini_(){try{const r=JSON.parse(store.get('sppd_look')||'null')||{},t=r.tema||[];return TEMA_PRESET[0].slice(1).map((d,i)=>/^#[0-9a-f]{6}$/i.test(t[i]||'')?t[i].toLowerCase():d)}catch(e){return TEMA_PRESET[0].slice(1)}}
function temaPasang_(w){const s=document.documentElement.style;S._twPrev=1;['--lq-a','--lq-b','--lq-c'].forEach((k,i)=>s.setProperty(k,w[i]));if(window.Partikel)Partikel.warna()}
function tampilanV(){if(!sup()){S.view='dash';return shell()}const awal=temaKini_();let w=awal.slice();const PK=window.Partikel,pAwal=PK?PK.get():{};let pk=Object.assign({},pAwal);
 const pkUbah=()=>{if(!PK)return;S._twPrev=1;PK.set(Object.assign({},pk,{tempat:'semua'}))}; // pratinjau langsung di halaman ini

 const IKON_PK={'':'block',jaringan:'hub',kunang:'flare',bara:'local_fire_department',gelembung:'bubble_chart',salju:'ac_unit',bintang:'auto_awesome',hujan:'thunderstorm',bokeh:'blur_on'};
 const pkHtml_=()=>!PK?'':`<div class="glass p-5 mt-4 mb-4"><b>Animasi Partikel</b><p class="text-xs mt-1" style="color:var(--text-2)">Animasi bergerak di belakang kaca untuk <b>semua pengguna</b>. Pilih jenis, atur sesukanya, lalu klik <b>Simpan Animasi</b>. Di HP otomatis dibuat lebih hemat.</p>
 <div class="pk-grid mt-3">${[['','Tanpa Animasi','Latar diam, paling ringan']].concat(PK.JENIS).map(j=>`<button class="pk-opt${(pk.jenis||'')===j[0]?' on':''}" data-pk="${j[0]}"><span class="ms">${IKON_PK[j[0]]}</span><b>${esc(j[1])}</b><small>${esc(j[2])}</small></button>`).join('')}</div>
 ${pk.jenis?`<div class="pk-cus mt-4"><b>Atur Sendiri</b><div class="pk-sl">
 ${[['jumlah','Jumlah partikel',.2,2.5,.1],['kecepatan','Kecepatan',.2,3,.1],['ukuran','Ukuran',.4,2.5,.1],['opasitas','Kecerahan',.15,1,.05]].map(x=>`<label class="pk-r"><span>${x[1]} <code id="pkv_${x[0]}">${Math.round(pk[x[0]]*100)}%</code></span><input type="range" id="pk_${x[0]}" min="${x[2]}" max="${x[3]}" step="${x[4]}" value="${pk[x[0]]}"></label>`).join('')}</div>
 <div class="pk-row mt-3"><div><label>Warna partikel</label><div class="flex gap-2 flex-wrap items-center"><button class="btn2${pk.warna?'':' pk-on'}" id="pkTema" type="button"><span class="ms">palette</span> Ikuti warna tema</button><label class="pk-col"><input type="color" id="pkWarna" value="${pk.warna||'#06b6d4'}"><span>${pk.warna?pk.warna.toUpperCase():'Pilih warna sendiri'}</span></label></div></div>
 <div><label for="pkTempat">Tampil di</label><select id="pkTempat" class="inp" style="width:auto"><option value="semua">Semua halaman</option><option value="login_dash">Halaman Login & Dashboard</option><option value="login">Halaman Login saja</option></select></div>
 <div><label>Interaksi</label><label class="pk-tg"><input type="checkbox" id="pkInt" ${pk.interaksi!==false?'checked':''}><span>Bereaksi pada kursor / sentuhan</span></label></div></div></div>`:''}
 <div class="flex gap-2 flex-wrap mt-4"><button class="btn" id="pkSave"><span class="ms">save</span> Simpan Animasi untuk Semua Pengguna</button><button class="btn2" id="pkBatal"><span class="ms">undo</span> Batalkan Perubahan</button></div></div>`;
 const HW=window.Hewan,hAwal=HW?HW.get():'lebah';let hw=hAwal;
 const hwHtml_=()=>!HW?'':`<div class="glass p-5 mb-4"><b>Hewan Pengikut Kursor</b><p class="text-xs mt-1" style="color:var(--text-2)">Hewan kecil yang terbang mengikuti kursor / sentuhan untuk <b>semua pengguna</b>. Tombol pilih hewan yang mengambang di pojok layar sudah dihapus — sekarang hanya diatur di sini oleh Super Admin.</p>
 <div class="pk-grid mt-3">${[['off','Nonaktif','✕']].concat(HW.JENIS).map(j=>`<button class="pk-opt${hw===j[0]?' on':''}" data-hw="${j[0]}"><span class="hw-ik">${j[2]}</span><b>${esc(j[1])}</b><small>${j[0]==='off'?'Tidak ada hewan yang tampil':j[0]==='peri'?'Peri bersayap dengan percikan kristal':j[0]==='kupu'?'Kupu-kupu mengepakkan sayap':'Lebah kecil berdengung'}</small></button>`).join('')}</div>
 <div class="flex gap-2 flex-wrap mt-4"><button class="btn" id="hwSave"><span class="ms">save</span> Simpan untuk Semua Pengguna</button><button class="btn2" id="hwBatal"><span class="ms">undo</span> Batalkan Perubahan</button></div></div>`;
 const ahAwal=(()=>{try{return(JSON.parse(store.get('sppd_look')||'{}').animHp||'')==='1'}catch(e){return false}})();
 const ahHtml_=()=>`<div class="glass p-5 mb-4"><b>Matikan Animasi di HP</b><p class="text-xs mt-1" style="color:var(--text-2)">Bila diaktifkan, <b>Animasi Partikel</b> dan <b>Hewan Pengikut Kursor</b> tidak ditampilkan di HP &amp; tablet supaya lebih ringan dan hemat baterai. Di PC/laptop tetap tampil seperti biasa. Berlaku untuk <b>semua pengguna</b>.</p>
 <div class="flex gap-3 flex-wrap items-center mt-3"><label class="pk-tg"><input type="checkbox" id="ahOn" ${ahAwal?'checked':''}><span>Matikan animasi di HP / tablet</span></label><button class="btn" id="ahSave"><span class="ms">save</span> Simpan</button></div></div>`;
 const ahPasang_=()=>{const b=$('#ahSave');if(!b)return;b.onclick=async()=>{const on=$('#ahOn').checked,done=busy(b,'Menyimpan…');try{const r=await run(()=>api('saveAnimHp',S.t,on),on?'Animasi dimatikan di HP & tablet untuk semua pengguna':'Animasi kembali aktif di HP & tablet');if(r){store.set('sppd_look',JSON.stringify(r));look(r);PK&&PK.halaman('tampilan')}}finally{done()}}};
 const hwPasang_=()=>{if(!HW)return;
  document.querySelectorAll('[data-hw]').forEach(b=>b.onclick=()=>{hw=b.dataset.hw;S._twPrev=1;HW.set(hw);document.querySelectorAll('[data-hw]').forEach(x=>x.classList.toggle('on',x.dataset.hw===hw))});
  $('#hwBatal').onclick=()=>{hw=hAwal;HW.set(hw);document.querySelectorAll('[data-hw]').forEach(x=>x.classList.toggle('on',x.dataset.hw===hw))};
  $('#hwSave').onclick=async()=>{const done=busy($('#hwSave'),'Menyimpan…');try{const r=await run(()=>api('saveHewan',S.t,hw),hw==='off'?'Hewan pengikut kursor dinonaktifkan untuk semua pengguna':'Hewan pengikut kursor disimpan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);PK&&PK.halaman('tampilan')}}finally{done()}}};
 const pkPasang_=()=>{if(!PK)return;
  document.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{pk=Object.assign({},PK.DEF,pk,{jenis:b.dataset.pk});pkUbah();gambar()});
  ['jumlah','kecepatan','ukuran','opasitas'].forEach(k=>{const el=$('#pk_'+k);if(el)el.oninput=()=>{pk[k]=Number(el.value);$('#pkv_'+k).textContent=Math.round(pk[k]*100)+'%';pkUbah()}});
  if($('#pkTema'))$('#pkTema').onclick=()=>{pk.warna='';pkUbah();gambar()};
  if($('#pkWarna'))$('#pkWarna').oninput=e=>{pk.warna=e.target.value;pkUbah();e.target.nextElementSibling.textContent=pk.warna.toUpperCase();$('#pkTema').classList.remove('pk-on')};
  if($('#pkTempat')){$('#pkTempat').value=pk.tempat||'semua';$('#pkTempat').onchange=e=>{pk.tempat=e.target.value}}
  if($('#pkInt'))$('#pkInt').onchange=e=>{pk.interaksi=e.target.checked;pkUbah()};
  $('#pkBatal').onclick=()=>{pk=Object.assign({},pAwal);PK.set(pAwal);gambar()};
  $('#pkSave').onclick=async()=>{const done=busy($('#pkSave'),'Menyimpan…');try{const r=await run(()=>api('savePartikel',S.t,pk),pk.jenis?'Animasi partikel disimpan untuk semua pengguna':'Animasi partikel dimatikan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);Object.assign(pAwal,PK.get());PK.halaman('tampilan')}}finally{done()}}};

 const sama=(a,b)=>a.every((x,i)=>x.toLowerCase()===b[i].toLowerCase());
 const gambar=()=>{const pil=TEMA_PRESET.findIndex(p=>sama(p.slice(1),w));
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Warna Tampilan</h1><p class="text-xs mb-4" style="color:var(--text-2)">Atur warna tema Liquid Glass untuk <b>semua pengguna</b>. Pilih contoh warna atau atur sendiri — tampilan langsung berubah sebagai pratinjau, lalu klik <b>Simpan</b> supaya berlaku untuk semua.</p>
 <div class="glass p-5 mb-4"><b>Pilihan Warna</b><div class="tw-grid mt-3">${TEMA_PRESET.map((p,i)=>`<button class="tw-opt${i===pil?' on':''}" data-tw="${i}"><span class="tw-sw" style="background:radial-gradient(circle at 20% 25%,${p[1]} 0,transparent 60%),radial-gradient(circle at 85% 40%,${p[2]} 0,transparent 60%),radial-gradient(circle at 50% 100%,${p[3]} 0,transparent 65%),#071a24"><i style="background:linear-gradient(120deg,${p[1]},${p[2]})"></i></span><span class="tw-nm">${esc(p[0])}</span><span class="tw-dots"><b style="background:${p[1]}"></b><b style="background:${p[2]}"></b><b style="background:${p[3]}"></b></span></button>`).join('')}</div></div>
 <div class="glass p-5 mb-4"><b>Atur Sendiri</b><div class="tw-cus mt-3">${[['Warna Utama','tombol, menu aktif, cahaya kiri atas'],['Warna Kedua','kartu sambutan, cahaya kanan'],['Warna Ketiga','cahaya bawah']].map((l,i)=>`<label class="tw-pick"><input type="color" id="tw${i}" value="${w[i]}"><span><b>${l[0]}</b><small>${l[1]}</small><code>${w[i].toUpperCase()}</code></span></label>`).join('')}</div></div>
 <div class="glass p-5 mb-4"><b>Pratinjau</b><div class="hero mt-3" style="padding:1.2rem"><small style="letter-spacing:2px;font-weight:700;font-size:11px;opacity:.85">REGISTER SPPD · SATPOL PP &amp; DAMKAR</small><div style="font-size:22px;font-weight:800;margin:4px 0">Contoh Kartu Sambutan</div><div class="flex gap-2 flex-wrap mt-2"><button class="btn" type="button">Tombol Utama</button><button class="btn2" type="button">Tombol Kedua</button></div></div>
 <div class="flex gap-2 flex-wrap mt-3"><span class="nav on" style="display:inline-flex;min-height:38px"><span class="ms">palette</span> Menu aktif</span><span class="bd" style="background:color-mix(in srgb,var(--lq-a) 18%,transparent);color:var(--accent-text)">● Lencana</span></div></div>
 <div class="flex gap-2 flex-wrap"><button class="btn" id="twSave"><span class="ms">save</span> Simpan untuk Semua Pengguna</button><button class="btn2" id="twBatal"><span class="ms">undo</span> Batalkan Perubahan</button><button class="btn2" id="twDef"><span class="ms">restart_alt</span> Kembali ke Bawaan</button></div>${pkHtml_()}${hwHtml_()}${ahHtml_()}`;
 document.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>{w=TEMA_PRESET[+b.dataset.tw].slice(1);temaPasang_(w);gambar()});
 [0,1,2].forEach(i=>{const el=$('#tw'+i);el.oninput=()=>{w[i]=el.value;temaPasang_(w);el.parentNode.querySelector('code').textContent=el.value.toUpperCase();document.querySelectorAll('.tw-opt').forEach((o,j)=>o.classList.toggle('on',sama(TEMA_PRESET[j].slice(1),w)))}});
 $('#twBatal').onclick=()=>{w=awal.slice();temaPasang_(w);gambar()};
 $('#twDef').onclick=()=>{w=TEMA_PRESET[0].slice(1);temaPasang_(w);gambar()};
 pkPasang_();hwPasang_();ahPasang_();
 $('#twSave').onclick=async()=>{const done=busy($('#twSave'),'Menyimpan…');try{const bawaan=sama(w,TEMA_PRESET[0].slice(1)),r=await run(()=>api('saveTampilan',S.t,bawaan?{}:{w1:w[0],w2:w[1],w3:w[2]}),'Warna tampilan disimpan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);awal.splice(0,3,...temaKini_())}}finally{done()}}};
 gambar()}
function lapV(){const G=grupD_(),L=idxST_(S.lap),g=urutInput([...G.keys()]).map(k=>G.get(k)); // paling baru diinput di atas (sama seperti Rekap & Cetak Kwitansi)
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Laporan Perjalanan Dinas</h1><div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:900px"><thead><tr><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>Pegawai</th><th>Maksud / Tujuan</th><th>Laporan</th><th>Aksi</th></tr></thead><tbody>${g.map(a=>{const x=a[0],l=L.get(x.NoST);return`<tr><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(x.NoST)}</td><td class="t">${a.length} pegawai</td><td class="t">${esc(x.Maksud)}<br><small>${esc(x.Tujuan)}</small></td><td class="t">${l?'<span class="bd" style="background:rgba(16,185,129,.15);color:var(--accent-text)">Sudah disusun</span>':'<small style="color:var(--text-2)">Belum disusun</small>'}</td><td class="t">${l?`<div class="lv-aksi"><button class="lv-mata${S._lpBaru===x.NoST?' lv-baru':''}" data-lv="${esc(x.NoST)}" title="Lihat & Cetak Laporan" aria-label="Lihat & Cetak Laporan"><span class="ms">visibility</span></button><button class="lv-ubah" data-l="${esc(x.NoST)}" title="Ubah isi Laporan" aria-label="Ubah isi Laporan"><span class="ms">edit</span></button></div>`:`<button class="btn2" data-l="${esc(x.NoST)}"><span class="ms">auto_awesome</span> Generate Laporan Perjalanan Dinas</button>`}</td></tr>`}).join('')||'<tr><td class="t" colspan="6">Belum ada Surat Tugas.</td></tr>'}</tbody></table></div>`;
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>lapDlg(b.dataset.l));document.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>lihatDok_(b,b.dataset.lv,'lapPreview','lapPdf','Laporan Perjalanan Dinas'));S._lpBaru=''}
function lapDlg(k){const pm=k.indexOf('PIM:')===0,rs=pm?pimRs_(k):S.d.filter(r=>r.NoST===k),q=S.lap.find(x=>x.NoST===k),v=q?{kegiatan:q.Kegiatan,hasil:q.Hasil,kesimpulan:q.Kesimpulan}:lapGen(rs),m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-2xl" style="max-height:92vh;overflow:auto"><h2 class="text-lg font-bold">Isi Laporan Perjalanan Dinas</h2><small style="color:var(--text-2)">${esc(pm?'Surat Tugas Pimpinan':k)} · ${rs.length} pegawai · Maksud: ${esc(rs[0].Maksud)}</small>
 <label for="l1">Kegiatan yang dilaksanakan</label><textarea id="l1" class="inp" rows="3">${esc(v.kegiatan)}</textarea>
 <label for="l2">Hasil yang dicapai</label><textarea id="l2" class="inp" rows="2">${esc(v.hasil)}</textarea>
 <label for="l3">Kesimpulan dan saran</label><textarea id="l3" class="inp" rows="3">${esc(v.kesimpulan)}</textarea>
 <label for="l4">Tanggal laporan (boleh dikosongkan)</label><input id="l4" type="date" class="inp" value="${esc(q?q.Tanggal:'')}">
 <div class="flex gap-2 justify-between flex-wrap mt-4"><button class="btn2" id="lg"><span class="ms">auto_fix_high</span> Buat otomatis ulang</button><div class="flex gap-2"><button class="btn2" id="lx">Batal</button><button class="btn" id="ls">Generate Laporan</button></div></div></div>`;document.body.appendChild(m);
 let vi=0;$('#lg').onclick=()=>{const g=lapGen(rs,++vi);$('#l1').value=g.kegiatan;$('#l2').value=g.hasil;$('#l3').value=g.kesimpulan};$('#lx').onclick=()=>m.remove();
 $('#ls').onclick=async()=>{const done=busy($('#ls'),'Membuat laporan…'),ov=ldxOverlay('Generate Laporan Perjalanan Dinas…',['Menyimpan laporan…','Memperbarui data…','Menyusun dokumen laporan…','Hampir selesai…'],'Laporan siap ✓');let p;try{const ok=await run(()=>api('saveLap',S.t,{noST:k,kegiatan:$('#l1').value,hasil:$('#l2').value,kesimpulan:$('#l3').value,tgl:$('#l4').value}));if(!ok)return;S._lpBaru=S._animKey=k;if(pm){const q0={NoST:k,Kegiatan:$('#l1').value,Hasil:$('#l2').value,Kesimpulan:$('#l3').value,Tanggal:$('#l4').value},i=S.lap.findIndex(x=>x.NoST===k);if(i<0)S.lap.push(q0);else S.lap[i]=Object.assign({},S.lap[i],q0);pimSegar_()}else await load();p=await run(()=>api('lapPreview',S.t,k));if(p){m.remove();prev(p,k,'lapPdf')}}finally{ov(!!p);done()}}}
// Ikon mata: Kwitansi / Laporan yang sudah dibuat langsung dibuka pratinjaunya (tanpa mengisi dialog lagi)
async function lihatDok_(b,k,fnPrev,fnPdf,nama){const isi=b.innerHTML,done=()=>{b.disabled=false;b.innerHTML=isi};b.disabled=true;b.innerHTML='<span class="spin"></span>';const ov=ldxOverlay('Membuka '+nama+'…',['Mengambil data…','Menyusun dokumen…','Hampir selesai…'],nama+' siap ✓');let v;try{v=await run(()=>api(fnPrev,S.t,k));if(v)prev(v,k,fnPdf)}finally{ov(!!v);done()}}
function kwiV(){const G=grupD_(),K=idxST_(S.kwi);let g=urutInput([...G.keys()]).map(k=>G.get(k)); // paling baru diinput di atas (sama seperti Rekap)
 S.kwm=S.kwm||today().slice(0,7);S.fbk=S.fbk||'';
 if(S.fbk)g=g.filter(a=>a[0].Bidang===S.fbk);
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Cetak Kwitansi</h1>
 <div class="glass p-4 mb-4 flex flex-wrap items-end gap-3"><div><label for="km">Cetak Massal — Bulan Surat Tugas</label><input id="km" type="month" class="inp" style="width:auto" value="${S.kwm}"></div><button class="btn2" id="kmg"><span class="ms">picture_as_pdf</span> Cetak Semua Kwitansi Bulan Ini</button><p class="text-xs" style="color:var(--text-2);flex:1;min-width:200px">Menggabungkan semua Kwitansi yang sudah diatur (jenis &amp; tarif terisi) dari Surat Tugas pada bulan terpilih${S.fbk?' dan Bidang '+esc(S.fbk):''} menjadi satu file PDF.</p></div>
 <div class="glass p-3 mb-4 flex flex-wrap items-end gap-3"><div><label for="fbk">Filter Bidang</label><select id="fbk" class="inp" aria-label="Bidang"><option value="">Semua Bidang</option>${BID.map(b=>`<option ${S.fbk==b?'selected':''}>${b}</option>`).join('')}</select></div></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:820px"><thead><tr><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>Bidang</th><th>Pegawai</th><th>Tujuan</th><th>Kwitansi</th><th>Aksi</th></tr></thead><tbody>${g.map(a=>{const x=a[0],k=K.get(x.NoST);return`<tr><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(x.NoST)}</td><td class="t">${badge(x.Bidang)}</td><td class="t">${a.length} pegawai</td><td class="t">${esc(x.Tujuan)}</td><td class="t">${k?`<span class="bd" style="background:rgba(16,185,129,.15);color:var(--accent-text)">${esc(k.Jenis)}</span><br><small>${esc(k.Nomor||'-')}</small>`:'<small style="color:var(--text-2)">Belum diatur</small>'}</td><td class="t">${k?`<div class="lv-aksi"><button class="lv-mata${S._kwBaru===x.NoST?' lv-baru':''}" data-kv="${esc(x.NoST)}" title="Lihat & Cetak Kwitansi" aria-label="Lihat & Cetak Kwitansi"><span class="ms">visibility</span></button><button class="lv-ubah" data-k="${esc(x.NoST)}" title="Ubah data Kwitansi" aria-label="Ubah data Kwitansi"><span class="ms">edit</span></button></div>`:`<button class="btn2" data-k="${esc(x.NoST)}"><span class="ms">auto_awesome</span> Generate</button>`}</td></tr>`}).join('')||'<tr><td class="t" colspan="7">Belum ada Surat Tugas.</td></tr>'}</tbody></table></div>`;
 document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>kwiDlg(b.dataset.k));document.querySelectorAll('[data-kv]').forEach(b=>b.onclick=()=>lihatDok_(b,b.dataset.kv,'kwiPreview','kwiPdf','Kwitansi'));S._kwBaru='';
 $('#km').onchange=e=>S.kwm=e.target.value;
 $('#fbk').onchange=e=>{S.fbk=e.target.value;kwiV()};
 $('#kmg').onclick=async()=>{const done=busy($('#kmg'),'Menggabungkan PDF…'),ov=ldxOverlay('Menggabungkan Kwitansi…',['Mengambil kwitansi bulan ini…','Menyusun semua kwitansi…','Mengubah ke PDF…','Hampir selesai…'],'PDF gabungan siap ✓');let p;try{p=await run(()=>api('kwiPdfBulan',S.t,S.kwm,S.fbk),'PDF gabungan siap diunduh');if(p)dl('data:application/pdf;base64,'+p.b64,p.name)}finally{ov(!!p);done()}}}
const tarifFor=jn=>jn==='Dalam Kota'?S.tarif.dalam:jn==='Luar Daerah'?S.tarif.luarDaerah:S.tarif.luar;
function kwiDlg(k){const pm=k.indexOf('PIM:')===0,a=pm?pimRs_(k):S.d.filter(r=>r.NoST===k),q=S.kwi.find(x=>x.NoST===k)||{},m=document.createElement('div'),jn=q.Jenis||a[0].JenisPerjalanan||'Luar Kota',tf=q.Tarif||tarifFor(jn);m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg"><h2 class="text-lg font-bold">Data Kwitansi</h2><small style="color:var(--text-2)">${esc(pm?'Surat Tugas Pimpinan':k)} · ${a.length} pegawai${a[0].SubKegiatan?' · Sub Kegiatan: '+esc(a[0].SubKegiatan):''}</small>
 <label for="k1">Nomor Bukti</label><input id="k1" class="inp" value="${esc(q.Nomor||'')}">
 <div class="grid grid-cols-2 gap-2"><div><label for="k2">Jenis Perjalanan</label><select id="k2" class="inp"><option ${jn=='Dalam Kota'?'selected':''}>Dalam Kota</option><option ${jn=='Luar Kota'?'selected':''}>Luar Kota</option><option ${jn=='Luar Daerah'?'selected':''}>Luar Daerah</option></select></div>
 <div><label for="k3">Tarif per hari (Rp)</label><input id="k3" type="number" min="0" class="inp" value="${tf}"></div></div>
 <label for="k4">Tanggal dikeluarkan uang (boleh kosong)</label><input id="k4" type="date" class="inp" value="${esc(q.Tanggal||'')}">
 <p id="k5" class="mt-3" style="color:var(--text-2)"></p><div class="flex gap-2 justify-end mt-4"><button class="btn2" id="kx">Batal</button><button class="btn" id="ks">Generate</button></div></div>`;document.body.appendChild(m);
 const hit=()=>{const t=+$('#k3').value||0;$('#k5').innerHTML='Total seluruh biaya: <b>Rp '+a.reduce((s,r)=>s+r.Lama*t,0).toLocaleString('en-US')+'</b> ('+a.length+' pegawai)'};
 $('#k2').onchange=e=>{$('#k3').value=tarifFor(e.target.value);hit()};$('#k3').oninput=hit;hit();$('#kx').onclick=()=>m.remove();
 $('#ks').onclick=async()=>{const done=busy($('#ks'),'Membuat kwitansi…'),ov=ldxOverlay('Generate Kwitansi…',['Menyimpan kwitansi…','Memperbarui data…','Menghitung biaya perjalanan…','Menyusun dokumen kwitansi…'],'Kwitansi siap ✓');let v;try{const ok=await run(()=>api('saveKwi',S.t,{noST:k,nomor:$('#k1').value,jenis:$('#k2').value,tarif:$('#k3').value,tgl:$('#k4').value}));if(!ok)return;S._kwBaru=S._animKey=k;if(pm){const q0={NoST:k,Nomor:$('#k1').value,Jenis:$('#k2').value,Tarif:+$('#k3').value,Tanggal:$('#k4').value},i=S.kwi.findIndex(x=>x.NoST===k);if(i<0)S.kwi.push(q0);else S.kwi[i]=Object.assign({},S.kwi[i],q0);pimSegar_()}else await load();v=await run(()=>api('kwiPreview',S.t,k));if(v){m.remove();prev(v,k,'kwiPdf')}}finally{ov(!!v);done()}}}
function edit(rs){const r=rs[0];if(r.TglST<today())return warnToast('SPT dan SPPD kemarin yang sudah Terbit tidak bisa diedit atau dirubah!!');const m=document.createElement('div');m.className='modal';let pick=rs.map(q=>String(q.NIP));
 const renderEPet=()=>{$('#echips').innerHTML=pick.map((n,i)=>{const p=S.pg.find(x=>String(x.NIP)===n)||rs.find(q=>String(q.NIP)===n)||{};return`<div class="glass p-3 mb-2 flex justify-between items-center"><div><b>${i+1}. ${esc(p.Nama||n)}</b><br><small>${esc(p.Pangkat||'')} · NIP ${esc(n)} · ${esc(p.Jabatan||'')}</small></div><button class="btn-d" aria-label="Hapus Petugas" type="button" data-rm="${esc(n)}"><span class="ms">close</span></button></div>`}).join('')||'<small style="color:var(--text-2)">Minimal harus ada satu pegawai.</small>';
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{if(pick.length<=1)return warnToast('Surat Tugas harus memiliki minimal satu pegawai.');pick=pick.filter(n=>n!==b.dataset.rm);renderEPet()})};
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg" style="max-height:90vh;overflow:auto"><h2 class="text-lg font-bold">Ubah Surat Tugas</h2><small style="color:var(--text-2)">${esc(r.NoST)} · berlaku untuk ${rs.length} pegawai</small>
 <label>Maksud Perjalanan</label><textarea id="e1" class="inp" rows="3">${esc(r.Maksud)}</textarea>
 <label for="e6">Dasar <small style="font-weight:400;color:var(--text-2)">(opsional, satu dasar per baris)</small></label><textarea id="e6" class="inp" rows="4" disabled placeholder="Memuat…"></textarea><label for="e2">Tempat Tujuan</label><select id="e2" class="inp">${(S.wil.includes(r.Tujuan)?S.wil:[r.Tujuan].concat(S.wil)).map(w=>`<option ${w==r.Tujuan?'selected':''}>${esc(w)}</option>`).join('')}</select>
 <div class="grid grid-cols-3 gap-2"><div><label>Berangkat <small style="font-weight:400;color:var(--text-2)">(terkunci)</small></label><input id="e3" type="date" class="inp" value="${r.Berangkat}" disabled style="opacity:.65;cursor:not-allowed"></div><div><label>Lama (hari)</label><input id="e4" type="number" min="1" class="inp" value="${r.Lama}"></div><div><label>Bidang</label><select id="e5" class="inp">${BIDX().map(b=>`<option ${b==r.Bidang?'selected':''}>${b}</option>`).join('')}</select></div></div>
 <label>Petugas</label><div class="flex gap-2"><select id="eps" class="inp"><option value="">— Pilih pegawai —</option>${S.pg.map(p=>`<option value="${esc(p.NIP)}">${esc(p.Nama)}</option>`).join('')}</select><button class="btn2" id="epa" type="button">Tambah</button></div><div id="echips" class="mt-2"></div>
 <div class="flex gap-2 justify-end mt-5"><button class="btn2" id="x">Batal</button><button class="btn" id="sv">Simpan</button></div></div>`;document.body.appendChild(m);renderEPet();
 let dasarSiap=false;api('dasarGet',S.t,r.NoST).then(d=>{const e=$('#e6');if(!e)return;e.value=d||'';e.disabled=false;e.placeholder='Kosongkan bila tidak dipakai';dasarSiap=true}).catch(()=>{const e=$('#e6');if(e){e.placeholder='Dasar tidak dapat dimuat (tidak akan diubah)'}});
 $('#epa').onclick=()=>{const v=$('#eps').value;if(!v||pick.includes(v))return;const c=clash(v,r.Berangkat,$('#e4').value,r.NoST);if(c)return warnToast(msgClash(v,c)+' dan tidak dapat ditambahkan.');pick.push(v);renderEPet()};
 $('#x').onclick=()=>m.remove();$('#sv').onclick=async()=>{if($('#e3').value!==r.Berangkat&&$('#e3').value<today())return warnToast('Tanggal Berangkat tidak boleh diubah ke tanggal yang sudah berlalu.');
  if(!pick.length)return warnToast('Surat Tugas harus memiliki minimal satu pegawai.');
  const bad=pick.map(n=>({n,c:clash(n,$('#e3').value,$('#e4').value,r.NoST)})).filter(o=>o.c);if(bad.length)return warnToast(bad.map(o=>msgClash(o.n,o.c)).join('. ')+'. Perubahan dibatalkan.');const ok=await run(()=>api('updST',S.t,r.NoST,Object.assign({maksud:$('#e1').value,tujuan:$('#e2').value,berangkat:$('#e3').value,lama:$('#e4').value,bidang:$('#e5').value,nips:pick},dasarSiap?{dasar:$('#e6').value.trim()}:{})),'Perubahan disimpan');if(ok!==undefined){m.remove();await load()}}}
async function loadSubKeg(){const y=$('#f1').value.slice(0,4),bd=$('#f4').value,sel=$('#f7');if(!sel)return;
 let r=S.dpaCache[y];if(!r){try{r=await api('dpaGet',S.t,y);S.dpaCache[y]=r}catch(e){r=[]}}const rec=(r||[]).find(x=>x.Bidang===bd),subs=rec?rec.Subs:[];
 sel.innerHTML='<option value="">— Tidak ada (opsional) —</option>'+subs.map(s=>`<option value="${esc(s.id)}" data-nama="${esc(s.nama)}" data-jenis="${esc(s.jenis)}">${esc(s.nama)} (${esc(s.jenis)})</option>`).join('');
 subKegHint()}
// ---------- Peringatan Sisa DPA di formulir Input (hanya peringatan - tidak memblokir penerbitan) ----------
// Perkiraan biaya ST = tarif (sesuai Jenis Perjalanan Sub Kegiatan, bawaan Luar Kota) x lama hari x jumlah petugas.
// Sisa perkiraan = Sisa DPA (Pagu - Kwitansi terbit) - perkiraan ST lain yang belum berkwitansi - perkiraan ST ini.
function dpaWarn(){const el=$('#dpaW');if(!el)return;S._dpaW=null;const f1=$('#f1'),f3=$('#f3'),f4=$('#f4');if(!f1||!f4)return;
 const y=f1.value.slice(0,4),bd=f4.value,n=S.pick.length,lama=Number(f3&&f3.value)||0,r=S.dpaCache[y];
 if(!n||!lama||!bd){el.innerHTML='';return}
 const rec=(r||[]).find(x=>x.Bidang===bd);if(!rec){el.innerHTML='';return}
 if(!rec.Pagu){el.innerHTML=`<div class="dw dw-info mb-4"><span class="ms">info</span><div>Pagu DPA Bidang <b>${esc(bd)}</b> tahun ${y} belum diisi, sehingga sisa anggaran tidak dapat diperiksa.</div></div>`;return}
 const op=$('#f7')&&$('#f7').selectedOptions[0],jn=op&&op.value?op.dataset.jenis:'Luar Kota',tf=tarifFor(jn),est=tf*lama*n;
 const K=idxST_(S.kwi);let pend=0;(S.d||[]).forEach(x=>{if(x.Bidang===bd&&String(x.TglST).slice(0,4)===y&&!K.has(x.NoST))pend+=tarifFor(x.JenisPerjalanan||'Luar Kota')*(Number(x.Lama)||0)});
 const sisa=rec.Sisa-pend-est,lvl=sisa<0?'minus':sisa<rec.Pagu*0.1?'tipis':'aman';S._dpaW={lvl,est,sisa,bd};
 const jd={minus:'⚠ Sisa DPA TIDAK MENCUKUPI untuk Surat Tugas ini',tipis:'Perhatian: Sisa DPA hampir habis (di bawah 10% Pagu)',aman:'Sisa DPA mencukupi'}[lvl];
 el.innerHTML=`<div class="dw dw-${lvl} mb-4"><span class="ms">${lvl==='aman'?'account_balance_wallet':'warning'}</span><div><b>${jd}</b>
 <div class="dw-g"><span>Perkiraan biaya ST ini</span><b>${rpf(est)}</b><small>${n} petugas × ${lama} hari × ${rpf(tf)} (${esc(jn)})</small>
 <span>Sisa DPA Bidang ${esc(bd)} ${y}</span><b>${rpf(rec.Sisa)}</b><small>Pagu ${rpf(rec.Pagu)} − Kwitansi terbit ${rpf(rec.Jumlah)}</small>
 <span>ST lain belum ada Kwitansi</span><b>${rpf(pend)}</b><small>perkiraan, belum masuk realisasi</small>
 <span>Perkiraan sisa setelah ST ini</span><b class="dw-s">${rpf(sisa)}</b><small>${(sisa/rec.Pagu*100).toFixed(1).replace('.',',')}% dari Pagu</small></div>
 ${lvl==='minus'?'<p class="text-xs mt-2">Surat Tugas tetap dapat diterbitkan, namun mohon koordinasikan dengan Kasubag Keuangan.</p>':''}</div></div>`}
function subKegHint(){const op=$('#f7')&&$('#f7').selectedOptions[0];$('#f7h').textContent=op&&op.value?'Jenis Perjalanan: '+op.dataset.jenis:'Jika dipilih, Jenis Perjalanan & Tarif Kwitansi nanti terisi otomatis.';dpaWarn()}
function inputV(){const lastST=S.lastST;S.lastST=null;$('#main').innerHTML=`${lastST?`<div class="glass p-4 mb-4" style="border:1px solid var(--accent-text);background:color-mix(in srgb,var(--accent-text) 12%,transparent)"><b style="color:var(--accent-text)">✓ Berhasil diterbitkan</b><br>Surat Tugas <b>${esc(lastST)}</b> sudah tersimpan. Cek di Rekap &amp; Data SPPD kalau mau lihat/cetak lagi - formulir di bawah ini KOSONG untuk Surat Tugas yang BARU, bukan lanjutan dari yang barusan.</div>`:''}<h1 class="text-2xl font-bold mb-3">Formulir Surat Tugas & SPPD</h1><div class="glass p-5 mb-4"><b>1. Detail Surat Tugas</b>
 <p class="text-xs" style="color:var(--text-2)">Nomor Surat Tugas & SPPD dibuat otomatis (dikunci agar tidak ganda).</p>
 <div class="grid gap-3 md:grid-cols-3"><div><label>Tanggal Surat Tugas</label><input id="f1" type="date" class="inp" value="${today()}" min="${today()}"></div><div><label>Tanggal Berangkat</label><input id="f2" type="date" class="inp" value="${today()}" min="${today()}"></div><div><label>Lama Bertugas (hari)</label><input id="f3" type="number" min="1" value="1" class="inp"></div>
 <div><label>Bidang</label><select id="f4" class="inp">${BIDX().map(b=>`<option>${b}</option>`).join('')}</select></div><div class="md:col-span-2"><label for="f5">Tempat Tujuan (Master Wilayah)</label><select id="f5" class="inp"><option value="">— Pilih kecamatan —</option>${S.wil.map(w=>`<option>${esc(w)}</option>`).join('')}</select></div>
 <div class="md:col-span-3"><label for="f7">Sub Kegiatan (sesuai DPA Bidang terkait)</label><select id="f7" class="inp"><option value="">— Tidak ada (opsional) —</option></select><small id="f7h" style="color:var(--text-2)"></small></div></div>
 <label>Maksud Perjalanan Dinas</label><textarea id="f6" rows="3" class="inp"></textarea>
 <label for="fds">Dasar <small style="font-weight:400;color:var(--text-2)">(opsional — kosongkan bila tidak dipakai. Tulis satu dasar per baris, nomor 1, 2, 3 dibuat otomatis)</small></label><textarea id="fds" rows="4" class="inp" placeholder="Contoh:&#10;Undang - Undang Nomor 6 Tahun 2016 tentang Desa&#10;Peraturan Pemerintah Nomor 16 Tahun 2018 tentang Satuan Polisi Pamong Praja"></textarea>
 <div class="flex gap-2 mt-1 flex-wrap"><button class="btn2" type="button" id="fdsL"><span class="ms">history</span> Pakai Dasar terakhir</button><button class="btn2" type="button" id="fdsX"><span class="ms">backspace</span> Kosongkan</button></div></div>
 <div class="glass p-5 mb-4"><b>2. Pegawai yang Ditugaskan</b><input id="pq" class="inp mt-2" type="search" placeholder="Cari pegawai: ketik nama, NIP, atau jabatan…" aria-label="Cari pegawai" autocomplete="off" style="width:100%"><div id="pqn" class="text-xs mt-1" style="color:var(--text-2)"></div><div class="flex gap-2 mt-2"><select id="ps" class="inp"><option value="">— Pilih pegawai —</option>${S.pg.map(p=>`<option value="${esc(p.NIP)}">${esc(p.Nama)}</option>`).join('')}</select><button class="btn" id="pa">Tambah</button></div><div id="warn" class="mt-3"></div><div id="chips" class="mt-3"></div></div>
 <div id="dpaW"></div>
 <div class="flex flex-wrap gap-2"><button class="btn" id="sb">Simpan & Terbitkan Penugasan</button>${adm()?'<button class="btn2" id="sbk" title="1 Surat Tugas + 1 SPPD: petugas no. 1 di kolom 2, petugas lain sebagai Pengikut" style="border-color:#d97706;color:#d97706"><span class="ms">group</span> Terbitkan Khusus</button>':''}</div>`;chips();
 $('#fdsL').onclick=()=>{const d=store.get('sppd_dasar');if(!d)return toast('Belum ada Dasar tersimpan di perangkat ini.',1);$('#fds').value=d};$('#fdsX').onclick=()=>{$('#fds').value=''};
 $('#pa').onclick=()=>{const v=$('#ps').value;if(!v||S.pick.includes(v))return;const c=clash(v,$('#f2').value,$('#f3').value);if(c)return warn([msgClash(v,c)+' dan tidak dapat ditambahkan.']);S.pick.push(v);warn([]);chips();const pq=$('#pq');if(pq&&pq.value){pq.value='';refreshPs();pq.focus()}};
 $('#pq').oninput=refreshPs;$('#pq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#pa').click()}};
 $('#f2').onchange=$('#f3').oninput=refreshPs;refreshPs();
 $('#f1').onchange=loadSubKeg;$('#f4').onchange=loadSubKeg;$('#f7').onchange=subKegHint;loadSubKeg();
 const terbit=async khusus=>{if($('#f1').value<today()||$('#f2').value<today())return toast('Tanggal tidak boleh tanggal yang sudah berlalu.',1);
  if(khusus&&!await confirmDlg('Terbitkan Khusus:\n• 1 Surat Tugas + 1 SPPD (hanya 2 nomor)\n• Petugas no. 1 di kolom 2 SPPD\n• Petugas lainnya masuk kolom 8 Pengikut (Tanggal Lahir dari NIP, Keterangan dari Jabatan)\n\nLanjutkan?','Terbitkan Khusus'))return;
  dpaWarn();const dw=S._dpaW;if(dw&&dw.lvl==='minus'&&!await confirmDlg('⚠ PERINGATAN SISA DPA\n\nPerkiraan biaya Surat Tugas ini '+rpf(dw.est)+' melebihi perkiraan sisa DPA Bidang '+dw.bd+'.\nPerkiraan sisa setelah ST ini: '+rpf(dw.sisa)+'\n\nTetap terbitkan Surat Tugas?','Tetap Terbitkan'))return;
  const sk=$('#f7').selectedOptions[0];
  const f={tgl:$('#f1').value,berangkat:$('#f2').value,lama:$('#f3').value,bidang:$('#f4').value,tujuan:$('#f5').value,maksud:$('#f6').value,dasar:$('#fds')?$('#fds').value.trim():'',nips:S.pick,subKegiatan:sk&&sk.value?sk.dataset.nama:'',jenisPerjalanan:sk&&sk.value?sk.dataset.jenis:'',khusus:!!khusus};
  const pl=prosesLayar(khusus?'Menerbitkan Surat Tugas Khusus':'Menerbitkan Surat Tugas & SPPD','Menyimpan data dan mengambil nomor Surat Tugas…'); // animasi proses di tengah layar sampai pratinjau Surat Tugas siap
  try{const r=await run(()=>api('saveST',S.t,f));if(!r)return;if(f.dasar)store.set('sppd_dasar',f.dasar);toast('Terbit: '+r.noST);S.pick=[];S.view='rekap';S.page=1;const pvP=run(()=>api(khusus?'preview':'previewST',S.t,r.noST)); /* pratinjau diminta BERSAMAAN dengan pembaruan data (sebelumnya berurutan: waktu tunggu dijumlahkan) */pl.step('Nomor '+r.noST+' terbit. Memperbarui data…');await load();pl.step(khusus?'Menyiapkan Surat Tugas & SPPD Khusus…':'Menyiapkan tampilan Surat Tugas…');const v=await pvP;pl.tutup();if(v)khusus?prev(v,r.noST):prev(v,r.noST,'pdfST')}finally{pl.tutup()}};
 $('#sb').onclick=()=>terbit(false);if($('#sbk'))$('#sbk').onclick=()=>terbit(true)}
function chips(){$('#chips').innerHTML=S.pick.map((n,i)=>{const p=S.pg.find(x=>String(x.NIP)===n);return`<div class="glass p-3 mb-2 flex justify-between items-center"><div><b>${i+1}. ${esc(p.Nama)}</b><br><small>${esc(p.Pangkat)} · NIP ${esc(p.NIP)} · ${esc(p.Jabatan)}</small></div><button class="btn-d" aria-label="Hapus" onclick="S.pick.splice(${i},1);chips()"><span class="ms">close</span></button></div>`}).join('')||'<small style="color:var(--text-2)">Belum ada pegawai dipilih.</small>';dpaWarn()}

async function pegV(){let c=S.pegCache;if(!c){c=await run(()=>api('pegawaiList',S.t));if(!c)return;S.pegCache=c}
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Data Master Pegawai</h1><div class="glass p-5 mb-4 grid gap-2 md:grid-cols-6"><input id="n1" class="inp" placeholder="Nama"><input id="n2" class="inp" placeholder="Pangkat/Gol"><input id="n3" class="inp" placeholder="NIP"><input id="n4" class="inp" placeholder="Jabatan"><input id="n5" class="inp" placeholder="Tingkat Biaya (mis. F)"><button class="btn" id="ad">Tambah</button></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:820px"><thead><tr><th>Nama</th><th>Pangkat/Gol</th><th>NIP</th><th>Jabatan</th><th>Tingkat Biaya</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${c.map(p=>`<tr><td class="t"><b>${esc(p.Nama)}</b></td><td class="t">${esc(p.Pangkat)}</td><td class="t">${esc(p.NIP)}</td><td class="t">${esc(p.Jabatan)}</td><td class="t">${esc(p.TingkatBiaya)}</td><td class="t">${p.Aktif==='Ya'?'<span style="color:var(--accent-text);font-weight:600">● Aktif</span>':'<span style="color:var(--red);font-weight:600">● Nonaktif</span>'}</td><td class="t"><div class="flex gap-2"><button class="btn2" data-ed="${esc(p.NIP)}">Ubah</button>${p.Aktif==='Ya'?`<button class="btn-d" data-hp="${esc(p.NIP)}">Hapus</button>`:`<button class="btn2" data-pl="${esc(p.NIP)}">Pulihkan</button>`}</div></td></tr>`).join('')}</tbody></table></div>`;
 $('#ad').onclick=async()=>{const p={Nama:$('#n1').value,Pangkat:$('#n2').value,NIP:$('#n3').value,Jabatan:$('#n4').value,Tingkat:$('#n5').value};if(!p.Nama||!p.NIP)return toast('Nama & NIP wajib',1);await run(()=>api('savePegawai',S.t,p),'Pegawai ditambahkan');S.pegCache=null;await load()};
 document.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>editPegawaiDlg(b.dataset.ed));
 document.querySelectorAll('[data-hp]').forEach(b=>b.onclick=async()=>{const nip=b.dataset.hp,p=c.find(x=>String(x.NIP)===nip);if(!p)return;if(!await confirmDlg('Nonaktifkan '+p.Nama+' (NIP '+p.NIP+')?\n\nPegawai ini tidak akan bisa lagi dipilih pada Surat Tugas baru. Seluruh riwayat Surat Tugas, Kwitansi, dan Laporan yang sudah ada tetap tersimpan.','Nonaktifkan Pegawai'))return;await run(()=>api('setPegawaiAktif',S.t,nip,false),'Pegawai dinonaktifkan');S.pegCache=null;await load()});
 document.querySelectorAll('[data-pl]').forEach(b=>b.onclick=async()=>{const nip=b.dataset.pl,p=c.find(x=>String(x.NIP)===nip);if(!p)return;if(!await confirmDlg('Pulihkan '+p.Nama+' (NIP '+p.NIP+') agar aktif kembali dan dapat dipilih pada Surat Tugas baru?','Pulihkan Pegawai'))return;await run(()=>api('setPegawaiAktif',S.t,nip,true),'Pegawai dipulihkan');S.pegCache=null;await load()})}
function editPegawaiDlg(nip){const p=S.pegCache&&S.pegCache.find(x=>String(x.NIP)===String(nip));if(!p)return;
 const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">Ubah Data Pegawai</h2>
 <p class="text-xs mt-1" style="color:var(--text-2)">NIP ${esc(p.NIP)} (tidak dapat diubah)</p>
 <label for="ep1" class="block mt-3">Nama</label><input id="ep1" class="inp" value="${esc(p.Nama)}">
 <label for="ep2" class="block mt-3">Pangkat/Gol</label><input id="ep2" class="inp" value="${esc(p.Pangkat)}">
 <label for="ep3" class="block mt-3">Jabatan</label><input id="ep3" class="inp" value="${esc(p.Jabatan)}">
 <label for="ep4" class="block mt-3">Tingkat Biaya (mis. F)</label><input id="ep4" class="inp" value="${esc(p.TingkatBiaya)}">
 <p id="ep5" class="text-xs mt-2" style="color:var(--red)"></p>
 <div class="flex gap-2 justify-end mt-4"><button class="btn2" id="epx">Batal</button><button class="btn" id="epk">Simpan</button></div></div>`;
 document.body.appendChild(m);$('#ep1').focus();
 $('#epx').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()};
 $('#ep1').onkeydown=e=>{if(e.key==='Enter')$('#epk').click()};
 $('#epk').onclick=async()=>{const nama=$('#ep1').value.trim();if(!nama){$('#ep5').textContent='Nama wajib diisi.';return}
  const data={NIP:p.NIP,Nama:nama,Pangkat:$('#ep2').value,Jabatan:$('#ep3').value,Tingkat:$('#ep4').value};
  const done=busy($('#epk'),'Menyimpan…');
  try{await run(()=>api('editPegawai',S.t,data),'Data pegawai diperbarui');if(document.body.contains(m))m.remove();S.pegCache=null;await load()}finally{done()}}}
function usrV(){$('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Manajemen Pengguna</h1><div class="glass p-5 mb-2 grid gap-2 md:grid-cols-3"><input id="u1" class="inp" placeholder="Username / NIP" aria-label="Username"><div style="position:relative"><input id="u2" class="inp" type="password" placeholder="Kata sandi (min. 6)" aria-label="Kata sandi" autocomplete="new-password" style="padding-right:2.6rem"><button type="button" id="uv" class="ms" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi" style="position:absolute;right:.4rem;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;color:var(--text-2);padding:.3rem;line-height:1">visibility</button></div><input id="u3" class="inp" placeholder="Nama" aria-label="Nama">
 <select id="u4" class="inp" aria-label="Peran"><option>Pegawai</option><option>Admin</option><option>Kasubag Keuangan</option><option>KABID</option><option>KASI</option><option>SEKRETARIS</option><option>Super Admin</option></select><select id="u6" class="inp" aria-label="Bidang"><option value="">— Bidang —</option>${BID.map(b=>`<option>${b}</option>`).join('')}</select><input id="u5" class="inp" placeholder="Foto profil: link/ID Drive atau URL (opsional)" aria-label="Foto profil">
 <button class="btn" id="au">Buat Akun</button></div>
 <p class="text-xs mb-3" style="color:var(--text-2)"><b>Super Admin:</b> semua fitur dan semua bidang. <b>Admin:</b> hanya data, DPA, kwitansi, dan laporan bidangnya sendiri (tanpa Data Pegawai). <b>Kasubag Keuangan:</b> Dashboard, DPA, Cetak Kwitansi, dan Buku Kas Umum (BKU) untuk semua bidang. <b>KABID / KASI:</b> Dashboard dan DPA (hanya lihat) bidangnya sendiri (wajib pilih Bidang). <b>SEKRETARIS:</b> Dashboard dan DPA (hanya lihat) semua bidang (tetap pilih Bidang). <b>Pegawai:</b> hanya Dashboard. Foto profil dan Bidang juga bisa diatur di sheet USERS.</p>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:760px"><thead><tr><th>Foto</th><th>Username</th><th>Nama</th><th>Peran</th><th>Bidang</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${S.us.map(u=>`<tr${u.Aktif==='Tidak'?' style="opacity:.6"':''}><td class="t">${ava(u.Foto,u.Nama,36)}</td><td class="t">${esc(u.Username)}</td><td class="t">${esc(u.Nama)}</td><td class="t">${esc(u.Role)}</td><td class="t">${u.Bidang?badge(u.Bidang):'-'}</td><td class="t">${u.Aktif==='Tidak'?'<span class="bd" style="background:color-mix(in srgb,var(--red) 12%,transparent);color:var(--red)">Nonaktif</span>':'<span class="bd" style="background:color-mix(in srgb,var(--primary) 12%,transparent);color:var(--primary)">Aktif</span>'}</td><td class="t"><button class="btn2" data-rs="${esc(u.Username)}">Reset sandi</button> <button class="btn2" data-ak="${esc(u.Username)}" data-on="${u.Aktif==='Tidak'?1:0}">${u.Aktif==='Tidak'?'Aktifkan':'Nonaktifkan'}</button></td></tr>`).join('')}</tbody></table></div>`;
 $('#uv').onclick=()=>{const ip=$('#u2'),show=ip.type==='password';ip.type=show?'text':'password';const b=$('#uv');b.textContent=show?'visibility_off':'visibility';b.title=b.ariaLabel=show?'Sembunyikan kata sandi':'Tampilkan kata sandi'};
 $('#au').onclick=async()=>{const u={Username:$('#u1').value,Password:$('#u2').value,Nama:$('#u3').value,Role:$('#u4').value,Foto:$('#u5').value,Bidang:$('#u6').value};if(!u.Username||u.Password.length<6)return toast('Username wajib, sandi min. 6 karakter',1);if(['Admin','KABID','KASI','SEKRETARIS'].includes(u.Role)&&!u.Bidang)return toast('Pilih Bidang untuk akun '+u.Role,1);await run(()=>api('addUser',S.t,u),'Akun dibuat');await load()};
 document.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>resetPassDlg(b.dataset.rs));
 document.querySelectorAll('[data-ak]').forEach(b=>b.onclick=async()=>{const un=b.dataset.ak,on=b.dataset.on==='1';if(!on&&!await confirmDlg('Akun '+un+' tidak akan bisa login lagi dan sesinya yang sedang berjalan langsung berakhir.\n\nData yang sudah dibuat akun ini tetap tersimpan, dan akun bisa diaktifkan kembali kapan saja.\n\nNonaktifkan akun ini?','Nonaktifkan Akun'))return;await run(()=>api('setUserAktif',S.t,un,on),on?'Akun diaktifkan':'Akun dinonaktifkan');await load()})}
function resetPassDlg(username){const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">Reset Kata Sandi</h2>
 <p class="text-sm mt-2">Atur kata sandi baru untuk akun <b>${esc(username)}</b></p>
 <label for="rz1" class="block mt-3">Kata Sandi Baru (min. 6 karakter)</label><div style="position:relative"><input id="rz1" type="password" class="inp" autocomplete="new-password" style="padding-right:2.6rem"><button type="button" id="rzv" class="ms" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi" style="position:absolute;right:.4rem;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;color:var(--text-2);padding:.3rem;line-height:1">visibility</button></div>
 <p id="rz2" class="text-xs mt-2" style="color:var(--red)"></p>
 <div class="flex gap-2 justify-end mt-4"><button class="btn2" id="rzx">Batal</button><button class="btn" id="rzk">Reset Kata Sandi</button></div></div>`;
 document.body.appendChild(m);$('#rz1').focus();
 $('#rzv').onclick=()=>{const ip=$('#rz1'),show=ip.type==='password';ip.type=show?'text':'password';const b=$('#rzv');b.textContent=show?'visibility_off':'visibility';b.title=b.ariaLabel=show?'Sembunyikan kata sandi':'Tampilkan kata sandi'};
 $('#rzx').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()};
 $('#rz1').onkeydown=e=>{if(e.key==='Enter')$('#rzk').click()};
 $('#rzk').onclick=async()=>{const p=$('#rz1').value;if(p.length<6){$('#rz2').textContent='Kata sandi minimal 6 karakter.';return}
  const done=busy($('#rzk'),'Memproses…');
  try{await run(()=>api('resetPass',S.t,username,p),'Kata sandi diatur ulang');if(document.body.contains(m))m.remove()}finally{done()}}}
// ---------- Pejabat Penandatangan & Pengaturan Cetak: tampil seketika dari data terakhir, diperbarui di belakang layar ----------
async function cfgPage_(v,render,judul){const k=ajuK(),snap=S.cfgSnap&&S.cfgSnap.k===k?S.cfgSnap.c:null,c0=S.cfgCache||snap;
 if(c0){S._cfgDirty=false;render(c0)}else $('#main').innerHTML='<h1 class="text-2xl font-bold mb-3">'+judul+'</h1><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat pengaturan…</div>';
 if(S.cfgCache)return; // sudah segar di sesi ini
 const p=api('getCfg',S.t);let er=null;const c=c0?await p.catch(()=>null):await run(()=>p.catch(e=>{er=e;throw e}));
 if(!c&&er&&!c0&&S.view===v&&$('#main')){ // gagal muat & belum ada data: tampilkan pesan + tombol ulang (bukan spinner tanpa akhir)
  $('#main').innerHTML='<h1 class="text-2xl font-bold mb-3">'+judul+'</h1><div class="glass p-5"><p style="color:var(--red);font-weight:600"><span class="ms" style="vertical-align:-5px">cloud_off</span> '+esc(er.message||'Gagal memuat pengaturan.')+'</p><button class="btn mt-3" id="cfgUlang"><span class="ms">refresh</span> Coba Lagi</button></div>';
  $('#cfgUlang').onclick=()=>{S.cfgCache=null;cfgPage_(v,render,judul)};return}
 if(!c||ajuK()!==k)return;S.cfgCache=c;S.cfgSnap={k,c};
 if(S.view!==v||document.querySelector('.modal'))return;
 if(!c0||(!S._cfgDirty&&JSON.stringify(c)!==JSON.stringify(c0))){S._cfgDirty=false;render(c)}} // tidak menimpa isian yang sedang diketik
function cfgIsi_(o){if(S.cfgSnap&&S.cfgSnap.c)Object.assign(S.cfgSnap.c,o);S.cfgCache=null} // setelah simpan: data terakhir ikut diperbarui
async function pjbV(){return cfgPage_('pjb',pjbR,'Pengaturan Pejabat Penandatangan')}
async function cfgV(){return cfgPage_('cfg',cfgR,'Pengaturan Cetak PDF')}
function pjbR(c){
 const f=(k,l)=>`<div><label for="${k}">${l}</label><input id="${k}" class="inp" value="${esc(c[k])}"></div>`,
 bl=(t,d,body)=>`<div class="glass p-5 mb-4"><b>${t}</b><p class="text-xs" style="color:var(--text-2)">${d}</p><div class="grid gap-3 md:grid-cols-2 mt-1">${body}</div></div>`,
 K=['TTD_JABATAN','TTD_NAMA','TTD_PANGKAT','TTD_NIP','KWI_KPA_NAMA','KWI_KPA_NIP','KWI_BENDAHARA_NAMA','KWI_BENDAHARA_NIP'];
 BID.forEach(b=>K.push('KWI_PPTK_'+b.toUpperCase()+'_NAMA','KWI_PPTK_'+b.toUpperCase()+'_NIP'));K.push('KWI_PPTK_PIMPINAN_NAMA','KWI_PPTK_PIMPINAN_NIP');
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Pengaturan Pejabat Penandatangan</h1>
 ${bl('Penandatangan Surat Tugas & SPPD','Pimpinan yang menandatangani Surat Tugas dan SPPD. File tanda tangan (PNG) diatur di Pengaturan Cetak.',f('TTD_JABATAN','Jabatan')+f('TTD_NAMA','Nama')+f('TTD_PANGKAT','Pangkat / Golongan')+f('TTD_NIP','NIP'))}
 ${bl('Kuasa Pengguna Anggaran (Kwitansi)','Tampil pada bagian "Mengetahui".',f('KWI_KPA_NAMA','Nama')+f('KWI_KPA_NIP','NIP'))}
 ${bl('Bendahara Pengeluaran (Kwitansi)','',f('KWI_BENDAHARA_NAMA','Nama')+f('KWI_BENDAHARA_NIP','NIP'))}
 ${bl('Pejabat Pelaksana Teknis Kegiatan - Kepala Bidang (Kwitansi)','Otomatis mengikuti bidang pada Surat Tugas. Kosongkan jika belum ada.',BID.map(b=>f('KWI_PPTK_'+b.toUpperCase()+'_NAMA','Kepala Bidang '+b+' — Nama')+f('KWI_PPTK_'+b.toUpperCase()+'_NIP','Kepala Bidang '+b+' — NIP')).join('')+f('KWI_PPTK_PIMPINAN_NAMA','Surat Tugas Pimpinan — Nama')+f('KWI_PPTK_PIMPINAN_NIP','Surat Tugas Pimpinan — NIP'))}
 <button class="btn" id="sj">Simpan Pejabat Penandatangan</button><div id="pimBox" class="mt-6"></div>`;
 $('#sj').onclick=async()=>{const o={};K.forEach(k=>o[k]=$('#'+k).value);const ok=await run(async()=>{await api('saveCfg',S.t,o);return true},'Pejabat penandatangan disimpan');if(ok)cfgIsi_(o)};
 $('#main').addEventListener('input',()=>{S._cfgDirty=true});pimCfgPasang_()}
// ---------- Surat Tugas & SPPD Khusus Pimpinan (Kepala Satuan; kop Sekretariat Daerah; penanda tangan Asisten) ----------
const PIM_K=[['PIM_KOP1','Kop baris 1'],['PIM_KOP2','Kop baris 2 (tebal)'],['PIM_ALAMAT','Alamat kop'],['PIM_KOTA','Tulisan di bawah alamat'],['PIM_NOMOR','Kode nomor surat'],['PIM_AN1','Penandatangan baris 1'],['PIM_AN2','Penandatangan baris 2'],['PIM_JAB','Jabatan Asisten'],['PIM_NAMA','Nama Asisten'],['PIM_PANGKAT','Pangkat / Golongan'],['PIM_NIP','NIP'],['PIM_PPK','Pejabat Pembuat Komitmen (SPPD butir 1)'],['PIM_PETUGAS_NIP','NIP petugas (kosongkan = otomatis Kepala Satuan)']];
async function pimCfgPasang_(){if(!$('#pimBox'))return;
 const c=S.pimCfg||await api('pimCfgGet',S.t).catch(()=>null);if(!c||!$('#pimBox'))return;S.pimCfg=c;
 $('#pimBox').innerHTML=`<div class="glass p-5 mb-4"><b>Surat Tugas Pimpinan (Kepala Satuan)</b><p class="text-xs" style="color:var(--text-2)">Kop Sekretariat Daerah dan data Asisten penanda tangan untuk menu <b>Surat Tugas Pimpinan</b>. Bila Asisten berganti, cukup ubah di sini. Nomor surat dicetak dengan bagian urut dikosongkan (ditulis tangan setelah dicetak).</p><div class="grid gap-3 md:grid-cols-2 mt-1">${PIM_K.map(x=>`<div><label for="${x[0]}">${x[1]}</label><input id="${x[0]}" class="inp" value="${esc(c[x[0]])}"></div>`).join('')}</div></div><button class="btn" id="pimSj">Simpan Pengaturan Surat Tugas Pimpinan</button>`;
 $('#pimSj').onclick=async()=>{const o={};PIM_K.forEach(x=>o[x[0]]=$('#'+x[0]).value);const r=await run(()=>api('pimCfgSave',S.t,o),'Pengaturan Surat Tugas Pimpinan disimpan');if(r)S.pimCfg=r}}
const pimRow_=(x,KS,LS)=>`<tr><td class="t" data-label="Tgl Surat">${idnF(x.TglST)}</td><td class="t" data-label="Tujuan">${esc(x.Tujuan)}</td><td class="t" data-label="Maksud">${esc(x.Maksud)}</td><td class="t" data-label="Berangkat">${idnF(x.Berangkat)}</td><td class="t" data-label="Lama">${x.Lama} hari</td><td class="t" data-label="Dibuat">${esc(x.Bidang||'Super Admin')}</td><td class="t" style="white-space:normal"><div class="pimAks"><button class="btn2" data-pm="st" data-id="${esc(x.ID)}" title="Cetak Surat Tugas"><span class="ms">description</span> ST</button> <button class="btn2" data-pm="sp" data-id="${esc(x.ID)}" title="Cetak SPPD"><span class="ms">flight_takeoff</span> SPPD</button> <button class="btn2" data-pm="sb" data-id="${esc(x.ID)}" title="Cetak Belakang SPPD"><span class="ms">flip_to_back</span> Belakang</button> <button class="btn2" data-pm="kw" data-id="${esc(x.ID)}" title="Data & cetak Kwitansi"><span class="ms">receipt_long</span> Kwitansi${KS.has('PIM:'+x.ID)?' ✓':''}</button> <button class="btn2" data-pm="lp" data-id="${esc(x.ID)}" title="Isi & cetak Laporan Perjalanan Dinas"><span class="ms">summarize</span> Laporan${LS.has('PIM:'+x.ID)?' ✓':''}</button> ${sup()||x.Bidang===S.bidang?`<button class="btn2" data-pm="ed" data-id="${esc(x.ID)}" title="Ubah"><span class="ms">edit</span></button> <button class="btn2" data-pm="del" data-id="${esc(x.ID)}" title="Hapus"><span class="ms">delete</span></button>`:''}</div></td></tr>`;
function pimTbody_(L){const KS=new Set(S.kwi.map(q=>q.NoST)),LS=new Set(S.lap.map(q=>q.NoST)); // indeks sekali, tidak dicari ulang per baris
 return L.length?L.map(x=>pimRow_(x,KS,LS)).join(''):'<tr><td class="t" colspan="7" style="color:var(--text-2)">Belum ada Surat Tugas Pimpinan.</td></tr>'}
async function pimAksi_(b){const id=b.dataset.id,a=b.dataset.pm;
 if(a==='ed'){S.pimEdit=id;pimV();scrollTo(0,0)}
 else if(a==='kw')kwiDlg('PIM:'+id)
 else if(a==='lp')lapDlg('PIM:'+id)
 else if(a==='del'){if(await confirmDlg('Hapus Surat Tugas Pimpinan ini?\n\nSurat Tugas, SPPD, Kwitansi, dan Laporannya ikut terhapus.','Hapus'))if(await run(async()=>{await api('pimDel',S.t,id);return true},'Surat Tugas Pimpinan dihapus')){S._pimL=(S._pimL||[]).filter(x=>x.ID!==id);pimV()}}
 else if(a==='sb'){const done=busy(b,'Menyiapkan…'),ov=ldxOverlay('Cetak Belakang SPPD…',['Mengambil data…','Menyusun dokumen…','Hampir selesai…'],'Belakang SPPD siap ✓');let h;try{h=await run(()=>api('pimPreviewSPB',S.t,id));if(h)prev(h,'PIM:'+id,'pdfSPB')}finally{ov(!!h);done()}}
 else{const st=a==='st',done=busy(b,'Menyiapkan…'),ov=ldxOverlay(st?'Cetak Surat Tugas…':'Cetak SPPD…',['Mengambil data…','Menyusun dokumen…','Memasang kop & tanda tangan…','Hampir selesai…'],'Dokumen siap ✓');let h;try{h=await run(()=>api(st?'pimPreviewST':'pimPreviewSP',S.t,id));if(h)prev(h,id,st?'pimPdfST':'pimPdfSP')}finally{ov(!!h);done()}}}
async function prefetchPim_(){if(S._pimL||!menu().some(m=>m[0]==='pim'))return;try{const L=await api('pimList',S.t);if(!S._pimL)S._pimL=L}catch(e){}} // muat daftar di belakang layar supaya menu Pimpinan langsung tampil
async function pimV(){
 const m=$('#main');if(!S.pimEdit)S.pimEdit=null;
 const tampil=L=>{ // gambar halaman dari daftar L (dari memori = seketika)
  S._pimL=L;const ed=S.pimEdit?L.find(x=>x.ID===S.pimEdit):null;if(!ed)S.pimEdit=null;
  const v=ed||{TglST:today(),Berangkat:today(),Lama:1,Tujuan:'',Maksud:'',Dasar:''};
  m.innerHTML=`<h1 class="text-2xl font-bold mb-1">Surat Tugas Pimpinan</h1>
 <p class="text-xs mb-3" style="color:var(--text-2)">Surat Tugas &amp; SPPD untuk <b>Kepala Satuan</b> dengan kop Sekretariat Daerah dan penanda tangan Asisten. Nomor tidak memakai urutan otomatis: bagian urut dikosongkan untuk ditulis tangan, jadi tidak mengganggu nomor Surat Tugas &amp; SPPD petugas biasa.</p>
 <div class="glass p-5 mb-4"><b>${ed?'Ubah Surat Tugas Pimpinan':'Surat Tugas Pimpinan Baru'}</b>
 <div class="grid gap-3 md:grid-cols-3 mt-2"><div><label for="pm1">Tanggal Surat Tugas</label><input id="pm1" type="date" class="inp" value="${esc(v.TglST)}"></div><div><label for="pm2">Tanggal Berangkat</label><input id="pm2" type="date" class="inp" value="${esc(v.Berangkat)}"></div><div><label for="pm3">Lama Bertugas (hari)</label><input id="pm3" type="number" min="1" max="60" class="inp" value="${esc(v.Lama)}"></div>
 <div class="md:col-span-3"><label for="pm4">Tempat Tujuan</label><input id="pm4" class="inp" list="pmW" value="${esc(v.Tujuan)}" placeholder="Pilih dari daftar atau ketik sendiri"><datalist id="pmW">${S.wil.map(w=>`<option value="${esc(w)}">`).join('')}</datalist></div></div>
 <label for="pm5">Maksud / Untuk</label><textarea id="pm5" rows="3" class="inp">${esc(v.Maksud)}</textarea>
 <label for="pm6">Dasar <small style="font-weight:400;color:var(--text-2)">(opsional, satu dasar per baris)</small></label><textarea id="pm6" rows="3" class="inp">${esc(v.Dasar)}</textarea>
 <div class="flex gap-2 flex-wrap mt-3"><button class="btn" id="pmSave"><span class="ms">save</span> ${ed?'Simpan Perubahan':'Simpan & Terbitkan (ST + SPPD)'}</button>${ed?'<button class="btn2" id="pmBatal">Batal Ubah</button>':''}</div></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full dpaSubTbl" style="min-width:900px"><thead><tr><th>Tgl Surat</th><th>Tujuan</th><th>Maksud</th><th>Berangkat</th><th>Lama</th><th>Dibuat</th><th>Aksi</th></tr></thead><tbody id="pmBody">${pimTbody_(L)}</tbody></table></div>`;
  $('#pmSave').onclick=async()=>{const f={id:ed?ed.ID:'',tgl:$('#pm1').value,berangkat:$('#pm2').value,lama:$('#pm3').value,tujuan:$('#pm4').value,maksud:$('#pm5').value,dasar:$('#pm6').value};
   if(!f.tgl||!f.berangkat)return toast('Tanggal Surat Tugas dan Tanggal Berangkat wajib diisi.',1);if(!f.tujuan.trim()||!f.maksud.trim())return toast('Maksud dan Tempat Tujuan wajib diisi.',1);
   const done=busy($('#pmSave'),'Menyimpan…');try{const r=await run(()=>api('pimSave',S.t,f),ed?'Perubahan disimpan':'Surat Tugas Pimpinan diterbitkan');
    if(r){ // daftar langsung diperbarui di layar (tanpa menunggu muat ulang), lalu dicocokkan dengan server di belakang layar
     const baru={ID:r.id,TglST:f.tgl,Berangkat:f.berangkat,Lama:Math.floor(+f.lama),Tujuan:f.tujuan.trim(),Maksud:f.maksud.trim(),Dasar:f.dasar.trim()};
     S._pimL=ed?L.map(x=>x.ID===ed.ID?Object.assign({},x,baru):x):[Object.assign(baru,{Bidang:r.bidang||'',Dibuat:r.dibuat||''})].concat(L);S.pimEdit=null;pimV()}}finally{done()}};
  if($('#pmBatal'))$('#pmBatal').onclick=()=>{S.pimEdit=null;pimV()};
  $('#pmBody').onclick=e=>{const b=e.target.closest('[data-pm]');if(b&&!b.disabled)pimAksi_(b)}}; // satu pendengar untuk semua tombol baris
 if(S._pimL){tampil(S._pimL)} // sudah pernah dimuat: tampil seketika, lalu segarkan diam-diam
 else{m.innerHTML='<h1 class="text-2xl font-bold mb-3">Surat Tugas Pimpinan</h1><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat…</div>';
  const L=await run(()=>api('pimList',S.t));if(!L||S.view!=='pim')return;tampil(L);return}
 try{const F=await api('pimList',S.t);if(S.view!=='pim'||!$('#pmBody'))return;
  if(JSON.stringify(F)!==JSON.stringify(S._pimL)){S._pimL=F;$('#pmBody').innerHTML=pimTbody_(F)}}catch(e){}} // hanya isi tabel yang diganti, isian formulir tidak terganggu
// ---------- Kalkulator Perjalanan (Admin Bidang & Super Admin): hitung perkiraan biaya perjalanan dinas. Hanya MEMBACA tarif & DPA; tidak menyimpan apa pun ----------
// Biaya utama = tarif per hari x lama (hari) x jumlah petugas. Khusus jenis "Luar Daerah" tampil komponen tambahan (opsional): transport keluar daerah, penginapan, transport lokal.
// Sisa DPA setelah perjalanan dihitung sama seperti peringatan di formulir Input (Sisa DPA - ST lain belum berkwitansi - perkiraan ini).
async function kalkV(){const y=S.yr,BD=BIDX(),jns=['Dalam Kota','Luar Kota','Luar Daerah'],st=S.kalk=S.kalk||{jn:'Luar Kota',org:1,hr:1,tf:null,bd:'',c1:1,t1:0,n1:2,c2:1,t2:0,n2:null,k2:2,c3:0,t3:0,n3:1};
 if(!BD.includes(st.bd))st.bd=BD[0];if(st.tf===null)st.tf=tarifFor(st.jn);if(st.n2===null)st.n2=Math.max(0,st.hr-1);
 const dot=n=>String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'),num=i=>Number(String($(i).value).replace(/\D/g,''))||0,rp=n=>'Rp '+dot(n),int=(i,m)=>Math.max(m,Math.round(Number($(i).value)||0));
 const opt=(k,jd,ket,isi)=>`<div class="glass p-4 mb-3" id="ko${k}"><label class="flex items-center gap-2" style="cursor:pointer"><input type="checkbox" id="kc${k}" ${st['c'+k]?'checked':''} style="width:18px;height:18px"><b>${jd}</b><small style="color:var(--text-2);margin-left:auto">${ket}</small></label><div class="grid gap-3 md:grid-cols-3 mt-3" id="kd${k}">${isi}</div></div>`;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Kalkulator Perjalanan</h1><p class="text-xs mb-3" style="color:var(--text-2)">Hitung perkiraan biaya perjalanan dinas sebelum Surat Tugas diterbitkan. Tarif bawaan diambil dari Pengaturan Cetak (Tarif Kwitansi) dan boleh diubah di sini untuk simulasi. Untuk jenis <b>Luar Daerah</b> tersedia komponen tambahan (transport, penginapan). Tidak ada data yang disimpan.</p>
 <div class="glass p-5 mb-4"><div class="grid gap-3 md:grid-cols-3">
 <div><label for="kj">Jenis Perjalanan</label><select id="kj" class="inp">${jns.map(j=>`<option${j===st.jn?' selected':''}>${j}</option>`).join('')}</select></div>
 <div><label for="kt">Tarif per Hari (Rp)</label><input id="kt" type="text" inputmode="numeric" class="inp krp" value="${dot(st.tf)}"></div>
 <div><label for="kb">Bidang</label>${sup()?`<select id="kb" class="inp">${BD.map(b=>`<option${b===st.bd?' selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input id="kb" class="inp" value="${esc(st.bd)}" readonly>`}</div>
 <div><label for="ko">Jumlah Petugas</label><input id="ko" type="number" min="1" class="inp" value="${st.org}"></div>
 <div><label for="kh">Lama Perjalanan (hari)</label><input id="kh" type="number" min="1" class="inp" value="${st.hr}"></div></div></div>
 <div id="kx" style="display:none"><b class="block mb-2">Komponen Tambahan (opsional)</b>
 ${opt(1,'Transport keluar daerah','pergi-pulang per petugas',`<div><label for="kt1">Biaya per orang sekali jalan (Rp)</label><input id="kt1" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t1)}"></div><div><label for="kn1">Kali perjalanan</label><input id="kn1" type="number" min="1" class="inp" value="${st.n1}"></div>`)}
 ${opt(2,'Penginapan','per kamar per malam',`<div><label for="kt2">Tarif per kamar per malam (Rp)</label><input id="kt2" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t2)}"></div><div><label for="kn2">Jumlah malam</label><input id="kn2" type="number" min="0" class="inp" value="${st.n2}"></div><div><label for="kk2">Orang per kamar</label><input id="kk2" type="number" min="1" class="inp" value="${st.k2}"></div>`)}
 ${opt(3,'Transport lokal di tujuan','per hari, per kendaraan',`<div><label for="kt3">Biaya per hari (Rp)</label><input id="kt3" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t3)}"></div><div><label for="kn3">Jumlah kendaraan</label><input id="kn3" type="number" min="1" class="inp" value="${st.n3}"></div>`)}</div>
 <div class="glass p-5 mb-4"><small style="color:var(--text-2)">Rincian Biaya</small><table class="w-full mt-1" id="krn"></table></div>
 <div class="grid gap-3 md:grid-cols-2 mb-4"><div class="glass p-5"><small style="color:var(--text-2)">Rata-rata per Petugas</small><div id="kpp" class="text-2xl font-bold">-</div></div><div class="glass p-5"><small style="color:var(--text-2)">Total Perkiraan Biaya</small><div id="ktt" class="text-2xl font-bold" style="color:var(--accent-text)">-</div></div></div>
 <div id="kdpa"></div>
 <div class="flex gap-2 flex-wrap"><button class="btn" id="kin"><span class="ms">edit_document</span> Lanjut ke Input Surat Tugas</button><button class="btn2" id="krs"><span class="ms">restart_alt</span> Reset</button></div>`;
 const hit=()=>{const tf=num('#kt'),org=int('#ko',1),hr=int('#kh',1),bd=$('#kb').value,luar=$('#kj').value==='Luar Daerah',rows=[];let est=tf*hr*org;
  rows.push([org+' petugas × '+hr+' hari × '+rp(tf)+' ('+$('#kj').value+')',tf*hr*org]);
  $('#kx').style.display=luar?'':'none';[1,2,3].forEach(k=>{st['c'+k]=$('#kc'+k).checked?1:0;$('#kd'+k).style.display=st['c'+k]?'':'none'});
  if(luar){if(st.c1){const a=num('#kt1')*int('#kn1',1)*org;est+=a;rows.push(['Transport keluar daerah: '+org+' orang × '+int('#kn1',1)+' kali × '+rp(num('#kt1')),a])}
   if(st.c2){const km=Math.ceil(org/int('#kk2',1)),b=num('#kt2')*int('#kn2',0)*km;est+=b;rows.push(['Penginapan: '+km+' kamar × '+int('#kn2',0)+' malam × '+rp(num('#kt2')),b])}
   if(st.c3){const c=num('#kt3')*hr*int('#kn3',1);est+=c;rows.push(['Transport lokal: '+int('#kn3',1)+' kendaraan × '+hr+' hari × '+rp(num('#kt3')),c])}}
  st.jn=$('#kj').value;st.tf=tf;st.org=org;st.hr=hr;st.bd=bd;st.t1=num('#kt1');st.n1=int('#kn1',1);st.t2=num('#kt2');st.n2=int('#kn2',0);st.k2=int('#kk2',1);st.t3=num('#kt3');st.n3=int('#kn3',1);
  $('#krn').innerHTML=rows.map(r=>`<tr><td class="t">${esc(r[0])}</td><td class="t" style="text-align:right;white-space:nowrap">${rp(r[1])}</td></tr>`).join('')+(rows.length>1?`<tr><td class="t"><b>Total</b></td><td class="t" style="text-align:right"><b>${rp(est)}</b></td></tr>`:'');
  $('#kpp').textContent=rp(est/org);$('#ktt').textContent=rp(est);
  const el=$('#kdpa'),r=S.dpaCache[y];if(!r){el.innerHTML='';return}const rec=r.find(x=>x.Bidang===bd);
  if(!rec){el.innerHTML='';return}
  if(!rec.Pagu){el.innerHTML=`<div class="dw dw-info mb-4"><span class="ms">info</span><div>Pagu DPA Bidang <b>${esc(bd)}</b> tahun ${esc(y)} belum diisi, sehingga sisa anggaran tidak dapat dibandingkan.</div></div>`;return}
  const K=idxST_(S.kwi);let pend=0;(S.d||[]).forEach(x=>{if(x.Bidang===bd&&String(x.TglST).slice(0,4)===y&&!K.has(x.NoST))pend+=tarifFor(x.JenisPerjalanan||'Luar Kota')*(Number(x.Lama)||0)});
  const sisa=rec.Sisa-pend-est,lvl=sisa<0?'minus':sisa<rec.Pagu*0.1?'tipis':'aman',jd={minus:'⚠ Sisa DPA TIDAK MENCUKUPI untuk perjalanan ini',tipis:'Perhatian: Sisa DPA hampir habis (di bawah 10% Pagu)',aman:'Sisa DPA mencukupi'}[lvl];
  el.innerHTML=`<div class="dw dw-${lvl} mb-4"><span class="ms">${lvl==='aman'?'account_balance_wallet':'warning'}</span><div><b>${jd}</b>
  <div class="dw-g"><span>Sisa DPA Bidang ${esc(bd)} ${esc(y)}</span><b>${rp(rec.Sisa)}</b><small>Pagu ${rp(rec.Pagu)} − Kwitansi terbit ${rp(rec.Jumlah)}</small>
  <span>ST lain belum ada Kwitansi</span><b>${rp(pend)}</b><small>perkiraan, belum masuk realisasi</small>
  <span>Perkiraan sisa setelah perjalanan ini</span><b class="dw-s">${rp(sisa)}</b><small>${(sisa/rec.Pagu*100).toFixed(1).replace('.',',')}% dari Pagu</small></div></div></div>`};
 document.querySelectorAll('.krp').forEach(el=>el.addEventListener('input',()=>{const d=el.value.slice(el.selectionStart||0).replace(/\D/g,'').length;el.value=dot(String(el.value).replace(/\D/g,''));let p=el.value.length,c=0;while(p>0&&c<d){p--;if(/\d/.test(el.value[p]))c++}el.setSelectionRange(p,p);hit()})); // titik pemisah ribuan otomatis saat mengetik
 $('#kj').onchange=()=>{$('#kt').value=dot(tarifFor($('#kj').value));hit()};
 ['#ko','#kn1','#kn2','#kk2','#kn3','#kc1','#kc2','#kc3'].forEach(i=>{$(i).oninput=hit;$(i).onchange=hit});$('#kh').oninput=()=>{if($('#kc2').checked)$('#kn2').value=Math.max(0,int('#kh',1)-1);hit()};if(sup())$('#kb').onchange=hit;
 $('#krs').onclick=()=>{S.kalk=null;kalkV()};$('#kin').onclick=()=>{S.view='input';S.page=1;shell()};
 hit();
 if(!S.dpaCache[y]){try{S.dpaCache[y]=await api('dpaGet',S.t,y)}catch(e){}if($('#kdpa')&&S.view==='kalk')hit()}} // sisa DPA dimuat di belakang layar; hitungan biaya sudah tampil lebih dulu
// ---------- Control Panel > Hak Akses Fitur (Super Admin): centang = tampil, tidak dicentang = disembunyikan dari menu & dashboard peran itu. Bawaan semua tampil. Hanya mengatur tampilan. ----------
const AK_R=['Admin','Kasubag Keuangan','KASI','KABID','SEKRETARIS'],AK_RL={Admin:'Admin Bidang','Kasubag Keuangan':'Kasubag Keuangan',KASI:'KASI',KABID:'KABID',SEKRETARIS:'Sekretaris'};
const AK_G=[['Menu',[['rekap','Rekap & Data SPPD',['Admin']],['riwayat','Riwayat Perjalanan Petugas',['Admin']],['input','Input Surat Tugas & SPPD',['Admin']],['pim','Surat Tugas Pimpinan',['Admin']],['kwi','Cetak Kwitansi',['Admin','Kasubag Keuangan']],['lap','Laporan Perjalanan Dinas',['Admin']],['dpa','DPA Perjalanan Dinas',AK_R],['pencairan','Pengajuan Pencairan',['Admin','Kasubag Keuangan']],['rrpd','Rincian Rencana Penggunaan Dana (RRPD)',['Admin','Kasubag Keuangan']],['bku','Buku Kas Umum (BKU)',['Kasubag Keuangan']]]],
 ['Isi Dashboard',[['btn','Tombol "+ Buat Surat Tugas"',['Admin']],['ping','Pengingat Kelengkapan Dokumen',['Admin']],['stat','Kartu Statistik (Total SPPD, dll.)',AK_R],['dpab','Kotak DPA Perjalanan Dinas',AK_R],['tren','Grafik Tren Bulanan',AK_R],['perb','Grafik Per Bidang',['SEKRETARIS']],['rkp','Rekap Perjalanan Petugas',['Admin','KASI','KABID']]]]];
function aksesV(){if(!sup()){S.view='dash';return shell()}
 let hid=JSON.parse(JSON.stringify(S.akses||{})),cur='Admin';const on=(r,k)=>!(hid[r]||[]).includes(k);
 const tabel=()=>'<tr><th style="text-align:left">Fitur</th>'+AK_R.map(r=>`<th>${AK_RL[r]}</th>`).join('')+'</tr>'+AK_G.map(g=>`<tr><td colspan="6" class="text-xs font-bold" style="color:var(--accent-text);padding-top:14px;letter-spacing:.06em;text-transform:uppercase">${g[0]}</td></tr>`+g[1].map(f=>`<tr><td>${esc(f[1])}</td>`+AK_R.map(r=>f[2].includes(r)?`<td style="text-align:center"><input type="checkbox" data-r="${r}" data-f="${f[0]}" ${on(r,f[0])?'checked':''} style="width:20px;height:20px;accent-color:var(--brand,#06b6d4)" aria-label="${esc(f[1])} untuk ${AK_RL[r]}"></td>`:'<td style="text-align:center;color:var(--text-2)">—</td>').join('')+'</tr>').join('')).join('');
 const pv=()=>{const mi=[['Dashboard & Statistik']].concat(AK_G[0][1].filter(f=>f[2].includes(cur)&&on(cur,f[0])).map(f=>[f[1]])),bl=AK_G[1][1].filter(f=>f[2].includes(cur));
  $('#akPv').innerHTML=`<div class="glass p-3"><small style="color:var(--text-2)">Menu samping — ${AK_RL[cur]}</small>${mi.map(m=>`<div class="py-1">${esc(m[0])}</div>`).join('')}</div><div class="glass p-3"><small style="color:var(--text-2)">Isi dashboard — ${AK_RL[cur]}</small>${bl.map(f=>on(cur,f[0])?`<div class="py-1">${esc(f[1])} <b style="color:var(--green,#22c55e)">tampil</b></div>`:`<div class="py-1" style="opacity:.5;text-decoration:line-through">${esc(f[1])} <small>disembunyikan</small></div>`).join('')}</div>`;
  document.querySelectorAll('[data-akt]').forEach(b=>{b.className=b.dataset.akt===cur?'btn':'btn2'})};
 const gambar=()=>{$('#akTb').innerHTML=tabel();document.querySelectorAll('#akTb input').forEach(i=>i.onchange=()=>{const r=i.dataset.r,f=i.dataset.f;hid[r]=(hid[r]||[]).filter(x=>x!==f);if(!i.checked)hid[r].push(f);if(!hid[r].length)delete hid[r];pv()});pv()};
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Hak Akses Fitur</h1><p class="text-xs mb-3" style="color:var(--text-2)">Centang = fitur tampil. Tidak dicentang = fitur disembunyikan dari menu <b>dan</b> dashboard peran itu. Bawaan semua dicentang. Dashboard dan Control Panel tidak bisa dimatikan, dan Super Admin tidak terpengaruh. Tanda "—" berarti fitur itu memang tidak tersedia untuk peran tersebut.</p>
 <div class="glass p-4 mb-4"><div style="overflow-x:auto"><table class="w-full" id="akTb" style="min-width:640px"></table></div><div class="flex gap-2 flex-wrap mt-4"><button class="btn" id="akSv"><span class="ms">save</span> Simpan Pengaturan</button><button class="btn2" id="akRs">Centang Semua</button></div></div>
 <div class="glass p-4"><b>Pratinjau tampilan peran</b><div class="flex gap-2 flex-wrap my-3">${AK_R.map(r=>`<button class="btn2" data-akt="${r}">${AK_RL[r]}</button>`).join('')}</div><div class="grid gap-3 md:grid-cols-2" id="akPv"></div></div>`;
 gambar();document.querySelectorAll('[data-akt]').forEach(b=>b.onclick=()=>{cur=b.dataset.akt;pv()});
 $('#akRs').onclick=()=>{hid={};gambar()};
 $('#akSv').onclick=async()=>{const done=busy($('#akSv'),'Menyimpan…');try{const r=await run(()=>api('aksesSave',S.t,hid),'Hak akses fitur tersimpan');if(r){S.akses=r.akses||{};hid=JSON.parse(JSON.stringify(S.akses));gambar()}}finally{done()}}}
function cfgR(c){
 const num=(k,l)=>`<div><label for="${k}">${l}</label><input id="${k}" type="number" min="0" max="60" class="inp" value="${c[k]}"></div>`;
 const blok=(p,t)=>`<div class="glass p-5 mb-4"><b>${t}</b><div class="grid gap-3 grid-cols-2 md:grid-cols-5">${num('UKURAN_'+p,'Ukuran huruf (pt)')}${num(p+'_ATAS','Margin atas (mm)')}${num(p+'_BAWAH','Margin bawah (mm)')}${num(p+'_KIRI','Margin kiri (mm)')}${num(p+'_KANAN','Margin kanan (mm)')}</div></div>`;
 const KW=['KWI_KODE_REKENING','KWI_PREFIX','TARIF_LUAR','TARIF_DALAM','TARIF_LUARDAERAH'],txt=(k,l,w)=>`<div class="${w?'md:col-span-2':''}"><label for="${k}">${l}</label><input id="${k}" class="inp" value="${esc(c[k])}"></div>`,
 NUM=['UKURAN_ST','ST_ATAS','ST_BAWAH','ST_KIRI','ST_KANAN','UKURAN_SP','SP_ATAS','SP_BAWAH','SP_KIRI','SP_KANAN','TTD_LEBAR'];
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Pengaturan Cetak PDF</h1><div class="glass p-5 mb-4 grid gap-3 md:grid-cols-2">
 <div><label for="KERTAS">Ukuran kertas (Surat Tugas & SPPD)</label><select id="KERTAS" class="inp">${[['Legal','Legal 8.5 × 14 in (216 × 356 mm)'],['Letter','Letter 8.5 × 11 in (216 × 279 mm)']].map(([v,t])=>`<option value="${v}" ${v==c.KERTAS?'selected':''}>${t}</option>`).join('')}</select></div>
 <div><label for="FONT">Jenis huruf</label><select id="FONT" class="inp">${['Arial Narrow','Archivo Narrow','Arial'].map(f=>`<option ${f==c.FONT?'selected':''}>${f}</option>`).join('')}</select></div></div>
 ${blok('ST','Surat Tugas')}${blok('SP','SPPD')}
 <div class="glass p-5 mb-4"><b>Tanda Tangan Pimpinan &amp; CAP (PNG) — khusus Cetak Surat Tugas</b><p class="text-xs" style="color:var(--text-2)">Gunakan PNG berlatar transparan, maksimal ± 700 KB. Tanda tangan &amp; CAP <b>hanya tampil di Cetak Surat Tugas</b>. SPPD, Kwitansi, Laporan, BKU dan RRPD tetap kosong (ditandatangani &amp; dicap manual).</p>
 <div class="flex flex-wrap gap-4 items-center mt-2"><div id="tp" style="width:180px;height:90px;background:#fff;border-radius:.5rem;display:flex;align-items:center;justify-content:center;color:#777;font-size:12px">${c.TTD?`<img src="${c.TTD}" alt="Tanda tangan" style="max-width:100%;max-height:100%">`:'Belum ada TTD'}</div>
 <div class="flex-1" style="min-width:220px"><input id="tf" type="file" accept="image/png" class="inp" aria-label="File tanda tangan PNG"><div class="flex gap-2 mt-2"><button class="btn" id="tu">Unggah TTD</button><button class="btn-d" id="td">Hapus TTD</button></div></div>
 <div style="width:160px">${num('TTD_LEBAR','Lebar TTD (mm)')}</div></div>
 <div class="flex flex-wrap gap-4 items-center mt-4"><div id="cp" style="width:180px;height:90px;background:#fff;border-radius:.5rem;display:flex;align-items:center;justify-content:center;color:#777;font-size:12px">${c.CAP?`<img src="${c.CAP}" alt="CAP" style="max-width:100%;max-height:100%">`:'Belum ada CAP'}</div>
 <div class="flex-1" style="min-width:220px"><input id="cf" type="file" accept="image/png" class="inp" aria-label="File CAP PNG"><div class="flex gap-2 mt-2"><button class="btn" id="cu">Unggah CAP</button><button class="btn-d" id="cd">Hapus CAP</button></div></div>
 <div style="width:160px"><label for="cz">Ukuran CAP</label><select id="cz" class="inp">${[['1.2','Kecil'],['1.6','Sedang'],['2','Besar']].map(([v,t])=>`<option value="${v}" ${String(c.CAP_UKURAN||'1.6')===v?'selected':''}>${t}</option>`).join('')}</select></div></div>
 <div class="mt-4"><div class="text-xs mb-1" style="color:var(--text-2)">Pratinjau di Cetak Surat Tugas (CAP menimpa sebagian tanda tangan di sebelah kiri):</div><div id="gp" style="width:260px;height:120px;background:#fff;border-radius:.5rem;display:flex;align-items:center;justify-content:center;color:#777;font-size:12px">${c.TTDCAP?`<img src="${c.TTDCAP}" alt="TTD dan CAP" style="max-width:100%;max-height:100%">`:(c.TTD?`<img src="${c.TTD}" alt="TTD" style="max-width:100%;max-height:100%">`:'Belum ada TTD')}</div></div></div>
 <div class="glass p-5 mb-4"><b>Kwitansi</b><div class="grid gap-3 md:grid-cols-2 mt-1">${txt('KWI_KODE_REKENING','Kode Rekening bawaan — dipakai jika bidang belum mengisi (pisahkan dengan spasi)',1)}${txt('KWI_PREFIX','Awalan "Sebagai pembayaran" (diikuti Maksud Perjalanan Dinas)',1)}${txt('TARIF_DALAM','Tarif per hari - Dalam Kota (Rp)')}${txt('TARIF_LUAR','Tarif per hari - Luar Kota (Rp)')}${txt('TARIF_LUARDAERAH','Tarif per hari - Luar Daerah (Rp)')}</div></div>
 <button class="btn" id="sc">Simpan Pengaturan</button>
 <div class="glass p-5 mt-6" style="border:1px solid var(--red)"><b style="color:var(--red)">Zona Berbahaya</b>
 <p class="text-xs mt-1" style="color:var(--text-2)">Mengosongkan seluruh Data SPPD, Kwitansi, Laporan Perjalanan Dinas, Log Aktivitas, Pengajuan Pencairan, dan RRPD (status Generate &amp; Keterangan), lalu mengembalikan nomor Surat Tugas &amp; SPPD mulai dari awal. Data DPA, Data Master Pegawai, dan Manajemen Pengguna tidak terpengaruh. Tindakan ini tidak bisa dibatalkan.</p>
 <button class="btn-d mt-3" id="rd">RESET DATA</button></div>`;
 let ttdU=c.TTD||'',capU=c.CAP||'';
 const gpSet=u=>{$('#gp').innerHTML=u?`<img src="${u}" alt="TTD dan CAP" style="max-width:100%;max-height:100%">`:'Belum ada TTD'};
 const gabung=async()=>{ // susun gambar gabungan TTD + CAP di browser, lalu simpan - dipakai Cetak Surat Tugas
  if(!ttdU||!capU){gpSet(ttdU);return}
  try{const g=await gabungTtdCap(ttdU,capU,+$('#cz').value||1.6);const u=await run(()=>api('saveTtdCap',S.t,g.data,g.skala,$('#cz').value),'Tanda tangan & CAP untuk Surat Tugas tersimpan');if(u){S.cfgCache=null;S.cfgSnap=null;gpSet(u)}}catch(e){toast('Gagal menyusun TTD + CAP: '+(e.message||e),1)}};
 const pngOk=f=>{if(!f){toast('Pilih file PNG terlebih dahulu',1);return false}if(f.type!=='image/png'){toast('File harus berformat PNG',1);return false}if(f.size>700*1024){toast('Ukuran file maksimal 700 KB',1);return false}return true};
 $('#cu').onclick=()=>{const f=$('#cf').files[0];if(!pngOk(f))return;const done=busy($('#cu'),'Mengunggah…');const fr=new FileReader();fr.onload=async()=>{try{const u=await run(()=>api('saveCap',S.t,fr.result),'CAP tersimpan');if(u){S.cfgCache=null;S.cfgSnap=null;capU=u;$('#cp').innerHTML=`<img src="${u}" alt="CAP" style="max-width:100%;max-height:100%">`;await gabung()}}finally{done()}};fr.readAsDataURL(f)};
 $('#cd').onclick=async()=>{if(!await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus CAP?'))return;await run(()=>api('delCap',S.t),'CAP dihapus');S.cfgCache=null;S.cfgSnap=null;cfgV()};
 $('#cz').onchange=gabung;
 $('#tu').onclick=()=>{const f=$('#tf').files[0];if(!f)return toast('Pilih file PNG terlebih dahulu',1);if(f.type!=='image/png')return toast('File harus berformat PNG',1);if(f.size>700*1024)return toast('Ukuran file maksimal 700 KB',1);
  const fr=new FileReader();fr.onload=async()=>{const u=await run(()=>api('saveTtd',S.t,fr.result),'Tanda tangan tersimpan');if(u){S.cfgCache=null;S.cfgSnap=null;ttdU=u;$('#tp').innerHTML=`<img src="${u}" alt="Tanda tangan" style="max-width:100%;max-height:100%">`;await gabung()}};fr.readAsDataURL(f)};
 $('#td').onclick=async()=>{if(!await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus tanda tangan pimpinan?'))return;await run(()=>api('delTtd',S.t),'Tanda tangan dihapus');S.cfgCache=null;S.cfgSnap=null;cfgV()};
 $('#sc').onclick=async()=>{const f={FONT:$('#FONT').value,KERTAS:$('#KERTAS').value};NUM.concat(KW).forEach(k=>f[k]=$('#'+k).value);const ok=await run(async()=>{await api('saveCfg',S.t,f);return true},'Pengaturan disimpan');if(ok)cfgIsi_(f)};
 $('#rd').onclick=resetDataDlg;$('#main').addEventListener('input',()=>{S._cfgDirty=true})}
function resetDataDlg(){const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold" style="color:var(--red)">RESET DATA</h2>
 <p class="text-sm mt-2">Peringatan!! Tindakan ini akan <b>menghapus seluruh Data SPPD, Kwitansi, Laporan Perjalanan Dinas, Log Aktivitas, Pengajuan Pencairan, dan RRPD</b>, serta mengembalikan nomor Surat Tugas &amp; SPPD mulai dari awal. Tindakan ini <b>tidak bisa dibatalkan</b>.</p>
 <label for="rp1" class="block mt-3">Masukkan sandi akun Anda untuk melanjutkan</label><input id="rp1" type="password" class="inp" autocomplete="current-password">
 <p id="rp2" class="text-xs mt-2" style="color:var(--red)"></p>
 <div class="flex gap-2 justify-end mt-4"><button class="btn2" id="rx">Batal</button><button class="btn-d" id="rk">Reset Data Sekarang</button></div></div>`;
 document.body.appendChild(m);$('#rp1').focus();
 $('#rx').onclick=()=>m.remove();
 $('#rk').onclick=async()=>{const pass=$('#rp1').value;if(!pass){$('#rp2').textContent='Sandi wajib diisi.';return}
  const done=busy($('#rk'),'Memproses…');
  try{const ok=await run(()=>api('resetData',S.t,pass));if(ok){m.remove();S.rrpdCache={};S.ajuSnap=null;S.kasSnap=null;toast('Data SPPD, Kwitansi, Laporan, Pengajuan Pencairan, dan RRPD berhasil direset. Nomor Surat Tugas/SPPD dimulai dari awal.');S.view='dash';load()}else if(document.body.contains(m)){$('#rp1').value=''}}finally{done()}}}
restore();
