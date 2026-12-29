import {useEffect,useState} from 'react'
import {db,ready,rp} from './lib'

export default function Kas(){
  const [bulan,set]=useState(new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}).slice(0,7))
  const [d,setD]=useState<any>(null),[err,setErr]=useState('')
  useEffect(()=>{if(!ready||!bulan)return;let aktif=true;setD(null);setErr('')
    db.rpc('kas_publik',{p_bulan:bulan}).then(r=>{if(aktif)r.error?setErr('Laporan belum bisa dimuat. Coba lagi nanti.'):setD(r.data)})
    return()=>{aktif=false}},[bulan])
  return <><h2>Laporan kas musholla</h2>
    <label>Pilih bulan<input type="month" value={bulan} onChange={e=>set(e.target.value)}/></label>
    {!d?<p role="status">{err||'Memuat...'}</p>:<>
      <article className="tengah"><p>Saldo kas saat ini</p><h2>{rp(d.saldo)}</h2></article>
      <ul><li><span>Pemasukan bulan ini</span><b>{rp(d.masuk)}</b></li><li><span>Pengeluaran bulan ini</span><b>{rp(d.keluar)}</b></li></ul>
      <h3>Saldo per dana</h3><ul>{d.dana.map((x:any)=><li key={x.fund}><span>Dana {x.fund}</span><b>{rp(x.saldo)}</b></li>)}</ul>
      <h3>Rincian</h3>{!d.transaksi.length&&<p>Belum ada transaksi di bulan ini.</p>}
      {d.transaksi.map((t:any,i:number)=><article key={i}><b>{t.direction==='masuk'?'+':'−'} {rp(t.amount)}</b><p>{new Date(t.date).toLocaleDateString('id-ID',{dateStyle:'long'})}, dana {t.fund}<br/>{t.description}</p></article>)}
    </>}</>
}
