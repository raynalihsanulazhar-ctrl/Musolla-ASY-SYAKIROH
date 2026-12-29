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
