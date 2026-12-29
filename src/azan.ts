import {Capacitor} from '@capacitor/core'
import {LocalNotifications} from '@capacitor/local-notifications'
import {PushNotifications} from '@capacitor/push-notifications'
import {FCM} from '@capacitor-community/fcm'
import {db,ready} from './lib'
import {times,jam} from './Public'
import {label} from './lokasi'

const channelId='azan-suara'
const infoId='info-kegiatan'
const salat=['Subuh','Zuhur','Asar','Magrib','Isya']

async function izin(){
  if((await LocalNotifications.requestPermissions()).display!=='granted')return false
  await LocalNotifications.createChannel({id:channelId,name:'Waktu salat',importance:5,visibility:1,vibration:true,sound:'azan.mp3'})
  await LocalNotifications.createChannel({id:infoId,name:'Info kegiatan',importance:4,visibility:1,vibration:true})
  return true
}
async function pengaturan(){
  try{
    if(ready){const r=await db.from('mosque_settings').select('*').eq('id',1).single()
      if(r.data){localStorage.setItem('jadwal',JSON.stringify(r.data));return r.data}}
  }catch{}
  try{return JSON.parse(localStorage.getItem('jadwal')||'null')??undefined}catch{return undefined}
}
// Pengingat kegiatan: H-1 pukul 16.00 dan 1 jam sebelum mulai, bunyi notifikasi biasa
async function kegiatan(){
  let data:any[]=[]
  try{
    const r=ready?await db.from('events').select('*').eq('status','terjadwal').gte('date',new Date().toLocaleDateString('en-CA')).order('date').limit(30):null
    if(r?.data){data=r.data;localStorage.setItem('kegiatan-notif',JSON.stringify(data))}
    else data=JSON.parse(localStorage.getItem('kegiatan-notif')||'[]')
  }catch{}
  return data.flatMap((e,i)=>{
    const mulai=e.time?new Date(e.date+'T'+e.time.slice(0,5)+':00+07:00'):null
    const sore=new Date(+new Date(e.date+'T16:00:00+07:00')-86400000)
    const info=[e.title,e.time&&'pukul '+e.time.slice(0,5),e.location].filter(Boolean).join(', ')
    const n=[{id:10000+i*2,channelId:infoId,title:'Kegiatan besok',body:info,schedule:{at:sore}}]
    if(mulai)n.push({id:10001+i*2,channelId:infoId,title:'1 jam lagi: '+e.title,body:info,schedule:{at:new Date(+mulai-3600000)}})
    return n
  }).filter(x=>+x.schedule.at>Date.now())
}
// Mendaftarkan HP ke topik "info" agar menerima notifikasi realtime.
// APK lama tidak punya plugin ini, jadi dicek dulu.
let terdaftar=false
async function daftarPush(){
  if(terdaftar||!Capacitor.isPluginAvailable('PushNotifications')||!Capacitor.isPluginAvailable('FCM'))return
  try{
    await PushNotifications.removeAllListeners()
    await PushNotifications.addListener('registration',async()=>{
      try{await FCM.subscribeTo({topic:'info'});terdaftar=true}catch(e){console.warn(e)}
    })
    await PushNotifications.register()
  }catch(e){console.warn(e)}
}
let jalan=false
// Menjadwalkan notifikasi 30 hari ke depan, diperbarui setiap aplikasi dibuka
export async function pasangAzan(){
  if(!Capacitor.isNativePlatform()||jalan)return
  jalan=true
  try{
    if(!await izin())return
    await daftarPush()
    const s=await pengaturan()
    const lama=await LocalNotifications.getPending()
    if(lama.notifications.length)await LocalNotifications.cancel(lama)
    const notifications=Array.from({length:30},(_,i)=>times(new Date(Date.now()+i*86400000),s)
      .filter(([n])=>salat.includes(n))
      .filter(([,t])=>+t>Date.now())
      .map(([n,t])=>({id:i*10+salat.indexOf(n)+1,channelId,title:'Waktu '+n+' telah tiba',
        body:jam(t)+' '+label()+', Musholla Asy-Syakiroh',schedule:{at:t,allowWhileIdle:true}}))).flat()
    await LocalNotifications.schedule({notifications:[...notifications,...await kegiatan()]})
  }finally{jalan=false}
}
