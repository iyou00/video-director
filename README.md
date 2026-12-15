# 视频导演 · Video Director

用一段文案、几份素材，做一条讲得清楚的产品短片。**视频导演是一套给 AI Agent 用的视频制作技能**，内含分镜方法、明亮扁平几何动画风格、四位矢量人物、声音合成与本地视频导出工具。

你可以先看三张分镜，也可以直接要成片。动画交代来龙去脉，真实录屏展示关键操作。交付物包括 MP4、可编辑工程、字幕和检查结果。

## 发给你的 AI Agent

把下面这段话复制给你常用的 AI Agent。

> 请帮我安装并试用视频导演 Skill，仓库地址是 https://github.com/iyou00/video-director 。
>
> 如果你支持安装 Skill，请按你的环境安装并保留 Git，方便以后更新。如果不支持，请把仓库下载到工作区，直接阅读根目录的 SKILL.md，按其中的流程工作。遇到同名目录，先检查来源和本地修改，别覆盖已有文件。
>
> 请按 README 检查依赖，在仓库外运行 3.6 秒样例，告诉我生成的视频在哪里。如果你不能执行本地命令，请说明限制，先帮我做分镜。

**目前已在 Codex 中完成安装和样例导出测试。** 其他 Agent 尚未逐一实测。只要能读取 [SKILL.md](SKILL.md)，就可以参考导演流程写分镜。要直接导出视频，Agent 还需要能读写项目文件、执行命令并启动本地浏览器。

## 做第一条片

把文案、录屏、品牌图和可用的旁白放进同一个项目文件夹。让 Agent 打开这个项目，试试下面的请求。

> 请按照视频导演的 SKILL.md，为这个文件夹里的产品制作一条 30 秒横屏介绍视频。重点讲一个功能。先检查素材，设计一个贯穿始终的物件，用录屏证明关键操作。输出 MP4、可编辑工程和检查说明，保留已有版本。

如果 Agent 没有自动找到技能，把下载好的 `video-director/SKILL.md` 一起发给它。在 Codex 里也可以直接用 `$video-director` 调用。

只想先看方向，可以说“先给开场、关键操作和结果三张静帧，暂时不用渲染全片”。

## 手动安装与更新

### 通用方式

在 Agent 能访问的工作区运行以下命令，然后让它读取 `video-director/SKILL.md`。请保留整个目录，制作时还会用到同目录下的脚本、风格和素材。

```sh
git clone https://github.com/iyou00/video-director.git
cd video-director
```

没有 Git 也可以[下载 ZIP](https://github.com/iyou00/video-director/archive/refs/heads/main.zip)，解压后打开包含 `SKILL.md` 的目录。ZIP 版本需要手动更新。

### Codex 安装方式

想在多个项目中使用 Codex 技能，可以直接克隆到技能目录。与上面的通用方式任选一种即可。自定义了 `CODEX_HOME` 时，将路径中的 `$HOME/.codex` 换成实际目录。

```sh
git clone https://github.com/iyou00/video-director.git "$HOME/.codex/skills/video-director"
cd "$HOME/.codex/skills/video-director"
```

安装后新开一次对话。如果没有出现技能，重启 Codex 后再试。

### 更新已克隆的版本

在包含 `SKILL.md` 的仓库根目录运行以下命令。若有本地修改，先保存自己的更改。影片工程建议放在仓库之外。

```sh
git pull --ff-only
```

## 检查本机环境

下方命令都在仓库根目录运行。导出视频需要 Node.js（建议 24）、FFmpeg 和 FFprobe、Chrome 或 Edge，以及 playwright-core 或 playwright。制作中文视频还需要本机有中文字体。样例已在 Windows、Node.js 24 和 Chrome 环境下测试。

```sh
node scripts/director.cjs doctor
```

如果提示缺少 playwright-core，先检查本机是否已有可用模块。需要单独安装时可以执行以下命令。

```sh
npm install --no-save --package-lock=false playwright-core
```

## 跑一个技术样例

以下命令会在仓库旁边创建 `video-director-demo` 文件夹。若同名目录已存在，请把两条命令里的目录名一起换掉。演示动画展示一个小球沿弧线落下，带出人物和声音。

```sh
node scripts/director.cjs init ../video-director-demo
node scripts/director.cjs render ../video-director-demo
```

打开 `../video-director-demo/build/master.mp4` 查看成片。相邻的 `master.jpg` 是连续帧预览，`master.qa.json` 记录帧数、声音和异常提示。渲染工具合成音乐与动效声，旁白可使用自己提供的音频。检查工具无法代替实际观看与试听。

## 继续了解

- [导演流程](SKILL.md) · 从一句核心承诺到镜头与证据。
- [三组分镜练习](references/cases.md) · 录音、绘图、素材整理三种讲法。
- [明亮扁平几何风格](references/bright-mg.md) · 配色、构图、动效和声音。
- [制作手册](references/production.md) · 录屏取景、字幕、混音、渲染、成片复核与新风格开发。

请使用有权使用的素材。分享自己的作品前，检查画面、声音和文件中是否包含个人信息。
