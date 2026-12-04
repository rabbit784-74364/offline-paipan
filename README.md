# 离线排盘工作台

[在线排盘](https://rabbit784-74364.github.io/offline-paipan/) · [下载 Windows 离线版](https://github.com/rabbit784-74364/offline-paipan/releases/latest)

工作台支持八字、紫微斗数、六爻、梅花易数、大六壬、奇门遁甲。支持公历、农历闰月、盘面复制和文本导出。真一专业八字另有四柱直排、真太阳时、大运、流年和流月。

[流年运势](https://rabbit784-74364.github.io/offline-paipan/?mode=annual)默认查看北京时间的下一年，也可手动选择年份。报告采用立春换年和节令月口径，包含大运、与原局的关系、年度主题和月度解读。结果使用简体中文，可复制或下载，供传统民俗参考。

排盘在浏览器内计算，工作台不提交出生资料到服务器。真一页面的「保存命盘」将资料留在当前浏览器。工作台按北京时间输入，真一专业八字可以选择出生地和时区。不同引擎与流派的盘面可能不同。

## Windows 离线版

解压 Release 中的 `offline-paipan-win-x64.zip`，双击 `OfflinePaipan.exe`。程序会打开默认浏览器，地址是 `http://127.0.0.1:32188/`。解压目录里的 `docs` 文件夹需要和 EXE 放在一起。Windows x64 上无需安装 Node.js、Python 或 Go。

也可直接打开 `docs/index.html` 使用工作台排盘和流年运势。真一的页面切换和本地档案建议通过启动器使用。

## 源码与构建

```powershell
npm ci
npm run build
```

需要 Node.js 和 Git。首次构建会下载固定版本的 MingPan、真一八字及构建依赖。GitHub Pages 直接使用 `main` 分支的 `/docs`。安装 Go 后，可运行 `.\scripts\package-windows.ps1` 在 `artifacts` 生成 Windows 离线包。

| 项目 | 用途 |
| --- | --- |
| [MingPan](https://github.com/Jam0731/MingPan) | 工作台六种排盘的计算引擎 |
| [真一八字](https://github.com/ZHENYI-ORG/Zhenyi-bazi) | 专业八字界面和计算引擎 |
| [iztro](https://github.com/SylarLong/iztro)、[lunar-javascript](https://github.com/6tail/lunar-javascript) | 工作台内置的紫微与历法依赖 |
| [lunar-python](https://github.com/6tail/lunar-python) | 可独立调用的 Python 历法库 |
| [吉时雨](https://github.com/chxb/jishiyu)、[天机](https://github.com/AbelardZ/TianJi) | 可在本地从上游配置，步骤见 [扩展项目](EXTENSIONS.md) |

上游源码版本见 [`upstream.json`](upstream.json)。浏览器包内的第三方授权说明见 [`docs/licenses`](docs/licenses) 和 [`docs/zhenyi/licenses`](docs/zhenyi/licenses)。
