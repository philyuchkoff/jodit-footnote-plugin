(function () {
  'use strict';

  if (typeof Jodit === 'undefined') return;

  /**
   * Jodit Footnote Plugin
   * Adds a toolbar button to insert numbered footnotes.
   * In-text references are linked to a footnotes list at the bottom.
   *
   * Usage:
   *   <script src="jodit-footnote.js"></script>
   *   Jodit.make('#editor', {
   *     buttons: ['footnote', /* other buttons */]
   *   });
   */
  Jodit.defaultOptions.controls.blockquote = {
    icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16"><path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z" fill="currentColor"/></svg>',
    tooltip: 'Quote',
    exec: function (editor) {
      editor.s.commitStyle({ element: 'blockquote' });
      editor.synchronizeValues();
    },
    isActive: function (editor) {
      var current = editor.s.current();
      if (!current) return false;
      var el = current;
      while (el && el !== editor.editor) {
        if (el.nodeName === 'BLOCKQUOTE') return true;
        el = el.parentNode;
      }
      return false;
    }
  };

  Jodit.defaultOptions.controls.footnote = {
    icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16"><path d="M3 5h18v2H3V5zm0 4h14v2H3V9zm0 4h18v2H3v-2zm0 4h10v2H3v-2zm15 0.5l2 2 2-2M17 17l3 4 3-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    tooltip: 'Insert footnote',
    exec: function (editor) {
      var num = getNextNumber(editor);
      var dialog = editor.dlg({ resizable: false });
      var doc = document;

      var wrap = doc.createElement('div');
      wrap.style.cssText = 'padding:12px;min-width:320px;';

      var label = doc.createElement('label');
      label.textContent = 'Footnote text:';
      label.style.cssText = 'display:block;font-weight:600;margin-bottom:8px;color:#2C5778;font-size:14px;';

      var textarea = doc.createElement('textarea');
      textarea.style.cssText = 'width:100%;min-height:100px;padding:10px;border:1px solid #DCE5ED;border-radius:8px;font-family:inherit;font-size:14px;box-sizing:border-box;';
      textarea.placeholder = 'Enter footnote content\u2026';

      textarea.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          submit();
        }
      });

      var footer = doc.createElement('div');
      footer.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;margin-top:12px;';

      var cancelBtn = doc.createElement('button');
      cancelBtn.textContent = 'Cancel';
      cancelBtn.style.cssText = 'padding:8px 20px;border:1px solid #DCE5ED;border-radius:6px;cursor:pointer;font-size:14px;background:#fff;color:#2C5778;';
      cancelBtn.addEventListener('click', function () { close(); });

      var insertBtn = doc.createElement('button');
      insertBtn.textContent = 'Insert';
      insertBtn.style.cssText = 'padding:8px 24px;background:#2C5778;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;';
      insertBtn.addEventListener('click', submit);

      footer.appendChild(cancelBtn);
      footer.appendChild(insertBtn);
      wrap.appendChild(label);
      wrap.appendChild(textarea);
      wrap.appendChild(footer);

      dialog.setContent(wrap);
      dialog.open();

      editor.async.requestIdleCallback(function () {
        textarea.focus();
      });

      function close() {
        dialog.close();
        editor.s.focus();
      }

      function submit() {
        var text = textarea.value.trim();
        if (!text) { textarea.focus(); return; }

        var n = getNextNumber(editor);
        var refId = 'fnref-' + n;
        var fnId = 'fn-' + n;
        var cre = editor.c;
        var ed = editor.editor;

        // Insert in-text reference
        var sup = cre.element('sup');
        sup.id = refId;
        sup.className = 'footnote-ref';
        var a = cre.element('a');
        a.href = '#' + fnId;
        a.textContent = String(n);
        sup.appendChild(a);

        if (editor.s.range.collapsed) {
          sup.appendChild(cre.text('\u00A0'));
        }
        editor.s.insertNode(sup, false, false);

        // Create footnotes list if missing
        var list = ed.querySelector('ol.footnotes');
        if (!list) {
          list = cre.element('ol');
          list.className = 'footnotes';
          var hr = cre.element('hr');
          hr.className = 'footnotes-separator';
          ed.appendChild(hr);
          ed.appendChild(list);
        }

        // Add footnote item
        var item = cre.element('li');
        item.id = fnId;
        item.className = 'footnote-item';
        var backLink = cre.element('a');
        backLink.href = '#' + refId;
        backLink.textContent = '\u21A9\uFE0E';
        backLink.className = 'footnote-back';
        backLink.setAttribute('aria-label', 'Back');
        item.appendChild(backLink);
        item.appendChild(cre.text(' ' + text));
        list.appendChild(item);

        close();
      }
    }
  };

  function getNextNumber(editor) {
    var existing = editor.editor.querySelectorAll('.footnote-ref a');
    var max = 0;
    for (var i = 0; i < existing.length; i++) {
      var n = parseInt(existing[i].textContent, 10);
      if (!isNaN(n) && n > max) max = n;
    }
    return max + 1;
  }
})();
