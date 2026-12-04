# 扩展项目

吉时雨含单独授权的 GoJS，天机的固定版本未提供开源许可证。这两个项目可从各自上游获取。它们不在 GitHub Pages 和 Windows 发布包中。

## 吉时雨

```powershell
git clone https://github.com/chxb/jishiyu.git
git -C jishiyu checkout --detach 18d1e5f629a5231f95b265182b47f870f41d2786
python -m http.server 8765 --bind 127.0.0.1 --directory jishiyu
```

浏览器访问 `http://127.0.0.1:8765/`。基本排盘可以断网使用，上游的通知、统计、登录和云端档案需要联网。

## 天机

```powershell
git clone https://github.com/AbelardZ/TianJi.git
git -C TianJi checkout --detach 8eea94a8be21e8494efe63b532e65ebd644846a3
cd TianJi
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

浏览器访问 `http://127.0.0.1:5000/`。Windows 上使用 Python 3.11 可安装该版本 `sxtwl` 的预编译包。历史记录保存在项目目录下的 `tianji.sqlite3`。上游的部分截图和界面脚本来自 CDN，完整断网使用时可下载 `html2canvas@1.4.1` 和 `jquery@3.7.1` 并把模板里的 CDN 地址换成本地静态文件。
