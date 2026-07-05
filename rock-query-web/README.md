# 洛克王国兑换码状态网页查询

这是一个可以部署到 Vercel 的网页查询工具：

- 网页输入 Cookie
- 网页输入一个或多个 CDK
- 后端代理请求腾讯接口
- 返回兑换码当前状态：正常、已使用、无效、过期、Cookie 失效、未知返回
- 查询过程中实时把结果追加到对应框，不等全部查完

## 文件结构

```text
rock-query-web/
├── api/
│   └── query.js      # 后端查询接口
├── index.html        # 前端网页
├── package.json
└── README.md
```

## 本地运行

需要 Node.js 18+。

```bash
npm i -g vercel
vercel dev
```

打开：

```text
http://localhost:3000
```

## 上传 GitHub

```bash
git init
git add .
git commit -m "init rock query web"
git branch -M main
git remote add origin 你的GitHub仓库地址
git push -u origin main
```

## 部署到 Vercel

1. 打开 Vercel
2. New Project
3. 导入你的 GitHub 仓库
4. Framework Preset 选择 Other
5. 直接 Deploy

部署完成后，用 Vercel 给你的网址打开即可。

## 重要提醒

Cookie 很敏感，不建议把这个工具公开给别人用。建议：

- Vercel 项目不要随便分享链接
- Cookie 失效后重新复制
- 如果接口参数变了，主要改 `api/query.js` 里的 `TARGET_URL` 和 `body`

## 判断逻辑

当前按原易语言逻辑：

- `ret = 100001`：该兑换码出库时正常
- `sMsg` 包含 `已被使用` / `已经使用`：已被使用
- `sMsg` 包含 `不存在` / `无效`：无效码
- `sMsg` 包含 `已过期` / `过期`：已过期
- `sMsg` 包含 `登录` / `cookie` / `Cookie`：Cookie可能失效
- 其他：显示原始 `sMsg` 或 `ret`


## 本次更新

- 前端查询改为逐个查询，每个兑换码之间等待 3 秒，降低频繁查询提示。
- 页面增加两个结果框：未使用代码、已使用/其他情况。
- 增加一键复制全部未使用、一键复制全部其他结果。
