import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,NavLink} from 'react-router-dom'
import {Home as House,HeartHandshake,ClipboardList,UserRound,BookOpen,Calendar} from 'lucide-react'
import {Home,Infaq,Layanan} from './Public'
import Ibadah from './Ibadah'
import Kegiatan from './Kegiatan'
import Admin from './Admin'
import Kas from './Kas'
import Tanya,{TombolTanya} from './Tanya'
import {ready} from './lib'
import './style.css'
import {segarkan} from './lokasi'
import {muat,TombolEdit} from './tampilan'
import {pasangAzan} from './azan'
import Splash from './Splash'
segarkan().then(pasangAzan)
muat()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)segarkan().then(pasangAzan)})
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
createRoot(document.getElementById('root')!).render(<BrowserRouter><main>
  {!ready&&<p className="warn">Database belum dihubungkan. Ikuti README.</p>}
  <Routes><Route path="/ibadah" element={<Ibadah/>}/><Route path="/kegiatan" element={<Kegiatan/>}/><Route path="/kas" element={<Kas/>}/><Route path="/tanya" element={<Tanya/>}/><Route path="/infaq" element={<Infaq/>}/><Route path="/layanan" element={<Layanan/>}/><Route path="/admin/*" element={<Admin/>}/><Route path="*" element={<Home/>}/></Routes>
  </main><nav>{([['/',House,'Beranda'],['/ibadah',BookOpen,'Ibadah'],['/kegiatan',Calendar,'Kegiatan'],['/infaq',HeartHandshake,'Infaq'],['/layanan',ClipboardList,'Layanan'],['/admin',UserRound,'Pengurus']] as const).map(([to,I,t])=><NavLink key={to} to={to} end={to==='/'}><I size={22}/>{t}</NavLink>)}</nav><TombolEdit/><TombolTanya/><Splash/></BrowserRouter>)
