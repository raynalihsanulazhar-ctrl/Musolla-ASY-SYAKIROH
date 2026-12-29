import {Capacitor} from '@capacitor/core'
import {db} from './lib'

// Di aplikasi Android, fungsi server dipanggil lewat alamat website
const SERVER=Capacitor.isNativePlatform()?'https://musolla-asy-syakiroh.vercel.app':''

export async function kirimNotif(table:'events'|'announcements',id:string){
  try{
    const {data}=await db.auth.getSession()
    const r=await fetch(SERVER+'/api/kirim-notif',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session?.access_token},body:JSON.stringify({table,id})})
    if(!r.ok)alert('Tersimpan, tetapi notifikasi gagal dikirim: '+((await r.json().catch(()=>({}))).error??r.status))
  }catch{alert('Tersimpan, tetapi notifikasi gagal dikirim: server tidak bisa dihubungi.')}
}

export async function ai(mode:'berita'|'tanya',teks:string){
  const {data}=await db.auth.getSession()
  const r=await fetch(SERVER+'/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(data.session?.access_token??'')},body:JSON.stringify({mode,teks})})
  const x=await r.json().catch(()=>({error:'Server tidak bisa dihubungi'}))
  if(!r.ok)throw new Error(x.error)
  return x
}
