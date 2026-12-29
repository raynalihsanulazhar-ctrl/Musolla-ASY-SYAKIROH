import {useState,FormEvent} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {ai} from './server'

export default function Tanya(){
  const [q,setQ]=useState(''),[sibuk,setSibuk]=useState(false)
  const [obrolan,set]=useState<{tanya:string,jawab:string}[]>([])
  async function kirim(e:FormEvent){
    e.preventDefault();const tanya=q.trim();if(!tanya)return
    setSibuk(true)
    let jawab
    try{jawab=(await ai('tanya',tanya)).jawab;setQ('')}catch(x:any){jawab='Gagal: '+x.message}
    set(o=>[{tanya,jawab},...o]);setSibuk(false)
  }
  return <><h2>Tanya seputar Islam</h2>
    <p className="warn">Jawaban dibuat oleh AI dan bisa keliru. Bukan fatwa, pastikan kembali kepada ustadz. Jangan tulis data pribadi.</p>
    <form onSubmit={kirim}><textarea value={q} onChange={e=>setQ(e.target.value)} maxLength={500} rows={3} placeholder="Contoh: Bagaimana tata cara salat jamak?" aria-label="Pertanyaan" required/>
      <button disabled={sibuk}>{sibuk?'Menjawab...':'Tanyakan'}</button></form>
    {obrolan.map((o,i)=><article key={obrolan.length-i}><h3>{o.tanya}</h3><p style={{whiteSpace:'pre-wrap'}}>{o.jawab}</p></article>)}</>
}

// Tombol mengambang: balon obrolan berisi bulan sabit dan bintang
export function TombolTanya(){
  const {pathname}=useLocation()
  if(pathname==='/tanya'||pathname.startsWith('/admin'))return null
  return <Link to="/tanya" className="apung" aria-label="Tanya seputar Islam">
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill="#063a25" d="M32 7C17 7 6 17 6 30c0 6 2.500 11 6.500 15L10 57l13-5c3 1 6 1.500 9 1.500 15 0 26-10 26-23.500S47 7 32 7Z"/>
      <path fill="#f2c95c" d="M33 16a14.500 14.500 0 1 0 11 23 12 12 0 0 1-11-23Z"/>
      <path fill="#fff" d="m43 19 2.200 5.300 5.800.500-4.400 3.800 1.300 5.700-4.900-3-4.900 3 1.300-5.700-4.400-3.800 5.800-.5Z"/>
    </svg><span>Tanya Islam</span></Link>
}
