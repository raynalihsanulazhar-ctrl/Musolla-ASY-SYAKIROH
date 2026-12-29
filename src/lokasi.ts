// Pilihan "ikuti lokasi saya". Bawaannya lokasi musholla.
export function lokasi():{lat:number,lng:number}|null{
  try{return JSON.parse(localStorage.getItem('lokasi')||'null')}catch{return null}
}
export const zona=()=>lokasi()?Intl.DateTimeFormat().resolvedOptions().timeZone:'Asia/Jakarta'
export function label(){
  const j=-new Date().getTimezoneOffset()/60
  return !lokasi()||j===7?'WIB':j===8?'WITA':j===9?'WIT':'waktu setempat'
}
export function ambil(){
  return new Promise<void>((ok,gagal)=>{
    if(!navigator.geolocation)return gagal()
    navigator.geolocation.getCurrentPosition(p=>{
      try{localStorage.setItem('lokasi',JSON.stringify({lat:p.coords.latitude,lng:p.coords.longitude}));ok()}catch{gagal()}
    },gagal,{timeout:15000,maximumAge:600000})
  })
}
export const segarkan=()=>lokasi()?ambil().catch(()=>{}):Promise.resolve()
export async function ganti(){
  if(lokasi())localStorage.removeItem('lokasi')
  else try{await ambil()}catch{return alert('Lokasi tidak bisa dibaca. Nyalakan GPS dan izinkan akses lokasi.')}
  location.reload()
}
