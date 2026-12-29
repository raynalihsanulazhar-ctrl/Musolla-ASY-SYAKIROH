// Membuat akun admin. Hanya Super Admin yang boleh memanggil.
import {createClient} from '@supabase/supabase-js'

export default async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Headers','authorization,content-type')
  if(req.method==='OPTIONS')return res.status(204).end()
  const gagal=(kode,pesan)=>res.status(kode).json({error:pesan})
  if(req.method!=='POST')return gagal(405,'Metode tidak didukung')
  const url=process.env.VITE_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
  if(!url||!key)return gagal(500,'SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel')
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})

  const token=(req.headers.authorization||'').replace(/^Bearer /,'')
  const {data:{user}}=await db.auth.getUser(token)
  if(!user)return gagal(401,'Silakan masuk ulang')
  const saya=await db.from('profiles').select('role,active').eq('id',user.id).single()
  if(saya.data?.role!=='super_admin'||!saya.data.active)return gagal(403,'Hanya Super Admin')

  const {email,password,role}=req.body||{}
  if(!email||typeof password!=='string'||password.length<8)return gagal(400,'Isi email dan password minimal 8 karakter')
  const peran=await db.from('roles').select('name').eq('name',String(role)).single()
  if(!peran.data||role==='super_admin')return gagal(400,'Peran tidak tersedia. Sudah menjalankan 006_admin_biasa.sql?')

  const baru=await db.auth.admin.createUser({email,password,email_confirm:true})
  if(baru.error)return gagal(400,baru.error.message)
  const set=await db.from('profiles').update({role}).eq('id',baru.data.user.id).select()
  if(!set.data?.length){
    await db.auth.admin.deleteUser(baru.data.user.id)
    return gagal(500,'Gagal mengatur peran, akun dibatalkan')
  }
  res.status(200).json({ok:true})
}
