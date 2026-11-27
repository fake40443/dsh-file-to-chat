window.__ModuleLoader__.load({
  id: '@local/dsh-file-to-chat',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /**
     * Self-contained 16px line-art "send to chat" glyph (arrow into a box),
     * drawn inline so this bundle never imports a Harness icon package.
     */
    function SendIcon(props) {
      return h('svg', {
        viewBox: '0 0 16 16', width: 16, height: 16,
        fill: 'none', 'aria-hidden': true,
        className: props && props.className,
      },
        h('path', {
          d: 'M1.5 8.5h9.5M8 5.5 11 8.5 8 11.5',
          stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
        h('rect', { x: 1.5, y: 2, width: 11, height: 12, rx: 2, stroke: 'currentColor', strokeWidth: 1.25 }),
      );
    }

    /** Workspace-relative path -> atomic `@path` / `@"path with spaces"` mention. */
    function fileMention(candidate) {
      const path = candidate.kind === 'directory' ? `${candidate.path}/` : candidate.path;
      // eslint-disable-next-line no-control-regex
      if (/[\u0000-\u001f\u007f-\u009f"]/u.test(path)) return undefined;
      const quoted = /\s/u.test(path);
      if (!quoted) return `@${path}`;
      if (candidate.kind === 'directory') return `@"${path}`;
      return `@"${path}"`;
    }

    /** Final non-empty segment of a workspace path. */
    function nameOf(path) {
      const trimmed = String(path).replace(/[\\/]+$/u, '');
      const cut = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1;
      return trimmed.slice(cut);
    }

    /** Authenticated app file URL for an absolute workspace path, mirroring `fileMediaUrl`. */
    function fileMediaUrl(abs) {
      const base = typeof document !== 'undefined' ? document.baseURI : '';
      if (!/^https?:/u.test(base) && !base.startsWith('dsh-app://app/')) return undefined;
      if (!/^[A-Za-z]:[/\\]/u.test(abs) && !abs.startsWith('/') && !abs.startsWith('\\\\')) return undefined;
      // eslint-disable-next-line no-control-regex
      if (/[\u0000-\u001f\u007f]/u.test(abs)) return undefined;
      try { return new URL(`api/file?path=${encodeURIComponent(abs)}`, base).href; } catch (_e) { return undefined; }
    }

    return {
      inject: ['slots'],
      apply(rootCtx) {
        rootCtx.inject(
          ['contextMenus', 'fileDrag', 'sessions', 'conversation', 'locale', 'slots'],
          (ctx) => {
            const dictionaries = {
              zh: {
                'menu.sendToChat': '发送到对话',
                'menu.sendFolderToChat': '发送文件夹到对话',
                'menu.failed': '无法添加到对话',
                'drag.start': '拖动到输入框以添加文件',
              },
              en: {
                'menu.sendToChat': 'Send to chat',
                'menu.sendFolderToChat': 'Send folder to chat',
                'menu.failed': 'Could not add to chat',
                'drag.start': 'Drag to the input box to add this file',
              },
            };
            ctx.effect(() => ctx.locale.register('fileToChat', dictionaries), 'file-to-chat: dictionaries');
            const t = ctx.locale.bind('fileToChat');

            // Register the menu glyph once for both file and folder actions.
            ctx.effect(() => ctx.slots.inject('contextMenu.icon', function* () {
              yield ctx.slots.register({ name: 'contextMenu.icon', key: 'file-to-chat.send' }, SendIcon);
            }), 'file-to-chat: icon');

            /** Append an atomic file/folder reference to the target session's draft. */
            function insertReference(sessionId, candidate, label) {
              const actx = ctx.sessions.scope(sessionId);
              if (!actx) { ctx.contextMenus.notify(t('menu.failed'), false); return; }
              const mention = fileMention(candidate);
              if (mention === undefined) { ctx.contextMenus.notify(t('menu.failed'), false); return; }
              let span;
              try {
                const input = ctx.conversation.input.for(actx);
                // The editor's own insertion span (detect-coordinate caret + live
                // revision). Using InputState.draft.length would be wrong: that is
                // the clipboard projection, where each reference chip expands to
                // its full text, so its length diverges from the editor's detect
                // coordinates once a chip is present — which is exactly why a
                // second quick right-click failed. captureInsertion() returns the
                // real span and revision every time.
                if (typeof input.actions === 'object' && typeof input.actions.captureInsertion === 'function') {
                  span = input.actions.captureInsertion();
                } else {
                  span = undefined;
                }
              } catch (_error) { span = undefined; }
              if (span === undefined || span.draftRev === undefined) {
                ctx.contextMenus.notify(t('menu.failed'), false);
                return;
              }
              const reference = {
                source: 'reference',
                ref: mention,
                label,
                appearance: candidate.kind === 'directory' ? 'folder' : 'file',
                clipboardText: mention,
              };
              // Dispatch exactly like the framework's own trigger controller:
              // `bail` (not `emit` — emit discards listener return values) with
              // the session scope as the dispatch receiver, so only this
              // session's composer applies the edit and we get its true/false.
              const applied = actx.bail(actx, 'slash/input-insert-reference', { reference, span });
              if (applied !== true) ctx.contextMenus.notify(t('menu.failed'), false);
            }

            // --- Right-click "Send to chat" -----------------------------------
            ctx.effect(() => ctx.contextMenus.register({
              id: 'file-to-chat.file', target: 'file', order: 50,
              resolve: ({ sessionId, path }) => [{
                id: 'send-to-chat',
                label: t('menu.sendToChat'),
                icon: { key: 'file-to-chat.send' },
                failureLabel: t('menu.failed'),
                run: () => insertReference(sessionId, { path, kind: 'file' }, nameOf(path)),
              }],
            }), 'file-to-chat: file menu');

            ctx.effect(() => ctx.contextMenus.register({
              id: 'file-to-chat.directory', target: 'directory', order: 50,
              resolve: ({ sessionId, path }) => {
                const trimmed = String(path).replace(/[\\/]+$/u, '');
                return [{
                  id: 'send-to-chat',
                  label: t('menu.sendFolderToChat'),
                  icon: { key: 'file-to-chat.send' },
                  failureLabel: t('menu.failed'),
                  run: () => insertReference(sessionId, { path: trimmed, kind: 'directory' }, nameOf(trimmed) + '/'),
                }];
              },
            }), 'file-to-chat: directory menu');

            // --- Drag a file row into the composer -----------------------------
            function startDrag(event) {
              const el = event.target instanceof Element ? event.target : null;
              if (!el) return;
              const row = el.closest('[data-files-entry="file"][data-files-path]');
              if (!row) return;
              const abs = row.getAttribute('data-files-path') || '';
              if (abs === '') return;
              event.preventDefault();
              event.stopPropagation();
              const name = nameOf(abs);
              const controller = new AbortController();
              row.addEventListener('dragend', () => controller.abort(), { once: true });
              const url = fileMediaUrl(abs);
              const source = url === undefined
                ? { kind: 'blob', blob: new Blob([abs], { type: 'text/plain' }), name, mediaType: 'text/plain' }
                : { kind: 'url', url, name, mediaType: '' };
              void ctx.fileDrag.actions.prepare(source, controller.signal).then((prepared) => {
                if (event.dataTransfer) {
                  event.dataTransfer.effectAllowed = 'copy';
                  prepared.start(event.dataTransfer, row);
                } else {
                  prepared.release();
                }
              }).catch(() => { ctx.fileDrag.actions.reportFailure(); });
            }

            ctx.effect(() => {
              if (typeof document === 'undefined') return undefined;
              if (document.body.hasAttribute('data-file-to-chat-drag')) return undefined;
              document.body.setAttribute('data-file-to-chat-drag', '1');
              const arm = () => {
                for (const row of document.querySelectorAll('[data-files-entry="file"][data-files-path]')) row.setAttribute('draggable', 'true');
              };
              const observer = new MutationObserver(arm);
              observer.observe(document.body, { childList: true, subtree: true });
              const timer = setInterval(arm, 1500);
              document.addEventListener('dragstart', startDrag, true);
              return () => {
                observer.disconnect();
                clearInterval(timer);
                document.removeEventListener('dragstart', startDrag, true);
                document.body.removeAttribute('data-file-to-chat-drag');
              };
            }, 'file-to-chat: drag arm');
          },
        );
      },
    };
  },
});