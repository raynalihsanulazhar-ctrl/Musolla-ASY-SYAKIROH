import {useState,FormEvent} from 'react'
import {db,useRows} from './lib'
import {kirimNotif} from './server'
import {InfoTpa} from './Public'
const KAT=['Agenda','Kajian rutin','Pengajian','Ramadan','Tarawih','Tadarus','Jumat Berkah','Sosial','Hari besar','Imam dan muazin']
export default function Kegiatan({admin}:{admin?:boolean}){
  const {rows,err,reload}=useRows('events','date')
  const [f,setF]=useState(''),[edit,setEdit]=useState<any>(null),[msg,setMsg]=useState('')
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,d=new FormData(form),file=d.get('poster') as File;d.delete('poster')
    const v:any=Object.fromEntries(d);v.time=v.time||null;setMsg('Menyimpan...')
    if(file.size){
      if(file.size>2e6||!['image/jpeg','image/png'].includes(file.type))return setMsg('Poster harus JPG/PNG maksimal 2 MB.')
      const path=crypto.randomUUID(),up=await db.storage.from('posters').upload(path,file)
      if(up.error)return setMsg('Gagal unggah: '+up.error.message)
      v.poster_url=db.storage.from('posters').getPublicUrl(path).data.publicUrl
    }
    const t=db.from('events'),r=await(edit?t.update(v).eq('id',edit.id):t.insert(v)).select()
    if(r.error||!r.data.length)return setMsg('Gagal: '+(r.error?.message??'tidak ada izin'))
    if(!edit&&r.data[0].status==='terjadwal')kirimNotif('events',r.data[0].id)
    setMsg('Tersimpan.');setEdit(null);form.reset();reload()
  }
  async function hapus(id:string){
    if(!confirm('Hapus kegiatan ini?'))return
    const r=await db.from('events').delete().eq('id',id).select()
    r.data?.length?reload():setMsg('Gagal menghapus: '+(r.error?.message??'tidak ada izin'))
  }
  async function hapusLewat(ids:string[]){
    if(!confirm('Hapus '+ids.length+' kegiatan yang sudah lewat? Tidak bisa dikembalikan.'))return
    const r=await db.from('events').delete().in('id',ids).select()
    if(r.data?.length){setEdit(null);setMsg(r.data.length+' kegiatan dihapus.');reload()}
    else setMsg('Gagal menghapus: '+(r.error?.message??'tidak ada izin'))
  }
  const input=(n:string,p:string,type='text',req=false)=><input name={n} type={type} placeholder={p} aria-label={p} defaultValue={edit?.[n]??''} required={req}/>
  const list=rows.filter(r=>!f||r.category===f)
  const hariIni=new Date().toLocaleDateString('en-CA')
  const lewat=(r:any)=>r.date<hariIni
  const lama=list.filter(lewat)
  const kartu=(r:any)=><article key={r.id} className={admin&&lewat(r)?'lewat':undefined}>{r.poster_url&&<img src={r.poster_url} alt={'Poster '+r.title}/>}<h3>{r.title}</h3>
      <p>{r.category}, {r.date} {r.time?.slice(0,5)} ({r.status})<br/>{r.location}{r.contact&&', narahubung: '+r.contact}</p><p>{r.description}</p>
      {admin&&<><button onClick={()=>{setEdit(r);scrollTo(0,0)}}>Edit</button> <button className="hapus" onClick={()=>hapus(r.id)}>Hapus</button></>}</article>
  return <><h2>Kegiatan</h2>
    {!admin&&<InfoTpa/>}
    {admin&&<form onSubmit={save} key={edit?.id??'new'}>{input('title','Nama kegiatan','text',true)}
      <select name="category" defaultValue={edit?.category}>{KAT.map(k=><option key={k}>{k}</option>)}</select>
      {input('date','Tanggal','date',true)}{input('time','Waktu','time')}{input('location','Lokasi')}{input('contact','Narahubung')}
      <select name="status" defaultValue={edit?.status}>{['terjadwal','selesai','dibatalkan'].map(k=><option key={k}>{k}</option>)}</select>
      <textarea name="description" placeholder="Deskripsi / nama petugas" defaultValue={edit?.description}/>
      <input name="poster" type="file" accept="image/jpeg,image/png"/><button>{edit?'Simpan perubahan':'Tambah kegiatan'}</button></form>}
    <p role="status">{msg||err}</p>
    <select value={f} onChange={e=>setF(e.target.value)}><option value="">Semua kategori</option>{KAT.map(k=><option key={k}>{k}</option>)}</select>
    {!list.length&&<p>Belum ada kegiatan.</p>}
    {(admin?list.filter(r=>!lewat(r)):list).map(kartu)}
    {admin&&lama.length>0&&<><h2>Sudah lewat ({lama.length})</h2>
      <button className="hapus" onClick={()=>hapusLewat(lama.map(r=>r.id))}>Hapus semua yang sudah lewat</button>
      {lama.map(kartu)}</>}</>
}
