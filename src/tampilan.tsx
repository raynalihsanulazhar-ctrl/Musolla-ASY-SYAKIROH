// Tampilan yang bisa diubah Super Admin tanpa coding
import {useEffect,useState} from 'react'
import {db,ready} from './lib'

type Cfg={teks:Record<string,string>,warna:Record<string,string>,gambar:Record<string,string>,sembunyi:Record<string,boolean>,huruf?:number}
const kosong=():Cfg=>({teks:{},warna:{},gambar:{},sembunyi:{}})
let cfg=kosong(),edit=false
const asal=new WeakMap<Node,{o:string,r:string}>()
const GAMBAR:[string,string][]=[['logo','Logo di Beranda'],['tpa','Logo TPA'],['qris','Gambar QRIS'],['latar','Latar layar penuh'],['kiri','Hiasan kiri'],['kanan','Hiasan kanan']]
const FILE:Record<string,string>={logo:'/logo-ikon.png',tpa:'/tpa.jpg',qris:'/qris.jpg'}
const WARNA:[string,string,string][]=[['gold','Warna emas / judul','#f2c95c'],['ink','Warna tulisan','#f4f8f4'],['card','Warna kotak','#06301f'],['line','Warna garis','#2f7a55'],['bg','Warna latar','#04261a'],['tombol','Warna tombol','#127349']]
const BAGIAN:[string,string][]=[['.jadwal','Jadwal salat'],['.pintas','Tombol cepat'],['.tpa-bagian','Info TPA'],['.pengumuman','Pengumuman'],['.alamat','Alamat'],['.salam','Salam']]

function teks(n:Node){
  if(n.nodeType===3){
    const v=n.nodeValue??'',k=v.trim(),r=cfg.teks[k]
    if(k&&r!==undefined&&r!==k){asal.set(n,{o:k,r});n.nodeValue=v.replace(k,()=>r)}
  }else if(n instanceof Element&&!n.closest('[data-noedit]')){
    for(const [k,f] of Object.entries(FILE))if(cfg.gambar[k]&&n instanceof HTMLImageElement&&n.getAttribute('src')===f)n.src=cfg.gambar[k]
    const p=n.getAttribute('placeholder');if(p&&cfg.teks[p])n.setAttribute('placeholder',cfg.teks[p])
    n.childNodes.forEach(teks)
  }
}
function pasang(){
  const root=document.documentElement,b=document.body
  for(const [k] of WARNA){const v=cfg.warna[k];v?root.style.setProperty('--'+k,v):root.style.removeProperty('--'+k)}
  for(const k of ['kiri','kanan'])cfg.gambar[k]?root.style.setProperty('--'+k,`url("${cfg.gambar[k]}")`):root.style.removeProperty('--'+k)
  b.style.background=cfg.gambar.latar?`url("${cfg.gambar.latar}") center/cover fixed`:cfg.warna.bg??''
  root.style.fontSize=cfg.huruf?cfg.huruf+'%':''
  let s=document.getElementById('sembunyi')??document.head.appendChild(Object.assign(document.createElement('style'),{id:'sembunyi'}))
  s.textContent=BAGIAN.filter(([c])=>cfg.sembunyi[c]).map(([c])=>c+'{display:none!important}').join('')+(cfg.huruf?`body{font-size:1rem}`:'')
  teks(b)
}
export async function muat(){
  try{cfg={...kosong(),...JSON.parse(localStorage.getItem('tampilan')||'{}')}}catch{}
  pasang()
  new MutationObserver(l=>l.forEach(m=>m.type==='childList'?m.addedNodes.forEach(teks):teks(m.target))).observe(document.body,{subtree:true,childList:true,characterData:true})
  if(!ready)return
  const r=await db.from('mosque_settings').select('tampilan').eq('id',1).single()
  if(r.data){cfg={...kosong(),...r.data.tampilan};try{localStorage.setItem('tampilan',JSON.stringify(cfg))}catch{};pasang()}
}
async function simpan(){
  const r=await db.from('mosque_settings').update({tampilan:cfg}).eq('id',1).select('id')
  if(!r.data?.length){alert('Gagal menyimpan: '+(r.error?.message??'hanya Super Admin yang boleh'));return false}
  try{localStorage.setItem('tampilan',JSON.stringify(cfg))}catch{}
  pasang();return true
}
async function klik(e:MouseEvent){
  const el=e.target as Element
  if(!edit||el.closest('[data-noedit]'))return
  e.preventDefault();e.stopPropagation()
  const isian=el.getAttribute('placeholder')
  const node=[...el.childNodes].find(n=>n.nodeType===3&&n.nodeValue?.trim())??[...el.querySelectorAll('*')].flatMap(x=>[...x.childNodes]).find(n=>n.nodeType===3&&n.nodeValue?.trim())
  const kini=isian??node?.nodeValue?.trim()
  if(!kini)return
  const baru=prompt('Ganti tulisan ini:',kini)?.trim()
  if(!baru||baru===kini)return
  const info=node&&asal.get(node),o=info&&info.r===kini?info.o:Object.keys(cfg.teks).find(k=>cfg.teks[k]===kini)??kini
  if(baru===o)delete cfg.teks[o];else{cfg.teks[o]=baru;delete cfg.teks[baru]}
  if(await simpan()){
    if(node)node.nodeValue=node.nodeValue!.replace(kini,()=>baru)
    else el.setAttribute('placeholder',baru)
  }
}
document.addEventListener('click',klik,true)

export function TombolEdit(){
  const [on,set]=useState(edit),[ada,setAda]=useState(false)
  useEffect(()=>{const cek=async()=>{const u=(await db.auth.getSession()).data.session?.user
      const r=u&&await db.from('profiles').select('role').eq('id',u.id).single()
      const ok=!!r&&r.data?.role==='super_admin';setAda(ok);if(!ok){edit=false;set(false)}}
    cek();const {data}=db.auth.onAuthStateChange(()=>{setTimeout(cek)});return()=>data.subscription.unsubscribe()},[])
  return ada?<button data-noedit className="tombol-edit" onClick={()=>{edit=!edit;set(edit)}}>{on?'Selesai edit':'Edit tulisan'}</button>:null
}
export function Tampilan(){
  const [,ulang]=useState(0),[msg,setMsg]=useState('')
  const lukis=()=>{pasang();ulang(x=>x+1)}
  const kirim=async(p:string)=>{if(await simpan())setMsg(p);lukis()}
  async function unggah(k:string,f?:File){
    if(!f)return
    if(f.size>2e6||!['image/jpeg','image/png'].includes(f.type))return setMsg('Gambar harus JPG/PNG, maksimal 2 MB.')
    setMsg('Mengunggah...')
    const path='tampilan-'+crypto.randomUUID(),up=await db.storage.from('posters').upload(path,f)
    if(up.error)return setMsg('Gagal: '+up.error.message)
    cfg.gambar[k]=db.storage.from('posters').getPublicUrl(path).data.publicUrl;kirim('Gambar diganti.')
  }
  return <div data-noedit><h2>Tampilan</h2><p role="status">{msg}</p>
    <article><h3>Tulisan</h3><p>Tekan tombol <b>Edit tulisan</b> di pojok, lalu klik tulisan yang ingin diganti.</p>
      {Object.entries(cfg.teks).map(([o,r])=><p key={o}>“{o}” menjadi “{r}” <button onClick={()=>{delete cfg.teks[o];kirim('Dikembalikan. Muat ulang halaman.')}}>Kembalikan</button></p>)}</article>
    <article><h3>Warna</h3>{WARNA.map(([k,l,d])=><label key={k}>{l}<input type="color" value={cfg.warna[k]??d} onChange={e=>{cfg.warna[k]=e.target.value;lukis()}}/></label>)}
      <label>Ukuran huruf: {cfg.huruf??100}%<input type="range" min="85" max="140" step="5" value={cfg.huruf??100} onChange={e=>{cfg.huruf=+e.target.value;lukis()}}/></label>
      <button onClick={()=>kirim('Warna dan huruf tersimpan.')}>Simpan warna dan huruf</button></article>
    <article><h3>Gambar</h3>{GAMBAR.map(([k,l])=><label key={k}>{l}<input type="file" accept="image/jpeg,image/png" onChange={e=>unggah(k,e.target.files?.[0])}/>
      {cfg.gambar[k]&&<button onClick={()=>{delete cfg.gambar[k];kirim('Gambar asli dipakai lagi. Muat ulang halaman.')}}>Pakai gambar asli</button>}</label>)}</article>
    <article><h3>Tampilkan bagian</h3>{BAGIAN.map(([c,l])=><p key={c}><button onClick={()=>{cfg.sembunyi[c]=!cfg.sembunyi[c];kirim('Tersimpan.')}}>{l}: {cfg.sembunyi[c]?'disembunyikan':'tampil'}</button></p>)}</article>
    <button onClick={()=>{if(confirm('Kembalikan semua tampilan ke awal?')){cfg=kosong();kirim('Kembali ke awal. Muat ulang halaman.')}}}>Kembalikan semua ke awal</button></div>
}
