import {chromium} from '../build/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
try {
    for(let i=0;i<3;i++) {
        const page=await browser.newPage();
        const start=Date.now();
        await page.goto(process.argv[2] || 'http://127.0.0.1:8092/');
        await page.waitForFunction(()=>window.term && (!document.querySelector('#login').hidden ||
            document.querySelector('#state').textContent.includes('Boot stopped')),null,{timeout:90000});
        const text=await page.evaluate(()=>{
            const b=term.buffer.active;
            return Array.from({length:b.length},(_,i)=>b.getLine(i).translateToString(true)).join('\n');
        });
        console.log('Boot',i+1,Date.now()-start,'ms',text.slice(-430));
        assert.match(text,/M3: mounted ext2 root/);
        assert.match(text,/i8042 keyboard=true mouse=true/);
        assert.doesNotMatch(text,/M179: wait timeout|M8: EHCI|yuso debug>/);
        await page.keyboard.press('Enter',{delay:120});
        await page.waitForFunction(()=>Module._qemu_wasm_events_key()>=2);
        await page.close();
    }
} finally {
    await browser.close();
}
