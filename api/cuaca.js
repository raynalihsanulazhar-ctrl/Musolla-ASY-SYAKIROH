// Cuaca BMKG untuk desa yang titik tengahnya paling dekat dengan lokasi HP
import desa from './_desa.js'
const daftar=desa.split(';').map(x=>x.split(','))

export default async function handler(req,res){
  const lat=Number(req.query.lat),lng=Number(req.query.lng)
  if(!(lat>=-11.5&&lat<=6.5&&lng>=94.5&&lng<=141.5))return res.status(404).json({error:'di luar Indonesia'})
  const k=Math.cos(lat*Math.PI/180)
  let kode,min=Infinity
  for(const [c,a,b] of daftar){const d=(a-lat)**2+((b-lng)*k)**2;if(d<min){min=d;kode=c}}
  try{
    const r=await fetch('https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4='+kode,{signal:AbortSignal.timeout(8000)})
    if(!r.ok)throw 0
    const j=await r.json()
    // ambil jam prakiraan yang paling dekat dengan sekarang
    const semua=j.data[0].cuaca.flat().map(x=>({...x,w:Date.parse(x.datetime.replace(' ','T').replace(/Z?$/,'Z'))}))
    const x=semua.sort((p,q)=>Math.abs(p.w-Date.now())-Math.abs(q.w-Date.now()))[0]
    if(!x||Math.abs(x.w-Date.now())>3*3600000||!Number.isFinite(x.t))throw 0
    res.setHeader('Cache-Control','s-maxage=900')
    res.json({suhu:x.t,cuaca:x.weather_desc,desa:j.lokasi?.desa})
  }catch{res.status(502).json({error:'BMKG tidak tersedia'})}
}
