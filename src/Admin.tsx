import {useEffect,useState,FormEvent} from 'react'
import {Menu} from 'lucide-react'
import Kegiatan from './Kegiatan'
import {Tpa,Inventaris,Ringkasan,Pengaturan} from './Modul'
import {db,rp,useRows} from './lib'
import {Tampilan} from './tampilan'
import {kirimNotif,ai} from './server'

export default function Admin(){
  const [user,setUser]=useState<boolean|null>(null),[err,setErr]=useState(''),[tab,setTab]=useState('Ringkasan'),[buka,setBuka]=useState(false)
  useEffect(()=>{db.auth.getSession().then(r=>setUser(!!r.data.session))
    const {data}=db.auth.onAuthStateChange((_,s)=>setUser(!!s));return()=>data.subscription.unsubscribe()},[])
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget)
    const r=await db.auth.signInWithPassword({email:String(f.get('e')),password:String(f.get('p'))})
    setErr(r.error?'Email atau password salah.':'')
  }
  const [sup,setSup]=useState(false)
  useEffect(()=>{if(user)db.auth.getUser().then(async u=>{const r=await db.from('profiles').select('role').eq('id',u.data.user?.id).single();setSup(r.data?.role==='super_admin')});else setSup(false)},[user])
  if(user===null)return <p>Memuat...</p>
  if(!user)return <form onSubmit={login}><h2>Masuk pengurus</h2><input name="e" type="email" placeholder="Email" required/><input name="p" type="password" placeholder="Password" required/><button>Masuk</button><p>{err}</p></form>
  return <div className="admin"><button className="tombol-menu" aria-expanded={buka} onClick={()=>setBuka(true)}><Menu size={20}/>{tab}</button>
    {buka&&<div className="tirai" onClick={()=>setBuka(false)}/>}
    <div className={buka?'tabs buka':'tabs'}>{['Ringkasan','TPA','Inventaris','Pengaturan','Keuangan','Donasi','Pengumuman','Kegiatan','Layanan',...(sup?['Tampilan']:[])].map(t=><button key={t} className={t===tab?'on':''} onClick={()=>{setTab(t);setBuka(false);scrollTo(0,0)}}>{t}</button>)}<button onClick={()=>db.auth.signOut()}>Keluar</button></div>
    <div className="isi">{tab==='Tampilan'&&sup?<Tampilan/>:tab==='Ringkasan'?<Ringkasan/>:tab==='TPA'?<Tpa/>:tab==='Inventaris'?<Inventaris/>:tab==='Pengaturan'?<Pengaturan sup={sup}/>:tab==='Keuangan'?<Keuangan/>:tab==='Donasi'?<Donasi/>:tab==='Pengumuman'?<Pengumuman/>:tab==='Kegiatan'?<Kegiatan admin/>:<Tiket/>}</div></div>
}
async function run(q:PromiseLike<{error:any,data?:any}>,reload:()=>void,sukses?:(data:any)=>void){
  const r=await q;if(!r.error&&r.data?.length)sukses?.(r.data);if(r.error)alert('Gagal: '+r.error.message);else if(Array.isArray(r.data)&&!r.data.length)alert('Anda tidak memiliki izin.');reload()
}
function Keuangan(){
  const {rows,err,reload}=useRows('financial_transactions')
  const valid=rows.filter(r=>r.status==='disetujui')
  const saldo=(l:any[])=>l.reduce((s,r)=>s+(r.direction==='masuk'?1:-1)*r.amount,0)
  async function add(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,d=new FormData(form),file=d.get('bukti') as File;d.delete('bukti')
    const v:any=Object.fromEntries(d)
    if(file.size){
      if(file.size>2e6||!['image/jpeg','image/png','application/pdf'].includes(file.type))return alert('Bukti harus JPG, PNG, atau PDF, maksimal 2 MB.')
      const path='kas-'+crypto.randomUUID(),up=await db.storage.from('proofs').upload(path,file)
      if(up.error)return alert('Gagal unggah bukti: '+up.error.message)
      v.proof_path=path
    }
    run(db.from('financial_transactions').insert(v).select(),()=>{form.reset();reload()})
  }
  async function bukti(p:string){const r=await db.storage.from('proofs').createSignedUrl(p,60);r.data?location.assign(r.data.signedUrl):alert('Bukti tidak dapat dibuka.')}
  const set=(id:string,status:string)=>confirm('Ubah status menjadi '+status+'?')&&run(db.from('financial_transactions').update({status}).eq('id',id).select(),reload)
  function csv(){
    const safe=(v:any)=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"'
    const text=[['Tanggal','Dana','Jenis','Keterangan','Nominal','Status'],...rows.map(r=>[r.date,r.fund,r.direction,r.description,r.amount,r.status])].map(l=>l.map(safe).join(',')).join('\n')
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download='kas.csv';a.click()
  }
  return <><h2>Saldo {rp(saldo(valid))}</h2><p>{err}</p>
    <ul>{[...new Set(valid.map(r=>r.fund))].map(f=><li key={f}><span>Dana {f}</span><b>{rp(saldo(valid.filter(r=>r.fund===f)))}</b></li>)}</ul>
    <form onSubmit={add}><select name="direction"><option>masuk</option><option>keluar</option></select>
      <select name="fund">{['operasional','pembangunan','jumat','wakaf','zakat','sosial'].map(x=><option key={x}>{x}</option>)}</select>
      <input name="amount" type="number" min="1" placeholder="Nominal" required/><input name="description" placeholder="Keterangan" required/><label>Bukti nota (boleh kosong)<input name="bukti" type="file" accept="image/jpeg,image/png,application/pdf"/></label><button>Simpan transaksi</button></form>
    <button onClick={csv}>Unduh CSV</button> <button onClick={()=>print()}>Cetak</button>
    {rows.map(r=><article key={r.id}><h3>{r.direction} {rp(r.amount)}</h3><p>{r.date}, {r.fund}, {r.description} ({r.status})</p>
      {r.proof_path&&<button onClick={()=>bukti(r.proof_path)}>Lihat bukti</button>} {r.status==='menunggu'&&<button onClick={()=>set(r.id,'disetujui')}>Setujui</button>} {r.status!=='dibatalkan'&&<button onClick={()=>set(r.id,'dibatalkan')}>Batalkan</button>}</article>)}</>
}
function Donasi(){
  const {rows,err,reload}=useRows('donations')
  const set=(id:string,status:string)=>confirm(status+' donasi ini?')&&run(db.from('donations').update({status}).eq('id',id).select(),reload)
  async function lihat(p:string){const r=await db.storage.from('proofs').createSignedUrl(p,60);r.data?location.assign(r.data.signedUrl):alert('Bukti tidak dapat dibuka.')}
  return <><h2>Donasi</h2><p>{err||(!rows.length&&'Belum ada donasi.')}</p>{rows.map(r=><article key={r.id}><h3>{rp(r.amount)} untuk {r.fund}</h3><p>{r.donor_name||'Hamba Allah'} ({r.status})</p>
    <button onClick={()=>lihat(r.proof_path)}>Lihat bukti</button> {r.status==='menunggu'&&<><button onClick={()=>set(r.id,'terverifikasi')}>Verifikasi</button> <button onClick={()=>set(r.id,'ditolak')}>Tolak</button></>}</article>)}</>
}
function Pengumuman(){
  const {rows,reload}=useRows('announcements'),[edit,setEdit]=useState<any>(null)
  const [catatan,setCatatan]=useState(''),[draf,setDraf]=useState<any>(null),[ke,setKe]=useState(0),[pesan,setPesan]=useState(''),[sibuk,setSibuk]=useState(false)
  async function tulis(){
    setSibuk(true);setPesan('AI sedang menulis...')
    try{const x=await ai('berita',catatan);setEdit(null);setDraf({title:x.judul,body:x.isi});setKe(n=>n+1);setPesan('Draf sudah masuk ke form di bawah. Periksa dulu sebelum diterbitkan.')}
    catch(e:any){setPesan('Gagal: '+e.message)}
    setSibuk(false)
  }
  const isi=edit??draf
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,v=Object.fromEntries(new FormData(form)),t=db.from('announcements')
    run((edit?t.update(v).eq('id',edit.id):t.insert(v)).select(),()=>{setEdit(null);setDraf(null);setCatatan('');setPesan('');form.reset();reload()},edit?undefined:d=>kirimNotif('announcements',d[0].id))
  }
  return <><article><h3>Bantu tulis dengan AI</h3><label>Catatan singkat (apa, kapan, di mana)<textarea value={catatan} onChange={e=>setCatatan(e.target.value)} maxLength={2000} rows={3} placeholder="kerja bakti minggu jam 7 pagi, bawa sapu"/></label><button type="button" disabled={sibuk||!catatan.trim()} onClick={tulis}>Buat draf</button><p role="status">{pesan}</p></article>
    <form onSubmit={save} key={edit?.id??'new'+ke}><input name="title" defaultValue={isi?.title} placeholder="Judul" required/><textarea rows={8} name="body" defaultValue={isi?.body} placeholder="Isi" required/><button>{edit?'Simpan perubahan':'Terbitkan'}</button></form>
    {rows.map(r=><article key={r.id}><h3>{r.title}</h3><button onClick={()=>setEdit(r)}>Edit</button> <button onClick={()=>confirm('Hapus?')&&run(db.from('announcements').delete().eq('id',r.id).select(),reload)}>Hapus</button></article>)}</>
}
function Tiket(){
  const {rows,err,reload}=useRows('service_requests')
  return <><h2>Permohonan layanan</h2><p>{err||(!rows.length&&'Belum ada permohonan.')}</p>{rows.map(r=><article key={r.id}><h3>{r.ticket}, {r.kind}</h3><p>{r.name} ({r.phone}): {r.detail}</p>
    <select value={r.status} onChange={e=>run(db.from('service_requests').update({status:e.target.value}).eq('id',r.id).select(),reload)}>{['menunggu','diproses','selesai','ditolak'].map(x=><option key={x}>{x}</option>)}</select></article>)}</>
}
