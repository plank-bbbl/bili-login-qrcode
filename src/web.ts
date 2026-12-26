/** 网页演示：Bun 服务，显示登录二维码、倒计时、扫码状态，失效自动刷新。 */
import QRCode from "qrcode";
import { generateQrCode, pollQrCode, QR_TTL_SECONDS } from "./index";

const port = Number(process.env.PORT ?? 3000);

const PAGE = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>B站生成登录二维码</title>
<style>
body{font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:12px;padding:32px 16px;margin:0;background:#f6f7f8;color:#18191c}
h1{font-size:20px;margin:0}.card{background:#fff;border-radius:12px;padding:24px;display:flex;flex-direction:column;align-items:center;gap:12px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
img{width:240px;height:240px}#status{font-size:15px}#count{color:#9499a0;font-size:13px}
button{background:#fb7299;color:#fff;border:0;border-radius:8px;padding:8px 20px;font-size:15px;cursor:pointer}
small{color:#9499a0;max-width:320px;text-align:center}
</style></head><body>
<h1>B站生成登录二维码</h1>
<div class="card">
<img id="qr" alt="登录二维码">
<div id="status">生成中…</div>
<div id="count"></div>
<button id="refresh">刷新二维码</button>
</div>
<small>用 B 站 APP 扫一扫登录。非官方演示，仅供学习；登录 cookie 自行保管，不要泄露。</small>
<script>
const TEXT={waiting:"等待扫码…",scanned:"已扫码，请在手机上确认",expired:"二维码已失效，正在刷新…",success:"登录成功"};
let key="",timer=null,countTimer=null,left=0;
async function refresh(){
  clearInterval(timer);clearInterval(countTimer);
  const r=await (await fetch("/api/qrcode")).json();
  key=r.qrcodeKey;document.getElementById("qr").src=r.image;
  document.getElementById("status").textContent=TEXT.waiting;
  left=r.ttl;tick();countTimer=setInterval(tick,1000);
  timer=setInterval(poll,2000);
}
function tick(){document.getElementById("count").textContent=left>0?left+" 秒后失效":"";left--;}
async function poll(){
  const r=await (await fetch("/api/poll?key="+encodeURIComponent(key))).json();
  document.getElementById("status").textContent=TEXT[r.status]||r.message;
  if(r.status==="expired"){clearInterval(timer);refresh();}
  if(r.status==="success"){clearInterval(timer);clearInterval(countTimer);document.getElementById("count").textContent="cookie 在服务端返回的跳转 URL 里，请自行保管";}
}
document.getElementById("refresh").onclick=refresh;
refresh();
</script></body></html>`;

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/") return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    if (url.pathname === "/api/qrcode") {
      const qr = await generateQrCode();
      const image = await QRCode.toDataURL(qr.url, { width: 480, margin: 1 });
      return Response.json({ qrcodeKey: qr.qrcodeKey, image, ttl: QR_TTL_SECONDS });
    }
    if (url.pathname === "/api/poll") {
      const key = url.searchParams.get("key") ?? "";
      const result = await pollQrCode(key);
      // 演示页不回传 cookie 相关字段，避免凭据进浏览器日志
      return Response.json({ status: result.status, code: result.code, message: result.message });
    }
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`网页演示: http://localhost:${port}`);
