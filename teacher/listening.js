import { readPackage, fileLimit } from '../apps/vocabulary-test/js/listening-format.js';

const Worksheet=(()=>{
 const heading=/^(?:#{1,3}\s*(.+)|((?:exercise|track|bài(?:\s+nghe)?|section|part|audio|bài tập|listening)\s*\d{1,3})\b[\s.:\-–—)]*(.*))$/iu;
 const ques=/^(?:(?:Q(?:uestion)?|Câu)\s*)?(?:\((\d{1,3})\)|(\d{1,3})[.)：:\-–](?!\d)|(\d{1,3})\s+)\s*(.*)$/iu;
 const clean=s=>s.replace(/\u00ad/g,'').replace(/\u00a0/g,' ').replace(/[\u200b\ufeff]/g,'').replace(/\r\n?/g,'\n').trim();
 const label=i=>String.fromCharCode(65+i);
 function splitText(source){
   const blocks=[],plain={name:'',lines:[]};let b=plain;
   for(let s of clean(source).split('\n')){
     s=s.trim();
     if(!s||/^(?:AMES ENGLISH|IELTS HIGH UP\s*[-–]|Page\s+\d+(?:\s*\/\s*\d+)?$|www\.ames\.|©)/i.test(s))continue;
     if(/^(?:answer\s*(?:key|s\b)|đáp án|audio\s*script|tape\s*script|transcript)\s*[:.\-–]?\s*$/i.test(s)){b={lines:[]};continue}
     const h=s.match(heading);
     if(h){
       const description=h[3]||'';
       b={name:h[1]||h[2],desc:description,lines:[]};blocks.push(b);
       const d=description.replace(/^\[[^\]]{1,120}\]\s*/,'');
       if(d)b.lines.push(d);
     }else b.lines.push(s);
   }
   if(!blocks.length)return [plain];
   const listening=blocks.filter(x=>/\b(?:listening|listen|audio|track)\b|bài nghe/i.test(x.name+' '+x.desc));
   if(listening.length&&blocks.some(x=>/\b(?:reading|writing|speaking|grammar|vocabulary)\b/i.test(x.desc)||/^exercise/i.test(x.name)))return listening;
   return blocks;
 }
 function optionParts(line,q){
   const found=[];
   for(const m of line.matchAll(/(^|\s+)(?:\(([A-Za-z])\)|([A-Za-z])[.):：]|([A-H])(?=\s+))(?=\s|$|[£$\d])/g)){
     const l=(m[2]||m[3]||m[4]).toUpperCase();
     if(m[3]&&/[a-z]/.test(m[3])&&m.index>0&&m[1].length<2&&!/\s[bB][.)]\s/.test(line))continue;
     if(l!==label(q.o.length+found.length))continue;
     if(m[4]&&m.index>0&&m[1].length<2)continue;
     if(m[4]==='A'&&m.index===0&&!q.q)continue;
     found.push({i:m.index,end:m.index+m[0].length});
   }
   const add=s=>{s=s.trim();if(!s)return;if(q.o.length)q.o[q.o.length-1]=(q.o[q.o.length-1]+' '+s).trim();else q.q=(q.q+' '+s).trim()};
   add(line.slice(0,found[0]?.i??line.length));
   found.forEach((x,i)=>q.o.push(line.slice(x.end,found[i+1]?.i??line.length).trim()));
 }
 function parse(text){
   const questions=[],intro=[],warnings=[];
   let q=null;
   const lines=clean(text).split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{
     const gap=x.match(/^(.+?)\s*\(?(\d{1,2})\)?\s*([_]{3,}|\.{4,}|…{2,})(.*)$/);
     return gap&&!ques.test(x)?gap[2]+'. '+gap[1].trimEnd()+' '+gap[3]+gap[4]:x;
   });
   for(const [i,line] of lines.entries()){
     let m=line.match(ques);
     if(m&&m[3]&&Number(m[3])>100)m=null;
     if(m){
       const n=+(m[1]||m[2]||m[3]);
       if(questions.length&&n!==questions.at(-1).num+1)warnings.push('Kiểm tra số thứ tự ở câu '+n+'.');
       q={q:'',o:[],num:n};questions.push(q);
       if(m[4])optionParts(m[4],q);
     }else if(!q)intro.push(line);
     else if(/^A\s+/.test(line)&&q.o.length===0&&!/^B[.)\s:]/.test(lines[i+1]||'')&&!/\s{2,}B\s/.test(line)){
       q.q=(q.q+' '+line).trim();
     }else optionParts(line,q);
   }
   if(!questions.length){
     for(let i=0;i<lines.length;i++)if(/_{2,}|\.{4,}|…{2,}/.test(lines[i]))questions.push({q:lines[i],o:[],num:questions.length+1});
     if(questions.length){intro.splice(0,intro.length,...lines.filter(l=>!/(?:_{2,}|\.{4,}|…{2,})/.test(l)));warnings.push('Đã tách các dòng có chỗ trống. Kiểm tra lại thứ tự câu.')}
   }
   for(const q of questions){
     if(!q.q&&q.o.length>1)q.q='Choose the correct answer.';
     if(q.o.length===1)warnings.push('Câu '+q.num+' chỉ có một lựa chọn. Kiểm tra A, B, C.');
     if(q.o.some(s=>!s)||!q.q)warnings.push('Câu '+q.num+' còn thiếu nội dung.');
     if(/(?:_{2,}|\.{4,})[^_.]+(?:_{2,}|\.{4,})/.test(q.q))warnings.push('Câu '+q.num+' có nhiều chỗ trống. Hãy tách thành từng dòng đánh số.');
   }
   return {questions,intro:intro.join('\n'),warnings};
 }
 function format(t){
   return [t.intro||'',...t.questions.map((q,i)=>[(q.num||i+1)+'. '+q.q,...q.o.map((s,j)=>label(j)+'. '+s)].join('\n'))].filter(Boolean).join('\n\n');
 }
 function sections(raw){return splitText(raw).map((b,i)=>{const original=b.lines.join('\n');return {...parse(original),original,name:b.name||'Bài '+(i+1)}})}
 function intervals(raw){
   if(!raw.trim())return [];
   const time=s=>s.split(':').reduce((n,v)=>60*n+Number(v),0);
   return raw.trim().split(/\s*(?:\n|;)\s*/).filter(Boolean).map((s,i)=>{
     const m=s.match(/^([\d:.]+)\s*(?:[-–—,]|\s+)\s*([\d:.]+)$/);
     if(!m||!m.slice(1).every(x=>/^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(x))||time(m[2])<=time(m[1]))throw Error('Kiểm tra thời gian câu '+(i+1)+'. Ví dụ 00:10 - 00:32.');
     return [time(m[1]),time(m[2])];
   });
 }
 return {parse,sections,format,intervals,label};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Worksheet;

'use strict';
const $=id=>document.getElementById(id), units=$('units'), getRows=()=>[...units.children];
const by=(row,selector)=>row.querySelector(selector);
const binary=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
const payload=id=>binary($(id).textContent.trim());
const templateText=new TextDecoder().decode(payload('student'));
const toBase64=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('Không đọc được audio.'));r.readAsDataURL(file)});
const mimeTypes={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg'};
let libPromise,waiting=[],made='',madeName='',sourceToken=0;
function report(text,isError=false,scroll=false){
 const box=$('feedback');box.textContent=text;box.classList.toggle('err',isError);
 if(scroll)box.scrollIntoView({block:'center',behavior:'smooth'});
}
function fail(e){report(e.message||String(e),true,true)}
function pdfModule(){
 if(!libPromise){
  const url=id=>URL.createObjectURL(new Blob([payload(id)],{type:'text/javascript'}));
  libPromise=import(url('pdf-lib')).then(lib=>{
    lib.GlobalWorkerOptions.workerSrc=url('pdf-worker');return lib;
  });
 }
 return libPromise;
}
async function pdfText(file){
 const lib=await pdfModule();
 const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:true}).promise;
 const lines=[];
 try{
 for(let page=1;page<=doc.numPages;page++){
   const p=await doc.getPage(page),content=await p.getTextContent();
   const entries=content.items.filter(x=>x.str&&x.str.trim()).map(x=>({text:x.str,x:x.transform[4],y:x.transform[5],w:x.width})).sort((a,b)=>b.y-a.y);
   const grouped=[];
   for(const e of entries){
     if(!grouped.length||Math.abs(grouped.at(-1)[0].y-e.y)>2.8)grouped.push([]);
     grouped.at(-1).push(e);
   }
   for(const group of grouped){
     let right=0,line='';
     for(const e of group.sort((a,b)=>a.x-b.x)){
       const gap=e.x-right;
       if(line&&!/\s$/.test(line)&&!/^\s/.test(e.text))line+=gap>8?'   ':gap>1.15?' ':'';
       line+=e.text;right=e.x+e.w;
     }
     if(line.trim())lines.push(line.trim());
   }
   p.cleanup();
 }
 }finally{await doc.destroy()}
 if(lines.join('').length<8)throw Error('PDF không có đủ chữ để đọc. Với bản quét hoặc ảnh, hãy sao chép nội dung và dán vào ô nhập liệu.');
 return lines.join('\n');
}
async function wordText(file){
 const entry='word/document.xml';
 const data=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name===entry&&f.originalSize<40*1024*1024})[entry];
 if(!data)throw Error('Không đọc được văn bản trong tệp Word này. Hãy dán câu hỏi vào ô nhập liệu.');
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(data),'application/xml');
 const text=[...doc.getElementsByTagNameNS('*','p')].map(p=>{
    const nodes=[...p.getElementsByTagNameNS('*','*')];
    let s=nodes.map(n=>({t:n.textContent,br:'\n',tab:'   ',cr:'\n'}[n.localName]||'')).join('').trim();
    if(nodes.some(n=>n.localName==='numPr')&&s)s='§auto§'+s;
    return s;
 }).filter(Boolean);
 let seq=0,option=0,lastLevel='';
 const numDoc=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name==='word/numbering.xml'&&f.originalSize<3000000})['word/numbering.xml'];
 if(!text.some(x=>x.startsWith('§auto§')))return text.join('\n');
 const val=(el,n)=>el?.getElementsByTagNameNS('*',n)?.[0]?.getAttribute('w:val');
 const defs=new Map(),formats={};
 if(numDoc){
   const nums=new DOMParser().parseFromString(new TextDecoder().decode(numDoc),'application/xml');
   for(const n of nums.getElementsByTagNameNS('*','num'))defs.set(n.getAttribute('w:numId'),val(n,'abstractNumId'));
   for(const a of nums.getElementsByTagNameNS('*','abstractNum'))for(const l of a.getElementsByTagNameNS('*','lvl'))formats[a.getAttribute('w:abstractNumId')+'-'+l.getAttribute('w:ilvl')]=val(l,'numFmt');
 }
 const pars=[...doc.getElementsByTagNameNS('*','p')].filter(p=>p.getElementsByTagNameNS('*','numPr').length&&p.textContent.trim());
 let ix=0;
 return text.map(s=>{
    if(!s.startsWith('§auto§')){if(/^(?:exercise|bài|track|section|part|#)/i.test(s))seq=option=0;return s}
    const p=pars[ix++],id=val(p,'numId'),lvl=val(p,'ilvl')||'0',type=formats[defs.get(id)+'-'+lvl];s=s.slice(6);
    if(type==='upperLetter'||type==='lowerLetter'){
     if(lastLevel!==id)option=0;lastLevel=id;
     return Worksheet.label(option++)+'. '+s;
    }
    lastLevel=id;option=0;
    return type==='bullet'?s:(++seq)+'. '+s;
 }).join('\n');
}
function update(){
 let all=0,sounds=0;
 getRows().forEach((r,i)=>{
   by(r,'.idx').textContent='Bài '+(i+1);
   const b=Worksheet.parse(by(r,'.entry').value),n=b.questions.length,mc=b.questions.filter(q=>q.o.length).length;
   by(r,'.numInfo').textContent=n?(n+' câu · '+mc+' trắc nghiệm · '+(n-mc)+' điền từ'):'Chưa nhận diện được câu hỏi. Hãy đánh số 1., 2., 3.';
   by(r,'.warn').textContent=b.warnings.join(' ');
   all+=n;if(r.media)sounds++;
 });
 $('stats').textContent=getRows().length?getRows().length+' bài · '+all+' câu · '+sounds+'/'+getRows().length+' audio':'Chưa có câu hỏi';
}
function dispose(r){
 const a=by(r,'audio');a.pause();a.removeAttribute('src');a.load();
 if(r.objURL)URL.revokeObjectURL(r.objURL);r.objURL=null;
}
function attach(r,file,stored=null){
 const ext=file?.name.split('.').pop().toLowerCase(),mime=stored?.mime||mimeTypes[ext];
 if(!mime||(!stored&&(!file||!file.size)))throw Error('Hãy chọn tệp nghe hợp lệ. Nên dùng MP3 để mở được trên nhiều thiết bị.');
 dispose(r); const a=by(r,'audio');
 const blob=stored?new Blob([binary(stored.sound)],{type:mime}):file;
 r.media={file:blob,mime,sound:stored?.sound||''};
 r.objURL=URL.createObjectURL(blob);
 const filename=file?.name||'Audio có sẵn trong bài';
 by(r,'.fileName').textContent=filename+' · '+(blob.size/1048576).toFixed(1)+' MB';
 by(r,'.action').textContent='Đổi audio';
 a.hidden=false;a.src=r.objURL;
 a.onplay=()=>getRows().forEach(x=>{if(x!==r)by(x,'audio').pause()});
 a.onerror=()=>{if(a.hasAttribute('src'))by(r,'.fileName').textContent=filename+' · Không phát được, hãy thay tệp.'};
 update();
}
function addSection(t={}){
 const r=$('unit').content.firstElementChild.cloneNode(true);units.appendChild(r);
 by(r,'.name').value=t.title||t.name||'Bài '+getRows().length;
 by(r,'.entry').value=t.original??(t.questions?Worksheet.format(t):'');
 if(t.sound){
   r.meta={name:t.name,title:t.title,tip:t.tip,tipTitle:t.tipTitle,slide:t.slide};
   by(r,'.cue').value=t.parts.map(p=>p.join(' - ')).join('\n');
   if(t.questions.some(x=>x.a))by(r,'.key').value=t.questions.map(x=>x.a||'-').join(', ');
   attach(r,null,t);
 }
 by(r,'.one').onchange=e=>{try{if(e.target.files.length)attach(r,e.target.files[0])}catch(ex){fail(ex)}e.target.value=''};
 by(r,'.entry').oninput=update;
 by(r,'.del').onclick=()=>{
   if((by(r,'.entry').value.trim()||r.media)&&!confirm('Bỏ bài này cùng audio đã ghép?'))return;
   dispose(r);r.remove();update();
 };
 update();return r;
}
function fresh(){
 for(const r of getRows())dispose(r);
 units.replaceChildren();
}
function match(files){
 const rows=getRows();
 if(!rows.length){waiting=files;$('audioInfo').textContent=files.length+' tệp đang chờ phiếu';return}
 files.forEach((f,i)=>{if(rows[i])attach(rows[i],f)});
 const extra=files.length-rows.length;
 $('audioInfo').textContent=files.length+' tệp đã chọn'+(extra>0?' · '+extra+' tệp dư chưa ghép':extra<0?' · Kiểm tra các bài còn lại':' · Đã ghép theo tên');
 waiting=[];
}
function chooseAudios(files){
 try{
 const list=[...files].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
 if(!list.length)return;
 if(list.some(f=>!/\.(mp3|wav|ogg|m4a)$/i.test(f.name)||!f.size))throw Error('Chọn tệp MP3, M4A, WAV hoặc OGG.');
 match(list);
 }catch(e){fail(e)}
}
function parseText(raw,retain=false){
 const blocks=Worksheet.sections(raw),n=blocks.reduce((a,b)=>a+b.questions.length,0);
 if(!n){$('manual').open=true;throw Error('Chưa thấy câu hỏi được đánh số. Kiểm tra nội dung ô nhập liệu, đánh số từng câu rồi bấm “Tách câu hỏi”.')}
 const previous=retain?getRows().map(r=>r.media):[];
 fresh();blocks.forEach(b=>addSection(b));
 if(waiting.length)match(waiting);
 else if(previous.some(Boolean))previous.forEach((m,i)=>{if(m&&getRows()[i])attach(getRows()[i],m.file,m.sound?m:null)});
 else $('audioInfo').textContent='MP3, M4A, WAV, OGG · Có thể chọn nhiều tệp';
 report('Đã nhận '+blocks.length+' bài, '+n+' câu. '+(previous.some(Boolean)?'Kiểm tra lại audio đã giữ theo vị trí từng bài.':'Kiểm tra nội dung và ghép audio ở bước 2.'));
}
async function openFile(f){
 if(!f)return;
 const token=++sourceToken;
 try{
 const ext=f.name.split('.').pop().toLowerCase(),name=f.name.replace(/\.[^.]+$/,'');
 report('Đang đọc '+f.name+'…');let title='';
 if(/^(html?|json)$/.test(ext)){
   if(f.size>fileLimit)throw Error('Tệp vượt quá 96 MB.');
   const data=readPackage(await f.text());if(token!==sourceToken)return;
   fresh();data.tracks.forEach(t=>addSection(t));title=data.title;
   $('raw').value='';$('audioInfo').textContent='Đã nạp audio từ bài cũ';waiting=[];
   report('Đã mở '+data.tracks.length+' bài kèm audio. Có thể sửa trực tiếp tại bước 2.');
 }else{
   if(!['pdf','txt','docx'].includes(ext))throw Error('Chọn phiếu PDF, DOCX, TXT hoặc bài HTML đã xuất.');
   const raw=ext==='pdf'?await pdfText(f):ext==='docx'?await wordText(f):await f.text();
   if(token!==sourceToken)return;
   $('raw').value=raw;parseText(raw);
 }
 if(title||!$('title').value.trim()||$('title').value===$('title').dataset.auto)$('title').value=title||name;
 $('title').dataset.auto=title||name;$('wsInfo').textContent=f.name;$('manual').open=false;
 }catch(e){if(token===sourceToken)fail(e)}
}
function collect(){
 const title=$('title').value.trim()||'IELTS Listening';
 const rows=getRows();if(!rows.length)throw Error('Chọn phiếu hoặc dán các câu hỏi trước khi xuất bài.');
 const list=rows.map((r,i)=>{
   const {questions,intro}=Worksheet.parse(by(r,'.entry').value);
   const prefix='Bài '+(i+1)+' · ';
   if(!questions.length||questions.some(q=>!q.q||q.o.length===1||q.o.some(x=>!x)))throw Error(prefix+'Kiểm tra lại nội dung từng câu và các lựa chọn.');
   if(new Set(questions.map(q=>q.num)).size!==questions.length)throw Error(prefix+'Số câu hỏi bị trùng. Hãy đánh lại số hoặc tách bài.');
   if(!r.media)throw Error(prefix+'Chưa có audio. Hãy ghép tệp nghe.');
   const a=by(r,'audio');if(a.error)throw Error(prefix+'Tệp nghe không phát được. Hãy thử MP3.');
   const parts=Worksheet.intervals(by(r,'.cue').value);
   if(parts.length>questions.length)throw Error(prefix+'Có nhiều đoạn nghe hơn số câu hỏi.');
   if(parts.some(p=>p[0]>=a.duration||p[1]>a.duration+0.6))throw Error(prefix+'Đoạn nghe vượt quá thời lượng audio.');
   const str=by(r,'.key').value.trim(),keys=str?str.split(/[,;\n]/).map(x=>x.trim()):[];
   if(keys.length&&(keys.length!==questions.length||keys.some(x=>!x)))throw Error(prefix+'Số đáp án chưa khớp số câu hỏi. Dùng dấu – cho câu không chấm.');
   const qs=questions.map(({q,o,num},j)=>{
     const item={q,o,num},key=keys[j];
     if(key&&!/^[-–—]$/.test(key)){
       if(o.length&&!o.some((v,k)=>Worksheet.label(k)===key.toUpperCase()))throw Error(prefix+'Đáp án câu '+(j+1)+' phải là một chữ cái trong các lựa chọn.');
       item.a=o.length?key.toUpperCase():key;
     }
     return item;
   });
   const heading=by(r,'.name').value.trim()||'Bài '+(i+1);
   const name=r.meta?.title===heading?r.meta.name:(heading.length<25?heading:heading.slice(0,22)+'…');
   return {media:r.media,row:{name,title:heading,slide:r.meta?.slide||null,questions:qs,intro,tip:r.meta?.tip,tipTitle:r.meta?.tipTitle,parts,mime:r.media.mime}};
 });
 return {title,list};
}
async function renderStudent(forTest=false){
 const {title,list}=collect(),tracks=[];
 if(forTest){
   for(const [i,{row}] of list.entries()){
     const missing=row.questions.find(q=>!q.a||q.a.split('/').some(x=>!x.trim()));
     if(missing)throw Error('Bài '+(i+1)+' · Điền đáp án cho câu '+missing.num+' trước khi xuất cho Test.');
   }
   if(list.reduce((s,t)=>s+t.media.file.size,0)*4/3>fileLimit)throw Error('Audio quá lớn. Hãy chia nhỏ bài hoặc dùng MP3.');
 }
 for(const {media,row} of list){
   if(!media.sound)media.sound=await toBase64(media.file);
   tracks.push({...row,sound:media.sound});
 }
 const data={title,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),tracks};
 if(forTest) {
   const body=JSON.stringify(data);
   if(new Blob([body]).size>fileLimit)throw Error('Tệp vượt quá 96 MB. Hãy chia nhỏ bài hoặc dùng MP3.');
   readPackage(body);
   return {html:body,name:title.replace(/[\\/:*?"<>|]/g,' ').slice(0,110).trim()+'.listening.json'};
 }
 const encoded=JSON.stringify(data).replace(/</g,'\\u003c');
 return {html:templateText.replace('TRACK_DATA',()=>encoded),name:title.replace(/[\\/:*?"<>|]/g,' ').slice(0,120).trim()+'.html'};
}
function download(){
 const file=new Blob([made],{type:madeName.endsWith('.json')?'application/json':'text/html;charset=utf-8'});
 const anchor=document.createElement('a');anchor.download=madeName;anchor.href=URL.createObjectURL(file);document.body.appendChild(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
 report('Đã tạo '+madeName+' ('+(file.size/1048576).toFixed(1)+' MB). Gửi tệp vừa tải cho học viên. Tệp đã có audio.');
}
async function output(preview,forTest=false){
 try{
 $('package').disabled=$('preview').disabled=$('export').disabled=true;
 const result=await renderStudent(forTest);made=result.html;madeName=result.name;
 getRows().forEach(r=>by(r,'audio').pause());
 if(preview){$('frame').srcdoc=made;$('modal').showModal()}else{download();made=''}
 }catch(e){fail(e)}
 finally{$('package').disabled=$('preview').disabled=$('export').disabled=false}
}
$('ws').onchange=e=>{openFile(e.target.files[0]);e.target.value=''};
$('audio').onchange=e=>{chooseAudios(e.target.files);e.target.value=''};
function dropFiles(files){
 const all=[...files],docs=all.filter(x=>/\.(txt|pdf|docx|json|html?)$/i.test(x.name)),audio=all.filter(x=>/\.(mp3|wav|ogg|m4a)$/i.test(x.name));
 if(docs.length>1)return fail(Error('Thả một phiếu cùng các tệp nghe cho mỗi lần tạo bài.'));
 if(!docs.length&&!audio.length)return fail(Error('Chọn phiếu PDF, DOCX, TXT hoặc audio MP3, M4A, WAV, OGG.'));
 if(docs.length){
   if(audio.length)waiting=audio.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
   return openFile(docs[0]);
 }
 chooseAudios(audio);
}
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
document.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();dropFiles(e.dataTransfer.files)}});
for(const id of ['wsDrop','audioDrop']){
 const box=$(id);
 box.ondragover=e=>{e.preventDefault();box.classList.add('hot')};
 box.ondragleave=()=>box.classList.remove('hot');
 box.ondrop=e=>{e.preventDefault();e.stopPropagation();box.classList.remove('hot');dropFiles(e.dataTransfer.files)};
}
$('parse').onclick=()=>{try{sourceToken++;parseText($('raw').value,true);$('manual').open=false;$('wsInfo').textContent='Đã dùng nội dung dán vào'}catch(e){fail(e)}};
$('example').onclick=()=>{
 if($('raw').value&&!confirm('Thay phần văn bản đang nhập bằng mẫu?'))return;
 $('raw').value='# Booking a course\nListen and choose A, B or C for question 1. Write a number for question 2.\n1. When does the course start?\nA. Monday\nB. Tuesday\nC. Friday\n2. Price per week £_____';
};
$('add').onclick=()=>{const r=addSection();if(waiting.length)attach(r,waiting.shift());by(r,'.entry').focus()};
$('package').onclick=()=>output(false,true);
$('preview').onclick=()=>output(true);$('export').onclick=()=>output(false);
$('exit').onclick=()=>$('modal').close();$('export2').onclick=download;
$('modal').onclose=()=>{$('frame').removeAttribute('srcdoc');made=''};
