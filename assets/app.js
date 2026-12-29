'use strict';
const $=s=>document.querySelector(s), root=document.body.dataset.root;
const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
async function get(path,type='json'){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r[type]();}
// Only book-local HTML topics may become links; no arbitrary HTML or executable URLs.
const topicPattern=/^\[([^\]\r\n]+)\]\((html\/[\p{L}\p{N}\p{M}_.· -]+\.html)\)$/u;
function topicLink(markdown){const m=markdown.match(topicPattern);if(!m)return null;const a=node('a',m[1]);a.href=m[2];a.target='_blank';a.rel='noopener noreferrer';a.className='html-topic-link';return a}
function inline(el,txt){const chunks=txt.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]\r\n]+\]\(html\/[\p{L}\p{N}\p{M}_.· -]+\.html\))/gu);for(const c of chunks){if(c.startsWith('**')&&c.endsWith('**'))el.append(node('strong',c.slice(2,-2)));else if(c.startsWith('`')&&c.endsWith('`'))el.append(node('code',c.slice(1,-1)));else el.append(topicLink(c)||document.createTextNode(c));}return el}
function markdown(txt,container){container.replaceChildren();const lines=txt.split(/\r?\n/);let list=null,i=0,idx=0;for(;i<lines.length;i++){let l=lines[i].trim();if(!l){list=null;continue}if(/^\x60{3,}(?:[\w-]+)?$/.test(l)){list=null;const close=lines.findIndex((line,index)=>index>i&&/^\x60{3,}$/.test(line.trim()));if(close>i){const pre=node('pre');pre.append(node('code',lines.slice(i+1,close).join('\n')));container.append(pre);i=close;continue}}if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(l)){list=null;container.append(node('hr'));continue}if(/^>\s?/.test(l)){list=null;const quote=node('blockquote');while(i<lines.length&&/^>\s?/.test(lines[i].trim())){quote.append(inline(node('p'),lines[i].trim().replace(/^>\s?/,'')));i++}i--;container.append(quote);continue}let m=l.match(/^(#{1,3})\s+(.+)/);if(m){list=null;const h=node('h'+m[1].length,m[2]);h.id='section-'+(++idx);container.append(h);if(m[1].length>1){const a=node('a',m[2]);a.href='#'+h.id;$('#toc').append(a)}continue}
// The Markdown heading is bold rather than numbered, so existing chapter anchors stay stable.
if(idx<=1&&l==='**HTML 专题汇总**'&&container.querySelectorAll('h2[id],h3[id]').length===0){let p=i+1;while(p<lines.length&&!lines[p].trim())p++;const entries=[];while(p<lines.length){const item=lines[p].trim().match(/^-\s+(.+)$/);const link=item&&topicLink(item[1]);if(!link)break;entries.push(link);p++}if(entries.length){list=null;const panel=node('section');panel.className='html-topics';panel.setAttribute('aria-label','HTML 专题汇总');panel.append(node('strong','HTML 专题汇总'));const ul=node('ul');for(const link of entries){const li=node('li');li.append(link);ul.append(li)}panel.append(ul);container.append(panel);i=p-1;continue}}
if(l===':::steps'){list=null;const close=lines.findIndex((line,index)=>index>i&&line.trim()===':::');if(close>i){const blocks=lines.slice(i+1,close).join('\n').trim().split(/\n\s*\n/);const items=blocks.map(block=>{const parts=block.split('\n').map(s=>s.trim()).filter(Boolean);const mm=parts[0]?.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);return mm&&/^images\/[\p{L}\p{N}_. -]+\.(svg|png|webp|jpg|jpeg)$/u.test(mm[2])&&parts.length>=3?{alt:mm[1],src:mm[2],title:parts[1],desc:parts.slice(2)}:null;});if(items.length&&items.every(Boolean)){const panel=node('div');panel.className='visual-steps';panel.setAttribute('role','list');items.forEach((item,index)=>{if(index){const arrow=node('div','↓');arrow.className='visual-step-arrow';arrow.setAttribute('aria-hidden','true');panel.append(arrow)}const row=node('div');row.className='visual-step';row.setAttribute('role','listitem');const img=node('img');img.src=item.src;img.alt=item.alt;const body=node('div');body.className='visual-step-copy';body.append(inline(node('p'),item.title));for(const desc of item.desc)body.append(inline(node('p'),desc));row.append(img,body);panel.append(row)});container.append(panel);i=close;continue}}}
m=l.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);if(m){list=null;const img=node('img');img.alt=m[1];if(/^images\/[\p{L}\p{N}_. -]+\.(svg|png|webp|jpg|jpeg)$/u.test(m[2]))img.src=m[2];container.append(img);continue}
if(l.startsWith('|')){list=null;const table=node('table');let row=0;while(i<lines.length&&lines[i].trim().startsWith('|')){const parts=lines[i].trim().slice(1,-1).split('|').map(s=>s.trim());if(!parts.every(v=>/^:?-+:?$/.test(v))){const tr=node('tr');for(const p of parts)tr.append(inline(node(row===0?'th':'td'),p));table.append(tr);row++}i++}i--;container.append(table);continue}
m=l.match(/^(\d+\.|-)\s+(.*)/);if(m){const tag=m[1]==='-'?'ul':'ol';if(!list||list.tagName.toLowerCase()!==tag){list=node(tag);container.append(list)}list.append(inline(node('li'),m[2]));continue}list=null;container.append(inline(node('p'),l));}}
function initChapterNavigation(){
  const toc=$('#toc'), article=$('#markdown'), header=$('header');
  if(!toc||!article||!header)return;
  const headings=Array.from(article.querySelectorAll('h2[id],h3[id]'));
  // Group each heading with the text that belongs to it, without changing Markdown.
  const sections=[];
  for(const heading of headings){
    const section=node('section');section.className='chapter-section';
    heading.before(section);section.append(heading);
    while(section.nextElementSibling&&!section.nextElementSibling.matches('h2[id],h3[id]')){
      section.append(section.nextElementSibling);
    }
    sections.push(section);
  }
  const links=Array.from(toc.querySelectorAll('a'));
  let current=-1, queued=false;
  function selectChapter(index){
    if(index===current)return;
    if(current>=0){links[current].removeAttribute('aria-current');sections[current].classList.remove('chapter-current')}
    current=index;
    if(index<0)return;
    const link=links[index];link.setAttribute('aria-current','location');
    sections[index].classList.add('chapter-current');
    if(!matchMedia('(max-width: 700px)').matches){
      const box=toc.getBoundingClientRect(), item=link.getBoundingClientRect();
      if(item.top<box.top)toc.scrollTop-=box.top-item.top+8;
      else if(item.bottom>box.bottom)toc.scrollTop+=item.bottom-box.bottom+8;
    }
  }
  function readingOffset(){
    const height=header.getBoundingClientRect().height;
    return Math.round(Math.max(height+56,Math.min(window.innerHeight*.20,height+164)));
  }
  function syncChapter(){
    queued=false;
    const readingLine=readingOffset()+2;
    let index=-1;
    for(let i=0;i<headings.length;i++){
      if(headings[i].getBoundingClientRect().top<=readingLine)index=i;
      else break;
    }
    const page=document.scrollingElement;
    if(headings.length&&page.scrollTop>0&&page.scrollHeight-page.clientHeight-page.scrollTop<=3)index=headings.length-1;
    selectChapter(index);
  }
  function scheduleSync(){if(!queued){queued=true;requestAnimationFrame(syncChapter)}}
  window.addEventListener('scroll',scheduleSync,{passive:true});
  window.addEventListener('resize',scheduleSync);
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{updateOffset();scheduleSync()}).observe(article);
  const updateOffset=()=>{
    const gap=readingOffset();
    article.style.setProperty('--chapter-offset',gap+'px');
    toc.style.setProperty('--toc-offset',(header.getBoundingClientRect().height+66)+'px');
    const last=headings[headings.length-1];
    if(last){
      const contentBottom=sections[sections.length-1].getBoundingClientRect().bottom;
      const remaining=contentBottom-last.getBoundingClientRect().top;
      article.style.setProperty('--end-padding',Math.max(80,window.innerHeight-gap-remaining-parseFloat(getComputedStyle(article.parentElement).paddingBottom)+1)+'px');
    }
  };
  updateOffset();
  if(typeof ResizeObserver==='function')new ResizeObserver(updateOffset).observe(header);
  window.addEventListener('resize',updateOffset);
  let highlighted=null, animation=null;
  toc.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const heading=document.getElementById(link.hash.slice(1));
    if(!heading||!article.contains(heading))return;
    event.preventDefault();
    if(matchMedia('(max-width: 700px)').matches)$('aside details').open=false;
    updateOffset();
    heading.scrollIntoView({block:'start',behavior:'instant'});
    selectChapter(headings.indexOf(heading));
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    if(animation)animation.cancel();
    if(highlighted)highlighted.classList.remove('chapter-highlight');
    const section=sections[headings.indexOf(heading)];
    highlighted=section;
    section.classList.add('chapter-highlight');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    animation=section.animate(reduced?[{outlineColor:'var(--chapter-marker)',outlineOffset:'10px'},{outlineColor:'var(--chapter-marker)',outlineOffset:'10px'}]:[
      {outlineColor:'transparent',outlineOffset:'10px',offset:0},
      {outlineColor:'var(--chapter-marker)',outlineOffset:'10px',offset:.35},
      {outlineColor:'var(--chapter-marker)',outlineOffset:'10px',offset:.65},
      {outlineColor:'transparent',outlineOffset:'10px',offset:1}
    ],{duration:reduced?1200:650,iterations:reduced?1:2});
    animation.onfinish=()=>section.classList.remove('chapter-highlight');
  });
  if(location.hash){const heading=headings.find(h=>'#'+h.id===location.hash);if(heading)heading.scrollIntoView({block:'start',behavior:'instant'})}
  syncChapter();
}
function initBrandRefresh(){
  const brand=$('header .brand'), icon=brand?.querySelector('.brand-icon');
  if(!brand||!icon)return;
  const circle=node('span');circle.className='brand-ring';circle.setAttribute('aria-hidden','true');
  icon.before(circle);circle.append(icon);
  brand.title='点击返回书架，长按 1 秒强制更新当前页面';
  let pointer=null, frame=0, suppressClick=false, refreshing=false;
  const delay=250, duration=750;
  function reset(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;pointer=null;
    brand.classList.remove('brand-holding');
    brand.style.removeProperty('--hold-angle');
  }
  async function refresh(){
    refreshing=true;
    brand.setAttribute('aria-busy','true');
    const page=new URL(location.href);page.searchParams.set('_refresh',Date.now().toString());
    const assets=[...document.querySelectorAll('link[rel="stylesheet"],link[rel="icon"],script[src],img[src]')].map(el=>el.href||el.src);
    assets.push(new URL($('#markdown')?'README.md':root+'books.json',location.href).href);
    if($('#history'))assets.push(new URL(root+'commits.json',location.href).href);
    const urls=[...new Set(assets)].filter(url=>new URL(url).origin===location.origin);
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),2500);
    try{await Promise.allSettled(urls.map(url=>fetch(url,{cache:'reload',signal:controller.signal}).then(response=>response.arrayBuffer())))}finally{clearTimeout(timeout);location.replace(page.href)}
  }
  brand.addEventListener('pointerdown',event=>{
    if(event.button!==0||refreshing||!event.isPrimary)return;
    suppressClick=false;reset();pointer=event.pointerId;
    const start=performance.now();
    function step(now){
      if(pointer===null)return;
      if(now-start<delay){frame=requestAnimationFrame(step);return}
      brand.classList.add('brand-holding');
      const fraction=Math.min(1,(now-start-delay)/duration);
      brand.style.setProperty('--hold-angle',(fraction*360)+'deg');
      if(fraction<1){frame=requestAnimationFrame(step);return}
      suppressClick=true;pointer=null;frame=0;refresh();
    }
    frame=requestAnimationFrame(step);
  });
  for(const type of ['pointerup','pointercancel','pointerleave']){
    brand.addEventListener(type,event=>{if(pointer===event.pointerId)reset()});
  }
  window.addEventListener('blur',reset);
  brand.addEventListener('contextmenu',event=>{if(pointer!==null||refreshing)event.preventDefault()});
  brand.addEventListener('click',event=>{if(suppressClick||refreshing){event.preventDefault();event.stopImmediatePropagation();suppressClick=false}});
}
function initTheme(){
  const key='reading-library-theme';
  let mode='dark';
  try{const saved=localStorage.getItem(key);if(saved==='light'||saved==='dark')mode=saved}catch(e){}
  const header=$('header'); if(!header)return;
  const actions=node('div');actions.className='header-actions';
  const log=$('#logs');if(log)actions.append(log);
  const toggle=node('button');toggle.id='theme-toggle';toggle.type='button';
  function render(){document.documentElement.dataset.theme=mode;toggle.textContent=mode==='dark'?'☀ 浅色':'☾ 暗色';toggle.setAttribute('aria-label',mode==='dark'?'切换到浅色主题':'切换到暗色主题')}
  toggle.addEventListener('click',()=>{mode=mode==='dark'?'light':'dark';try{localStorage.setItem(key,mode)}catch(e){}render()});
  actions.append(toggle);header.append(actions);render();
}
initTheme();
initBrandRefresh();
async function init(){if($('#booklist')){const books=await get(root+'books.json');books.sort((a,b)=>(b.discussedAt||b.updated).localeCompare(a.discussedAt||a.updated)||a.title.localeCompare(b.title,'zh'));function render(){const q=$('#search').value.trim().toLowerCase();const results=books.filter(b=>(b.title+b.author).toLowerCase().includes(q));$('#count').textContent='共 '+results.length+' 本';$('#booklist').replaceChildren();for(const b of results){const a=node('a');a.className='book';a.href=root+b.path;a.append(node('strong',(b.discussedAt||b.updated).slice(0,10)+' 《'+b.title+'》'),node('span',b.author+' · '+b.category),node('span',b.summary));$('#booklist').append(a)}}$('#search').addEventListener('input',render);render();$('#logs').onclick=async()=>{const s=$('#history');s.hidden=!s.hidden;if(s.hidden)return;const c=$('#commits');c.textContent='加载中…';try{const commits=await get(root+'commits.json');c.replaceChildren();for(const x of commits){const d=node('div');d.className='log';d.append(node('strong',x.message),node('div',x.date));if(x.sha){const a=node('a',x.sha.slice(0,7));a.href='https://github.com/TaoPanfeng/book/commit/'+x.sha;d.append(a)}c.append(d)}}catch(e){c.textContent='当前站点尚未生成完整日志，可查看 GitHub 提交记录。'}s.scrollIntoView({behavior:'smooth'})}}else if($('#markdown')){markdown(await get('README.md','text'),$('#markdown'));if(matchMedia('(max-width: 700px)').matches)$('aside details').open=false;initChapterNavigation()}}init().catch(e=>{const el=$('#markdown')||$('#booklist');el.textContent='加载失败，请刷新页面。'+e.message});