# 视频导演 · Video Director

用一段文案、几份素材，做一条讲得清楚的产品短片。这是一个可以独立使用的 **Codex Skill**，内含分镜方法、明亮扁平几何动画风格、四位矢量人物、声音合成与本地视频导出工具。

你可以先要三张分镜，也可以直接要成片。制作时，动画交代来龙去脉，真实录屏展示关键操作。交付物包括 MP4、可编辑工程、字幕和检查结果。

## 发给 Codex 安装

复制这句话到 Codex，适合第一次使用的伙伴。

> 请从 https://github.com/iyou00/video-director 安装视频导演 Skill。把仓库克隆到我的 Codex 技能目录下，文件夹名为 video-director，保留 Git 方便以后更新。如果已有同名目录，先检查来源和本地修改，不要覆盖。按 README 检查依赖，并在另外的临时目录运行自带的 3.6 秒技术样例。

安装后新开一次对话。如果没有出现技能，重启 Codex 后再试。

## 做第一条片

把文案、录屏、品牌图和可用的旁白放在同一个项目文件夹。打开这个项目，试试下面的请求。

> 使用 $video-director，为这个文件夹里的产品制作一条 30 秒横屏介绍视频。重点讲一个功能。先检查素材，设计一个贯穿始终的物件，用录屏证明关键操作。输出 MP4、可编辑工程和检查说明，保留已有版本。

只想先看方向，也可以说“先给开场、关键操作和结果三张静帧，暂时不用渲染全片”。

## 自己安装与更新

默认安装位置是 ~/.codex/skills。使用自定义 CODEX_HOME 时，将下列路径中的 ~/.codex 换成实际目录。安装需要 Git。首次安装与以后更新分别执行对应命令。

**首次安装**

```sh
git clone https://github.com/iyou00/video-director.git "$HOME/.codex/skills/video-director"
```

**以后更新**

```sh
git -C "$HOME/.codex/skills/video-director" pull --ff-only
```

若更新提示有未合并的修改，先保存自己的更改。建议把影片工程放在技能路径之外，这样更新不会影响已制作的影片。也可[下载 ZIP](https://github.com/iyou00/video-director/archive/refs/heads/main.zip)，解压后把包含 SKILL.md 的那层文件夹改名为 video-director，放进技能目录。ZIP 安装需手动更新。

## 检查本机环境

编写分镜只需要能加载 Skill。使用内置工具生成视频时，需要 Node.js（建议 24）、FFmpeg 和 FFprobe、Chrome 或 Edge，以及 playwright-core 或 playwright。需要中文字体才能正确显示中文。已在 Windows 上用 Node.js 24 和 Chrome 进行基础测试。

```sh
node "$HOME/.codex/skills/video-director/scripts/director.cjs" doctor
```

如果提示缺少 playwright-core，先检查本机是否已有可用模块。需要单独安装时可以执行以下命令。

```sh
npm install --prefix "$HOME/.codex/skills/video-director" --no-save --package-lock=false playwright-core
```

## 跑一个技术样例

以下命令在当前工作目录创建 video-director-demo。请在技能目录之外运行，并选用尚不存在的目录名。演示动画展示一个小球沿弧线落下，带出人物和声音。

```sh
node "$HOME/.codex/skills/video-director/scripts/director.cjs" init video-director-demo
node "$HOME/.codex/skills/video-director/scripts/director.cjs" render video-director-demo
```

打开 `video-director-demo/build/master.mp4` 查看成片。相邻的 `master.jpg` 是连续帧预览，`master.qa.json` 记录帧数、声音和异常提示。渲染工具合成音乐与动效声，旁白可使用自己提供的音频。检查工具无法代替实际观看与试听。

## 继续了解

- [导演流程](SKILL.md) · 从一句核心承诺到镜头与证据。
- [三组分镜练习](references/cases.md) · 录音、绘图、素材整理三种讲法。
- [明亮扁平几何风格](references/bright-mg.md) · 配色、构图、动效和声音。
- [制作手册](references/production.md) · 录屏取景、字幕、混音、渲染、成片复核与新风格开发。

请使用有权使用的素材。分享自己的作品前，检查画面、声音和文件中是否包含个人信息。
