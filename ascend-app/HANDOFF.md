# Ascend 升级 — 交接说明

给接手的新对话看。这是一个给自己和朋友用的 iPhone 自律 App，动漫"系统"风格：做任务、升级、角色进化。

## 现在的状况
- 技术：Expo（SDK 58）+ React Native。用户在 iPhone 上通过 **Expo Go** 打开（没有 Mac、不花钱）。
- 发布：EAS Update，Expo 账号 `alstonlew`，项目 `@alstonlew/ascend-levelup`
  - projectId：`de7fb33f-b144-4bcf-8023-813d23df70a6`
  - branch / channel：`main`，runtimeVersion policy `sdkVersion`（= `exposdk:58.0.0`）
  - 打开链接：`exp://u.expo.dev/de7fb33f-b144-4bcf-8023-813d23df70a6?runtime-version=exposdk%3A58.0.0&channel-name=main`
- 发布指令（云端环境里，Expo 金钥由环境的 Network secret 注入 `api.expo.dev`）：
  ```
  NODE_USE_ENV_PROXY=1 EXPO_TOKEN=dummy EXPO_NO_TELEMETRY=1 npx eas-cli@latest update --branch main --environment production --platform ios --non-interactive --message "..."
  ```
- 云端环境 "Ascend iPhone app (Expo)" 已开放：api.expo.dev、exp.host、u.expo.dev、expo.dev、storage.googleapis.com、media.canva.com、export-download.canva.com、image.pollinations.ai

## 档案
- `logic.js`：全部游戏规则（纯函数，可以用 Node 测试）。XP、等级（升到下一级需要 80+40×等级）、7 个形态（E/D/C/B/A/S/SS，LV 1/5/10/15/20/30/50）、验证制每日任务、突击检查、每周 BOSS、剧情解锁、存档迁移（v1→v2）。
- `story.js`：原创剧情 7 章 28 话、角色台词 `heroLine()`、10 个 BOSS。
- `App.js`：全部画面（全息系统面板风格、粒子背景、引导训练、剧情阅读器等）。
- `assets/chars/*.jpg`：7 个形态的角色图；`assets/bosses/b1-b10.jpg`：BOSS 图（用 Pollinations 免费生成，已裁掉水印）。
- 存档：AsyncStorage key `ascend.v1`（目前是 v2 结构），资料只存在手机本机。

## 已完成的功能
1. 动漫系统 UI、首页立绘、角色形态随等级进化、进化弹窗、形态图鉴
2. 验证制每日任务（不能手动打勾）：
   - 体能训练：引导训练，按钮要等 次数×1.6 秒才解锁，离开 App 即失败，次数随形态增加
   - 行走：读 iPhone 计步器（expo-sensors Pedometer），达标自动完成
   - 训练证明：只能用相机拍，存进证据相簿
   - 专注修炼：App 内计时
   - 短视频封印：20:00 后回报分钟数，上限 60→45→30→15→10（随天数递减）
   - 突击检查：每天 10:00–21:00 随机一次，限时 10 分钟，有本地通知
3. 困难模式惩罚、惩罚任务（50 下深蹲引导训练）
4. 取名、主线剧情（视觉小说）、角色台词、每周 BOSS 战（28 血，赢 +100 / 输 −50）

## 还没做 / 下一步
1. **组队功能（程式已完成，等 firebaseConfig）**：`guild.js`（Firestore REST，不用 SDK）、`firebaseConfig.js`（贴设定的地方，projectId 空白 = 公会卡片显示「尚未开通」）、`firestore.rules`（正式安全规则）。
   - 公会码 6 位（不含 0/O/1/I），最多 30 人；成员资料只有：名字、等级、XP、形态、今天完成几项、连续天数、全清天数、本周攻击数。照片和短视频分钟数不上传（规则也会拒绝多余字段）。
   - 公会 BOSS 用日历周（周一到周日），HP = 25 × 人数，击破后本周有出力的人可领 +60 XP（每周一次，存在本机 `S.team.claimed`）。
   - 本机存 `S.uid`、`S.team`；重新开始 66 天会保留公会。
   - 测试：`node tests/run-guild.mjs`（纯逻辑）；加 `FS_HOST=http://127.0.0.1:8080 FS_PROJECT=demo-ascend` 跑模拟器，或 `FS_PROJECT=<id> FS_KEY=<apiKey>` 跑真的 Firestore（规则要先贴上才会测到拒绝）。模拟器：`npm i -g firebase-tools`，`firebase emulators:start --only firestore --project demo-ascend`（firebase.json 指向 firestore.rules）。
   - 还没做：用真的 Firestore 测、发布到 Expo Go、把 firestore.rules 贴进 Firebase 控制台（测试模式 30 天后过期）。
2. 真机还没验证：计步器、相机、通知、动画、震动。
3. Expo Go 大约每 4 个月升级 SDK，到时候要升级项目，否则打不开。

## 设计原则
- 角色和剧情是原创"系统升级"类型，不照搬现成作品的角色、名字和画面
- 朋友也要用，朋友那边不能需要任何设置（装 Expo Go + 扫码即可）
- 每日任务都要有验证，不能靠自己打勾

## 测试
`node tests/test2.mjs`、`node tests/test3.mjs`（逻辑测试，要先把 logic.js 和 story.js 复制成 .mjs）。画面用 `npx expo export --platform web` 打包，再用 Playwright 模拟 iPhone 13 测试。
