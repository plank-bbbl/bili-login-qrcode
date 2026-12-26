/**
 * bili-login-qrcode — 利用 B 站 passport 接口生成扫码登录二维码并轮询状态。
 *
 * 接口（实测 2026-12-26）：
 * - 生成 GET https://passport.bilibili.com/x/passport-login/web/qrcode/generate
 * - 轮询 GET https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=...
 *
 * 非官方项目，仅供学习。登录成功返回的 cookie 是账号凭据，请自行保管、不要泄露。
 */

const BASE = "https://passport.bilibili.com/x/passport-login/web/qrcode";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://www.bilibili.com/",
};

/** 二维码有效期（秒），B 站网页登录二维码约 180 秒失效。 */
export const QR_TTL_SECONDS = 180;

export interface QrCode {
  /** 二维码内容 URL，用任意二维码库把它画出来即可扫码。 */
  url: string;
  /** 轮询状态用的 key。 */
  qrcodeKey: string;
  /** 生成时间戳（ms）。 */
  createdAt: number;
}

export type PollStatus =
  | "waiting" // 86101 未扫码
  | "scanned" // 86090 已扫码未确认
  | "expired" // 86038 二维码失效
  | "success"; // 0 登录成功

export interface PollResult {
  status: PollStatus;
  /** B 站原始状态码：86101 / 86090 / 86038 / 0 */
  code: number;
  message: string;
  /** 登录成功时的跳转 URL（query 里带 cookie 信息，敏感，勿泄露）。 */
  url?: string;
  /** 登录成功时的 refresh_token（敏感，勿泄露）。 */
  refreshToken?: string;
  timestamp?: number;
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

async function getJson<T>(url: string): Promise<ApiResponse<T>> {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`B 站接口 HTTP ${res.status}: ${url}`);
  const json = (await res.json()) as ApiResponse<T>;
  if (json.code !== 0) throw new Error(`B 站接口错误 code=${json.code} ${json.message}`);
  return json;
}

/** 生成一张登录二维码。 */
export async function generateQrCode(): Promise<QrCode> {
  const { data } = await getJson<{ url: string; qrcode_key: string }>(`${BASE}/generate`);
  return { url: data.url, qrcodeKey: data.qrcode_key, createdAt: Date.now() };
}

const CODE_TO_STATUS: Record<number, PollStatus> = {
  86101: "waiting",
  86090: "scanned",
  86038: "expired",
  0: "success",
};

/** 轮询一次扫码状态。 */
export async function pollQrCode(qrcodeKey: string): Promise<PollResult> {
  const { data } = await getJson<{
    url: string;
    refresh_token: string;
    timestamp: number;
    code: number;
    message: string;
  }>(`${BASE}/poll?qrcode_key=${encodeURIComponent(qrcodeKey)}`);
  const status = CODE_TO_STATUS[data.code];
  if (!status) throw new Error(`未知轮询状态码 code=${data.code} ${data.message}`);
  return {
    status,
    code: data.code,
    message: data.message,
    url: data.url || undefined,
    refreshToken: data.refresh_token || undefined,
    timestamp: data.timestamp || undefined,
  };
}

export interface WaitOptions {
  /** 轮询间隔 ms，默认 2000。 */
  intervalMs?: number;
  /** 超时 ms，默认二维码有效期 180 秒。 */
  timeoutMs?: number;
  /** 每次状态变化（或每次轮询）回调。 */
  onStatus?: (result: PollResult) => void;
  /** 取消信号。 */
  signal?: AbortSignal;
}

/**
 * 轮询直到登录成功、二维码失效或超时。
 * 成功/失效返回最终 PollResult；超时抛错。
 */
export async function waitForLogin(qrcodeKey: string, options: WaitOptions = {}): Promise<PollResult> {
  const intervalMs = options.intervalMs ?? 2000;
  const timeoutMs = options.timeoutMs ?? QR_TTL_SECONDS * 1000;
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (options.signal?.aborted) throw new Error("已取消");
    const result = await pollQrCode(qrcodeKey);
    options.onStatus?.(result);
    if (result.status === "success" || result.status === "expired") return result;
    if (Date.now() + intervalMs > deadline) throw new Error("等待扫码超时");
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
