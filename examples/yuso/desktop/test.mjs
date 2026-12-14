import { chromium } from '../build/node_modules/playwright/index.mjs';
const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
const page = await browser.newPage();
page.on("response", r => { if (!r.ok()) console.log(r.status(), r.url()); });
page.on('pageerror',console.error);
page.on('console',m=>console.log(m.text().slice(0,200)));
const start = Date.now();
try {
    await page.goto(process.argv[2] || 'http://127.0.0.1:8092/');
    const canvas = page.locator('#screen');
    for(let i=0;i<150;i++){
        await page.waitForTimeout(3000);
        const info = await page.evaluate(()=>{
            const b=term.buffer.active;
            const c=document.querySelector('#screen');
            const data=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
            const colors=[0xff8f57d9,0xffd13f5b,0xff4dd2ff,0xffb6d03f];
            return [document.querySelector('#state').textContent, b.getLine(b.baseY+b.cursorY-1)?.translateToString(true),
                colors.map(color=>data.reduce((count,v)=>count+(v===color),0))];
        });
        console.log(Date.now()-start, info);
        if(i%3===0) console.log(await page.evaluate(()=>[Module._qemu_wasm_events_key?.(),Module._qemu_wasm_frame_count?.(),term.buffer.active.getLine(term.buffer.active.baseY+term.buffer.active.cursorY)?.translateToString(true)]));
        await page.screenshot({path:'build/public.png'});
        if(info[2].every(n=>n>400)) break;
        if(info[0].startsWith('Local session') && !globalThis.sent){
            await canvas.focus();
            await page.keyboard.press('Enter',{delay:120});
            globalThis.sent=true;
        }
        if(info[1]?.includes("desktop: exited")) throw Error("Session exited");
        if(i===149) throw Error('Desktop missing');
    }
} finally {
    console.log(await page.evaluate(()=>{if(!window.term)return document.body.innerText;const b=term.buffer.active;return Array.from({length:Math.min(b.length,30)},(_,i)=>b.getLine(b.length-1-i).translateToString(true)).reverse().join('\n')}));
    await browser.close();
}
