import {useState,FormEvent} from 'react'
import {Capacitor} from '@capacitor/core'
import {db,useRows,rp} from './lib'
export function unduh(nama:string,isi:string,type='text/csv'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([isi],{type}));a.download=nama;a.click()
}
const sel=(v:any)=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"'
type F=[key:string,label:string,type?:string,opt?:string[]|string]
function Data({table,fields}:{table:string,fields:F[]}){
  const {rows,err,reload}=useRows(table),[edit,setEdit]=useState<any>(null),[q,setQ]=useState(''),[msg,setMsg]=useState('')
  const ref=fields.find(f=>f[2]==='ref'), refs=useRows((ref?.[3] as string)??table).rows
  const show=(f:F,v:any)=>f[2]==='ref'?refs.find(r=>r.id===v)?.name??'':v??''
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget
    const v=Object.fromEntries([...new FormData(form)].map(([k,x])=>[k,x===''?null:x]))
    const t=db.from(table),r=await(edit?t.update(v).eq('id',edit.id):t.insert(v)).select()
    if(r.error||!r.data.length)return setMsg('Gagal: '+(r.error?.message??'tidak ada izin'))
    setMsg('Tersimpan.');setEdit(null);form.reset();reload()
  }
  async function hapus(id:string){
    if(!confirm('Hapus data ini?'))return
    const r=await db.from(table).delete().eq('id',id).select()
    r.data?.length?reload():setMsg('Gagal menghapus. Data mungkin masih dipakai.')
  }
  const list=rows.filter(r=>fields.map(f=>show(f,r[f[0]])).join(' ').toLowerCase().includes(q.toLowerCase()))
  return <>
    <form onSubmit={save} key={(edit?.id??'new')+refs.length}>{fields.map(([k,l,type='text',opt])=><label key={k}>{l}
      {type==='ref'||type==='pilih'?<select name={k} defaultValue={edit?.[k]??''}>{type==='ref'?<><option value="">-</option>{refs.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</>:(opt as string[]).map(o=><option key={o}>{o}</option>)}</select>
      :<input name={k} type={type} defaultValue={edit?.[k]??''} required={k==='name'||k==='code'||type==='date'&&k==='date'}/>}</label>)}
      <button>{edit?'Simpan perubahan':'Tambah'}</button></form>
    <p role="status">{msg||err}</p><input placeholder="Cari" value={q} onChange={e=>setQ(e.target.value)}/>
    <p><button onClick={()=>unduh(table+'.csv',[fields.map(f=>f[1]),...list.map(r=>fields.map(f=>show(f,r[f[0]])))].map(l=>l.map(sel).join(',')).join('\n'))}>Unduh CSV (Excel)</button> <button onClick={()=>print()}>Cetak / PDF</button></p>
    {!list.length&&<p>Belum ada data.</p>}
    {list.map(r=><article key={r.id}>{fields.map(f=><div key={f[0]}><small>{f[1]}:</small> {show(f,r[f[0]])}</div>)}<button onClick={()=>{setEdit(r);scrollTo(0,0)}}>Edit</button> <button onClick={()=>hapus(r.id)}>Hapus</button></article>)}</>
}
const TPA:[string,string,F[]][]=[
  ['Santri','tpa_students',[['name','Nama'],['class_id','Kelas','ref','tpa_classes'],['guardian','Wali'],['phone','Telepon wali'],['progress','Perkembangan']]],
  ['Pengajar','tpa_teachers',[['name','Nama'],['phone','Telepon']]],
  ['Kelas','tpa_classes',[['name','Nama kelas'],['teacher_id','Pengajar','ref','tpa_teachers'],['schedule','Jadwal'],['material','Materi']]],
  ['Absensi','tpa_attendance',[['student_id','Santri','ref','tpa_students'],['date','Tanggal','date'],['status','Kehadiran','pilih',['Hadir','Izin','Sakit','Alpa']]]],
  ['SPP','tpa_payments',[['student_id','Santri','ref','tpa_students'],['month','Bulan','month'],['amount','Nominal','number']]]]
export function Tpa(){
  const [i,set]=useState(0)
  return <><div className="tabs">{TPA.map((t,x)=><button key={t[1]} className={x===i?'on':''} onClick={()=>set(x)}>{t[0]}</button>)}</div><Data key={i} table={TPA[i][1]} fields={TPA[i][2]}/></>
}
export const Inventaris=()=><><h2>Inventaris</h2><Data table="inventory" fields={[['code','Kode'],['name','Nama barang'],['category','Kategori'],['qty','Jumlah','number'],['condition','Kondisi','pilih',['Baik','Perlu perbaikan','Rusak','Hilang']],['location','Lokasi'],['bought_at','Tanggal beli','date'],['maintenance','Riwayat perawatan']]}/></>

export function Ringkasan(){
  const tx=useRows('financial_transactions').rows,don=useRows('donations').rows,req=useRows('service_requests').rows
  const [bulan,set]=useState(new Date().toLocaleDateString('en-CA').slice(0,7))
  const ok=tx.filter(r=>r.status==='disetujui'),kini=ok.filter(r=>r.date.startsWith(bulan))
  const sum=(l:any[],d:string)=>l.filter(r=>r.direction===d).reduce((s,r)=>s+r.amount,0)
  const masuk=sum(kini,'masuk'),keluar=sum(kini,'keluar'),max=Math.max(masuk,keluar,1)
  const tunggu=(l:any[])=>l.filter(r=>r.status==='menunggu').length
  return <div className="ringkasan">
    <section className="saldo"><p>Saldo kas</p><strong>{rp(sum(ok,'masuk')-sum(ok,'keluar'))}</strong></section>
    <label className="bulan">Arus kas bulan<input type="month" value={bulan} onChange={e=>set(e.target.value)}/></label>
    <div className="arus">{([['Pemasukan',masuk],['Pengeluaran',keluar]] as const).map(([n,v])=><section key={n}><p>{n}</p><b>{rp(v)}</b><div className="jalur"><div className="bar" style={{width:v/max*100+'%'}}/></div></section>)}</div>
    <h2>Perlu ditindaklanjuti</h2>
    <ul>{([['Donasi menunggu verifikasi',don],['Permohonan menunggu',req],['Transaksi menunggu persetujuan',tx]] as [string,any[]][]).map(([n,l])=><li key={n}><span>{n}</span><b>{tunggu(l)}</b></li>)}</ul>
  </div>
}
// Di aplikasi Android, fungsi server dipanggil lewat alamat website
const SERVER=Capacitor.isNativePlatform()?'https://musolla-asy-syakiroh.vercel.app':''
function TambahAdmin({roles,selesai}:{roles:string[],selesai:()=>void}){
  const [msg,setMsg]=useState(''),[sibuk,setSibuk]=useState(false)
  async function tambah(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,v=Object.fromEntries(new FormData(form))
    setSibuk(true);setMsg('Membuat akun...')
    try{
      const {data}=await db.auth.getSession()
      const r=await fetch(SERVER+'/api/buat-admin',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session?.access_token},body:JSON.stringify(v)})
      const x=await r.json()
      if(!r.ok)setMsg('Gagal: '+x.error)
      else{setMsg('Akun '+v.email+' dibuat.');form.reset();selesai()}
    }catch{setMsg('Gagal: server tidak bisa dihubungi.')}
    setSibuk(false)
  }
  return <form onSubmit={tambah}><h3>Tambah admin</h3>
    <label>Email<input name="email" type="email" required autoComplete="off"/></label>
    <label>Password (minimal 8 karakter)<input name="password" type="password" minLength={8} required autoComplete="new-password"/></label>
    <label>Peran<select name="role" defaultValue="admin">{['admin',...roles.filter(r=>r!=='admin'&&r!=='super_admin')].map(r=><option key={r}>{r}</option>)}</select></label>
    <button disabled={sibuk}>Buat akun</button><p role="status">{msg}</p></form>
}
export function Pengaturan({sup}:{sup:boolean}){
  const s=useRows('mosque_settings','id'),u=useRows('profiles'),roles=useRows('roles','name').rows
  const [msg,setMsg]=useState(''),v=s.rows[0]
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const d=new FormData(e.currentTarget),file=d.get('qris') as File;d.delete('qris')
    const x:any=Object.fromEntries(d)
    if(file.size){
      const path='qris-'+crypto.randomUUID(),up=await db.storage.from('posters').upload(path,file)
      if(up.error)return setMsg(up.error.message)
      x.qris_url=db.storage.from('posters').getPublicUrl(path).data.publicUrl
    }
    const r=await db.from('mosque_settings').update(x).eq('id',1).select()
    setMsg(r.data?.length?'Tersimpan.':'Gagal: '+(r.error?.message??'tidak ada izin'));s.reload()
  }
  async function ubah(id:string,x:object){
    if(!confirm('Ubah akun ini?'))return
    const r=await db.from('profiles').update(x).eq('id',id).select()
    setMsg(r.data?.length?'Akun diperbarui.':'Gagal: '+(r.error?.message??'tidak ada izin'));u.reload()
  }
  async function backup(){
    const out:any={}
    for(const t of ['mosque_settings','announcements','events','donations','financial_transactions','service_requests','profiles','audit_logs','tpa_teachers','tpa_classes','tpa_students','tpa_attendance','tpa_payments','inventory']){
      const r=await db.from(t).select('*').limit(1000)
      if(r.error)return setMsg('Backup gagal pada '+t+': '+r.error.message)
      out[t]=r.data
    }
    unduh('backup-asy-syakiroh.json',JSON.stringify(out),'application/json')
  }
  return <><h2>Pengaturan</h2><p role="status">{msg}</p>
    {v&&<form onSubmit={save}>{[['bank_account','Rekening resmi'],['latitude','Latitude'],['longitude','Longitude'],['fajr_angle','Sudut Subuh'],['isha_angle','Sudut Isya'],['ihtiyat','Ihtiyat (menit)'],['iqamah_menit','Jeda iqamah (menit)']].map(([k,l])=><label key={k}>{l}<input name={k} defaultValue={v[k]??''}/></label>)}
      <label>Gambar QRIS<input name="qris" type="file" accept="image/jpeg,image/png"/></label><button>Simpan pengaturan</button></form>}
    <h2>Pengguna</h2>
    {sup&&<TambahAdmin roles={roles.map(r=>r.name)} selesai={u.reload}/>}
    {u.rows.map(p=><article key={p.id}><b>{p.email}</b><select value={p.role??''} onChange={e=>ubah(p.id,{role:e.target.value||null})}><option value="">Tanpa akses</option>{roles.map(r=><option key={r.name}>{r.name}</option>)}</select> <button onClick={()=>ubah(p.id,{active:!p.active})}>{p.active?'Nonaktifkan':'Aktifkan'}</button></article>)}
    <h2>Backup</h2><p>Berisi data pribadi, simpan di tempat aman. Maksimal 1000 baris per tabel.</p><button onClick={backup}>Unduh backup</button></>
}
