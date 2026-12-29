import {lokasi} from './lokasi'
import {BookOpen,Star,HandHeart,Sunrise,Sunset,Compass,Calendar,Clock} from 'lucide-react'
import {useEffect,useState} from 'react'
import {Coordinates,Qibla} from 'adhan'
import {useRows,hijri} from './lib'
import {times,jam} from './Public'
const API='https://equran.id/api/v2/surat'
const JUZ='1:1 2:142 2:253 3:93 4:24 4:148 5:82 6:111 7:88 8:41 9:93 11:6 12:53 15:1 17:1 18:75 21:1 23:1 25:21 27:56 29:46 33:31 36:28 39:32 41:47 46:1 51:31 58:1 67:1 78:1'.split(' ')
const simpan=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{}}
const baca=(k:string)=>{try{return localStorage.getItem(k)||''}catch{return ''}}
function useApi(path:string){
  const [data,set]=useState<any>(null),[err,setErr]=useState('')
  useEffect(()=>{let live=true;set(null);setErr('')
    fetch(API+path).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>live&&set(j.data)).catch(()=>live&&setErr('Gagal memuat. Periksa internet lalu coba lagi.'))
    return()=>{live=false}},[path])
  return {data,err}
}
const Ayat=({a}:{a:any})=><><p className="arab" dir="rtl" lang="ar">{a.teksArab}</p><p><i>{a.teksLatin}</i></p><p>{a.teksIndonesia}</p></>

function Quran({awal=''}:{awal?:string}){
  const [pos,setPos]=useState(awal),[q,setQ]=useState(''),[mark,setMark]=useState(baca('bookmark'))
  const [s,v]=pos.split(':').map(Number)
  const {data,err}=useApi(pos?'/'+s:'')
  useEffect(()=>{if(data?.ayat&&v>1)document.getElementById('a'+v)?.scrollIntoView()},[data])
  const buka=(p:string)=>{simpan('terakhir',p);setPos(p)}
  if(err)return <p>{err}</p>
  if(!pos)return <>
    <div className="cari"><input placeholder="Cari surah" value={q} onChange={e=>setQ(e.target.value)}/>
    <p>{baca('terakhir')&&<button onClick={()=>setPos(baca('terakhir'))}>Terakhir dibaca {baca('terakhir')}</button>} {mark&&<button onClick={()=>buka(mark)}>Bookmark {mark}</button>}</p>
    <select value="" onChange={e=>buka(e.target.value)}><option value="">Pilih juz</option>{JUZ.map((p,i)=><option key={p} value={p}>Juz {i+1}</option>)}</select></div>
    {!data&&<p>Memuat...</p>}
    {Array.isArray(data)&&data.filter(x=>(x.namaLatin+x.nomor).toLowerCase().includes(q.toLowerCase())).map(x=><article key={x.nomor} onClick={()=>buka(x.nomor+':1')} tabIndex={0} onKeyDown={e=>e.key==='Enter'&&buka(x.nomor+':1')}><b>{x.nomor}. {x.namaLatin}</b><br/>{x.arti}, {x.jumlahAyat} ayat</article>)}
    <small>Sumber teks dan terjemahan: equran.id</small></>
  return <><button onClick={()=>setPos('')}>Daftar surah</button>
    {!data?.ayat?<p>Memuat...</p>:<><h2>{data.namaLatin}</h2>{data.ayat.map((a:any)=>{const p=s+':'+a.nomorAyat;return <article key={p} id={'a'+a.nomorAyat}>
      <Ayat a={a}/><button onClick={()=>{simpan('bookmark',p);setMark(p);simpan('terakhir',p)}}>{mark===p?'Ditandai':'Tandai'} {p}</button></article>})}
      {s<114&&<button onClick={()=>{buka(s+1+':1');scrollTo(0,0)}}>Surah berikutnya</button>}</>}</>
}
function Kutip({s,v,n}:{s:number,v?:number,n:string}){
  const {data,err}=useApi('/'+s)
  return <article><h3>{n}</h3>{err||!data?<p>{err||'Memuat...'}</p>:data.ayat.filter((a:any)=>!v||a.nomorAyat===v).map((a:any)=><Ayat key={a.nomorAyat} a={a}/>)}</article>
}
function Dzikir({waktu}:{waktu:string}){
  return <><p>Dzikir {waktu}</p><Kutip s={2} v={255} n="Ayat Kursi, 1 kali"/>
    {[112,113,114].map(s=><Kutip key={s} s={s} n={['Al-Ikhlas','Al-Falaq','An-Nas'][s-112]+', 3 kali'}/>)}
    <article><h3>Subhanallahi wa bihamdih, 100 kali</h3><p className="arab" dir="rtl">سُبْحَانَ اللهِ وَبِحَمْدِهِ</p><p>Mahasuci Allah dan segala puji bagi-Nya.</p></article></>
}
const DOA=[['Sebelum makan','بِسْمِ اللهِ','Bismillah'],['Sebelum tidur','بِاسْمِكَ اللّٰهُمَّ أَمُوتُ وَأَحْيَا','Bismikallahumma amuutu wa ahyaa'],['Bangun tidur','الْحَمْدُ لِلّٰهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ','Alhamdulillahil ladzii ahyaanaa ba\'da maa amaatanaa wa ilaihin nusyuur']]
const Doa=()=><>{DOA.map(d=><article key={d[0]}><h3>{d[0]}</h3><p className="arab" dir="rtl">{d[1]}</p><p><i>{d[2]}</i></p></article>)}
  <Kutip s={2} v={201} n="Kebaikan dunia dan akhirat"/><Kutip s={20} v={114} n="Tambahan ilmu"/></>
function Kiblat(){
  const s=useRows('mosque_settings','id').rows[0]
  const [pos,setPos]=useState<number[]|null>(null),[head,setHead]=useState<number|null>(null),[msg,setMsg]=useState('')
  const hp=lokasi()
  const [lat,lng]=pos??[hp?.lat??s?.latitude??-6.2383,hp?.lng??s?.longitude??106.9756]
  const arah=Qibla(new Coordinates(lat,lng))
  const [dengar]=useState(()=>(e:any)=>{const h=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?360-e.alpha:null);if(h!=null)setHead((h+(screen.orientation?.angle??0))%360)})
  useEffect(()=>()=>{removeEventListener('deviceorientationabsolute',dengar);removeEventListener('deviceorientation',dengar)},[])
  async function mulai(){
    navigator.geolocation?.getCurrentPosition(p=>setPos([p.coords.latitude,p.coords.longitude]),()=>setMsg('Lokasi ditolak, memakai lokasi mushola.'))
    const D=(window as any).DeviceOrientationEvent
    if(D?.requestPermission&&await D.requestPermission()!=='granted')return
    addEventListener('deviceorientationabsolute',dengar);addEventListener('deviceorientation',dengar)
  }
  return <div className="tengah"><h2>{arah.toFixed(1)}° dari utara</h2><button onClick={mulai}>Aktifkan lokasi dan kompas</button><p>{msg}</p>
    <div className="kompas" style={{transform:`rotate(${arah-(head??0)}deg)`}}>↑</div>
    <p>{head==null?'Kompas tidak aktif. Panah mengacu ke utara di bagian atas layar.':'Putar HP sampai panah menunjuk lurus ke atas. Jauhkan dari benda logam.'}</p></div>
}
function Kalender(){
  const [geser,setGeser]=useState(0),now=new Date(),first=new Date(now.getFullYear(),now.getMonth()+geser,1)
  const n=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
  return <><button onClick={()=>setGeser(geser-1)}>Sebelumnya</button> <button onClick={()=>setGeser(geser+1)}>Berikutnya</button>
    <h2>{first.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</h2>
    <ul>{Array.from({length:n},(_,i)=>new Date(first.getFullYear(),first.getMonth(),i+1,12)).map(d=><li key={+d} className={d.toDateString()===now.toDateString()?'on':''}><span>{d.toLocaleDateString('id-ID',{weekday:'short',day:'numeric'})}</span><b>{hijri(d,false)}</b></li>)}</ul>
    <small>Perhitungan Umm al-Qura. Awal Ramadan dan Idulfitri mengikuti keputusan pemerintah.</small></>
}
function Imsakiyah(){
  const s=useRows('mosque_settings','id').rows[0]
  return <><h2>30 hari ke depan</h2><div className="geser"><table><thead><tr>{['Tgl','Imsak','Subuh','Terbit','Zuhur','Asar','Magrib','Isya'].map(x=><th key={x}>{x}</th>)}</tr></thead>
    <tbody>{Array.from({length:30},(_,i)=>new Date(Date.now()+i*86400000)).map(d=><tr key={+d}><td>{d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</td>{times(d,s).map(([n,t])=><td key={n}>{jam(t)}</td>)}</tr>)}</tbody></table></div></>
}
export default function Ibadah(){
  const M:[string,JSX.Element][]=[['Al-Qur’an',<Quran key="q"/>],['Yasin',<Quran key="y" awal="36:1"/>],['Doa',<Doa/>],['Dzikir pagi',<Dzikir key="p" waktu="pagi"/>],['Dzikir petang',<Dzikir key="s" waktu="petang"/>],['Kiblat',<Kiblat/>],['Kalender',<Kalender/>],['Imsakiyah',<Imsakiyah/>]]
  const [i,set]=useState(0)
  const ikon=[BookOpen,Star,HandHeart,Sunrise,Sunset,Compass,Calendar,Clock]
  return <><div className="menu-ibadah">{M.map(([n],x)=>{const I=ikon[x];return <button key={n} className={x===i?'on':''} aria-pressed={x===i} onClick={()=>set(x)}><I size={24}/>{n}</button>})}</div>{M[i][1]}</>
}
