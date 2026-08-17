# downloads/ — 下载产物目录

本目录随官网打包进 `dist/` 与 Docker 镜像，直接提供静态下载。

## TsCoder IDE（真实可下载）

- 已放入：`tsbuddy-code-7.4.20.vsix`
- 页面引用：`./downloads/tsbuddy-code-7.4.20.vsix`

更新版本时，把构建好的新 `.vsix` 放进本目录，并同步更新 `index.html` 中的版本号与文件名。

- 源构建产物：`D:\work\kilocode-main\packages\kilo-vscode\tsbuddy-code-<version>.vsix`

## BspBuddy 桌面版（占位）

安装包构建管线就绪后，把 `.exe` / `.dmg` 放进本目录，并在 `index.html` 下载区把占位按钮换成真实下载链接。

## 知识库引擎

无独立安装包，随 BspBuddy 桌面版内置，本目录不放产物。
