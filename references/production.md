# 制作手册

## 建一个独立工程

需要现代 Node.js（可先用版本 24）、支持 libx264 的 FFmpeg、FFprobe、Chrome 或 Edge，以及 playwright-core 或 playwright。工具不下载媒体，不调用外部服务。CLI 的路径相对于本技能根目录；项目内的素材路径相对于工程目录。下例使用 PowerShell，安装位置不同时从实际 SKILL.md 所在处定位工具。

```powershell
$kit = Join-Path $HOME '.codex/skills/video-director'
$run = Join-Path $kit 'scripts/director.cjs'
$proj = Join-Path $PWD '产品短片-v01'
node $run doctor
node $run init $proj bright-mg
```

- doctor 查询依赖，真正启动无头浏览器要到 board、check、preview 或 render。工具可用 FFMPEG_PATH、FFPROBE_PATH、CHROME_PATH 指定可执行文件，用 PLAYWRIGHT_CORE_PATH 指向模块目录。会自动寻找本机 Codex 环境中可用的通用浏览器模块。有多个环境时优先复用可用依赖。若遇到系统程序 EPERM，根据当前执行环境申请对应的运行权限。
- init 要求目标目录尚不存在。它复制所选风格、通用画布和接入页，创建 media 目录。工程内的 3.6 秒小球是技术样例。制作新片时重写 plan.json、scene.js 和乐谱。不要在技能目录内做具体影片。修订完成品先开新版本目录，保留原片与上版工程。
- 把有权使用的录音、品牌矢量图、实录等放在工程 media 内。只读查看原始文件。用 node $run inspect "素材路径" 看媒体参数。视频可再传一个不存在的 JPG 路径以生成抽样图。抽样图可能含隐私，只供本地检查。按时间核对录屏中实际出现的操作、确认步骤与结果，避免仅凭文件名猜内容。

## 把分镜落到 plan.json

保留实际 JSON，不写注释。先看 [可运行样例](../assets/styles/bright-mg/plan.json)。所有时间为秒，0 表示成片起点。

| 字段 | 规则 |
|---|---|
| width / height / fps / duration | 偶数尺寸、整数帧率，时长乘帧率是整数。默认样例为横屏 1080p |
| beats | 事件名映射到唯一的绝对秒数，范围为 0 到片尾之前。同类动作分别命名，如 type1、type2、type3 |
| shots | 第一镜从 0 开始，后续依序写 id、at。id 对应 scene.js 函数名，at 可用事件名或秒数。下一镜 at 决定本镜结束 |
| transition / blend | 写在进入的镜头上，省略为切镜。bright-mg 支持 iris 或 sweep，blend 是以切点为中心的总时长。iris 可加 origin 数组指定起点坐标，tint 用六位十六进制颜色 |
| cues | 每行依序为起始秒、结束秒、单行文本、可选的原文强调词。各行不重叠。自动写出 build/captions.srt 作为工程中间文件。正式导出另存与纯视频同名的 UTF-8 SRT，空数组表示没有口播字幕 |
| images | 名称到图片路径的映射，建议本地 PNG、JPG 或自带尺寸的 SVG。先解码再绘制 |
| clips | 只抽用到的短录屏段，避免整段转 PNG。先统一旋转方向。记录裁切前的原片信息与所选原片时段 |
| audio / silent | 配音、乐谱、效果和混音参数。明确要全静音时用顶层 silent 为 true |

下面是可按需放进计划的两项。数字为取景示例，必须用实测值替换。

```json
{
  "images":{"mark":"media/logo.png"},
  "clips":[
    {"id":"proof","file":"media/capture.mp4","from":12.4,"duration":3,"fps":30,
     "crop":[120,80,1280,720],"masks":[[80,120,240,48]]}
  ]
}
```

所有矩形按左上 x、y、宽、高排列。crop 用原片像素，masks **用裁后像素**，先盖住隐私再把 PNG 写到缓存。静态遮挡遇到滚动会失效，须拆段、改变遮挡范围或先可靠脱敏。复查片段首尾及移动中的每个敏感字段。源素材和检查缓存单独保管，不随公开成片发送。

## 绘制 scene.js

[通用画布](../assets/stage.js) 从计划选择镜头并加载本地素材。[风格绘制](../assets/styles/bright-mg/style.js) 提供背景、转场、字幕和绘制工具。[样例场景](../assets/styles/bright-mg/scene.js) 演示两个镜头如何共用时间表。

全片不绘制左上角小标题和角标。旧工程要查找共用标签函数及全部调用，尤其是进入录屏、切换图表与返回动画的地方。口播文本只走 plan.json 的 cues 和 style.caption，避免把字幕直接画进 scene.js、贴图或素材底片。标志、主标题、图表文字、必要的情节对白由场景绘制。

每个镜头是 window.scenes 中的一个函数，可异步。参数包含画布上下文 g、绝对秒 t、本镜经过时间 local、当前镜头 shot、计划 p、事件表 b、图片表 images、异步取帧函数 frame。过渡期间前后镜都按绝对时间重绘，下一镜的 local 最小为 0。多镜共用的动作用 t 与同一条轨迹计算。禁止按帧累加、使用系统时间或未固定的随机序列。保存和还原局部变换。图形、文字、路径均应能独立改动。

以下函数可接入已有 window.scenes。假定计划中已有上面的 proof 片段，并定义了实际操作落点事件 press。红橙圈的坐标在裁后画面测量，随镜头移动。镜头进入多久显示录屏，就要核对多久的帧。越界时取首尾帧，别让无意的停帧进入成片。

```js
window.scenes.operation = async ({g,t,b,local,frame}) => {
  const {screen,ease,C}=window.look
  const img=await frame('proof',local)
  const u=ease(local/.64)
  const xy=screen(g,img,[170,70,1580,800],[240*u,150*u,1280-400*u,720-225*u])
  const elapsed=t-b.press
  if(elapsed>=0 && elapsed<.34){
    const [x,y]=xy(820,482)
    g.save()
    g.globalAlpha=1-elapsed/.34
    g.strokeStyle=C.orange
    g.lineWidth=7
    g.beginPath()
    g.arc(x,y,24+120*elapsed,0,Math.PI*2)
    g.stroke()
    g.restore()
  }
}
```

bright-mg 提供 look.C 色板、dot 圆、label 字、face 头像、screen 等比取景、ease 平滑变速、pop 轻回弹。face(g,编号,x,y,半径,t,笑容,说话,圆底色) 用编号 0 到 3，笑容和说话用 0 到 1。替换角色时保留当前项目的视线、朝向与角色身份关系。自行画出这条片特有的物件及运动，避免把素材全部装入相同圆框。

## 声音与口播

- 先听指定原声，记下有效起止点和重音。没有指定旁白时按需求选择已有获准音源、可用的语音工具或音乐加字幕。此套件接收已有音轨，不内置语音模型。需要真人或指定声音且素材缺失时，说明缺口，先完成可独立推进的部分。
- audio.voice 为从片头对齐的原录音路径。voiceFrom 和 voiceTo 只控制哪些时段进入混音，保留原速、原来的时间位置。要移位或重剪时，先制作与成片时间轴同起点的旁白母带，再让 voice 指向它。片长之外的声音会被截断，先确认没有吞字。按语义标记旧、新口播的对应秒数，相邻锚点内做线性映射，同时更新镜头、字幕与事件。视觉落点优先手调。试听最后一句和其后直到文件结束的声音。确认有额外提示音、平台播报或生成说明时，直接把 voiceTo 设在有效尾音之后、提示之前，必要时缩短 fadeOut。声段紧邻时先单独剪好旁白母带。裁点以本条实际录音为准，不能套固定秒数或仅按静音猜测。原始录音不改，清除附加提示对应的字幕和片尾文字。复听完整版末尾，确认尾音完整、没有残音，配乐仍能自然收束。
- audio.compose 为 true 时读取工程的 [score.cjs](../assets/styles/bright-mg/score.cjs)，可直接改乐句。bpm 为速度，soft 是成对的起止事件名，按小节起点减配。指定 audio.music 文件时优先使用它，先确认长度和使用权。voiceDb、musicDb、fxDb 调整分轨增益，duckDb 控制口播时音乐降低多少，通常为负数。target 默认为 −16 LUFS。
- audio.effects 的键匹配 beats，值可写 click、paper、pop、ding、sweep、cheer，或如 ["pop",-0.3] 指定左右位置，取值 −1 至 1。quietAt 填事件名，效果轨提前 0.18 秒渐退，到该事件后安静。音乐仍按片长收尾。需要新的动作声时用 [合成器](../scripts/instruments.cjs) 在工程乐谱中编写，按相同的 beats 触发。

## 看样、导出和复查

下例采用技术样例的时间，正式制作换成本片的关键秒数。所有输出都在工程 build 中。board、check 和 preview 可加 --clean 隐藏字幕，预览视频同时去掉声音。

```powershell
node $run prepare $proj
node $run board $proj "0.65,1.53,1.73,1.93,2.45" --clean
node $run check $proj "0.4,1.73,2.45"
node $run mix $proj
node $run preview $proj 0.25 2.85
node $run render $proj master
node $run verify $proj "build/master.mp4"
node $run verify $proj "build/master-clean.mp4" --clean
```

- prepare 抽帧并导出字幕。board 生成 PNG，省略时间默认取各镜中点。check 跳到别的时刻再跳回，比对画面是否完全一致。它只能发现不确定的绘制，不能代替检查连续运动。preview 输出不超过 960 宽、15 fps 的预览。实录小字、转场闪帧与音画细节按完整分辨率和实际帧率复查。
- mix 写 48 kHz 双声道 mix.wav。preview 和 render 会重建所需素材与混音。render 默认一次导出三件文件，也可将 master 换成由英文、数字、连字符或下划线组成的名称。已存在同名视频或交付字幕时改用新名称。
  - build/master.mp4 是完整版，含口播字幕和混音。
  - build/master-clean.mp4 是全分辨率纯视频，保留动画、品牌和录屏，去除全部音轨和口播字幕。它和完整版共用逐帧时间线。不能用低分辨率 preview 或只给完整版静音来替代。
  - build/master-clean.srt 是独立 UTF-8 字幕，含完整口播和毫秒时间码。没有字幕条目时不生成空白外挂文件。交付重命名后，纯视频与 SRT 文件名主体保持一致。检查纯视频画面时关闭播放器自动加载的外挂字幕。
  - 单独导出完整版用 render 的 --full-only，单独导出纯视频与 SRT 用 --clean。用户指定无背景音乐但保留配音和音效时，关闭 audio.compose 并移除 audio.music，仍按有声版混音。要变更已交付版本，先建新版本工程。
- render 为每版自动运行 verify。独立复查可指定最终交付文件的绝对路径，纯视频加 --clean 核对单视频流及同名 SRT 和时间线的一致性。选择有口播的同一帧比对两版，确认去掉了口播字幕，未误删业务内容。检查 SRT 首句、末句、中文编码和时间轴。读取同名 .qa.json 与 .jpg。核对帧数与音轨，检查 warnings、errors、blank、alerts、stuck、cuts 指向的时段。静帧或快切需结合上下文判断。若有对齐的录音和字幕，matching 逐句检验最终混音与原声在 ±3 毫秒内的波形相关度。相关度低时核实原声版本、偏移和混音遮盖。它不能判断读音或文案正确性。
- 在用户要求的输出位置另存新文件，核对交付文件与复核文件一致。记录本次工程路径、实际素材来源、缺失部分、示意段、结果和复现命令。不要把技术样例、原始隐私素材或测试数据混进成片。

## 新增风格

1. 保留通用的导演决策、事件、素材、声音、导出和复核。给新风格取独立短名，在 assets/styles 下另建同名目录。命令 init 的第三个参数就是目录名，无需改命令行代码。
2. 新目录提供 plan.json、scene.js、style.js、cast.js 和 score.cjs。可用已有风格作接口参照。保留 window.scenes 和 window.look 的 background、transition、caption 接口。transition 返回带 path 的对象和可选的 edge(g)。不需要人物时让 cast.js 提供该风格自己的物件。音色、造型、镜头、字幕、转场、光线和节奏可全部重写。若制作方式不同，可替换绘制环节并沿用分镜与验收方法。
3. 在 references 写同名风格卡，说明适用情形、分镜参考、识别特征、容易失手的地方与检查办法。在 SKILL.md 的风格选择处加入口。做探索时可交付同一主题的开场、关键证据、收束三帧和约 15 秒动作试样，按用户指定的验证方式推进。选定后只把可复用规则归入对应风格。不要把单一产品的商标、配音和数据写进默认工程。
