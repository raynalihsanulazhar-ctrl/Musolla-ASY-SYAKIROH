import {useState,FormEvent} from 'react'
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
