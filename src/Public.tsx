import {lokasi,zona,label,ganti} from './lokasi'
import {Link} from 'react-router-dom'
import {HeartHandshake,Calendar,ClipboardList,BookOpen,Wallet,Sunrise,Sunset,Sun,Moon,Landmark} from 'lucide-react'
import {useEffect,useState,FormEvent} from 'react'
import {Coordinates,CalculationParameters,PrayerTimes} from 'adhan'
import {db,ready,useRows,hijri} from './lib'
import {Kubah,Siluet} from './Hiasan'
import Langit from './Langit'
export const jam=(d:Date)=>d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:zona()})

export const times=(day:Date,s?:any)=>{
    const [y,m,d]=day.toLocaleDateString('en-CA',{timeZone:zona()}).split('-').map(Number)
    const p=new CalculationParameters('Other',s?.fajr_angle??20,s?.isha_angle??18)
    const o=s?.ihtiyat??2
    p.adjustments={fajr:o,sunrise:-o,dhuhr:o,asr:o,maghrib:o,isha:o}
    const t=new PrayerTimes(new Coordinates(lokasi()?.lat??s?.latitude??-6.2383,lokasi()?.lng??s?.longitude??106.9756),new Date(y,m-1,d),p)
    return [['Imsak',new Date(+t.fajr-600000)],['Subuh',t.fajr],['Terbit',t.sunrise],['Zuhur',t.dhuhr],['Asar',t.asr],['Magrib',t.maghrib],['Isya',t.isha]] as [string,Date][]
  }
export const InfoTpa=()=><section className="tpa-bagian"><h2>TPA Al Hayat</h2><article className="tpa"><img src="/tpa.jpg" alt="Logo TPA Al Hayat VIPT"/>
  <div><h3>Taman Pendidikan Al-Qur’an Al Hayat VIPT</h3><p>Tempat anak-anak belajar Al-Qur’an. Untuk pendaftaran dan jadwal, hubungi pengurus lewat menu Layanan.</p><Link to="/layanan">Tanya soal TPA</Link></div></article></section>
export function Home(){
  const [now,setNow]=useState(new Date())
  const s=useRows('mosque_settings','id').rows[0]
  const news=useRows('announcements','publish_at').rows
  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[])
  const today=times(now,s), salat=(x:[string,Date])=>!['Imsak','Terbit'].includes(x[0])
  const next=[...today,...times(new Date(+now+86400000),s)].filter(salat).find(x=>x[1]>now)!
  const sisa=new Date(+next[1]-+now).toISOString().slice(11,19)
  return <div className="beranda">
    <header className="hero">
      <Kubah/>
      <div className="kartu-jam">
        <p className="salam">Assalamu’alaikum</p>
        <div className="clock">{now.toLocaleTimeString('id-ID',{timeZone:zona()})} <small>{label()}</small></div>
        <p className="tanggal"><Calendar size={18}/><span>{now.toLocaleDateString('id-ID',{dateStyle:'full',timeZone:zona()})}</span></p>
        <p className="tanggal"><Moon size={17}/><span>{hijri(now)}</span></p>
        <div className="berikut"><Langit now={now} jadwal={today} lat={lokasi()?.lat??s?.latitude??-6.2383} lng={lokasi()?.lng??s?.longitude??106.9756}/><span>Menuju {next[0]}, {jam(next[1])}</span><strong>{sisa}</strong><Siluet/></div>
      </div>
    </header>
    <section className="jadwal">
      <h2>Jadwal salat hari ini</h2>
      <p>{lokasi()?'Mengikuti lokasi Anda.':'Mengikuti lokasi musholla.'} <button onClick={ganti}>{lokasi()?'Pakai lokasi musholla':'Ikuti lokasi saya'}</button></p>
      <ol>{today.map(([n,t])=><li key={n} className={n===next[0]&&t>now?'on':''}><span>{(()=>{const I=n===next[0]&&t>now?Landmark:n==='Isya'?Moon:n==='Zuhur'||n==='Terbit'?Sun:n==='Magrib'?Sunset:Sunrise;return <I size={22}/>})()}{n}</span><b>{jam(t)}</b></li>)}</ol>
      <p>Iqamah {s?.iqamah_menit??10} menit setelah azan. Data cuaca: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" style={{color:'inherit'}}>Open-Meteo</a>.</p>
    </section>
    <div className="pintas">
      <Link to="/tanya"><HeartHandshake/><b>Tanya Islam</b><span>Tanya jawab agama dengan AI</span></Link>
      <Link to="/infaq"><HeartHandshake/><b>Infaq</b><span>Kirim sedekah dan bukti transfer</span></Link>
      <Link to="/kas"><Wallet/><b>Laporan kas</b><span>Lihat pemasukan dan pengeluaran</span></Link>
      <Link to="/kegiatan"><Calendar/><b>Kegiatan</b><span>Kajian dan agenda musholla</span></Link>
      <Link to="/layanan"><ClipboardList/><b>Layanan</b><span>Ajukan permohonan jamaah</span></Link>
      <Link to="/ibadah"><BookOpen/><b>Al-Qur’an dan doa</b><span>Baca, dzikir, arah kiblat</span></Link>
    </div>
    <InfoTpa/>
    <section className="pengumuman">
      <h2>Pengumuman</h2>
      {news.length?news.map(a=><article key={a.id}><h3>{a.title}</h3><p>{a.body}</p></article>):<p>Belum ada pengumuman.</p>}
    </section>
    <p className="kredit" data-noedit>Created by Team Media Villa Indah Pulo Timaha</p>
  </div>
}

export function Infaq(){
  const [msg,setMsg]=useState('')
  const s=useRows('mosque_settings','id').rows[0]
  async function kirim(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,f=new FormData(form),file=f.get('bukti') as File
    if(file.size>2e6||!['image/jpeg','image/png','application/pdf'].includes(file.type))return setMsg('Bukti harus JPG, PNG, atau PDF, maksimal 2 MB.')
    setMsg('Mengirim...')
    const path=crypto.randomUUID()
    const up=await db.storage.from('proofs').upload(path,file)
    const r=up.error?up:await db.from('donations').insert({fund:f.get('fund'),amount:Number(f.get('amount')),donor_name:f.get('name')||null,proof_path:path})
    if(r.error)return setMsg('Gagal mengirim: '+r.error.message)
    form.reset();setMsg('Konfirmasi terkirim. Menunggu verifikasi pengurus.')
  }
  return <><h2>Infaq dan sedekah</h2>
    <p><Link to="/kas">Lihat laporan kas musholla</Link></p>
    <p>{s?.bank_account||'Sedekah bisa dikirim lewat QRIS di bawah ini.'}</p>
    <figure className="qris"><img src={s?.qris_url||'/qris.jpg'} alt="QRIS Musholla Asy-Syakiroh"/>
      <figcaption>Pindai dengan aplikasi bank atau dompet digital. Pastikan nama penerima MUSHOLLA ASY - SYAKIROH.<br/><a href={s?.qris_url||'/qris.jpg'} download="qris-asy-syakiroh.jpg">Simpan gambar QRIS</a></figcaption></figure>
    <p>Bayar dahulu, lalu kirim bukti. Pembayaran diperiksa manual oleh pengurus.</p>
    <form onSubmit={kirim}>
      <select name="fund">{['operasional','pembangunan','jumat','wakaf','zakat','sosial'].map(x=><option key={x}>{x}</option>)}</select>
      <input name="amount" type="number" min="1000" placeholder="Nominal (Rp)" required/>
      <input name="name" placeholder="Nama (boleh kosong)" maxLength={80}/>
      <input name="bukti" type="file" accept="image/jpeg,image/png,application/pdf" required/>
      <button disabled={!ready}>Kirim konfirmasi</button>
    </form><p role="status">{msg}</p></>
}

export function Layanan(){
  const [a,setA]=useState(''),[b,setB]=useState('')
  async function ajukan(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,f=Object.fromEntries(new FormData(form))
    const r=await db.rpc('submit_request',{p_kind:f.kind,p_name:f.name,p_phone:f.phone,p_detail:f.detail})
    if(r.error)return setA('Gagal mengirim: '+r.error.message)
    form.reset();setA('Nomor tiket Anda: '+r.data+'. Simpan nomor ini.')
  }
  async function cek(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const r=await db.rpc('check_request',{p_ticket:String(new FormData(e.currentTarget).get('t')).trim().toUpperCase()})
    setB(r.error?r.error.message:r.data?'Status: '+r.data:'Tiket tidak ditemukan.')
  }
  return <><h2>Layanan jamaah</h2>
    <form onSubmit={ajukan}>
      <select name="kind">{['Penggunaan mushola','Peminjaman fasilitas','Laporan kerusakan','Pengurusan jenazah','Saran'].map(x=><option key={x}>{x}</option>)}</select>
      <input name="name" placeholder="Nama" required/><input name="phone" placeholder="Nomor WhatsApp" required/>
      <textarea name="detail" placeholder="Keterangan" required/><button disabled={!ready}>Kirim pengajuan</button>
    </form><p role="status">{a}</p>
    <h2>Cek status</h2>
    <form onSubmit={cek}><input name="t" placeholder="Nomor tiket" required/><button disabled={!ready}>Cek status</button></form><p role="status">{b}</p></>
}
