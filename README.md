# @fictionking/dsh-running-theme

把 DSH 对话里的过程显示换成**8 个 NPC**：谁在干活谁动，其余人显示空闲动画。

**小镇工坊**

![小镇工坊：8 个工位轮流从「空闲」切到「干活」](https://raw.githubusercontent.com/fictionking/dsh-running-theme/master/assets/preview-theme.webp)

**办公室**

![办公室：8 个工位轮流从「空闲」切到「干活」](https://raw.githubusercontent.com/fictionking/dsh-running-theme/master/assets/preview-office.webp)

*上面是两套内置主题在插件详情页里的自动演示（已加速）：思考、命令、文件、写入、搜索、网络、代理、计划依次亮起，每次空闲 → 干活。*

## 功能

- **运行行变场景**：「正在深度求索…」那一行换成当前主题的场景（街景、办公室……），8 个 NPC 站在各自的位置上——没有标签、计数和计时。正在跑的工位切到工作动画，其余人继续播空闲动画。
- **8 个工位**：思考、命令、文件、写入、搜索、网络、代理、计划。工具调用按类型落到对应工位；没有工具在跑时由「思考」值班。
- **工具调用行**：行首换成圆形工位头像，带状态点（完成绿、失败红、执行中闪烁）；执行中的调用切工作头像，点开可看参数、结果、耗时，也能查看调用详情或直接打开文件。
- **思考**：思考那一行、以及折叠的过程组标题，前面的图标都跟着当前活动换成工位头像。
- **主题**：背景、动画、头像、站位都能换。插件详情页里可以预览、切换、复制并编辑、新建和删除主题，切换后聊天区立即重绘。

## 安装

**npm（推荐）**

- 包名：`@fictionking/dsh-running-theme`
- npm 地址：<https://www.npmjs.com/package/@fictionking/dsh-running-theme>
- 在 DSH 的「插件」页，把包名填进安装框，点安装即可。

**GitHub**

- 仓库：<https://github.com/fictionking/dsh-running-theme>
- 每个版本会把同一份 npm 打包产物 `fictionking-dsh-running-theme-<版本>.tgz` 放到 [Releases](https://github.com/fictionking/dsh-running-theme/releases)，访问不了 npm 时可以用它离线安装。

需要 DeepSeek Harness `0.2.2-rc.1` 或更高版本，Web 版和桌面版都能用。

## 主题

- 自带两个主题：**小镇工坊**（商店街）和**办公室**（工位场景），空闲和干活各一套循环动画。
- 换风格：在插件详情页里选一个主题即可；也可以「新建主题」，上传背景、8 个工位的空闲/干活图和头像，拖动摆好位置（点选角色后可用 ← ↑ ↓ → 按钮微调：单击 1 像素、Shift 5 像素）；默认的「整体」分页可以单独把某个角色的空闲和干活站位一起平移、相对位置不变。还能给每个角色的空闲图、干活图分别缩放和左右反转，保存后立即生效。
- 内置主题只读，想改就「复制并编辑」，会生成一份可编辑、可删的副本。
- 想自己做主题：格式与步骤见 [assets/themes/README.md](assets/themes/README.md)。

## 许可

PolyForm Noncommercial 1.0.0：个人与非商业用途免费，商业用途需另行授权，详见 [LICENSE](LICENSE)。
