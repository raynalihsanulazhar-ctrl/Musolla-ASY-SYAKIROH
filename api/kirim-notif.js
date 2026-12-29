// Mengirim notifikasi realtime ke semua HP saat ada kegiatan atau pengumuman baru.
import {createClient} from '@supabase/supabase-js'
import {createSign} from 'crypto'

const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url')

async function tokenGoogle(sa){
  const now=Math.floor(Date.now()/1000)
  const isi=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:sa.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})
  const jwt=isi+'.'+createSign('RSA-SHA256').update(isi).sign(sa.private_key,'base64url')
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt})})
  return (await r.json()).access_token
}

export default async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Headers','authorization,content-type')
  if(req.method==='OPTIONS')return res.status(204).end()
  const gagal=(kode,pesan)=>res.status(kode).json({error:pesan})
  if(req.method!=='POST')return gagal(405,'Metode tidak didukung')
  const url=process.env.VITE_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,akun=process.env.FIREBASE_SERVICE_ACCOUNT
  if(!url||!key||!akun)return gagal(500,'Variabel server belum lengkap di Vercel')
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})

  const token=(req.headers.authorization||'').replace(/^Bearer /,'')
  const {data:{user}}=await db.auth.getUser(token)
  if(!user)return gagal(401,'Silakan masuk ulang')
  const saya=(await db.from('profiles').select('role,active').eq('id',user.id).single()).data
  if(!saya?.active||!saya.role)return gagal(403,'Tidak ada izin')
  if(saya.role!=='super_admin'){
    const izin=await db.from('role_permissions').select('permission').eq('role',saya.role).eq('permission','content.write')
    if(!izin.data?.length)return gagal(403,'Tidak ada izin')
  }

  // Isi notifikasi diambil dari database, bukan dari kiriman browser
  const {table,id}=req.body||{}
  if(table!=='events'&&table!=='announcements')return gagal(400,'Data tidak dikenal')
  const x=(await db.from(table).select('*').eq('id',String(id)).single()).data
  if(!x)return gagal(404,'Data tidak ditemukan')
  const title=(table==='events'?'Kegiatan baru: ':'Pengumuman: ')+x.title
  const body=String(table==='events'?[x.date.split('-').reverse().join('/'),x.time?.slice(0,5),x.location].filter(Boolean).join(', '):x.body).slice(0,200)

  let sa
  try{sa=JSON.parse(akun)}catch{return gagal(500,'FIREBASE_SERVICE_ACCOUNT bukan JSON yang utuh')}
  const akses=await tokenGoogle(sa)
  if(!akses)return gagal(500,'Kunci Firebase ditolak')
  const r=await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,{method:'POST',
    headers:{Authorization:'Bearer '+akses,'Content-Type':'application/json'},
    body:JSON.stringify({message:{topic:'info',notification:{title,body},android:{priority:'HIGH',notification:{channel_id:'info-kegiatan'}}}})})
  if(!r.ok)return gagal(502,'Firebase menolak: '+(await r.text()).slice(0,200))
  res.status(200).json({ok:true})
}
