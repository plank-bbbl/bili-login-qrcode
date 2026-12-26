<div align="center">

# 📱 bili-login-qrcode

**B站生成登录二维码**

利用 B 站 passport 接口生成扫码登录二维码并轮询状态 · 库 / CLI / 网页演示

[![License: MIT](https://img.shields.io/github/license/plank-bbbl/bili-login-qrcode)](LICENSE)
[![Stars](https://img.shields.io/github/stars/plank-bbbl/bili-login-qrcode)](https://github.com/plank-bbbl/bili-login-qrcode/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/plank-bbbl/bili-login-qrcode)](https://github.com/plank-bbbl/bili-login-qrcode/commits)
[![TypeScript](https://img.shields.io/badge/TypeScript-Bun-blue)](https://www.typescriptlang.org/)

</div>

---

## ✨ 功能

- 🔑 **生成二维码** — 调 B 站 passport 接口拿到登录二维码内容与 `qrcode_key`
- 👀 **轮询状态** — 未扫码 / 已扫码未确认 / 已失效 / 登录成功，状态回调实时通知
- 💻 **终端 CLI** — `bili-qr` 直接在终端打印二维码，失效自动刷新
- 🌐 **网页演示** — 二维码图片 + 倒计时 + 扫码状态，失效自动刷新
- 📦 **类型齐全** — TypeScript 类型定义，零框架依赖（仅 `qrcode` 画图）

## 🚀 快速开始

```bash
git clone https://github.com/plank-bbbl/bili-login-qrcode.git
cd bili-login-qrcode
bun install
```

### 方式一：CLI

```bash
bun run cli
# 终端打印二维码，用 B 站 APP 扫一扫，状态实时显示
```

### 方式二：网页演示

```bash
bun run web
# 打开 http://localhost:3000
```

### 方式三：作为库

```ts
import { generateQrCode, waitForLogin } from "./src/index";

const qr = await generateQrCode();
// 用任意二维码库把 qr.url 画出来
const result = await waitForLogin(qr.qrcodeKey, {
  onStatus: (r) => console.log(r.status), // waiting → scanned → success
});
if (result.status === "success") {
  // result.url 的 query 里带 cookie 信息，是账号凭据，自行保管
}
```

## 📖 接口说明

### 生成二维码

```bash
curl 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate' \
  -H 'Referer: https://www.bilibili.com/'
# → { "code": 0, "data": { "url": "https://account.bilibili.com/h5/...qrcode_key=xxx", "qrcode_key": "xxx" } }
```

### 轮询状态

```bash
curl 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=xxx' \
  -H 'Referer: https://www.bilibili.com/'
```

| data.code | 状态 | 说明 |
| --- | --- | --- |
| `86101` | `waiting` | 未扫码 |
| `86090` | `scanned` | 已扫码，未确认 |
| `86038` | `expired` | 二维码失效（约 180 秒） |
| `0` | `success` | 登录成功，`data.url` 带 cookie、`data.refresh_token` |

> [!WARNING]
> 登录成功返回的 cookie 和 `refresh_token` 是账号凭据，等同于密码。自行保管，不要提交到仓库、不要发给任何人。

## 🗂️ 项目结构

```
bili-login-qrcode/
├── src/
│   ├── index.ts  # 核心库：generateQrCode / pollQrCode / waitForLogin
│   ├── cli.ts    # bili-qr 终端命令
│   └── web.ts    # 网页演示（Bun 服务）
└── LICENSE       # MIT
```

## 🤝 参与贡献

欢迎 Issue 和 Pull Request。接口参数变更请附实测结果；不要提交任何真实 cookie 或凭据。

## 📄 开源协议

[MIT License](LICENSE) © 2026 鈴木

> 非官方项目，与哔哩哔哩无关，仅供学习交流。

---

<div align="center">

如果这个项目对你有帮助，点个 ⭐ Star 吧

</div>
