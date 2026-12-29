import {createClient} from '@supabase/supabase-js'
const {VITE_SUPABASE_URL:u,SUPABASE_SERVICE_ROLE_KEY:k,ADMIN_EMAIL:email,ADMIN_PASSWORD:password}=process.env
if(!u||!k||!email||!password||password.length<12)throw new Error('Lengkapi env; password minimal 12 karakter')
const db=createClient(u,k)
const {data,error}=await db.auth.admin.createUser({email,password,email_confirm:true})
if(error)throw error
const r=await db.from('profiles').update({role:'super_admin'}).eq('id',data.user.id)
if(r.error)throw r.error
console.log('Super Admin dibuat:',email)
