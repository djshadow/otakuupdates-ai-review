// resources/js/Components/SelectorPickerModal.jsx
import React, { useEffect, useRef, useState } from 'react';

export default function SelectorPickerModal({ url, show, onClose, onPick }) {
  const iframeRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!show) return;
    setErr('');
    if (!url) {
      setErr('Enter a URL first.');
      return;
    }
    setLoading(true);

    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    fetch('/admin/selector/preview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': token,
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      body: JSON.stringify({ url }),
    })
      .then(async (r) => {
        if (!r.ok) {
          const t = await r.text();
          throw new Error(t || 'Preview request failed');
        }
        return r.json();
      })
      .then((json) => {
        setLoading(false);
        if (!json?.html) {
          setErr('No HTML returned from preview.');
          return;
        }
        // Compose srcdoc with our highlighter script
        const injected = buildSrcdoc(json.html);
        if (iframeRef.current) {
          iframeRef.current.srcdoc = injected;
        }
      })
      .catch((e) => {
        setLoading(false);
        setErr('Failed to load preview. ' + (e?.message || ''));
      });

    // listen for postMessage from iframe when user picks an element
    const onMsg = (ev) => {
      if (!ev?.data || ev.data?.type !== 'selectorPicked') return;
      onPick?.(ev.data.selector);
      onClose?.();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [show, url, onClose, onPick]);

  return (
    <div className={`modal ${show ? 'd-block' : ''}`} tabIndex="-1" style={{ background: 'rgba(0,0,0,.5)' }}>
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Visual Selector Picker</h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body" style={{ minHeight: 400 }}>
            {loading && <div className="text-muted">Loading preview…</div>}
            {err && <div className="alert alert-danger py-2">{err}</div>}
            <div className="border rounded overflow-hidden">
              <iframe
                ref={iframeRef}
                title="selector-preview"
                sandbox="allow-scripts allow-same-origin"
                style={{ width: '100%', height: 600, border: 0 }}
              />
            </div>
            <small className="text-muted d-block mt-2">
              Click an element in the preview to capture its CSS selector.
            </small>
          </div>
          <div className="modal-footer">
            <button className="btn btn-outline-secondary" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildSrcdoc(originalHtml) {
  const helper = `
<style>
  .__ou_hover_outline { outline: 2px solid #0d6efd !important; cursor: crosshair !important; }
</style>
<script>
(function(){
  function cssPath(el){
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    const parts = [];
    while (el && el.nodeType === 1 && parts.length < 5) {
      let sel = el.nodeName.toLowerCase();
      if (el.classList.length){
        sel += '.' + Array.from(el.classList).map(c => CSS.escape(c)).join('.');
      }
      const parent = el.parentElement;
      if (parent){
        const siblings = Array.from(parent.children).filter(x => x.nodeName === el.nodeName);
        if (siblings.length > 1){
          const idx = Array.from(parent.children).indexOf(el) + 1;
          sel += ':nth-child(' + idx + ')';
        }
      }
      parts.unshift(sel);
      if (el.id) break;
      el = el.parentElement;
    }
    return parts.join(' > ');
  }

  let last;
  document.addEventListener('mouseover', function(e){
    if (last) last.classList.remove('__ou_hover_outline');
    last = e.target;
    if (last) last.classList.add('__ou_hover_outline');
  }, true);

  document.addEventListener('mouseout', function(e){
    if (last) last.classList.remove('__ou_hover_outline');
    last = null;
  }, true);

  document.addEventListener('click', function(e){
    e.preventDefault();
    e.stopPropagation();
    const sel = cssPath(e.target);
    try { parent.postMessage({type:'selectorPicked', selector: sel}, '*'); } catch(_){}
  }, true);
})();
</script>
`;
  // Append our helper just before </body> (or at end)
  if (originalHtml.match(/<\/body>/i)) {
    return originalHtml.replace(/<\/body>/i, helper + '</body>');
  }
  return originalHtml + helper;
}
