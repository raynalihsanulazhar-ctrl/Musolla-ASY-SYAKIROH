// Fitur AI (Gemini): bantu tulis berita untuk pengurus, dan tanya jawab Islam untuk jamaah.
import {createClient} from '@supabase/supabase-js'

const TANYA=`Anda asisten tanya jawab agama Islam untuk jamaah Musolla Asy-Syakiroh di Indonesia.
Jawab dalam bahasa Indonesia yang santun, ringkas, dan mudah dipahami, tanpa format markdown.
Hanya jawab hal yang berkaitan dengan Islam. Untuk hal lain, tolak dengan sopan.
Jangan mengarang ayat atau hadis. Sebut sumber hanya jika Anda yakin, jika tidak katakan belum yakin.
Jika ulama berbeda pendapat, jelaskan secara adil tanpa merendahkan pihak mana pun.
Anda bukan mufti. Untuk masalah hukum pribadi (talak, waris, dan sejenisnya), arahkan bertanya langsung kepada ustadz.`
const BERITA=`Anda membantu pengurus musolla menulis pengumuman dalam bahasa Indonesia yang santun dan jelas.
Pakai hanya fakta dari catatan pengurus. Jangan menambah tanggal, jam, nama, tempat, atau angka yang tidak disebut.
Balas JSON: {"judul":"maksimal 80 karakter","isi":"2 sampai 4 paragraf pendek tanpa markdown"}`

// Pembatas sederhana agar kuota gratis tidak cepat habis
const hit=new Map()
function kebanyakan(ip){
  const now=Date.now(),a=(hit.get(ip)||[]).filter(t=>now-t<60000);a.push(now);hit.set(ip,a)
  return a.length>6
}

export default async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Headers','authorization,content-type')
  if(req.method==='OPTIONS')return res.status(204).end()
  const gagal=(kode,pesan)=>res.status(kode).json({error:pesan})
  if(req.method!=='POST')return gagal(405,'Metode tidak didukung')
  const key=process.env.GEMINI_API_KEY
  if(!key)return gagal(500,'GEMINI_API_KEY belum diisi di Vercel')

  const {mode,teks}=req.body||{}
  const berita=mode==='berita'
  if(typeof teks!=='string'||!teks.trim()||teks.length>(berita?2000:500))return gagal(400,'Tulisan kosong atau terlalu panjang')

  if(berita){
    const url=process.env.VITE_SUPABASE_URL,sk=process.env.SUPABASE_SERVICE_ROLE_KEY
    if(!url||!sk)return gagal(500,'SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel')
    const db=createClient(url,sk,{auth:{persistSession:false,autoRefreshToken:false}})
    const {data:{user}}=await db.auth.getUser((req.headers.authorization||'').replace(/^Bearer /,''))
    if(!user)return gagal(401,'Silakan masuk ulang')
    const saya=(await db.from('profiles').select('role,active').eq('id',user.id).single()).data
    if(!saya?.active||!saya.role)return gagal(403,'Tidak ada izin')
    if(saya.role!=='super_admin'){
      const izin=await db.from('role_permissions').select('permission').eq('role',saya.role).eq('permission','content.write')
      if(!izin.data?.length)return gagal(403,'Tidak ada izin')
    }
  }else if(kebanyakan(String(req.headers['x-forwarded-for']||'').split(',')[0]))return gagal(429,'Terlalu banyak pertanyaan. Coba lagi sebentar.')

  const model=process.env.GEMINI_MODEL||'gemini-3.5-flash-lite'
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:berita?BERITA:TANYA}]},contents:[{role:'user',parts:[{text:teks}]}],
      ...(berita&&{generationConfig:{responseMimeType:'application/json'}})})})
  if(!r.ok)return gagal(502,r.status===429?'Kuota AI gratis sedang habis. Coba lagi nanti.':'Layanan AI bermasalah ('+r.status+')')
  const d=await r.json()
  const hasil=(d.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('')
  if(!hasil)return gagal(502,'AI tidak memberi jawaban. Ubah kalimatnya.')
  if(!berita)return res.status(200).json({jawab:hasil})
  try{const {judul,isi}=JSON.parse(hasil);res.status(200).json({judul:String(judul),isi:String(isi)})}
  catch{gagal(502,'Hasil AI tidak terbaca. Coba lagi.')}
}
