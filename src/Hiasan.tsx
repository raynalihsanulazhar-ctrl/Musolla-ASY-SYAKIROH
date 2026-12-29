// Hiasan header Beranda: bingkai kubah, lentera, pemisah, dan siluet masjid

const Lentera=({sisi}:{sisi:string})=><svg className={'lentera '+sisi} viewBox="0 0 40 104" aria-hidden="true">
  <path d="M20 0V24" stroke="#f2c95c" strokeWidth="2" strokeDasharray="4 2"/>
  <path d="M20 22C23 30 33 32 34 42H6C7 32 17 30 20 22Z" fill="#d9a63a"/>
  <path d="M8 42H32L35 56L30 80H10L5 56Z" fill="#ffdf85" stroke="#b9831f" strokeWidth="2.5"/>
  <path d="M14 76V58Q14 50 20 46Q26 50 26 58V76Z" fill="#fff6cf"/>
  <path d="M20 42V80M5 56H35" stroke="#b9831f" strokeWidth="1.5"/>
  <path d="M9 80H31L27 87H13ZM16 87H24L20 100Z" fill="#d9a63a"/>
</svg>

const LENGKUNG='M2 282V92C2 68 26 72 40 60C54 48 52 34 74 30C112 24 160 30 200 2C240 30 288 24 326 30C348 34 346 48 360 60C374 72 398 68 398 92V282Q398 298 380 298H20Q2 298 2 282Z'

export const Kubah=()=><div className="kubah">
  <svg className="bingkai" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="isi-kubah" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d6040"/><stop offset="1" stopColor="#04301f" stopOpacity="0"/></linearGradient></defs>
    <path d={LENGKUNG} fill="url(#isi-kubah)"/>
    <path d={LENGKUNG} fill="none" stroke="var(--gold)" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
    <path d={LENGKUNG} fill="none" stroke="var(--gold)" strokeOpacity=".45" strokeWidth="1" vectorEffect="non-scaling-stroke" transform="translate(10 9) scale(.95 .97)"/>
  </svg>
  <Lentera sisi="kiri"/><Lentera sisi="kanan"/>
  <p className="bismillah" lang="ar" dir="rtl" data-noedit>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
  <div className="merek"><img src="/logo-ikon.png" alt="Lambang DKM Asy-Syakiroh"/>
    <h1><span>Musholla Asy-Syakiroh</span><b>Villa Indah Pulo Timaha</b></h1></div>
  <svg className="pemisah" viewBox="0 0 300 22" aria-hidden="true" fill="none" stroke="var(--gold)" strokeWidth="1.5">
    <path d="M0 16H122M178 16H300"/><path d="M126 16C132 6 142 12 150 2C158 12 168 6 174 16Z" fill="var(--gold)"/>
  </svg>
  <p className="alamat">RT 10/11 RW 021, Bekasi</p>
</div>

export const Siluet=()=><svg className="siluet" viewBox="0 0 400 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M0 60V46Q14 30 28 46V38H32V20L35 12L38 20V38H42V46Q58 24 74 46H82V30L86 20L90 30V46Q108 26 126 46H140V16H143L146 4L149 16H152V46H166C160 30 186 26 198 12V6H202V12C214 26 240 30 234 46H248V16H251L254 4L257 16H260V46H274Q292 26 310 46V30L314 20L318 30V46H326Q342 24 358 46V38H362V20L365 12L368 20V38H372V46Q386 30 400 46V60Z"/>
</svg>
