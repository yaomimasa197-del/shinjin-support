# 新人育成ノート

新人事務社員の指導手順書・目標・つまずきの声をまとめる、指導者のためのWebアプリです。
Next.js（App Router）/ TypeScript / Tailwind CSS。環境変数と外部サービスは不要です。

## 手元で動かす

```
npm install
npm run dev
```

## 公開前の確認

```
npm run lint
npm run build
```

## Vercelに公開する

```
npx vercel login
npx vercel
npx vercel --prod
```

`npx vercel` は確認用、`npx vercel --prod` は本番用です。質問はすべて初期値のままで進められます。
GitHubに置いてVercelの「Add New → Project」から取り込む方法でも、設定変更は不要です。

## 知っておくこと

- 記録は開いたブラウザのlocalStorageだけに保存されます。端末や人の間では共有されません。
- ログイン機能はありません。URLを知っている人は画面とサンプルを見られますが、ほかの人の記録は見られません。
- 書き出したJSONには新人の名前や発言が入ります。GitHubや `public/` には置かないでください。

## DBに切り替えるとき

`src/lib/storage.ts` の `StorageAdapter`（`load` / `save` / `subscribe`）を実装し、同じファイル末尾の `storage` を差し替えます。共有DBにする場合は、ログイン機能もあわせて必要です。

## GitHub Pagesを更新する（PowerShell）

```
$env:GITHUB_PAGES = "1"; npm run build; $env:GITHUB_PAGES = $null
```

書き出された `out/` の中身を `gh-pages` ブランチに置くと、公開ページが更新されます。
保管場所の名前を変えるときは、`next.config.ts` の `basePath` も同じ名前に変えてください。

## つまずきの対応の流れ

「未対応」→「指導反映済み」または「手順書更新済み」→「解決した」。解決した声は消えず、新人ごとの「できるようになったこと」に残ります。「みんなに多いつまずき」には、解決した声を数えません。
