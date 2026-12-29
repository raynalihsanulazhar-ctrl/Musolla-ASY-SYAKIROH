// Lokasi HP dipakai otomatis. Lokasi musholla hanya cadangan kalau izin ditolak atau GPS mati.
export function lokasi():{lat:number,lng:number}|null{
  try{return JSON.parse(localStorage.getItem('lokasi')||'null')}catch{return null}
}
export const zona=()=>lokasi()?Intl.DateTimeFormat().resolvedOptions().timeZone:'Asia/Jakarta'
export function label(){
  const j=-new Date().getTimezoneOffset()/60
  return !lokasi()||j===7?'WIB':j===8?'WITA':j===9?'WIT':'waktu setempat'
}
let jalan:Promise<void>|null=null
export function ambil(){
  return jalan??=new Promise<void>((ok,gagal)=>{
    if(!navigator.geolocation)return gagal()
    navigator.geolocation.getCurrentPosition(p=>{
      try{localStorage.setItem('lokasi',JSON.stringify({lat:p.coords.latitude,lng:p.coords.longitude}));ok()}catch{gagal()}
    },gagal,{enableHighAccuracy:true,timeout:20000,maximumAge:300000})
  }).finally(()=>{jalan=null})
}
export const segarkan=()=>ambil().catch(()=>{})
export const izinkan=()=>ambil().catch(()=>alert('Lokasi tidak bisa dibaca. Nyalakan GPS, lalu izinkan lokasi di Pengaturan > Aplikasi > Asy-Syakiroh Digital > Izin.'))
