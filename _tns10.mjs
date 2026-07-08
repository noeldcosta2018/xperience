import { chromium } from "playwright";
const OUT = "C:/Users/noel_/AppData/Local/Temp/claude/xpertes-shots";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { try { localStorage.setItem('xp-theme','tns'); } catch(e){} });
const p = await ctx.newPage();
const errs=[]; p.on("pageerror",e=>errs.push(e.message));
await p.goto("http://localhost:3000/login",{waitUntil:"networkidle"}); await p.waitForTimeout(1500);
// measure key elements vs spec
const m = await p.evaluate(()=>{
  const q=(s)=>document.querySelector(s);
  const h1=q('.xp-login-tns h1'); const btn=q('.xp-login-tns button');
  const split=q('.xp-login-tns aside');
  const cs=(el,p)=>el?getComputedStyle(el)[p]:null;
  return {
    h1_fontSize: cs(h1,'fontSize'), h1_weight: cs(h1,'fontWeight'), h1_lines: h1?Math.round(h1.getBoundingClientRect().height/(parseFloat(cs(h1,'lineHeight')))):0,
    btn_w: btn?Math.round(btn.getBoundingClientRect().width):0, btn_h: btn?Math.round(btn.getBoundingClientRect().height):0,
    leftPanelPct: split?Math.round(split.getBoundingClientRect().width/window.innerWidth*100):0,
  };
});
await p.screenshot({ path: `${OUT}/tns-login-px.png` });
console.log(JSON.stringify(m), "errors:", errs.length?errs.slice(0,3):"none");
await b.close();
