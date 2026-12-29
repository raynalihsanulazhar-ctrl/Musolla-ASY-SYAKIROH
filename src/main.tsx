import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,NavLink} from 'react-router-dom'
import {Home as House,HeartHandshake,ClipboardList,UserRound} from 'lucide-react'
import {Home,Infaq,Layanan} from './Public'
import Admin from './Admin'
import {ready} from './lib'
import './style.css'
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
createRoot(document.getElementById('root')!).render(<BrowserRouter><main>
  {!ready&&<p className="warn">Database belum dihubungkan. Ikuti README.</p>}
  <Routes><Route path="/infaq" element={<Infaq/>}/><Route path="/layanan" element={<Layanan/>}/><Route path="/admin/*" element={<Admin/>}/><Route path="*" element={<Home/>}/></Routes>
  </main><nav>{([['/',House,'Beranda'],['/infaq',HeartHandshake,'Infaq'],['/layanan',ClipboardList,'Layanan'],['/admin',UserRound,'Pengurus']] as const).map(([to,I,t])=><NavLink key={to} to={to} end={to==='/'}><I size={22}/>{t}</NavLink>)}</nav></BrowserRouter>)
