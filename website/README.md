# TsBuddy 官网落地页

静态营销页，宣传 **TsBuddy** 全家桶——统一入口 + 四系统协作（Multica 项目管理中枢 · BspBuddy 专家系统工作台 · 知识库引擎独立知识底座 · TsCoder 编码现场）。本页属于 **tsbuddy（系统总入口）** 仓库。

## 本地预览

```bash
npx --yes serve website -l 5173
```

## 打包

产物目录：`website/dist/`；同时生成当日 zip。

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File website/pack.ps1   # Windows
bash website/pack.sh                                                    # Linux/macOS
```

把 `dist/` 整目录丢到任意静态托管即可（Nginx / OSS / Cloudflare Pages / GitHub Pages）。

> `dist/` 内含 `downloads/`（`.vsix` 等下载产物）。产物放入 `website/downloads/` 即随打包进 `dist/` 与 Docker 镜像；更新版本时同步改 `index.html` 中的文件名与版本号。

## Docker 部署

```bash
docker build -t tscoder-website:latest website
docker run --rm -d -p 80:80 --name tscoder-web tscoder-website:latest
```

## 已上线（内网 10.2.130.9）

与 TsBuddy 后端同机，nginx 容器托管 `website/dist/`（见 PRD「7. 部署」）。发布更新：

1. `powershell -File website/pack.ps1` 重新打包
2. 上传 `dist/`（或 `nginx.conf`）到服务器 `~/tsbuddy-backend/website/`
3. nginx 直接读宿主机文件，**无需重建容器**

访问：`http://10.2.130.9/` · 下载：`http://10.2.130.9/downloads/<file>`

## 常见托管

| 方式 | 做法 |
|------|------|
| Nginx / Caddy | 指向 `dist/` 或容器 80 端口 |
| Cloudflare Pages / Netlify / Vercel | 上传 `dist/`，或仓库根目录设 Build 输出为 `website/dist`、Publish `website/dist`（无 build 命令也可直接 Publish `website`） |
| 对象存储 + CDN | 上传 `dist/` 为静态网站 |

域名示例：把 DNS 指到 Pages/负载均衡后，根路径即落地页。

## 文件

| 路径 | 说明 |
|------|------|
| `index.html` / `styles.css` | 页面与样式 |
| `downloads/` | 下载产物（`.vsix` 占位说明见其 README） |
| `Dockerfile` / `nginx.conf` | 容器部署 |
| `pack.ps1` / `pack.sh` | 打 dist + zip |
| `dist/` | 打包输出（可 gitignore） |

## 产品文档

需求见 [`docs/prd/marketing-001-landing.md`](../docs/prd/marketing-001-landing.md)。
