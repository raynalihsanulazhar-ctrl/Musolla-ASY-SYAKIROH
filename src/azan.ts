import {Capacitor} from '@capacitor/core'
import {LocalNotifications} from '@capacitor/local-notifications'
import {db,ready} from './lib'
import {times,jam} from './Public'
import {label} from './lokasi'

const channelId='azan-suara'
const salat=['Subuh','Zuhur','Asar','Magrib','Isya']

async function izin(){
  if((await LocalNotifications.requestPermissions()).display!=='granted')return false
  await LocalNotifications.createChannel({id:channelId,name:'Waktu salat',importance:5,visibility:1,vibration:true,sound:'azan.mp3'})
  return true
}
async function pengaturan(){
  try{
    if(ready){const r=await db.from('mosque_settings').select('*').eq('id',1).single()
      if(r.data){localStorage.setItem('jadwal',JSON.stringify(r.data));return r.data}}
  }catch{}
  try{return JSON.parse(localStorage.getItem('jadwal')||'null')??undefined}catch{return undefined}
}
let jalan=false
// Menjadwalkan notifikasi 30 hari ke depan, diperbarui setiap aplikasi dibuka
export async function pasangAzan(){
  if(!Capacitor.isNativePlatform()||jalan)return
  jalan=true
  try{
    if(!await izin())return
    const s=await pengaturan()
    const lama=await LocalNotifications.getPending()
    if(lama.notifications.length)await LocalNotifications.cancel(lama)
    const notifications=Array.from({length:30},(_,i)=>times(new Date(Date.now()+i*86400000),s)
      .filter(([n,t])=>salat.includes(n)&&+t>Date.now())
      .map(([n,t])=>({id:i*10+salat.indexOf(n)+1,channelId,title:'Waktu '+n+' telah tiba',
        body:jam(t)+' '+label()+', Musholla Asy-Syakiroh',schedule:{at:t,allowWhileIdle:true}}))).flat()
    await LocalNotifications.schedule({notifications})
  }finally{jalan=false}
}
export async function cobaAzan(){
  if(!await izin())return alert('Izin notifikasi belum diberikan. Aktifkan di pengaturan HP.')
  await LocalNotifications.schedule({notifications:[{id:9999,channelId,title:'Tes notifikasi azan',body:'Notifikasi berfungsi.',schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true}}]})
  alert('Tes akan muncul dalam 5 detik.')
}
