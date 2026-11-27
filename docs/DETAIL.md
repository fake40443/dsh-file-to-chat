# File to Chat

Send files and folders from the workspace file tree straight into the conversation, without typing an `@` path by hand.

## What it adds

- **Send to chat (right-click)** — right-click any file or folder in the right-sidebar file tree and choose **Send to chat** / **Send folder to chat**. The file appears in the input box as an atomic `@` reference (or a folder reference with a trailing slash), ready to send.

- **Drag to chat** — drag a file row out of the file tree and drop it onto the input box. The file is added the same way the composer already accepts file drops: as an `@` reference when it sits inside the current workspace, or as an upload when it does not.

## Notes and limits

- References resolve against the active session's workspace root; a file outside the workspace root is uploaded instead of referenced.
- Folders are inserted as an `@folder/` reference. Dragging a folder is not wired; use right-click for folders.
- Drag relies on the Desktop native file transfer; in a plain Web tab a dropped file uploads rather than becoming an `@` reference.
- Paths containing whitespace use the quoted `@"path with spaces"` form automatically.