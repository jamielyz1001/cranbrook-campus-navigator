# GitHub Pages：最简单发布方法

## 方法 A：网页上传（最适合第一次）

### 1. 解压 ZIP
你会看到：

- index.html
- styles.css
- campus-data.js
- network-engine.js
- app.js
- config.js
- README_CN.md
- GITHUB_PAGES.md
- SOURCES.md
- .nojekyll

### 2. 打开 GitHub
登录 GitHub。

### 3. 新建 repository
右上角 `+` → `New repository`

Repository name 建议：

`cranbrook-campus-navigator`

选择：

`Public`

然后：

`Create repository`

### 4. 上传网站
进入刚刚建的 repository。

点：

`uploading an existing file`

或者：

`Add file` → `Upload files`

把 ZIP 解压后的**所有文件**拖进去。

注意：
不要把 ZIP 本身当网站上传。
要上传 ZIP 里面的文件。

下方点：

`Commit changes`

### 5. 打开 GitHub Pages
Repository 顶部：

`Settings`

左边：

`Pages`

找到：

`Build and deployment`

Source 选择：

`Deploy from a branch`

Branch：

`main`

Folder：

`/(root)`

点：

`Save`

### 6. 等待发布
通常 1–3 分钟。

刷新 Settings → Pages。

GitHub 会给你类似：

`https://YOUR_USERNAME.github.io/cranbrook-campus-navigator/`

打开就是网站。

---

# Google Maps API Key

第一次打开网站，会看到：

`Add Google Maps key`

点它，把 key 粘进去。

## Google Cloud 中开启

建议开启：

1. Maps JavaScript API
2. Places API (New)
3. Routes API

并确认 Billing 已关联。

## Key 限制

Google Cloud → Credentials → 你的 API key

Application restrictions：

`Websites`

加入：

`https://YOUR_USERNAME.github.io/*`

如果想更严格，再加入：

`https://YOUR_USERNAME.github.io/cranbrook-campus-navigator/*`

API restrictions：

只允许你实际使用的 Maps / Places / Routes APIs。

保存以后可能需要几分钟才生效。

---

# 测试时先做什么

进入网站后：

1. 点 `Satellite`
2. 点 `Path network`
3. 放大校园
4. 看橙色细线是否贴着实际人行道/道路
5. Route 测试：
   - Main Entrance → Middle School for Boys
   - Wallace Ice Arena → Lower Playing Fields
   - Middle School for Girls → Institute of Science
   - Institute of Science → Art Museum

深绿色粗线是最终路线。

如果绿线完全贴着橙色网络走，说明用的是内部校园 graph。

如果显示：

`Google Walking fallback`

说明这两个地点在内部 graph 上没有连起来，网站改用了 Google。

如果两边都不可靠：
网站不画线。

---

# 更新网站

以后我给你新的 ZIP：

1. 解压
2. GitHub repository → Add file → Upload files
3. 把新版同名文件拖进去
4. Commit changes

GitHub Pages 会自动更新。

一般不需要重新设置 Pages。
