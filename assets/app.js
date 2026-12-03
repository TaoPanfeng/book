'use strict';
const $=s=>document.querySelector(s), root=document.body.dataset.root;
const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
async function get(path,type='json'){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r[type]();}
function inline(el,txt){const chunks=txt.split(/(\*\*[^*]+\*\*)/g);for(const c of chunks){if(c.startsWith('**')&&c.endsWith('**'))el.append(node('strong',c.slice(2,-2)));else el.append(document.createTextNode(c));}return el}
function markdown(txt,container){container.replaceChildren();const lines=txt.split(/\r?\n/);let list=null,i=0,idx=0;for(;i<lines.length;i++){let l=lines[i].trim();if(!l){list=null;continue}let m=l.match(/^(#{1,3})\s+(.+)/);if(m){list=null;const h=node('h'+m[1].length,m[2]);h.id='section-'+(++idx);container.append(h);if(m[1].length>1){const a=node('a',m[2]);a.href='#'+h.id;$('#toc').append(a)}continue}
m=l.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);if(m){list=null;const img=node('img');img.alt=m[1];if(/^images\/[\p{L}\p{N}_. -]+\.(svg|png|webp|jpg|jpeg)$/u.test(m[2]))img.src=m[2];container.append(img);continue}
if(l.startsWith('|')){list=null;const table=node('table');let row=0;while(i<lines.length&&lines[i].trim().startsWith('|')){const parts=lines[i].trim().slice(1,-1).split('|').map(s=>s.trim());if(!parts.every(v=>/^:?-+:?$/.test(v))){const tr=node('tr');for(const p of parts)tr.append(inline(node(row===0?'th':'td'),p));table.append(tr);row++}i++}i--;container.append(table);continue}
m=l.match(/^(\d+\.|-)\s+(.*)/);if(m){const tag=m[1]==='-'?'ul':'ol';if(!list||list.tagName.toLowerCase()!==tag){list=node(tag);container.append(list)}list.append(inline(node('li'),m[2]));continue}list=null;container.append(inline(node('p'),l));}}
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
async function init(){if($('#booklist')){const books=await get(root+'books.json');books.sort((a,b)=>(b.discussedAt||b.updated).localeCompare(a.discussedAt||a.updated)||a.title.localeCompare(b.title,'zh'));function render(){const q=$('#search').value.trim().toLowerCase();const results=books.filter(b=>(b.title+b.author).toLowerCase().includes(q));$('#count').textContent='共 '+results.length+' 本';$('#booklist').replaceChildren();for(const b of results){const a=node('a');a.className='book';a.href=root+b.path;a.append(node('strong',(b.discussedAt||b.updated).slice(0,10)+' 《'+b.title+'》'),node('span',b.author+' · '+b.category),node('span',b.summary));$('#booklist').append(a)}}$('#search').addEventListener('input',render);render();$('#logs').onclick=async()=>{const s=$('#history');s.hidden=!s.hidden;if(s.hidden)return;const c=$('#commits');c.textContent='加载中…';try{const commits=await get(root+'commits.json');c.replaceChildren();for(const x of commits){const d=node('div');d.className='log';d.append(node('strong',x.message),node('div',x.date));if(x.sha){const a=node('a',x.sha.slice(0,7));a.href='https://github.com/TaoPanfeng/book/commit/'+x.sha;d.append(a)}c.append(d)}}catch(e){c.textContent='当前站点尚未生成完整日志，可查看 GitHub 提交记录。'}s.scrollIntoView({behavior:'smooth'})}}else if($('#markdown')){markdown(await get('README.md','text'),$('#markdown'));if(matchMedia('(max-width: 700px)').matches)$('aside details').open=false}}init().catch(e=>{const el=$('#markdown')||$('#booklist');el.textContent='加载失败，请刷新页面。'+e.message});