#!/usr/bin/env bun
/** bili-qr — 终端打印 B 站登录二维码并实时显示扫码状态。 */
import QRCode from "qrcode";
import { generateQrCode, waitForLogin, QR_TTL_SECONDS } from "./index";

const STATUS_TEXT: Record<string, string> = {
  waiting: "等待扫码…（用 B 站 APP 扫一扫）",
  scanned: "已扫码，请在手机上确认登录",
  expired: "二维码已失效",
  success: "登录成功",
};

async function main() {
  for (;;) {
    const qr = await generateQrCode();
    console.log(await QRCode.toString(qr.url, { type: "terminal", small: true }));
    console.log(`二维码有效期约 ${QR_TTL_SECONDS} 秒，失效自动刷新。Ctrl+C 退出。`);
    let last = "";
    const result = await waitForLogin(qr.qrcodeKey, {
      onStatus: (r) => {
        if (r.status !== last) {
          last = r.status;
          console.log(STATUS_TEXT[r.status]);
        }
      },
    });
    if (result.status === "success") {
      console.log("登录成功。cookie 在跳转 URL 的 query 里，是账号凭据，请自行保管、不要泄露：");
      console.log(result.url);
      if (result.refreshToken) console.log(`refresh_token: ${result.refreshToken}`);
      return;
    }
    console.log("重新生成二维码…\n");
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
