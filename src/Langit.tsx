// Langit di kotak hitung mundur: posisi matahari/bulan mengikuti jadwal, warna mengikuti waktu dan cuaca
import {useEffect,useState} from 'react'

type Cuaca={kode:number,suhu:number,terasa?:number,teks?:string,desa?:string,jam:number}
const MENIT=60000,HARI=86400000

// Model cuaca sering melaporkan gerimis tipis padahal langit terang. Hujan hanya ditampilkan
// kalau curahnya minimal 0,2 mm per 15 menit, selain itu dinilai dari tutupan awan.
const kodeNyata=(kode:number,hujan:number,awan:number)=>
  kode<51||hujan>=0.2?kode:awan>=85?3:awan>=55?2:awan>=25?1:0

// Kode cuaca WMO dari Open-Meteo
const jenisCuaca=(k:number):[string,string]=>
  k>=95?['badai','Hujan petir']:k>=80?['hujan','Hujan']:k>=71&&k<=77?['mendung','Bersalju']:k>=61?['hujan','Hujan']:k>=51?['hujan','Gerimis']:
  k>=45?['kabut','Berkabut']:k===3?['mendung','Mendung']:k===2?['berawan','Berawan']:['cerah',k===1?'Cerah berawan':'Cerah']

function useCuaca(lat:number,lng:number){
  const [c,set]=useState<Cuaca|null>(null)
  useEffect(()=>{
    const kunci='cuaca3:'+lat.toFixed(2)+','+lng.toFixed(2)
    let aktif=true;set(null)
    async function ambil(){
      try{
        const lama:Cuaca|null=JSON.parse(localStorage.getItem(kunci)||'null')
        if(lama&&Date.now()-lama.jam<3600000)set(lama)
      }catch{}
      // Utamakan BMKG. Kalau gagal atau di luar Indonesia, pakai Open-Meteo.
      try{
        const r=await fetch(`/api/cuaca?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`)
        if(!r.ok)throw 0
        const x=await r.json(),s=String(x.cuaca).toLowerCase()
        const kode=s.includes('petir')?95:s.includes('hujan')?61:/kabut|asap/.test(s)?45:s.includes('tebal')?3:s==='berawan'?2:s.includes('berawan')?1:0
        const baru={kode,suhu:Math.round(x.suhu),teks:x.cuaca,desa:x.desa,jam:Date.now()}
        if(!aktif)return
        set(baru);try{localStorage.setItem(kunci,JSON.stringify(baru))}catch{}
        return
      }catch{}
      try{
        const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}&current=temperature_2m,apparent_temperature,weather_code,precipitation,cloud_cover`)
        const x=(await r.json()).current
        const baru={kode:kodeNyata(x.weather_code,x.precipitation??0,x.cloud_cover??0),suhu:Math.round(x.temperature_2m),terasa:Math.round(x.apparent_temperature),jam:Date.now()}
        if(!aktif||!Number.isFinite(baru.kode))return
        set(baru);try{localStorage.setItem(kunci,JSON.stringify(baru))}catch{}
      }catch{}
    }
    ambil();const t=setInterval(ambil,15*MENIT);return()=>{aktif=false;clearInterval(t)}
  },[lat,lng])
  return c
}

export default function Langit({now,jadwal,lat,lng}:{now:Date,jadwal:[string,Date][],lat:number,lng:number}){
  const cuaca=useCuaca(lat,lng)
  const w=(n:string)=>+jadwal.find(x=>x[0]===n)![1]
  const t=+now,subuh=w('Subuh'),terbit=w('Terbit'),zuhur=w('Zuhur'),asar=w('Asar'),magrib=w('Magrib'),isya=w('Isya')
  const siang=t>=terbit&&t<magrib
  // 0 = baru terbit (kiri), 1 = tenggelam (kanan)
  const p=siang?(t-terbit)/(magrib-terbit):t>=magrib?(t-magrib)/(terbit+HARI-magrib):(t-magrib+HARI)/(terbit-magrib+HARI)
  const fase=t<subuh?'malam':t<terbit+30*MENIT?'fajar':t<zuhur-90*MENIT?'pagi':t<asar?'siang':t<magrib-30*MENIT?'sore':t<isya?'senja':'malam'
  const [jenis,nama]=cuaca?jenisCuaca(cuaca.kode):['cerah','']
  const awan=jenis==='cerah'?2:jenis==='berawan'?4:6
  return <div className={`langit ${fase} ${jenis}`} data-noedit aria-hidden="true">
    {!siang&&<div className="bintang">{Array.from({length:22},(_,i)=><i key={i} style={{left:(i*47+7)%97+'%',top:(i*29+5)%62+'%',animationDelay:(i%7)*.4+'s'}}/>)}</div>}
    <svg className="lintasan" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 90C10 -10 90 -10 90 90"/></svg>
    {/* titik di kurva yang sama dengan garis lintasan */}
    <div className={siang?'matahari':'bulan'} style={{left:10+80*p*p*(3-2*p)+'%',top:90-300*p*(1-p)+'%'}}/>
    {Array.from({length:awan},(_,i)=><b className="awan" key={i} style={{top:8+(i*23)%55+'%',animationDelay:-i*9+'s',animationDuration:34+(i%3)*12+'s',scale:String(.7+(i%3)*.25)}}/>)}
    {(jenis==='hujan'||jenis==='badai')&&<div className="hujan-turun">{Array.from({length:36},(_,i)=><i key={i} style={{left:(i*37)%101+'%',animationDelay:-(i%9)*.13+'s'}}/>)}</div>}
    {jenis==='badai'&&<div className="kilat"/>}
    {cuaca&&<span className="info-cuaca">{cuaca.teks||nama} · {cuaca.suhu}°C{Number.isFinite(cuaca.terasa)&&`, terasa ${cuaca.terasa}°`}{cuaca.desa?` · ${cuaca.desa} (BMKG)`:' (Open-Meteo)'}</span>}
  </div>
}
