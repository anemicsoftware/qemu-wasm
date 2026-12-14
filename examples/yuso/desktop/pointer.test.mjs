import assert from 'node:assert/strict';
import {hostPointer} from './desktop.js';

const queue = [];
globalThis.requestAnimationFrame = f => queue.push(f);
globalThis.window = new EventTarget();
const events = [];
const display = {};
const canvas = {
    width: 1280, height: 800, focus() {}, setPointerCapture() {},
    getBoundingClientRect: () => ({left: 10, top: 20, width: 800, height: 400}),
};
let ready = false;
hostPointer(canvas, display, () => ready, () => events.push('login'));
display.bindHostPointer((x,y) => events.push([x,y]), (b,down) => events.push({b,down}));
const point = (x,y) => ({clientX: 90+x/2, clientY: 20+y/2, button: 0});
canvas.onpointerdown(point(640,438));
assert.deepEqual(events.splice(0), ['login']);
ready = true;
for (let i=0; i<=730; i++) canvas.onpointermove(point(i,749));
assert.equal(queue.length,1);
queue.shift()();
canvas.onpointerdown(point(610,749));
canvas.onpointerup();
assert.deepEqual(events.splice(0), [[730,749],[-120,0],{b:0,down:true},{b:0,down:false}]);
canvas.onpointerdown(point(-50,100));
assert.equal(events.length,0);
canvas.onpointerdown(point(600,749));
window.dispatchEvent(new Event('blur'));
assert.deepEqual(events, [[-10,0],{b:0,down:true},{b:0,down:false}]);
