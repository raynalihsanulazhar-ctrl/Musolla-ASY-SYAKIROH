import {existsSync,readFileSync,writeFileSync} from 'fs'
const f='android/app/src/main/AndroidManifest.xml'
if(existsSync(f)){const x=readFileSync(f,'utf8')
if(!x.includes('ACCESS_FINE_LOCATION'))writeFileSync(f,x.replace('<application','<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>\n<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>\n<application'))}
