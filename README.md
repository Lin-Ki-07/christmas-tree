<h1 align="center">圣诞树</h1>

<p align="center">抓住一颗星，在雪地里画出一棵圣诞树。</p>

<p align="center">
  <a href="https://vite.dev/"><img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&amp;logo=vite&amp;logoColor=white"></a>
  <a href="https://threejs.org/"><img alt="Three.js" src="https://img.shields.io/badge/Three.js-r170-252A31?style=flat-square&amp;logo=threedotjs"></a>
  <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker"><img alt="MediaPipe Hands" src="https://img.shields.io/badge/MediaPipe-Hands-087F75?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT LICENSE" src="https://img.shields.io/badge/License-MIT-A07736?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://lin-ki-07.github.io/christmas-tree/"><strong>在线体验 Demo ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://lin-ki-07.github.io/christmas-tree/demo/christmas-tree.mp4">完整演示视频</a>
</p>

<p align="center">
  <a href="https://lin-ki-07.github.io/christmas-tree/demo/christmas-tree.mp4">
    <img src="public/demo/preview.webp" width="800" alt="演示预览：极光下的圣诞树、飘落的礼物与手势互动">
  </a>
</p>

用手势或键鼠唤醒星尘，捏住一颗亮星，再用食指画圈召树。树长成后，钢琴会奏起《Jingle Bells》。你可以拆开树下的礼盒、堆雪人，也可以让树散成星光，看看随粒子转动的照片。

## 怎么玩

- **键鼠** · 打开 Demo 后按空格推进，或从 Help 点「下一步」。星空展开后也可以直接点击亮星。成树后点「看照片」「拆礼物」或「写贺卡」。
- **摄像头** · 连接后，依次比出 1、2、3，握拳聚拢星尘，再张掌展开星空。捏住一颗亮星，等它落地，松开拇指，用食指画圈召树。
- **双手相册** · 成树后两手各自捏合，再向外拉开。保持捏合并一起横移可转动照片，合拢可聚回树。单手指向照片并捏合可看大图。

Help 里还有召唤圣诞老人、堆雪人和撒雪的操作说明。也可以导入最多 6 张本地照片，或直接在贺卡卡面写祝福、预览立体翻卡并下载 PNG。

摄像头在 HTTPS 或 `localhost` 下可用。手部识别与照片处理都在当前浏览器进行，MediaPipe 模型和 WASM 从网络加载。若浏览器拦截音乐自动播放，点一下页面即可解锁。

## 本地运行

需要 Node.js 22.12+。

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态文件，运行 `npm run preview` 检查构建。在线 Demo 由 GitHub Actions 构建并部署到 GitHub Pages。

## 许可

项目代码采用 [MIT](LICENSE)。钢琴采样、极光着色器及其署名见 [第三方声明](THIRD_PARTY_NOTICES.md)。
