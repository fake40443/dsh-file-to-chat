# File to Chat

Send files and folders from the workspace file tree straight into the chat composer — no more typing `@` paths by hand.

English | [中文](README.zh.md)

## Features

- **Send to chat (right-click)** — right-click any file or folder in the workspace file tree and choose **Send to chat** / **Send folder to chat**. It is inserted into the composer as an atomic `@` reference (folders get a trailing slash), exactly like picking it from the `@` menu. Multiple files can be added one after another.
- **Drag to chat** — drag a file row out of the file tree onto the input box. The composer's existing drop handling takes over: files inside the current workspace become `@` references, files outside it are uploaded.

## Install

This is a local DSH bundle. In DeepSeek Harness: **Plugins → Add plugin → choose this directory** (`dsh-file-to-chat`), or install it with the plugin manager pointing at the absolute path of this folder.

Requires the standard Web/Desktop profile (`dsh-base` + `dsh-web-app`); developed and verified against DSH `0.2.2-rc.5`.

## Usage

1. Open the workspace files panel in the right sidebar.
2. Right-click a file → **Send to chat**; or drag a file row onto the composer.
3. The reference chip appears in the input box, ready to send.

## Notes and limits

- References resolve against the active session's workspace root.
- Folders are inserted as `@folder/` references via right-click; dragging folders is not wired.
- Paths containing whitespace automatically use the quoted `@"path with spaces"` form.
- Drag relies on the Desktop native file transfer; in a plain Web tab a dropped file uploads instead of becoming an `@` reference.

## License

MIT