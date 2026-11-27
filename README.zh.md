# File to Chat（文件到对话）

把右侧工作区文件树里的文件/文件夹直接送进对话输入框——不用再手打 `@` 路径。

[English](README.md) | 中文

## 功能

- **右键「发送到对话」**——在右侧工作区文件树里，右键任意文件或文件夹，选择「发送到对话 / 发送文件夹到对话」。文件会以原子 `@` 引用的形式插入输入框（文件夹带尾部斜杠），和你从 `@` 补全菜单里选出来的效果完全一致。可以连续添加多个文件。
- **拖拽到输入框**——把文件树里的文件行直接拖到输入框上。走 DSH 现成的拖放处理：当前工作区内的文件变成 `@` 引用，工作区外的文件走上传。

## 安装

这是一个本地 DSH 插件包（bundle）。在 DeepSeek Harness 里：**插件 → 添加插件 → 选择本目录**（`dsh-file-to-chat`），或者用插件管理器指向本文件夹的绝对路径安装。

需要标准的 Web/Desktop profile（`dsh-base` + `dsh-web-app`）；在 DSH `0.2.2-rc.5` 上开发并验证。

## 使用

1. 打开右侧边栏的工作区文件面板。
2. 右键文件 →「发送到对话」；或把文件行拖到输入框上。
3. 引用出现在输入框里，直接发送即可。

## 说明与限制

- 引用按当前会话的工作区根目录解析。
- 文件夹通过右键插入为 `@文件夹/` 引用；文件夹拖拽暂未接入。
- 含空格的路径自动使用引号形式 `@"路径 带空格"`。
- 拖拽依赖桌面版（Desktop）的原生文件传输；纯浏览器标签页里拖入的文件会走上传而不是 `@` 引用。

## 实现要点（给维护者）

- 右键动作通过 `ctx.contextMenus.register` 挂到 `file` / `directory` 目标族上，图标经 `contextMenu.icon` 槽位注册（自绘内联 SVG，不 import 任何 Harness Client 包）。
- 插入走框架公开的 bail 事件：`actx.bail(actx, 'slash/input-insert-reference', { reference, span })`，span 来自 `input.actions.captureInsertion()`（检测坐标 + 实时修订号）。注意必须用 `bail` 而不是 `emit`（emit 丢弃返回值），且第一个参数要传会话作用域 `actx`。
- 拖拽通过委托式 DOM 增强实现（给 `[data-files-entry="file"]` 行加 `draggable` + `dragstart`），经 `ctx.fileDrag.actions.prepare` 准备原生传输。文件树本身没有拖拽扩展点，这部分属于过渡方案。

## 许可

MIT