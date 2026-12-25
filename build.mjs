import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildGuides,guideSection,guideSitemap} from './source/build-guides.mjs';
import {historyEntries} from './source/release-history.mjs';
const directory=path.dirname(fileURLToPath(import.meta.url));
const template=await readFile(path.join(directory,'source/template.html'),'utf8');
const scriptVersion=createHash('sha256').update(await readFile(path.join(directory,'script.js'))).digest('hex').slice(0,12);
const translations=JSON.parse(await readFile(path.join(directory,'source/translations.json'),'utf8'));
const downloads=JSON.parse(await readFile(path.join(directory,'source/downloads.json'),'utf8'));
const origin='https://stonesvn.github.io';
let release;
try { release=JSON.parse(await readFile(path.join(directory,'source/release.json'),'utf8')); } catch(error) { if(error.code!=='ENOENT')throw error; }
if(release && (!/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(release.tag)||! /^[a-f0-9]{40}$/.test(release.sourceSha)))throw new Error('Invalid release manifest');
// Keep app provenance in the cache identifier while refreshing corrected
// documentation fixtures without moving an immutable release tag.
let screenshotVersion=release?.sourceSha;
if(release){
 try {
  const fixture=await readFile(path.join(directory,'source/capture-fixtures',release.tag,'workspace-demo.js'));
  screenshotVersion+=`-${createHash('sha256').update(fixture).digest('hex').slice(0,12)}`;
 } catch(error) { if(error.code!=='ENOENT')throw error; }
}
const history=release?historyEntries(release,JSON.parse(await readFile(path.join(directory,'source/release-history.json'),'utf8'))):[];
const languages=['en','zh-CN','zh-TW','ja','ko'];
const locales={'zh-CN':'zh_CN','zh-TW':'zh_TW',en:'en_US',ja:'ja_JP',ko:'ko_KR'};
const names={'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어'};
const readmes={'zh-CN':'README.cn.md','zh-TW':'README.zh-TW.md',en:'README.md',ja:'README.ja.md',ko:'README.ko.md'};
const titles={"zh-CN": "StoneSVN · 开源 SVN 和 Git 桌面客户端", "en": "StoneSVN · Open-source SVN and Git desktop client", "zh-TW": "StoneSVN · 開源 SVN 和 Git 桌面用戶端", "ja": "StoneSVN · オープンソースの SVN・Git クライアント", "ko": "StoneSVN · 오픈 소스 SVN 및 Git 데스크톱 클라이언트"};
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const alternates=languages.map(lang=>`<link rel="alternate" hreflang="${lang}" href="${origin}/${lang}/">`).join('\n')+`\n<link rel="alternate" hreflang="x-default" href="${origin}/en/">`;
function render(lang){
 const dictionary=translations[lang]||{};
 let html=template.replace(/<meta name="robots" content="noindex">\s*/,'');
 // Translate whole text nodes and quoted attributes, preserving all element structure.
 html=html.replace(/(<[^>]+>)|([^<]+)/g,(match,tag,text)=>{
  if(tag)return tag.replace(/="([^"]*)"/g,(attribute,value)=>dictionary[value]?`="${escape(dictionary[value])}"`:attribute);
  const key=text.trim();return dictionary[key]?text.replace(key,escape(dictionary[key])):text;
 });
 html=html.replace('<html lang="zh-CN">',`<html lang="${lang}">`)
  .replace(/<title>.*?<\/title>/,`<title>${escape(titles[lang])}</title>`)
  .replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${escape(titles[lang])}">`)
  .replaceAll('href="assets/','href="/assets/').replaceAll('src="assets/','src="/assets/')
  .replaceAll('/assets/stash-1.12.0/zh-CN.png', `/assets/stash-1.12.0/${lang}.png`)
  .replaceAll('/assets/workspace-light.png',`/assets/screenshots/${lang}-workspace-light.png`).replaceAll('/assets/properties.png',`/assets/screenshots/${lang}-properties.png`)
  .replace('href="style.css"','href="/style.css"').replace('src="script.js"',`src="/script.js?v=${scriptVersion}"`)
  .replace(`value="${lang}"`,`value="${lang}" selected`)
  .replace('https://github.com/firzen/StoneSVN/blob/main/docs/user-guide.md',`https://github.com/firzen/StoneSVN/blob/main/${readmes[lang]}`);
 html=html.replace('https://github.com/firzen/StoneSVN/blob/main/README.md#全局忽略',`https://github.com/firzen/StoneSVN/blob/main/${lang==='zh-CN'?'README.cn.md#全局忽略':'README.md#global-ignore-rules'}`);
 if(lang==='zh-CN'){
  html=html.replaceAll('/docs/macos-distribution.md#finder-integration','/docs/macos-distribution.zh-CN.md#finder-集成')
    .replaceAll('/docs/macos-distribution.md','/docs/macos-distribution.zh-CN.md')
    .replaceAll('/docs/user-guide.md','/docs/user-guide.zh-CN.md')
    .replaceAll('/docs/git-support.md','/docs/git-support.zh-CN.md')
    .replaceAll('/QUICKSTART.md','/QUICKSTART.zh-CN.md');
 }
 const url=`${origin}/${lang}/`;
 const description=html.match(/<meta name="description" content="([^"]*)"/)[1];
 const schema={'@context':'https://schema.org','@type':'SoftwareApplication',name:'StoneSVN',applicationCategory:'DeveloperApplication',operatingSystem:'Windows, macOS, Linux',inLanguage:lang,url,description,license:'https://opensource.org/license/mit',downloadUrl:'https://github.com/firzen/StoneSVN/releases/latest',image:`${origin}/assets/screenshots/${lang}-workspace-light.png`,...(release?{softwareVersion:release.version,datePublished:release.publishedAt}:{}),offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}};
 const seo=`<link rel="canonical" href="${url}">\n${alternates}\n<meta property="og:url" content="${url}">\n<meta property="og:site_name" content="StoneSVN">\n<meta property="og:locale" content="${locales[lang]}">\n${languages.filter(other=>other!==lang).map(other=>`<meta property="og:locale:alternate" content="${locales[other]}">`).join('\n')}\n<meta property="og:image" content="${origin}/assets/screenshots/${lang}-workspace-light.png">\n<meta property="og:image:width" content="1440">\n<meta property="og:image:height" content="900">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${escape(titles[lang])}">\n<meta name="twitter:description" content="${description}">\n<meta name="twitter:image" content="${origin}/assets/screenshots/${lang}-workspace-light.png">\n<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>\n`;
 html=html.replace('</head>',`${seo}</head>`);
 const links=languages.map(other=>`<a href="/${other}/" lang="${other}" hreflang="${other}"${other===lang?' aria-current="page"':''}>${names[other]}</a>`).join('');
 html=html.replace('</footer>',`</footer><nav class="language-links container" aria-label="Languages">${links}</nav>`);
 if(release){
  if(downloads.tag===release.tag){
   html=html.replace(/data-release-asset="([^"]+)" href="[^"]+"/g,(attribute,key)=>{
    const name=downloads.files[key];
    if(!name || !/^[a-zA-Z0-9._-]+$/.test(name))return attribute;
    const url=`https://github.com/firzen/StoneSVN/releases/download/${release.tag}/${name}`;
    return `data-release-asset="${key}" data-static-asset="${url}" href="${url}"`;
   });
  }
  const headings={en:'What’s new','zh-CN':'最新更新','zh-TW':'最新更新',ja:'最新の更新',ko:'최신 업데이트'};
  const details={en:'Full release notes','zh-CN':'完整更新说明','zh-TW':'完整更新說明',ja:'更新内容の詳細',ko:'전체 릴리스 노트'};
  const latestLabels={en:'Latest','zh-CN':'最新版本','zh-TW':'最新版本',ja:'最新バージョン',ko:'최신 버전'};
  const entries=history.map((entry,index)=>{
   const notes=entry.notes[lang];
   return `<li class="release-entry${index===0?' is-latest':''}"><div class="release-meta"><a class="release-version" href="${escape(entry.url)}">${escape(entry.tag)}</a><time datetime="${escape(entry.publishedAt)}">${escape(entry.publishedAt.slice(0,10))}</time>${index===0?`<span class="release-latest">${escape(latestLabels[lang])}</span>`:''}</div><article class="release-content" aria-labelledby="release-${escape(entry.tag)}"><h3 id="release-${escape(entry.tag)}">${escape(notes.title)}</h3><ul>${notes.items.map(item=>`<li>${escape(item)}</li>`).join('')}</ul><a class="text-link" href="${escape(entry.url)}">${escape(details[lang])} ↗</a></article></li>`;
  }).join('');
  const section=`<section class="section container release-history" id="release-notes" aria-labelledby="release-heading"><h2 id="release-heading">${escape(headings[lang])}</h2><ol class="release-timeline" role="list">${entries}</ol></section>`;
  html=html.replace('<section class="faq-section',`${section}<section class="faq-section`);
  html=html.replace(/(<span data-release-label data-release-template="([^"]*)">)[^<]*(<\/span>)/g,(_,open,format,close)=>open+format.replace('{version}',escape(release.tag))+close);
  html=html.replace(/(data-release-link href=")[^"]*(")/g,`$1${escape(release.url)}$2`);
  html=html.replace(/(\/assets\/screenshots\/[^" ]+\.png)/g,`$1?v=${screenshotVersion}`);
  html=html.replace('id="workspace"',`id="workspace" data-release="${screenshotVersion}"`);
  // The 1.7 landing page has a separate, localized Git workspace demo.
  if(release.tag==='v1.7.0'){
   const workspaceImage=/<img id="workspace"[^>]+>/;
   const demoBase=`/assets/git-demo-1.7.0/${lang}-workspace`;
   html=html.replace(workspaceImage,image=>`<picture><source id="git-demo" data-base="${demoBase}" srcset="${demoBase}-light.png?v=${screenshotVersion}">${image}</picture>`);
  }
 }
 if(lang==='en')html=html.replace('</main>',`${guideSection}</main>`);
 return html;
}
for(const language of languages){await mkdir(path.join(directory,language),{recursive:true});await writeFile(path.join(directory,language,'index.html'),render(language));}
// Serve English content at the entry when JavaScript is unavailable. Its
// canonical and x-default point to /en/; browser detection is entry-only.
const entry=render('en').replace('<meta charset="utf-8">','<meta charset="utf-8"><script src="/detect-language.js"></script>');
await writeFile(path.join(directory,'index.html'),entry);
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${languages.map(lang=>`<url><loc>${origin}/${lang}/</loc>${languages.map(other=>`<xhtml:link rel="alternate" hreflang="${other}" href="${origin}/${other}/"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${origin}/en/"/></url>`).join('\n')}\n</urlset>\n`;
await buildGuides(directory);
await writeFile(path.join(directory,'sitemap.xml'),sitemap.replace('</urlset>',`${guideSitemap}\n</urlset>`));
await writeFile(path.join(directory,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log('Generated five static language pages, browser language entry, and sitemap.');
