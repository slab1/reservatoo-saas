import { chromium } from 'playwright';
const EXEC='C:\\Users\\slabl\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe';
console.log('launch');
const b=await chromium.launch({executablePath:EXEC, headless:true, args:['--no-sandbox']});
console.log('launched');
const p=await b.newPage();
console.log('newPage');
try{
  console.log('goto 127.0.0.1:8080');
  const resp=await p.goto('http://127.0.0.1:8080/', {waitUntil:'commit', timeout:10000});
  console.log('resp',resp?.status());
  await p.waitForTimeout(2000);
  console.log('content', (await p.content()).slice(0,500));
}catch(e){ console.error(e.message); console.log(e.stack);}
try{
  console.log('goto localhost');
  const resp2=await p.goto('http://localhost:8080/', {waitUntil:'commit', timeout:10000});
  console.log('resp2',resp2?.status());
}catch(e){ console.error('localhost fail',e.message);}
await b.close();
console.log('done');
