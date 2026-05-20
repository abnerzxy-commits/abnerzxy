This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 排班表 (`/schedule`)

像 Google 行事曆的共用排班表：每個人用 LINE 登入後，在週檢視上點時段排自己要的班，所有人的班會以顏色區分一起顯示。

環境變數（皆為選填，未設定時可用「名稱登入」做本機測試、資料暫存於記憶體）：

| 變數 | 用途 |
| --- | --- |
| `LINE_CHANNEL_ID` / `LINE_CHANNEL_SECRET` | LINE Login channel 憑證；設定後啟用真正的 LINE 登入 |
| `LINE_LOGIN_CALLBACK_URL` | 自訂 OAuth callback（預設為 `<origin>/api/auth/line/callback`） |
| `SESSION_SECRET` | 簽章 session cookie 用的密鑰，正式環境務必設定 |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | 設定後排班資料改存 Upstash Redis（跨機器、重啟不遺失） |

LINE Developers Console 的 callback URL 需填 `https://<你的網域>/api/auth/line/callback`。

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
