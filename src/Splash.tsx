// Bumper pembuka, lalu animasi loading, lalu masuk ke aplikasi
import {useEffect,useRef,useState} from 'react'

const sudah=()=>{try{return sessionStorage.getItem('splash')==='1'}catch{return false}}

export default function Splash(){
  const [tahap,setTahap]=useState<'video'|'loading'|'pudar'|'selesai'>(()=>sudah()?'selesai':'video')
  const video=useRef<HTMLVideoElement>(null)
  const lanjut=()=>setTahap(t=>t==='video'?'loading':t)

  useEffect(()=>{
    if(tahap==='video'){
      const v=video.current!
      // Coba dengan suara. Kalau ditolak browser, putar tanpa suara.
      v.play().catch(()=>{v.muted=true;v.play().catch(lanjut)})
      // Jaga-jaga kalau video macet (sinyal lemah)
      const t=setTimeout(lanjut,13000);return()=>clearTimeout(t)
    }
    if(tahap==='loading'){
      video.current?.pause()
      try{sessionStorage.setItem('splash','1')}catch{}
      const t=setTimeout(()=>setTahap('pudar'),1800);return()=>clearTimeout(t)
    }
    if(tahap==='pudar'){const t=setTimeout(()=>setTahap('selesai'),500);return()=>clearTimeout(t)}
  },[tahap])

  if(tahap==='selesai')return null
  return <div className={'splash '+tahap} data-noedit>
    <video ref={video} src="/bumper.mp4" playsInline preload="auto" onEnded={lanjut} onError={lanjut}/>
    {tahap==='video'
      ?<button className="lewati" onClick={lanjut}>Lewati</button>
      :<div className="memuat" role="status"><div className="putar"/><div className="rel"><i/></div><span>Memuat…</span></div>}
  </div>
}
