import {createClient} from '@supabase/supabase-js'
import {useEffect,useState} from 'react'
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY
export const ready=!!(url&&key)
export const db=createClient(url||'http://localhost',key||'none')
export const rp=(n:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n)
export function useRows(table:string,order='created_at'){
  const [rows,set]=useState<any[]>([]),[err,setErr]=useState(''),[n,setN]=useState(0)
  useEffect(()=>{if(ready)db.from(table).select('*').order(order,{ascending:false}).limit(1000)
    .then(r=>{set(r.data??[]);setErr(r.error?.message??'')})},[table,order,n])
  return {rows,err,reload:()=>setN(x=>x+1)}
}

// Nama bulan ditulis sendiri karena sebagian HP tidak punya nama bulan Hijriah
const BULAN=['Muharam','Safar','Rabiulawal','Rabiulakhir','Jumadilawal','Jumadilakhir','Rajab','Syakban','Ramadan','Syawal','Zulkaidah','Zulhijah']
export function hijri(d:Date,tahun=true){
  const p=new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Jakarta'}).formatToParts(d)
  const x=(t:string)=>p.find(v=>v.type===t)?.value??''
  return x('day')+' '+BULAN[parseInt(x('month'))-1]+(tahun?' '+parseInt(x('year'))+' H':'')
}
