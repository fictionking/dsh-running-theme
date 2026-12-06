# Themes

每个子目录就是一个主题，客户端只读 `registry.svg`，所以加主题 = 新建目录 + 写 `theme.json` + 放素材。

```
assets/themes/
  registry.svg           # 自动生成（内容是 JSON），不要手改
  <id>/
    theme.json
    scene.webp           # 背景图（已裁掉空白；可以是动图）
    idle/<tone>.webp     # 空闲图/动画（PNG 也可以，动画可选）
    work/<tone>.webp     # 干活图/动画（PNG 也可以）
    heads/<tone>.webp    # 列表圆形头像（PNG 也可以，动图可选）
    heads-work/<tone>.webp
    source-sheet.jpg     # 可选：原始九宫格，方便重切
```

`<tone>` 固定 8 个：`think`、`shell`、`read`、`write`、`search`、`web`、`agent`、`plan`。

## theme.json

```json
{
  "name": { "zh": "温馨小镇", "en": "Cozy Town", "ja": "どうぶつの森" },
  "description": {
    "zh": "8 位村民在小镇商店街上班，发呆和干活都在同一条街上。",
    "en": "Eight villagers work along a cozy shop street."
  },
  "default": true,
  "scene": "scene.webp",
  "aspect": 5.128,
  "assets": {
    "idle": "idle/{tone}.webp",
    "work": "work/{tone}.webp",
    "head": "heads/{tone}.webp",
    "headWork": "heads-work/{tone}.webp"
  },
  "slots": {
    "idle": {
      "think": { "left": 7, "bottom": 8, "height": 38 }
    },
    "work": {
      "think": { "left": 7, "bottom": 9, "height": 38 }
    }
  }
}
```

- `name` / `description`：每种语言一行，客户端按 `navigator.language` 取，缺省回退 `en` → `zh`。
- `default`：同一时间只应有一个 `true`；没有时选按目录名排序的第一个。
- `scene`：背景图文件名；`aspect` 是宽/高（我们的图是 1600×312 ≈ 5.128），决定 banner 高度。
- `assets`：素材路径模板，`{tone}` 会替换成上面 8 个工位；换主题时可以改子目录名。PNG / WebP 均可，静态图不需要动画。
- `slots.idle` / `slots.work`：人物在背景图里的位置，单位是百分比；`left` 是中心点，`bottom` 是脚底，`height` 是人物高度。8 个工位都要有，缺的会回退到 `idle` 或内置默认值。
- `npc`（可选）：`{ "<tone>": { "idle": { "scale": 1.2, "flip": true }, "work": { "scale": 1, "flip": false } } }`，空闲和干活各自独立，手工写主题时可以直接用；插件界面里的缩放/反转也写在 `npc` 里（按工位、按空闲/干活分），图片本身不改写。

## 加一个主题

1. 复制 `assets/themes/cozy-town` 成 `assets/themes/<新id>`。
2. 改 `theme.json` 的 `name`、`description`、`slots`（以及 `default: true`）。
3. 替换 `scene.webp`、`idle/`、`work/`、`heads/`、`heads-work/` 里的文件，文件名保持 `<tone>`；**PNG / WebP 都支持，动画不是必须的**（静态 PNG 也能用；路径写 `.webp` 但只放了 `.png` 时客户端会自动回退到 `.png`，反之亦然）。
4. 跑一次 `npm run themes`（或重启 DSH，Host 启动时会自动重建 `registry.svg`）。

想换回其它主题：把目标主题的 `default` 设为 `true`，其余改成 `false`，再跑 `npm run themes` / 重启。

也可以在 **插件详情页 → 主题** 里直接切换；「新建主题」支持上传背景、8 组空闲/干活/头像并拖动站位，保存后立即启用；每个角色的空闲图、干活图还能分别缩放和左右反转，这两项存在 `theme.json` 的 `npc` 里、渲染时应用。这种方式创建的是**本地主题**，由 Host 写到 `~/.dsh/inline-studio/themes/<id>/`，只在当前这台机器上生效；想提交进仓库或分享给别人，把这个目录拷到 `assets/themes/<id>/`，再跑一次 `npm run themes`。
