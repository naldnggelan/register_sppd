// PENGAMAN TOMBOL: (1) ID di dalam jendela dicari di jendela paling atas dulu (dua jendela serupa tidak lagi saling mengambil tombol); (2) tombol yang aksinya masih berjalan (async) tidak bisa diklik lagi sampai selesai - tidak ada klik ganda / jendela dobel
const $=s=>{if(s.charCodeAt(0)===35){const ms=document.querySelectorAll('.modal');for(let i=ms.length-1;i>=0;i--){const e=ms[i].querySelector(s);if(e)return e}}return document.querySelector(s)},esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
(()=>{try{const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'onclick');if(!d||!d.set)return;const st=document.createElement('style');st.textContent='[data-pend="1"]{opacity:.6;cursor:progress;pointer-events:none}';document.head.appendChild(st);Object.defineProperty(HTMLElement.prototype,'onclick',{configurable:true,enumerable:d.enumerable,get:d.get,set(fn){if(typeof fn!=='function')return d.set.call(this,fn);const w=function(ev){if(this.dataset&&this.dataset.pend==='1')return;const r=fn.call(this,ev);if(r&&typeof r.then==='function'&&this.dataset){const el=this;el.dataset.pend='1';const rel=()=>{delete el.dataset.pend},tm=setTimeout(rel,150000);r.then(()=>{clearTimeout(tm);rel()},()=>{clearTimeout(tm);rel()})}return r};d.set.call(this,w)}})}catch(e){}})();
async function apiOnce_(f,a,ms){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);try{const res=await fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:f,args:a}),signal:ctrl.signal});const text=await res.text();try{return JSON.parse(text)}catch(e){return{success:false,net_:true,message:'Server membalas format tidak dikenal (kode '+res.status+').'}}}catch(e){return{success:false,net_:true,abort_:e.name==='AbortError',message:e.name==='AbortError'?'Server terlalu lama merespons.':'Koneksi terputus.'}}finally{clearTimeout(timer)}}
// Pembuatan dokumen (pratinjau/PDF/Word/Excel) memang butuh waktu lebih lama: diberi batas tunggu 2 menit dan TIDAK diulang otomatis
// saat waktu tunggu habis - sebelumnya dipotong di 12-15 detik lalu diulang dari awal sampai 4x, sehingga totalnya jauh lebih lama.
const SLOW_FN=/^(saveST|updST|delST|login|boot|preview|previewST|previewSP|pimPreviewST|pimPreviewSP|pimPreviewSPB|pimXlsx|stXlsx|spXlsx|pimPdfST|pimPdfSP|pdf|pdfST|pdfSP|kwiPreview|kwiPdf|kwiPdfBulan|lapPreview|lapPdf|bkuPreview|bkuPdf|exportDoc|exportRekapXlsx|exportDataRegisterXlsx|exportDpaXlsx|exportBkuXlsx|exportRegisterXlsx|exportRiwayatXlsx|kwiXlsx|arsipkanTahun|rrpdPreview|rrpdPdf|previewSPB|pdfSPB|xlsSPB|lapXlsx|ttdbInfo|rrpdGenerate|backupSekarang|cmsData|cmsExportXlsx|cmsExportCsv)$/;
const RRPD_MENU=['rrpd','request_page','Rincian Rencana Penggunaan Dana (RRPD)'];
// Pembatas permintaan bersamaan ke server (Google membatasi eksekusi serentak; kelebihan permintaan ditolak tanpa balasan -> "Koneksi terputus"). Dokumen berat tidak ikut antre.
let _gasAktif=0;const _gasAntri=[],GAS_MAKS=5;
const gasSlot_=()=>new Promise(ok=>{if(_gasAktif<GAS_MAKS){_gasAktif++;ok()}else _gasAntri.push(ok)});
const gasLepas_=()=>{const n=_gasAntri.shift();if(n)n();else _gasAktif--};
async function diagKoneksi_(){ // setelah semua percobaan gagal: bedakan internet putus vs server Google menolak
 if(navigator.onLine===false)return'Perangkat tidak tersambung ke internet.';
 const ok=await new Promise(res=>{const c=new AbortController(),t=setTimeout(()=>{c.abort();res(false)},8000);fetch(GAS_URL+'?w=1',{mode:'no-cors',cache:'no-store',signal:c.signal}).then(()=>{clearTimeout(t);res(true)},()=>{clearTimeout(t);res(false)})});
 return ok?'Server menolak permintaan ini (internet Anda normal). Tunggu sebentar lalu coba lagi.':'Server Google tidak dapat dijangkau. Periksa internet/VPN/antivirus, lalu coba lagi.'}
const api0_=async(f,...a)=>{const t0=Date.now(),slow=SLOW_FN.test(f);let r;for(let i=0;i<4;i++){if(i)await new Promise(ok=>setTimeout(ok,[0,900,2500,4000][i]));if(!slow)await gasSlot_();try{r=await apiOnce_(f,a,slow?330000:(i<2?12000:15000))}finally{if(!slow)gasLepas_()}if(r.success)break;if(!r.net_&&r.message!=='Gunakan POST untuk semua permintaan.')break;if(slow&&r.abort_)break}if(!r.success&&r.net_&&!r.abort_&&/^Koneksi terputus/.test(r.message||''))r.message=await diagKoneksi_();Perf.add(f,Date.now()-t0,r.ms,r.success);if(!r.success)throw new Error(r.message||'Terjadi kesalahan.');return r.data};
// ---------- TURBO (gas-scale-turbo): pengukur, gabung permintaan identik, batch otomatis, pemanasan ----------
// Perf.table() / Perf.summary() di Console browser: waktu total, waktu kerja server, jaringan.
const Perf={log:[],add(f,tot,srv,ok){this.log.push({aksi:f,total_ms:tot,server_ms:srv??'',jaringan_ms:srv!=null?tot-srv:'',ok});if(this.log.length>200)this.log.shift()},
 table(){console.table(this.log)},summary(){const g={};this.log.forEach(x=>{const o=g[x.aksi]=g[x.aksi]||{n:0,total:0,server:0};o.n++;o.total+=x.total_ms;o.server+=+x.server_ms||0});console.table(Object.keys(g).map(k=>({aksi:k,kali:g[k].n,rata_total_ms:Math.round(g[k].total/g[k].n),rata_server_ms:Math.round(g[k].server/g[k].n)})))}};
const READ_FN=/^(boot|dpaGet|getDpa|pencairanEligible|pengajuanList|pengajuanRincian|rrpdList|waInfo|arsipInfo|logList|pegawaiList|bkuList|getCfg|publicInfo|notifST|backupInfo|bayarList|bayarRincian|bayarPesan|rekList|inslList|inslGet)$/;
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
function kxTutupJendela(){ // setelah Keluar: aplikasi terpasang di laptop menutup jendelanya (kembali ke desktop); tab Chrome biasa tetap di halaman login
 if(!matchMedia('(min-width:1024px)').matches){ // HP: aplikasi terpasang mencoba menutup diri (kembali ke layar depan HP); bila ditolak browser, tetap di halaman login
  if(['standalone','minimal-ui','fullscreen'].some(m=>matchMedia('(display-mode: '+m+')').matches)){try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}setTimeout(()=>{try{window.close()}catch(e){}},250)}
  return}
 if(!['standalone','window-controls-overlay','minimal-ui','fullscreen'].some(m=>matchMedia('(display-mode: '+m+')').matches))return;
 try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}
 setTimeout(()=>{try{window.close()}catch(e){}},250)}
function kxTidur(m,pamit){ // robot di kotak Keluar (laptop): tertidur, dan saat Keluar ditekan berpamitan "Sampai jumpa!"
 const r=m.querySelector('.kx-rob'),k=m.querySelector('.kx');if(!r||!k)return;
 if(!pamit){const e=r.querySelector('.mata');if(e)e.animate([{transform:'scaleY(1)'},{transform:'scaleY(.12)'}],{duration:600,fill:'forwards'});
  const s=r.querySelector('path[d^="M51 66"]');if(s&&s.animate)try{s.animate([{d:"path('M51 66q9 8 18 0')"},{d:"path('M53 68q7 3 14 0')"}],{duration:600,fill:'forwards'})}catch(e){}}
 else{const b=document.createElement('div');b.className='kx-bl';b.textContent='Sampai jumpa! \u{1F634}';k.appendChild(b);
  b.animate([{opacity:0,transform:'translateY(6px) scale(.8)'},{opacity:1,transform:'none',offset:.2},{opacity:1,offset:.85},{opacity:1}],{duration:1500,fill:'forwards'})}
 for(let i=0;i<3;i++){const z=document.createElement('div');z.className='kx-z';z.textContent='z';z.style.cssText='left:'+(62+i*14)+'%;top:'+(pamit?'26':'30')+'%;font-size:'+(14+i*5)+'px';k.appendChild(z);
  z.animate([{opacity:0,transform:'translate(0,0)'},{opacity:1,offset:.3},{opacity:0,transform:'translate(14px,-40px)'}],{duration:1600,delay:i*(pamit?250:450),iterations:pamit?1:2}).onfinish=()=>z.remove()}}
function keluarTanya(){ // pesan konfirmasi Keluar: gembok menutup, lalu layar perpisahan "Anda telah keluar" (keluar otomatis karena sesi berakhir tetap tanpa pesan)
 if(document.querySelector('.kxm'))return;
 const m=document.createElement('div');m.className='modal kxm';
 const rob=matchMedia('(min-width:1024px)').matches&&typeof ROBOT_LOGIN_SVG==='string'; // laptop saja: robot menggantikan ikon gembok
 m.innerHTML=`<div class="glass2 kx p-5" style="max-width:380px;width:100%;text-align:center">${rob?'<div class="kx-rob">'+ROBOT_LOGIN_SVG+'</div>':'<svg class="kxic" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="kxshk"><path d="M8 11V7a4 4 0 0 1 8 0v4"/></g><rect x="5" y="11" width="14" height="10" rx="2"/></svg>'}<b class="text-lg" style="display:block;margin-top:.5rem">Keluar dari aplikasi?</b><div class="flex justify-center gap-2 mt-4"><button class="btn2" id="kxNo">Batal</button><button class="btn-d" id="kxYes">Keluar</button></div></div>`;
 document.body.appendChild(m);
 if(rob&&!matchMedia('(prefers-reduced-motion:reduce)').matches)setTimeout(()=>kxTidur(m,false),350);
 const tutup=()=>m.remove();
 m.querySelector('#kxNo').onclick=tutup;m.onclick=e=>{if(e.target===m)tutup()};
 const jalan=()=>{tutup();
  const b=document.createElement('div');b.className='kxn';b.setAttribute('role','status');
  // animasi keluar: papan neon SPPD (sama dengan halaman login) padam, sakelar turun, lalu "Anda telah keluar"
  b.innerHTML=lampuHtml().replace(/<p class="lmp-hint"[^>]*>[^<]*<\/p>/,'').replace(/ id="lmp(Svg|Tap)"/g,'').replace(/ tabindex="0" role="button" aria-pressed="false" aria-label="[^"]*"/,'').replace(/(<rect x="121" y="306"[\s\S]*?<line x1="124"[^>]*\/>)/,'<g class="kxn-lv">$1</g>')+'<div class="kxn-t"><span>Sampai jumpa, <b>'+esc(S.nama||'')+'</b></span><small>'+esc(S.role==='Admin'&&S.bidang?'Admin Bidang '+S.bidang:(S.role||'Pengguna')+(S.bidang?' '+S.bidang:''))+' telah keluar dari aplikasi</small></div>';
  document.body.appendChild(b);logout();
  setTimeout(()=>{b.classList.add('out');setTimeout(()=>{b.remove();kxTutupJendela()},450)},3300)};
 m.querySelector('#kxYes').onclick=()=>{
  if(!rob||matchMedia('(prefers-reduced-motion:reduce)').matches){jalan();return}
  m.querySelectorAll('button').forEach(x=>x.disabled=true);m.onclick=null;kxTidur(m,true);setTimeout(jalan,1500)}}
async function logout(){const t=S.t;clearInterval(window._pv);store.del('sppd_t');store.del('sppd_v');store.del('sppd_boot');charts.forEach(c=>c.destroy());charts=[];document.querySelectorAll('.modal').forEach(m=>m.remove());S=S0();window._lampOn=false;loginView();if(t)api('logout',t).catch(()=>{})}
const izin=k=>{if(S.role==='Super Admin')return true;const h=(S.akses||{})[S.role];return!(Array.isArray(h)&&h.includes(k))}, // Hak Akses Fitur: false = fitur disembunyikan Super Admin untuk peran ini (bawaan: semua tampil)
 BIDX=()=>sup()?BID:[S.bidang],adm=()=>S.role==='Admin'||S.role==='Super Admin',sup=()=>S.role==='Super Admin',dpaRO=()=>['Kasubag Keuangan','Bendahara','KABID','KASI','SEKRETARIS'].includes(S.role); // Kasubag Keuangan: DPA hanya bisa dilihat, tidak bisa diubah
const dl=(u,n)=>{const A=document.createElement('a');A.href=u;A.download=n;document.body.appendChild(A);A.click();A.remove()};
const ava=(u,n,s)=>u?`<img src="${esc(u)}" alt="Foto ${esc(n)}" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover">`:`<span style="width:${s}px;height:${s}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--primary);color:#fff;font-weight:700">${esc((n||'?')[0])}</span>`;
function setTheme(t,save){document.documentElement.dataset.theme=t;const i=$('#thi');if(i)i.textContent=t==='dark'?'light_mode':'dark_mode';if(save)try{localStorage.setItem('theme',t)}catch(e){}}
let _t0;try{_t0=localStorage.getItem('theme')}catch(e){}
setTheme(_t0||'dark');
// Font & ukuran teks (Control Panel > Warna Tampilan): berlaku untuk semua pengguna. font '' = Plus Jakarta Sans bawaan; ukuran '' = Normal. Ukuran memakai zoom halaman (seluruh tampilan ikut membesar/mengecil).
const FONT_TEMA=[['','Plus Jakarta Sans (bawaan)',''],['inter','Inter',"'Inter',sans-serif"],['poppins','Poppins',"'Poppins',sans-serif"],['roboto','Roboto',"'Roboto',sans-serif"],['sistem','Font sistem (Segoe UI)',"'Segoe UI',system-ui,Arial,sans-serif"],['georgia','Georgia (berkaki)','Georgia,serif']],FONT_UKURAN=[['90','Kecil'],['','Normal'],['112','Besar'],['125','Sangat Besar']];
function fontPasang_(f,u){const d=FONT_TEMA.find(x=>x[0]&&x[0]===f);let st=document.getElementById('fontTema');
 if(!d){if(st)st.remove()}else{if(['inter','poppins','roboto'].includes(f)&&!document.getElementById('fontTemaLink')){const l=document.createElement('link');l.id='fontTemaLink';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&family=Roboto:wght@400;500;700&display=swap';document.head.appendChild(l)}
  if(!st){st=document.createElement('style');st.id='fontTema';document.head.appendChild(st)}st.textContent='*:not(.ms){font-family:'+d[2]+'!important}'}
 const z=['90','112','125'].includes(String(u))?Number(u)/100:1;document.documentElement.style.zoom=z===1?'':String(z)}
// ---------- Tema Natal (Control Panel > Warna Tampilan): 5 pilihan; warna, salju & hiasan; berlaku untuk semua pengguna ----------
const NATAL=[['1','Natal Klasik','Merah–hijau, lampu garland berkedip, topi Santa di logo','#dc2626','#15803d','#f59e0b',{jumlah:.9,kecepatan:1,ukuran:1,w:'#ffffff'}],
['2','Malam Bersalju','Biru es, bulan purnama, siluet cemara, salju lebat','#38bdf8','#1d4ed8','#e0f2fe',{jumlah:1.6,kecepatan:1.1,ukuran:1.2,w:'#ffffff'}],
['3','Emas Mewah','Merah marun & emas, lampu emas, bintang berkelip','#b91c1c','#7f1d1d','#fbbf24',{jumlah:.7,kecepatan:.8,ukuran:1.1,w:'#fcd34d'}],
['4','Hijau Cemara','Hijau pinus, lampu garland, pohon Natal berlampu di sidebar','#16a34a','#14532d','#ef4444',{jumlah:.6,kecepatan:.8,ukuran:.9,w:'#ffffff'}],
['5','Aurora Kutub','Cahaya aurora hijau–ungu bergerak, bintang berkelip','#2dd4bf','#7c3aed','#34d399',{jumlah:.8,kecepatan:.7,ukuran:.9,w:'#e0f2fe'}],
['6','Natal & Tahun Baru','Rangkaian cemara, pita merah, bola emas, holly di logo, kilau emas','#1f8a4f','#0e4a2e','#d9a93a',{jumlah:.8,kecepatan:.9,ukuran:1,w:'#ffffff'}]];
const ntMix_=(h,t,w)=>{const f=x=>parseInt(h.slice(x,x+2),16),g=x=>Math.round(f(x)+((w?255:0)-f(x))*t).toString(16).padStart(2,'0');return'#'+g(1)+g(3)+g(5)};
const ntDefs_=(pre,cols)=>'<defs>'+cols.map((c,i)=>`<radialGradient id="${pre}g${i}"><stop offset="0" stop-color="${ntMix_(c,.35,1)}" stop-opacity=".95"/><stop offset=".35" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><radialGradient id="${pre}b${i}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${ntMix_(c,.7,1)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${ntMix_(c,.45,0)}"/></radialGradient>`).join('')+'</defs>';
// lampu pir realistis: halo cahaya, kaca bergradasi dengan pantulan, tutup logam
const ntBulb_=(pre,i,ci,x,y,rot,s,d,dur)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${s})"><circle class="nt-glow" style="animation-duration:${dur}s;animation-delay:${d}s" cx="0" cy="11" r="26" fill="url(#${pre}g${ci})"/><rect x="-3.2" y="-6" width="6.4" height="7.5" rx="1" fill="#34343a"/><path d="M-3.2 -3.6H3.2M-3.2 -1.2H3.2" stroke="#6b6b75" stroke-width=".7"/><path class="nt-glass" style="animation-duration:${dur}s;animation-delay:${d}s" d="M-3.6 1.4C-9.5 8-8.6 17-.1 21C8.5 17 9.4 8 3.6 1.4Z" fill="url(#${pre}b${ci})"/><ellipse cx="-3.1" cy="9" rx="1.5" ry="3.8" fill="#fff" opacity=".65" transform="rotate(12 -3.1 9)"/><circle cx="2.6" cy="15.2" r="1" fill="#fff" opacity=".35"/></g>`;
const ntBall_=(pre,ci,x,y,r,d)=>`<g><circle class="nt-glow" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r*3.2}" fill="url(#${pre}g${ci})"/><circle class="nt-glass" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="url(#${pre}b${ci})"/><ellipse cx="${x-r*.35}" cy="${y-r*.4}" rx="${r*.3}" ry="${r*.2}" fill="#fff" opacity=".7"/></g>`;
const ntW_=()=>Math.min(innerWidth,document.documentElement.clientWidth||innerWidth);
function ntGarland_(W,cols){ // garland berupa ubin yang diulang ke samping (repeat-x): otomatis penuh sampai pojok di lebar/zoom berapa pun
 const vw=ntW_(),hp=vw<640,pre='ntl'+Math.floor(Math.random()*1e6)+'_',ang=3,sw=hp?100:260,TW=ang*sw,H=hp?46:84,SK=hp?.62:.85;let wire='',bl='',k=0;
 for(let a=0;a<ang;a++){const x0=a*sw,x1=x0+sw,cy=2+Math.min(hp?7:15,sw*.06)*1.9,y0=-2,y1=-2;wire+=`M${x0.toFixed(1)} ${y0}Q${(x0+sw/2).toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1}`;
  const n=hp?Math.max(1,Math.round(sw/38)):Math.max(4,Math.round(sw/42));for(let j=0;j<n;j++){const t=(j+.5)/n,u=1-t,x=u*u*x0+2*u*t*(x0+sw/2)+t*t*x1,y=u*u*y0+2*u*t*cy+t*t*y1,dx=2*u*(sw/2)+2*t*(sw/2),dy=2*u*(cy-y0)+2*t*(y1-cy),ang2=Math.atan2(dy,dx)*180/Math.PI;
   bl+=ntBulb_(pre,k,k%cols.length,x,y,Math.max(-14,Math.min(14,ang2*.5))+((k*7)%5-2),SK,((k*37)%13)/10,2.2+((k*17)%12)/10);k++}}
 const css='<style>.nt-glow{transform-box:fill-box;transform-origin:center;animation:g 3s infinite ease-in-out}@keyframes g{0%,100%{opacity:1;transform:scale(1)}45%{opacity:.5;transform:scale(.82)}70%{opacity:.85;transform:scale(1.06)}}.nt-glass{animation:b 3s infinite ease-in-out}@keyframes b{0%,100%{filter:brightness(1.15) saturate(1.1)}45%{filter:brightness(.78) saturate(.9)}}</style>';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${H}" viewBox="0 0 ${TW} ${H}">${css}${ntDefs_(pre,cols)}<path d="${wire}" fill="none" stroke="#0e0e10" stroke-width="2.4" stroke-linecap="round"/><path d="${wire}" fill="none" stroke="#3a3a40" stroke-width=".7" transform="translate(0 -.8)"/>${bl}</svg>`;
 return`<div class="nt-lamp" data-c="${cols.join(',')}" style="height:${H}px;background:url(&quot;data:image/svg+xml,${encodeURIComponent(svg)}&quot;) repeat-x 0 0/${TW}px ${H}px"></div>`}
const ntStars_=(n,c)=>{let h='';for(let i=0;i<n;i++)h+=`<i class="nt-star" style="left:${(i*37.7)%100}%;top:${(i*53.3)%48}%;font-size:${8+(i*7)%10}px;color:${c};animation-delay:${(i%6)*.4}s">✦</i>`;return h};
// ---------- Tema Natal 6: Natal & Tahun Baru (rangkaian cemara + pita merah + bola emas, holly di logo, kilau emas) ----------
let _ntCemUri=null;
function ntCem_(){if(_ntCemUri)return _ntCemUri;
 let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,TW=800,Y=x=>44+Math.sin(x/TW*Math.PI*4)*12+Math.sin(x/TW*Math.PI*26)*2.2,gr=['#0f5b34','#17703f','#1f8a4f','#2a9d5c','#0c4a2a','#3aa86a','#7fbf8a'],P={};
 let w='M0 '+Y(0).toFixed(1);for(let x=8;x<=TW;x+=8)w+='L'+x+' '+Y(x).toFixed(1);
 for(let i=0;i<1150;i++){const x=rn()*TW,y=Y(x)+(rn()-.5)*22,a=rn()*6.2832,l=9+rn()*16,c=Math.floor(rn()*gr.length),t=rn()<.5?1.7:2.6,dx=(Math.cos(a)*l).toFixed(1),dy=(Math.sin(a)*l).toFixed(1),k=c+'_'+t,s=xx=>{(P[k]=P[k]||[]).push('M'+xx.toFixed(1)+' '+y.toFixed(1)+'l'+dx+' '+dy)};s(x);if(x<30)s(x+TW);if(x>TW-30)s(x-TW)} // jarum yang dekat tepi digambar juga di sisi seberang supaya ubin menyambung mulus
 let h='<path d="'+w+'" stroke="#0b3f24" fill="none" stroke-width="16" stroke-linecap="round"/>';
 Object.keys(P).forEach(k=>{const [c,t]=k.split('_');h+='<path d="'+P[k].join('')+'" stroke="'+gr[+c]+'" stroke-width="'+t+'" stroke-linecap="round" fill="none"/>'});
 for(let i=0;i<24;i++){const x=rn()*TW,y=Y(x)+(rn()-.5)*14,r=(3+rn()*2.4).toFixed(1);[0,TW,-TW].forEach(o=>{if(x+o>-8&&x+o<TW+8)h+='<circle cx="'+(x+o).toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="#cfe3b9" opacity=".75"/>'})}
 [40,355,760].forEach(x=>{const y=Y(x)+8;h+='<circle cx="'+x+'" cy="'+(y+4).toFixed(1)+'" r="7" fill="#d9a93a"/><circle cx="'+(x-2)+'" cy="'+(y+2).toFixed(1)+'" r="2.4" fill="#fff3b8" opacity=".9"/><rect x="'+(x-2)+'" y="'+(y-4).toFixed(1)+'" width="4" height="4" fill="#8c6a1a"/>'});
 [150,560].forEach(x=>{const y=Y(x)+2,c='#c8242b',c2='#8f161c',p=(d,f)=>'<path d="'+d+'" fill="'+f+'" stroke="#6e1015" stroke-width=".8"/>';
  h+=p(`M${x-3} ${y+6}L${x-16} ${y+34}L${x-8} ${y+30}L${x-4} ${y+38}L${x+1} ${y+8}Z`,c2)+p(`M${x+3} ${y+6}L${x+16} ${y+34}L${x+8} ${y+30}L${x+4} ${y+38}L${x-1} ${y+8}Z`,c2)
   +p(`M${x} ${y}C${x-14} ${y-24} ${x-36} ${y-10} ${x-30} ${y+4}C${x-26} ${y+14} ${x-10} ${y+8} ${x} ${y}Z`,c)+p(`M${x} ${y}C${x+14} ${y-24} ${x+36} ${y-10} ${x+30} ${y+4}C${x+26} ${y+14} ${x+10} ${y+8} ${x} ${y}Z`,c)
   +`<path d="M${x-4} ${y-1}C${x-14} ${y-12} ${x-24} ${y-6} ${x-22} ${y+1}" stroke="#e8656a" stroke-width="1.6" fill="none"/><path d="M${x+4} ${y-1}C${x+14} ${y-12} ${x+24} ${y-6} ${x+22} ${y+1}" stroke="#e8656a" stroke-width="1.6" fill="none"/><ellipse cx="${x}" cy="${y+1}" rx="7" ry="8" fill="${c}" stroke="#6e1015" stroke-width=".8"/><ellipse cx="${x-1.5}" cy="${y-1}" rx="2.4" ry="3" fill="#ef7e83" opacity=".8"/>`});
 return _ntCemUri='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="104" viewBox="0 0 800 104">'+h+'</svg>')}
const NT_HOLLY_=(()=>{const d='M0 0C6 -4 8 -8 14 -8C16 -12 20 -10 22 -14C26 -12 30 -14 34 -10C38 -10 40 -6 46 -4C40 -2 40 2 38 4C34 4 32 8 28 8C24 12 20 8 18 10C14 10 10 8 8 6C4 4 2 2 0 0Z';let s='';[[52,26,-150,.95],[54,30,-100,.95],[56,34,-40,.9],[50,40,10,.8],[58,30,-190,.8]].forEach(l=>{s+=`<g transform="translate(${l[0]} ${l[1]}) rotate(${l[2]}) scale(${l[3]})"><path d="${d}" fill="#1c7a45" stroke="#0b4226" stroke-width="1.2"/><path d="M2 0L40 -3" stroke="#7fd09c" stroke-width="1" fill="none"/></g>`});
 [[48,38],[58,43],[53,50]].forEach(q=>{s+=`<circle cx="${q[0]}" cy="${q[1]}" r="6.5" fill="#d0222a" stroke="#7a0f15"/><circle cx="${q[0]-2}" cy="${q[1]-2}" r="1.8" fill="#ff9aa0"/>`});return s})();
// lampu pir kelap-kelip di atas rangkaian cemara (tema 6): digambar sebagai SVG biasa (bukan gambar latar) supaya mode hemat HP (.hp-mati) dan "kurangi gerakan" ikut mematikan animasinya; dibangun ulang saat lebar layar berubah
function ntLampu_(){const W=ntW_(),hp=W<640,s=hp?.55:.85,TW=800,sc=hp?.55:.8,cols=['#ef4444','#fbbf24','#3b82f6','#f472b6','#22c55e'],pre='nlp'+Math.floor(Math.random()*1e6)+'_',Y=x=>44+Math.sin(x/TW*Math.PI*4)*12+Math.sin(x/TW*Math.PI*26)*2.2;let b='',k=0;
 for(let t=0;t*TW*s<W+60;t++)for(let j=0;j<12;j++){const xt=22+j*66;if([150,560].some(q=>Math.abs(xt-q)<36)||[40,355,760].some(q=>Math.abs(xt-q)<16))continue;
  const x=(t*TW+xt)*s,y=(Y(xt)+3)*s-2;b+=ntBulb_(pre,k,k%cols.length,x,y,((k*7)%9)-4,sc,(((k*37)%13)/10).toFixed(1),(1.1+((k*17)%13)/10).toFixed(1));k++}
 return`<svg class="nt-lmp" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(104*s)}">${ntDefs_(pre,cols)}${b}</svg>`}
addEventListener('resize',()=>{clearTimeout(window._ntRs2);window._ntRs2=setTimeout(()=>{const g=document.querySelector('#natal .nt-lmp');if(g)g.outerHTML=ntLampu_()},250)});
const NT_SCENE_="<svg class=\"nt-dom nt-scene\" viewBox=\"0 0 260 170\" aria-hidden=\"true\"><defs><radialGradient id=\"nsG\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#ffe9a0\" stop-opacity=\".9\"/><stop offset=\"1\" stop-color=\"#ffe9a0\" stop-opacity=\"0\"/></radialGradient><linearGradient id=\"nsT\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1f7a4a\"/><stop offset=\"1\" stop-color=\"#0f4f2f\"/></linearGradient><linearGradient id=\"nsB\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1c6b45\"/><stop offset=\"1\" stop-color=\"#0d3f28\"/></linearGradient></defs><circle class=\"sg\" cx=\"170\" cy=\"62\" r=\"60\" fill=\"url(#nsG)\"/><path d=\"M0 150Q60 138 130 146T260 142V170H0Z\" fill=\"#e8f0f3\"/><path d=\"M0 158Q70 148 140 156T260 152V170H0Z\" fill=\"#fff\"/><rect x=\"162\" y=\"138\" width=\"16\" height=\"12\" rx=\"2\" fill=\"#6b3f1d\"/><path d=\"M170 92L222 142Q170 149 118 142Z\" fill=\"url(#nsT)\" stroke=\"#0a3822\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><path d=\"M170 62L210 110Q170 117 130 110Z\" fill=\"url(#nsT)\" stroke=\"#0a3822\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><path d=\"M170 32L195 80Q170 87 145 80Z\" fill=\"url(#nsT)\" stroke=\"#0a3822\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><path d=\"M170 92L191.8 113.0Q182.0 108.8 174.4 114.0Q165.6 109.2 158.0 113.0L148.2 113.0Z\" fill=\"#f4fbfd\" opacity=\".95\"/><path d=\"M170 62L186.8 82.2Q179.2 78.1 173.4 83.2Q166.6 78.5 160.8 82.2L153.2 82.2Z\" fill=\"#f4fbfd\" opacity=\".95\"/><path d=\"M170 32L180.5 52.2Q175.8 48.1 172.1 53.2Q167.9 48.5 164.2 52.2L159.5 52.2Z\" fill=\"#f4fbfd\" opacity=\".95\"/><path d=\"M148 82Q170 96 192 82\" fill=\"none\" stroke=\"#e7c766\" stroke-width=\"1.1\"/><path d=\"M134 112Q170 128 206 112\" fill=\"none\" stroke=\"#e7c766\" stroke-width=\"1.1\"/><path d=\"M122 140Q170 154 218 140\" fill=\"none\" stroke=\"#e7c766\" stroke-width=\"1.1\"/><circle class=\"sl\" style=\"animation-delay:0.00s;animation-duration:1.20s\" cx=\"153.3\" cy=\"87.0\" r=\"2.6\" fill=\"#ef4444\"/><circle cx=\"152.6\" cy=\"86.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.37s;animation-duration:1.55s\" cx=\"162.1\" cy=\"90.1\" r=\"2.6\" fill=\"#fbbf24\"/><circle cx=\"161.4\" cy=\"89.4\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.74s;animation-duration:1.90s\" cx=\"170.0\" cy=\"91.0\" r=\"2.6\" fill=\"#60a5fa\"/><circle cx=\"169.3\" cy=\"90.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.11s;animation-duration:2.25s\" cx=\"177.9\" cy=\"90.1\" r=\"2.6\" fill=\"#f472b6\"/><circle cx=\"177.2\" cy=\"89.4\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.48s;animation-duration:1.20s\" cx=\"186.7\" cy=\"87.0\" r=\"2.6\" fill=\"#34d399\"/><circle cx=\"186.0\" cy=\"86.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.85s;animation-duration:1.55s\" cx=\"142.6\" cy=\"117.4\" r=\"2.6\" fill=\"#ef4444\"/><circle cx=\"141.9\" cy=\"116.7\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.12s;animation-duration:1.90s\" cx=\"157.0\" cy=\"121.0\" r=\"2.6\" fill=\"#fbbf24\"/><circle cx=\"156.3\" cy=\"120.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.49s;animation-duration:2.25s\" cx=\"170.0\" cy=\"122.0\" r=\"2.6\" fill=\"#60a5fa\"/><circle cx=\"169.3\" cy=\"121.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.86s;animation-duration:1.20s\" cx=\"183.0\" cy=\"121.0\" r=\"2.6\" fill=\"#f472b6\"/><circle cx=\"182.3\" cy=\"120.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.23s;animation-duration:1.55s\" cx=\"197.4\" cy=\"117.4\" r=\"2.6\" fill=\"#34d399\"/><circle cx=\"196.7\" cy=\"116.7\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.60s;animation-duration:1.90s\" cx=\"133.5\" cy=\"145.0\" r=\"2.6\" fill=\"#ef4444\"/><circle cx=\"132.8\" cy=\"144.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:1.97s;animation-duration:2.25s\" cx=\"152.7\" cy=\"148.1\" r=\"2.6\" fill=\"#fbbf24\"/><circle cx=\"152.0\" cy=\"147.4\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.24s;animation-duration:1.20s\" cx=\"170.0\" cy=\"149.0\" r=\"2.6\" fill=\"#60a5fa\"/><circle cx=\"169.3\" cy=\"148.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.61s;animation-duration:1.55s\" cx=\"187.3\" cy=\"148.1\" r=\"2.6\" fill=\"#f472b6\"/><circle cx=\"186.6\" cy=\"147.4\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle class=\"sl\" style=\"animation-delay:0.98s;animation-duration:1.90s\" cx=\"206.5\" cy=\"145.0\" r=\"2.6\" fill=\"#34d399\"/><circle cx=\"205.8\" cy=\"144.3\" r=\".8\" fill=\"#fff\" opacity=\".8\"/><circle cx=\"160\" cy=\"58\" r=\"4.2\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"158.6\" cy=\"56.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"181\" cy=\"70\" r=\"4.2\" fill=\"#d9a93a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"179.6\" cy=\"68.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"152\" cy=\"100\" r=\"4.2\" fill=\"#d9a93a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"150.6\" cy=\"98.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"191\" cy=\"104\" r=\"4.2\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"189.6\" cy=\"102.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"168\" cy=\"118\" r=\"4.2\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"166.6\" cy=\"116.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"140\" cy=\"128\" r=\"4.2\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"138.6\" cy=\"126.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"205\" cy=\"128\" r=\"4.2\" fill=\"#d9a93a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"203.6\" cy=\"126.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"170\" cy=\"44\" r=\"4.2\" fill=\"#d9a93a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><circle cx=\"168.6\" cy=\"42.5\" r=\"1.2\" fill=\"#fff\" opacity=\".75\"/><polygon points=\"170.0,11.0 172.8,18.1 180.5,18.6 174.6,23.5 176.5,30.9 170.0,26.8 163.5,30.9 165.4,23.5 159.5,18.6 167.2,18.1\" fill=\"#f4c542\" stroke=\"#b9801c\" stroke-width=\"1\" stroke-linejoin=\"round\"/><polygon points=\"170.0,11.0 172.8,18.1 180.5,18.6 174.6,23.5 176.5,30.9 170.0,26.8 163.5,30.9 165.4,23.5 159.5,18.6 167.2,18.1\" fill=\"url(#nsG)\" opacity=\".5\"/><rect x=\"72\" y=\"128\" width=\"24\" height=\"22\" rx=\"1.5\" fill=\"#14633b\" stroke=\"rgba(0,0,0,.28)\" stroke-width=\".8\"/><rect x=\"81.5\" y=\"128\" width=\"5\" height=\"22\" fill=\"#e7b94a\"/><rect x=\"72\" y=\"134.16\" width=\"24\" height=\"4\" fill=\"#e7b94a\" opacity=\".0\"/><path d=\"M84.0 128 C75.0 118 72.0 126 84.0 128Z M84.0 128 C93.0 118 96.0 126 84.0 128Z\" fill=\"#e7b94a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><rect x=\"98\" y=\"118\" width=\"30\" height=\"32\" rx=\"1.5\" fill=\"#d8a93f\" stroke=\"rgba(0,0,0,.28)\" stroke-width=\".8\"/><rect x=\"110.5\" y=\"118\" width=\"5\" height=\"32\" fill=\"#c8242b\"/><rect x=\"98\" y=\"126.96000000000001\" width=\"30\" height=\"4\" fill=\"#c8242b\" opacity=\".0\"/><path d=\"M113.0 118 C104.0 108 101.0 116 113.0 118Z M113.0 118 C122.0 108 125.0 116 113.0 118Z\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><rect x=\"226\" y=\"134\" width=\"20\" height=\"16\" rx=\"1.5\" fill=\"#c8242b\" stroke=\"rgba(0,0,0,.28)\" stroke-width=\".8\"/><rect x=\"233.5\" y=\"134\" width=\"5\" height=\"16\" fill=\"#f1c95a\"/><rect x=\"226\" y=\"138.48\" width=\"20\" height=\"4\" fill=\"#f1c95a\" opacity=\".0\"/><path d=\"M236.0 134 C227.0 124 224.0 132 236.0 134Z M236.0 134 C245.0 124 248.0 132 236.0 134Z\" fill=\"#f1c95a\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/><g transform=\"rotate(-6 46 90)\"><rect x=\"43\" y=\"86\" width=\"6\" height=\"64\" fill=\"#7a4a22\"/><rect x=\"12\" y=\"66\" width=\"68\" height=\"30\" rx=\"5\" fill=\"#0f4f2f\" stroke=\"#d9a93a\" stroke-width=\"2.4\"/><rect x=\"16\" y=\"70\" width=\"60\" height=\"22\" rx=\"3\" fill=\"none\" stroke=\"#d9a93a\" stroke-width=\".8\" opacity=\".8\"/><text x=\"46\" y=\"88.5\" text-anchor=\"middle\" font-family=\"Georgia,'Times New Roman',serif\" font-weight=\"700\" font-size=\"17\" fill=\"#f1c95a\" letter-spacing=\"1.2\">2027</text><path d=\"M10 66Q18 58 28 63Q36 56 48 62Q60 56 70 62Q78 60 82 66Q70 68 60 66Q48 70 36 66Q22 70 10 66Z\" fill=\"#fff\"/></g><path class=\"sl\" style=\"animation-delay:0s;animation-duration:2s\" d=\"M110 35L111.4 38.6L115 40L111.4 41.4L110 45L108.6 41.4L105 40L108.6 38.6Z\" fill=\"#f4d77a\"/><path class=\"sl\" style=\"animation-delay:0.8s;animation-duration:2s\" d=\"M236 55L237.4 58.6L241 60L237.4 61.4L236 65L234.6 61.4L231 60L234.6 58.6Z\" fill=\"#f4d77a\"/><path class=\"sl\" style=\"animation-delay:1.4s;animation-duration:2s\" d=\"M30 35L31.4 38.6L35 40L31.4 41.4L30 45L28.6 41.4L25 40L28.6 38.6Z\" fill=\"#f4d77a\"/><path class=\"sl\" style=\"animation-delay:0.4s;animation-duration:2s\" d=\"M224 95L225.4 98.6L229 100L225.4 101.4L224 105L222.6 101.4L219 100L222.6 98.6Z\" fill=\"#f4d77a\"/></svg>";
function natalHtml_(id){switch(id){
 case '1':return ntGarland_(ntW_(),['#ef4444','#fbbf24','#22c55e','#3b82f6']);
 case '2':return '<div class="nt-moon"></div>'+ntStars_(26,'#fff')+'<svg class="nt-pine" viewBox="0 0 1000 110" preserveAspectRatio="none"><path d="M0 110V86Q60 84 100 70L130 20L160 70Q200 84 260 80L300 46L330 80Q400 88 460 78L500 12L540 78Q620 88 680 80L720 40L760 80Q840 88 900 74L940 30L980 74L1000 80V110Z" fill="#0b1226"/><path d="M0 110V98Q250 84 500 100T1000 94V110Z" fill="#f1f5f9"/></svg>';
 case '3':return ntGarland_(ntW_(),['#fbbf24','#fde68a','#f59e0b','#fff3c4'])+ntStars_(30,'#fcd34d');
 case '4':return ntGarland_(ntW_(),['#ef4444','#fbbf24','#22c55e']);
 case '6':return '<div class="nt-cem" style="background-image:url(&quot;'+ntCem_()+'&quot;)"></div>'+ntLampu_()+ntStars_(16,'#f4d77a');
 case '5':return '<div class="nt-aur"><i style="left:0;background:linear-gradient(#2dd4bf,transparent)"></i><i style="left:30%;background:linear-gradient(#34d399,transparent);animation-delay:-3s"></i><i style="left:58%;background:linear-gradient(#a78bfa,transparent);animation-delay:-6s"></i></div>'+ntStars_(40,'#fff')}return''}
addEventListener('resize',()=>{clearTimeout(window._ntRs);window._ntRs=setTimeout(()=>{const g=document.querySelector('#natal .nt-lamp');if(g)g.outerHTML=ntGarland_(ntW_(),g.dataset.c.split(','))},250)});
function natalPasang_(id){const d=document.documentElement,old=document.getElementById('natal');if(old)old.remove();document.querySelectorAll('.nt-dom').forEach(e=>e.remove());d.classList.remove('natal-on');
 const n=NATAL.find(x=>x[0]===String(id||''));if(!n)return;
 d.classList.add('natal-on');const s=d.style;['--lq-a','--lq-b','--lq-c'].forEach((k,i)=>s.setProperty(k,n[3+i]));
 const el=document.createElement('div');el.id='natal';el.className='nt-'+n[0];el.innerHTML=natalHtml_(n[0]);document.body.appendChild(el);natalZoom_();
 const hp=d.classList.contains('hp-mati');
 if(window.Partikel&&!hp&&!S.pkSaved){const terang=d.dataset.theme==='light';Partikel.set({jenis:'salju',jumlah:n[6].jumlah,kecepatan:n[6].kecepatan,ukuran:n[6].ukuran,opasitas:1,warna:terang?n[3]:n[6].w,interaksi:false,tempat:'semua'})}
 natalDom_()}
// Ukuran tampilan 90/112/125% memakai zoom pada <html>; lapisan Natal (fixed) ikut mengecil/membesar, jadi zoom-nya dibatalkan di sini supaya garland tetap penuh selebar layar.
function natalZoom_(){const el=document.getElementById('natal');if(!el)return;const z=parseFloat(document.documentElement.style.zoom)||1;el.style.zoom=z===1?'':String(1/z)}
try{new MutationObserver(()=>{natalZoom_();ukuranHp_();ukuranVar_()}).observe(document.documentElement,{attributes:true,attributeFilter:['style']})}catch(e){}
// Ukuran tampilan 90/112/125% di HP: <html> ikut mengecil sehingga halaman tidak penuh (ada pita gelap di kanan); lebarnya diperbesar seukuran kebalikan zoom. Hanya di layar HP (<=640px).
// Nilai zoom ukuran tampilan sebagai variabel CSS (--uz): tinggi Side Panel memakai satuan vh yang tidak ikut mengecil, jadi dibagi zoom agar tetap penuh sampai bawah.
function ukuranVar_(){const d=document.documentElement,z=String(parseFloat(d.style.zoom)||1);if(d.style.getPropertyValue('--uz')!==z)d.style.setProperty('--uz',z)}
function ukuranHp_(){const d=document.documentElement,z=parseFloat(d.style.zoom)||1,on=z!==1&&matchMedia('(max-width:640px)').matches,w=on?(100/z)+'vw':'',m=on?'none':'';if(d.style.width!==w)d.style.width=w;if(d.style.maxWidth!==m)d.style.maxWidth=m;if(document.body&&document.body.style.maxWidth!==m)document.body.style.maxWidth=m}
window.addEventListener('resize',ukuranHp_);
function natalDom_(){document.querySelectorAll('.nt-dom').forEach(e=>e.remove());const el=document.getElementById('natal');if(!el)return;const id=el.className.slice(3);
 if(id==='1'){const b=document.querySelector('.sb-brand');if(b){b.style.position='relative';b.insertAdjacentHTML('beforeend','<svg class="nt-dom nt-hat" viewBox="0 0 60 50"><path d="M6 38C8 14 30 2 46 10C40 16 44 26 52 38Z" fill="#dc2626"/><rect x="2" y="34" width="54" height="11" rx="5.5" fill="#fff"/><circle cx="48" cy="10" r="6" fill="#fff"/></svg>')}}
 if(id==='6'){const b=document.querySelector('.sb-brand');if(b){b.style.position='relative';b.insertAdjacentHTML('beforeend','<svg class="nt-dom nt-holly" viewBox="0 0 118 84">'+NT_HOLLY_+'</svg>')}const f6=document.querySelector('#side .sb-foot');if(f6)f6.insertAdjacentHTML('beforebegin',NT_SCENE_)}
 if(id==='4'){const f=document.querySelector('#side .sb-foot');if(f){let t='<svg class="nt-dom nt-tree" viewBox="0 0 160 200">'+ntDefs_('ntt',['#ef4444','#fbbf24','#60a5fa'])+'<polygon points="80,10 40,70 62,70 28,125 56,125 16,180 144,180 104,125 132,125 98,70 120,70" fill="#15803d" stroke="#14532d" stroke-width="2"/><rect x="70" y="180" width="20" height="16" fill="#7c2d12"/><circle class="nt-glow" cx="80" cy="12" r="22" fill="url(#nttg1)"/><polygon class="nt-glass" points="80,0 84,9 94,9 86,15 89,25 80,19 71,25 74,15 66,9 76,9" fill="#fde68a"/>';[[80,40,0],[62,80,1],[98,84,2],[48,128,1],[84,120,0],[116,132,2],[36,166,0],[76,160,1],[120,168,2]].forEach((l,i)=>{t+=ntBall_('ntt',l[2],l[0],l[1],5,(i*.25).toFixed(2))});f.insertAdjacentHTML('beforebegin',t+'</svg>')}}}
function natalKartu_(nt){return`<div class="glass p-5 mt-4 mb-4"><b>Tema Natal</b><p class="text-xs mt-1" style="color:var(--text-2)">Pilih salah satu tema Natal — warna, salju, dan hiasan langsung berubah sebagai pratinjau, lalu klik <b>Simpan Tema Natal</b> supaya berlaku untuk <b>semua pengguna</b>. Selama Tema Natal aktif, warna & animasi salju mengikuti tema ini; pilih <b>Tanpa Tema Natal</b> untuk kembali ke warna dan animasi biasa.</p>
 <div class="pk-grid mt-3"><button class="pk-opt${nt===''?' on':''}" data-nt=""><span class="ms">block</span><b>Tanpa Tema Natal</b><small>Tampilan biasa</small></button>${NATAL.map(n=>`<button class="pk-opt${nt===n[0]?' on':''}" data-nt="${n[0]}"><span class="ms" style="background:linear-gradient(120deg,${n[3]},${n[4]},${n[5]});-webkit-background-clip:text;background-clip:text;color:transparent">ac_unit</span><b>${n[0]}. ${esc(n[1])}</b><small>${esc(n[2])}</small></button>`).join('')}</div>
 <div class="flex gap-2 flex-wrap mt-3"><button class="btn" id="ntSave"><span class="ms">save</span> Simpan Tema Natal</button><button class="btn2" id="ntBatal"><span class="ms">undo</span> Batalkan Perubahan</button></div></div>`}
function natalPasangUi_(get,set,awal,setAwal,gambar){const prev=id=>{S._twPrev=1;let r={};try{r=JSON.parse(store.get('sppd_look')||'null')||{}}catch(e){}r.natal=id;look(r)};
 document.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>{set(b.dataset.nt);prev(get());gambar()});
 $('#ntBatal').onclick=()=>{set(awal());prev(get());gambar()};
 $('#ntSave').onclick=async()=>{const done=busy($('#ntSave'),'Menyimpan…');try{const v=get(),r=await run(()=>api('saveNatal',S.t,v),v?'Tema Natal disimpan untuk semua pengguna':'Tema Natal dimatikan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);setAwal(v);if(window.Partikel)Partikel.halaman('tampilan')}}finally{done()}}}

function look(r){if(!r)return;fontPasang_(r.font||'',r.ukuran||'');const s=document.documentElement.style;s.removeProperty('--bg-img');document.documentElement.classList.remove('hasbg');if(/^#[0-9a-f]{3,8}$/i.test(r.warna||''))s.setProperty('--brand',r.warna);['--lq-a','--lq-b','--lq-c'].forEach((k,i)=>{const w=(r.tema||[])[i];if(/^#[0-9a-f]{6}$/i.test(w||''))s.setProperty(k,w);else s.removeProperty(k)});const hpMati=r.animHp==='1'&&(matchMedia('(hover:none) and (pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));document.documentElement.classList.toggle('hp-mati',hpMati);if(window.Partikel)Partikel.set(hpMati?'':(r.partikel||''));if(window.Hewan)Hewan.set(hpMati?'off':(r.hewan||'lebah'));if(/^https:\/\//.test(r.bg||'')){s.setProperty('--bg-img','url("'+r.bg+'")');document.documentElement.classList.add('hasbg')}S.pkSaved=!hpMati&&!!String(r.partikel||'').trim();natalPasang_(r.natal||'')}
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
// ===== Papan neon SPPD di halaman login: tekan sakelar -> neon menyala -> kartu login muncul. Hanya tampilan; proses login (#u, #p, #go, api('login')) tidak diubah. =====
window._lampOn=false; // status lampu selama halaman belum dimuat ulang (setelah salah sandi, kartu tidak tersembunyi lagi)
function lampuCss(){if(document.getElementById('lampuCss'))return;const st=document.createElement('style');st.id='lampuCss';st.textContent=`
#lw.lampmode{gap:clamp(8px,4vw,64px)}
body:has(#lw.lampmode){background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .32 0'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>"),radial-gradient(ellipse at 50% 45%,#141a1e 0,#0a0e11 60%,#030506 100%)!important;background-size:220px 220px,cover!important;background-position:0 0,center!important;background-blend-mode:overlay,normal!important;background-color:#05080a!important}
.lmp-wrap{position:relative;flex:0 0 auto;width:min(270px,64vw);user-select:none;-webkit-user-select:none}
.lmp-wrap svg{position:relative;z-index:1;width:100%;height:auto;overflow:visible;display:block}
.lmp-hint{position:relative;z-index:1}
.lmp-wrap::before{content:"";position:absolute;inset:-22% -42% -8% -42%;border-radius:50%;background:radial-gradient(closest-side at 50% 40%,rgba(255,60,160,.42),rgba(255,60,160,.16) 48%,transparent 100%),radial-gradient(closest-side at 50% 42%,rgba(25,213,255,.30),rgba(25,213,255,.10) 55%,transparent 100%);opacity:0;transition:opacity 1s ease;pointer-events:none}
#lw[data-lamp=on] .lmp-wrap::before{opacity:var(--nx,1)}
.nx-glow{opacity:0;transition:opacity .6s ease}
#lw[data-lamp=on] .nx-glow{opacity:var(--nx,1)}
#lw[data-lamp=on] .nx-led{opacity:1}
#lw.fx .nx-glow,#lw.fx .lmp-wrap::before{transition:opacity .05s linear}
@keyframes nxKedip{0%{opacity:0}8%{opacity:1}14%{opacity:.15}22%{opacity:1}30%{opacity:.3}38%,100%{opacity:1}}
#lw[data-lamp=on] .nx-kedip{animation:nxKedip 1.2s steps(1,end) 1}
#lmpTap{cursor:pointer;outline:none}#lmpTap:focus-visible{outline:2px solid #fff;outline-offset:4px}
.lmp-hint{display:table;margin:8px auto 0;padding:6px 14px;border-radius:999px;background:rgba(5,15,20,.82);border:1px solid rgba(255,255,255,.18);font-size:12px;font-weight:500;color:#e3f4ef;transition:opacity .6s}
#lw[data-lamp=on] .lmp-hint{opacity:0}
#lcard{transition:opacity .8s ease .25s,transform .8s cubic-bezier(.2,.8,.2,1) .25s,visibility 0s}
#lcard.lampoff{opacity:0;visibility:hidden;transform:translateY(18px) scale(.97);pointer-events:none;transition:opacity .5s ease,transform .5s ease,visibility 0s linear .5s}
@media(min-width:821px){#lw.lampmode{position:relative;--w:min(180px,22vw)}#lw .lmp-wrap{position:absolute;width:var(--w);top:calc(18px - var(--w)*.24);left:calc(24px - var(--w)*.07);z-index:2}#lw #lcard{zoom:.86}}
@media(max-width:820px){#lw.lampmode{flex-direction:column;justify-content:flex-start!important;padding-top:1.6rem}.lmp-wrap{width:min(210px,52vw)}}
@media(prefers-reduced-motion:reduce){#lcard,#lcard.lampoff,.lmp-wrap::before,.nx-glow,.lmp-hint{transition-duration:.01ms!important;transition-delay:0s!important}#lw[data-lamp=on] .nx-kedip{animation:none!important}}`;document.head.appendChild(st)}
function lampuHtml(){const T=(a)=>`<text x="140" y="187" text-anchor="middle" font-size="58" font-weight="800" textLength="150" lengthAdjust="spacingAndGlyphs" fill="none" ${a}>SPPD</text>`,R=(a)=>`<rect x="46" y="122" width="188" height="92" rx="20" fill="none" ${a}/>`;
return `<div class="lmp-wrap"><svg id="lmpSvg" viewBox="0 0 280 400" role="group" aria-label="Papan neon SPPD dengan sakelar"><defs>
<linearGradient id="nxAcr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d181d"/><stop offset="1" stop-color="#1c2c33"/></linearGradient>
<linearGradient id="nxPlate" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f1f3f3"/><stop offset="1" stop-color="#aeb7b8"/></linearGradient>
<filter id="nxBl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="nxBl3" x="-60%" y="-90%" width="220%" height="280%"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="nxBl2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<g class="nx-glow" filter="url(#nxBl3)"><ellipse cx="140" cy="168" rx="150" ry="96" fill="#ff2f94" opacity=".45"/><ellipse cx="140" cy="168" rx="112" ry="66" fill="#19d5ff" opacity=".32"/></g>
<rect x="20" y="96" width="240" height="144" rx="22" fill="url(#nxAcr)" stroke="#2a3f48" stroke-width="2"/><path d="M26 110 L120 96 H70 L26 150Z" fill="#fff" opacity=".05"/>
<g fill="url(#nxPlate)" stroke="#6b7678"><circle cx="34" cy="110" r="4.5"/><circle cx="246" cy="110" r="4.5"/><circle cx="34" cy="226" r="4.5"/><circle cx="246" cy="226" r="4.5"/></g>
<g class="nx-glow"><rect x="20" y="96" width="240" height="144" rx="22" fill="#ff4fa3" opacity=".10"/></g>
${R('stroke="#7b6c84" stroke-width="6.5" opacity=".85"')}${R('stroke="#fff" stroke-width="1.4" opacity=".22" transform="translate(-1.2 -1.2)"')}
${T('stroke="#6a6074" stroke-width="5" stroke-linejoin="round"')}${T('stroke="#fff" stroke-opacity=".2" stroke-width="1.2" transform="translate(-1 -1)"')}
<g class="nx-glow nx-kedip"><g filter="url(#nxBl2)" opacity=".9">${R('stroke="#ff2f94" stroke-width="12"')}${T('stroke="#19d5ff" stroke-width="11" stroke-linejoin="round"')}</g>
${R('stroke="#ff4fa3" stroke-width="6"')}${R('stroke="#ffd6ec" stroke-width="2"')}${T('stroke="#3fe0ff" stroke-width="5.5" stroke-linejoin="round"')}${T('stroke="#e8ffff" stroke-width="2" stroke-linejoin="round"')}</g>
<path d="M140 240 C140 262 112 268 112 286" fill="none" stroke="#0a0f10" stroke-width="4"/>
<g id="lmpTap" tabindex="0" role="button" aria-pressed="false" aria-label="Tekan sakelar untuk menyalakan neon"><rect x="106" y="284" width="68" height="100" rx="9" fill="url(#nxPlate)" stroke="#7c8789" stroke-width="2"/><circle cx="140" cy="296" r="3.4" fill="#8a9496"/><circle cx="140" cy="372" r="3.4" fill="#8a9496"/>
<rect x="121" y="306" width="38" height="56" rx="6" fill="#e7ebeb" stroke="#8a9496" stroke-width="1.5"/><rect x="121" y="306" width="38" height="28" rx="6" fill="#fff" opacity=".55"/><rect x="121" y="334" width="38" height="28" rx="6" fill="#98a3a5" opacity=".45"/><line x1="124" y1="334" x2="156" y2="334" stroke="#6b7678" stroke-width="1.2"/>
<circle cx="152" cy="299" r="2.6" fill="#5a6466"/><circle class="nx-glow nx-led" cx="152" cy="299" r="2.8" fill="#ff5a4d" filter="url(#nxBl)"/></g></svg>
<p class="lmp-hint" id="lmpHint">Tekan sakelar untuk menyalakan</p></div>`}
function lampuInit(){
 const lw=$('#lw'),card=$('#lcard'),tap=$('#lmpTap'),hint=$('#lmpHint');
 if(!lw||!card||!tap)return;
 const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let on=!!window._lampOn,tok=0;
 // efek korslet: setelah menyala, neon sesekali berkedip liar seperti gangguan listrik (tidak dijalankan bila pengguna memilih mengurangi animasi)
 const rnd=(a,b)=>a+Math.random()*(b-a),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const fxStop=()=>{tok++;lw.classList.remove('fx');lw.style.removeProperty('--nx')};
 const fxStart=()=>{fxStop();if(!on||reduce)return;const t=tok;setTimeout(()=>{if(t!==tok||!lw.isConnected)return;lw.classList.add('fx');
  (async()=>{while(t===tok&&lw.isConnected){await sleep(rnd(2200,4500));if(t!==tok||!lw.isConnected)return;const n=Math.round(rnd(8,16));
   for(let i=0;i<n&&t===tok&&lw.isConnected;i++){lw.style.setProperty('--nx',Math.random()<.35?0:rnd(.2,1));await sleep(rnd(35,100))}
   if(t===tok)lw.style.setProperty('--nx',1)}})()},2600)};
 const setOn=(v,anim)=>{on=v;window._lampOn=v;lw.dataset.lamp=v?'on':'off';card.classList.toggle('lampoff',!v);if(v)card.removeAttribute('inert');else card.setAttribute('inert','');
  tap.setAttribute('aria-pressed',v?'true':'false');tap.setAttribute('aria-label',v?'Tekan sakelar untuk mematikan neon':'Tekan sakelar untuk menyalakan neon');hint.textContent=v?'Tekan lagi untuk mematikan':'Tekan sakelar untuk menyalakan';
  fxStart();
  if(v&&anim)setTimeout(()=>{const u=$('#u');if(u&&on&&!matchMedia('(pointer:coarse)').matches)u.focus({preventScroll:true})},900)};
 setOn(on,false);
 tap.addEventListener('click',()=>setOn(!on,true));
 tap.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setOn(!on,true)}})}
const ROBOT_LOGIN_SVG='<svg class="rblv" viewBox="-10 0 140 130" aria-hidden="true"><defs><linearGradient id="rbH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#f1a500"/></linearGradient><linearGradient id="rbV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a28"/><stop offset="1" stop-color="#0a121c"/></linearGradient><radialGradient id="rbB" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff2b0"/><stop offset="1" stop-color="#f6b81c"/></radialGradient><filter id="rbG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><line x1="60" y1="12" x2="60" y2="28" stroke="#d99a1a" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="9" r="8" fill="#ffd84a" opacity=".35" filter="url(#rbG)"/><circle cx="60" cy="9" r="5" fill="url(#rbB)"/><rect x="14" y="26" width="92" height="64" rx="32" fill="url(#rbH)"/><path d="M30 36q30-12 60 0" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="23" y="34" width="74" height="48" rx="23" fill="url(#rbV)"/><g class="mata"><circle cx="45" cy="55" r="9" fill="#2fe0b0" opacity=".35" filter="url(#rbG)"/><circle cx="75" cy="55" r="9" fill="#2fe0b0" opacity=".35" filter="url(#rbG)"/><circle cx="45" cy="55" r="6.5" fill="#43f0c4"/><circle cx="75" cy="55" r="6.5" fill="#43f0c4"/></g><path d="M51 66q9 8 18 0" stroke="#43f0c4" stroke-width="3" fill="none" stroke-linecap="round"/><g class="tgL"><ellipse cx="9" cy="99" rx="11" ry="7" transform="rotate(-18 9 99)" fill="url(#rbH)"/></g><g class="tgR"><ellipse cx="111" cy="99" rx="11" ry="7" transform="rotate(18 111 99)" fill="url(#rbH)"/></g><rect x="42" y="97" width="36" height="24" rx="12" fill="url(#rbH)"/><rect x="51" y="105" width="18" height="8" rx="4" fill="#10202e"/><rect x="55" y="108" width="10" height="2.4" rx="1.2" fill="#43f0c4"/></svg>'; // robot halaman login (laptop): mata berkedip, tangan menutup mata saat mengisi
function robotLoginHtml(){return `<canvas id="rblC" class="rbl-c" aria-hidden="true"></canvas><div class="rbl-w" id="rbl" aria-hidden="true">${ROBOT_LOGIN_SVG}<div class="rbl-bub" id="rblB"></div></div>`}
function robotLoginInit(){ // jaringan titik + robot di halaman login (hanya laptop). Hanya tampilan; proses login tidak diubah.
 const lw=$('#lw'),w=$('#rbl'),b=$('#rblB'),c=$('#rblC');
 if(!lw||!w||!b||!c||!matchMedia('(min-width:1024px)').matches)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,x=c.getContext('2d');
 let W=0,H=0,P=[],m={x:-999,y:-999};
 const ukur=()=>{const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);P=Array.from({length:Math.round(W*H/11000)},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35}))};
 ukur();
 const mv=e=>{const r=c.getBoundingClientRect();m.x=e.clientX-r.left;m.y=e.clientY-r.top};
 window.addEventListener('pointermove',mv,{passive:true});
 const ro=new ResizeObserver(()=>{if(c.isConnected)ukur()});ro.observe(c);
 const gam=()=>{
  if(!c.isConnected){window.removeEventListener('pointermove',mv);ro.disconnect();return}
  x.clearRect(0,0,W,H);
  if(!reduce)P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1});
  for(let i=0;i<P.length;i++){const a=P[i];x.fillStyle='rgba(74,222,128,.85)';x.beginPath();x.arc(a.x,a.y,1.8,0,6.283);x.fill();
   for(let k=i+1;k<P.length;k++){const q=P[k],d=Math.hypot(a.x-q.x,a.y-q.y);if(d<110){x.strokeStyle='rgba(74,222,128,'+(.28*(1-d/110))+')';x.lineWidth=1;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(q.x,q.y);x.stroke()}}
   const dm=Math.hypot(a.x-m.x,a.y-m.y);if(dm<150){x.strokeStyle='rgba(255,216,74,'+(.5*(1-dm/150))+')';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(m.x,m.y);x.stroke()}}
  if(!reduce)requestAnimationFrame(gam)};
 gam();
 // balon pesan
 const T=['Selamat datang di REGISTER SPPD!','Tekan sakelar untuk masuk.'],PR='Silakan isi NIP dan password.',t0=Date.now();
 let i=0,j=0,tm=0,fix=false,tLamp=0;
 const say=(t,err)=>{b.textContent=t;b.classList.toggle('err',!!err)};
 const loop=()=>{if(!w.isConnected||lw.dataset.lamp==='on'||fix)return;const s=T[i];
  if(reduce){say(s);i=(i+1)%T.length;tm=setTimeout(loop,3200);return}
  say(s.slice(0,++j));if(j<s.length)tm=setTimeout(loop,55);else tm=setTimeout(()=>{j=0;i=(i+1)%T.length;loop()},2200)};
 new MutationObserver(()=>{clearTimeout(tm);if(lw.dataset.lamp==='on'){tLamp=Date.now();if(!fix)say(PR)}else{fix=false;w.classList.remove('tutup');j=0;loop()}}).observe(lw,{attributes:true,attributeFilter:['data-lamp']});
 if(window._rbSalah){window._rbSalah=0;fix=true;say('NIP atau Password salah',true);w.classList.add('salah');setTimeout(()=>w.classList.remove('salah'),700)}
 else if(lw.dataset.lamp==='on')say(PR);else loop();
 // tangan menutup mata saat mengisi NIP / kata sandi
 const tutup=()=>{w.classList.add('tutup');if(fix){fix=false;say(PR)}};
 ['u','p'].forEach(id=>{const e=$('#'+id);if(!e)return;
  e.addEventListener('focus',()=>{if(Date.now()-Math.max(t0,tLamp)>1300)tutup()});
  e.addEventListener('input',tutup);e.addEventListener('click',tutup);
  e.addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(!a||(a.id!=='u'&&a.id!=='p'))w.classList.remove('tutup')},150))})}
// Klik robot (Login & Dashboard, laptop): tangan kanan melambai + balon sapaan berganti-ganti
if(!window._rbK){window._rbK=1;const SAPA=['Halo! 👋','Ada yang bisa dibantu?','Semangat kerjanya! 💪','Jangan lupa istirahat ☕','Data aman ✓'];let si=0;
 document.addEventListener('click',e=>{const rw=e.target.closest&&e.target.closest('.rbk-w,.rbl-w');if(!rw||!matchMedia('(min-width:1024px)').matches)return;
  if(rw.classList.contains('tutup')||rw.classList.contains('salah'))return;
  const old=rw.querySelector('.rb-sapa');if(old)old.remove();
  const b=document.createElement('div');b.className='rb-sapa';b.textContent=SAPA[si++%SAPA.length];rw.appendChild(b);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){setTimeout(()=>b.remove(),2000);return}
  b.animate([{opacity:0,transform:'translateY(8px) scale(.7)'},{opacity:1,transform:'translateY(0) scale(1)',offset:.15},{opacity:1,offset:.85},{opacity:0,transform:'translateY(-6px)'}],{duration:2000}).onfinish=()=>b.remove();
  const R=rw.querySelector('.tgR');if(R)R.animate([{transform:'translate(0,0) rotate(0)'},{transform:'translate(4px,-26px) rotate(-28deg)',offset:.15},{transform:'translate(8px,-30px) rotate(24deg)',offset:.3},{transform:'translate(4px,-26px) rotate(-28deg)',offset:.45},{transform:'translate(8px,-30px) rotate(24deg)',offset:.6},{transform:'translate(0,0) rotate(0)'}],{duration:1200})})}
/* Animasi klik kursor: Riak cahaya (laptop saja), berpusat tepat di ujung kursor */
if(!window._klkR){window._klkR=1;document.addEventListener('pointerdown',function(e){
  if(e.button!==0||e.pointerType==='touch'||!matchMedia('(min-width:1024px)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var z=parseFloat(getComputedStyle(document.documentElement).zoom)||1,x=e.clientX/z,y=e.clientY/z; /* zoom halaman (Ukuran teks) ikut dihitung agar titik tetap presisi */
  function buat(k,tunda,dari,ke,dur){var d=document.createElement('i');d.className='klk-fx '+k;d.style.left=x+'px';d.style.top=y+'px';document.body.appendChild(d);
    var an=d.animate([{transform:'scale('+dari+')',opacity:.95},{transform:'scale('+ke+')',opacity:0}],{duration:dur,delay:tunda,fill:'both',easing:'ease-out'});
    an.onfinish=function(){d.remove()}}
  buat('klk-dot',0,1,2.6,420);buat('klk-ring',0,0,1,520);buat('klk-ring',130,0,1.6,620)
},true)}
/* Layar penuh otomatis untuk aplikasi terpasang di laptop (menyembunyikan bilah judul dan tombol X). Esc mengembalikan bilah judul. */
if(!window._fsR){window._fsR=1;document.addEventListener('pointerdown',function(e){
  if(window._fsSudah||e.pointerType==='touch'||!matchMedia('(min-width:1024px)').matches)return;
  if(!(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||matchMedia('(display-mode: minimal-ui)').matches))return; /* hanya aplikasi terpasang, bukan tab Chrome biasa */
  if(document.fullscreenElement||!document.documentElement.requestFullscreen)return;
  window._fsSudah=1;try{document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(function(){})}catch(x){}
},true)}
function loginView(){warmPing();lampuCss();if(window.Partikel)Partikel.halaman('login');$('#app').innerHTML=`<button class="btn2" id="th" aria-label="Ganti Tema" title="Ganti Tema" style="position:fixed;top:12px;right:12px;z-index:5"><span class="ms" id="thi"></span></button><div id="lw" class="min-h-screen flex items-center justify-center p-4 lampmode">${robotLoginHtml()}${lampuHtml()}<div id="lcard" class="glass2 p-8 w-full max-w-md${window._lampOn?'':' lampoff'}">
<div class="text-center"><div id="lg" style="width:84px;height:84px;margin:0 auto" class="flex items-center justify-center"><div style="background:var(--primary);color:#fff;width:64px;height:64px;border-radius:16px" class="flex items-center justify-center"><span class="ms" style="font-size:34px">assignment_turned_in</span></div></div>
<div id="lb" class="text-xs font-bold mt-3" style="letter-spacing:.1em;color:var(--accent-text);display:none"></div><h1 id="lt" class="text-2xl font-bold mt-1" style="color:var(--heading)">REGISTER SPPD</h1><p id="ls" style="color:var(--text-2)">Penomoran & Registrasi Surat Tugas / SPPD</p></div>
<label id="lu" for="u">Username / NIP</label><input id="u" class="inp" autocomplete="username"><label id="lp" for="p">Kata Sandi</label><div style="position:relative"><input id="p" type="password" class="inp" autocomplete="current-password" style="padding-right:2.6rem"><button type="button" id="pv" class="ms" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi" style="position:absolute;right:.4rem;top:50%;transform:translateY(-50%);background:rgba(255,255,255,.9);border:1px solid rgba(15,23,42,.18);border-radius:50%;cursor:pointer;color:#1e293b;padding:.25rem;line-height:1;z-index:2">visibility</button></div>
<button class="btn w-full mt-5" id="go">Masuk ke Sistem</button><div id="lf" class="text-center text-xs mt-5" style="color:var(--text-2)"></div></div></div>`;
 const go=async()=>{const uname=$('#u').value,pass=$('#p').value;loadingCard('Masuk ke sistem…',['Memeriksa akun…','Mengambil data…','Menyiapkan dashboard…','Hampir selesai…']);
  const r=await run(()=>api('login',uname,pass));
  if(!r){if(S._maint){S._maint=false;return}window._rbSalah=1;loginView();const iu=$('#u');if(iu){iu.value=uname;iu.focus()}return}
  Object.assign(S,{t:r.t,role:r.role,nama:r.nama});store.set('sppd_t',r.t);fill(r);
  await loginSuccessAnim();shell()};
 lampuInit();robotLoginInit();$('#th').onclick=flip;setTheme(document.documentElement.dataset.theme);$('#go').onclick=go;$('#p').onkeydown=e=>{if(e.key==='Enter')go()};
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
 S.cfgCache=null;S.dpaCache={};S.bkuCache=null;S.pegCache=null;S.ajuanElig=null;S.ajuanList=null;S.maintenance=!!r.maintenance;S.maintPesan=r.maintPesan||'';S.ver=r.ver;S.sync=r.sync||60;S.at=new Date();if(r.role){S.role=r.role;S.nama=r.nama}S.bidang=r.bidang||'';S.jadwal=r.jadwal||[];S.d=r.data;S.pg=r.pegawai;S.us=r.users;S.kwi=r.kwi||[];S.ins=new Set(r.ins||[]);S.lap=r.lap||[];S.wil=r.wilayah||[];S.foto=r.foto||'';S.tarif=r.tarif||S.tarif;S.logo=r.logo;S.footer=r.footer;S.akses=r.akses||{};look(r.look);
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

const menu0=()=>S.role==='Pegawai'?[['dash','dashboard','Dashboard & Statistik']]:S.role==='Bendahara'?[['dash','dashboard','Dashboard & Statistik'],['dpa','account_balance_wallet','DPA Perjalanan Dinas'],['kwi','receipt_long','Cetak Kwitansi'],['cms','payments','CMS (Cash Management System)'],['bayar','price_check','Pengecekan Pembayaran'],['inslain','handshake','Pembayaran Instansi Lain'],['bku','menu_book','Buku Kas Umum (BKU)']]:S.role==='Kasubag Keuangan'?[['dash','dashboard','Dashboard & Statistik'],['dpa','account_balance_wallet','DPA Perjalanan Dinas'],['pencairan','request_quote','Pengajuan Pencairan'],RRPD_MENU,['kwi','receipt_long','Cetak Kwitansi'],['inslain','handshake','Pembayaran Instansi Lain'],['bku','menu_book','Buku Kas Umum (BKU)']]:['KABID','KASI','SEKRETARIS'].includes(S.role)?[['dash','dashboard','Dashboard & Statistik'],['dpa','account_balance_wallet','DPA Perjalanan Dinas']]:[['dash','dashboard','Dashboard & Statistik'],['rekap','table','Rekap & Data SPPD'],['register','fact_check','Data Register'],['riwayat','person_search','Riwayat Perjalanan Petugas'],['kal','calendar_month','Kalender Perjalanan'],['input','edit_document','Input Surat Tugas & SPPD'],['kalk','calculate','Kalkulator Perjalanan'],['pim','workspace_premium','Surat Tugas Pimpinan'],['kwi','receipt_long','Cetak Kwitansi'],['dpa','account_balance_wallet','DPA Perjalanan Dinas'],['pencairan','request_quote','Pengajuan Pencairan'],RRPD_MENU,...(sup()?[['cms','payments','CMS (Cash Management System)']]:[]),['bayar','price_check','Pengecekan Pembayaran'],['inslain','handshake','Pembayaran Instansi Lain'],['lap','summarize','Laporan Perjalanan Dinas'],...(sup()?[['bku','menu_book','Buku Kas Umum (BKU)'],['pegawai','badge','Data Master Pegawai'],['rek','account_balance','Data Rekening Petugas'],['tampilan','palette','Warna Tampilan'],['users','manage_accounts','Manajemen Pengguna'],['pjb','draw','Pejabat Penandatangan'],['cfg','print','Pengaturan Cetak'],['akses','lock_person','Hak Akses Fitur'],['log','history','Log Aktivitas'],['maint','build','Mode Perbaikan'],['sisdat','storage','Sistem & Data'],['dbsheet','table','Database Spreadsheet']]:[])];
const menu=()=>menu0().filter(m=>izin(m[0])); // menu yang disembunyikan lewat Hak Akses Fitur tidak ditampilkan
const BNAV_LABEL={inslain:'Instansi',rek:'Rekening',dash:'Dashboard',rekap:'Rekap',register:'Register',riwayat:'Riwayat',tampilan:'Warna',input:'Input',pim:'Pimpinan',akses:'Akses',kwi:'Kwitansi',dpa:'DPA',pencairan:'Pencairan',cms:'CMS',bayar:'Bayar',rrpd:'RRPD',lap:'Laporan',bku:'BKU',pegawai:'Pegawai',users:'Pengguna',pjb:'TTD',cfg:'Cetak',log:'Log',dbsheet:'Database'};
fetch('app-data.json').then(r=>r.json()).then(j=>{if(j&&j.navLabels)Object.assign(BNAV_LABEL,j.navLabels)}).catch(()=>{}); // opsional - timpa label navigasi bawah bila app-data.json ada isinya; gagal/tidak ada file = tetap pakai label bawaan di atas, tidak memengaruhi apa pun
const bLbl=m=>BNAV_LABEL[m[0]]||m[2].split(' ')[0];
const bitemHtml=(m,cls)=>`<div class="${cls||'bitem'} ${S.view===m[0]?'on':''}" data-v="${m[0]}" role="button" tabindex="0"><span class="ms">${m[1]}</span><span>${bLbl(m)}</span></div>`;
function bmenuSheet(){if(document.body.classList.contains('bopen')){const x=document.querySelector('#bsx');if(x)x.click();return}const mi=menu();const ov=document.createElement('div');ov.className='bscrim';
 const sh=document.createElement('div');sh.className='bsheet';
 sh.innerHTML=`<div class="flex items-center justify-between mb-3"><b style="color:var(--heading)">Menu</b><button class="btn2" id="bsx" aria-label="Tutup">Tutup</button></div><div class="grid4">${mi.map(m=>bitemHtml(m,'bitem2')).join('')}</div>`;
 document.body.appendChild(ov);document.body.appendChild(sh);
 document.body.classList.add('bopen');const close=()=>{if(sh.classList.contains('tutup'))return;sh.classList.add('tutup');ov.remove();setTimeout(()=>{sh.remove();document.body.classList.remove('bopen')},320)};
 ov.onclick=close;sh.onclick=e=>{if(e.target===sh)close()};sh.querySelector('#bsx').onclick=close;
 sh.querySelectorAll('.bitem2').forEach(n=>n.onclick=()=>{close();if(n.classList.contains('on'))return;S.view=n.dataset.v;S.page=1;shell()})}
// ---------- Menu grup di sidebar (submenu buka-tutup) - hanya tampilan; halaman & izin tetap dari menu() ----------
const NAV_GRUP=[{id:'pengajuan',ikon:'assignment',nama:'Pengajuan',isi:['kwi','lap','pencairan','cms']},{id:'cp',ikon:'tune',nama:'Control Panel',isi:['tampilan','users','pjb','cfg','akses','log','maint','sisdat','dbsheet']}];
function bnTail_(mi){const t=mi.slice(-2),i=t.findIndex(m=>m[0]==='inslain'),n=mi.find(m=>m[0]==='input');if(i<0||!n||!adm())return t;const r=t.slice();r[i]=n;return r} // bar bawah HP untuk Admin: menu Instansi diganti Input (Menu lain & halaman Instansi tetap ada di layar menu)
function sideNav(mi){const item=(m,sub)=>`<div class="nav${sub?' sub':''} ${S.view===m[0]?'on':''}" data-v="${m[0]}" role="button" tabindex="0" title="${m[2]}"><span class="ms">${m[1]}</span><span class="nav-label">${m[2]}</span></div>`;
 const pakai={};NAV_GRUP.forEach(g=>{const a=g.isi.map(k=>mi.find(m=>m[0]===k)).filter(Boolean);if(a.length>=2)pakai[g.id]={g,a}}); // grup dipakai bila peran ini punya minimal 2 halamannya
 const sudah={};return mi.map(m=>{const gid=Object.keys(pakai).find(k=>pakai[k].g.isi.includes(m[0]));if(!gid)return item(m);if(sudah[gid])return'';sudah[gid]=1;
  const {g,a}=pakai[gid],aktif=a.some(x=>x[0]===S.view),buka=aktif||store.get('sppd_grp_'+g.id)==='1';
  return`<div class="navgrp${buka?' open':''}${aktif?' act':''}"><div class="navg" data-g="${g.id}" role="button" tabindex="0" aria-expanded="${buka}" title="${g.nama}"><span class="ms">${g.ikon}</span><span class="nav-label">${g.nama}</span><span class="ms navchev nav-label">expand_more</span></div><div class="navsub">${a.map(x=>item(x,1)).join('')}</div></div>`}).join('')}
// ---------- Side Panel 2 lapis (Contoh 5): rel ikon kategori + daftar menu kategori aktif - hanya tampilan; halaman & izin tetap dari menu() ----------
const SIDE_CAT=[{id:'utama',ikon:'home',nama:'Surat dan SPPD',isi:['dash','rekap','register','riwayat','input','kalk','pim','inslain']},{id:'keu',ikon:'payments',nama:'Keuangan',isi:['kwi','lap','pencairan','rrpd','cms','bayar','dpa','bku']},{id:'set',ikon:'tune',nama:'Pengaturan',isi:['pegawai','rek','tampilan','users','pjb','cfg','akses','log','maint','sisdat','dbsheet']}];
function sideCatOf_(k){const c=SIDE_CAT.find(x=>x.isi.includes(k));return c?c.id:'utama'} // menu yang belum terdaftar masuk kategori pertama, jadi tidak ada menu yang hilang
function sideCats_(mi){return SIDE_CAT.filter(c=>mi.some(m=>sideCatOf_(m[0])===c.id))}
function sideRail_(mi,cat){const cs=sideCats_(mi);return(S.logo?`<img src="${S.logo}" alt="Logo" class="sr-logo">`:'')+cs.map(c=>`<div class="sr-ic${c.id===cat?' a':''}" data-cat="${c.id}" role="button" tabindex="0" aria-label="${c.nama}" title="${c.nama}"><span class="ms">${c.ikon}</span></div>`).join('')}
function sideList_(mi,cat){const c=SIDE_CAT.find(x=>x.id===cat);return`<div class="sl-h">${c?c.nama:''}</div>`+mi.filter(m=>sideCatOf_(m[0])===cat).map(m=>`<div class="nav ${S.view===m[0]?'on':''}" data-v="${m[0]}" role="button" tabindex="0" title="${m[2]}"><span class="ms">${m[1]}</span><span class="nav-label">${m[2]}</span></div>`).join('')}
function shell(){if(!izin(S.view))S.view='dash';store.set('sppd_v',S.view);if(window.Partikel)Partikel.halaman(S.view);if(S._twPrev&&S.view!=='tampilan'){S._twPrev=0;try{look(JSON.parse(store.get('sppd_look')||'null'))}catch(e){}} // pratinjau Warna Tampilan yang belum disimpan dikembalikan saat pindah menu
 const mi=menu(),sc=store.get('sppd_side')==='1',cat0=(S.cat&&sideCats_(mi).some(c=>c.id===S.cat))?S.cat:sideCatOf_(S.view);$('#app').innerHTML=`<div class="flex gap-3 p-3" style="min-height:calc(100vh / var(--uz,1))"><aside id="side" class="glass sb2 shrink-0${sc?' collapsed':''}">
<div class="sb-rail" id="sbRail">${sideRail_(mi,cat0)}</div>
<div class="sb-list p-3 flex flex-col"><div class="p-3 mb-2 flex items-center gap-3 sb-brand"><div class="sb-text"><b style="color:var(--heading);font-size:16px">REGISTER SPPD</b><div class="text-xs" style="color:var(--text-2)">Satpol PP & Damkar</div></div></div>
<div id="sbList">${sideList_(mi,cat0)}</div>
<div class="glass p-3 mt-auto text-xs sb-foot"><div class="flex items-center gap-3">${ava(S.foto,S.nama,40)}<div class="sb-text"><b>${esc(S.nama)}</b><br>${esc(S.role)}${S.bidang?' · '+esc(S.bidang):''}</div></div></div></div></aside>
<main class="flex-1 min-w-0"><div class="glass topbar-tetap flex items-center flex-wrap gap-2 px-3 py-2 mb-3" style="border-radius:1rem"><button class="btn2" id="tg" aria-label="Ciutkan atau perluas sidebar" title="Ciutkan atau perluas sidebar"><span class="ms" id="tgi">${sc?'menu':'menu_open'}</span></button>
<b class="text-lg sm:text-xl" style="min-width:0">${esc(menu().find(m=>m[0]===S.view)[2])}</b><div class="flex items-center gap-2" style="margin-left:auto"><button class="btn2" id="rf" aria-label="Update Data" title="Update Data - terhubung ke Spreadsheet"><span class="ondot" id="ond"></span> <span class="hidden sm:inline">Update Data</span></button><button class="btn2" id="th" aria-label="Ganti Tema" title="Ganti Tema"><span class="ms" id="thi"></span></button><button class="btn2" onclick="keluarTanya()" aria-label="Keluar" title="Keluar"><span class="ms">logout</span> Keluar</button></div></div><div id="main" class="fadein"></div><footer class="text-center text-xs mt-10 pb-2" style="color:var(--text-2)">${esc(S.footer)}</footer></main>
${mi.length>1?`<nav id="bnav">${mi.slice(0,2).map(m=>bitemHtml(m)).join('')}<div class="bfab" id="bmore" role="button" tabindex="0" aria-label="Menu lainnya" title="Menu lainnya"><span class="ms">apps</span></div>${bnTail_(mi).map(m=>bitemHtml(m)).join('')}</nav>`:''}</div>`;
 function sideToggle(){const s=$('#side');s.classList.toggle('collapsed');const on=s.classList.contains('collapsed');store.set('sppd_side',on?'1':'0');const ic=$('#tgi');if(ic)ic.textContent=on?'menu':'menu_open'}
 $('#tg').onclick=sideToggle;
 natalDom_();
 if($('#bmore'))$('#bmore').onclick=bmenuSheet;
 const bindNav_=()=>document.querySelectorAll('.nav,.bitem').forEach(n=>n.onclick=()=>{if(n.classList.contains('on'))return;S.view=n.dataset.v;S.page=1;S.cat=null;NAV_GRUP.forEach(g=>{if(!g.isi.includes(S.view))store.set('sppd_grp_'+g.id,'0')});shell()}); // pindah ke menu di luar grup = dropdown grup itu otomatis menutup
 bindNav_();
 document.querySelectorAll('.sr-ic').forEach(r=>r.onclick=()=>{if(r.classList.contains('a'))return;S.cat=r.dataset.cat;document.querySelectorAll('.sr-ic').forEach(x=>x.classList.toggle('a',x===r));$('#sbList').innerHTML=sideList_(mi,S.cat);bindNav_();const sd=$('#side');if(sd&&sd.classList.contains('collapsed'))sideToggle()}); // ikon kategori: ganti daftar menu (sidebar yang diciutkan ikut terbuka)
 document.querySelectorAll('.navg').forEach(g=>g.onclick=()=>{const w=g.parentElement,o=!w.classList.contains('open');w.classList.toggle('open',o);g.setAttribute('aria-expanded',o);store.set('sppd_grp_'+g.dataset.g,o?'1':'0')});
 $('#th').onclick=flip;setTheme(document.documentElement.dataset.theme);$('#rf').onclick=()=>refresh(false);stamp();onlineDot();
 ({dash,rekap,register:registerV,maint:maintV,sisdat:sisdatV,kal:kalenderV,input:inputV,pegawai:pegV,rek:rekV,inslain:inslV,users:usrV,cfg:cfgV,kwi:kwiV,dpa:dpaV,pencairan:pencairanV,rrpd:rrpdV,lap:lapV,riwayat:riwayatV,tampilan:tampilanV,pjb:pjbV,bku:bkuV,log:logV,pim:pimV,akses:aksesV,dbsheet:dbsheetV,kalk:kalkV,cms:cmsV,bayar:bayarV})[S.view]();animMenu_();if(!S._pf){S._pf=1;setTimeout(prefetchKeu,1500);setTimeout(prefetchPim_,2500)}}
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
 $('#dbOpen').onclick=()=>{const l=document.createElement('a');l.href=r.url;l.target='_blank';l.rel='noopener noreferrer';document.body.appendChild(l);l.click();l.remove();try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}}} // lewat tautan biasa: tidak diblokir popup/mode layar penuh
async function logV(){const r=await run(()=>api('logList',S.t));if(!r)return;
 $('#main').innerHTML=`<div class="flex items-center justify-between flex-wrap gap-2 mb-3"><div><h1 class="text-2xl font-bold">Log Aktivitas</h1><p class="text-xs" style="color:var(--text-2)">Riwayat login, penerbitan/ubah/hapus Surat Tugas, Kwitansi, Laporan, dan manajemen pengguna. Menampilkan ${r.length} aktivitas terakhir.</p></div><button class="btn2" id="logClr" ${r.length?'':'disabled'}><span class="ms">delete_sweep</span> Hapus Log</button></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:860px"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>
 ${r.map(x=>`<tr><td class="t"><b>${esc(x.waktu)}</b></td><td class="t">${esc(x.pengguna)}</td><td class="t">${esc(x.peran)}</td><td class="t">${esc(x.aksi)}</td><td class="t">${esc(x.detail)}</td></tr>`).join('')||'<tr><td class="t" colspan="5">Belum ada aktivitas tercatat.</td></tr>'}</tbody></table></div>`;
 $('#logClr').onclick=async()=>{if(!await confirmDlg('Peringatan!! Seluruh riwayat Log Aktivitas akan dikosongkan dan tidak bisa dipulihkan kembali.\n\nHapus semua data Log Aktivitas?'))return;await run(()=>api('logClear',S.t),'Log Aktivitas dikosongkan');logV()}}

function yrs(){const y=[...new Set(S.d.map(r=>String(r.TglST).slice(0,4)))];if(!y.includes(S.yr))y.push(S.yr);return y.sort()}
const ROBOT_SVG='<svg class="rbk" viewBox="-10 0 140 130" aria-hidden="true"><defs><linearGradient id="rbH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#f1a500"/></linearGradient><linearGradient id="rbV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a28"/><stop offset="1" stop-color="#0a121c"/></linearGradient><radialGradient id="rbB" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff2b0"/><stop offset="1" stop-color="#f6b81c"/></radialGradient><filter id="rbG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><line x1="60" y1="12" x2="60" y2="28" stroke="#d99a1a" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="9" r="8" fill="#ffd84a" opacity=".35" filter="url(#rbG)"/><circle cx="60" cy="9" r="5" fill="url(#rbB)"/><rect x="14" y="26" width="92" height="64" rx="32" fill="url(#rbH)"/><path d="M30 36q30-12 60 0" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="23" y="34" width="74" height="48" rx="23" fill="url(#rbV)"/><g class="mata"><circle cx="45" cy="55" r="9" fill="#2fe0b0" opacity=".35" filter="url(#rbG)"/><circle cx="75" cy="55" r="9" fill="#2fe0b0" opacity=".35" filter="url(#rbG)"/><circle cx="45" cy="55" r="6.5" fill="#43f0c4"/><circle cx="75" cy="55" r="6.5" fill="#43f0c4"/></g><path d="M51 66q9 8 18 0" stroke="#43f0c4" stroke-width="3" fill="none" stroke-linecap="round"/><g class="tgL"><ellipse cx="9" cy="99" rx="11" ry="7" transform="rotate(-18 9 99)" fill="url(#rbH)"/></g><g class="tgR"><ellipse cx="111" cy="99" rx="11" ry="7" transform="rotate(18 111 99)" fill="url(#rbH)"/></g><rect x="42" y="97" width="36" height="24" rx="12" fill="url(#rbH)"/><rect x="51" y="105" width="18" height="8" rx="4" fill="#10202e"/><rect x="55" y="108" width="10" height="2.4" rx="1.2" fill="#43f0c4"/></svg>'; // maskot robot (sapaan Dashboard, tampil di laptop)
function dash(){const d=S.d.filter(r=>String(r.TglST).startsWith(S.yr)),st=new Set(d.map(r=>r.NoST)).size,pg=new Set(d.map(r=>r.NIP)).size,avg=d.length?(d.reduce((a,r)=>a+Number(r.Lama),0)/d.length).toFixed(1):0;
 const per=(S.bidang?[S.bidang]:BID).map(b=>{const rs=d.filter(r=>r.Bidang===b),m={};rs.forEach(r=>m[r.Nama]=(m[r.Nama]||0)+1);return{b,st:new Set(rs.map(r=>r.NoST)).size,pg:Object.entries(m).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0]))}});
 const card=(i,l,v,u,k)=>`<div class="stat3d ${k}"><div class="itile3"><span class="ms" style="font-size:22px">${i}</span></div><div class="text-xs mt-3" style="opacity:.9;font-weight:600">${l}</div><div class="text-3xl font-bold mt-1">${v} <span class="text-sm font-normal" style="opacity:.85">${u}</span></div></div>`;
 $('#main').innerHTML=`<div class="hero mb-5 flex flex-wrap justify-between items-center gap-3"><span class="ms" aria-hidden="true" style="position:absolute;right:-22px;top:-30px;font-size:180px;opacity:.12;pointer-events:none;color:#fff">shield</span><div class="flex items-center gap-4" style="position:relative;z-index:1"><div class="rbk-w">${ROBOT_SVG}<i class="rbk-sd"></i></div>${S.logo?`<img src="${S.logo}" alt="Logo" style="width:56px;height:56px;object-fit:contain">`:''}<div><div class="text-xs font-bold" style="letter-spacing:.12em;opacity:.85">REGISTER SPPD · SATPOL PP &amp; DAMKAR${S.bidang?' · '+esc(S.bidang).toUpperCase():''}</div><h1 class="text-3xl font-bold"><span id="gr"></span>, ${esc(S.nama)}</h1><p style="color:var(--text-2)">Tahun Anggaran ${S.yr}</p></div></div>
 <div class="flex items-center gap-2 flex-wrap" style="position:relative;z-index:1"><div class="glass2 px-4 py-2 flex items-center gap-3"><span class="ms" id="ci" style="font-size:34px;color:var(--accent-text)"></span><div><div id="ck" class="text-2xl font-bold" style="font-variant-numeric:tabular-nums"></div><div id="cd" class="text-xs" style="color:var(--text-2)"></div></div></div></div>
 <div class="flex gap-2" style="position:relative;z-index:1"><select id="yr" class="inp" style="width:auto" aria-label="Tahun">${yrs().map(y=>`<option ${y==S.yr?'selected':''}>${y}</option>`).join('')}</select>${adm()&&izin('btn')?'<button class="btn" id="nb">+ Buat Surat Tugas</button>':''}</div></div>
 
 ${sup()?'<div id="notifBox" class="mb-4"></div>':''}
 ${sup()||S.role==='Admin'?'<div id="bayarBox" class="mb-4"></div>':''}
 ${adm()&&izin('ping')?'<div id="lkBox" class="mb-4"></div>':''}
 

 
 
 
 <div class="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-5"${izin('stat')?'':' style="display:none"'}>${card('description','Total SPPD',d.length,'','s-blue')}${card('mail','Surat Tugas Terbit',st,'','s-green')}${card('directions_walk','Pegawai Bertugas',pg,'orang','s-amber')}${card('schedule','Rata-rata Durasi',avg,'hari','s-rose')}</div>
 <div class="grid gap-4 lg:grid-cols-3 mb-5"><div class="glass p-5 min-w-0 ${['Admin','Kasubag Keuangan','Bendahara','KABID','KASI'].includes(S.role)||!izin('perb')?'lg:col-span-3':'lg:col-span-2'}"${izin('tren')?'':' style="display:none"'}><b>Tren Penerbitan SPPD Bulanan</b><div style="position:relative;height:240px;max-width:100%;margin-top:.5rem"><canvas id="c1"></canvas></div></div>
 ${['Admin','Kasubag Keuangan','Bendahara','KABID','KASI'].includes(S.role)?'':'<div class="glass p-5 min-w-0"'+(izin('perb')?'':' style="display:none"')+'><b>Per Bidang</b><div style="position:relative;height:240px;max-width:100%;margin-top:.5rem"><canvas id="c2"></canvas></div></div>'}</div>
 ${izin('dpab')?'<div id="dpaBox" class="mb-5"></div>':''}
 ${['Kasubag Keuangan','Bendahara','SEKRETARIS'].includes(S.role)?'':`<div class="glass p-5"${izin('rkp')?'':' style="display:none"'}><b>Rekap Perjalanan Petugas</b><p class="text-xs" style="color:var(--text-2)">Surat Tugas yang diterbitkan dan jumlah perjalanan setiap pegawai tahun ${S.yr}</p>
 <div class="grid gap-4 md:grid-cols-2 mt-3">${per.map(o=>`<div class="glass p-4"><div class="flex justify-between items-center">${badge(o.b)}<div class="text-right"><span class="text-2xl font-bold">${o.st}</span> <small>perjalanan</small></div></div><div class="text-xs mt-1" style="color:var(--text-2)">${o.pg.length} pegawai bertugas</div>
 <div class="mt-2" style="max-height:220px;overflow:auto">${o.pg.map(([n,c])=>`<div class="flex justify-between py-1" style="border-bottom:1px solid var(--line)"><span>${esc(n)}</span><b>${c}×</b></div>`).join('')||'<small style="color:var(--text-2)">Belum ada perjalanan.</small>'}</div></div>`).join('')}</div></div>`}`;
 if(adm()||['Kasubag Keuangan','Bendahara','KABID','KASI','SEKRETARIS'].includes(S.role))dpaBox();tick();clearInterval(_clk);_clk=setInterval(tick,1000);$('#yr').onchange=e=>{S.yr=e.target.value;dash()};if($('#nb'))$('#nb').onclick=()=>{S.view='input';shell()};
 if($('#mtBtn'))$('#mtBtn').onclick=async()=>{const turnOn=!S.maintenance;
  if(turnOn&&!await confirmDlg('Semua pengguna selain Super Admin (Admin, KABID, KASI, SEKRETARIS, Kasubag Keuangan, Pegawai) tidak akan bisa menggunakan sistem sampai Anda menonaktifkan Mode Perbaikan ini kembali.\n\nAktifkan Mode Perbaikan sekarang?','Aktifkan Mode Perbaikan'))return;
  const done=busy($('#mtBtn'),'Memproses…');
  try{const ok=await run(()=>api('setMaintenance',S.t,turnOn),turnOn?'Mode Perbaikan diaktifkan':'Mode Perbaikan dinonaktifkan');if(ok!==undefined){S.maintenance=turnOn;dash()}}finally{done()}};
 if($('#mtSave'))$('#mtSave').onclick=async()=>{const done=busy($('#mtSave'),'Menyimpan…');try{const p=await run(()=>api('setMaintPesan',S.t,$('#mtMsg').value),'Pesan Mode Perbaikan disimpan');if(p!==undefined){S.maintPesan=p;$('#mtMsg').value=p}}finally{done()}};
 if($('#notifBox'))notifBox();if($('#bayarBox'))bayarBox();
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
// ---------- Data Register: tampilan ringkas seluruh register (No. Surat Tugas, tujuan, bidang, daftar LENGKAP petugas) + statistik; untuk Admin & Super Admin ----------
const RG_BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],RG_WB={Trantibum:'#3b82f6',Sekretariat:'#8b5cf6',Linmas:'#f59e0b',Damkar:'#ef4444'};
function registerV(){
 if(!sup())S.fb=''; // selain Super Admin hanya melihat Bidangnya sendiri (data dari server sudah dibatasi); filter Bidang lain tidak berlaku
 const g=groups(),n=10,pgs=Math.max(1,Math.ceil(g.length/n));S.page=Math.min(S.page,pgs);const v=g.slice((S.page-1)*n,S.page*n);
 const pm={};S.d.forEach(r=>(pm[r.NoST]=pm[r.NoST]||[]).push(r));
 const info=k=>{const all=pm[k]||[],x=all[0]||{},nm=all.map(r=>+String(r.NoSPPD).split(' / ')[2]).filter(Boolean),un=[...new Set(nm)];return{all,x,kh:all.length>1&&un.length===1,rg:un.length>1?Math.min(...nm)+' – '+Math.max(...nm):(un[0]||'-')}};
 let orang=0,khs=0,lama=0;g.forEach(k=>{const i=info(k);orang+=i.all.length;if(i.kh)khs++;lama+=+i.x.Lama||0});
 const mb={};Object.keys(pm).forEach(k=>{const m=String(pm[k][0].TglST).slice(0,7);mb[m]=(mb[m]||0)+1});const mk=Object.keys(mb).sort().slice(-6),mx=Math.max(1,...mk.map(k=>mb[k]));
 const bd={};g.forEach(k=>{const b=info(k).x.Bidang||'-';bd[b]=(bd[b]||0)+1});let off=25,dn='',lg='';Object.entries(bd).forEach(([b,c])=>{const p=g.length?c/g.length*100:0,w=RG_WB[b]||'#64748b';dn+=`<circle cx="21" cy="21" r="15.9" fill="none" stroke="${w}" stroke-width="6" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${off}"/>`;off-=p;lg+=`<div><i style="background:${w}"></i>${esc(b)} — <b>${c}</b></div>`});
 const item=k=>{const{all,x,kh,rg}=info(k);
  return`<div class="glass rg-item" data-k="${esc(k)}"><div class="rg-atas"><div class="rg-tgl"><b>${String(x.TglST).slice(8,10)}</b><span>${RG_BL[+String(x.TglST).slice(5,7)-1].slice(0,3).toUpperCase()}</span><small>${String(x.TglST).slice(0,4)}</small></div>
  <div class="rg-no"><small>No. Surat Tugas</small><b>${esc(k)}</b><small>No. SPPD ${rg}</small></div>
  <div class="rg-tuj"><b>${esc(x.Tujuan)}</b><small>${esc(x.Maksud)}</small></div>
  <div class="rg-st">${badge(x.Bidang)}${kh?'<span class="bd" style="background:rgba(245,158,11,.15);color:#d97706">Khusus · 1 SPPD</span>':''}<span class="bd rg-n">${all.length} petugas · ${x.Lama} hr</span><span class="ms rg-pn">expand_more</span></div></div>
  <div class="rg-rinci"><h4>DAFTAR PETUGAS (${all.length})</h4><div class="rg-ptg">${all.map((r,i)=>`<div><em>${i+1}</em><span>${esc(r.Nama)}<small>${esc([r.Pangkat,r.NIP?'NIP '+r.NIP:''].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</div>
  <div class="flex gap-2 flex-wrap mt-3"><button class="btn2" data-a="pvst" data-i="${esc(k)}"><span class="ms">assignment</span> Cetak Surat Tugas</button>${kh?`<button class="btn2" data-a="pvsp" data-i="${esc(k)}"><span class="ms">flight_takeoff</span> Cetak SPPD</button>`:''}<button class="btn2" data-a="pv" data-i="${esc(k)}"><span class="ms">auto_awesome</span> Generate Surat Tugas &amp; SPPD</button>${izin('lap')?`<button class="btn2" data-rd="lap" data-i="${esc(k)}"><span class="ms">summarize</span> Laporan</button>`:''}${izin('kwi')?`<button class="btn2" data-rd="kwi" data-i="${esc(k)}"><span class="ms">receipt_long</span> Kwitansi</button>`:''}</div></div></div>`};
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1 flex items-center gap-2 flex-wrap">Data Register${sup()?'<button class="btn2" id="rxx" style="font-size:.8rem"><span class="ms">download</span> Unduh Excel</button>':''}</h1><p class="mb-3" style="color:var(--text-2);font-size:.85rem">Seluruh register Surat Tugas &amp; SPPD beserta daftar lengkap petugasnya.</p>
 <div class="rg-stat"><div class="glass"><span>Total Surat Tugas</span><b>${g.length}</b></div><div class="glass"><span>Total Penugasan Petugas</span><b>${orang}</b></div><div class="glass"><span>SPPD Khusus</span><b>${khs}</b></div><div class="glass"><span>Rata-rata Lama</span><b>${g.length?(lama/g.length).toFixed(1):'0'} hari</b></div></div>
 <div class="rg-grafik"><div class="glass p-4"><h3>SURAT TUGAS PER BULAN</h3><div class="rg-bars">${mk.map((k,i)=>`<div class="${i===mk.length-1?'cur':''}"><em>${mb[k]}</em><u style="height:${mb[k]/mx*100}%"></u>${RG_BL[+k.slice(5)-1].slice(0,3)} ${k.slice(2,4)}</div>`).join('')||'<small>Belum ada data.</small>'}</div></div>
 <div class="glass p-4"><h3>PER BIDANG</h3><div class="rg-donat"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" fill="none" stroke="rgba(128,128,128,.18)" stroke-width="6"/>${dn}<text x="21" y="22.8" text-anchor="middle" font-size="7" font-weight="800" fill="currentColor">${g.length}</text></svg><div class="rg-leg">${lg||'<small>—</small>'}</div></div></div></div>
 <div class="glass p-4 mb-4 grid gap-3 md:grid-cols-3"><div class="md:col-span-3"><input id="rq" class="inp" placeholder="Cari nama pegawai, NIP, nomor surat/SPPD, atau tujuan…" value="${esc(S.q)}" aria-label="Cari"></div>
 ${sup()?`<div class="md:col-span-2 rg-chips">${['',...BID].map(b=>`<button class="rg-chip${S.fb===b?' on':''}" data-b="${esc(b)}">${b||'Semua Bidang'}</button>`).join('')}</div>`:`<div class="md:col-span-2 rg-chips"><span class="rg-chip on" style="cursor:default">${esc(S.bidang||'Bidang saya')}</span></div>`}<div class="flex gap-2"><input id="rfm" type="month" class="inp" value="${S.fm}" aria-label="Bulan"><button class="btn2" id="rrs">Reset</button></div></div>
 <div class="rg-daftar">${v.map(item).join('')||'<div class="glass p-6" style="text-align:center;color:var(--text-2)">Tidak ada data.</div>'}</div>
 <div class="flex justify-between items-center mt-3"><small>${g.length} surat tugas</small><div class="flex gap-2 items-center"><button class="btn2" id="rpv">‹</button><b>${S.page} / ${pgs}</b><button class="btn2" id="rnx">›</button></div></div>`;
 const re=()=>{S.page=1;registerV()};
 $('#rq').oninput=e=>{S.q=e.target.value;S.page=1;clearTimeout(window._d);window._d=setTimeout(()=>{registerV();const q=$('#rq');q.focus();q.setSelectionRange(99,99)},300)};
 $('#rfm').onchange=e=>{S.fm=e.target.value;re()};$('#rrs').onclick=()=>{S.q=S.fb=S.fm='';re()};
 document.querySelectorAll('.rg-chip').forEach(b=>b.onclick=()=>{S.fb=b.dataset.b;re()});
 $('#rpv').onclick=()=>{S.page=Math.max(1,S.page-1);registerV()};$('#rnx').onclick=()=>{S.page=Math.min(pgs,S.page+1);registerV()};
 document.querySelectorAll('.rg-atas').forEach(a=>a.onclick=()=>{const it=a.parentNode,bk=it.classList.contains('buka');document.querySelectorAll('.rg-item.buka').forEach(e=>e.classList.remove('buka'));if(!bk)it.classList.add('buka')}); // awal semua tertutup; klik membuka satu kartu, kartu lain otomatis menutup; tidak disimpan (muat ulang/ganti halaman = tertutup lagi)
 document.querySelectorAll('.rg-rinci [data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b.dataset.i,b));
 document.querySelectorAll('.rg-rinci [data-rd]').forEach(b=>b.onclick=()=>{const k=b.dataset.i; // Laporan / Kwitansi: sudah dibuat -> langsung lihat & cetak; belum -> buka isian (sama seperti menu Laporan & Cetak Kwitansi)
  if(b.dataset.rd==='lap')S.lap.some(x=>x.NoST===k)?lihatDok_(b,k,'lapPreview','lapPdf','Laporan Perjalanan Dinas'):lapDlg(k);
  else S.kwi.some(x=>x.NoST===k)?lihatDok_(b,k,'kwiPreview','kwiPdf','Kwitansi'):kwiDlg(k)});
 if($('#rxx'))$('#rxx').onclick=async()=>{const done=busy($('#rxx'),'Membuat Excel…');try{const p=await run(()=>api('exportDataRegisterXlsx',S.t,g),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}}}
function rekap(){const g=groups(),n=10,pgs=Math.max(1,Math.ceil(g.length/n));S.page=Math.min(S.page,pgs);const v=g.slice((S.page-1)*n,S.page*n);
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3 flex items-center gap-2 flex-wrap">Rekapitulasi Surat Tugas & SPPD${sup()?'<button class="btn2" id="xx" style="font-size:.8rem"><span class="ms">download</span> Export Excel</button>':''}</h1><div class="glass p-4 mb-4 grid gap-3 md:grid-cols-3">
 <div class="md:col-span-3"><input id="q" class="inp" placeholder="Cari nama pegawai, NIP, nomor surat/SPPD, atau tujuan…" value="${esc(S.q)}" aria-label="Cari"></div>
 <select id="fb" class="inp" aria-label="Bidang"><option value="">Semua Bidang</option>${BID.map(b=>`<option ${S.fb==b?'selected':''}>${b}</option>`).join('')}</select>
 <input id="fm" type="month" class="inp" value="${S.fm}" aria-label="Bulan"><button class="btn2" id="rs">Reset Filter</button></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:980px"><thead><tr><th>No</th><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>No. SPPD</th><th>Bidang</th><th>Tujuan</th><th>Maksud Perjalanan Dinas</th><th>Lama</th><th>Aksi</th></tr></thead><tbody>
 ${v.map((k,i)=>{const all=S.d.filter(r=>r.NoST===k),x=all[0],nm=all.map(r=>+String(r.NoSPPD).split(' / ')[2]).filter(Boolean),un=[...new Set(nm)],kh=all.length>1&&un.length===1,rg=un.length>1?Math.min(...nm)+' – '+Math.max(...nm):(un[0]||'-'); // kh = Surat Tugas Khusus (satu SPPD untuk semua petugas)
 return`<tr><td class="t">${(S.page-1)*n+i+1}</td><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(k)}</td><td class="t">${rg}<br><small>${all.length} pegawai</small>${kh?'<br><span class="bd" style="background:rgba(245,158,11,.15);color:#d97706">Khusus · 1 SPPD</span>':''}</td><td class="t">${badge(x.Bidang)}</td><td class="t">${esc(x.Tujuan)}</td><td class="t">${esc(x.Maksud)}</td><td class="t">${x.Lama} hr</td>
 <td class="t"><div class="flex gap-1 flex-wrap aksi-k"><button class="btn2" data-a="pv" data-i="${esc(k)}" aria-label="Generate Surat Tugas dan SPPD" title="Generate Surat Tugas dan SPPD"><span class="ms">auto_awesome</span></button><button class="btn2" data-a="pvst" data-i="${esc(k)}" aria-label="Cetak Surat Tugas" title="Cetak Surat Tugas"><span class="ms">assignment</span></button><button class="btn2" data-mn="${esc(k)}" data-f="${[kh?'kh':'',adm()?'adm':'',adm()&&sup()?'sup':'',adm()&&sup()&&loncat(k)?'lon':''].filter(Boolean).join(',')}" aria-label="Aksi lainnya" aria-haspopup="true" title="Aksi lainnya"><span class="ms">more_vert</span></button></div></td></tr>`}).join('')||`<tr><td class="t" colspan="9">Tidak ada data.</td></tr>`}</tbody></table></div>
 <div class="flex justify-between items-center mt-3"><small>${g.length} surat tugas</small><div class="flex gap-2 items-center"><button class="btn2" id="pv">‹</button><b>${S.page} / ${pgs}</b><button class="btn2" id="nx">›</button></div></div>`;
 const re=()=>{S.page=1;rekap()};$('#q').oninput=e=>{S.q=e.target.value;S.page=1;clearTimeout(window._d);window._d=setTimeout(()=>{rekap();const q=$('#q');q.focus();q.setSelectionRange(99,99)},300)};
 $('#fb').onchange=e=>{S.fb=e.target.value;re()};$('#fm').onchange=e=>{S.fm=e.target.value;re()};$('#rs').onclick=()=>{S.q=S.fb=S.fm='';re()};
 $('#pv').onclick=()=>{S.page=Math.max(1,S.page-1);rekap()};$('#nx').onclick=()=>{S.page=Math.min(pgs,S.page+1);rekap()};
 if($('#xx'))$('#xx').onclick=async()=>{const done=busy($('#xx'),'Membuat Excel…');try{const p=await run(()=>api('exportRekapXlsx',S.t),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b.dataset.i,b));document.querySelectorAll('[data-mn]').forEach(b=>b.onclick=()=>aksiMenu(b))}
function aksiMenu(b){const lama=document.getElementById('aksi-mn'),sama=lama&&lama._b===b;if(lama)lama.remove();if(sama)return;
 const k=b.dataset.mn,f=(b.dataset.f||'').split(','),it=(a,ic,t,c)=>`<button type="button" role="menuitem" data-a="${a}"${c?' class="'+c+'"':''}><span class="ms">${ic}</span>${t}</button>`;
 const m=document.createElement('div');m.id='aksi-mn';m.className='aksi-mn';m.setAttribute('role','menu');m._b=b;
 m.innerHTML=it('pvsp','flight_takeoff','Cetak SPPD')+it('ttdb','draw','TTD Belakang SPPD')+(f.includes('adm')?'<hr>'+it('ed','edit','Ubah'):'')+(f.includes('lon')?it('rn','format_list_numbered','Rapikan Nomor','o'):'')+(f.includes('sup')?it('dl','delete','Hapus','d'):'');
 document.body.appendChild(m);const r=b.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;let t=r.bottom+6;if(t+h>innerHeight-8)t=Math.max(8,r.top-h-6);
 m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';m.style.top=t+'px';
 m.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{m.remove();act(x.dataset.a,k,document.createElement('button'))});
 if(!window._aksiMn){window._aksiMn=1;const tutup=()=>{const e=document.getElementById('aksi-mn');if(e)e.remove()};document.addEventListener('click',e=>{const e2=document.getElementById('aksi-mn');if(e2&&!e2.contains(e.target)&&!e.target.closest('[data-mn]'))tutup()});addEventListener('scroll',tutup,true);addEventListener('resize',tutup);document.addEventListener('keydown',e=>{if(e.key==='Escape')tutup()})}}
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
function ttdbDlg(v,key){const SEK=['II','III','IV','V'],d=JSON.parse(JSON.stringify(v.data||{})),m=document.createElement('div');let mode='lengkap',on={a:false,b:false},sel='',P={a:{},b:{}};m.className='modal pvm';
 const val=(k,f)=>esc((d[k]&&d[k][f])||''),JB='<datalist id="tbj1"><option value="Camat '+esc(String(v.tujuan||'').replace(/^Kecamatan\s+/i,''))+'"><option value="Camat"><option value="Lurah"><option value="Kepala Desa"></datalist><datalist id="tbj2"><option value="Sekretaris Camat"><option value="Kepala Seksi Pemerintahan"><option value="Kepala Seksi Trantibum"><option value="Kepala Seksi Pelayanan Umum"><option value="Sekretaris Desa"></datalist>';
 m.innerHTML=`<div class="glass2 p-4 w-full" style="max-width:1180px;height:calc(92vh / var(--uz,1));display:flex;flex-direction:column"><div class="flex justify-between items-center mb-2 gap-2 flex-wrap"><b>TTD Belakang SPPD</b><div class="flex gap-2 flex-wrap items-center">
 <div class="tb-mode"><button data-m="lengkap" class="on">Cetak lengkap</button><button data-m="isian">Isian saja</button></div>
 <button class="btn" id="tbs"><span class="ms">save</span> Simpan</button><button class="btn2" id="tbx"><span class="ms">table_view</span> Excel</button><button class="btn2" id="tbp"><span class="ms">print</span> Cetak</button><button class="btn2" id="tbc">Tutup</button></div></div>
 <div class="pvtx" id="tbx2"></div>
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
 m.querySelector('#tbx').onclick=async()=>{baca();const b=m.querySelector('#tbx'),done=busy(b,'Membuat Excel…');try{const p=await run(()=>api('xlsSPB',S.t,key,d,mode==='isian','',...tt()),mode==='isian'?'Excel isian tanda tangan siap diunduh':'Excel Belakang SPPD siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 m.querySelector('#tbp').onclick=async()=>{baca();const b=m.querySelector('#tbp'),done=busy(b,'Menyiapkan cetak…');try{const p=await run(()=>api('xlsSPB',S.t,key,d,mode==='isian','pdf',...tt()),'Siap dicetak');if(p){const bin=atob(p.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const url=URL.createObjectURL(new Blob([u8],{type:'application/pdf'}));const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';f.src=url;f.onload=()=>{setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){window.open(url,'_blank')}},400)};document.body.appendChild(f);setTimeout(()=>{f.remove();URL.revokeObjectURL(url)},120000)}}finally{done()}};
 m.querySelector('#tbc').onclick=()=>{removeEventListener('resize',pas);m.remove()};
 // Opsi "Tambahkan tanda tangan" (laptop): TTD Kepala di kotak I (atas) dan/atau kotak VI (bawah), masing-masing saklar & posisi sendiri. Awalnya mati = tampilan, Excel & Cetak persis seperti biasa. Posisi disimpan terpisah dari Cetak SPPD.
 const tt=()=>on.a||on.b?[on.a?sel:'',on.a?(P.a[sel]||null):null,on.b?sel:'',on.b?(P.b[sel]||null):null]:['',null,'',null];
 if(matchMedia('(min-width:1024px)').matches){const tx=m.querySelector('#tbx2');let L=[],no=0,IM=[];const Q={a:{g:0,w:40,y:0},b:{g:0,w:40,y:0}},tm={a:0,b:0},NM={a:'Atas (kotak I)',b:'Bawah (kotak VI)'};
  const urut=async()=>{const q=++no,o=await run(()=>api('ttdbInfo',S.t,key,...tt()));if(o&&q===no)fr.srcdoc=PRINT_CSS+o.html};
  const kr=k=>`<div class="tx-k"><b>${NM[k]}</b><label for="txw${k}">Ukuran</label><input id="txw${k}" data-b="${k}" type="range" min="10" max="150" step="1" value="${Q[k].w}"><span id="txv${k}">${Q[k].w} mm</span><button type="button" data-b="${k}" data-k="w-" aria-label="Perkecil">−</button><button type="button" data-b="${k}" data-k="w+" aria-label="Perbesar">+</button><b>Geser</b><button type="button" data-b="${k}" data-k="l" aria-label="Geser ke kiri">←</button><button type="button" data-b="${k}" data-k="u" aria-label="Geser ke atas">↑</button><button type="button" data-b="${k}" data-k="d" aria-label="Geser ke bawah">↓</button><button type="button" data-b="${k}" data-k="r" aria-label="Geser ke kanan">→</button><button type="button" data-b="${k}" data-k="rs">Atur ulang</button></div>`;
  const sw=(k,t)=>`<button type="button" class="tx-sw" data-sw="${k}" role="switch" aria-checked="${on[k]}" aria-label="${t}"><span class="tx-tr"><span class="tx-kn"></span></span>${t}</button>`;
  const gbr=()=>{tx.innerHTML=sw('a','Tanda tangan atas (kotak I)')+sw('b','Tanda tangan bawah (kotak VI)')+(on.a||on.b?`<span class="tx-l">Pilih:</span>`+L.map(x=>`<span class="tx-w"><button type="button" class="tx-c${x.id===sel?' on':''}" data-i="${esc(x.id)}" aria-pressed="${x.id===sel}"><span class="tx-t"><img src="${esc(x.uri)}" alt=""></span><b>${esc(x.nama)}</b></button>${x.id!=='utama'?`<button type="button" class="tx-d" data-x="${esc(x.id)}" aria-label="Hapus ${esc(x.nama)}" title="Hapus">×</button>`:''}</span>`).join('')+`<button type="button" class="tx-c tx-n" id="txup">+ Unggah TTD baru</button>`+(sel?(on.a?kr('a'):'')+(on.b?kr('b'):'')+'<div class="tx-k"><small>Tarik tanda tangan di kertas untuk menggeser, tarik sudut kanan bawahnya untuk ukuran. Tersimpan untuk TTD ini (atas dan bawah sendiri-sendiri).</small></div>':''):'')};
  const sinkron=k=>{const r=m.querySelector('#txw'+k);if(r){r.value=Q[k].w;m.querySelector('#txv'+k).textContent=Q[k].w+' mm'}},terap=()=>{IM.forEach(im=>{const k=im.dataset.k==='1'?'b':'a',q=Q[k];im.style.left=`calc(50% - ${q.g}mm)`;im.style.width=q.w+'mm';im.style.top=`calc(${q.e||6.4}em + ${q.y}mm)`;sinkron(k)})},
   simpan=k=>{P[k][sel]={g:Q[k].g,w:Q[k].w,y:Q[k].y};const id=sel,v=P[k][sel];clearTimeout(tm[k]);tm[k]=setTimeout(()=>{try{api('ttdXPos',S.t,id,v,k==='a'?'b':'c').catch(()=>{})}catch(e){}},500)};
  const pasang=()=>{try{const d2=fr.contentDocument;IM=sel&&(on.a||on.b)?[...d2.querySelectorAll('img[data-k]')]:[];if(!IM.length)return;
   IM.forEach(im=>{const k=im.dataset.k==='1'?'b':'a',st=im.getAttribute('style'),mg=/left:calc\(50% - (-?[\d.]+)mm\)/.exec(st),mw=/width:([\d.]+)mm/.exec(st),my=/top:calc\(([\d.]+)em \+ (-?[\d.]+)mm\)/.exec(st);
    Q[k].g=mg?+mg[1]:0;Q[k].w=mw?+mw[1]:40;Q[k].y=my?+my[2]:0;Q[k].e=my?+my[1]:6.4;sinkron(k);
    im.style.pointerEvents='auto';im.style.cursor='move';im.style.outline='2px dashed #1f9d57';im.title='Tarik untuk menggeser; tarik sudut kanan bawah untuk ukuran';
    im.onmousemove=e=>{const r=im.getBoundingClientRect();im.style.cursor=e.clientX>r.right-14&&e.clientY>r.bottom-14?'nwse-resize':'move'};
    im.onmousedown=e=>{e.preventDefault();const q=Q[k],mm=25.4/96/(Number(d2.documentElement.style.zoom)||1),sx=e.clientX,sy=e.clientY,g0=q.g,y0=q.y,w0=q.w,r=im.getBoundingClientRect(),uk=e.clientX>r.right-14&&e.clientY>r.bottom-14;
     const mv=z=>{const dx=(z.clientX-sx)*mm,dy=(z.clientY-sy)*mm;if(uk)q.w=Math.max(10,Math.min(150,+(w0+dx*2).toFixed(1)));else{q.g=+(g0-dx).toFixed(1);q.y=+(y0+dy).toFixed(1)}terap()};
     const up=()=>{d2.removeEventListener('mousemove',mv);d2.removeEventListener('mouseup',up);simpan(k)};d2.addEventListener('mousemove',mv);d2.addEventListener('mouseup',up)}})}catch(e){}};
  fr.addEventListener('load',pasang);
  const ubah=async()=>{gbr();await urut()};
  tx.oninput=e=>{const k=e.target.dataset.b;if(k&&e.target.type==='range'){Q[k].w=+e.target.value;terap();simpan(k)}};
  tx.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.k){const k=b.dataset.b,a=b.dataset.k,q=Q[k];if(a==='rs'){delete P[k][sel];try{api('ttdXPos',S.t,sel,null,k==='a'?'b':'c').catch(()=>{})}catch(x){}await urut();return}
    if(a==='w-')q.w=Math.max(10,q.w-2);else if(a==='w+')q.w=Math.min(150,q.w+2);else if(a==='l')q.g=+(q.g+1).toFixed(1);else if(a==='r')q.g=+(q.g-1).toFixed(1);else if(a==='u')q.y=+(q.y-1).toFixed(1);else if(a==='d')q.y=+(q.y+1).toFixed(1);terap();simpan(k);return}
   if(b.dataset.sw){const k=b.dataset.sw;if(!on[k]&&!L.length){const l=await run(()=>api('ttdXList',S.t));if(!l)return;L=l}on[k]=!on[k];if((on.a||on.b)&&!sel&&L.length)sel=L[0].id;await ubah();return}
   if(b.dataset.i){sel=b.dataset.i;await ubah();return}
   if(b.dataset.x){const id=b.dataset.x;if(!await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus TTD ini?'))return;const l=await run(()=>api('ttdXDel',S.t,id),'TTD dihapus');if(!l)return;L=l;if(sel===id)sel=L.length?L[0].id:'';await ubah();return}
   if(b.id==='txup'){const inp=document.createElement('input');inp.type='file';inp.accept='image/png';inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(f.type!=='image/png'){toast('File harus berformat PNG',1);return}if(f.size>700*1024){toast('Ukuran file maksimal 700 KB',1);return}
     const done=busy(b,'Mengunggah…'),fr2=new FileReader();fr2.onload=async()=>{try{const l=await run(()=>api('ttdXSave',S.t,f.name.replace(/\.png$/i,''),fr2.result),'TTD tersimpan ✓');if(l){L=l;sel=L[L.length-1].id;await ubah()}}finally{done()}};fr2.readAsDataURL(f)};inp.click()}};
  gbr()}
}
function prev(v,key,fn){const m=document.createElement('div');m.className='modal pvm';
 const tp=fn==='kwiPdf'?'KWI':fn==='lapPdf'?'LAP':fn==='bkuPdf'?'BKU':fn==='rrpdPdf'?'RRPD':'ST',
 judul=fn==='pdfSPB'?'Cetak Belakang SPPD':fn==='pimPdfST'?'Cetak Surat Tugas Pimpinan':fn==='pimPdfSP'?'Cetak SPPD Pimpinan':fn==='pdfST'?'Cetak Surat Tugas':fn==='pdfSP'?'Cetak SPPD':tp==='KWI'?'Generate Kwitansi':tp==='LAP'?'Generate Laporan Perjalanan Dinas':tp==='BKU'?'Generate Buku Kas Umum (BKU)':tp==='RRPD'?'Generate RRPD':'Generate Surat Tugas dan SPPD',
 partial=fn==='pdfST'||fn==='pdfSP'||fn==='pdfSPB'||fn==='pimPdfST'||fn==='pimPdfSP'; // dokumen sebagian (ST saja / SPPD saja) tidak punya opsi Word/Edit di Docs
 m.innerHTML=`<div class="glass2 p-4 w-full" style="max-width:920px;height:calc(92vh / var(--uz,1));display:flex;flex-direction:column"><div class="flex justify-between items-center mb-2 gap-2 flex-wrap"><b>${judul}</b><div class="flex gap-2 flex-wrap"><button class="btn" id="dl" aria-label="Unduh PDF" title="Unduh PDF"><span class="ms pv-ico">download</span><span class="pv-lbl">Unduh PDF</span></button>${tp==='KWI'||tp==='LAP'||fn==='pdfSPB'||fn==='pdfST'||fn==='pdfSP'||fn==='pimPdfST'||fn==='pimPdfSP'?'<button class="btn2" id="dx" aria-label="Unduh Excel" title="Unduh Excel"><span class="ms">table_view</span> Excel</button>':''}${tp==='ST'&&fn!=='pdfSPB'?'<button class="btn2" id="wa" aria-label="Kirim ke WhatsApp" title="Kirim ke WhatsApp" style="color:#fff;background:#25D366;border-color:#25D366;padding-left:.7rem;padding-right:.7rem"><span class="ms">chat</span></button>':''}<button class="btn2" id="pr"><span class="ms">print</span> Cetak</button>${fn==='pdfST'&&!/^PIM:/.test(key)&&matchMedia('(min-width:1024px)').matches?'<button class="btn2" id="ps" aria-label="Cetak SPPD" title="Buka Cetak SPPD dari tugas ini"><span class="ms">description</span> Cetak SPPD</button>':''}${fn==='pdfSP'&&!/^PIM:/.test(key)?'<button class="btn2" id="tb" aria-label="TTD Belakang SPPD" title="TTD Belakang SPPD"><span class="ms">draw</span> TTD Belakang SPPD</button>':''}${fn==='pdfSPB'&&!/^PIM:/.test(key)?'<button class="btn2" id="pt" aria-label="Cetak dengan TTD" title="Cetak dengan TTD (tanpa CAP)"><span class="ms">draw</span> Cetak dengan TTD</button>':''}${partial||tp==='KWI'||tp==='LAP'?'':'<button class="btn2" id="dw"><span class="ms">description</span> Word</button><button class="btn2" id="dg"><span class="ms">edit</span> Edit di Docs</button>'}<button class="btn2" id="cl" aria-label="Tutup" title="Tutup"><span class="ms pv-ico">close</span><span class="pv-lbl">Tutup</span></button></div></div>${(fn==='pdfSP'||fn==='pdfST')&&!/^PIM:/.test(key)?'<div class="pvtx" id="tx"></div>':''}<iframe id="fr" title="${judul}" style="flex:1;border:0;border-radius:.5rem;background:#cfd8d3"></iframe></div>`;
 document.body.appendChild(m);if((/^pim/.test(fn||'')||/^PIM:/.test(key))&&$('#wa'))$('#wa').remove();$('#fr').srcdoc=PRINT_CSS+v+(tp==='ST'?'<style>@media print{img[alt=""][style*="pointer-events:none"]{visibility:hidden!important}}</style>':'')+(tp==='KWI'?'<style>@media print{@page{margin:8mm 0 16mm 0}tr{break-inside:avoid;page-break-inside:avoid}}</style>':'');$('#cl').onclick=()=>{removeEventListener('resize',pas);m.remove();if(S._animKey===key){S._animKey='';document.querySelectorAll('.lv-mata').forEach(e=>{if(e.dataset.kv===key||e.dataset.lv===key){e.classList.remove('lv-baru');void e.offsetWidth;e.classList.add('lv-baru')}})}}; // setelah Generate: ikon mata muncul memantul saat pratinjau ditutup
 // HP: halaman dokumen (lebar 216 mm) dikecilkan otomatis supaya SELURUH halaman terlihat seperti di PC - termasuk tanda tangan & CAP di sisi kanan
 const fr=$('#fr'),pas=()=>{try{const d=fr.contentDocument;if(!d||!d.documentElement)return;d.documentElement.style.zoom='';const lebar=Math.max(d.documentElement.scrollWidth,840),k=fr.clientWidth/lebar;d.documentElement.style.zoom=k<1?k.toFixed(3):''}catch(e){}};
 fr.addEventListener('load',()=>{pas();setTimeout(pas,300)});addEventListener('resize',pas);
 if($('#ps'))$('#ps').onclick=async()=>{const done=busy($('#ps'),'Menyiapkan SPPD…'),ov=ldxOverlay('Cetak SPPD…',['Mengambil data SPPD…','Menyusun SPPD tiap pegawai…','Memasang kop…','Hampir selesai…'],'SPPD siap ✓');let v;try{v=await run(()=>api('previewSP',S.t,key));if(v)prev(v,key,'pdfSP')}finally{ov(!!v);done()}}; // tombol Cetak SPPD di jendela Cetak Surat Tugas (laptop): membuka Cetak SPPD tugas yang sama
 if($('#pt'))$('#pt').onclick=async()=>{const done=busy($('#pt'),'Menyiapkan TTD…');try{const h=await run(()=>api('previewSPB',S.t,key,true));if(!h)return;
  const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-9999px;top:0;width:830px;height:1400px;border:0';
  f.onload=()=>{try{const w=f.contentWindow;w.focus();w.print()}catch(e){toast('Perangkat ini tidak mendukung cetak langsung.',1)}setTimeout(()=>f.remove(),60000)};
  f.srcdoc=PRINT_CSS+h;document.body.appendChild(f)}finally{done()}};
 $('#pr').onclick=()=>{try{const w=$('#fr').contentWindow;try{w.document.documentElement.style.zoom=''}catch(e){}w.focus();w.print();setTimeout(pas,500)}catch(e){toast('Perangkat ini tidak mendukung cetak langsung. Gunakan Unduh PDF lalu cetak dari situ.',1)}};
 if($('#dx'))$('#dx').onclick=async()=>{const done=busy($('#dx'),'Membuat Excel…'),spb=fn==='pdfSPB',lap=tp==='LAP',pim=/^pimPdf/.test(fn||''),stx=fn==='pdfST',spx=fn==='pdfSP';try{const p=pim?await run(()=>api('pimXlsx',S.t,key,fn==='pimPdfSP'?'sp':'st'),'Excel siap diunduh'):stx?await run(()=>api('stXlsx',S.t,key),'Excel Surat Tugas siap diunduh'):spx?await run(()=>api('spXlsx',S.t,key),'Excel SPPD siap diunduh'):await run(()=>api(spb?'xlsSPB':lap?'lapXlsx':'kwiXlsx',S.t,key),spb?'Excel Belakang SPPD siap diunduh':lap?'Excel Laporan siap diunduh':'Excel Kwitansi siap diunduh');if(p)dlXlsx(p)}finally{done()}}; // Kwitansi: Export Excel (menggantikan Word & Edit di Docs)
 if($('#dw'))$('#dw').onclick=async()=>{const done=busy($('#dw'),'Membuat Word…');try{const p=await run(()=>api('exportDoc',S.t,tp,key,'docx'),'Dokumen Word siap diunduh');if(p)dl('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,'+p.b64,p.name)}finally{done()}};
 if($('#dg'))$('#dg').onclick=async()=>{const done=busy($('#dg'),'Menyiapkan Docs…');try{const p=await run(()=>api('exportDoc',S.t,tp,key,'gdoc'),'Dokumen dibuat di Google Docs');if(!p)return;$('#dg').outerHTML=`<a class="btn2" href="${p.url}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px">Buka di Docs ↗</a>`;window.open(p.url,'_blank')}finally{done()}};
 // PDF disiapkan di LATAR BELAKANG begitu pratinjau terbuka (hanya Surat Tugas/SPPD), sehingga tombol Unduh PDF/Kirim WhatsApp langsung siap. Gagal diam-diam: tombol tetap bekerja seperti biasa.
 const pre=(fn==='pdfST'||fn==='pdfSP'||!fn)&&$('#dl')?api(fn||'pdf',S.t,key).catch(()=>null):null,getPdf=async()=>{const q=pre&&await pre;return q||api(fn||'pdf',S.t,key)};
 const pdfOv=()=>['ST','KWI','LAP'].includes(tp)?ldxOverlay('Membuat PDF…',['Menyusun dokumen…','Mengubah ke PDF…','Hampir selesai…'],'PDF siap ✓'):null; // animasi loading untuk Surat Tugas & SPPD
 if($('#wa'))$('#wa').onclick=async()=>{const done=busy($('#wa'),'Menyiapkan PDF…'),ov=pdfOv();let p;try{p=await run(()=>fn==='pdfST'?getPdf():api(fn||'pdf',S.t,key,true));if(p)stWaDlg(p,key)}finally{if(ov)ov(!!p);done()}};
 if($('#dl'))$('#dl').onclick=async()=>{const done=busy($('#dl'),'Membuat PDF…'),ov=pdfOv();let p;try{p=await run(()=>getPdf(),'PDF siap diunduh');if(!p)return;const A=document.createElement('a');A.href='data:application/pdf;base64,'+p.b64;A.download=p.name;document.body.appendChild(A);A.click();A.remove()}finally{if(ov)ov(!!p);done()}};
 if($('#tb'))$('#tb').onclick=async()=>{const done=busy($('#tb'),'Menyiapkan…');try{const v=await run(()=>api('ttdbInfo',S.t,key));if(v)ttdbDlg(v,key)}finally{done()}}; // Cetak SPPD (laptop): buka TTD Belakang SPPD
 // Cetak SPPD (laptop): saklar "Tambahkan tanda tangan" + pilihan TTD. Awalnya mati = pratinjau & PDF persis seperti biasa.
 if(fn==='pdfSP'&&!/^PIM:/.test(key)&&$('#tx')&&matchMedia('(min-width:1024px)').matches){const tx=$('#tx');let L=[],on=false,sel='',no=0,P={},G=0,W=40,Y=0,IM=[],tm=0;
  const urut=async()=>{const q=++no,h=await run(()=>api('previewSP',S.t,key,on&&sel?sel:'',on&&sel?(P[sel]||null):null));if(h&&q===no)$('#fr').srcdoc=PRINT_CSS+h};
  const gbr=()=>{tx.innerHTML=`<button type="button" class="tx-sw" id="txon" role="switch" aria-checked="${on}" aria-label="Tambahkan tanda tangan"><span class="tx-tr"><span class="tx-kn"></span></span>Tambahkan tanda tangan</button>`+(on?`<span class="tx-l">Pilih:</span>`+L.map(x=>`<span class="tx-w"><button type="button" class="tx-c${x.id===sel?' on':''}" data-i="${esc(x.id)}" aria-pressed="${x.id===sel}"><span class="tx-t"><img src="${esc(x.uri)}" alt=""></span><b>${esc(x.nama)}</b></button>${x.id!=='utama'?`<button type="button" class="tx-d" data-x="${esc(x.id)}" aria-label="Hapus ${esc(x.nama)}" title="Hapus">×</button>`:''}</span>`).join('')+`<button type="button" class="tx-c tx-n" id="txup">+ Unggah TTD baru</button>`+(sel?`<div class="tx-k"><label for="txw">Ukuran</label><input id="txw" type="range" min="10" max="150" step="1" value="${W}"><span id="txwv">${W} mm</span><button type="button" data-k="w-" aria-label="Perkecil">−</button><button type="button" data-k="w+" aria-label="Perbesar">+</button><b>Geser</b><button type="button" data-k="l" aria-label="Geser ke kiri">←</button><button type="button" data-k="u" aria-label="Geser ke atas">↑</button><button type="button" data-k="d" aria-label="Geser ke bawah">↓</button><button type="button" data-k="r" aria-label="Geser ke kanan">→</button><button type="button" data-k="rs">Atur ulang</button><small>Tarik tanda tangan di kertas untuk menggeser, tarik sudut kanan bawahnya untuk mengubah ukuran. Tersimpan untuk TTD ini.</small></div>`:''):'')};
  const sinkron=()=>{const r=$('#txw');if(r){r.value=W;$('#txwv').textContent=W+' mm'}},terap=()=>{IM.forEach(im=>{im.style.left=`calc(50% - ${G}mm)`;im.style.width=W+'mm';im.style.top=`calc(1.5lh + ${Y}mm)`});sinkron()},
   simpan=()=>{P[sel]={g:G,w:W,y:Y};const id=sel,v=P[sel];clearTimeout(tm);tm=setTimeout(()=>{try{api('ttdXPos',S.t,id,v).catch(()=>{})}catch(e){}},500)}; // posisi & ukuran tersimpan untuk TTD ini (Admin); selain Admin hanya berlaku di jendela ini
  const pasang=()=>{try{const d=$('#fr').contentDocument;IM=on&&sel?[...d.querySelectorAll('img[style*="pointer-events:none"]')]:[];if(!IM.length)return;
   const st=IM[0].getAttribute('style'),mg=/left:calc\(50% - (-?[\d.]+)mm\)/.exec(st),mw=/width:([\d.]+)mm/.exec(st),my=/top:calc\(1\.5lh \+ (-?[\d.]+)mm\)/.exec(st);
   G=mg?+mg[1]:0;W=mw?+mw[1]:40;Y=my?+my[1]:0;sinkron();
   const gy=d.createElement('style');gy.textContent='@media print{img[style*="pointer-events"]{outline:none!important}}';d.body.appendChild(gy);
   IM.forEach(im=>{im.style.pointerEvents='auto';im.style.cursor='move';im.style.outline='2px dashed #1f9d57';im.title='Tarik untuk menggeser; tarik sudut kanan bawah untuk ukuran';
    im.onmousemove=e=>{const r=im.getBoundingClientRect();im.style.cursor=e.clientX>r.right-14&&e.clientY>r.bottom-14?'nwse-resize':'move'};
    im.onmousedown=e=>{e.preventDefault();const mm=25.4/96/(Number(d.documentElement.style.zoom)||1),sx=e.clientX,sy=e.clientY,g0=G,y0=Y,w0=W,r=im.getBoundingClientRect(),uk=e.clientX>r.right-14&&e.clientY>r.bottom-14;
     const mv=q=>{const dx=(q.clientX-sx)*mm,dy=(q.clientY-sy)*mm;if(uk)W=Math.max(10,Math.min(150,+(w0+dx*2).toFixed(1)));else{G=+(g0-dx).toFixed(1);Y=+(y0+dy).toFixed(1)}terap()};
     const up=()=>{d.removeEventListener('mousemove',mv);d.removeEventListener('mouseup',up);simpan()};d.addEventListener('mousemove',mv);d.addEventListener('mouseup',up)}})}catch(e){}};
  $('#fr').addEventListener('load',pasang);
  const ubah=async()=>{gbr();await urut()};
  tx.oninput=e=>{if(e.target.id==='txw'){W=+e.target.value;terap();simpan()}};
  tx.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.k){const k=b.dataset.k;if(k==='rs'){delete P[sel];try{api('ttdXPos',S.t,sel,null).catch(()=>{})}catch(x){}await urut();return}
    if(k==='w-')W=Math.max(10,W-2);else if(k==='w+')W=Math.min(150,W+2);else if(k==='l')G=+(G+1).toFixed(1);else if(k==='r')G=+(G-1).toFixed(1);else if(k==='u')Y=+(Y-1).toFixed(1);else if(k==='d')Y=+(Y+1).toFixed(1);terap();simpan();return}
   if(b.id==='txon'){if(!on&&!L.length){const l=await run(()=>api('ttdXList',S.t));if(!l)return;L=l}on=!on;if(on&&!sel&&L.length)sel=L[0].id;await ubah();return}
   if(b.dataset.i){sel=b.dataset.i;await ubah();return}
   if(b.dataset.x){const id=b.dataset.x;if(!await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus TTD ini?'))return;const l=await run(()=>api('ttdXDel',S.t,id),'TTD dihapus');if(!l)return;L=l;if(sel===id)sel=L.length?L[0].id:'';await ubah();return}
   if(b.id==='txup'){const inp=document.createElement('input');inp.type='file';inp.accept='image/png';inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(f.type!=='image/png'){toast('File harus berformat PNG',1);return}if(f.size>700*1024){toast('Ukuran file maksimal 700 KB',1);return}
     const done=busy(b,'Mengunggah…'),fr2=new FileReader();fr2.onload=async()=>{try{const l=await run(()=>api('ttdXSave',S.t,f.name.replace(/\.png$/i,''),fr2.result),'TTD tersimpan ✓');if(l){L=l;sel=L[L.length-1].id;await ubah()}}finally{done()}};fr2.readAsDataURL(f)};inp.click()}};
  gbr();
  $('#dl').onclick=async()=>{const done=busy($('#dl'),'Membuat PDF…'),ov=pdfOv();let p;try{p=await run(()=>on&&sel?api('pdfSP',S.t,key,false,sel,P[sel]||null):getPdf(),'PDF siap diunduh');if(!p)return;dl('data:application/pdf;base64,'+p.b64,p.name)}finally{if(ov)ov(!!p);done()}}}
 // Cetak Surat Tugas (laptop): saklar "Tambahkan tanda tangan" + pilihan TTD. Awalnya mati = pratinjau & PDF persis seperti biasa.
 if(fn==='pdfST'&&!/^PIM:/.test(key)&&$('#tx')&&matchMedia('(min-width:1024px)').matches){const tx=$('#tx');let L=[],on=false,sel='',no=0,P={},G=0,W=40,Y=0,IM=[],tm=0;
  const CH={},urut=async()=>{const q=++no,kc=on&&sel?sel+JSON.stringify(P[sel]||null):'',h=CH[kc]||await run(()=>api('previewST',S.t,key,on&&sel?sel:'',on&&sel?(P[sel]||null):null));if(h)CH[kc]=h;if(h&&q===no)$('#fr').srcdoc=PRINT_CSS+h+(on?'':'<style>@media print{img[alt=""][style*="pointer-events:none"]{visibility:hidden!important}}</style>')};
  const gbr=()=>{tx.innerHTML=`<button type="button" class="tx-sw" id="txon" role="switch" aria-checked="${on}" aria-label="Tambahkan tanda tangan"><span class="tx-tr"><span class="tx-kn"></span></span>Tambahkan tanda tangan</button>`+(on?`<span class="tx-l">Pilih:</span>`+L.map(x=>`<span class="tx-w"><button type="button" class="tx-c${x.id===sel?' on':''}" data-i="${esc(x.id)}" aria-pressed="${x.id===sel}"><span class="tx-t"><img src="${esc(x.uri)}" alt=""></span><b>${esc(x.nama)}</b></button>${x.id!=='utama'?`<button type="button" class="tx-d" data-x="${esc(x.id)}" aria-label="Hapus ${esc(x.nama)}" title="Hapus">×</button>`:''}</span>`).join('')+`<button type="button" class="tx-c tx-n" id="txup">+ Unggah TTD baru</button>`+(sel?`<div class="tx-k"><label for="txw">Ukuran</label><input id="txw" type="range" min="10" max="150" step="1" value="${W}"><span id="txwv">${W} mm</span><button type="button" data-k="w-" aria-label="Perkecil">−</button><button type="button" data-k="w+" aria-label="Perbesar">+</button><b>Geser</b><button type="button" data-k="l" aria-label="Geser ke kiri">←</button><button type="button" data-k="u" aria-label="Geser ke atas">↑</button><button type="button" data-k="d" aria-label="Geser ke bawah">↓</button><button type="button" data-k="r" aria-label="Geser ke kanan">→</button><button type="button" data-k="rs">Atur ulang</button><small>Tarik tanda tangan di kertas untuk menggeser, tarik sudut kanan bawahnya untuk mengubah ukuran. Tersimpan untuk TTD ini.</small></div>`:''):'')};
  const sinkron=()=>{const r=$('#txw');if(r){r.value=W;$('#txwv').textContent=W+' mm'}},terap=()=>{IM.forEach(im=>{im.style.left=`calc(50% - ${G}mm)`;im.style.width=W+'mm';im.style.top=`calc(1.5lh + ${Y}mm)`});sinkron()},
   simpan=()=>{P[sel]={g:G,w:W,y:Y};const id=sel,v=P[sel];clearTimeout(tm);tm=setTimeout(()=>{try{api('ttdXPos',S.t,id,v,'s').catch(()=>{})}catch(e){}},500)}; // posisi & ukuran tersimpan untuk TTD ini (Admin); selain Admin hanya berlaku di jendela ini
  const pasang=()=>{try{const d=$('#fr').contentDocument;IM=on&&sel?[...d.querySelectorAll('img[style*="pointer-events:none"]')]:[];if(!IM.length)return;
   const st=IM[0].getAttribute('style'),mg=/left:calc\(50% - (-?[\d.]+)mm\)/.exec(st),mw=/width:([\d.]+)mm/.exec(st),my=/top:calc\(1\.5lh \+ (-?[\d.]+)mm\)/.exec(st);
   G=mg?+mg[1]:0;W=mw?+mw[1]:40;Y=my?+my[1]:0;sinkron();
   const gy=d.createElement('style');gy.textContent='@media print{img[style*="pointer-events"]{outline:none!important}}';d.body.appendChild(gy);
   IM.forEach(im=>{im.style.pointerEvents='auto';im.style.cursor='move';im.style.outline='2px dashed #1f9d57';im.title='Tarik untuk menggeser; tarik sudut kanan bawah untuk ukuran';
    im.onmousemove=e=>{const r=im.getBoundingClientRect();im.style.cursor=e.clientX>r.right-14&&e.clientY>r.bottom-14?'nwse-resize':'move'};
    im.onmousedown=e=>{e.preventDefault();const mm=25.4/96/(Number(d.documentElement.style.zoom)||1),sx=e.clientX,sy=e.clientY,g0=G,y0=Y,w0=W,r=im.getBoundingClientRect(),uk=e.clientX>r.right-14&&e.clientY>r.bottom-14;
     const mv=q=>{const dx=(q.clientX-sx)*mm,dy=(q.clientY-sy)*mm;if(uk)W=Math.max(10,Math.min(150,+(w0+dx*2).toFixed(1)));else{G=+(g0-dx).toFixed(1);Y=+(y0+dy).toFixed(1)}terap()};
     const up=()=>{d.removeEventListener('mousemove',mv);d.removeEventListener('mouseup',up);simpan()};d.addEventListener('mousemove',mv);d.addEventListener('mouseup',up)}})}catch(e){}};
  $('#fr').addEventListener('load',pasang);
  const ubah=async()=>{gbr();await urut()};
  tx.oninput=e=>{if(e.target.id==='txw'){W=+e.target.value;terap();simpan()}};
  tx.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.k){const k=b.dataset.k;if(k==='rs'){delete P[sel];try{api('ttdXPos',S.t,sel,null,'s').catch(()=>{})}catch(x){}await urut();return}
    if(k==='w-')W=Math.max(10,W-2);else if(k==='w+')W=Math.min(150,W+2);else if(k==='l')G=+(G+1).toFixed(1);else if(k==='r')G=+(G-1).toFixed(1);else if(k==='u')Y=+(Y-1).toFixed(1);else if(k==='d')Y=+(Y+1).toFixed(1);terap();simpan();return}
   if(b.id==='txon'){if(!on&&!L.length){on=true;sel=sel||'utama';gbr();const[l]=await Promise.all([run(()=>api('ttdXList',S.t)),urut()]);if(!l){on=false;sel='';await ubah();return}L=l;if(!L.some(x=>x.id===sel))sel=L.length?L[0].id:'';await ubah();return}on=!on;if(on&&!sel&&L.length)sel=L[0].id;await ubah();return}
   if(b.dataset.i){sel=b.dataset.i;await ubah();return}
   if(b.dataset.x){const id=b.dataset.x;if(!await confirmDlg('Peringatan!! Data yang dihapus tidak bisa dipulihkan kembali.\n\nHapus TTD ini?'))return;const l=await run(()=>api('ttdXDel',S.t,id),'TTD dihapus');if(!l)return;L=l;if(sel===id)sel=L.length?L[0].id:'';await ubah();return}
   if(b.id==='txup'){const inp=document.createElement('input');inp.type='file';inp.accept='image/png';inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(f.type!=='image/png'){toast('File harus berformat PNG',1);return}if(f.size>700*1024){toast('Ukuran file maksimal 700 KB',1);return}
     const done=busy(b,'Mengunggah…'),fr2=new FileReader();fr2.onload=async()=>{try{const l=await run(()=>api('ttdXSave',S.t,f.name.replace(/\.png$/i,''),fr2.result),'TTD tersimpan ✓');if(l){L=l;sel=L[L.length-1].id;await ubah()}}finally{done()}};fr2.readAsDataURL(f)};inp.click()}};
  gbr();
  $('#dl').onclick=async()=>{const done=busy($('#dl'),'Membuat PDF…'),ov=pdfOv();let p;try{p=await run(()=>on&&sel?api('pdfST',S.t,key,sel,P[sel]||null):getPdf(),'PDF siap diunduh');if(!p)return;dl('data:application/pdf;base64,'+p.b64,p.name)}finally{if(ov)ov(!!p);done()}}}
}
// ---------- Kirim Surat Tugas ke WhatsApp ----------
// HP: file PDF dibagikan langsung lewat menu Bagikan (pilih WhatsApp). Komputer/peramban lama: PDF diunduh + WhatsApp dibuka dengan pesan ringkas, lalu PDF dilampirkan manual.
function stWaTeks(noST){const rs=(S.d||[]).filter(r=>r.NoST===noST),x=rs[0];if(!x)return'Surat Tugas Nomor: '+noST;
 const tg=x.Berangkat===x.Kembali?idnF(x.Berangkat):idnF(x.Berangkat)+' s.d. '+idnF(x.Kembali);
 return`*SURAT TUGAS*\nNomor: ${noST}\nTanggal: ${idnF(x.TglST)}\n\nMaksud: ${x.Maksud}\nTujuan: ${x.Tujuan}\nWaktu: ${tg} (${x.Lama} hari)\n\nPetugas (${rs.length} orang):\n${rs.map((r,i)=>(i+1)+'. '+r.Nama).join('\n')}\n\nFile PDF Surat Tugas terlampir.\n_${S.nama}${S.bidang?' - Bidang '+S.bidang:''}_`}
function stWaDlg(p,noST){const bin=atob(p.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
 const file=new File([u8],p.name,{type:'application/pdf'}),teks=stWaTeks(noST);let bisaFile=false;try{bisaFile=!!(navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
 const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg" style="max-height:calc(92vh / var(--uz,1));overflow:auto"><h2 class="text-lg font-bold">Kirim Surat Tugas ke WhatsApp</h2>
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
 m.innerHTML=`<div class="glass2 p-5 w-full" style="max-width:980px;max-height:calc(92vh / var(--uz,1));overflow:auto"><div class="flex justify-between items-start gap-3 flex-wrap"><div><h2 class="text-lg font-bold">Detail Perjalanan Dinas — ${badge(x.Bidang)} ${y}</h2>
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
// ---------- CMS (Cash Management System) - khusus Super Admin: rekap pembayaran petugas dari Kwitansi terbit + nomor rekening Bank NTT ----------
const cmsRpf=n=>'Rp '+Math.round(n).toLocaleString('en-US');
const cmsNama=k=>'Kwitansi '+(k.nama||k.nomor||('No. '+k.no));
async function cmsV(){
 const y=String(S.yr||new Date().getFullYear()),F=S.cmsF=S.cmsF||{dari:y+'-01-01',sampai:y+'-12-31',pagu:store.get('sppd_cms_pagu')||''};S.cmsTab=S.cmsTab||'org';
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">CMS - Cash Management System</h1>
 <p class="text-xs mb-3" style="color:var(--text-2)">Rekap pembayaran petugas dari <b>Kwitansi yang sudah terbit</b>, lengkap dengan nomor rekening Bank NTT. Khusus Super Admin dan Bendahara.</p>
 <div class="glass p-4 mb-4" style="position:relative;z-index:20"><div class="flex gap-3 flex-wrap items-end cms-f">
  <div><label for="cmd1">Dari tanggal</label><input id="cmd1" type="date" class="inp" value="${esc(F.dari)}"></div>
  <div><label for="cmd2">Sampai tanggal</label><input id="cmd2" type="date" class="inp" value="${esc(F.sampai)}"></div>
  <div class="cms-w"><label for="cmpg">Pagu (Rp)</label><input id="cmpg" class="inp" inputmode="numeric" placeholder="mis. 25800000" value="${esc(F.pagu)}" style="width:160px"></div>
  <div class="cms-w" style="position:relative"><label>Kwitansi terbit</label><button class="btn2" id="cmkb" type="button" aria-haspopup="listbox" style="min-width:250px;text-align:left" disabled>Memuat…</button><div id="cmkd" class="glass2" style="display:none;position:absolute;z-index:30;top:100%;left:0;margin-top:6px;width:min(440px,92vw);max-height:340px;overflow:auto;padding:0;background:var(--opt-bg,#15232e);border-radius:1rem"></div></div>
  <div class="cms-w cms-act"><button class="btn" id="cmgo">Tampilkan</button><button class="btn2" id="cmxl"><span class="ms">download</span> Unduh Excel</button><button class="btn2" id="cmcsv" title="File CSV untuk unggah massal CMS Bank NTT"><span class="ms">account_balance</span> CSV Bank NTT</button></div></div></div>
 <div id="cmres"><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat data kwitansi…</div></div>`;
 const baca=()=>{F.dari=$('#cmd1').value;F.sampai=$('#cmd2').value;F.pagu=$('#cmpg').value.replace(/\D/g,'');store.set('sppd_cms_pagu',F.pagu)};
 $('#cmgo').onclick=()=>{baca();S.cmsSel=null;cmsLoad(true)};
 $('#cmpg').oninput=()=>{baca();clearTimeout(S._cmpgT);S._cmpgT=setTimeout(()=>{if(S.cmsD&&$('#cmres'))cmsRender()},120)};
 $('#cmkb').onclick=e=>{e.stopPropagation();const d=$('#cmkd');d.style.display=d.style.display==='block'?'none':'block'};
 if(!S._cmsDoc){S._cmsDoc=1;document.addEventListener('click',e=>{const d=document.getElementById('cmkd');if(d&&d.style.display==='block'&&!d.contains(e.target))d.style.display='none'})}
 $('#cmxl').onclick=async()=>{baca();if(F.dari&&F.sampai&&F.dari>F.sampai)return warnToast('Tanggal awal tidak boleh setelah tanggal akhir.');const d=S.cmsD,sel=S.cmsSel;if(d&&sel&&!sel.size)return warnToast('Pilih minimal satu kwitansi.');const done=busy($('#cmxl'),'Membuat Excel…');try{const p=await run(()=>api('cmsExportXlsx',S.t,F.dari,F.sampai,Number(F.pagu)||0,d&&sel&&sel.size<d.kw.length?[...sel]:[]),'Excel CMS siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 $('#cmcsv').onclick=async()=>{baca();if(F.dari&&F.sampai&&F.dari>F.sampai)return warnToast('Tanggal awal tidak boleh setelah tanggal akhir.');const d=S.cmsD,sel=S.cmsSel;if(d&&sel&&!sel.size)return warnToast('Pilih minimal satu kwitansi.');const done=busy($('#cmcsv'),'Membuat CSV…');try{const p=await run(()=>api('cmsExportCsv',S.t,F.dari,F.sampai,d&&sel&&sel.size<d.kw.length?[...sel]:[]));if(p){dl('data:text/csv;base64,'+p.b64,p.name);toast('CSV Bank NTT siap: '+p.baris+' baris, total Rp '+Number(p.total).toLocaleString('id-ID'));if(p.lewat&&p.lewat.length)warnToast('Dilewati karena belum ada nomor rekening: '+p.lewat.join(', '))}}finally{done()}};
 if(S.cmsD&&S.cmsD._k===F.dari+'|'+F.sampai)cmsRender();cmsLoad()}
async function cmsLoad(segar){const F=S.cmsF;if(F.dari&&F.sampai&&F.dari>F.sampai)return warnToast('Tanggal awal tidak boleh setelah tanggal akhir.');
 const r=await run(()=>api('cmsData',S.t,F.dari,F.sampai,segar?1:0));if(!r||S.view!=='cms')return;r._k=F.dari+'|'+F.sampai;S.cmsD=r;
 const ada=new Set(r.kw.map(k=>k.id));S.cmsSel=S.cmsSel?new Set([...S.cmsSel].filter(i=>ada.has(i))):ada;cmsRender()}
function cmsKdRender(){const d=S.cmsD,sel=S.cmsSel,kd=$('#cmkd'),kb=$('#cmkb');if(!d||!kd||!kb)return;const n=d.kw.length,all=n&&sel.size===n;
 kb.disabled=!n;kb.textContent=(!n?'Tidak ada kwitansi terbit':all?'Semua kwitansi ('+n+')':sel.size+' dari '+n+' kwitansi dipilih')+' ▾';
 kd.innerHTML=`<label class="flex items-center gap-2 p-3" style="cursor:pointer;font-weight:700;position:sticky;top:0;background:var(--opt-bg,#15232e);border-bottom:1px solid var(--line,#ffffff22)"><input type="checkbox" id="cmka" ${all?'checked':''}> Pilih semua kwitansi terbit<span style="margin-left:auto">${sel.size}/${n}</span></label>`
  +d.kw.map((k,i)=>`<label class="flex items-center gap-2 p-3" style="cursor:pointer;border-bottom:1px solid var(--line,#ffffff14)"><input type="checkbox" class="cmkc" value="${esc(k.id)}" ${sel.has(k.id)?'checked':''}><div style="min-width:0;flex:1"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(cmsNama(k))}"><b>${esc(cmsNama(k))}</b></div><small style="color:var(--text-2)">${k.tgl?'Tanggal '+idnF(k.tgl):'(tanggal kosong)'} · ${k.orang} orang</small></div><b style="white-space:nowrap">${cmsRpf(k.total)}</b></label>`).join('');
 $('#cmka').onchange=e=>{S.cmsSel=e.target.checked?new Set(d.kw.map(k=>k.id)):new Set();cmsRender()};
 kd.querySelectorAll('.cmkc').forEach(c=>c.onchange=()=>{c.checked?sel.add(c.value):sel.delete(c.value);cmsRender()})}
function cmsKwDlg(id){const d=S.cmsD;if(!d)return;const k=d.kw.find(x=>x.id===id);if(!k)return;const L=d.det.filter(x=>x.kid===id),tot=L.reduce((a,x)=>a+x.jumlah,0),kn='style="background:#FFF2CC;color:#5b4500"';
 const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-3xl" style="max-height:90vh;overflow:auto"><h2 class="text-lg font-bold">${esc(cmsNama(k))}</h2><small style="color:var(--text-2)">${k.tgl?idnF(k.tgl):'(tanggal kosong)'} · Nomor bukti ${esc(k.nomor||'-')} · ${k.orang} orang</small>
 <div class="overflow-x-auto mt-4"><table class="w-full cms-tb"><thead><tr><th>No</th><th>Nama</th><th>Nomor Rekening</th><th>Hari</th><th>Tarif/Hari</th><th>Jumlah</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td class="t" data-l="No">${i+1}</td><td class="t" data-l="Nama">${esc(x.nama)}</td><td class="t" data-l="Nomor Rekening"${x.rek?'':' '+kn}>${esc(x.rek||'belum ada')}</td><td class="t" data-l="Hari">${x.hari}</td><td class="t" data-l="Tarif/Hari">${cmsRpf(x.tarif)}</td><td class="t" data-l="Jumlah">${cmsRpf(x.jumlah)}</td></tr>`).join('')}<tr><td class="t tl" colspan="5"><b>Total</b></td><td class="t" data-l="Total"><b>${cmsRpf(tot)}</b></td></tr></tbody></table></div>
 <div class="flex justify-end mt-4"><button class="btn" id="ckx">Tutup</button></div></div>`;document.body.appendChild(m);
 m.onclick=e=>{if(e.target===m)m.remove()};$('#ckx').onclick=()=>m.remove()}
function cmsRender(){const d=S.cmsD,F=S.cmsF,box=$('#cmres');if(!d||!box)return;const sel=S.cmsSel,wasOpen=$('#cmkd')&&$('#cmkd').style.display==='block',sc=$('#cmkd')?$('#cmkd').scrollTop:0;
 const kw=d.kw.filter(k=>sel.has(k.id)),det=d.det.filter(x=>sel.has(x.kid)),total=det.reduce((a,x)=>a+x.jumlah,0),O={};
 det.forEach(x=>{const k=x.nip||x.nama,o=O[k]=O[k]||{nama:x.nama,rek:x.rek,kali:0,hari:0,total:0};o.kali++;o.hari+=x.hari;o.total+=x.jumlah});
 const org=Object.values(O).sort((a,b)=>a.nama.localeCompare(b.nama)),tanpa=org.filter(o=>!o.rek).map(o=>o.nama);
 const pg=Number(F.pagu)||0,sisa=pg-total,tab='kw'; // tampilan Rekap per Orang & Detail dihapus: hanya Rekap per Kwitansi (klik baris = rincian)
 const kartu=(a,b,w)=>`<div class="glass p-3 cms-k" style="flex:1;min-width:170px"><small style="color:var(--text-2)">${a}</small><div class="text-lg font-bold"${w?` style="color:var(--red)"`:''}>${b}</div></div>`;
 const tb=(k,l)=>`<button class="${tab===k?'btn':'btn2'}" data-ct="${k}">${l}</button>`;
 let h=`<div class="flex gap-3 flex-wrap mb-3">${kartu('Pagu',pg?cmsRpf(pg):'-')}${kartu('Total realisasi',cmsRpf(total))}${kartu(sisa<0?'Kelebihan':'Sisa pagu',pg?cmsRpf(Math.abs(sisa)):'-',sisa<0)}${kartu('Realisasi / pagu',pg?(total/pg*100).toFixed(1)+'%':'-')}${kartu('Kwitansi',kw.length)}${kartu('Orang',org.length)}</div>`;
 if(!d.adaRek)h+=`<div class="glass p-3 mb-3" style="border:1px solid var(--red)"><b>Sheet REKENING_PETUGAS belum ada.</b> Import dulu file rekening ke spreadsheet Database SPD (sebagai sheet baru), supaya nomor rekening muncul.</div>`;
 else if(tanpa.length)h+=`<div class="glass p-3 mb-3" style="border:1px solid #d4a017"><b>${tanpa.length} petugas belum punya nomor rekening:</b> ${tanpa.map(esc).join('; ')}. Tambahkan di sheet REKENING_PETUGAS (kolom NIP, Nama, Bank, No. Rekening, Atas Nama).</div>`;
 h+=`<div class="glass p-2 overflow-x-auto">`;
 const kn='style="background:#FFF2CC;color:#5b4500"';
 if(!det.length)h+=`<div class="p-4" style="color:var(--text-2)">${d.kw.length?'Belum ada kwitansi yang dipilih. Centang di dropdown Kwitansi terbit.':'Tidak ada kwitansi terbit pada periode ini. Kwitansi dihitung bila tarifnya sudah diisi di menu Cetak Kwitansi.'}</div>`;
 else if(tab==='org')h+=`<table class="w-full cms-tb" style="min-width:720px"><thead><tr><th>No</th><th>Nama</th><th>Nomor Rekening</th><th>Total Hari</th><th>Total Diterima</th></tr></thead><tbody>${org.map((o,i)=>`<tr><td class="t" data-l="No">${i+1}</td><td class="t" data-l="Nama"><b>${esc(o.nama)}</b></td><td class="t" data-l="Nomor Rekening"${o.rek?'':' '+kn}>${o.rek?esc(o.rek):'<small>belum ada</small>'}</td><td class="t" data-l="Total Hari">${o.hari}</td><td class="t" data-l="Total Diterima">${cmsRpf(o.total)}</td></tr>`).join('')}<tr><td class="t"></td><td class="t" data-l="Nama"><b>TOTAL</b></td><td class="t"></td><td class="t" data-l="Total Hari"><b>${org.reduce((a,o)=>a+o.hari,0)}</b></td><td class="t" data-l="Total Diterima"><b>${cmsRpf(total)}</b></td></tr></tbody></table>`;
 else if(tab==='kw')h+=`<table class="w-full cms-tb" style="min-width:700px"><thead><tr><th>No</th><th>Nama Kwitansi</th><th>Tanggal</th><th>Nomor Bukti</th><th>Jumlah Orang</th><th>Total Kwitansi</th></tr></thead><tbody>${kw.map((k,i)=>`<tr data-kd="${esc(k.id)}" style="cursor:pointer" title="Klik untuk melihat rincian"><td class="t" data-l="No">${i+1}</td><td class="t" data-l="Nama Kwitansi"><b>${esc(cmsNama(k))}</b> <span class="ms" style="font-size:15px;opacity:.6">visibility</span></td><td class="t" data-l="Tanggal"${k.tgl?'':' '+kn}>${k.tgl?idnF(k.tgl):'<small>tanggal kosong</small>'}</td><td class="t" data-l="Nomor Bukti">${esc(k.nomor||'-')}</td><td class="t" data-l="Jumlah Orang">${k.orang}</td><td class="t" data-l="Total Kwitansi">${cmsRpf(k.total)}</td></tr>`).join('')}<tr><td class="t" data-l="Total"><b>TOTAL</b></td><td class="t"></td><td class="t"></td><td class="t"></td><td class="t" data-l="Jumlah Orang"><b>${kw.reduce((a,k)=>a+k.orang,0)}</b></td><td class="t" data-l="Total Kwitansi"><b>${cmsRpf(total)}</b></td></tr></tbody></table>`;
 else h+=`<table class="w-full cms-tb" style="min-width:900px"><thead><tr><th>Kwitansi</th><th>Tanggal</th><th>Nama</th><th>Nomor Rekening</th><th>Hari</th><th>Tarif/Hari</th><th>Jumlah</th></tr></thead><tbody>${det.map(x=>`<tr><td class="t" data-l="Kwitansi">${esc('Kwitansi '+(x.nama_kw||x.nomor||x.no))}</td><td class="t" data-l="Tanggal"${x.tgl?'':' '+kn}>${x.tgl?idn(x.tgl):'-'}</td><td class="t" data-l="Nama">${esc(x.nama)}</td><td class="t" data-l="Nomor Rekening"${x.rek?'':' '+kn}>${esc(x.rek||'-')}</td><td class="t" data-l="Hari">${x.hari}</td><td class="t" data-l="Tarif/Hari">${cmsRpf(x.tarif)}</td><td class="t" data-l="Jumlah">${cmsRpf(x.jumlah)}</td></tr>`).join('')}</tbody></table>`;
 box.innerHTML=h+'</div>';box.querySelectorAll('[data-kd]').forEach(tr=>tr.onclick=()=>cmsKwDlg(tr.dataset.kd));
 cmsKdRender();if(wasOpen&&$('#cmkd')){$('#cmkd').style.display='block';$('#cmkd').scrollTop=sc}}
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
 <button class="btn" id="bg"><span class="ms">auto_awesome</span> Generate BKU</button><button class="btn2" id="xx"><span class="ms">download</span> Export Excel</button></div><div id="bkres"></div>`;
 if($('#bb'))$('#bb').onchange=e=>{S.bb=e.target.value;bkuV()};$('#by').onchange=e=>{S.by=e.target.value;bkuV()};
 $('#bg').onclick=async()=>{const done=busy($('#bg'),'Menyusun BKU…');try{const key=S.bb+'|'+S.by;const v=await run(()=>api('bkuPreview',S.t,key));if(v)prev(v,key,'bkuPdf')}finally{done()}};
 $('#xx').onclick=async()=>{const done=busy($('#xx'),'Membuat Excel…');try{const p=await run(()=>api('exportBkuXlsx',S.t,S.bb+'|'+S.by),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 bkuTampil_()}
// BKU tampil langsung di halaman (tanpa menunggu klik Generate). Hasil terakhir disimpan di memori saja: buka ulang tampil seketika, lalu diperbarui di belakang.
function bkuIsi_(v){const box=$('#bkres');if(!box)return;box.innerHTML='<div class="glass p-2" style="height:calc((100vh - 300px) / var(--uz,1));min-height:420px;display:flex"><iframe id="bkfr" title="Buku Kas Umum (BKU)" style="flex:1;border:0;border-radius:.5rem;background:#cfd8d3"></iframe></div>';
 const fr=$('#bkfr'),pas=()=>{try{const d=fr.contentDocument;if(!d||!d.documentElement)return;d.documentElement.style.zoom='';const lebar=Math.max(d.documentElement.scrollWidth,840),k=fr.clientWidth/lebar;d.documentElement.style.zoom=k<1?k.toFixed(3):''}catch(e){}};
 fr.addEventListener('load',()=>{pas();setTimeout(pas,300)});fr.srcdoc=PRINT_CSS+v;
 if(S._bkuPas)removeEventListener('resize',S._bkuPas);S._bkuPas=()=>{if($('#bkfr'))pas()};addEventListener('resize',S._bkuPas)}
async function bkuTampil_(){const key=S.bb+'|'+S.by,box=$('#bkres');if(!box)return;S.bkuPv=S.bkuPv||{};
 if(S.bkuPv[key])bkuIsi_(S.bkuPv[key]);else box.innerHTML='<div class="glass p-4 text-sm" style="color:var(--text-2)"><span class="spin"></span> Menyusun BKU…</div>';
 let v=null;try{v=await run(()=>api('bkuPreview',S.t,key))}catch(e){}
 if(S.view!=='bku'||key!==S.bb+'|'+S.by||!$('#bkres'))return;
 if(!v){if(!S.bkuPv[key])$('#bkres').innerHTML='<div class="glass p-4 text-sm" style="color:var(--text-2)">BKU belum bisa ditampilkan. Klik <b>Generate BKU</b> untuk mencoba lagi.</div>';return}
 if(S.bkuPv[key]===v)return;S.bkuPv[key]=v;bkuIsi_(v)}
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
 m.innerHTML=`<div class="glass2 p-5 w-full" style="max-width:900px;max-height:calc(92vh / var(--uz,1));overflow:auto"><div class="flex justify-between items-start gap-3"><h2 class="text-lg font-bold">${esc(judul)}</h2><button class="btn2" id="rdx">Tutup</button></div>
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
 el.innerHTML=`<div class="glass p-5"><div class="nf-hd${L.length?' lk-tg'+(S.lkBuka?' on':''):''}"${L.length?` role="button" tabindex="0" aria-expanded="${S.lkBuka?'true':'false'}" aria-label="Buka atau tutup daftar pengingat"`:''}><div class="nf-ic lk-ic"><span class="ms">assignment_late</span>${L.length?`<span class="nf-cnt">${L.length}</span>`:''}</div><div><b>Pengingat Kelengkapan Dokumen</b><small class="nf-sub">${L.length?`${L.length} Surat Tugas belum lengkap · ${nk} belum Kwitansi · ${nl} belum Laporan${tl?` · <b style="color:var(--red)">${tl} lewat 3 hari</b>`:''}`:'Semua Surat Tugas yang sudah selesai telah lengkap Kwitansi & Laporannya ✓'}</small></div>${L.length?'<span class="ms lk-chev" aria-hidden="true">expand_more</span>':''}</div>
 ${L.length?`<div class="lk-body${S.lkBuka?' on':''}"><div class="lk-in"><div class="nf-list">${(S.lkAll?L:L.slice(0,15)).map(o=>`<div class="nf-it ${o.lalu>3?'lk-telat':''}"><div class="nf-mid"><div class="nf-no">${esc(o.x.NoST)} ${badge(o.x.Bidang)}</div><div class="nf-mk">${esc(o.x.Maksud)} — ${esc(o.x.Tujuan)} · ${o.n} pegawai</div>
 <div class="lk-chips"><span class="lk-c ${o.kw?'ok':'no'}"><span class="ms">${o.kw?'check_circle':'cancel'}</span> Kwitansi</span><span class="lk-c ${o.lp?'ok':'no'}"><span class="ms">${o.lp?'check_circle':'cancel'}</span> Laporan</span></div></div>
 <div class="nf-rt">Kembali ${idn(o.kmb)}<br><b class="${o.lalu>3?'lk-merah':''}">${o.lalu} hari lalu${o.lalu>3?' · terlambat':''}</b><div class="lk-btn">${o.kw?'':`<button class="btn2" data-lkk="${esc(o.x.NoST)}"><span class="ms">receipt_long</span> Kwitansi</button>`}${o.lp?'':`<button class="btn2" data-lkl="${esc(o.x.NoST)}"><span class="ms">summarize</span> Laporan</button>`}</div></div></div>`).join('')}</div>${L.length>15?`<div style="text-align:center;margin-top:10px"><button class="btn2" id="lkMore">${S.lkAll?'Tampilkan lebih sedikit':'Tampilkan semua ('+L.length+')'}</button></div>`:''}</div></div>`:''}</div>`;
 if($('#lkMore'))$('#lkMore').onclick=()=>{S.lkAll=!S.lkAll;lkBox()};
 {const hd=el.querySelector('.lk-tg');if(hd){const tg=()=>{S.lkBuka=!S.lkBuka;el.querySelector('.lk-body').classList.toggle('on',S.lkBuka);hd.classList.toggle('on',S.lkBuka);hd.setAttribute('aria-expanded',S.lkBuka?'true':'false')};hd.onclick=tg;hd.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}}}} // dropdown: judul ditekan untuk membuka/menutup daftar (awal tertutup)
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
// ---------- Pengecekan Pembayaran Perjalanan Dinas (Bendahara & Super Admin mengubah status; Admin Bidang melihat bidangnya) + pesan pembayaran ----------
const BAYAR_CH={Dibayar:['ok','check_circle'],Menunggu:['wt','schedule'],Bermasalah:['no','error']},rpB=n=>'Rp '+String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const bayarChip=s=>{const c=BAYAR_CH[s]||BAYAR_CH.Menunggu;return`<span class="bd by-${c[0]}"><span class="ms" style="font-size:14px;vertical-align:-3px">${c[1]}</span> ${esc(s)}</span>`};
async function bayarV(){
 const F=S.byF=S.byF||{q:'',b:'',s:'',m:''};S.byPage=S.byPage||1;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Pengecekan Pembayaran Perjalanan Dinas</h1>
 <p class="text-xs mb-3" style="color:var(--text-2)">Status pembayaran tiap <b>Kwitansi yang sudah terbit</b>. ${sup()||S.role==='Bendahara'?'Bendahara dan Super Admin menandai status; Admin Bidang dan Super Admin menerima pesan saat sudah dibayar.':'Anda melihat Kwitansi bidang Anda sendiri; statusnya diisi Bendahara.'}</p>
 ${S.role==='Admin'||sup()?'<div id="bayarBox" class="mb-4"></div>':''}
 <div class="glass p-4 mb-4 grid gap-3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div style="grid-column:1/-1"><input id="byq" class="inp" placeholder="Cari nomor kwitansi, petugas, atau tujuan…" value="${esc(F.q)}" aria-label="Cari"></div>
 <select id="byb" class="inp" aria-label="Bidang"${S.role==='Admin'?' disabled':''}><option value="">Semua Bidang</option>${BID.map(b=>`<option ${F.b==b?'selected':''}>${b}</option>`).join('')}</select>
 <input id="bym" type="month" class="inp" value="${esc(F.m)}" aria-label="Bulan"><select id="bys" class="inp" aria-label="Status"><option value="">Semua status</option>${['Menunggu','Dibayar','Bermasalah'].map(x=>`<option ${F.s==x?'selected':''}>${x}</option>`).join('')}</select><button class="btn2" id="byr"><span class="ms">refresh</span> Muat ulang</button></div>
 <div id="byRes"><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat data kwitansi…</div></div>`;
 if($('#bayarBox'))bayarBox();
 const muat=async segar=>{let r;try{r=await run(()=>api('bayarList',S.t,segar?1:0))}catch(e){return}if(!$('#byRes'))return;if(!r||!Array.isArray(r.list)){$('#byRes').innerHTML='<div class="glass p-5" style="color:var(--text-2)">Data belum bisa dimuat. Tekan Muat ulang.</div>';return}S.byD=r;bayarRender()};
 $('#byq').oninput=e=>{F.q=e.target.value;S.byPage=1;clearTimeout(S._byT);S._byT=setTimeout(bayarRender,250)};
 $('#byb').onchange=e=>{F.b=e.target.value;S.byPage=1;bayarRender()};$('#bym').onchange=e=>{F.m=e.target.value;S.byPage=1;bayarRender()};$('#bys').onchange=e=>{F.s=e.target.value;S.byPage=1;bayarRender()};
 $('#byr').onclick=async()=>{const d=busy($('#byr'),'Memuat…');try{await muat(1)}finally{d()}};
 if(S.byD)bayarRender();muat(0)}
function bayarRender(){const r=S.byD,el=$('#byRes');if(!r||!el)return;const F=S.byF,q=F.q.trim().toLowerCase();
 const dasar=r.list.filter(k=>(!F.b||k.bidang===F.b)&&(!F.m||String(k.tgl).slice(0,7)===F.m)&&(!q||[k.nomor,k.nama,k.tujuan,k.maksud,k.bidang].join(' ').toLowerCase().includes(q))),v=F.s?dasar.filter(k=>k.status===F.s):dasar;
 const n=15,pgs=Math.max(1,Math.ceil(v.length/n));S.byPage=Math.min(S.byPage,pgs);const hal=v.slice((S.byPage-1)*n,S.byPage*n),c=x=>dasar.filter(k=>k.status===x).length,tot=x=>dasar.filter(k=>k.status===x).reduce((a,k)=>a+k.total,0);
 const kartu=(l,j,w,ak)=>`<div class="glass p-3" style="--ak:${ak}"><small style="color:var(--text-2)">${l}</small><div class="text-xl font-bold">${j}</div><small style="color:var(--text-2)">${w}</small></div>`;
 el.innerHTML=`<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">${kartu('Total kwitansi',dasar.length,rpB(dasar.reduce((a,k)=>a+k.total,0)),'#60a5fa')}${kartu('Sudah dibayar',c('Dibayar'),rpB(tot('Dibayar')),'#34d399')}${kartu('Menunggu',c('Menunggu'),rpB(tot('Menunggu')),'#fbbf24')}${kartu('Bermasalah',c('Bermasalah'),rpB(tot('Bermasalah')),'#fb7185')}</div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full cms-tb" style="min-width:${r.tulis?1060:900}px"><thead><tr><th>No. Kwitansi</th><th>Tanggal</th><th>Rincian Perjalanan Dinas</th><th>Tujuan</th><th>Bidang</th><th>Jumlah</th><th>Status</th>${r.tulis?'<th>Aksi</th>':''}</tr></thead><tbody>
 ${hal.length?hal.map(k=>`<tr data-byr="${esc(k.id)}" style="cursor:pointer" title="Klik untuk melihat rincian"><td class="t" data-l="No. Kwitansi" style="white-space:nowrap"><div class="cc"><b>${esc(k.nomor||'-')}</b> <span class="ms" style="font-size:15px;opacity:.6">visibility</span></div></td><td class="t" data-l="Tanggal">${idn(k.tgl)}</td><td class="t" data-l="Rincian"><div class="cc">${esc(k.maksud||'-')}<br><small>${k.orang} petugas</small></div></td><td class="t" data-l="Tujuan">${esc(k.tujuan)}</td><td class="t" data-l="Bidang">${badge(k.bidang)}</td><td class="t" data-l="Jumlah">${rpB(k.total)}</td>
 <td class="t" data-l="Status"><div class="cc">${bayarChip(k.status)}${k.status==='Dibayar'&&k.tglBayar?`<br><small>${idn(k.tglBayar)}</small>`:''}${k.cat?`<br><small style="color:var(--text-2)">${esc(k.cat)}</small>`:''}</div></td>
 ${r.tulis?`<td class="t" data-l="Aksi"><div class="flex gap-1 flex-wrap" style="justify-content:flex-end">${k.status!=='Dibayar'?`<button class="btn2" data-by="Dibayar" data-i="${esc(k.id)}" style="white-space:nowrap"><span class="ms">task_alt</span> Tandai dibayar</button>`:''}${k.status==='Menunggu'?`<button class="btn2" data-by="Bermasalah" data-i="${esc(k.id)}" title="Tandai bermasalah (mis. rekening kosong)"><span class="ms">error</span></button>`:''}${k.status!=='Menunggu'?`<button class="btn2" data-by="Menunggu" data-i="${esc(k.id)}" title="Kembalikan ke Menunggu"><span class="ms">undo</span></button>`:''}</div></td>`:''}</tr>`).join(''):`<tr><td class="t" colspan="${r.tulis?8:7}" style="color:var(--text-2)">${r.list.length?'Tidak ada kwitansi yang cocok dengan filter.':'Belum ada Kwitansi yang terbit.'}</td></tr>`}
 </tbody></table></div><div class="flex justify-between items-center mt-3"><small>${v.length} kwitansi</small><div class="flex gap-2 items-center"><button class="btn2" id="byp">‹</button><b>${S.byPage} / ${pgs}</b><button class="btn2" id="byn">›</button></div></div>`;
 $('#byp').onclick=()=>{S.byPage=Math.max(1,S.byPage-1);bayarRender()};$('#byn').onclick=()=>{S.byPage=Math.min(pgs,S.byPage+1);bayarRender()};
 el.querySelectorAll('[data-by]').forEach(b=>b.onclick=e=>{e.stopPropagation();bayarDlg(b.dataset.i,b.dataset.by)});
 el.querySelectorAll('[data-byr]').forEach(tr=>tr.onclick=()=>bayarRinci(tr.dataset.byr))}
async function bayarRinci(id){const k=(S.byD&&S.byD.list||[]).find(x=>x.id===id);let r;try{r=await run(()=>api('bayarRincian',S.t,id))}catch(e){return}if(!r)return;
 const m=document.createElement('div');m.className='modal';const bar=(l,v)=>`<div><small style="color:var(--text-2)">${l}</small><div>${v||'-'}</div></div>`;
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-2xl" style="max-height:90vh;overflow:auto"><div class="flex items-start gap-2"><div style="flex:1"><h2 class="text-lg font-bold">Kwitansi ${esc(r.nomor||'-')}</h2><small style="color:var(--text-2)">${idn(r.tgl)} · ${badge(r.bidang)}</small></div>${bayarChip(r.status)}</div>
 <div class="grid gap-3 mt-4" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">${bar('Maksud perjalanan',esc(r.maksud))}${bar('Tujuan',esc(r.tujuan))}${bar('Jenis perjalanan',esc(r.jenis))}${bar('Tarif per hari',rpB(r.tarif))}</div>
 <div class="overflow-x-auto mt-4"><table class="w-full cms-tb"><thead><tr><th>No</th><th>Nama petugas</th><th>No. Rekening</th><th>Hari</th><th>Jumlah</th></tr></thead><tbody>${r.petugas.map(p=>`<tr><td class="t" data-l="No">${p.no}</td><td class="t" data-l="Nama petugas">${esc(p.nama)}</td><td class="t" data-l="No. Rekening">${p.rek?esc(p.rek):`<span style="color:var(--text-2)">${r.rekBoleh?'Belum diisi':'-'}</span>`}</td><td class="t" data-l="Hari">${p.hari}</td><td class="t" data-l="Jumlah">${rpB(p.jumlah)}</td></tr>`).join('')}
 <tr><td class="t tl" colspan="4"><b>Total</b></td><td class="t" data-l="Total"><b>${rpB(r.total)}</b></td></tr></tbody></table></div>
 <div class="glass p-3 mt-4"><b>Status pembayaran</b><div class="mt-1">${bayarChip(r.status)}${r.status==='Dibayar'&&r.tglBayar?` · dibayar ${idn(r.tglBayar)}`:''}</div>${r.cat?`<div class="mt-1" style="color:var(--text-2)">Catatan: ${esc(r.cat)}</div>`:''}${r.waktu?`<small style="color:var(--text-2)">Terakhir diubah ${esc(r.waktu)}</small>`:'<small style="color:var(--text-2)">Belum ada perubahan status.</small>'}</div>
 <div class="flex gap-2 justify-end mt-4">${S.byD&&S.byD.tulis&&k?`<button class="btn2" id="brA"><span class="ms">edit</span> Ubah status</button>`:''}<button class="btn" id="brX">Tutup</button></div></div>`;document.body.appendChild(m);
 m.onclick=e=>{if(e.target===m)m.remove()};$('#brX').onclick=()=>m.remove();
 if($('#brA'))$('#brA').onclick=()=>{m.remove();bayarDlg(id,r.status==='Dibayar'?'Menunggu':'Dibayar')}}
function bayarDlg(id,st){const k=(S.byD&&S.byD.list||[]).find(x=>x.id===id);if(!k)return;const m=document.createElement('div'),dib=st==='Dibayar',mnt=st==='Menunggu';m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">${dib?'Tandai sudah dibayar':mnt?'Kembalikan ke Menunggu':'Tandai bermasalah'}</h2><small style="color:var(--text-2)">${esc(k.nomor||'-')} · ${esc(k.maksud||'-')} · ${esc(k.tujuan)} · ${rpB(k.total)}</small>
 ${dib?`<label for="bd1">Tanggal dibayar</label><input id="bd1" type="date" class="inp" value="${esc(today())}">`:''}
 ${mnt?'':`<label for="bd2">Catatan ${dib?'(boleh kosong)':''}</label><input id="bd2" class="inp" maxlength="300" placeholder="${dib?'mis. sudah ditransfer':'mis. nomor rekening belum diisi'}" value="${esc(k.cat||'')}">`}
 <p id="bd3" class="mt-3" style="color:var(--red)"></p><div class="flex gap-2 justify-end mt-4"><button class="btn2" id="bdx">Batal</button><button class="btn" id="bds">Simpan</button></div></div>`;document.body.appendChild(m);
 $('#bdx').onclick=()=>m.remove();
 $('#bds').onclick=async()=>{const tg=dib?$('#bd1').value:'',ct=mnt?'':$('#bd2').value.trim();if(dib&&!tg){$('#bd3').textContent='Isi tanggal dibayar.';return}if(st==='Bermasalah'&&!ct){$('#bd3').textContent='Isi catatan masalahnya.';return}
  const d=busy($('#bds'),'Menyimpan…');try{const r=await run(()=>api('bayarSimpan',S.t,id,st,ct,tg),dib?'Pembayaran ditandai sudah dibayar':mnt?'Dikembalikan ke Menunggu':'Ditandai bermasalah');if(r){Object.assign(k,{status:r.status,tglBayar:r.tglBayar,oleh:r.oleh,cat:r.cat});m.remove();bayarRender()}}finally{d()}}}
async function bayarBox(){const el=$('#bayarBox');if(!el)return;
 const gambar=r=>{if(!el.isConnected)return;const L=r.list||[],n=L.length;if(!n){el.innerHTML='';return}
  el.innerHTML=`<div class="glass p-5" style="--ak:#34d399"><div class="nf-hd"><div class="nf-ic"><span class="ms">price_check</span><span class="nf-cnt">${n}</span></div><div><b>Pesan Pembayaran Perjalanan Dinas</b><small class="nf-sub">${n} kwitansi sudah dibayar Bendahara · 7 hari terakhir</small></div><span style="flex:1"></span><button class="btn2" id="byBaca"><span class="ms">done_all</span> Tandai sudah dibaca</button></div>
  <div class="nf-list">${L.map(x=>`<div class="nf-it baru"><span class="nf-dot"></span><div class="nf-mid"><div class="nf-no">${esc(x.nomor||'-')} ${badge(x.bidang)} <span class="nf-new">DIBAYAR</span></div><div class="nf-mk">${esc(x.maksud||x.tujuan)} — ${esc(x.tujuan)} · ${rpB(x.total)}</div></div><div class="nf-rt">Dibayar ${idn(x.tglBayar)}${S.view==='bayar'?'':'<br><a class="nf-lihat" data-byb role="button" tabindex="0">Buka pengecekan →</a>'}</div></div>`).join('')}</div></div>`;
  const bb=$('#byBaca');if(bb)bb.onclick=()=>{r.list=[];gambar(r);api('bayarBaca',S.t).catch(()=>{toast('Gagal menyimpan penanda baca. Coba lagi.',1);bayarBox()})};
  el.querySelectorAll('[data-byb]').forEach(a=>a.onclick=()=>{S.view='bayar';S.page=1;S.cat=null;shell()})};
 let r;try{r=await api('bayarPesan',S.t)}catch(e){return}if(!el.isConnected)return;gambar(r||{list:[]})}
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
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-2xl" style="max-height:calc(92vh / var(--uz,1));overflow:auto"><h2 class="text-lg font-bold">Kirim Pengajuan lewat WhatsApp</h2><p class="text-xs mt-1" style="color:var(--text-2)">Ke Kasubag Keuangan (+${esc(S.waCfg.nomor)}). ${sup()?'Periksa pesan di bawah, boleh diubah sebelum dikirim.':'Isi pesan mengikuti template dari Super Admin (tidak dapat diubah).'}</p>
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
 $('#main').innerHTML=`<div class="flex flex-wrap items-center gap-3 mb-3"><h1 class="text-2xl font-bold">Riwayat Perjalanan Petugas</h1>${sup()?'<button class="btn2" id="rwXl"><span class="ms">download</span> Download Excel</button>':''}</div>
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
 if($('#rwXl'))$('#rwXl').onclick=async()=>{const done=busy($('#rwXl'),'Membuat Excel…');try{const p=await run(()=>api('exportRiwayatXlsx',S.t,y,S.rwB||''),'Excel siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 $('#rwY').onchange=e=>{S.rwY=e.target.value;riwayatV()};if($('#rwB'))$('#rwB').onchange=e=>{S.rwB=e.target.value;riwayatV()};$('#rwS').onchange=e=>{S.rwS=e.target.value;riwayatV()};
 let tq;$('#rwQ').oninput=e=>{clearTimeout(tq);tq=setTimeout(()=>{S.rwQ=e.target.value;const c=e.target.selectionStart;riwayatV();const n=$('#rwQ');n.focus();try{n.setSelectionRange(c,c)}catch(x){}},250)};
 document.querySelectorAll('[data-rw]').forEach(b=>b.onclick=()=>rwDetail(L.find(o=>o.nip===b.dataset.rw),y))}
function rwDetail(o,y){if(!o)return;const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full" style="max-width:920px;max-height:calc(92vh / var(--uz,1));overflow:auto"><div class="flex justify-between items-start gap-3"><div><h2 class="text-lg font-bold">${esc(o.nama)}</h2><small style="color:var(--text-2)">NIP ${esc(o.nip)} · ${esc(o.jab||'')}</small></div><button class="btn2" id="rwX">Tutup</button></div>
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

 let nt=(()=>{try{return String((JSON.parse(store.get('sppd_look')||'null')||{}).natal||'')}catch(x){return ''}})(),ntAwal=nt;
 const natalHtml_=()=>natalKartu_(nt);
 const natalUi_=()=>natalPasangUi_(()=>nt,v=>{nt=v},()=>ntAwal,v=>{ntAwal=v},gambar);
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
 const fn0=(()=>{try{const r=JSON.parse(store.get('sppd_look')||'{}');return{f:r.font||'',u:r.ukuran||''}}catch(e){return{f:'',u:''}}})();let fn=Object.assign({},fn0);
 const fnHtml_=()=>`<div class="glass p-5 mb-4"><b>Font &amp; Ukuran Teks</b><p class="text-xs mt-1" style="color:var(--text-2)">Mengubah jenis huruf dan ukuran teks untuk <b>semua pengguna</b>. Pilih, tampilan langsung berubah sebagai pratinjau, lalu klik <b>Simpan untuk Semua Pengguna</b>.</p>
 <div class="grid gap-3 md:grid-cols-2 mt-3"><div><label for="fnF">Jenis Font</label><select id="fnF" class="inp">${FONT_TEMA.map(x=>`<option value="${x[0]}"${x[0]===fn.f?' selected':''}>${esc(x[1])}</option>`).join('')}</select></div><div><label>Ukuran Teks</label><div class="flex gap-2 flex-wrap">${FONT_UKURAN.map(x=>`<button class="btn2" data-fu="${x[0]}" style="${x[0]===fn.u?'outline:2px solid var(--accent-text);font-weight:700':''}">${x[1]}</button>`).join('')}</div></div></div>
 <div class="flex gap-2 flex-wrap mt-4"><button class="btn" id="fnSave"><span class="ms">save</span> Simpan untuk Semua Pengguna</button><button class="btn2" id="fnBatal"><span class="ms">undo</span> Batalkan Perubahan</button><button class="btn2" id="fnDef"><span class="ms">restart_alt</span> Kembali ke Bawaan</button></div></div>`;
 const fnPasang_=()=>{const b=$('#fnSave');if(!b)return;const pv=()=>{S._twPrev=1;fontPasang_(fn.f,fn.u)};
  $('#fnF').onchange=e=>{fn.f=e.target.value;pv()};
  document.querySelectorAll('[data-fu]').forEach(x=>x.onclick=()=>{fn.u=x.dataset.fu;pv();gambar()});
  $('#fnBatal').onclick=()=>{fn=Object.assign({},fn0);fontPasang_(fn.f,fn.u);gambar()};$('#fnDef').onclick=()=>{fn={f:'',u:''};pv();gambar()};
  b.onclick=async()=>{const done=busy(b,'Menyimpan…');try{const r=await run(()=>api('saveFont',S.t,{font:fn.f,ukuran:fn.u}),'Font & ukuran teks disimpan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);fn0.f=r.font||'';fn0.u=r.ukuran||''}}finally{done()}}};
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
 <div class="flex gap-2 flex-wrap"><button class="btn" id="twSave"><span class="ms">save</span> Simpan untuk Semua Pengguna</button><button class="btn2" id="twBatal"><span class="ms">undo</span> Batalkan Perubahan</button><button class="btn2" id="twDef"><span class="ms">restart_alt</span> Kembali ke Bawaan</button></div>${natalHtml_()}${pkHtml_()}${hwHtml_()}${ahHtml_()}${fnHtml_()}`;
 document.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>{w=TEMA_PRESET[+b.dataset.tw].slice(1);temaPasang_(w);gambar()});
 [0,1,2].forEach(i=>{const el=$('#tw'+i);el.oninput=()=>{w[i]=el.value;temaPasang_(w);el.parentNode.querySelector('code').textContent=el.value.toUpperCase();document.querySelectorAll('.tw-opt').forEach((o,j)=>o.classList.toggle('on',sama(TEMA_PRESET[j].slice(1),w)))}});
 $('#twBatal').onclick=()=>{w=awal.slice();temaPasang_(w);gambar()};
 $('#twDef').onclick=()=>{w=TEMA_PRESET[0].slice(1);temaPasang_(w);gambar()};
 natalUi_();pkPasang_();hwPasang_();ahPasang_();fnPasang_();
 $('#twSave').onclick=async()=>{const done=busy($('#twSave'),'Menyimpan…');try{const bawaan=sama(w,TEMA_PRESET[0].slice(1)),r=await run(()=>api('saveTampilan',S.t,bawaan?{}:{w1:w[0],w2:w[1],w3:w[2]}),'Warna tampilan disimpan untuk semua pengguna');if(r){store.set('sppd_look',JSON.stringify(r));look(r);awal.splice(0,3,...temaKini_())}}finally{done()}}};
 gambar()}
function lapV(){const G=grupD_(),L=idxST_(S.lap),g=urutInput([...G.keys()]).map(k=>G.get(k)); // paling baru diinput di atas (sama seperti Rekap & Cetak Kwitansi)
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Laporan Perjalanan Dinas</h1><div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:900px"><thead><tr><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>Pegawai</th><th>Maksud / Tujuan</th><th>Laporan</th><th>Aksi</th></tr></thead><tbody>${g.map(a=>{const x=a[0],l=L.get(x.NoST);return`<tr><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(x.NoST)}</td><td class="t">${a.length} pegawai</td><td class="t">${esc(x.Maksud)}<br><small>${esc(x.Tujuan)}</small></td><td class="t">${l?'<span class="bd" style="background:rgba(16,185,129,.15);color:var(--accent-text)">Sudah disusun</span>':'<small style="color:var(--text-2)">Belum disusun</small>'}</td><td class="t">${l?`<div class="lv-aksi"><button class="lv-mata${S._lpBaru===x.NoST?' lv-baru':''}" data-lv="${esc(x.NoST)}" title="Lihat & Cetak Laporan" aria-label="Lihat & Cetak Laporan"><span class="ms">visibility</span></button><button class="lv-ubah" data-l="${esc(x.NoST)}" title="Ubah isi Laporan" aria-label="Ubah isi Laporan"><span class="ms">edit</span></button></div>`:`<button class="btn2" data-l="${esc(x.NoST)}"><span class="ms">auto_awesome</span> Generate Laporan Perjalanan Dinas</button>`}</td></tr>`}).join('')||'<tr><td class="t" colspan="6">Belum ada Surat Tugas.</td></tr>'}</tbody></table></div>`;
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>lapDlg(b.dataset.l));document.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>lihatDok_(b,b.dataset.lv,'lapPreview','lapPdf','Laporan Perjalanan Dinas'));S._lpBaru=''}
function lapDlg(k){const pm=k.indexOf('PIM:')===0,rs=pm?pimRs_(k):S.d.filter(r=>r.NoST===k),q=S.lap.find(x=>x.NoST===k),v=q?{kegiatan:q.Kegiatan,hasil:q.Hasil,kesimpulan:q.Kesimpulan}:lapGen(rs),m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-2xl" style="max-height:calc(92vh / var(--uz,1));overflow:auto"><h2 class="text-lg font-bold">Isi Laporan Perjalanan Dinas</h2><small style="color:var(--text-2)">${esc(pm?'Surat Tugas Pimpinan':k)} · ${rs.length} pegawai · Maksud: ${esc(rs[0].Maksud)}</small>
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

 const fbOk=S.role==='Bendahara'||S.role==='Super Admin'; // Filter Bidang hanya untuk Bendahara & Super Admin (lainnya sudah otomatis terkunci ke bidangnya)
 S.kwm=S.kwm||today().slice(0,7);S.fbk=fbOk?(S.fbk||''):'';S.fbm=S.fbm||'';S.fbo=S.fbo||'';
 if(S.fbk)g=g.filter(a=>a[0].Bidang===S.fbk);
 g=g.filter(a=>!(S.ins&&S.ins.has(a[0].NoST))); // dibayar instansi lain: tidak ada Kwitansi
 const bulanAda=[...new Set(g.map(a=>String(a[0].TglST).slice(0,7)).filter(Boolean))].sort().reverse(); // bulan yang punya Surat Tugas, terbaru di atas
 if(S.fbm&&!bulanAda.includes(S.fbm))S.fbm='';
 if(S.fbm)g=g.filter(a=>String(a[0].TglST).slice(0,7)===S.fbm);
 if(S.fbo==='lama')g=g.slice().reverse();
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Cetak Kwitansi</h1>
 <div class="glass p-4 mb-4 flex flex-wrap items-end gap-3"><div><label for="km">Cetak Massal — Bulan Surat Tugas</label><input id="km" type="month" class="inp" style="width:auto" value="${S.kwm}"></div><button class="btn2" id="kmg"><span class="ms">picture_as_pdf</span> Cetak Semua Kwitansi Bulan Ini</button><p class="text-xs" style="color:var(--text-2);flex:1;min-width:200px">Menggabungkan semua Kwitansi yang sudah diatur (jenis &amp; tarif terisi) dari Surat Tugas pada bulan terpilih${S.fbk?' dan Bidang '+esc(S.fbk):''} menjadi satu file PDF.</p></div>
 <div class="glass p-3 mb-4 flex flex-wrap items-end gap-3">${fbOk?`<div><label for="fbk">Filter Bidang</label><select id="fbk" class="inp" aria-label="Bidang"><option value="">Semua Bidang</option>${BID.map(b=>`<option ${S.fbk==b?'selected':''}>${b}</option>`).join('')}</select></div>`:''}<div><label for="fbm">Filter Bulan</label><select id="fbm" class="inp" aria-label="Bulan"><option value="">Semua Bulan</option>${bulanAda.map(b=>`<option value="${b}" ${S.fbm===b?'selected':''}>${RG_BL[+b.slice(5,7)-1]} ${b.slice(0,4)}</option>`).join('')}</select></div><div><label for="fbo">Urutan</label><select id="fbo" class="inp" aria-label="Urutan"><option value="" ${S.fbo?'':'selected'}>Terbaru di atas</option><option value="lama" ${S.fbo==='lama'?'selected':''}>Terlama di atas</option></select></div><small style="color:var(--text-2)">${g.length} Surat Tugas</small></div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full" style="min-width:820px"><thead><tr><th>Tgl Surat Tugas</th><th>No. Surat Tugas</th><th>Bidang</th><th>Pegawai</th><th>Tujuan</th><th>Kwitansi</th><th>Aksi</th></tr></thead><tbody>${g.map(a=>{const x=a[0],k=K.get(x.NoST);return`<tr><td class="t"><b>${idn(x.TglST)}</b></td><td class="t">${esc(x.NoST)}</td><td class="t">${badge(x.Bidang)}</td><td class="t">${a.length} pegawai</td><td class="t">${esc(x.Tujuan)}</td><td class="t">${k?`<span class="bd" style="background:rgba(16,185,129,.15);color:var(--accent-text)">${esc(k.Jenis)}</span><br><small>${esc(k.Nomor||'-')}</small>`:'<small style="color:var(--text-2)">Belum diatur</small>'}</td><td class="t">${k?`<div class="lv-aksi"><button class="lv-mata${S._kwBaru===x.NoST?' lv-baru':''}" data-kv="${esc(x.NoST)}" title="Lihat & Cetak Kwitansi" aria-label="Lihat & Cetak Kwitansi"><span class="ms">visibility</span></button><button class="lv-ubah" data-k="${esc(x.NoST)}" title="Ubah data Kwitansi" aria-label="Ubah data Kwitansi"><span class="ms">edit</span></button></div>`:`<button class="btn2" data-k="${esc(x.NoST)}"><span class="ms">auto_awesome</span> Generate</button>`}</td></tr>`}).join('')||'<tr><td class="t" colspan="7">Belum ada Surat Tugas.</td></tr>'}</tbody></table></div>`;
 document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>kwiDlg(b.dataset.k));document.querySelectorAll('[data-kv]').forEach(b=>b.onclick=()=>lihatDok_(b,b.dataset.kv,'kwiPreview','kwiPdf','Kwitansi'));S._kwBaru='';
 $('#km').onchange=e=>S.kwm=e.target.value;
 if($('#fbk'))$('#fbk').onchange=e=>{S.fbk=e.target.value;kwiV()};$('#fbm').onchange=e=>{S.fbm=e.target.value;kwiV()};$('#fbo').onchange=e=>{S.fbo=e.target.value;kwiV()};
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
function edit(rs){const r=rs[0];if(!sup()&&r.TglST<today())return warnToast('SPT dan SPPD kemarin yang sudah Terbit tidak bisa diedit atau dirubah!!');const m=document.createElement('div');m.className='modal';let pick=rs.map(q=>String(q.NIP));
 const renderEPet=()=>{$('#echips').innerHTML=pick.map((n,i)=>{const p=S.pg.find(x=>String(x.NIP)===n)||rs.find(q=>String(q.NIP)===n)||{};return`<div class="glass p-3 mb-2 flex justify-between items-center"><div><b>${i+1}. ${esc(p.Nama||n)}</b><br><small>${esc(p.Pangkat||'')} · NIP ${esc(n)} · ${esc(p.Jabatan||'')}</small></div><button class="btn-d" aria-label="Hapus Petugas" type="button" data-rm="${esc(n)}"><span class="ms">close</span></button></div>`}).join('')||'<small style="color:var(--text-2)">Minimal harus ada satu pegawai.</small>';
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{if(pick.length<=1)return warnToast('Surat Tugas harus memiliki minimal satu pegawai.');pick=pick.filter(n=>n!==b.dataset.rm);renderEPet()})};
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg" style="max-height:calc(90vh / var(--uz,1));overflow:auto"><h2 class="text-lg font-bold">Ubah Surat Tugas</h2><small style="color:var(--text-2)">${esc(r.NoST)} · berlaku untuk ${rs.length} pegawai</small>
 <label>Maksud Perjalanan</label><textarea id="e1" class="inp" rows="3">${esc(r.Maksud)}</textarea>
 <label for="e6">Dasar <small style="font-weight:400;color:var(--text-2)">(opsional, satu dasar per baris)</small></label><textarea id="e6" class="inp" rows="4" disabled placeholder="Memuat…"></textarea><label for="e2">Tempat Tujuan</label><input id="e2" class="inp" maxlength="150" autocomplete="off" value="${esc(r.Tujuan)}" placeholder="Pilih dari daftar atau ketik sendiri">
 ${sup()?`<label for="e7">Pada Tanggal (tanggal dikeluarkan) <small style="font-weight:400;color:var(--text-2)">(Super Admin, tahun yang sama)</small></label><input id="e7" type="date" class="inp" value="${esc(r.TglST)}" min="${esc(String(r.TglST).slice(0,4))}-01-01" max="${esc(String(r.TglST).slice(0,4))}-12-31">`:''}
 <div class="grid grid-cols-3 gap-2"><div><label>Berangkat${sup()?'':' <small style="font-weight:400;color:var(--text-2)">(terkunci)</small>'}</label><input id="e3" type="date" class="inp" value="${r.Berangkat}" ${sup()?'':'disabled style="opacity:.65;cursor:not-allowed"'}></div><div><label>Lama (hari)</label><input id="e4" type="number" min="1" class="inp" value="${r.Lama}"></div><div><label>Bidang</label><select id="e5" class="inp">${BIDX().map(b=>`<option ${b==r.Bidang?'selected':''}>${b}</option>`).join('')}</select></div></div>
 <label for="esb">Sumber pembayaran</label><div class="grid grid-cols-2 gap-2"><select id="esb" class="inp" disabled><option value="">Satpol PP dan Kebakaran</option><option value="lain">Dibayar instansi lain</option></select><input id="ein" class="inp" maxlength="120" placeholder="Nama instansi pembayar" disabled></div>
 <label for="epq">Petugas</label><input id="epq" class="inp" type="search" placeholder="Cari pegawai: ketik nama, NIP, atau jabatan…" aria-label="Cari pegawai" autocomplete="off" style="width:100%"><div id="epqn" class="text-xs mt-1 mb-1" style="color:var(--text-2)"></div><div class="flex gap-2"><select id="eps" class="inp"><option value="">— Pilih pegawai —</option>${S.pg.map(p=>`<option value="${esc(p.NIP)}">${esc(p.Nama)}</option>`).join('')}</select><button class="btn2" id="epa" type="button">Tambah</button></div><div id="echips" class="mt-2"></div>
 <div class="flex gap-2 justify-end mt-5"><button class="btn2" id="x">Batal</button><button class="btn" id="sv">Simpan</button></div></div>`;document.body.appendChild(m);wilDd_('e2');renderEPet();
 let dasarSiap=false;api('dasarGet',S.t,r.NoST).then(d=>{const e=$('#e6');if(!e)return;e.value=d||'';e.disabled=false;e.placeholder='Kosongkan bila tidak dipakai';dasarSiap=true}).catch(()=>{const e=$('#e6');if(e){e.placeholder='Dasar tidak dapat dimuat (tidak akan diubah)'}});
 let instSiap=false;api('inslGet',S.t,r.NoST).then(v=>{const a=$('#esb'),b=$('#ein');if(!a)return;a.value=v?'lain':'';b.value=v||'';a.disabled=false;b.disabled=!v;instSiap=true}).catch(()=>{});
 const esbU=()=>{const l=$('#esb').value==='lain';$('#ein').disabled=!l;if(l)$('#ein').focus();else $('#ein').value=''};$('#esb').onchange=esbU;
 const cariEps=()=>{const q=String($('#epq').value||'').toLowerCase().trim().split(/\s+/).filter(Boolean),list=q.length?S.pg.filter(p=>{const h=((p.Nama||'')+' '+(p.NIP||'')+' '+(p.Jabatan||'')+' '+(p.Pangkat||'')).toLowerCase();return q.every(k=>h.includes(k))}):S.pg;
  $('#eps').innerHTML=(q.length&&!list.length?'<option value="">— Tidak ada pegawai yang cocok —</option>':'<option value="">— Pilih pegawai —</option>')+list.map(p=>`<option value="${esc(p.NIP)}">${esc(p.Nama)}</option>`).join('');
  if(q.length){const f=[...$('#eps').options].find(o=>o.value&&!pick.includes(o.value));if(f)$('#eps').value=f.value} // hasil cari: pegawai pertama yang belum ada di daftar langsung terpilih (Enter / Tambah)
  $('#epqn').textContent=q.length?list.length+' pegawai cocok':''}; // pencarian pegawai di Ubah Surat Tugas (sama seperti di formulir Input)
 $('#epq').oninput=cariEps;$('#epq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#epa').click()}};
 $('#epa').onclick=()=>{const v=$('#eps').value;if(!v||pick.includes(v))return;const c=clash(v,r.Berangkat,$('#e4').value,r.NoST);if(c)return warnToast(msgClash(v,c)+' dan tidak dapat ditambahkan.');pick.push(v);renderEPet();const q=$('#epq');if(q&&q.value){q.value='';cariEps();q.focus()}};
 $('#x').onclick=()=>m.remove();$('#sv').onclick=async()=>{if(!sup()&&$('#e3').value!==r.Berangkat&&$('#e3').value<today())return warnToast('Tanggal Berangkat tidak boleh diubah ke tanggal yang sudah berlalu.');
  if(!pick.length)return warnToast('Surat Tugas harus memiliki minimal satu pegawai.');
  if(!$('#e2').value.trim())return warnToast('Isi Tempat Tujuan.');
  if(instSiap&&$('#esb').value==='lain'&&!$('#ein').value.trim())return warnToast('Isi nama instansi pembayar.');
  const bad=pick.map(n=>({n,c:clash(n,$('#e3').value,$('#e4').value,r.NoST)})).filter(o=>o.c);if(bad.length)return warnToast(bad.map(o=>msgClash(o.n,o.c)).join('. ')+'. Perubahan dibatalkan.');const ok=await run(()=>api('updST',S.t,r.NoST,Object.assign({maksud:$('#e1').value,tujuan:$('#e2').value,berangkat:$('#e3').value,lama:$('#e4').value,bidang:$('#e5').value,nips:pick},sup()&&$('#e7')&&$('#e7').value?{tglST:$('#e7').value}:{},dasarSiap?{dasar:$('#e6').value.trim()}:{},instSiap?{instansi:$('#esb').value==='lain'?$('#ein').value.trim():''}:{})),'Perubahan disimpan');if(ok!==undefined){m.remove();await load()}}}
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
 const K=idxST_(S.kwi);let pend=0;(S.d||[]).forEach(x=>{if(x.Bidang===bd&&String(x.TglST).slice(0,4)===y&&!K.has(x.NoST)&&!(S.ins&&S.ins.has(x.NoST)))pend+=tarifFor(x.JenisPerjalanan||'Luar Kota')*(Number(x.Lama)||0)});
 const sisa=rec.Sisa-pend-est,lvl=sisa<0?'minus':sisa<rec.Pagu*0.1?'tipis':'aman';S._dpaW={lvl,est,sisa,bd};
 const jd={minus:'⚠ Sisa DPA TIDAK MENCUKUPI untuk Surat Tugas ini',tipis:'Perhatian: Sisa DPA hampir habis (di bawah 10% Pagu)',aman:'Sisa DPA mencukupi'}[lvl];
 el.innerHTML=`<div class="dw dw-${lvl} mb-4"><span class="ms">${lvl==='aman'?'account_balance_wallet':'warning'}</span><div><b>${jd}</b>
 <div class="dw-g"><span>Perkiraan biaya ST ini</span><b>${rpf(est)}</b><small>${n} petugas × ${lama} hari × ${rpf(tf)} (${esc(jn)})</small>
 <span>Sisa DPA Bidang ${esc(bd)} ${y}</span><b>${rpf(rec.Sisa)}</b><small>Pagu ${rpf(rec.Pagu)} − Kwitansi terbit ${rpf(rec.Jumlah)}</small>
 <span>ST lain belum ada Kwitansi</span><b>${rpf(pend)}</b><small>perkiraan, belum masuk realisasi</small>
 <span>Perkiraan sisa setelah ST ini</span><b class="dw-s">${rpf(sisa)}</b><small>${(sisa/rec.Pagu*100).toFixed(1).replace('.',',')}% dari Pagu</small></div>
 ${lvl==='minus'?'<p class="text-xs mt-2">Surat Tugas tetap dapat diterbitkan, namun mohon koordinasikan dengan Kasubag Keuangan.</p>':''}</div></div>`}
function subKegHint(){const op=$('#f7')&&$('#f7').selectedOptions[0];$('#f7h').textContent=op&&op.value?'Jenis Perjalanan: '+op.dataset.jenis:'Jika dipilih, Jenis Perjalanan & Tarif Kwitansi nanti terisi otomatis.';dpaWarn()}
// Daftar Tempat Tujuan (Master Wilayah) yang terlihat di HP: ketuk kolom -> daftar muncul di bawahnya, ketik untuk menyaring, ketuk salah satu untuk memilih; boleh juga ketik sendiri
function wilDd_(id){const inp=document.getElementById(id);if(!inp||inp._dd)return;const dd=document.createElement('div');dd.className='wil-dd';dd.style.display='none';inp.insertAdjacentElement('afterend',dd);inp._dd=dd;
 const tampil=sem=>{const q=sem?'':inp.value.trim().toLowerCase(),a=(S.wil||[]).filter(w=>!q||String(w).toLowerCase().includes(q));dd.innerHTML=a.length?a.map(w=>`<button type="button" class="wil-it" data-w="${esc(w)}">${esc(w)}</button>`).join(''):'<div class="wil-no">Tidak ada di daftar. Nama yang Anda ketik akan dipakai apa adanya.</div>';dd.style.display='block'};
 const tutup=()=>{dd.style.display='none'};
 inp.addEventListener('focus',()=>tampil(1));inp.addEventListener('click',()=>tampil(1));inp.addEventListener('input',()=>tampil(0));inp.addEventListener('blur',()=>setTimeout(tutup,180));
 inp.addEventListener('keydown',e=>{if(e.key==='Escape')tutup()});
 dd.addEventListener('mousedown',e=>e.preventDefault());
 dd.addEventListener('click',e=>{const b=e.target.closest('.wil-it');if(!b)return;inp.value=b.dataset.w;tutup();inp.dispatchEvent(new Event('change',{bubbles:true}))})}
function inputV(){const lastST=S.lastST;S.lastST=null;$('#main').innerHTML=`${lastST?`<div class="glass p-4 mb-4" style="border:1px solid var(--accent-text);background:color-mix(in srgb,var(--accent-text) 12%,transparent)"><b style="color:var(--accent-text)">✓ Berhasil diterbitkan</b><br>Surat Tugas <b>${esc(lastST)}</b> sudah tersimpan. Cek di Rekap &amp; Data SPPD kalau mau lihat/cetak lagi - formulir di bawah ini KOSONG untuk Surat Tugas yang BARU, bukan lanjutan dari yang barusan.</div>`:''}<h1 class="text-2xl font-bold mb-3">Formulir Surat Tugas & SPPD</h1><div class="glass p-5 mb-4"><b>1. Detail Surat Tugas</b>
 <p class="text-xs" style="color:var(--text-2)">Nomor Surat Tugas & SPPD dibuat otomatis (dikunci agar tidak ganda).</p>
 <div class="grid gap-3 md:grid-cols-3"><div><label>Tanggal Surat Tugas</label><input id="f1" type="date" class="inp" value="${today()}" min="${today()}"></div><div><label>Tanggal Berangkat</label><input id="f2" type="date" class="inp" value="${today()}" min="${today()}"></div><div><label>Lama Bertugas (hari)</label><input id="f3" type="number" min="1" value="1" class="inp"></div>
 <div><label>Bidang</label><select id="f4" class="inp">${BIDX().map(b=>`<option>${b}</option>`).join('')}</select></div><div class="md:col-span-2"><label for="f5">Tempat Tujuan (pilih dari daftar atau ketik sendiri)</label><input id="f5" class="inp" maxlength="150" autocomplete="off" placeholder="Pilih dari daftar atau ketik sendiri"></div>
 <div class="md:col-span-3"><label for="f7">Sub Kegiatan (sesuai DPA Bidang terkait)</label><select id="f7" class="inp"><option value="">— Tidak ada (opsional) —</option></select><small id="f7h" style="color:var(--text-2)"></small></div></div><div class="grid gap-3 md:grid-cols-3 mt-3"><div><label for="fsb">Sumber pembayaran</label><select id="fsb" class="inp"><option value="">Satpol PP dan Kebakaran (anggaran sendiri)</option><option value="lain">Dibayar instansi lain</option></select></div><div class="md:col-span-2"><label for="fin">Nama instansi pembayar</label><input id="fin" class="inp" maxlength="120" placeholder="mis. Pemerintah Provinsi NTT" disabled></div></div><small style="color:var(--text-2)">Kolom nama instansi aktif kalau memilih "Dibayar instansi lain". Surat Tugas ini tidak dihitung di Kwitansi/DPA/BKU dan nama instansi tercetak di SPPD poin 9a.</small>
 <label>Maksud Perjalanan Dinas</label><textarea id="f6" rows="3" class="inp"></textarea>
 <label for="fds">Dasar <small style="font-weight:400;color:var(--text-2)">(opsional — kosongkan bila tidak dipakai. Tulis satu dasar per baris, nomor 1, 2, 3 dibuat otomatis)</small></label><textarea id="fds" rows="4" class="inp" placeholder="Contoh:&#10;Undang - Undang Nomor 6 Tahun 2016 tentang Desa&#10;Peraturan Pemerintah Nomor 16 Tahun 2018 tentang Satuan Polisi Pamong Praja"></textarea>
 <div class="flex gap-2 mt-1 flex-wrap"><button class="btn2" type="button" id="fdsL"><span class="ms">history</span> Pakai Dasar terakhir</button><button class="btn2" type="button" id="fdsX"><span class="ms">backspace</span> Kosongkan</button></div></div>
 <div class="glass p-5 mb-4"><b>2. Pegawai yang Ditugaskan</b><input id="pq" class="inp mt-2" type="search" placeholder="Cari pegawai: ketik nama, NIP, atau jabatan…" aria-label="Cari pegawai" autocomplete="off" style="width:100%"><div id="pqn" class="text-xs mt-1" style="color:var(--text-2)"></div><div class="flex gap-2 mt-2"><select id="ps" class="inp"><option value="">— Pilih pegawai —</option>${S.pg.map(p=>`<option value="${esc(p.NIP)}">${esc(p.Nama)}</option>`).join('')}</select><button class="btn" id="pa">Tambah</button></div><div id="warn" class="mt-3"></div><div id="chips" class="mt-3"></div></div>
 <div id="dpaW"></div>
 <div class="flex flex-wrap gap-2"><button class="btn btn-kn" id="sb">Terbitkan SPPD</button>${adm()?'<button class="btn2 btn-kn" id="sbk" title="1 Surat Tugas + 1 SPPD: petugas no. 1 di kolom 2, petugas lain sebagai Pengikut"><span class="ms">group</span> Terbitkan 1 SPPD</button>':''}</div>`;chips();
 $('#fsb').onchange=()=>{const l=$('#fsb').value==='lain';$('#fin').disabled=!l;if(l)$('#fin').focus();else $('#fin').value=''};
 $('#fdsL').onclick=()=>{const d=store.get('sppd_dasar');if(!d)return toast('Belum ada Dasar tersimpan di perangkat ini.',1);$('#fds').value=d};$('#fdsX').onclick=()=>{$('#fds').value=''};
 $('#pa').onclick=()=>{const v=$('#ps').value;if(!v||S.pick.includes(v))return;const c=clash(v,$('#f2').value,$('#f3').value);if(c)return warn([msgClash(v,c)+' dan tidak dapat ditambahkan.']);S.pick.push(v);warn([]);chips();const pq=$('#pq');if(pq&&pq.value){pq.value='';refreshPs();pq.focus()}};
 wilDd_('f5');$('#ps').onchange=()=>{if(!$('#ps').value)return;$('#pa').click();$('#ps').value=''}; // pilih pegawai dari daftar = langsung masuk (tanpa klik Tambah)
 $('#pq').oninput=refreshPs;$('#pq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#pa').click()}};
 $('#f2').onchange=$('#f3').oninput=refreshPs;refreshPs();
 $('#f1').onchange=loadSubKeg;$('#f4').onchange=loadSubKeg;$('#f7').onchange=subKegHint;loadSubKeg();
 const terbit=async khusus=>{if($('#f1').value<today()||$('#f2').value<today())return toast('Tanggal tidak boleh tanggal yang sudah berlalu.',1);
  if(khusus&&!await confirmDlg('Terbitkan Khusus:\n• 1 Surat Tugas + 1 SPPD (hanya 2 nomor)\n• Petugas no. 1 di kolom 2 SPPD\n• Petugas lainnya masuk kolom 8 Pengikut (Tanggal Lahir dari NIP, Keterangan dari Jabatan)\n\nLanjutkan?','Terbitkan Khusus'))return;
  dpaWarn();const dw=S._dpaW;if(dw&&dw.lvl==='minus'&&!await confirmDlg('⚠ PERINGATAN SISA DPA\n\nPerkiraan biaya Surat Tugas ini '+rpf(dw.est)+' melebihi perkiraan sisa DPA Bidang '+dw.bd+'.\nPerkiraan sisa setelah ST ini: '+rpf(dw.sisa)+'\n\nTetap terbitkan Surat Tugas?','Tetap Terbitkan'))return;
  if(!$('#f5').value.trim())return toast('Isi Tempat Tujuan.',1);
  const sk=$('#f7').selectedOptions[0];
  if($('#fsb').value==='lain'&&!$('#fin').value.trim())return toast('Isi nama instansi pembayar.',1);
  const f={tgl:$('#f1').value,berangkat:$('#f2').value,lama:$('#f3').value,bidang:$('#f4').value,tujuan:$('#f5').value.trim(),maksud:$('#f6').value,dasar:$('#fds')?$('#fds').value.trim():'',nips:S.pick,subKegiatan:sk&&sk.value?sk.dataset.nama:'',jenisPerjalanan:sk&&sk.value?sk.dataset.jenis:'',khusus:!!khusus,instansi:$('#fsb').value==='lain'?$('#fin').value.trim():''};
  const pl=prosesLayar(khusus?'Menerbitkan Surat Tugas Khusus':'Menerbitkan Surat Tugas & SPPD','Menyimpan data dan mengambil nomor Surat Tugas…'); // animasi proses di tengah layar sampai pratinjau Surat Tugas siap
  try{const r=await run(()=>api('saveST',S.t,f));if(!r)return;if(f.dasar)store.set('sppd_dasar',f.dasar);toast('Terbit: '+r.noST);S.pick=[];S.view='rekap';S.page=1;const pvP=run(()=>api(khusus?'preview':'previewST',S.t,r.noST)); /* pratinjau diminta BERSAMAAN dengan pembaruan data (sebelumnya berurutan: waktu tunggu dijumlahkan) */pl.step('Nomor '+r.noST+' terbit. Memperbarui data…');await load();pl.step(khusus?'Menyiapkan Surat Tugas & SPPD Khusus…':'Menyiapkan tampilan Surat Tugas…');const v=await pvP;pl.tutup();if(v)khusus?prev(v,r.noST):prev(v,r.noST,'pdfST')}finally{pl.tutup()}};
 $('#sb').onclick=()=>terbit(false);if($('#sbk'))$('#sbk').onclick=()=>terbit(true)}
function chips(){$('#chips').innerHTML=S.pick.map((n,i)=>{const p=S.pg.find(x=>String(x.NIP)===n);return`<div class="glass p-3 mb-2 flex justify-between items-center"><div><b>${i+1}. ${esc(p.Nama)}</b><br><small>${esc(p.Pangkat)} · NIP ${esc(p.NIP)} · ${esc(p.Jabatan)}</small></div><button class="btn-d" aria-label="Hapus" onclick="S.pick.splice(${i},1);chips()"><span class="ms">close</span></button></div>`}).join('')||'<small style="color:var(--text-2)">Belum ada pegawai dipilih.</small>';dpaWarn()}

async function inslV(){
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Pembayaran dari Instansi Lain</h1><p class="text-xs mb-3" style="color:var(--text-2)">Tandai Surat Tugas yang biaya perjalanannya dibayar instansi lain, lengkap dengan nama instansinya. Halaman ini hanya mencatat; data Surat Tugas tidak diubah.</p>
 <div class="glass p-4 mb-4 grid gap-3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div style="grid-column:1/-1"><input id="ilq" class="inp" placeholder="Cari nomor Surat Tugas, tujuan, atau instansi…"></div>
  <select id="ilb" class="inp"><option value="">Semua bidang</option>${BID.map(b=>`<option>${esc(b)}</option>`).join('')}</select><input id="ilm" type="month" class="inp">
  <select id="ils" class="inp"><option value="">Semua Surat Tugas</option><option value="tanda">Dibayar instansi lain</option><option value="belum">Belum ditandai</option></select><button class="btn2" id="ilr"><span class="ms">refresh</span> Muat ulang</button></div>
 <div id="ilRes"><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat Surat Tugas…</div></div>`;
 const F=S.ilF=S.ilF||{q:'',b:'',m:'',s:'tanda'};S.ilPage=1;$('#ilq').value=F.q;$('#ilb').value=F.b;$('#ilm').value=F.m;$('#ils').value=F.s;
 const muat=async segar=>{let r;try{r=await run(()=>api('inslList',S.t,segar?1:0))}catch(e){return}if(!$('#ilRes'))return;if(!r||!Array.isArray(r.list)){$('#ilRes').innerHTML='<div class="glass p-5" style="color:var(--text-2)">Data belum bisa dimuat. Tekan Muat ulang.</div>';return}S.ilD=r;if(r.bidang&&$('#ilb')){$('#ilb').value=r.bidang;$('#ilb').disabled=true;F.b=r.bidang}inslRender()};
 $('#ilq').oninput=e=>{F.q=e.target.value;S.ilPage=1;clearTimeout(S._ilT);S._ilT=setTimeout(inslRender,250)};
 $('#ilb').onchange=e=>{F.b=e.target.value;S.ilPage=1;inslRender()};$('#ilm').onchange=e=>{F.m=e.target.value;S.ilPage=1;inslRender()};$('#ils').onchange=e=>{F.s=e.target.value;S.ilPage=1;inslRender()};$('#ilr').onclick=()=>muat(1);
 if(S.ilD)inslRender();muat(0)}
function inslRender(){const r=S.ilD,el=$('#ilRes');if(!r||!el)return;const F=S.ilF,q=F.q.trim().toLowerCase();
 const dasar=r.list.filter(k=>(!F.b||k.bidang===F.b)&&(!F.m||String(k.tgl).slice(0,7)===F.m)&&(!q||[k.id,k.tujuan,k.maksud,k.instansi].join(' ').toLowerCase().includes(q))),v=F.s==='tanda'?dasar.filter(k=>k.instansi):F.s==='belum'?dasar.filter(k=>!k.instansi):dasar;
 const n=15,pgs=Math.max(1,Math.ceil(v.length/n));S.ilPage=Math.min(S.ilPage,pgs);const hal=v.slice((S.ilPage-1)*n,S.ilPage*n),tanda=dasar.filter(k=>k.instansi).length;
 const kartu=(l,j,ak)=>`<div class="glass p-3" style="--ak:${ak}"><small style="color:var(--text-2)">${l}</small><div class="text-xl font-bold">${j}</div></div>`;
 el.innerHTML=`<div class="grid gap-3 sm:grid-cols-3 mb-4">${kartu('Total Surat Tugas',dasar.length,'#60a5fa')}${kartu('Dibayar instansi lain',tanda,'#a78bfa')}${kartu('Belum ditandai',dasar.length-tanda,'#fbbf24')}</div>
 <div class="glass p-2 overflow-x-auto"><table class="w-full cms-tb" style="min-width:920px"><thead><tr><th>No. Surat Tugas</th><th>Tanggal</th><th>Rincian Perjalanan Dinas</th><th>Tujuan</th><th>Bidang</th><th>Instansi pembayar</th>${r.tulis?'<th>Aksi</th>':''}</tr></thead><tbody>
 ${hal.length?hal.map(k=>`<tr data-ild="${esc(k.id)}" style="cursor:pointer" title="Klik untuk melihat detail"><td class="t" data-l="No. Surat Tugas"><div class="cc"><b>${esc(k.id)}</b></div></td><td class="t" data-l="Tanggal">${idn(k.tgl)}</td><td class="t" data-l="Rincian"><div class="cc">${esc(k.maksud||'-')}<br><small>${k.orang} petugas</small></div></td><td class="t" data-l="Tujuan">${esc(k.tujuan)}</td><td class="t" data-l="Bidang">${badge(k.bidang)}</td>
 <td class="t" data-l="Instansi"><div class="cc">${k.instansi?`<span class="bd" style="background:rgba(167,139,250,.18);color:var(--accent-text)">${esc(k.instansi)}</span>${k.cat?`<br><small style="color:var(--text-2)">${esc(k.cat)}</small>`:''}`:'<span style="color:var(--text-2)">-</span>'}</div></td>
 ${r.tulis?`<td class="t" data-l="Aksi"><div class="flex gap-1 flex-wrap" style="justify-content:flex-end"><button class="btn2" data-il="${esc(k.id)}" style="white-space:nowrap">${k.instansi?'<span class="ms">edit</span> Ubah':'<span class="ms">handshake</span> Tandai'}</button>${k.instansi?`<button class="btn-d" data-ilh="${esc(k.id)}" title="Lepas penandaan"><span class="ms">link_off</span></button>`:''}</div></td>`:''}</tr>`).join(''):`<tr><td class="t" colspan="${r.tulis?7:6}" style="color:var(--text-2)">${F.s==='tanda'&&!F.q&&!F.m?'Belum ada Surat Tugas yang dibayar instansi lain. Pilih "Semua Surat Tugas" di filter untuk menandai.':'Tidak ada Surat Tugas yang cocok dengan filter.'}</td></tr>`}
 </tbody></table></div><div class="flex justify-between items-center mt-3"><small>${v.length} Surat Tugas</small><div class="flex gap-2 items-center"><button class="btn2" id="ilp">‹</button><b>${S.ilPage} / ${pgs}</b><button class="btn2" id="iln">›</button></div></div>`;
 $('#ilp').onclick=()=>{S.ilPage=Math.max(1,S.ilPage-1);inslRender()};$('#iln').onclick=()=>{S.ilPage=Math.min(pgs,S.ilPage+1);inslRender()};
 const cari=id=>r.list.find(x=>x.id===id);
 el.querySelectorAll('[data-il]').forEach(b=>b.onclick=e=>{e.stopPropagation();inslDlg(cari(b.dataset.il))});
 el.querySelectorAll('tr[data-ild]').forEach(tr=>tr.onclick=e=>{if(e.target.closest('button'))return;inslDetail(cari(tr.dataset.ild),r.tulis)});
 el.querySelectorAll('[data-ilh]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const k=cari(b.dataset.ilh);if(!k)return;if(!await confirmDlg('Lepas penandaan "dibayar '+k.instansi+'" pada Surat Tugas '+k.id+'?\n\nData Surat Tugas tidak berubah.','Lepas Penandaan'))return;const ok=await run(()=>api('inslHapus',S.t,k.id),'Penandaan dilepas');if(ok){Object.assign(k,{instansi:'',cat:'',oleh:'',waktu:''});if(S.ins)S.ins.delete(k.id);inslRender()}})}
function inslDlg(k){if(!k)return;const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">${k.instansi?'Ubah':'Tandai'} dibayar instansi lain</h2><small style="color:var(--text-2)">${esc(k.id)} · ${esc(k.maksud||'-')} · ${esc(k.tujuan)}</small>
 <label for="il1">Nama instansi pembayar</label><input id="il1" class="inp" maxlength="120" placeholder="mis. Pemerintah Provinsi NTT" value="${esc(k.instansi||'')}">
 <label for="il2">Catatan (boleh kosong)</label><input id="il2" class="inp" maxlength="300" placeholder="mis. sesuai surat undangan" value="${esc(k.cat||'')}">
 <p id="il3" class="mt-3" style="color:var(--red)"></p><div class="flex gap-2 justify-end mt-4"><button class="btn2" id="ilx">Batal</button><button class="btn" id="ils2">Simpan</button></div></div>`;document.body.appendChild(m);
 $('#ilx').onclick=()=>m.remove();$('#il1').focus();
 $('#ils2').onclick=async()=>{const ins=$('#il1').value.trim(),ct=$('#il2').value.trim();if(!ins){$('#il3').textContent='Isi nama instansi pembayar.';return}
  const d=busy($('#ils2'),'Menyimpan…');try{const x=await run(()=>api('inslSimpan',S.t,k.id,ins,ct),'Penandaan disimpan');if(x){Object.assign(k,{instansi:x.instansi,cat:x.cat,oleh:x.oleh,waktu:x.waktu});(S.ins=S.ins||new Set()).add(k.id);m.remove();inslRender()}}finally{d()}}}
function inslDetail(k,tulis){if(!k)return;const rs=(S.d||[]).filter(x=>x.NoST===k.id),a=rs[0]||{},m=document.createElement('div');m.className='modal';
 const row=(l,v)=>`<div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px solid rgba(128,128,128,.2)"><div style="flex:0 0 38%;color:var(--text-2);font-size:.85em">${l}</div><div style="flex:1;min-width:0;overflow-wrap:anywhere">${v}</div></div>`;
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-lg" style="max-height:calc(90vh / var(--uz,1));overflow:auto"><h2 class="text-lg font-bold">Detail Surat Tugas</h2><small style="color:var(--text-2)">${esc(k.id)}</small>
 <div class="mt-3">${row('Tanggal Surat Tugas',idn(k.tgl))}${a.Berangkat?row('Berangkat',idn(a.Berangkat)+(a.Kembali?' s/d '+idn(a.Kembali):'')+' ('+esc(a.Lama)+' hari)'):''}${row('Rincian Perjalanan Dinas',esc(k.maksud||'-'))}${row('Tempat Tujuan',esc(k.tujuan||'-'))}${row('Bidang',esc(k.bidang||'-'))}${a.SubKegiatan?row('Sub Kegiatan',esc(a.SubKegiatan)):''}
 ${row('Sumber pembayaran',k.instansi?'<b>Dibayar instansi lain</b>':'Satpol PP dan Kebakaran (anggaran sendiri)')}${k.instansi?row('Instansi pembayar','<b>'+esc(k.instansi)+'</b>')+(k.cat?row('Catatan',esc(k.cat)):''):''}</div>
 <div class="mt-4"><b>Petugas (${rs.length||k.orang})</b></div>
 ${rs.length?`<ol style="margin:6px 0 0 18px">${rs.map(x=>`<li style="margin:3px 0">${esc(x.Nama)}<br><small style="color:var(--text-2)">${esc(x.Jabatan||'')}</small></li>`).join('')}</ol>`:'<p class="text-xs mt-1" style="color:var(--text-2)">Daftar petugas tidak tersedia untuk Surat Tugas ini.</p>'}
 <div class="flex gap-2 justify-end mt-5">${tulis?'<button class="btn2" id="ldE"><span class="ms">edit</span> Ubah penandaan</button>':''}<button class="btn" id="ldX">Tutup</button></div></div>`;document.body.appendChild(m);
 $('#ldX').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()};if($('#ldE'))$('#ldE').onclick=()=>{m.remove();inslDlg(k)}}
async function rekV(){
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Data Rekening Petugas</h1><p class="text-xs mb-3" style="color:var(--text-2)">Khusus Super Admin. Nomor rekening dipakai untuk CMS dan Pengecekan Pembayaran. Disimpan di sheet <b>REKENING_PETUGAS</b>; daftar petugas diambil dari Data Master Pegawai.</p>
 <div class="glass pg-fix p-4 mb-4 grid gap-3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div style="grid-column:1/-1"><input id="rkq" class="inp" placeholder="Cari nama, NIP, atau jabatan…"></div>
  <select id="rks" class="inp"><option value="">Semua petugas</option><option value="belum">Belum ada rekening</option><option value="sudah">Sudah ada rekening</option></select>
  <label class="flex items-center gap-2"><input type="checkbox" id="rkn"> Tampilkan nonaktif</label><button class="btn2" id="rkm"><span class="ms">refresh</span> Muat ulang</button></div>
 <div id="rkRes"><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat data rekening…</div></div>`;
 const F=S.rk=S.rk||{q:'',s:'',n:false};S.rkPage=1;$('#rkq').value=F.q;$('#rks').value=F.s;$('#rkn').checked=F.n;
 const muat=async()=>{let r;try{r=await run(()=>api('rekList',S.t))}catch(e){return}if(!$('#rkRes'))return;if(!r||!Array.isArray(r.list)){$('#rkRes').innerHTML='<div class="glass p-5" style="color:var(--text-2)">Data belum bisa dimuat. Tekan Muat ulang.</div>';return}S.rkD=r;rekRender()};
 $('#rkq').oninput=e=>{F.q=e.target.value;S.rkPage=1;clearTimeout(S._rkT);S._rkT=setTimeout(rekRender,250)};
 $('#rks').onchange=e=>{F.s=e.target.value;S.rkPage=1;rekRender()};$('#rkn').onchange=e=>{F.n=e.target.checked;S.rkPage=1;rekRender()};$('#rkm').onclick=muat;
 if(S.rkD)rekRender();muat()}
function rekRender(){const r=S.rkD,el=$('#rkRes');if(!r||!el)return;const F=S.rk,q=F.q.trim().toLowerCase();
 const dasar=r.list.filter(p=>(F.n||p.aktif||p.tdkCocok)&&(!q||[p.nama,p.nip,p.jabatan].join(' ').toLowerCase().includes(q))),v=F.s==='belum'?dasar.filter(p=>!p.ada):F.s==='sudah'?dasar.filter(p=>p.ada):dasar;
 const n=25,pgs=Math.max(1,Math.ceil(v.length/n));S.rkPage=Math.min(S.rkPage,pgs);const hal=v.slice((S.rkPage-1)*n,S.rkPage*n),ada=dasar.filter(p=>p.ada).length;
 const kartu=(l,j,ak)=>`<div class="glass p-3" style="--ak:${ak}"><small style="color:var(--text-2)">${l}</small><div class="text-xl font-bold">${j}</div></div>`;
 el.innerHTML=`<div class="grid gap-3 sm:grid-cols-3 mb-4">${kartu('Total petugas',dasar.length,'#60a5fa')}${kartu('Sudah ada rekening',ada,'#34d399')}${kartu('Belum ada rekening',dasar.length-ada,'#fbbf24')}</div>
 <div class="glass pg-fix p-2 overflow-x-auto"><table class="w-full cms-tb" style="min-width:900px"><thead><tr><th>Nama</th><th>NIP</th><th>Bank</th><th>No. Rekening</th><th>Atas Nama</th><th>Aksi</th></tr></thead><tbody>
 ${hal.length?hal.map(p=>`<tr><td class="t" data-l="Nama"><div class="cc"><b>${esc(p.nama)}</b>${p.jabatan?`<br><small style="color:var(--text-2)">${esc(p.jabatan)}</small>`:''}${p.aktif?'':'<br><small style="color:var(--red)">Nonaktif</small>'}${p.tdkCocok?'<br><small style="color:var(--red)">NIP tidak ada di Data Pegawai</small>':''}</div></td><td class="t" data-l="NIP">${esc(p.nip)}</td>
 <td class="t" data-l="Bank">${p.ada?esc(p.bank||'Bank NTT'):'-'}</td><td class="t" data-l="No. Rekening">${p.ada?esc(p.rek):'<span style="color:var(--text-2)">Belum diisi</span>'}</td><td class="t" data-l="Atas Nama">${esc(p.an||'-')}</td>
 <td class="t" data-l="Aksi"><div class="flex gap-2" style="justify-content:flex-end"><button class="btn2" data-rk="${esc(p.nip)}">${p.ada?'Ubah':'Isi rekening'}</button>${p.ada?`<button class="btn-d" data-rkh="${esc(p.nip)}">Hapus</button>`:''}</div></td></tr>`).join(''):`<tr><td class="t" colspan="6" style="color:var(--text-2)">Tidak ada petugas yang cocok dengan filter.</td></tr>`}
 </tbody></table></div><div class="flex justify-between items-center mt-3"><small>${v.length} petugas</small><div class="flex gap-2 items-center"><button class="btn2" id="rkp">‹</button><b>${S.rkPage} / ${pgs}</b><button class="btn2" id="rkx">›</button></div></div>`;
 $('#rkp').onclick=()=>{S.rkPage=Math.max(1,S.rkPage-1);rekRender()};$('#rkx').onclick=()=>{S.rkPage=Math.min(pgs,S.rkPage+1);rekRender()};
 const cari=nip=>r.list.find(x=>x.nip===nip);
 el.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>rekDlg(cari(b.dataset.rk)));
 el.querySelectorAll('[data-rkh]').forEach(b=>b.onclick=async()=>{const p=cari(b.dataset.rkh);if(!p)return;if(!await confirmDlg('Hapus data rekening '+p.nama+' (NIP '+p.nip+')?\n\nHanya nomor rekeningnya yang dihapus. Data pegawai, Surat Tugas, dan Kwitansi tidak berubah.','Hapus Rekening'))return;
  const ok=await run(()=>api('rekHapus',S.t,p.nip),'Rekening dihapus');if(ok){Object.assign(p,{ada:false,rek:'',an:'',bank:''});if(p.tdkCocok)S.rkD.list=S.rkD.list.filter(x=>x!==p);rekRender()}})}
function rekDlg(p){if(!p)return;const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="glass2 p-6 w-full max-w-md"><h2 class="text-lg font-bold">${p.ada?'Ubah':'Isi'} Rekening Petugas</h2><small style="color:var(--text-2)">${esc(p.nama)} · NIP ${esc(p.nip)}</small>
 <label for="rk1">Bank</label><input id="rk1" class="inp" maxlength="40" value="${esc(p.bank||'Bank NTT')}">
 <label for="rk2">Nomor rekening</label><input id="rk2" class="inp" inputmode="numeric" autocomplete="off" maxlength="40" placeholder="hanya angka" value="${esc(p.rek||'')}">
 <label for="rk3">Atas nama (boleh kosong)</label><input id="rk3" class="inp" maxlength="100" placeholder="kosong = sama dengan nama petugas" value="${esc(p.an||'')}">
 <p id="rk4" class="mt-3" style="color:var(--red)"></p><div class="flex gap-2 justify-end mt-4"><button class="btn2" id="rkb">Batal</button><button class="btn" id="rks2">Simpan</button></div></div>`;document.body.appendChild(m);
 $('#rkb').onclick=()=>m.remove();$('#rk2').focus();
 $('#rks2').onclick=async()=>{const bk=$('#rk1').value.trim(),rk=$('#rk2').value.replace(/[\s.\-]/g,''),an=$('#rk3').value.trim();if(!/^\d{5,30}$/.test(rk)){$('#rk4').textContent='Nomor rekening hanya boleh angka (5 sampai 30 digit).';return}
  const d=busy($('#rks2'),'Menyimpan…');try{const ok=await run(()=>api('rekSimpan',S.t,p.nip,p.nama,bk,rk,an),'Rekening disimpan');if(ok){Object.assign(p,{ada:true,rek:rk,an:an,bank:bk||'Bank NTT'});m.remove();rekRender()}}finally{d()}}}
async function pegV(){let c=S.pegCache;if(!c){c=await run(()=>api('pegawaiList',S.t));if(!c)return;S.pegCache=c}
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Data Master Pegawai</h1><div class="glass pg-fix p-5 mb-4 grid gap-2 md:grid-cols-6"><input id="n1" class="inp" placeholder="Nama"><input id="n2" class="inp" placeholder="Pangkat/Gol"><input id="n3" class="inp" placeholder="NIP"><input id="n4" class="inp" placeholder="Jabatan"><input id="n5" class="inp" placeholder="Tingkat Biaya (mis. F)"><button class="btn" id="ad">Tambah</button></div>
 <div class="glass pg-fix p-4 mb-4 grid gap-3" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div style="grid-column:1/-1"><input id="pgq" class="inp" placeholder="Cari nama, NIP, atau jabatan…"></div><select id="pgs" class="inp"><option value="">Semua pegawai</option><option value="aktif">Aktif saja</option><option value="non">Nonaktif saja</option></select></div>
 <div id="pgRes"></div>`;
 $('#ad').onclick=async()=>{const p={Nama:$('#n1').value,Pangkat:$('#n2').value,NIP:$('#n3').value,Jabatan:$('#n4').value,Tingkat:$('#n5').value};if(!p.Nama||!p.NIP)return toast('Nama & NIP wajib',1);await run(()=>api('savePegawai',S.t,p),'Pegawai ditambahkan');S.pegCache=null;await load()};
 const F=S.pgF=S.pgF||{q:'',s:''};S.pgPage=S.pgPage||1;$('#pgq').value=F.q;$('#pgs').value=F.s;
 $('#pgq').oninput=e=>{F.q=e.target.value;S.pgPage=1;clearTimeout(S._pgT);S._pgT=setTimeout(pegRender,250)};$('#pgs').onchange=e=>{F.s=e.target.value;S.pgPage=1;pegRender()};
 pegRender()}
function pegRender(){const c=S.pegCache,el=$('#pgRes');if(!c||!el)return;const F=S.pgF,q=F.q.trim().toLowerCase();
 const v=c.filter(p=>(!q||[p.Nama,p.NIP,p.Jabatan].join(' ').toLowerCase().includes(q))&&(F.s==='aktif'?p.Aktif==='Ya':F.s==='non'?p.Aktif!=='Ya':true));
 const n=25,pgs=Math.max(1,Math.ceil(v.length/n));S.pgPage=Math.min(Math.max(1,S.pgPage||1),pgs);const hal=v.slice((S.pgPage-1)*n,S.pgPage*n);
 el.innerHTML=`<div class="glass pg-fix p-2 overflow-x-auto"><table class="w-full cms-tb" style="min-width:820px"><thead><tr><th>Nama</th><th>Pangkat/Gol</th><th>NIP</th><th>Jabatan</th><th>Tingkat Biaya</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${hal.length?hal.map(p=>`<tr><td class="t" data-l="Nama"><b>${esc(p.Nama)}</b></td><td class="t" data-l="Pangkat/Gol">${esc(p.Pangkat)}</td><td class="t" data-l="NIP">${esc(p.NIP)}</td><td class="t" data-l="Jabatan">${esc(p.Jabatan)}</td><td class="t" data-l="Tingkat Biaya">${esc(p.TingkatBiaya)}</td><td class="t" data-l="Status">${p.Aktif==='Ya'?'<span style="color:var(--accent-text);font-weight:600">● Aktif</span>':'<span style="color:var(--red);font-weight:600">● Nonaktif</span>'}</td><td class="t" data-l="Aksi"><div class="flex gap-2"><button class="btn2" data-ed="${esc(p.NIP)}">Ubah</button>${p.Aktif==='Ya'?`<button class="btn-d" data-hp="${esc(p.NIP)}">Hapus</button>`:`<button class="btn2" data-pl="${esc(p.NIP)}">Pulihkan</button>`}</div></td></tr>`).join(''):`<tr><td class="t" colspan="7" style="color:var(--text-2)">Tidak ada pegawai yang cocok dengan pencarian.</td></tr>`}</tbody></table></div><div class="flex justify-between items-center mt-3"><small>${v.length} pegawai</small><div class="flex gap-2 items-center"><button class="btn2" id="pgp">‹</button><b>${S.pgPage} / ${pgs}</b><button class="btn2" id="pgx">›</button></div></div>`;
 $('#pgp').onclick=()=>{S.pgPage=Math.max(1,S.pgPage-1);pegRender()};$('#pgx').onclick=()=>{S.pgPage=Math.min(pgs,S.pgPage+1);pegRender()};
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
 <select id="u4" class="inp" aria-label="Peran"><option>Pegawai</option><option>Admin</option><option>Kasubag Keuangan</option><option>Bendahara</option><option>KABID</option><option>KASI</option><option>SEKRETARIS</option><option>Super Admin</option></select><select id="u6" class="inp" aria-label="Bidang"><option value="">— Bidang —</option>${BID.map(b=>`<option>${b}</option>`).join('')}</select><input id="u5" class="inp" placeholder="Foto profil: link/ID Drive atau URL (opsional)" aria-label="Foto profil">
 <button class="btn" id="au">Buat Akun</button></div>
 <p class="text-xs mb-3" style="color:var(--text-2)"><b>Super Admin:</b> semua fitur dan semua bidang. <b>Admin:</b> hanya data, DPA, kwitansi, dan laporan bidangnya sendiri (tanpa Data Pegawai). <b>Kasubag Keuangan:</b> Dashboard, DPA, Cetak Kwitansi, dan Buku Kas Umum (BKU) untuk semua bidang. <b>Bendahara:</b> Dashboard, DPA (hanya lihat), Cetak Kwitansi, dan Buku Kas Umum (BKU) untuk semua bidang. <b>KABID / KASI:</b> Dashboard dan DPA (hanya lihat) bidangnya sendiri (wajib pilih Bidang). <b>SEKRETARIS:</b> Dashboard dan DPA (hanya lihat) semua bidang (tetap pilih Bidang). <b>Pegawai:</b> hanya Dashboard. Foto profil dan Bidang juga bisa diatur di sheet USERS.</p>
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
 ${bl('Penandatangan Surat Tugas & SPPD','Pimpinan yang menandatangani Surat Tugas dan SPPD. File tanda tangan (PNG) diatur di Pengaturan Cetak.',f('TTD_JABATAN','Jabatan')+f('TTD_NAMA','Nama')+f('TTD_PANGKAT','Pangkat / Golongan')+f('TTD_NIP','NIP')+`<div class="md:col-span-2"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="TTD_LANGSUNG" ${Number(c.TTD_LANGSUNG)===1?'checked':''}> Ditandatangani Kepala Satuan langsung (hilangkan tulisan "an." di Surat Tugas &amp; SPPD)</label></div>`)}
 ${bl('Kuasa Pengguna Anggaran (Kwitansi)','Tampil pada bagian "Mengetahui".',f('KWI_KPA_NAMA','Nama')+f('KWI_KPA_NIP','NIP'))}
 ${bl('Bendahara Pengeluaran (Kwitansi)','',f('KWI_BENDAHARA_NAMA','Nama')+f('KWI_BENDAHARA_NIP','NIP'))}
 ${bl('Pejabat Pelaksana Teknis Kegiatan - Kepala Bidang (Kwitansi)','Otomatis mengikuti bidang pada Surat Tugas. Kosongkan jika belum ada.',BID.map(b=>f('KWI_PPTK_'+b.toUpperCase()+'_NAMA','Kepala Bidang '+b+' — Nama')+f('KWI_PPTK_'+b.toUpperCase()+'_NIP','Kepala Bidang '+b+' — NIP')).join('')+f('KWI_PPTK_PIMPINAN_NAMA','Surat Tugas Pimpinan — Nama')+f('KWI_PPTK_PIMPINAN_NIP','Surat Tugas Pimpinan — NIP'))}
 <button class="btn" id="sj">Simpan Pejabat Penandatangan</button><div id="pimBox" class="mt-6"></div>`;
 $('#sj').onclick=async()=>{const o={};K.forEach(k=>o[k]=$('#'+k).value);o.TTD_LANGSUNG=$('#TTD_LANGSUNG').checked?1:0;const ok=await run(async()=>{await api('saveCfg',S.t,o);return true},'Pejabat penandatangan disimpan');if(ok)cfgIsi_(o)};
 $('#main').addEventListener('input',()=>{S._cfgDirty=true});pimCfgPasang_()}
// ---------- Surat Tugas & SPPD Khusus Pimpinan (Kepala Satuan; kop Sekretariat Daerah; penanda tangan Asisten) ----------
const PIM_K=[['PIM_KOP1','Kop baris 1'],['PIM_KOP2','Kop baris 2 (tebal)'],['PIM_ALAMAT','Alamat kop'],['PIM_KOTA','Tulisan di bawah alamat'],['PIM_NOMOR','Kode nomor surat'],['PIM_AN1','Penandatangan baris 1'],['PIM_AN2','Penandatangan baris 2'],['PIM_JAB','Jabatan Asisten'],['PIM_NAMA','Nama Asisten'],['PIM_PANGKAT','Pangkat / Golongan'],['PIM_NIP','NIP'],['PIM_PPK','Pejabat Pembuat Komitmen (SPPD butir 1)'],['PIM_PETUGAS_NIP','NIP petugas (kosongkan = otomatis Kepala Satuan)']];
async function pimCfgPasang_(){if(!$('#pimBox'))return;
 const c=S.pimCfg||await api('pimCfgGet',S.t).catch(()=>null);if(!c||!$('#pimBox'))return;S.pimCfg=c;
 $('#pimBox').innerHTML=`<div class="glass p-5 mb-4"><b>Surat Tugas Pimpinan (Kepala Satuan)</b><p class="text-xs" style="color:var(--text-2)">Kop Sekretariat Daerah dan data Asisten penanda tangan untuk menu <b>Surat Tugas Pimpinan</b>. Bila Asisten berganti, cukup ubah di sini. Nomor surat dicetak dengan bagian urut dikosongkan (ditulis tangan setelah dicetak).</p><div class="grid gap-3 md:grid-cols-2 mt-1">${PIM_K.map(x=>`<div><label for="${x[0]}">${x[1]}</label><input id="${x[0]}" class="inp" value="${esc(c[x[0]])}"></div>`).join('')}</div></div><button class="btn" id="pimSj">Simpan Pengaturan Surat Tugas Pimpinan</button>`;
 $('#pimSj').onclick=async()=>{const o={};PIM_K.forEach(x=>o[x[0]]=$('#'+x[0]).value);const r=await run(()=>api('pimCfgSave',S.t,o),'Pengaturan Surat Tugas Pimpinan disimpan');if(r)S.pimCfg=r}}
const pimRow_=(x,KS,LS)=>`<tr><td class="t" data-label="Tgl Surat">${idnF(x.TglST)}</td><td class="t" data-label="Tujuan">${esc(x.Tujuan)}</td><td class="t" data-label="Maksud">${esc(x.Maksud)}</td><td class="t" data-label="Berangkat">${idnF(x.Berangkat)}</td><td class="t" data-label="Lama">${x.Lama} hari</td><td class="t" data-label="Dibuat">${esc(x.Bidang||'Super Admin')}</td><td class="t" style="white-space:normal"><div class="pimAks aksi-k"><button class="btn2" data-pm="st" data-id="${esc(x.ID)}" title="Cetak Surat Tugas" aria-label="Cetak Surat Tugas"><span class="ms">description</span></button><button class="btn2" data-pm="sp" data-id="${esc(x.ID)}" title="Cetak SPPD" aria-label="Cetak SPPD"><span class="ms">flight_takeoff</span></button><button class="btn2" data-mn="${esc(x.ID)}" data-f="${[KS.has('PIM:'+x.ID)?'kwok':'',LS.has('PIM:'+x.ID)?'lpok':'',sup()||x.Bidang===S.bidang?'ed':''].filter(Boolean).join(',')}" title="Aksi lainnya" aria-label="Aksi lainnya" aria-haspopup="true"><span class="ms">more_vert</span></button></div></td></tr>`;
function pimTbody_(L){const KS=new Set(S.kwi.map(q=>q.NoST)),LS=new Set(S.lap.map(q=>q.NoST)); // indeks sekali, tidak dicari ulang per baris
 return L.length?L.map(x=>pimRow_(x,KS,LS)).join(''):'<tr><td class="t" colspan="7" style="color:var(--text-2)">Belum ada Surat Tugas Pimpinan.</td></tr>'}
function pimMenu_(b){const lama=document.getElementById('aksi-mn'),sama=lama&&lama._b===b;if(lama)lama.remove();if(sama)return;
 const id=b.dataset.mn,f=(b.dataset.f||'').split(','),it=(a,ic,t,c)=>`<button type="button" role="menuitem" data-a="${a}"${c?' class="'+c+'"':''}><span class="ms">${ic}</span>${t}</button>`;
 const m=document.createElement('div');m.id='aksi-mn';m.className='aksi-mn';m.setAttribute('role','menu');m._b=b;
 m.innerHTML=it('kw','receipt_long','Kwitansi'+(f.includes('kwok')?' ✓':''))+it('lp','summarize','Laporan'+(f.includes('lpok')?' ✓':''))+(f.includes('ed')?'<hr>'+it('ed','edit','Ubah')+it('del','delete','Hapus','d'):'');
 document.body.appendChild(m);const r=b.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;let t=r.bottom+6;if(t+h>innerHeight-8)t=Math.max(8,r.top-h-6);
 m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';m.style.top=t+'px';
 m.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{m.remove();const q=document.createElement('button');q.dataset.id=id;q.dataset.pm=x.dataset.a;pimAksi_(q)});
 if(!window._aksiMn){window._aksiMn=1;const tutup=()=>{const e=document.getElementById('aksi-mn');if(e)e.remove()};document.addEventListener('click',e=>{const e2=document.getElementById('aksi-mn');if(e2&&!e2.contains(e.target)&&!e.target.closest('[data-mn]'))tutup()});addEventListener('scroll',tutup,true);addEventListener('resize',tutup);document.addEventListener('keydown',e=>{if(e.key==='Escape')tutup()})}}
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
  $('#pmBody').onclick=e=>{const n=e.target.closest('[data-mn]');if(n){pimMenu_(n);return}const b=e.target.closest('[data-pm]');if(b&&!b.disabled)pimAksi_(b)}}; // satu pendengar untuk semua tombol baris
 if(S._pimL){tampil(S._pimL)} // sudah pernah dimuat: tampil seketika, lalu segarkan diam-diam
 else{m.innerHTML='<h1 class="text-2xl font-bold mb-3">Surat Tugas Pimpinan</h1><div class="glass p-5" style="color:var(--text-2)"><span class="spin"></span> Memuat…</div>';
  const L=await run(()=>api('pimList',S.t));if(!L||S.view!=='pim')return;tampil(L);return}
 try{const F=await api('pimList',S.t);if(S.view!=='pim'||!$('#pmBody'))return;
  if(JSON.stringify(F)!==JSON.stringify(S._pimL)){S._pimL=F;$('#pmBody').innerHTML=pimTbody_(F)}}catch(e){}} // hanya isi tabel yang diganti, isian formulir tidak terganggu
// ---------- Kalkulator Perjalanan (Admin Bidang & Super Admin): hitung perkiraan biaya perjalanan dinas. Hanya MEMBACA tarif & DPA; tidak menyimpan apa pun ----------
// Biaya utama = tarif per hari x lama (hari) x jumlah petugas. Khusus jenis "Luar Daerah" tampil komponen tambahan (opsional): transport keluar daerah, penginapan, transport lokal.
// Sisa DPA setelah perjalanan dihitung sama seperti peringatan di formulir Input (Sisa DPA - ST lain belum berkwitansi - perkiraan ini).
async function kalkV(){const y=S.yr,BD=BIDX(),jns=['Dalam Kota','Luar Kota','Luar Daerah'],st=S.kalk=S.kalk||{jn:'Luar Kota',org:1,hr:1,tf:null,bd:'',c1:1,t1:0,n1:2,c2:1,t2:0,n2:null,k2:2,c3:0,t3:0,n3:1,pg:(()=>{try{return +localStorage.getItem('kalk_pagu')||0}catch(e){return 0}})()};
 if(!BD.includes(st.bd))st.bd=BD[0];if(st.tf===null)st.tf=tarifFor(st.jn);if(st.n2===null)st.n2=Math.max(0,st.hr-1);
 const dot=n=>String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'),num=i=>Number(String($(i).value).replace(/\D/g,''))||0,rp=n=>'Rp '+dot(n),int=(i,m)=>Math.max(m,Math.round(Number($(i).value)||0));
 const opt=(k,jd,ket,isi)=>`<div class="glass p-4 mb-3" id="ko${k}"><label class="flex items-center gap-2" style="cursor:pointer"><input type="checkbox" id="kc${k}" ${st['c'+k]?'checked':''} style="width:18px;height:18px"><b>${jd}</b><small style="color:var(--text-2);margin-left:auto">${ket}</small></label><div class="grid gap-3 md:grid-cols-3 mt-3" id="kd${k}">${isi}</div></div>`;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Kalkulator Perjalanan</h1><p class="text-xs mb-3" style="color:var(--text-2)">Hitung perkiraan biaya perjalanan dinas sebelum Surat Tugas diterbitkan. Tarif bawaan diambil dari Pengaturan Cetak (Tarif Kwitansi) dan boleh diubah di sini untuk simulasi. Untuk jenis <b>Luar Daerah</b> tersedia komponen tambahan (transport, penginapan). Tidak ada data yang disimpan.</p>
 <div class="glass p-5 mb-4"><div class="grid gap-3 md:grid-cols-3">
 <div><label for="kj">Jenis Perjalanan</label><select id="kj" class="inp">${jns.map(j=>`<option${j===st.jn?' selected':''}>${j}</option>`).join('')}</select></div>
 <div style="display:none"><label for="kt">Tarif per Hari (Rp)</label><input id="kt" type="text" inputmode="numeric" class="inp krp" value="${dot(st.tf)}"></div>
 <div><label for="kb">Bidang</label>${sup()?`<select id="kb" class="inp">${BD.map(b=>`<option${b===st.bd?' selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input id="kb" class="inp" value="${esc(st.bd)}" readonly>`}</div>
 <div style="display:none"><label for="ko">Jumlah Petugas</label><input id="ko" type="number" min="1" class="inp" value="${st.org}"></div>
 <div style="display:none"><label for="kh">Lama Perjalanan (hari)</label><input id="kh" type="number" min="1" class="inp" value="${st.hr}"></div>
 <div style="display:none"><label for="kpg">Pagu (Rp)</label><input id="kpg" type="text" inputmode="numeric" class="inp krp" placeholder="Isi untuk dikurangi biaya" value="${st.pg?dot(st.pg):''}"></div></div></div>
 <div id="kx" style="display:none"><b class="block mb-2">Komponen Tambahan (opsional)</b>
 ${opt(1,'Transport keluar daerah','pergi-pulang per petugas',`<div><label for="kt1">Biaya per orang sekali jalan (Rp)</label><input id="kt1" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t1)}"></div><div><label for="kn1">Kali perjalanan</label><input id="kn1" type="number" min="1" class="inp" value="${st.n1}"></div>`)}
 ${opt(2,'Penginapan','per kamar per malam',`<div><label for="kt2">Tarif per kamar per malam (Rp)</label><input id="kt2" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t2)}"></div><div><label for="kn2">Jumlah malam</label><input id="kn2" type="number" min="0" class="inp" value="${st.n2}"></div><div><label for="kk2">Orang per kamar</label><input id="kk2" type="number" min="1" class="inp" value="${st.k2}"></div>`)}
 ${opt(3,'Transport lokal di tujuan','per hari, per kendaraan',`<div><label for="kt3">Biaya per hari (Rp)</label><input id="kt3" type="text" inputmode="numeric" class="inp krp" value="${dot(st.t3)}"></div><div><label for="kn3">Jumlah kendaraan</label><input id="kn3" type="number" min="1" class="inp" value="${st.n3}"></div>`)}</div>
 <div class="kc-wrap"><div class="kcalc" id="kcalc"><div class="kc-tabs" id="kctabs"></div><div class="kc-lcd"><small id="kclb"></small><div class="kc-v" id="kcv"></div><div class="kc-r" id="kclk"></div></div><div class="kc-chips" id="kcch"><button type="button" class="kc-chip" data-k="#kt">Tarif/hari<b></b></button><button type="button" class="kc-chip" data-k="#ko">Petugas<b></b></button><button type="button" class="kc-chip" data-k="#kh">Lama (hari)<b></b></button><button type="button" class="kc-chip" data-k="#kpg">Pagu<b></b></button></div><div class="kc-keys" id="kcks"><button type="button" class="kc-k" data-x="7" aria-label="7">7</button><button type="button" class="kc-k" data-x="8" aria-label="8">8</button><button type="button" class="kc-k" data-x="9" aria-label="9">9</button><button type="button" class="kc-k f" data-x="⌫" aria-label="Hapus satu angka">⌫</button><button type="button" class="kc-k" data-x="4" aria-label="4">4</button><button type="button" class="kc-k" data-x="5" aria-label="5">5</button><button type="button" class="kc-k" data-x="6" aria-label="6">6</button><button type="button" class="kc-k c" data-x="C" aria-label="Kosongkan kolom">C</button><button type="button" class="kc-k" data-x="1" aria-label="1">1</button><button type="button" class="kc-k" data-x="2" aria-label="2">2</button><button type="button" class="kc-k" data-x="3" aria-label="3">3</button><button type="button" class="kc-k" data-x="000" aria-label="000">000</button><button type="button" class="kc-k w" data-x="0" aria-label="0">0</button><button type="button" class="kc-k e" data-x="=" aria-label="Sama dengan, lihat hasil">=</button></div><button type="button" class="kc-auto" id="kauto"><b>+ Otomatis Petugas dari Sisa Pagu</b></button></div><div class="kc-res"><div id="kwait" class="kc-wait"><div><b>=</b>Tekan tombol = untuk melihat hasil</div></div><div id="kres" style="display:none"><div class="kstruk"><div class="kst-h"><b>REGISTER SPPD</b><small>PERKIRAAN BIAYA PERJALANAN</small></div><table class="w-full" id="krn"></table><div class="kst-g" id="kcards"><div><small>Rata-rata per Petugas</small><div id="kpp" class="kst-b">-</div></div><div><small>Total Perkiraan Biaya</small><div id="ktt" class="kst-b kst-ok">-</div></div></div><div id="ksp" style="display:none"><div class="kst-r"><span>Jumlah Pagu</span><b id="kjp"></b></div><small>Sisa Pagu (Pagu − Total Biaya)</small><div id="ksg" class="kst-b">-</div><small id="ksn"></small></div></div><div id="kdpa" style="margin-top:20px"></div></div></div></div>
 <div class="flex gap-2 flex-wrap"><button class="btn" id="kin"><span class="ms">edit_document</span> Lanjut ke Input Surat Tugas</button><button class="btn2" id="krs"><span class="ms">restart_alt</span> Reset</button></div>`;
 // tampilan kalkulator: tombol angka mengisi kolom terpilih (kolom aslinya disembunyikan tapi tetap dipakai hitungan); hasil tampil setelah tombol "="
 // beberapa PERJADIN (perjalanan dinas) sekaligus: kolom di form selalu berisi PERJADIN yang dipilih; PERJADIN lain disimpan di st.tr
 const TR=st.tr=st.tr||[];st.kc=st.kc||0;
 const ktabs=()=>{$('#kctabs').innerHTML=TR.map((t,i)=>`<button type="button" class="kc-tab${i===st.kc?' on':''}" data-i="${i}">PERJADIN ${i+1}</button>`).join('')+(TR.length<6?'<button type="button" class="kc-tab add" data-a="add">+ Tambah</button>':'')+(TR.length>1?'<button type="button" class="kc-tab del" data-a="del" aria-label="Hapus PERJADIN ini">Hapus</button>':'')};
 const kload=t=>{$('#kj').value=t.jn;$('#kt').value=dot(t.tf);$('#ko').value=t.org;$('#kh').value=t.hr;[1,2,3].forEach(k=>{$('#kc'+k).checked=!!t['c'+k]});$('#kt1').value=dot(t.t1);$('#kn1').value=t.n1;$('#kt2').value=dot(t.t2);$('#kn2').value=t.n2;$('#kk2').value=t.k2;$('#kt3').value=dot(t.t3);$('#kn3').value=t.n3};
 const KF=[['#kt','TARIF PER HARI (Rp)'],['#ko','JUMLAH PETUGAS'],['#kh','LAMA PERJALANAN (HARI)'],['#kpg','PAGU (Rp)']];let ka='#kt',kbaru=true,ktamp=false;
 const kpad=est=>{$('#kclb').textContent=ktamp?(TR.length>1?'HASIL: TOTAL '+TR.length+' PERJADIN':'HASIL: TOTAL PERKIRAAN BIAYA'):(TR.length>1?'PERJADIN '+(st.kc+1)+' · ':'')+KF.find(f=>f[0]===ka)[1];$('#kcv').textContent=dot(ktamp?est:num(ka));$('#kclk').textContent=ktamp?'= SELESAI':'';
  document.querySelectorAll('#kcch .kc-chip').forEach(b=>{const k=b.dataset.k,v=num(k);b.classList.toggle('on',!ktamp&&k===ka);b.querySelector('b').textContent=k==='#kpg'&&!v?'-':dot(v)});
  $('#kres').style.display=ktamp?'':'none';$('#kwait').style.display=ktamp?'none':''};
 const hit=()=>{const tf=num('#kt'),org=int('#ko',1),hr=int('#kh',1),bd=$('#kb').value,luar=$('#kj').value==='Luar Daerah',rows=[];let est=tf*hr*org;
  rows.push([org+' petugas × '+hr+' hari × '+rp(tf)+' ('+$('#kj').value+')',tf*hr*org]);
  $('#kx').style.display=luar?'':'none';[1,2,3].forEach(k=>{st['c'+k]=$('#kc'+k).checked?1:0;$('#kd'+k).style.display=st['c'+k]?'':'none'});
  if(luar){if(st.c1){const a=num('#kt1')*int('#kn1',1)*org;est+=a;rows.push(['Transport keluar daerah: '+org+' orang × '+int('#kn1',1)+' kali × '+rp(num('#kt1')),a])}
   if(st.c2){const km=Math.ceil(org/int('#kk2',1)),b=num('#kt2')*int('#kn2',0)*km;est+=b;rows.push(['Penginapan: '+km+' kamar × '+int('#kn2',0)+' malam × '+rp(num('#kt2')),b])}
   if(st.c3){const c=num('#kt3')*hr*int('#kn3',1);est+=c;rows.push(['Transport lokal: '+int('#kn3',1)+' kendaraan × '+hr+' hari × '+rp(num('#kt3')),c])}}
  st.jn=$('#kj').value;st.tf=tf;st.org=org;st.hr=hr;st.bd=bd;st.t1=num('#kt1');st.n1=int('#kn1',1);st.t2=num('#kt2');st.n2=int('#kn2',0);st.k2=int('#kk2',1);st.t3=num('#kt3');st.n3=int('#kn3',1);
  {const sn={jn:$('#kj').value,tf,org,hr,c1:st.c1,c2:st.c2,c3:st.c3,t1:st.t1,n1:st.n1,t2:st.t2,n2:st.n2,k2:st.k2,t3:st.t3,n3:st.n3,est,rows:rows.slice()};TR[Math.min(st.kc,TR.length)]=sn} // simpan PERJADIN yang sedang dipilih
  const orgT=TR.reduce((s,t)=>s+t.org,0);est=TR.reduce((s,t)=>s+t.est,0); // total semua PERJADIN dipakai untuk hasil, Pagu, dan Sisa DPA
  const rowH=r=>`<tr><td class="t">${esc(r[0])}</td><td class="t" style="text-align:right;white-space:nowrap">${rp(r[1])}</td></tr>`;
  $('#krn').innerHTML=TR.length===1?rows.map(rowH).join('')+(rows.length>1?`<tr><td class="t"><b>Total</b></td><td class="t" style="text-align:right"><b>${rp(est)}</b></td></tr>`:''):TR.map((t,i)=>`<tr><td class="t" colspan="2"><b>PERJADIN ${i+1}</b></td></tr>`+t.rows.map(rowH).join('')+(t.rows.length>1?`<tr><td class="t">Subtotal PERJADIN ${i+1}</td><td class="t" style="text-align:right;white-space:nowrap">${rp(t.est)}</td></tr>`:'')).join('')+`<tr><td class="t"><b>Total ${TR.length} PERJADIN</b></td><td class="t" style="text-align:right;white-space:nowrap"><b>${rp(est)}</b></td></tr>`;
  $('#kpp').textContent=rp(est/orgT);$('#ktt').textContent=rp(est);
  st.pg=num('#kpg');try{if(st.pg>0)localStorage.setItem('kalk_pagu',String(st.pg));else localStorage.removeItem('kalk_pagu')}catch(e){}{const sp=$('#ksp');if(sp){sp.style.display=st.pg?'':'none';if(st.pg){const s=st.pg-est;$('#kjp').textContent=rp(st.pg);$('#ksg').textContent=(s<0?'−':'')+rp(Math.abs(s));$('#ksg').className='kst-b '+(s<0?'kst-no':'kst-ok');$('#ksn').textContent=s<0?'Melebihi Pagu '+rp(-s):(s/st.pg*100).toFixed(1).replace('.',',')+'% dari Pagu'}}} // kolom Pagu (opsional): Sisa Pagu = Pagu - total perkiraan biaya; hanya simulasi
  ktabs();kpad(est);
  {const ab=$('#kauto');if(ab){const per=tf*hr,sisa=st.pg-est;ab.disabled=!(st.pg>0&&per>0&&Math.floor(sisa/per)>0)}} // tombol Otomatis aktif bila Sisa Pagu cukup untuk >=1 petugas
  const el=$('#kdpa'),r=S.dpaCache[y];if(!r){el.innerHTML='';return}const rec=r.find(x=>x.Bidang===bd);
  if(!rec){el.innerHTML='';return}
  if(!rec.Pagu){el.innerHTML=`<div class="dw dw-info mb-4"><span class="ms">info</span><div>Pagu DPA Bidang <b>${esc(bd)}</b> tahun ${esc(y)} belum diisi, sehingga sisa anggaran tidak dapat dibandingkan.</div></div>`;return}
  const K=idxST_(S.kwi);let pend=0;(S.d||[]).forEach(x=>{if(x.Bidang===bd&&String(x.TglST).slice(0,4)===y&&!K.has(x.NoST)&&!(S.ins&&S.ins.has(x.NoST)))pend+=tarifFor(x.JenisPerjalanan||'Luar Kota')*(Number(x.Lama)||0)});
  const sisa=rec.Sisa-pend-est,lvl=sisa<0?'minus':sisa<rec.Pagu*0.1?'tipis':'aman',jd={minus:'⚠ Sisa DPA TIDAK MENCUKUPI untuk perjalanan ini',tipis:'Perhatian: Sisa DPA hampir habis (di bawah 10% Pagu)',aman:'Sisa DPA mencukupi'}[lvl];
  el.innerHTML=`<div class="dw dw-${lvl} mb-4"><span class="ms">${lvl==='aman'?'account_balance_wallet':'warning'}</span><div><b>${jd}</b>
  <div class="dw-g"><span>Sisa DPA Bidang ${esc(bd)} ${esc(y)}</span><b>${rp(rec.Sisa)}</b><small>Pagu ${rp(rec.Pagu)} − Kwitansi terbit ${rp(rec.Jumlah)}</small>
  <span>ST lain belum ada Kwitansi</span><b>${rp(pend)}</b><small>perkiraan, belum masuk realisasi</small>
  <span>Perkiraan sisa setelah perjalanan ini</span><b class="dw-s">${rp(sisa)}</b><small>${(sisa/rec.Pagu*100).toFixed(1).replace('.',',')}% dari Pagu</small></div></div></div>`};
 document.querySelectorAll('.krp').forEach(el=>el.addEventListener('input',()=>{const d=el.value.slice(el.selectionStart||0).replace(/\D/g,'').length;el.value=dot(String(el.value).replace(/\D/g,''));let p=el.value.length,c=0;while(p>0&&c<d){p--;if(/\d/.test(el.value[p]))c++}el.setSelectionRange(p,p);hit()})); // titik pemisah ribuan otomatis saat mengetik
 $('#kpg').addEventListener('input',e=>{if(e.target.value==='0')e.target.value=''});
 $('#kj').onchange=()=>{$('#kt').value=dot(tarifFor($('#kj').value));hit()};
 ['#ko','#kn1','#kn2','#kk2','#kn3','#kc1','#kc2','#kc3'].forEach(i=>{$(i).oninput=hit;$(i).onchange=hit});$('#kh').oninput=()=>{if($('#kc2').checked)$('#kn2').value=Math.max(0,int('#kh',1)-1);hit()};if(sup())$('#kb').onchange=hit;
 $('#kctabs').onclick=e=>{const b=e.target.closest('.kc-tab');if(!b)return;ktamp=false;kbaru=true;
  if(b.dataset.a==='add'){TR.push({jn:'Luar Kota',tf:tarifFor('Luar Kota'),org:1,hr:1,c1:1,c2:1,c3:0,t1:0,n1:2,t2:0,n2:0,k2:2,t3:0,n3:1,est:0,rows:[]});st.kc=TR.length-1;ka='#kt'}
  else if(b.dataset.a==='del'){TR.splice(st.kc,1);st.kc=Math.max(0,st.kc-1)}
  else st.kc=+b.dataset.i;
  kload(TR[st.kc]);hit()};
 $('#kauto').onclick=()=>{ // tambah petugas PERJADIN terpilih sebanyak yang muat di Sisa Pagu (komponen Luar Daerah ikut dihitung)
  const pg=num('#kpg'),o0=int('#ko',1),per=num('#kt')*int('#kh',1),tot=()=>TR.reduce((s,t)=>s+t.est,0);if(!(pg>0&&per>0))return;
  for(let n=Math.floor((pg-tot())/per);n>=1;n--){$('#ko').value=o0+n;hit();if(tot()<=pg){ktamp=true;kbaru=true;hit();return}}
  $('#ko').value=o0;hit()};
 $('#kcch').onclick=e=>{const b=e.target.closest('.kc-chip');if(!b)return;ka=b.dataset.k;kbaru=true;ktamp=false;hit()};
 $('#kcks').onclick=e=>{const b=e.target.closest('.kc-k');if(!b)return;const x=b.dataset.x,el=$(ka);if(x==='='){ktamp=true;hit();return}
  ktamp=false;let v=String(el.value).replace(/\D/g,'');if(x==='C')v='';else if(x==='⌫')v=v.slice(0,-1);else{v=(kbaru?'':v)+x;v=v.replace(/^0+(?=\d)/,'').slice(0,12)}kbaru=false;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 if(window._kk)document.removeEventListener('keydown',window._kk);window._kk=ev=>{if(S.view!=='kalk'||!$('#kcks')||/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName||'')||ev.ctrlKey||ev.metaKey||ev.altKey)return;const k=ev.key,x=/^\d$/.test(k)?k:k==='Backspace'?'⌫':(k==='Delete'||k==='Escape')?'C':(k==='Enter'||k==='=')?'=':'';const b=x&&$('#kcks [data-x="'+x+'"]');if(b){ev.preventDefault();b.click()}};document.addEventListener('keydown',window._kk);
 $('#krs').onclick=()=>{S.kalk=null;kalkV()};$('#kin').onclick=()=>{S.view='input';S.page=1;shell()};
 hit();
 if(!S.dpaCache[y]){try{S.dpaCache[y]=await api('dpaGet',S.t,y)}catch(e){}if($('#kdpa')&&S.view==='kalk')hit()}} // sisa DPA dimuat di belakang layar; hitungan biaya sudah tampil lebih dulu
// ---------- Control Panel > Hak Akses Fitur (Super Admin): centang = tampil, tidak dicentang = disembunyikan dari menu & dashboard peran itu. Bawaan semua tampil. Hanya mengatur tampilan. ----------
const AK_R=['Admin','Kasubag Keuangan','Bendahara','KASI','KABID','SEKRETARIS'],AK_RL={Admin:'Admin Bidang','Kasubag Keuangan':'Kasubag Keuangan',Bendahara:'Bendahara',KASI:'KASI',KABID:'KABID',SEKRETARIS:'Sekretaris'};
const AK_G=[['Menu',[['rekap','Rekap & Data SPPD',['Admin']],['register','Data Register',['Admin']],['riwayat','Riwayat Perjalanan Petugas',['Admin']],['input','Input Surat Tugas & SPPD',['Admin']],['pim','Surat Tugas Pimpinan',['Admin']],['kwi','Cetak Kwitansi',['Admin','Kasubag Keuangan','Bendahara']],['lap','Laporan Perjalanan Dinas',['Admin']],['dpa','DPA Perjalanan Dinas',AK_R],['pencairan','Pengajuan Pencairan',['Admin','Kasubag Keuangan']],['rrpd','Rincian Rencana Penggunaan Dana (RRPD)',['Admin','Kasubag Keuangan']],['bku','Buku Kas Umum (BKU)',['Kasubag Keuangan','Bendahara']]]],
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
// ---------- Pengaturan Cetak: contoh tampilan langsung (Surat Tugas & SPPD) - dibuat SERVER dari template cetak asli + pengaturan yang sedang diisi (belum perlu disimpan); data rekaan ----------
const CPV_K=['KERTAS','FONT','UKURAN_ST','ST_ATAS','ST_BAWAH','ST_KIRI','ST_KANAN','UKURAN_SP','SP_ATAS','SP_BAWAH','SP_KIRI','SP_KANAN','TTD_LEBAR','UKURAN_BLK','BLK_ATAS','BLK_BAWAH','BLK_KIRI','BLK_KANAN'];
let _cpvT=0,_cpvN=0;
function cfgPv_(){clearTimeout(_cpvT);_cpvT=setTimeout(cfgPvMuat_,700)}
function cfgPvSkala_(){['ST','SP','BLK'].forEach(p=>{const box=$('#pv_'+p),w=box&&box.querySelector('.cpv-wrap'),i=w&&w.querySelector('.cpv-in');if(!i)return;const sc=(w.clientWidth||360)/816.5;i.style.transform='scale('+sc+')';w.style.height=((+i.dataset.h||356)*3.7795*sc)+'px'})}
async function cfgPvMuat_(){if(!$('#pv_ST'))return;const ov={};CPV_K.forEach(k=>{const e=$('#'+k);if(e)ov[k]=e.value});const n=++_cpvN;
 ['ST','SP','BLK'].forEach(p=>{const b=$('#pv_'+p);if(b&&!b.querySelector('.cpv-wrap'))b.innerHTML='<small style="color:var(--text-2)"><span class="spin"></span> Memuat contoh tampilan…</small>';else if(b)b.style.opacity='.55'});
 let r;try{r=await api('previewContoh',S.t,ov)}catch(e){['ST','SP','BLK'].forEach(p=>{const b=$('#pv_'+p);if(b){b.style.opacity='';if(!b.querySelector('.cpv-wrap'))b.innerHTML='<small style="color:var(--red)">Contoh tampilan gagal dimuat: '+esc(e.message||'')+'</small>'}});return}
 if(n!==_cpvN||!$('#pv_ST'))return;
 [['ST',r.st],['SP',r.sp],['BLK',r.blk]].forEach(([p,html])=>{const b=$('#pv_'+p);if(!b)return;const g=k=>(+ov[k]||0),hh=p==='BLK'?356:r.hm;b.style.opacity='';
  b.innerHTML=`<div class="cpv-wrap"><div class="cpv-in" data-h="${hh}"><div class="cpv-pg" style="height:${hh}mm"><iframe class="cpv-fr" title="Contoh ${p==='ST'?'Surat Tugas':p==='BLK'?'Belakang SPPD':'SPPD'}" style="height:${hh}mm"></iframe><div class="cpv-mg" style="top:${g(p+'_ATAS')}mm;bottom:${g(p+'_BAWAH')}mm;left:${g(p+'_KIRI')}mm;right:${g(p+'_KANAN')}mm"></div><div class="cpv-bd" style="top:0;left:0;right:0;height:${g(p+'_ATAS')}mm"><b>${g(p+'_ATAS')} mm</b></div><div class="cpv-bd" style="bottom:0;left:0;right:0;height:${g(p+'_BAWAH')}mm"><b>${g(p+'_BAWAH')} mm</b></div><div class="cpv-bd" style="top:${g(p+'_ATAS')}mm;bottom:${g(p+'_BAWAH')}mm;left:0;width:${g(p+'_KIRI')}mm"><b class="cpv-v">${g(p+'_KIRI')} mm</b></div><div class="cpv-bd" style="top:${g(p+'_ATAS')}mm;bottom:${g(p+'_BAWAH')}mm;right:0;width:${g(p+'_KANAN')}mm"><b class="cpv-v">${g(p+'_KANAN')} mm</b></div></div></div></div><div class="text-xs mt-1" style="color:var(--text-2)">Kertas ${p!=='BLK'&&ov.KERTAS==='Letter'?'Letter 216 × 279':'Legal 216 × 356'} mm · huruf ${g('UKURAN_'+p)} pt · area oranye = margin (atas ${g(p+'_ATAS')}, bawah ${g(p+'_BAWAH')}, kiri ${g(p+'_KIRI')}, kanan ${g(p+'_KANAN')} mm), garis putus-putus = batas isi. Contoh memakai template cetak asli dengan data rekaan; berubah otomatis saat pengaturan diubah (tidak perlu disimpan dulu).</div>`;
  b.querySelector('.cpv-fr').srcdoc='<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff">'+html+'</body>'});
 cfgPvSkala_()}
function cfgPvPasang_(c){const m=$('#main');if(!m)return;
 if(m._cpvH){m.removeEventListener('input',m._cpvH);m.removeEventListener('change',m._cpvH)}
 m._cpvH=cfgPv_;m.addEventListener('input',m._cpvH);m.addEventListener('change',m._cpvH);
 ['gp','tp'].forEach(i=>{const e=$('#'+i);if(e)new MutationObserver(cfgPv_).observe(e,{childList:true,subtree:true})}); // TTD/CAP baru diunggah/dihapus -> contoh dimuat ulang
 if(!window._cpvR){window._cpvR=1;addEventListener('resize',()=>{if(S.view==='cfg')cfgPvSkala_()})}
 cfgPvMuat_()}
function cfgR(c){
 const num=(k,l)=>`<div><label for="${k}">${l}</label><input id="${k}" type="number" min="0" max="60" class="inp" value="${c[k]}"></div>`;
 const blok=(p,t)=>`<div class="glass p-5 mb-4"><b>${t}</b><div class="grid gap-3 grid-cols-2 md:grid-cols-5">${num('UKURAN_'+p,'Ukuran huruf (pt)')}${num(p+'_ATAS','Margin atas (mm)')}${num(p+'_BAWAH','Margin bawah (mm)')}${num(p+'_KIRI','Margin kiri (mm)')}${num(p+'_KANAN','Margin kanan (mm)')}</div><div class="mt-4"><b class="text-xs" style="color:var(--text-2)">CONTOH TAMPILAN (langsung berubah saat pengaturan diubah)</b><div id="pv_${p}" class="mt-2"></div></div></div>`;
 const KW=['KWI_KODE_REKENING','KWI_PREFIX','TARIF_LUAR','TARIF_DALAM','TARIF_LUARDAERAH'],txt=(k,l,w)=>`<div class="${w?'md:col-span-2':''}"><label for="${k}">${l}</label><input id="${k}" class="inp" value="${esc(c[k])}"></div>`,
 NUM=['UKURAN_ST','ST_ATAS','ST_BAWAH','ST_KIRI','ST_KANAN','UKURAN_SP','SP_ATAS','SP_BAWAH','SP_KIRI','SP_KANAN','UKURAN_BLK','BLK_ATAS','BLK_BAWAH','BLK_KIRI','BLK_KANAN','TTD_LEBAR'];
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-3">Pengaturan Cetak PDF</h1><div class="glass p-5 mb-4 grid gap-3 md:grid-cols-2">
 <div><label for="KERTAS">Ukuran kertas (Surat Tugas & SPPD)</label><select id="KERTAS" class="inp">${[['Legal','Legal 8.5 × 14 in (216 × 356 mm)'],['Letter','Letter 8.5 × 11 in (216 × 279 mm)']].map(([v,t])=>`<option value="${v}" ${v==c.KERTAS?'selected':''}>${t}</option>`).join('')}</select></div>
 <div><label for="FONT">Jenis huruf</label><select id="FONT" class="inp">${['Arial Narrow','Archivo Narrow','Arial'].map(f=>`<option ${f==c.FONT?'selected':''}>${f}</option>`).join('')}</select></div></div>
 ${blok('ST','Surat Tugas')}${blok('SP','SPPD')}${blok('BLK','Belakang SPPD (selalu kertas Legal)')}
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
 let ttdU=c.TTD||'',capU=c.CAP||'';cfgPvPasang_(c);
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
// Parallax latar: latar bergerak ±35% dari kecepatan gulir (maks. 240px); mati bila perangkat meminta gerak dikurangi
(function(){try{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const b=document.body,r=document.documentElement;b.classList.add('plx');let t=0;const u=()=>{t=0;r.style.setProperty('--py',Math.min(240,Math.max(0,(window.scrollY||r.scrollTop||0)*.35)).toFixed(1)+'px')};addEventListener('scroll',()=>{if(!t)t=requestAnimationFrame(u)},{passive:true});u()}catch(e){}})();

// Tema Biru (laptop): animasi masuk Side Panel sekali + tab putih meluncur ke menu yang diklik. Hanya tampilan; tidak mengubah shell(), menu, izin, atau data.
(function(){try{
 if(!matchMedia('(min-width:1024px)').matches)return;
 const rm=matchMedia('(prefers-reduced-motion:reduce)').matches,H=document.documentElement;let intro=false,prevY=null,prevSide=null;
 if(store.get('sppd_side')===null)store.set('sppd_side','1'); // Auto Hide menyala sejak awal; pilihan yang sudah tersimpan tidak diubah
 const cek=()=>{const s=document.getElementById('side');if(!s)return;
  if(!intro){intro=true;if(!rm){H.classList.add('tbi');setTimeout(()=>H.classList.remove('tbi'),4600)}}
  const on=s.querySelector('.nav.on');if(!on){prevY=null;return}
  const y=on.getBoundingClientRect().top,cat=document.querySelector('.sr-ic.a');const ck=cat?cat.dataset.cat:'';
  if(!rm&&!H.classList.contains('tbi')&&prevY!==null&&prevSide===ck&&Math.abs(prevY-y)>2&&on.animate){on.animate([{transform:'translateY('+(prevY-y)+'px)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.3,1.2,.4,1)'})}
  prevY=y;prevSide=ck};
 const app=document.getElementById('app');if(!app)return;
 new MutationObserver(()=>{try{requestAnimationFrame(cek)}catch(e){}}).observe(app,{childList:true});
 cek();
}catch(e){}})();

// Tema Biru (laptop): label vertikal di rel putih = nama kategori yang aktif. Hanya tampilan.
(function(){try{
 if(!matchMedia('(min-width:1024px)').matches)return;
 const app=document.getElementById('app');if(!app)return;
 const set=()=>{const r=document.getElementById('sbRail');if(!r)return;const a=r.querySelector('.sr-ic.a');r.dataset.nama=a?(a.getAttribute('title')||''):''};
 new MutationObserver(set).observe(app,{childList:true});
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.sr-ic'))setTimeout(set,0)},true);
 set();
}catch(e){}})();

// Tema Biru (laptop): logo bulat di atas kolom ikon (logo aplikasi bila ada, bila tidak huruf R). Hanya tampilan.
(function(){try{
 if(!matchMedia('(min-width:1024px)').matches)return;
 const app=document.getElementById('app');if(!app)return;
 const pasang=()=>{const b=document.querySelector('#side .sb-brand');if(!b||b.querySelector('.tb-lg'))return;
  const L=document.querySelector('#side .sr-logo');let n;
  if(L){n=document.createElement('img');n.src=L.src;n.alt='';n.className='tb-lg'}else{n=document.createElement('div');n.className='tb-lg';n.textContent='R'}
  b.insertBefore(n,b.firstChild)};
 new MutationObserver(pasang).observe(app,{childList:true});pasang();
}catch(e){}})();

// Animasi angka, diagram, dan grafik (laptop): angka berhitung naik, batang tumbuh, donat menyapu, kilau di kartu angka. Hanya tampilan: teks akhir selalu sama persis dengan aslinya; tidak mengubah data/alur.
(function(){try{
 if(!matchMedia('(min-width:1024px)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const app=document.getElementById('app');if(!app)return;
 try{if(window.Chart&&Chart.defaults&&Chart.defaults.animation)Object.assign(Chart.defaults.animation,{duration:1700,easing:'easeOutQuart'})}catch(e){}
 const last={};
 const firstText=el=>{for(const n of el.childNodes)if(n.nodeType===3&&/\d/.test(n.nodeValue))return n;return null};
 const cnt=(tn,delay)=>{if(!tn)return;const m=/^(\s*)(\d+(?:[.,]\d+)?)([\s\S]*)$/.exec(tn.nodeValue);if(!m)return;
  const raw=m[2],dec=(raw.split(/[.,]/)[1]||'').length,sep=raw.indexOf(',')>-1?',':'.',to=parseFloat(raw.replace(',','.'));
  if(!isFinite(to)||to<=0)return;
  const pre=m[1],suf=m[3],t0=performance.now()+delay,du=1500,fmt=x=>x.toFixed(dec).replace('.',sep);
  tn.nodeValue=pre+fmt(0)+suf;
  (function f(t){const k=Math.min(1,Math.max(0,(t-t0)/du));
   tn.nodeValue=pre+(k>=1?raw:fmt(to*(1-Math.pow(1-k,3))))+suf;
   if(k<1&&tn.isConnected)requestAnimationFrame(f)})(performance.now())};
 const go=()=>{const main=document.getElementById('main');if(!main)return;
  const st=[...main.querySelectorAll('.stat3d .text-3xl,.rg-stat b')],bars=[...main.querySelectorAll('.rg-bars u')],cir=[...main.querySelectorAll('.rg-donat svg circle[stroke-dasharray]')];
  if(!st.length&&!bars.length&&!cir.length)return;
  if(main.querySelector('.tba'))return;
  const v=(typeof S!=='undefined'&&S&&S.view)||'',now=Date.now();
  if(now-(last[v]||0)<8000)return;last[v]=now;
  st.forEach((e,i)=>{cnt(firstText(e),200+i*120);const c=e.closest('.stat3d');if(c){c.classList.add('tba');c.style.setProperty('--tbd',(500+i*120)+'ms')}else e.classList.add('tba')});
  bars.forEach((u,i)=>{u.classList.add('tba');u.style.animationDelay=(i*70)+'ms';const em=u.parentNode&&u.parentNode.querySelector('em');if(em)cnt(firstText(em),250+i*70)});
  cir.forEach((c,i)=>{c.classList.add('tba');c.style.animationDelay=(i*320)+'ms'});
  main.querySelectorAll('.rg-donat svg text').forEach(t=>cnt(firstText(t),300));
 };
 new MutationObserver(()=>{try{requestAnimationFrame(go)}catch(e){}}).observe(app,{childList:true,subtree:true});
 go();
}catch(e){}})();

// ---------- Kalender Perjalanan (hanya lihat): perjalanan dinas per tanggal dari Data Register. Tidak menulis data apa pun. ----------
let KCL={y:null,m:null,sel:null,b:''};
function kalenderV(){
 const pad=n=>String(n).padStart(2,'0'),I=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),pd=s=>{const[y,m,d]=String(s).slice(0,10).split('-').map(Number);return new Date(y,m-1,d)},addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x},OK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s),col=b=>RG_WB[b]||'#64748b';
 const M=new Map();
 (S.d||[]).forEach(r=>{const s=String(r.Berangkat||r.TglST||'').slice(0,10);if(!OK(s))return;let e=String(r.Kembali||'').slice(0,10);if(!OK(e))e=I(addD(pd(s),Math.max(1,Number(r.Lama)||1)-1));if(e<s)e=s;
  let v=M.get(r.NoST);if(!v){v={no:r.NoST,b:r.Bidang||'-',s,e,t:r.Tujuan||'-',m:'',p:[]};M.set(r.NoST,v)}
  if(!v.m&&r.Maksud)v.m=String(r.Maksud);
  if(s<v.s)v.s=s;if(e>v.e)v.e=e;v.p.push({k:String(r.NIP||r.Nama),n:r.Nama||'-'})});
 const ev=[...M.values()].sort((x,y)=>x.s.localeCompare(y.s)||String(x.no).localeCompare(String(y.no)));
 const now=new Date();if(KCL.y==null){KCL.y=now.getFullYear();KCL.m=now.getMonth();KCL.sel=I(now)}
 const act=k=>ev.filter(e=>e.s<=k&&e.e>=k&&(!KCL.b||e.b===KCL.b));
 const clash=k=>{const m={};act(k).forEach(e=>e.p.forEach(p=>{(m[p.k]=m[p.k]||new Set()).add(e.no)}));return Object.keys(m).filter(x=>m[x].size>1)};
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Kalender Perjalanan</h1><p class="mb-3" style="color:var(--text-2);font-size:.85rem">Perjalanan dinas per tanggal, diambil dari Data Register. Hanya untuk dilihat.</p>
 <div class="glass p-4"><div class="kl-bar"><button class="btn2" id="kpv" aria-label="Bulan sebelumnya"><span class="ms">chevron_left</span></button><b id="ktt"></b><button class="btn2" id="knx" aria-label="Bulan berikutnya"><span class="ms">chevron_right</span></button><button class="btn2" id="ktd">Hari ini</button><select id="kbd" class="inp" style="width:auto" aria-label="Bidang"><option value="">Semua bidang</option>${BID.map(b=>`<option ${KCL.b===b?'selected':''}>${esc(b)}</option>`).join('')}</select></div>
 <div class="kl-lay"><div><div class="kl-hd"><div>Sen</div><div>Sel</div><div>Rab</div><div>Kam</div><div>Jum</div><div>Sab</div><div>Min</div></div><div class="kl-gr" id="kgr"></div>
 <div class="kl-leg">${BID.map(b=>`<span><i style="background:${col(b)}"></i>${esc(b)}</span>`).join('')}<span><i class="kl-r"></i>Angka merah = petugas bentrok</span></div></div><div id="kpn"></div></div></div>`;
 const draw=()=>{const y=KCL.y,m=KCL.m;$('#ktt').textContent=BL[m]+' '+y;const f=new Date(y,m,1),s0=addD(f,-((f.getDay()+6)%7)),td=I(new Date());let h='';
  for(let i=0;i<42;i++){const d=addD(s0,i);if(i>=35&&d.getMonth()!==m)break;const k=I(d),es=act(k),bt=clash(k);
   const pita=es.slice(0,2).map(e=>{const fs=k===e.s,l=k===e.e,mon=d.getDay()===1,cls=fs&&l?'':fs?' st':l?' en':' md';return`<span class="kl-ev${cls}" style="background:${col(e.b)}">${fs||mon?`<span>${esc(e.t)}</span>`:''}</span>`}).join('');
   h+=`<div class="kl-d${d.getMonth()!==m?' o':''}${k===td?' tdy':''}${k===KCL.sel?' sel':''}${d.getDay()===0?' min':''}" data-k="${k}" role="button" tabindex="0"><i>${d.getDate()}</i>${pita}${es.length>2?`<div class="kl-more">+${es.length-2} lagi</div>`:''}${bt.length&&d.getMonth()===m?`<span class="kl-bt" title="Petugas bentrok">${bt.length}</span>`:''}</div>`}
  const g=$('#kgr');g.innerHTML=h;g.querySelectorAll('.kl-d').forEach(c=>{const go=()=>{KCL.sel=c.dataset.k;draw();info()};c.onclick=go;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}})};
 const info=()=>{const p=$('#kpn');if(!KCL.sel){p.innerHTML='<div style="color:var(--text-2);font-size:.85rem">Klik sebuah tanggal untuk melihat detail.</div>';return}
  const k=KCL.sel,es=act(k),bt=new Set(clash(k));
  p.innerHTML=`<h3 class="font-bold mb-2">${esc(idn(k))}</h3>`+(es.length?es.map(e=>{const n=Math.round((pd(e.e)-pd(e.s))/864e5)+1,w=e.p.filter(x=>bt.has(x.k));
   return`<div class="kl-it" style="--c:${col(e.b)}"><b>${esc(e.no)} · ${esc(e.b)}</b><small>Tujuan: ${esc(e.t)} · ${n} hari (${esc(idn(e.s))} – ${esc(idn(e.e))})</small>${e.m?`<div class="kl-mk"><em>Maksud:</em> ${esc(e.m)}</div>`:''}<details class="kl-pt"><summary>Petugas: ${e.p.length} orang (klik untuk lihat nama)</summary><small>${e.p.map(x=>esc(x.n)).join(', ')}</small></details>${w.length?`<small class="kl-w">Bentrok: ${w.map(x=>esc(x.n)).join(', ')} bertugas di dua surat pada tanggal ini</small>`:''}</div>`}).join(''):'<div style="color:var(--text-2);font-size:.85rem">Tidak ada perjalanan dinas di tanggal ini.</div>')};
 $('#kpv').onclick=()=>{const d=new Date(KCL.y,KCL.m-1,1);KCL.y=d.getFullYear();KCL.m=d.getMonth();draw()};
 $('#knx').onclick=()=>{const d=new Date(KCL.y,KCL.m+1,1);KCL.y=d.getFullYear();KCL.m=d.getMonth();draw()};
 $('#ktd').onclick=()=>{const t=new Date();KCL.y=t.getFullYear();KCL.m=t.getMonth();KCL.sel=I(t);draw();info()};
 $('#kbd').onchange=e=>{KCL.b=e.target.value;draw();info()};
 draw();info();
}

// ---------- Mode Perbaikan (Super Admin): dipindah dari Dashboard ke menu Pengaturan. Alur sama: api('setMaintenance') dan api('setMaintPesan'). ----------
function maintV(){if(!sup()){S.view='dash';return shell()}
 const on=!!S.maintenance;
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Mode Perbaikan</h1><p class="mb-3" style="color:var(--text-2);font-size:.85rem">Hanya Super Admin. Saat aktif, semua pengguna lain tidak bisa memakai sistem.</p>
 ${on?'<div class="glass p-4 mb-4" style="border:1px solid var(--red);color:var(--red);font-weight:600"><span class="ms" style="vertical-align:-4px">build</span> Mode Perbaikan sedang AKTIF — semua pengguna selain Super Admin tidak dapat menggunakan sistem sampai Anda menonaktifkannya kembali.</div>':''}
 <div class="glass p-4 mb-4"><div class="flex items-center gap-2 flex-wrap"><span class="ondot" style="${on?'background:var(--red)':''}"></span><b>Status: ${on?'AKTIF (pengguna lain diblokir)':'Nonaktif (sistem normal)'}</b></div><div class="mt-3"><button class="${on?'btn-d':'btn2'}" id="mtBtn"><span class="ms">build</span> ${on?'Nonaktifkan Mode Perbaikan':'Aktifkan Mode Perbaikan'}</button></div></div>
 <div class="glass p-4 mb-4"><b>Pesan Mode Perbaikan</b><p class="text-xs" style="color:var(--text-2)">Teks ini tampil di layar pengguna lain saat Mode Perbaikan aktif. Kosongkan lalu Simpan untuk kembali ke pesan bawaan.</p><textarea id="mtMsg" class="inp mt-2" rows="2" maxlength="300" aria-label="Pesan Mode Perbaikan">${esc(S.maintPesan)}</textarea><div class="flex justify-end mt-2"><button class="btn2" id="mtSave"><span class="ms">save</span> Simpan Pesan</button></div></div>`;
 $('#mtBtn').onclick=async()=>{const turnOn=!S.maintenance;
  if(turnOn&&!await confirmDlg('Semua pengguna selain Super Admin (Admin, KABID, KASI, SEKRETARIS, Kasubag Keuangan, Pegawai) tidak akan bisa menggunakan sistem sampai Anda menonaktifkan Mode Perbaikan ini kembali.\n\nAktifkan Mode Perbaikan sekarang?','Aktifkan Mode Perbaikan'))return;
  const done=busy($('#mtBtn'),'Memproses…');
  try{const ok=await run(()=>api('setMaintenance',S.t,turnOn),turnOn?'Mode Perbaikan diaktifkan':'Mode Perbaikan dinonaktifkan');if(ok!==undefined){S.maintenance=turnOn;maintV()}}finally{done()}};
 $('#mtSave').onclick=async()=>{const done=busy($('#mtSave'),'Menyimpan…');try{const p=await run(()=>api('setMaintPesan',S.t,$('#mtMsg').value),'Pesan Mode Perbaikan disimpan');if(p!==undefined){S.maintPesan=p;$('#mtMsg').value=p}}finally{done()}};
}

// ---------- Sistem & Data (Super Admin): Register Perjalanan Dinas, Arsip Data, Backup Otomatis, Ajukan Pencairan lewat WhatsApp. Dipindah dari Dashboard; fungsi lama dipakai ulang tanpa diubah. ----------
function sisdatV(){if(!sup()){S.view='dash';return shell()}
 $('#main').innerHTML=`<h1 class="text-2xl font-bold mb-1">Sistem &amp; Data</h1><p class="mb-3" style="color:var(--text-2);font-size:.85rem">Register Perjalanan Dinas, arsip data, backup otomatis, dan pengajuan pencairan lewat WhatsApp. Hanya Super Admin.</p>
 <div class="glass p-4 mb-4"><div class="flex flex-wrap justify-between items-center gap-3"><div><b>Register Perjalanan Dinas</b><p class="text-xs" style="color:var(--text-2)">Download seluruh Surat Tugas &amp; SPPD satu tahun (semua bidang) dalam bentuk Excel, lengkap dengan kop, kertas Legal - Landscape.</p></div><div class="flex gap-2 items-center"><select id="regYr" class="inp" style="width:auto" aria-label="Tahun Register">${yrs().map(y=>`<option ${y==S.yr?'selected':''}>${y}</option>`).join('')}</select><button class="btn" id="regDl"><span class="ms">download</span> Download Excel</button></div></div></div>
 <div id="arsipBox" class="mb-4"></div><div id="backupBox" class="mb-4"></div><div id="waBox" class="mb-4"></div>`;
 $('#regDl').onclick=async()=>{const done=busy($('#regDl'),'Membuat Excel…');try{const p=await run(()=>api('exportRegisterXlsx',S.t,$('#regYr').value),'Excel Register siap diunduh');if(p)dlXlsx(p)}finally{done()}};
 waBox();arsipBox();backupBox();
}

/* ===== Animasi putih meluncur dan memantul ke menu yang diklik (laptop). Hanya tambahan: tidak mengubah shell(), menu, atau data.
   Menu aktif yang asli meluncur dari posisi menu lama ke tempatnya (transform berakhir di 0), jadi pasti tepat di menu. ===== */
(function(){try{
 const app=document.getElementById('app');if(!app)return;
 const mq=window.matchMedia?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false};
 let pend=null,run=false;
 document.addEventListener('click',e=>{
  if(run||mq.matches||innerWidth<1024)return;
  const n=e.target.closest&&e.target.closest('#side .nav[data-v]');if(!n||n.classList.contains('on'))return;
  const sd=n.closest('#side'),l=sd.querySelector('.sb-list'),o=sd.querySelector('.nav.on');
  if(!l||!o||(sd.classList.contains('collapsed')&&l.offsetWidth<60))return;
  pend={top:o.getBoundingClientRect().top};setTimeout(()=>{pend=null},500);
 },true);
 new MutationObserver(()=>{
  if(!pend||run)return;const p=pend;pend=null;
  const sd=document.getElementById('side'),n=sd&&sd.querySelector('.nav.on');if(!n)return;
  const d=p.top-n.getBoundingClientRect().top;if(Math.abs(d)<2)return;
  run=true;n.style.setProperty('--wpd',d+'px');sd.classList.add('wp-run');
  setTimeout(()=>{sd.classList.remove('wp-run');n.style.removeProperty('--wpd');run=false},900);
 }).observe(app,{childList:true});
}catch(e){}})();

/* ANIMASI TEKS DASHBOARD: sapaan mesin ketik + jam flip kalender (hanya tampilan, tick() asli tidak diubah) */
(function(){try{
 if(window.__atTeks)return;window.__atTeks=1;
 var RM=matchMedia('(prefers-reduced-motion:reduce)');
 var pad=function(n){return String(n).padStart(2,'0')};
 function ketik(){
  var gr=document.getElementById('gr');if(!gr||document.getElementById('gr2'))return;
  var h=gr.parentNode,nodes=[];
  for(var i=0;i<h.childNodes.length;i++)nodes.push(h.childNodes[i]);
  var full=h.textContent.trim();if(!full)return;
  var g2=document.createElement('span');g2.id='gr2';g2.className='at-ketik';
  g2.setAttribute('aria-hidden','true');
  h.setAttribute('aria-label',full);
  var ci=0;
  full.split(/\s+/).forEach(function(w,wi,arr){
   var ws=document.createElement('span');ws.className='at-w';
   Array.from(w).forEach(function(c){var s=document.createElement('span');s.className='at-c';s.style.setProperty('--i',ci++);s.textContent=c;ws.appendChild(s)});
   g2.appendChild(ws);if(wi<arr.length-1)g2.appendChild(document.createTextNode(' '));
  });
  nodes.forEach(function(n){var w=document.createElement('span');w.className='at-hide';h.replaceChild(w,n);w.appendChild(n)});
  h.insertBefore(g2,h.firstChild);
 }
 var digs=[];
 function mkDigit(row){
  var f=document.createElement('div');f.className='at-f';
  f.innerHTML='<div class="at-t"><span></span></div><div class="at-b"><span></span></div><div class="at-fl at-t"><span></span></div><div class="at-fb at-b"><span></span></div>';
  f.dataset.v='';row.appendChild(f);return f;
 }
 function setD(f,v,anim){
  var old=f.dataset.v;if(old===v)return;
  var q=function(s){return f.querySelector(s)};
  if(!anim||old===''||RM.matches){f.querySelectorAll('span').forEach(function(s){s.textContent=v});f.dataset.v=v;return}
  q('.at-t span').textContent=v;q('.at-fl span').textContent=old;q('.at-fb span').textContent=v;q('.at-b span').textContent=old;
  var fl=q('.at-fl'),fb=q('.at-fb');fl.classList.remove('go');fb.classList.remove('go');void f.offsetWidth;fl.classList.add('go');fb.classList.add('go');
  clearTimeout(f._t);f._t=setTimeout(function(){f.querySelectorAll('span').forEach(function(s){s.textContent=v});fl.classList.remove('go');fb.classList.remove('go')},800);
  f.dataset.v=v;
 }
 var first=true;
 function jam(){
  var ck=document.getElementById('ck');if(!ck)return;
  var row=document.getElementById('ck2');
  if(!row){
   row=document.createElement('div');row.id='ck2';row.className='at-row';row.setAttribute('aria-hidden','true');
   digs=[];['h','h',':','m','m',':','s','s'].forEach(function(k){
    if(k===':'){var s=document.createElement('span');s.className='at-sep';s.textContent=':';row.appendChild(s)}else digs.push(mkDigit(row))});
   ck.style.display='none';ck.parentNode.insertBefore(row,ck);first=true;
  }
  var d=new Date(),s=pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
  digs.forEach(function(f,i){setD(f,s[i],!first)});first=false;
 }
 var timer=null;
 function run(){if(timer)return;timer=setInterval(function(){if(!document.getElementById('ck')&&!document.getElementById('ck2')){clearInterval(timer);timer=null;return}jam()},250)}
 function check(){ketik();if(document.getElementById('ck')&&!document.getElementById('ck2')){jam();run()}}
 var mo=new MutationObserver(function(){if(document.getElementById('gr')||document.getElementById('ck'))check()});
 mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 check();
}catch(e){}})();

/* ===== CUACA DASHBOARD (hanya tambahan; tidak mengubah kode lama) ===== */
(function(){try{
 var LAT=-8.7867,LON=120.9767,KEY='rs_cuaca_v1',TTL=15*60*1000;
 var W={0:['Cerah','wb_sunny','cerah'],1:['Cerah berawan','partly_cloudy_day','cerah'],2:['Berawan','partly_cloudy_day','awan'],3:['Mendung','cloud','awan'],
  45:['Berkabut','foggy','awan'],48:['Berkabut','foggy','awan'],51:['Gerimis','rainy','hujan'],53:['Gerimis','rainy','hujan'],55:['Gerimis','rainy','hujan'],
  61:['Hujan ringan','rainy','hujan'],63:['Hujan','rainy','hujan'],65:['Hujan lebat','rainy','hujan'],80:['Hujan sesaat','rainy','hujan'],81:['Hujan sesaat','rainy','hujan'],82:['Hujan deras','rainy','hujan'],95:['Badai petir','thunderstorm','hujan'],96:['Badai petir','thunderstorm','hujan'],99:['Badai petir','thunderstorm','hujan']};
 var data=null,loading=false;
 function baca(){try{var j=JSON.parse(sessionStorage.getItem(KEY)||'null');if(j&&Date.now()-j.t<TTL)return j.d}catch(e){}return null}
 function muat(){
  if(loading||data)return;var c=baca();if(c){data=c;return}
  loading=true;
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+LAT+'&longitude='+LON+'&current=temperature_2m,weather_code,is_day&timezone=auto')
   .then(function(r){return r.ok?r.json():null}).then(function(j){
    loading=false;if(!j||!j.current)return;
    data={t:Math.round(j.current.temperature_2m),k:j.current.weather_code,m:j.current.is_day===0};
    try{sessionStorage.setItem(KEY,JSON.stringify({t:Date.now(),d:data}))}catch(e){}
    gambar();
   }).catch(function(){loading=false});
 }
 function gambar(){
  var p=document.querySelector('.hero #cd');var ada=document.getElementById('cw');
  if(!p||!data){return}
  var w=W[data.k]||['Berawan','cloud','awan'],ic=w[1],kl=w[2];
  if(data.m){kl=kl==='cerah'?'malam':kl;if(ic==='wb_sunny')ic='bedtime';if(ic==='partly_cloudy_day')ic='nights_stay'}
  if(!ada){ada=document.createElement('div');ada.id='cw';ada.setAttribute('role','status');p.parentNode.insertBefore(ada,p.nextSibling)}
  var s='cw '+kl;if(ada.dataset.s===s+data.t+ic){return}ada.dataset.s=s+data.t+ic;ada.className='cw-'+kl;
  ada.textContent='';
  var bg=document.createElement('div');bg.className='cw-bg';bg.setAttribute('aria-hidden','true');
  for(var i=0;i<(kl==='hujan'?10:kl==='malam'?8:3);i++){var e=document.createElement('i');e.style.setProperty('--n',i);bg.appendChild(e)}
  var a=document.createElement('span');a.className='ms cw-ic';a.setAttribute('aria-hidden','true');a.textContent=ic;
  var t=document.createElement('b');t.className='cw-t';t.textContent=data.t+'°C';
  var k=document.createElement('span');k.className='cw-k';k.textContent=w[0];
  var l=document.createElement('small');l.className='cw-l';l.textContent='Bajawa';
  ada.append(bg,a,t,k,l);
 }
 function cek(){if(document.getElementById('cw')){return}if(document.querySelector('.hero #cd')){if(data)gambar();else muat()}}
 var mo=new MutationObserver(cek);mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 setInterval(function(){data=baca()||data;if(data)cek()},60000);
 cek();
}catch(e){}})();

/* ===== GRAFIK TREN SPPD: AREA GRADASI LEMBUT (hanya tambahan; tidak mengubah kode lama) ===== */
(function(){try{
 var kurang=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 function rgb(c){var s=document.createElement('span');s.style.color=c;document.body.appendChild(s);var v=getComputedStyle(s).color;s.remove();var m=v.match(/\d+(\.\d+)?/g);return m?m.slice(0,3).join(','):'16,185,129'}
 function ubah(ch){
  if(!ch||ch._cw2)return;ch._cw2=1;
  var ds=ch.data.datasets[0],o=ch.config.options,w=rgb(ds.borderColor);
  ds.borderWidth=3;ds.tension=.45;ds.fill=true;
  ds.backgroundColor=function(c){var a=c.chart.chartArea;if(!a)return'rgba('+w+',.18)';var g=c.chart.ctx.createLinearGradient(0,a.top,0,a.bottom);g.addColorStop(0,'rgba('+w+',.55)');g.addColorStop(1,'rgba('+w+',0)');return g};
  ds.pointRadius=function(c){return c.raw>0?5:0};ds.pointHoverRadius=7;
  ds.pointBackgroundColor='#fff';ds.pointBorderColor=ds.borderColor;ds.pointBorderWidth=2;
  o.interaction={mode:'nearest',intersect:false};
  o.plugins=o.plugins||{};o.plugins.tooltip={displayColors:false,padding:10,callbacks:{label:function(c){return c.parsed.y+' SPPD'}}};
  if(!kurang){o.animation={duration:1600,easing:'easeOutQuart'};o.animations={y:{from:function(c){return c.chart.scales.y.getPixelForValue(0)},duration:1600,easing:'easeOutCubic'}}}
  ch.reset();ch.update();
 }
 function cari(n){var cv=document.getElementById('c1');var ch=cv&&window.Chart&&Chart.getChart(cv);if(ch&&ch.config.type==='line'){ubah(ch);return}if(cv&&n<25)setTimeout(function(){cari(n+1)},120)}
 var mo=new MutationObserver(function(){var cv=document.getElementById('c1');if(cv&&!cv._cw2k){cv._cw2k=1;cari(0)}});
 mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 cari(0);
}catch(e){}})();

/* ===== KALKULATOR: SEMBUNYIKAN KOTAK TARIF/HARI (hanya tambahan; tarif tetap otomatis & ikut dihitung) ===== */
(function(){try{
 function pilihPetugas(){var c=document.querySelector('#kcch .kc-chip[data-k="#ko"]');if(c)c.click()}
 var mo=new MutationObserver(function(){var w=document.getElementById('kcch');if(w&&!w.dataset.kt0){w.dataset.kt0='1';pilihPetugas()}});
 mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.kc-tab.add'))setTimeout(pilihPetugas,0)});
}catch(e){}})();
