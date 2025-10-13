import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Link } from '@inertiajs/react';
import axios from 'axios';

// Ensure cookies + CSRF header are sent for same-origin POSTs
axios.defaults.withCredentials = true;
axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
if (csrf) axios.defaults.headers.common['X-CSRF-TOKEN'] = csrf;

const Info = ({ title }) => (
  <span className="ms-1 small text-muted" title={title} role="img" aria-label="info">ℹ️</span>
);

/* ===================== injected selector picker ===================== */
function injectedPickerScript() {
  return `
  (function(){
    try{
      const $d = document;
      const API = { mode: null, contextSel: null, contextEl: null };
      const CLS = {
        any:'__ou_mark',
        container:'__ou_mark--container',
        link:'__ou_mark--link',
        title:'__ou_mark--title',
        date:'__ou_mark--date',
        author:'__ou_mark--author',
        next:'__ou_mark--next',
        hover:'__ou_hover_box'
      };
      let hoverBox;

      function ensureHoverBox(){
        if(!hoverBox){
          hoverBox=$d.createElement('div');
          hoverBox.className=CLS.hover;
          Object.assign(hoverBox.style,{
            position:'absolute',pointerEvents:'none',border:'2px dashed #fb7185',
            background:'rgba(251,113,133,.08)',zIndex:2147483646,display:'none'
          });
          $d.documentElement.appendChild(hoverBox);
        }
      }
      function rect(el){const r=el.getBoundingClientRect();return {top:r.top+scrollY,left:r.left+scrollX,width:r.width,height:r.height}}
      function showHover(el){ ensureHoverBox(); const r=rect(el); Object.assign(hoverBox.style,{display:'block',top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'}); }
      function hideHover(){ if(hoverBox) hoverBox.style.display='none'; }

      const style=$d.createElement('style'); style.textContent=\`
        .\${CLS.any}{ outline:2px dashed #f59e0b; background:rgba(245,158,11,.08); }
        .\${CLS.container}{ outline-color:#ef4444; background:rgba(239,68,68,.08); }
        .\${CLS.link}{ outline-color:#0ea5e9; background:rgba(14,165,233,.08); }
        .\${CLS.title}{ outline-color:#22c55e; background:rgba(34,197,94,.08); }
        .\${CLS.date}{ outline-color:#a78bfa; background:rgba(167,139,250,.08); }
        .\${CLS.author}{ outline-color:#f43f5e; background:rgba(244,63,94,.08); }
        .\${CLS.next}{ outline-color:#9333ea; background:rgba(147,51,234,.10); }
      \`; $d.head.appendChild(style);

      function stomp(e){ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); }

      const UTILITY_RE = /^(?:container|row|col(?:-\\w+)*|grid|g-\\d+|flex|items-\\w+|justify-\\w+|content-\\w+|self-\\w+|text-\\w+|font-\\w+|leading-\\w+|tracking-\\w+|gap-\\d+|mt?-\\d+|mb?-\\d+|ml?-\\d+|mr?-\\d+|mx?-\\d+|my?-\\d+|pt?-\\d+|pb?-\\d+|pl?-\\d+|pr?-\\d+|px?-\\d+|py?-\\d+|w-\\w+|h-\\w+|min-\\w+|max-\\w+|hidden|sr-only|clearfix|d-\\w+|position-\\w+)$/i;
      const HASHY_RE   = /(^|\\b)(?:[a-z0-9]{7,}|[a-z]+[0-9]{3,}|[A-Z][a-z0-9]{6,})($|\\b)/;

      function goodClasses(list){
        const out=[];
        for(const c of list||[]){
          if(!c) continue;
          if(UTILITY_RE.test(c)) continue;
          if(HASHY_RE.test(c)) continue;
          out.push(c);
          if(out.length===2) break;
        }
        return out;
      }

      function count(sel, root){ try { return (root||$d).querySelectorAll(sel).length; } catch { return 0; } }

      function uniqueIdSelectorFor(el){
        const id = (el && el.id || '').trim();
        if(!id) return null;
        const sel = '#'+CSS.escape(id);
        return count(sel, $d) === 1 ? sel : null;
      }

      function nearestUniqueIdAncestor(node, stopAt){
        let n = node;
        let hops = 0;
        while(n && n !== (stopAt||$d.documentElement) && hops < 12){
          const idSel = uniqueIdSelectorFor(n);
          if(idSel) return { anchor:n, sel:idSel };
          n = n.parentElement; hops++;
        }
        return null;
      }

      function segmentFor(el){
        const tag = el.nodeName.toLowerCase();
        const cls = goodClasses(el.classList||[]);
        let seg = (tag==='div' ? '' : tag) + (cls.length ? cls.map(c=>'.'+CSS.escape(c)).join('') : '');
        seg = seg || tag;
        try{
          const sibs = Array.from(el.parentElement?.children||[]).filter(ch=>{
            if(ch.nodeName.toLowerCase() !== tag) return false;
            const g = goodClasses(ch.classList||[]);
            return g.join(' ') === cls.join(' ');
          });
          if(sibs.length > 1){
            const idx = sibs.indexOf(el) + 1;
            seg += ':nth-of-type('+idx+')';
          }
        }catch{}
        return seg;
      }

      function pathFromAncestor(ancestor, el){
        if(ancestor === el) return '';
        const parts=[];
        let n = el, hops=0;
        while(n && n !== ancestor && hops < 12){
          parts.unshift(segmentFor(n));
          n = n.parentElement;
          hops++;
        }
        return parts.join(' > ');
      }

      function compressSelector(sel, target){
        try{
          const parts = sel.split(/\\s*>\\s*/);
          if(parts.length <= 2) return sel;
          for(let i=1;i<parts.length-1;i++){
            if(/^div(?:[:.#]|$)/i.test(parts[i])){
              const cand = parts.slice(0,i).concat(parts.slice(i+1)).join(' > ');
              const nodes = $d.querySelectorAll(cand);
              if(nodes.length && Array.prototype.indexOf.call(nodes, target) !== -1){
                sel = cand; parts.splice(i,1); i--;
              }
            }
          }
        }catch{}
        return sel;
      }

      function buildBestSelector(el, contextRoot){
        if(contextRoot && contextRoot.contains(el)){
          const idAnc = nearestUniqueIdAncestor(contextRoot, $d.documentElement);
          if(idAnc){
            let rel = pathFromAncestor(contextRoot, el);
            let out = idAnc.sel + ' ' + pathFromAncestor(idAnc.anchor, contextRoot) + (rel ? ' > ' + rel : '');
            return compressSelector(out, el);
          }else{
            let rel = pathFromAncestor(contextRoot, el);
            rel = rel || segmentFor(el);
            return compressSelector(rel, el);
          }
        }
        const idNear = nearestUniqueIdAncestor(el, $d.documentElement);
        if(idNear){
          const rel = pathFromAncestor(idNear.anchor, el);
          const out = rel ? (idNear.sel + ' ' + rel) : idNear.sel;
          return compressSelector(out, el);
        }
        let n = el, chain=[], hops=0;
        while(n && n !== $d.documentElement && hops < 6){
          chain.unshift(segmentFor(n));
          if(goodClasses(n.classList||[]).length) break;
          n = n.parentElement; hops++;
        }
        return compressSelector(chain.join(' > '), el);
      }

      function prettyBreadcrumb(el){
        const parts=[]; let n=el;
        while(n&&n.nodeType===1&&n!==$d.documentElement){
          const tag=n.nodeName.toLowerCase();
          if(tag!=='html'&&tag!=='body') parts.unshift(tag);
          n=n.parentElement;
        }
        return parts.join(' > ');
      }

      function clearMarks(role){
        const roles=role?[role]:['container','link','title','date','author','next'];
        roles.forEach(r=>{
          $d.querySelectorAll('.'+CLS.any+'.'+CLS[r]).forEach(el=>el.classList.remove(CLS.any,CLS[r]));
        });
      }
      function markAll(sel, role){
        if(!sel) return 0;
        let count=0;
        try{ $d.querySelectorAll(sel).forEach(el=>{ el.classList.add(CLS.any, CLS[role]||CLS.link); count++; }); }catch{}
        return count;
      }

      $d.addEventListener('mouseover', e=>{
        if(!API.mode) return;
        const t = e.target;
        if(API.mode==='link' || API.mode==='next'){
          const a=t.closest('a');
          if(a){ showHover(a); return; }
        }
        showHover(t);
      }, true);
      $d.addEventListener('mouseout', ()=>{ if(API.mode) hideHover(); }, true);

      $d.addEventListener('click', function(e){
        if(!API.mode) return; e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation();
        let picked = e.target;
        if(API.mode==='link' || API.mode==='next'){
          const a=e.target.closest('a');
          if(!a) return;
          picked=a;
        }

        let selector='', pretty='';
        if(API.mode==='container'){
          selector = buildBestSelector(picked, null);
          pretty   = prettyBreadcrumb(picked);
        } else {
          selector = buildBestSelector(picked, API.contextEl||null);
          pretty   = prettyBreadcrumb(picked);
        }

        const a = picked.matches('a') ? picked : picked.closest('a');
        const href = a ? (a.getAttribute('data-ouhref') || a.getAttribute('href') || '') : '';

        window.parent.postMessage({ type:'ou.selector', role:API.mode, selector, pretty, href }, '*');
      }, true);

      ['mousedown','mouseup','auxclick','touchstart'].forEach(t=>{ $d.addEventListener(t,e=>{ if(API.mode){ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); } }, true); });

      window.addEventListener('message', function(ev){
        const msg=ev&&ev.data; if(!msg||!msg.type) return;
        if(msg.type==='ou.setPick'){ API.mode=msg.mode||null; }
        else if(msg.type==='ou.setContext'){
          API.contextSel=msg.selector||null;
          API.contextEl=API.contextSel?($d.querySelector(API.contextSel)||null):null;
        }
        else if(msg.type==='ou.highlight'){
          const {role,selector}=msg; clearMarks(role);
          const n=markAll(selector, role||'title');
          window.parent.postMessage({ type:'ou.highlighted', role, count:n }, '*');
        }
        else if(msg.type==='ou.clear'){
          clearMarks(); if(hoverBox) hoverBox.style.display='none'; API.mode=null;
        }
      }, false);
    }catch(e){}
  })();`;
}

/* ===================== series field defs ===================== */
const SERIES_FIELD_DEFS = [
  { k:'title_selector',               label:'Title (list page)',         hint:'Selector that matches each series title in the listing (ideally an <a>)', role:'title' },
  { k:'description_selector',         label:'Description',               hint:'Selector for synopsis on detail page', role:'title' },
  { k:'associated_names_selector',    label:'Associated Names',          hint:'Selector that contains alternative names', role:'title' },
  { k:'image_selector',               label:'Image',                     hint:'<img> on detail page; src will be read ("selector" or "selector@data-src")', role:'title' },
  { k:'type_selector',                label:'Type',                      hint:'Text such as novel / manga / anime', role:'title' },
  { k:'language_selector',            label:'Language',                  hint:'Language text (can be a link; clicking won’t navigate while picking)', role:'title' },
  { k:'authors_selector',             label:'Authors',                   hint:'Multiple values allowed; we’ll split by comma/line', role:'title' },
  { k:'artists_selector',             label:'Artists',                   hint:'Multiple values allowed; we’ll split by comma/line', role:'title' },
  { k:'year_selector',                label:'Year',                      hint:'Year text/number', role:'date' },
  { k:'status_in_coo_selector',       label:'Status in COO',             hint:'e.g. Ongoing / Completed', role:'date' },
  { k:'licensed_selector',            label:'Licensed (bool)',           hint:'Selector whose text says yes/no/true/false', role:'author' },
  { k:'completely_translated_selector',label:'Completely Translated (bool)', hint:'Selector whose text says yes/no/true/false', role:'author' },
  { k:'original_publisher_selector',  label:'Original Publisher / Producer', hint:'Publisher (novel/manga) or Producer (anime/drama)', role:'author' },
  { k:'english_publisher_selector',   label:'English Publisher / Producer',  hint:'Publisher (novel/manga) or Producer (anime/drama)', role:'author' },
  { k:'genres_selector',              label:'Genres (multi)',            hint:'Selector matching all genre chips/links', role:'author' },
  { k:'tags_selector',                label:'Tags (multi)',              hint:'Selector matching all tag chips/links', role:'author' },
];

export default function SourceForm({
  mode = 'create',
  initial = {},
  seriesOptions = [],
  groupOptions  = [],
  onSubmit,
}) {
  // defaults
  const defaults = {
    name: '', url: '', kind: 'html',
    target: 'releases', content_type: 'novel',
    interval: 20, active: true, backfill: false, rpm: 60,

    series_id: '', group_id: '', auto_approve: false,

    builder_mode: 'auto',

    // selectors (releases)
    article_container: '', link_selector: '', title_selector: '', date_selector: '', author_selector: '',

    // selectors (series)
    description_selector: '', associated_names_selector: '', image_selector: '', type_selector: '',
    language_selector: '', authors_selector: '', artists_selector: '', year_selector: '',
    status_in_coo_selector: '', licensed_selector: '', completely_translated_selector: '',
    original_publisher_selector: '', english_publisher_selector: '',
    original_producer_selector: '', english_producer_selector: '',
    genres_selector: '', tags_selector: '',

    rules_include: '', rules_exclude: '', rules_title_clean: '', rules_series_from_title: '', rules_aliases_text: '',

    // paging & backfill
    paging_mode: '', next_link_selector: '', page_url_template: '', backfill_max_pages: 5,

    // knobs used by runner
    items_per_run: 20,
    pages_per_run: 1,
    render_js: true,
    progressive_backfill: true,
  };

  const [form, setForm] = useState({ ...defaults, ...initial });

  const setData = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  // preview state
  const [previewUrl, setPreviewUrl] = useState(form.url || '');
  const [previewHtml, setPreviewHtml] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [pickingField, setPickingField] = useState(null);
  const iframeRef = useRef(null);
  const [serverItems, setServerItems] = useState([]);
  const [serverCount, setServerCount] = useState(0);
  const [testing, setTesting] = useState(false);
  const testTimer = useRef();
  const [hasLoadedDetail, setHasLoadedDetail] = useState(false);

  const isSeries = form.target === 'series';
  const manualGateOK = !!(form.article_container && form.link_selector);

  // convenience: open list page quickly
  const openListPage = () => {
    if (!form.url) return;
    setHasLoadedDetail(false);
    loadPreviewFor(form.url, { markDetail: false });
  };

  useEffect(() => {
    setPreviewUrl(form.url);
    setHasLoadedDetail(false);
  }, [form.url]);

  // message from picker
  useEffect(() => {
    function onMsg(ev){
      if (!ev?.data) return;
      if (ev.data.type === 'ou.selector') {
        const { selector, role, href } = ev.data;
        if (!pickingField) return;

        // guard: avoid tag/genre links as title picks on list
        const looksLikeTag = (u) => {
          if(!u) return false;
          try{
            const s=String(u).toLowerCase();
            return /\b(tag|tags|genre|genres|category|categories)\b/.test(s) ||
                   /[?&](tag|tags|genre|genres|category|categories)=/.test(s);
          }catch{ return false; }
        };

        const isPickingListTitle = (pickingField === 'title_selector');

        if (isSeries && isPickingListTitle && looksLikeTag(href)) {
          alert('That looks like a tag/genre link. Please pick the actual series title link.');
          return;
        }

        // write selector
        setData(pickingField, (selector || '').trim());

        // UX sugar: if user picked Next link selector but mode isn't set, default paging mode=selector
        if (pickingField === 'next_link_selector' && !form.paging_mode) {
          setData('paging_mode', 'selector');
        }

        // auto-open detail once after picking Title (series list)
        if (isSeries && isPickingListTitle && href && !hasLoadedDetail) {
          setPickingField(null);
          setHasLoadedDetail(true);
          setPreviewUrl(href);
          loadPreviewFor(href, { markDetail: true });
          return;
        }

        setPickingField(null);
        computeMatchesAndHighlight();
        scheduleTest();
      }
    }
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [pickingField, form.target, hasLoadedDetail, form.paging_mode, form.url]);

  // preview
  const loadPreviewFor = async (targetUrl, { markDetail = false } = {}) => {
    if (!targetUrl) return;
    setLoadingPreview(true);
    setPreviewHtml('');
    try{
      const { data } = await axios.post('/admin/selector/preview', {
        url: targetUrl,
        render_js: !!form.render_js,
      });
      const html = String(data.html||'').replace('</body>', `<script>${injectedPickerScript()}</script></body>`);
      setPreviewHtml(html);
      if (markDetail) setHasLoadedDetail(true);
    }catch(e){
      alert(e?.response?.data?.message || e?.message || 'Failed to load preview.');
    }finally{
      setLoadingPreview(false);
    }
  };
  const loadPreview = () => { setHasLoadedDetail(false); loadPreviewFor(previewUrl, { markDetail:false }); };

  // iframe helpers
  function iframeWin(){ return iframeRef.current?.contentWindow || null; }
  function postToIframe(type, payload={}){ const w=iframeWin(); if (w) w.postMessage({type, ...payload}, '*'); }
  function onIframeLoad(){ computeMatchesAndHighlight(); }
  function safeQuery(root, sel){ try { return sel ? root.querySelector(sel) : null; } catch { return null; } }

  // highlight matches inside preview
  function computeMatchesAndHighlight(){
    if (!iframeRef.current?.contentDocument) return;

    postToIframe('ou.clear', {});

    const doc = iframeRef.current.contentDocument;

    try{
      if (isSeries) {
        const tSel = (form.title_selector||'').trim();
        if (tSel){
          postToIframe('ou.highlight', { role:'title', selector: tSel });
        }
        SERIES_FIELD_DEFS.forEach(f=>{
          if(f.k==='title_selector') return;
          const s = (form[f.k]||'').trim();
          if(s) postToIframe('ou.highlight', { role:f.role, selector: s });
        });
      } else {
        const fields = {
          container: (form.article_container||'').trim(),
          link: (form.link_selector||'').trim(),
          title: (form.title_selector||'').trim(),
          date: (form.date_selector||'').trim(),
          author: (form.author_selector||'').trim(),
        };
        if(fields.container) postToIframe('ou.highlight', { role:'container', selector: fields.container });
        if(fields.link && fields.container) postToIframe('ou.highlight', { role:'link', selector: fields.container + ' ' + fields.link });
        if(fields.title) postToIframe('ou.highlight', { role:'title', selector: fields.title });
        if(fields.date && fields.container) postToIframe('ou.highlight', { role:'date', selector: fields.container + ' ' + fields.date });
        if(fields.author && fields.container) postToIframe('ou.highlight', { role:'author', selector: fields.container + ' ' + fields.author });
      }

      // NEW: highlight next-link if present (works on listing pages)
      const nSel = (form.next_link_selector || '').trim();
      if (nSel) postToIframe('ou.highlight', { role:'next', selector: nSel });
    }catch{}
  }

  function scheduleTest(){
    clearTimeout(testTimer.current);
    if(!form.url) return;
    testTimer.current = setTimeout(()=> { testFetch(); }, 500);
  }

  // re-test on changes (not strictly needed for next_link, but harmless)
  useEffect(()=>{
    scheduleTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    form.url, form.target, form.builder_mode, form.render_js,
    form.article_container, form.link_selector, form.title_selector, form.date_selector, form.author_selector,
    form.description_selector, form.associated_names_selector, form.image_selector, form.type_selector,
    form.language_selector, form.authors_selector, form.artists_selector, form.year_selector,
    form.status_in_coo_selector, form.licensed_selector, form.completely_translated_selector,
    form.original_publisher_selector, form.english_publisher_selector, form.genres_selector, form.tags_selector,
    form.next_link_selector
  ]);

  async function testFetch(){
    setTesting(true);
    setServerItems([]); setServerCount(0);
    try{
      const payload = {
        url: form.url,
        builder_mode: form.builder_mode,
        target: form.target || 'releases',
        fields_selectors: {
          container: form.article_container || null,
          link:      form.link_selector || null,
          title:     form.title_selector || null,
          date:      form.date_selector || null,
          author:    form.author_selector || null,
          description:         form.description_selector || null,
          associated_names:    form.associated_names_selector || null,
          image:               form.image_selector || null,
          type:                form.type_selector || null,
          language:            form.language_selector || null,
          authors:             form.authors_selector || null,
          artists:             form.artists_selector || null,
          year:                form.year_selector || null,
          status_in_coo:       form.status_in_coo_selector || null,
          licensed:            form.licensed_selector || null,
          completely_translated: form.completely_translated_selector || null,
          original_publisher:  form.original_publisher_selector || null,
          english_publisher:   form.english_publisher_selector || null,
          original_producer:   form.original_producer_selector || null,
          english_producer:    form.english_producer_selector || null,
          genres:              form.genres_selector || null,
          tags:                form.tags_selector || null,
        },
        render_js: !!form.render_js,
        limit: 10,
      };
      const { data } = await axios.post('/admin/selector/test', payload);
      const items = Array.isArray(data.items) ? data.items.slice(0,10) : [];
      setServerItems(items);
      setServerCount(data.count || (data.items?.length||0));
    }catch(e){
      alert(e?.response?.data?.message || e?.message || 'Server test failed.');
    }finally{
      setTesting(false);
    }
  }

  // pack rules JSON
  const packRules = () => {
    const aliases = {};
    (form.rules_aliases_text || '').split('\n').map(v=>v.trim()).filter(Boolean).forEach(line=>{
      const [k, ...rest] = line.split('=>');
      const v = (rest.join('=>')||'').trim();
      if(k && v) aliases[k.trim()] = v;
    });

    return {
      builder_mode: form.builder_mode,
      render_js: !!form.render_js,
      include: form.rules_include || undefined,
      exclude: form.rules_exclude || undefined,
      title_clean: form.rules_title_clean || undefined,
      series_from_title: form.rules_series_from_title || undefined,
      aliases: Object.keys(aliases).length ? aliases : undefined,

      items_per_run: Number(form.items_per_run)||20,
      pages_per_run: Number(form.pages_per_run)||1,
      progressive_backfill: !!form.progressive_backfill,

      fields_selectors: {
        container: form.article_container || null,
        link:      form.link_selector || null,
        title:     form.title_selector || null,
        date:      form.date_selector || null,
        author:    form.author_selector || null,
        description:         form.description_selector || null,
        associated_names:    form.associated_names_selector || null,
        image:               form.image_selector || null,
        type:                form.type_selector || null,
        language:            form.language_selector || null,
        authors:             form.authors_selector || null,
        artists:             form.artists_selector || null,
        year:                form.year_selector || null,
        status_in_coo:       form.status_in_coo_selector || null,
        licensed:            form.licensed_selector || null,
        completely_translated: form.completely_translated_selector || null,
        original_publisher:  form.original_publisher_selector || null,
        english_publisher:   form.english_publisher_selector || null,
        original_producer:   form.original_producer_selector || null,
        english_producer:    form.english_producer_selector || null,
        genres:              form.genres_selector || null,
        tags:                form.tags_selector || null,
      },
    };
  };

  // payload back to server
  const buildPayload = () => ({
    name: form.name,
    url: form.url,
    kind: form.kind,
    target: form.target || 'releases',
    content_type: form.content_type,
    interval: Number(form.interval)||20,
    active: !!form.active,
    backfill: !!form.backfill,
    rpm: form.rpm ? Number(form.rpm) : null,
    selector: form.article_container || null,
    rules: packRules(),
    paging_mode: form.paging_mode || null,
    next_link_selector: form.next_link_selector || null,      // <-- picked now
    page_url_template: form.page_url_template || null,
    backfill_max_pages: Number(form.backfill_max_pages)||1,
    series_id: form.target==='releases' && form.series_id ? Number(form.series_id) : null,
    group_id:  form.target==='releases' && form.group_id  ? Number(form.group_id)  : null,
    auto_approve: form.target==='releases' ? !!form.auto_approve : false,
  });

  const submit = (e) => {
    e.preventDefault();
    if (typeof onSubmit === 'function') onSubmit(buildPayload());
  };

  /* ============ tiny helper: a generic PickerButton ============ */
  const PickerButton = ({ fieldKey, mode, disabled, title, children }) => (
    <button
      type="button"
      className={`btn ${pickingField===fieldKey?'btn-primary':'btn-outline-primary'}`}
      disabled={disabled}
      title={title}
      onClick={()=>{
        const next = pickingField===fieldKey ? null : fieldKey;
        setPickingField(next);
        if (next) {
          if (mode === 'link' && form.article_container) {
            postToIframe('ou.setContext', { selector: form.article_container });
          }
          postToIframe('ou.setPick', { mode });
        } else {
          postToIframe('ou.clear', {});
        }
      }}
    >
      {pickingField===fieldKey ? 'Picking…' : (children || 'Pick')}
    </button>
  );

  return (
    <form onSubmit={submit}>
      <div className="row g-4">
        {/* LEFT */}
        <div className="col-12 col-xl-6">
          <div className="card">
            <div className="card-body">
              <div className="row g-3">

                <div className="col-12">
                  <label className="form-label">Source URL <Info title="List page (for series) or a releases page"/></label>
                  <div className="input-group">
                    <input className="form-control" value={form.url}
                      onChange={(e)=>setData('url', e.target.value)}
                      placeholder="https://site.com/list-or-feed" required />
                    <button type="button" className="btn btn-outline-secondary"
                      onClick={openListPage} disabled={!form.url || loadingPreview}>
                      {loadingPreview ? 'Opening…' : 'Open List'}
                    </button>
                    <button type="button" className="btn btn-outline-primary"
                      onClick={loadPreview} disabled={!previewUrl || loadingPreview}>
                      {loadingPreview ? 'Loading…' : 'Open Preview'}
                    </button>
                  </div>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Name</label>
                  <input className="form-control" value={form.name}
                    onChange={(e)=>setData('name', e.target.value)} required />
                </div>

                <div className="col-md-4">
                  <label className="form-label">Kind <Info title="HTML: scrape a web page. RSS: RSS/Atom."/></label>
                  <select className="form-select" value={form.kind}
                    onChange={(e)=>setData('kind', e.target.value)}>
                    <option value="html">HTML (Scrape)</option>
                    <option value="rss">RSS</option>
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Creates</label>
                  <select className="form-select" value={form.target}
                    onChange={(e)=>setData('target', e.target.value)}>
                    <option value="releases">Releases (Chapters)</option>
                    <option value="series">Series (Metadata)</option>
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label">Content</label>
                  <select className="form-select" value={form.content_type}
                    onChange={(e)=>setData('content_type', e.target.value)}>
                    <option value="novel">Novel</option>
                    <option value="anime">Anime</option>
                    <option value="manga">Manga</option>
                    <option value="drama">Drama</option>
                  </select>
                </div>

                {/* bindings (releases only) */}
                {form.target !== 'series' && (
                  <>
                    <div className="col-md-6">
                      <label className="form-label">Attach to Series</label>
                      <select className="form-select"
                        value={form.series_id || ''}
                        onChange={(e)=>setData('series_id', e.target.value || '')}>
                        <option value="">— None —</option>
                        {seriesOptions.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Attach to Group</label>
                      <select className="form-select"
                        value={form.group_id || ''}
                        onChange={(e)=>setData('group_id', e.target.value || '')}>
                        <option value="">— None —</option>
                        {groupOptions.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                    </div>
                    <div className="col-12">
                      <div className="form-check mt-1">
                        <input className="form-check-input" type="checkbox" id="autoApprove"
                          checked={!!form.auto_approve}
                          onChange={(e)=>setData('auto_approve', e.target.checked)} />
                        <label className="form-check-label" htmlFor="autoApprove">
                          Auto-approve new releases from this source
                        </label>
                      </div>
                    </div>
                  </>
                )}

                {/* schedule & throttle */}
                <div className="col-md-3">
                  <label className="form-label">Interval (mins)</label>
                  <input type="number" min="5" max="1440" className="form-control"
                    value={form.interval} onChange={(e)=>setData('interval', Number(e.target.value))} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Per-Host RPM <Info title="Max requests *per minute* to the same host. Controls speed, not how many items are processed per run."/></label>
                  <input type="number" className="form-control"
                    value={form.rpm} onChange={(e)=>setData('rpm', Number(e.target.value))} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Items per run <Info title="How many series/chapters to process on each run (your batch size)."/></label>
                  <input type="number" min="1" max="500" className="form-control"
                    value={form.items_per_run} onChange={(e)=>setData('items_per_run', Number(e.target.value))} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Pages per run <Info title="When progressive backfill is on, how many listing pages to crawl per run (helps go deeper over time)."/></label>
                  <input type="number" min="1" max="50" className="form-control"
                    value={form.pages_per_run} onChange={(e)=>setData('pages_per_run', Number(e.target.value))} />
                </div>

                <div className="col-md-6 d-flex align-items-end flex-wrap">
                  <div className="form-check me-3">
                    <input className="form-check-input" type="checkbox" id="active"
                      checked={!!form.active} onChange={(e)=>setData('active', e.target.checked)} />
                    <label className="form-check-label" htmlFor="active">Active</label>
                  </div>
                  <div className="form-check me-3">
                    <input className="form-check-input" type="checkbox" id="backfill"
                      checked={!!form.backfill} onChange={(e)=>setData('backfill', e.target.checked)} />
                    <label className="form-check-label" htmlFor="backfill">Backfill</label>
                  </div>
                  <div className="form-check me-3">
                    <input className="form-check-input" type="checkbox" id="renderJs"
                      checked={!!form.render_js} onChange={(e)=>setData('render_js', e.target.checked)} />
                    <label className="form-check-label" htmlFor="renderJs">Use headless browser (JS)</label>
                  </div>
                  <div className="form-check">
                    <input className="form-check-input" type="checkbox" id="progBackfill"
                      checked={!!form.progressive_backfill} onChange={(e)=>setData('progressive_backfill', e.target.checked)} />
                    <label className="form-check-label" htmlFor="progBackfill">
                      Progressive backfill across runs
                    </label>
                  </div>
                </div>

                {/* Builder tabs (releases only) */}
                {form.target !== 'series' && (
                  <div className="col-12">
                    <ul className="nav nav-tabs">
                      <li className="nav-item">
                        <button type="button"
                          className={`nav-link ${form.builder_mode==='auto' ? 'active' : ''}`}
                          onClick={()=>setData('builder_mode','auto')}>Auto</button>
                      </li>
                      <li className="nav-item">
                        <button type="button"
                          className={`nav-link ${form.builder_mode==='manual' ? 'active' : ''}`}
                          onClick={()=>setData('builder_mode','manual')}>Manual</button>
                      </li>
                    </ul>
                  </div>
                )}

                {/* Selectors */}
                {isSeries ? (
                  <>
                    <div className="col-12 text-muted small">
                      1) On the listing page, pick <strong>Title</strong> &nbsp;
                      2) (Optional) pick <strong>Next page link</strong> &nbsp;
                      3) We’ll open one detail page so you can pick the rest.
                    </div>

                    {/* Next page picker (works best on listing) */}
                    <div className="col-12">
                      <label className="form-label">
                        Next page link (CSS) <Info title="Click the pagination “Next” link on the LIST page to auto-fill this selector"/>
                      </label>
                      <div className="input-group">
                        <input
                          className="form-control"
                          placeholder=".pagination a.next"
                          value={form.next_link_selector}
                          onChange={(e)=>{ setData('next_link_selector', e.target.value); }}
                        />
                        <PickerButton
                          fieldKey="next_link_selector"
                          mode="next"
                          disabled={!previewHtml}
                          title="Pick the Next pagination link on the listing page"
                        >
                          Pick
                        </PickerButton>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={!previewHtml || !form.next_link_selector}
                          onClick={()=>postToIframe('ou.highlight',{ role:'next', selector: form.next_link_selector })}
                          title="Highlight matches"
                        >
                          Highlight
                        </button>
                      </div>
                      <div className="form-text">
                        Tip: use <em>Open List</em> to show the LIST page in the preview before picking.
                      </div>
                    </div>

                    {/* Title (list) */}
                    <div className="col-12">
                      <label className="form-label">
                        Title CSS Selector (list) <Info title="Matches each series title; ideally the anchor element"/>
                      </label>
                      <div className="input-group">
                        <input className="form-control"
                          value={form.title_selector}
                          onChange={(e)=>{ setData('title_selector', e.target.value); scheduleTest(); }} />
                        <PickerButton
                          fieldKey="title_selector"
                          mode="title"
                          disabled={!previewHtml}
                          title="Pick a title on the LIST page"
                        />
                      </div>
                    </div>

                    {/* Detail-page selectors */}
                    {SERIES_FIELD_DEFS.filter(f=>f.k!=='title_selector').map(f=>(
                      <div className="col-12" key={f.k}>
                        <label className="form-label">{f.label} <Info title={f.hint}/></label>
                        <div className="input-group">
                          <input className="form-control"
                            value={form[f.k]||''}
                            onChange={(e)=>{ setData(f.k, e.target.value); scheduleTest(); }} />
                          <PickerButton
                            fieldKey={f.k}
                            mode={f.role || 'title'}
                            disabled={!previewHtml}
                            title={`Pick: ${f.label}`}
                          />
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    {form.builder_mode === 'auto' ? (
                      <>
                        <div className="col-12 text-muted small">Click any article title in the preview.</div>
                        <div className="col-12">
                          <label className="form-label">Title CSS Selector</label>
                          <div className="input-group">
                            <input className="form-control"
                              value={form.title_selector}
                              onChange={(e)=>{ setData('title_selector', e.target.value); scheduleTest(); }} />
                            <PickerButton
                              fieldKey="title_selector"
                              mode="title"
                              disabled={!previewHtml}
                              title="Pick a title element"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="col-12">
                          <label className="form-label">Item container *</label>
                          <div className="input-group">
                            <input className="form-control" placeholder="li.card, article, .item"
                              value={form.article_container}
                              onChange={(e)=>{ setData('article_container', e.target.value); scheduleTest(); }} />
                            <PickerButton
                              fieldKey="article_container"
                              mode="container"
                              disabled={!previewHtml}
                              title="Pick the container for one item"
                            />
                          </div>
                        </div>

                        <div className="col-12">
                          <label className="form-label">Link *</label>
                          <div className="input-group">
                            <input className="form-control" placeholder="a, a.title, a.card-link"
                              value={form.link_selector}
                              onChange={(e)=>{ setData('link_selector', e.target.value); scheduleTest(); }} />
                            <button
                              type="button"
                              className={`btn ${pickingField==='link_selector'?'btn-primary':'btn-outline-primary'}`}
                              disabled={!previewHtml || !form.article_container}
                              title={!form.article_container ? 'Pick container first' : 'Pick the link inside the container'}
                              onClick={()=>{
                                const next = pickingField==='link_selector' ? null : 'link_selector';
                                setPickingField(next);
                                if (next) {
                                  postToIframe('ou.setContext', { selector: form.article_container });
                                  postToIframe('ou.setPick', { mode:'link' });
                                  postToIframe('ou.highlight', { role:'link', selector: form.article_container + ' a' });
                                } else {
                                  postToIframe('ou.clear',{});
                                }
                              }}
                            >
                              {pickingField==='link_selector'?'Picking…':'Pick'}
                            </button>
                          </div>
                        </div>

                        {[{k:'date_selector',label:'Date',hint:'(optional) date text'},{k:'author_selector',label:'Author',hint:'(optional) group/author'}].map(f=>(
                          <div className="col-12" key={f.k}>
                            <label className="form-label">{f.label} <Info title={f.hint}/></label>
                            <div className="input-group">
                              <input className="form-control"
                                value={form[f.k]||''}
                                onChange={(e)=>{ setData(f.k, e.target.value); scheduleTest(); }} />
                              <PickerButton
                                fieldKey={f.k}
                                mode={f.k.startsWith('date') ? 'date' : 'author'}
                                disabled={!previewHtml || !manualGateOK}
                                title={!manualGateOK ? 'Pick container & link first' : `Pick: ${f.label}`}
                              />
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </>
                )}

                {/* rules include/exclude etc. */}
                <div className="col-12">
                  <label className="form-label">Include (regex) <Info title="Only URLs matching this regex are allowed"/></label>
                  <input className="form-control" value={form.rules_include}
                    onChange={(e)=>setData('rules_include', e.target.value)} />
                </div>
                <div className="col-12">
                  <label className="form-label">Exclude (regex) <Info title="URLs matching this regex are rejected"/></label>
                  <input className="form-control" value={form.rules_exclude}
                    onChange={(e)=>setData('rules_exclude', e.target.value)} />
                </div>
                <div className="col-12">
                  <label className="form-label">Title clean (regex replace)</label>
                  <input className="form-control" value={form.rules_title_clean}
                    onChange={(e)=>setData('rules_title_clean', e.target.value)} />
                </div>
                {isSeries && (
                  <div className="col-12">
                    <label className="form-label">Infer series from title (regex)</label>
                    <input className="form-control" value={form.rules_series_from_title}
                      onChange={(e)=>setData('rules_series_from_title', e.target.value)} />
                  </div>
                )}
                <div className="col-12">
                  <label className="form-label">Aliases (one per line: A=&gt;B)</label>
                  <textarea className="form-control" rows={3}
                    value={form.rules_aliases_text}
                    onChange={(e)=>setData('rules_aliases_text', e.target.value)} />
                </div>

                {/* paging/backfill */}
                <div className="col-md-4">
                  <label className="form-label">Paging mode</label>
                  <select className="form-select" value={form.paging_mode}
                    onChange={(e)=>setData('paging_mode', e.target.value)}>
                    <option value="">— none —</option>
                    <option value="selector">Follow a “next” link</option>
                    <option value="template">URL template</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Next link selector</label>
                  <div className="input-group">
                    <input className="form-control" placeholder=".pagination a.next"
                      value={form.next_link_selector}
                      onChange={(e)=>setData('next_link_selector', e.target.value)} />
                    <PickerButton
                      fieldKey="next_link_selector"
                      mode="next"
                      disabled={!previewHtml}
                      title="Pick the Next pagination link on the listing page"
                    />
                  </div>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Page URL template</label>
                  <input className="form-control" placeholder="https://site.com/list?page={page}"
                    value={form.page_url_template}
                    onChange={(e)=>setData('page_url_template', e.target.value)} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Backfill max pages (per run if not progressive)</label>
                  <input type="number" className="form-control" min="1" max="1000"
                    value={form.backfill_max_pages}
                    onChange={(e)=>setData('backfill_max_pages', Number(e.target.value))} />
                </div>

                {/* server test */}
                <div className="col-12 d-flex align-items-center gap-2">
                  <button type="button" className="btn btn-outline-secondary" onClick={testFetch} disabled={!form.url || testing}>
                    {testing ? 'Testing…' : 'Test fetch (server)'}
                  </button>
                  <span className="small text-muted">Shows up to 10 items.</span>
                </div>
                {serverItems.length > 0 && (
                  <div className="col-12">
                    <div className="card">
                      <div className="card-header">Server test results ({serverCount})</div>
                      <div className="card-body p-0">
                        <ul className="list-group list-group-flush">
                          {serverItems.map((m, i)=>(
                            <li key={i} className="list-group-item">
                              <div className="fw-semibold">{m.title || '(no title)'}</div>
                              {isSeries ? (
                                <>
                                  {m.type && <div className="small text-muted">Type: {m.type}</div>}
                                  {m.language && <div className="small text-muted">Lang: {m.language}</div>}
                                  {m.description && <div className="small text-muted">{m.description}</div>}
                                </>
                              ) : (
                                <>
                                  {m.date && <div className="small text-muted">{m.date}</div>}
                                  {m.author && <div className="small text-muted">By {m.author}</div>}
                                </>
                              )}
                              {m.url && <a href={m.url} target="_blank" rel="noreferrer" className="small">{m.url}</a>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            <div className="card-footer d-flex justify-content-between">
              <button type="submit" className={`btn ${mode==='create'?'btn-success':'btn-primary'}`}>
                {mode==='create' ? 'Create' : 'Update'}
              </button>
              <Link href="/admin/sources" className="btn btn-outline-secondary">Cancel</Link>
            </div>
          </div>
        </div>

        {/* RIGHT: Preview */}
        <div className="col-12 col-xl-6">
          <div className="card">
            <div className="card-header d-flex align-items-center justify-content-between">
              <span>Preview</span>
              <div className="d-flex align-items-center gap-2">
                <input className="form-control form-control-sm" style={{width: 360}}
                  placeholder="Paste list or detail URL to pick"
                  value={previewUrl} onChange={(e)=>setPreviewUrl(e.target.value)} />
                <div className="form-check ms-2">
                  <input className="form-check-input" type="checkbox" id="useHeadless"
                    checked={!!form.render_js} onChange={(e)=>setData('render_js', e.target.checked)} />
                  <label className="form-check-label small" htmlFor="useHeadless">Use headless browser (JS)</label>
                </div>
                <button type="button" className="btn btn-sm btn-outline-primary"
                  onClick={loadPreview} disabled={!previewUrl || loadingPreview}>
                  {loadingPreview ? 'Loading…' : 'Load'}
                </button>
              </div>
            </div>
            <div className="card-body p-0" style={{height: 560, overflow:'hidden'}}>
              {previewHtml ? (
                <iframe
                  title="Preview"
                  style={{border:0, width:'100%', height:'100%'}}
                  sandbox="allow-scripts allow-same-origin"
                  srcDoc={previewHtml}
                  onLoad={onIframeLoad}
                  ref={iframeRef}
                />
              ) : (
                <div className="d-flex align-items-center justify-content-center text-muted" style={{height:'100%'}}>
                  Load a page to start picking selectors
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </form>
  );
}
