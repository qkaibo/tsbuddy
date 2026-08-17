---
id: pack-001-portal-desktop-windows
title: Portal 桌面端打包手册 — Windows（NSIS + 内置 BspBuddy）
type: reference
related: [platform-001-repository-architecture, deploy-001-mac-mini-backend]
as_of: 2026-08-17
---

# Portal 桌面端打包手册 — Windows（NSIS + 内置 BspBuddy）

> 目标产物：**TsCoder-Portal-{version}-setup.exe**（NSIS 安装包），Windows x64。
> 内置内容：Portal Electron 壳 + Portal server（Node）+ **BspBuddy embed（out/main/embed.js）+ BspBuddy FastAPI 后端（embeddable Python）**。
> 目标机器**零依赖**：不需要安装 Node / Python / 外部服务。

相关：[平台仓库架构](../tech-spec/platform-001-repository-architecture.md) · [后端部署手册（Mac mini）](./deploy-001-mac-mini-backend.md)

## 产物拓扑

```
TsCoder-Portal-{version}-setup.exe
└── 安装后
    ├── TsCoder Portal.exe                     Electron 主程序（main.cjs）
    └── resources/
        ├── app/                               asar:false，server.js + lib + public + node_modules
        │   └── server.js                      Portal 后端（ELECTRON_RUN_AS_NODE 启动）
        └── bspbuddy/                          extraResources
            ├── out/main/embed.js              BspBuddy embed（含 preload / renderer）
            └── backend/
                ├── app/ skills/ 等            BspBuddy 后端源码（Python）
                ├── packaged_entry.py          启动入口（uvicorn.run）
                └── runtime/                   embeddable Python 3.14 + site-packages 依赖
                    └── python.exe             官方签名 embeddable（非安装版）
```

## 为什么用 embeddable Python 而非 PyInstaller

本机装的是 **YunShu（云枢/360 系）杀毒**，它会对「本机新生成的未签名 PE」（PyInstaller 的 bootloader exe，无论 onefile/onedir、无论扩展名）做延迟删除（WinError 225），导致打包产物无法分发。

| 方案 | 结果 | 结论 |
|------|------|------|
| PyInstaller onefile `.exe` | 构建成功，约 1 分钟内被 YunShu 删除 | ❌ 不可用 |
| PyInstaller onefile 改名 `.bin` | 能启动，但几分钟后仍被删 | ❌ 不可靠 |
| PyInstaller onedir | exe + `_internal` 内 PE 全部被删 | ❌ 不可用 |
| **Python embeddable + 源码** | **官方签名 python.exe / pip 的 pyd 全部存活，启动通过** | ✅ 采用 |

关键差异：YunShu 信任 **Authenticode 签名**的官方 Python 可执行文件，不信任本机未签名生成的 PE。

## 前置条件

1. Windows 构建机（本仓库 `D:\work\tsbuddy`）
2. BspBuddy 仓库在 `D:\work\BspBuddy`（embed 与后端源码来源）
3. Node ≥ 18，npm 正常
4. 网络可达 python.org / pypi 镜像（本机已配置清华镜像）

## 打包步骤

### 1. 构建 BspBuddy embed

```bash
cd D:\work\BspBuddy
npm run build:embed
# 产出 out/main/embed.js（fastapi-bridge 会随构建更新）
```

> `fastapi-bridge.ts` 支持 `BSPBUDDY_BACKEND_PY`（embeddable python）与 `BSPBUDDY_BACKEND_EXE`（旧 PyInstaller）两种打包方式，开发态回退 `python -m uvicorn`。

### 2. 组装 `portal/resources/bspbuddy/`

```powershell
# out/（embed 全套）
robocopy D:\work\BspBuddy\out portal\resources\bspbuddy\out /E
# backend 源码（Python）
robocopy D:\work\BspBuddy\backend\app portal\resources\bspbuddy\backend\app /E /XD __pycache__
robocopy D:\work\BspBuddy\backend\skills portal\resources\bspbuddy\backend\skills /E /XD __pycache__
copy D:\work\BspBuddy\backend\{packaged_entry,single_port_app,desktop_launcher,feishu_connector_worker}.py portal\resources\bspbuddy\backend\
```

### 3. 准备 embeddable Python 运行时

```powershell
# 下载官方 embeddable（12MB）
curl -L -o python-embed.zip https://www.python.org/ftp/python/3.14.4/python-3.14.4-embed-amd64.zip
# 解压到 runtime/
Expand-Archive python-embed.zip portal\resources\bspbuddy\backend\runtime -Force
# 启用 site-packages（关键：_pth 加 Lib 与 import site）
# 见下文 python314._pth
```

`runtime\python314._pth` 内容（embeddable 默认不加载 site-packages）：

```
python314.zip
.
Lib
Lib\site-packages
..
import site
```

- `Lib` → 标准库扩展（venv 等）
- `Lib\site-packages` → pip 依赖
- `..` → backend 源码根（single_port_app / app 包）

### 4. 安装后端依赖

```powershell
cd portal\resources\bspbuddy\backend\runtime
python.exe get-pip.py --no-warn-script-location -i https://pypi.tuna.tsinghua.edu.cn/simple
python.exe -m pip install --no-warn-script-location --target Lib\site-packages -r bspbuddy-requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
```

> `bspbuddy-requirements.txt` 内容 = BspBuddy `pyproject.toml` 的 `[project].dependencies`。embeddable 缺 `venv` 标准库，需从完整版 Python 的 `Lib/venv` 复制到 `runtime/Lib/venv`（general skill runtime 需要）。

### 5. 本地验证后端

```powershell
cd portal\resources\bspbuddy\backend
runtime\python.exe packaged_entry.py --port 52020
# 预期：Uvicorn running on http://127.0.0.1:52020
```

### 6. 准备 electron 分发包并打包

> 本机 YunShu 会锁定 electron-builder 解压 `win-unpacked.tmp` 后 rename 的 `default_app.asar`（EBUSY）。**用 `electronDist` 指定预解压好的 electron** 可绕过该锁定。

```bash
cd D:\work\tsbuddy\portal
npm install            # 已含 electron + electron-builder
# 预解压 electron（从缓存 zip，本机 electron@34.5.8）
mkdir .build-electron
tar -xf "%LOCALAPPDATA%\electron\Cache\*\electron-v34.5.8-win32-x64.zip" -C .build-electron

# 打 NSIS 安装包（electronDist 指向预解压目录，输出到 dist-out 避开被锁的 release）
npx electron-builder --win --x64 -c.directories.output=dist-out -c.electronDist=.build-electron
# 产物：dist-out\TsCoder-Portal-0.1.0-setup.exe
```

> `electronDist` 方案下 electron-builder 会自动对内置所有 exe（python.exe、pip.exe、uvicorn.exe 等）执行 signtool 签名，进一步增强目标机器杀软信任。

### 7. 冒烟测试

```powershell
cd dist-out\win-unpacked
set PORTAL_DESKTOP_SMOKE=1
"TsCoder Portal.exe"
# 预期日志（smoke 自动遍历三 surface 后退出，exit 0）：
#   [portal-server] tscoder-portal → http://localhost:3100
#   [FastAPI] Uvicorn running on http://127.0.0.1:52020
#   [FastAPI] GET /api/health 200 OK
#   [FastAPIBridge] Auto-login successful
#   [BspBuddyEmbed] bootstrap ok
#   [smoke] single-window surfaces ok
```

## 关键代码路径

| 路径 | 职责 |
|------|------|
| `portal/desktop/main.cjs` | `resolveBundledRoot()` 打包态定位 `resources/bspbuddy`；`ensureServer()` 用 `ELECTRON_RUN_AS_NODE` 跑 server.js；`loadBspbuddyEmbed()` 设置 `BSPBUDDY_BACKEND_PY` 指向 `runtime/python.exe` |
| `BspBuddy/src/main/services/fastapi-bridge.ts` | spawn 优先级：`BSPBUDDY_BACKEND_PY` → `BSPBUDDY_BACKEND_EXE` → `python -m uvicorn` |
| `BspBuddy/backend/packaged_entry.py` | uvicorn 启动入口（`uvicorn.run(single_port_app.app)`） |
| `BspBuddy/backend/runtime/python314._pth` | 控制 sys.path（site-packages + backend 根） |

## 已知边界

- **`asar: false`**：server.js 需要直接落盘供 Node 模式运行。若改回 asar，需配套 asarUnpack。
- **体积**：安装包约 134MB（embeddable Python + 全部 Python 依赖占大头）。若需瘦身，可从 site-packages 移除未用包（需逐项验证）。
- **YunShu/杀软干扰**：electron-builder 的 `.tmp → rename` 会被锁定；本机必须用 `electronDist` + 新输出目录方案。目标机器若无此类杀软，标准 `npx electron-builder --win --x64` 即可。
- **general skill runtime venv**：embeddable 缺 `venv`/`ensurepip` 完整实现，已补 `Lib/venv`；首次使用 general skill 时自动创建 venv 依赖网络（pip）。若需完全离线，需预置 runtime venv。
