# downloads/ — 下载产物目录

本目录随官网打包进 `dist/` 与 Docker 镜像，直接提供静态下载。

## TsCoder IDE（真实可下载）

- 已放入：`tscoder-code-7.4.22.vsix`
- 页面引用：`./downloads/tscoder-code-7.4.22.vsix`

更新版本时，把构建好的新 `.vsix` 放进本目录，并同步更新 `index.html` 中的版本号与文件名。

- 源构建产物：`D:\work\kilocode-main\packages\kilo-vscode\tsbuddy-code-<version>.vsix`
  - 包内 `publisher=tscoder`、`name=tscoder-code`、`displayName=TsCoder: AI Coding Agent`；文件名需与包内 name 对齐，发布时重命名为 `tscoder-code-<version>.vsix`

## BspBuddy 桌面版（可下载）

- 已放入：`BspBuddy-0.1.0-setup.exe`（+ `.blockmap`），页面引用同名链接
- 源构建：`D:\work\BspBuddy` 执行 `npm run build && npm run pack:win`，产物在 `release/`

## TsBuddy 总入口（可下载）

- 已放入：`TsBuddy-0.1.8-setup.exe`（+ `.blockmap`），页面引用同名链接
- 源构建：`D:\work\tsbuddy\portal` 执行 `npm run pack`
