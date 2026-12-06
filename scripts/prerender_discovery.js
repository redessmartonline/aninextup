// Build crawlable discovery lists from the same index and date rules as the UI.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const model=require('../assets/release-model.js');
const newsDates=require('../assets/news-dates.js');
const weeklyEpisodes=require('../assets/weekly-episodes.js');
const verifiedBroadcasts=require('../assets/verified-broadcasts.js');
const modelVersion=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/release-model.js'))).digest('hex').slice(0,16);
const newsDatesVersion=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/news-dates.js'))).digest('hex').slice(0,16);
const dataSource=fs.readFileSync(path.join(root,'assets/data.js'),'utf8');
const dataVersion=crypto.createHash('sha256').update(dataSource).digest('hex').slice(0,16);
const appVersion=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/app.js'))).digest('hex').slice(0,16);
const weeklyDataVersion=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/weekly-episodes.js'))).digest('hex').slice(0,16);
const weeklyUiVersion=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/weekly-episodes-ui.js'))).digest('hex').slice(0,16);
const sandbox={window:{}};vm.runInNewContext(dataSource,sandbox);
const data=sandbox.window.ANINEXTUP_DATA;
const now=process.env.ANINEXTUP_NOW?new Date(process.env.ANINEXTUP_NOW):new Date();
const ctx=model.context(now,data.site.timezone);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state=a=>a.status==='month-confirmed'?'MONTH CONFIRMED':a.status==='tba'?'DATE TBA':'CONFIRMED';
const date=a=>a.date?new Date(a.date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'2-digit'}).toUpperCase():(a.dateLabel||'DATE TBA').toUpperCase();
function card(a,full=false,showImage=true){
  return `<a class="${full?'card story':'mini'} data-card visual-card" href="${escape(a.article)}">${showImage&&a.image?`<img src="${escape(a.image)}" alt="${escape(a.title)}" loading="lazy">`:''}<div class="visual-body"><b>${escape(date(a))}</b><small class="status">${state(a)}</small><h3>${escape(a.title)}</h3><span>${escape(a.platform)}</span>${full?'<span class="more">READ GUIDE →</span>':''}</div></a>`;
}
const articleDescriptions = new Map(
  require('../assets/latest-news.json').items
    .filter(item => item.description?.trim())
    .map(item => [item.article, item.description.trim()])
);
function guide(g) {
  const description = g.description?.trim() || articleDescriptions.get(g.article);
  return `<a class="card story visual-card" href="${escape(g.article)}">${g.image?`<img src="${escape(g.image)}" alt="${escape(g.title)}" loading="lazy">`:''}<div class="visual-body"><span class="tag">${escape(g.tag||'OFFICIAL NEWS')}</span><h3>${escape(g.title)}</h3>${description?`<p>${escape(description)}</p>`:''}<span class="more">READ UPDATE →</span></div></a>`;
}
// Find matching closing tags, including nested divs, without rewriting the page.
function fill(html,attribute,render){
  const pattern=new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\s${attribute}(?:="([^"]*)")?(?=[\\s>])[^>]*>`,'gi');
  const edits=[];let match;
  while((match=pattern.exec(html))){
    const tags=new RegExp(`</?${match[1]}\\b[^>]*>`,'gi');tags.lastIndex=pattern.lastIndex;
    let depth=1,tag;while((tag=tags.exec(html))){depth+=tag[0].startsWith('</')?-1:1;if(!depth)break;}
    if(depth)throw new Error('Unclosed '+attribute);
    edits.push([pattern.lastIndex,tag.index,render(match[2],match[0])]);
  }
  for(const [start,end,value] of edits.reverse())html=html.slice(0,start)+value+html.slice(end);
  return html;
}
const editorialStories=()=>{const seen=new Set();return [...data.anime.filter(a=>a.tag&&a.article),...data.guides].filter(g=>{if(!g.article||seen.has(g.article))return false;seen.add(g.article);return true;});};
// Match the browser's category rules, including releases without a guide tag.
const newsCategories=new Set(['new-anime','returning-series','trailers-cast','release-news']);
const newsStories=()=>{const seen=new Set();return model.sortNews([...data.anime,...data.guides].filter(g=>{if(!g.article||seen.has(g.article)||!newsCategories.has(g.newsCategory))return false;seen.add(g.article);return true;}),newsDates);};
const list=(items,full=false,empty='No confirmed releases yet.',showImage=true)=>items.map(a=>card(a,full,showImage)).join('')||`<p class="empty">${escape(empty)}</p>`;
const episodeDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const episodeTime=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM');};
const episodeDay=now=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:weeklyEpisodes.regionTimezones?.[0]||weeklyEpisodes.timezone||data.site.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const get=t=>parts.find(p=>p.type===t).value;return get('year')+'-'+get('month')+'-'+get('day');};
const episodeCards=date=>{
 if((weeklyEpisodes.validFrom&&date<weeklyEpisodes.validFrom)||(weeklyEpisodes.validThrough&&date>weeklyEpisodes.validThrough))return '<p class="empty" role="status">Episode schedule awaiting verification for this date. Last verified coverage: '+escape(weeklyEpisodes.validFrom||'unknown')+' to '+escape(weeklyEpisodes.validThrough||'unknown')+'. This does not mean that no anime episodes are airing. We will list new dates after the official schedule is checked. <a href="https://www.crunchyroll.com/releasecalendar" target="_blank" rel="noopener noreferrer">Open the official calendar for your region</a>.</p>';
 const items=weeklyEpisodes.episodes.filter(e=>e.date===date).sort((a,b)=>(a.times[0]||'').localeCompare(b.times[0]||''));
 return items.map(e=>{const heading=e.url?'<a href="'+escape(e.url)+'">'+escape(e.title)+'</a>':escape(e.title);const number=Number.isInteger(e.episode)?'Episode '+e.episode:'Weekly episode · number not listed';return '<article class="episode-card"><div class="episode-card-title"><h3>'+heading+'</h3><span>'+escape(number)+'</span></div><p class="episode-meta">'+escape(episodeDate(e.date))+' · Crunchyroll</p><p class="episode-time" data-regional-times="'+escape(e.times.join('|'))+'" data-next-day-regions="'+escape((e.nextDayRegions||[]).join(','))+'">'+escape(episodeTime(e.times[0])+' · '+weeklyEpisodes.regions[0])+'</p><p class="episode-language">'+escape(weeklyEpisodes.language||'')+'</p></article>';}).join('')||'<p class="empty">No weekly episode schedule is listed here for today. Check <a href="'+escape(weeklyEpisodes.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Crunchyroll’s official weekly calendar</a> for the latest regional schedule.</p>';
};
let changed=0;
for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
  const file=path.join(root,name),original=fs.readFileSync(file,'utf8');let html=original;
  html=fill(html,'data-anime-list',mode=>list(model.select(data.anime,mode,ctx),mode==='today','No premieres confirmed for this date. Explore the upcoming releases below.'));
  html=fill(html,'data-weekly-episodes',()=>episodeCards(episodeDay(now)));
  if(name==='this-week.html'){
    html=fill(html,'data-verified-week',()=>verifiedBroadcasts.renderWeek(now,'UTC'));
    html=html.replace(/assets\/verified-broadcasts\.js(?:\?[^"\s]*)?/g,'assets/verified-broadcasts.js?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/verified-broadcasts.js'))).digest('hex').slice(0,16));
  }
  html=fill(html,'data-current-month-guide',()=>{
    const month=ctx.today.slice(0,7), labels={'2026-12':['December 2026','anime-releasing-december-2026'],'2027-01':['January 2027','anime-releasing-january-2027']};
    const guide=labels[month];
    return '<div><span class="kicker">MONTHLY RELEASE GUIDE</span><h2>'+escape(guide?guide[0]+' anime releases':'Upcoming anime releases')+'</h2><p>Compare confirmed first premieres, movie dates and regional streaming announcements.</p></div><a class="text-link" href="'+(guide?'/articles/'+guide[1]:'/calendar')+'">VIEW RELEASE GUIDE</a>';
  });
  if(name==='today.html'){
    const current=verifiedBroadcasts.state(now,'UTC');
    html=fill(html,'data-verified-broadcasts',()=>verifiedBroadcasts.render(now,'UTC'));
    html=html.replace(/(<strong[^>]*id="today-count"[^>]*>)[\s\S]*?(<\/strong>)/,(_,a,b)=>a+(current.covered?current.items.length:'Update pending')+b);
    html=html.replace(/(<strong[^>]*id="today-platforms"[^>]*>)[\s\S]*?(<\/strong>)/,(_,a,b)=>a+(current.covered?[...new Set(current.items.map(e=>e.network))].join(' · '):'Japan TV sources')+b);
    html=html.replace(/(<p id="broadcast-date">)[\s\S]*?(<\/p>)/,(_,a,b)=>a+verifiedBroadcasts.dayLabel(current.day)+' · UTC'+b);
    html=html.replace(/assets\/verified-broadcasts\.js(?:\?[^"\s]*)?/g,'assets/verified-broadcasts.js?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/verified-broadcasts.js'))).digest('hex').slice(0,16));
  }
  for(const [hook,mode,limit] of [['data-home-next','after-week',6],['data-today-next','next',6],['data-after-week','after-week',6],['data-news-upcoming','upcoming',9]])html=fill(html,hook,()=>list(model.select(data.anime,mode,ctx).slice(0,limit),hook==='data-news-upcoming',undefined,hook!=='data-home-next'));
  html=fill(html,'data-anime-month',month=>list(model.select(data.anime,'calendar',ctx).filter(a=>a.date.startsWith(month))));
  html=fill(html,'data-month-count',month=>{const n=data.anime.filter(a=>a.date?.startsWith(month)).length;return n?'· '+n+' CONFIRMED':'';});
  html=fill(html,'data-anime-platform',platform=>list(model.select(data.anime.filter(a=>model.matchesPlatform(a,platform)),'all',ctx)));
  html=fill(html,'data-archive-platform',(platform,opening)=>{const month=/data-release-month="([^"]+)"/.exec(opening)?.[1];return list(model.select(data.anime.filter(a=>model.matchesPlatform(a,platform)&&a.date?.startsWith(month)),'all',ctx));});
  html=fill(html,'data-platform-count',platform=>{const n=data.anime.filter(a=>model.matchesPlatform(a,platform)).length;return n?'· '+n+' TRACKED':'';});
  // Homepage latest and archive are owned exclusively by build_latest_news.py.
  // Never replace its publication-ordered four cards with legacy catalog order.
  html=fill(html,'data-guides',()=>newsStories().map(guide).join(''));
  // A new release index must not be replaced by a day-old cached script.
  html=html.replace(/(<script\b[^>]*\bsrc=")assets\/data\.js(?:\?[^"\s]*)?"/g,(_,prefix)=>prefix+'assets/data.js?v='+dataVersion+'"');
  // All discovery pages load shared selectors before client-side refresh.
  if(html.includes('assets/data.js')&&!html.includes('src="assets/release-model.js'))html=html.replace(/<script src="assets\/app\.js[^\"]*"><\/script>/,'<script src="assets/release-model.js?v=discovery1"></script><script src="assets/app.js?v=discovery1"></script>');
  html=html.replace(/(<script\b[^>]*\bsrc=")(\/?)assets\/app\.js(?:\?[^"\s]*)?"/g,(_,prefix,slash)=>prefix+slash+'assets/app.js?v='+appVersion+'"');
  html=html.replace(/assets\/release-model\.js(?:\?[^"\s]*)?/g,'assets/release-model.js?v='+modelVersion);
  if(html.includes('data-weekly-episodes')){
    html=html.replace(/assets\/weekly-episodes\.js(?:\?[^"\s]*)?/g,'assets/weekly-episodes.js?v='+weeklyDataVersion);
    html=html.replace(/assets\/weekly-episodes-ui\.js(?:\?[^"\s]*)?/g,'assets/weekly-episodes-ui.js?v='+weeklyUiVersion);
  }
  if(html.includes('data-guides')||html.includes('data-home-more')){
    html=html.replace(/<script src="assets\/news-dates\.js[^"]*"><\/script>/g,'');
    html=html.replace(/<script src="assets\/app\.js/,'<script src="assets/news-dates.js?v='+newsDatesVersion+'"></script><script src="assets/app.js');
  }
  if(html!==original){fs.writeFileSync(file,html);changed++;}
}
console.log(`Discovery HTML updated: ${changed} pages; ${ctx.today}, week ending ${ctx.weekEnd}.`);


// Keep the rolling calendar and article-derived release windows current on every discovery build.
require('./build_calendar.js');
