import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'fs'
// konfigurasi Firebase untuk notifikasi realtime
if(existsSync('android/app'))copyFileSync('google-services.json','android/app/google-services.json')
// suara azan untuk notifikasi
if(existsSync('android/app/src/main')){
  mkdirSync('android/app/src/main/res/raw',{recursive:true})
  copyFileSync('sound/azan.mp3','android/app/src/main/res/raw/azan.mp3')
}
const f='android/app/src/main/AndroidManifest.xml'
if(existsSync(f)){
  let x=readFileSync(f,'utf8')
  for(const [n,extra] of [['ACCESS_COARSE_LOCATION'],['ACCESS_FINE_LOCATION'],['POST_NOTIFICATIONS'],['USE_EXACT_ALARM'],['SCHEDULE_EXACT_ALARM',' android:maxSdkVersion="32"']])
    if(!x.includes('permission.'+n+'"'))x=x.replace('<application',`<uses-permission android:name="android.permission.${n}"${extra??''}/>\n<application`)
  writeFileSync(f,x)
}
