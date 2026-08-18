# Cranbrook Campus Navigator — 精准校园内部道路版 v2

这一版的核心变化不是“多放几个地点”，而是改变了路线算法。

## 路线计算顺序

1. Google Places 找到建筑/地点。
2. 网站从 OpenStreetMap 的 Cranbrook 校园范围读取：
   - footway
   - path
   - pedestrian
   - steps
   - service road
   - living street
   - track
   - cycleway
   - 少量 residential / unclassified 连接道路
3. 浏览器把这些道路变成一个图（graph）。
4. 起点、终点分别吸附到最近的可走节点。
5. 用 Dijkstra 最短路径沿图的“边”走。
6. 如果内部路网真的不连通，才调用 Google Walking。
7. 两种方式都失败时：**不画路线**。
8. **永远没有“起点到终点直接一根线”的 fallback。**

所以建筑中心点和最近步道之间可能会看到一个很小的“空隙”。这是故意的：
宁可留空，也不画一小段穿过建筑物的线。

## 如何检查路线是否合理

地图右上角点：

`Path network`

会显示本次从 OpenStreetMap 载入的所有可走道路/步道。

如果某一条路线不对：
- 先看 Path network 里面有没有那条真实小路；
- 如果没有，说明数据源缺这条路；
- 这时网站会尽量切到 Google Walking；
- 不会自行穿墙补线。

## 数据参考

Cranbrook 官方方向明确包含：
- Main Entrance: 39221 Woodward Avenue
- Tamarack Way
- Valley Way
- Vaughan gate
- Lower Fields / Jack Sanders Baseball Diamond
- Wallace Ice Arena 后方步行路径
- 过桥前往 Lower Fields
- Kingswood 停车场到 Girls Middle School 的桥和 paved path

内部图数据来自 OpenStreetMap（© OpenStreetMap contributors），网站每次打开会请求当前校园范围内的步道/低速道路几何数据。

## 建议测试的路线

### 1
Main Entrance → Middle School for Boys

重点检查：
Tamarack / Valley Way 方向是否合理。

### 2
Wallace Ice Arena → Lower Playing Fields

重点检查：
是否走到 Ice Arena 后方的步行网络，而不是横穿建筑。

### 3
Kingswood / Middle School for Girls → Institute of Science

重点检查：
是否沿真实的中部路径走。

### 4
Institute of Science → Cranbrook Art Museum

重点检查：
是否沿校园内部步道/道路连接。

### 5
Cranbrook House & Gardens → Art Museum

看是否出现明显绕行；如果有，打开 Path network 判断是不是 OSM 缺少某个花园内部连接。

## Google Maps 设置

网站右上角 `Setup` 可以直接粘贴 key。

Google Cloud 建议开启：
- Maps JavaScript API
- Places API (New)
- Routes API

API key 使用 `Websites` / HTTP referrer restriction。

GitHub Pages 例如：

`https://YOUR_USERNAME.github.io/*`

也可以再加更精确的：

`https://YOUR_USERNAME.github.io/cranbrook-campus-navigator/*`

## 文件说明

- `index.html` 页面
- `styles.css` 视觉设计
- `campus-data.js` 地点和 Tour
- `network-engine.js` 校园内部路网 + Dijkstra
- `app.js` Google Maps / Places / 路线控制
- `config.js` 可选固定 API Key（建议留空）
- `GITHUB_PAGES.md` GitHub 发布步骤
- `SOURCES.md` 路线依据
- `.nojekyll` GitHub Pages 静态文件设置

## 重要

这是可以实际测试的导航原型，不应在未经校园现场核对的情况下作为正式安全/无障碍导航系统。

特别是：
- 临时施工
- 门禁
- 冬季封路
- 台阶/无障碍
- 私人区域开放时间

这些不是单靠公开地图可以保证的。

正式上线前，建议拿手机实际走一遍 10–20 条常用路线，再把缺失道路补进固定的 `campus-network.json`，这样就可以做到不依赖实时 Overpass 的“校方确认版”。
