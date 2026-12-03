'use strict';
const q=id=>document.getElementById(id), key='hem-relay-local-v1';
const stationById=id=>stations.find(s=>s.id===id);
const make=(tag,txt,cl='')=>{const el=document.createElement(tag);el.textContent=txt;el.className=cl;return el;};
const button=(s,f)=>{const b=make('button',s);b.addEventListener('click',f);return b;};
const sample=['The zip on my canvas bag opens behind the slider.','My denim knee is worn through and needs a patch.','The left cuff button fell off in the wash.','I found an umbrella by the door.'];
const newNote=(text,no)=>({text,no,station:null,learn:false});
let rows=sample.map((t,i)=>newNote(t,i+1)), selected=1, filter='all', stored=true, opener;
try{
  const raw=localStorage.getItem(key);
  if(raw){const a=JSON.parse(raw);if(Array.isArray(a)&&a.length<=400&&a.every(r=>r&&typeof r.text==='string'&&r.text.length<=500&&Number.isSafeInteger(r.no)&&r.no>0&&(!r.station||stationById(r.station)))&&new Set(a.map(r=>r.no)).size===a.length){rows=a;selected=rows[0]?.no??null;}}
}catch{stored=false;}
function announce(s){q('notice').textContent=s;}
function save(){try{localStorage.setItem(key,JSON.stringify(rows));stored=true;}catch{stored=false;announce('Device storage is unavailable. Changes are kept for this visit. Download the handoff sheet to keep it.');}}
const modelFor=(except=null)=>fit(rows.filter(r=>r.no!==except&&r.learn&&r.station).map(r=>({text:r.text,station:r.station})));
const visible=()=>rows.filter(r=>filter==='all'||(filter==='open'?!r.station:!!r.station));
function modal(title,children,focus){
  opener=document.activeElement;q('heading').textContent=title;q('modalContent').replaceChildren(...children);q('dialog').showModal();if(focus)focus.focus();
}
q('dialog').addEventListener('close',()=>{if(opener?.isConnected)opener.focus();});
q('close').onclick=()=>q('dialog').close();
q('about').onclick=()=>modal('How suggestions work',[
  make('p','Hem Relay fits a TF–IDF nearest-example classifier in your browser. It compares English words, adjacent word pairs and short character fragments with examples for four repair stations. The three nearest examples per station contribute to the score.'),
  make('p','The initial model uses 48 original, invented notes. It has no customer training data. Weak or competing evidence goes to manual review. A familiar word can still lead the model astray. The clerk confirms each handoff.'),
  make('p','Optional learning adds a confirmed note to the examples for later tickets. Reassigning or clearing a ticket updates that example. All processing and storage stay on this device. Do not include names or contact information.')]);
function addNotes(){
  const label=make('label','Repair notes, one per line');label.htmlFor='inputNotes';const entry=document.createElement('textarea');entry.id='inputNotes';entry.placeholder='The hem on a pair of trousers has come undone.';entry.maxLength=25000;
  const error=make('p','','error');error.setAttribute('role','alert');
  const submit=button('Add to queue',()=>{
    const lines=entry.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(!lines.length){error.textContent='Enter at least one repair note.';entry.focus();return;}
    if(lines.length>50||rows.length+lines.length>400){error.textContent='Add up to 50 notes at a time, with a maximum of 400 notes on this device.';return;}
    if(lines.some(t=>t.length>500)){error.textContent='Each repair note can contain up to 500 characters.';return;}
    const no=Math.max(0,...rows.map(r=>r.no))+1;rows.push(...lines.map((text,i)=>newNote(text,no+i)));selected=no;filter='open';save();q('dialog').close();render();if(stored)announce(lines.length+' added to the repair queue.');});
  submit.className='primary';modal('Add repair notes',[make('p','Use a short description of the item and its repair. Keep names and contact details off the sheet.'),label,entry,error,submit],entry);
}
q('add').onclick=addNotes;
function formatNo(no){return 'R–'+String(no).padStart(3,'0');}
function render(){
  const filtered=visible(), list=q('items');list.replaceChildren();
  if(!filtered.some(r=>r.no===selected))selected=filtered[0]?.no??null;
  for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',b.dataset.filter===filter);
  for(const r of filtered){
    const b=button('',()=>{selected=r.no;render();q('detailTitle').setAttribute('tabindex','-1');q('detailTitle').focus({preventScroll:true});if(matchMedia('(max-width:740px)').matches)q('detailTitle').scrollIntoView({block:'start'});});
    b.className='card';b.setAttribute('aria-pressed',selected===r.no);b.dataset.no=r.no;
    const s=stationById(r.station), icon=make('span',s?s.short:'·','icon');if(s)icon.style.color=s.color;icon.setAttribute('aria-hidden','true');
    const words=make('span','','card-text');words.append(make('small',formatNo(r.no)+'  /  '+(s?s.name:'Open')),make('strong',r.text));b.append(icon,words);list.append(b);
  }
  if(!filtered.length)list.append(make('p',filter==='confirmed'?'No confirmed handoffs yet.':filter==='open'?'All caught up. Add a note to start another repair.':'Your queue is empty. Add a repair note to get started.','empty'));
  const row=rows.find(r=>r.no===selected);
  q('ticket').textContent=row?'TICKET '+formatNo(row.no):'REPAIR TICKET';q('badge').textContent=row?(row.station?'✓ Confirmed':'Open'):'';
  q('detailTitle').textContent=row?row.text:'No ticket selected';q('evidence').hidden=!row;q('assign').hidden=!row;
  if(row){
    const prediction=modelFor(row.no)(row.text);const s=stationById(prediction.id);
    q('state').textContent=row.station?'Assigned to '+stationById(row.station).name+'. You can update this handoff.':s?'Suggested station: '+s.name+'. Check the evidence before confirming.':'Manual review · '+prediction.reason+'. Choose the appropriate station if this is a repair.';
    const evidence=q('evidence');evidence.replaceChildren(make('b',s?'Nearest example':'Review evidence'));
    if(s)evidence.append(make('p','“'+prediction.rank[0].near.text+'”'));
    else if(prediction.reason==='No familiar repair terms')evidence.append(make('p','This note contains no recognized repair words. Leave it open if none of the four stations apply.'));
    else evidence.append(make('p','Closest station: '+stationById(prediction.rank[0].id).name+' · “'+prediction.rank[0].near.text+'”'),make('p','Next closest: '+stationById(prediction.rank[1].id).name+'.'));
    q('station').value=row.station||prediction.id||'';q('learn').checked=row.learn===true;q('confirm').textContent=row.station?'Update handoff ↗':'Confirm handoff ↗';
  }else q('state').textContent='Choose a ticket from the queue or add a new note.';
  const n=rows.filter(r=>r.station).length;q('exportStatus').textContent=n+' confirmed · '+(rows.length-n)+' open. Only confirmed assignments are exported.';q('download').disabled=n===0;
}
stations.forEach(s=>{const o=make('option',s.name);o.value=s.id;q('station').append(o);});
q('confirm').onclick=()=>{const r=rows.find(v=>v.no===selected),s=stationById(q('station').value);
  if(!r)return;if(!s){announce('Choose a station before confirming. Unrelated notes can stay open.');q('station').focus();return;}
  r.station=s.id;r.learn=q('learn').checked;save();render();if(stored)announce(formatNo(r.no)+' assigned to '+s.name+(r.learn?' and added to local training examples.':'.'));};
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
q('clear').onclick=()=>{const yes=button('Clear all local tickets',()=>{rows=[];selected=null;filter='all';save();q('dialog').close();render();if(stored)announce('Local tickets and learned examples cleared.');});yes.className='primary';modal('Clear this device?',[make('p','This permanently removes every ticket and learned example on this device. Download a handoff sheet first if you need the confirmed assignments.'),yes]);};
function csvCell(value){let s=String(value);if(/^[\s]*[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
q('download').onclick=()=>{const data=[['Ticket','Repair note','Confirmed station'],...rows.filter(r=>r.station).map(r=>[formatNo(r.no),r.text,stationById(r.station).name])];const csv='\uFEFF'+data.map(r=>r.map(csvCell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='hem-relay-handoffs.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);announce('Downloaded '+(data.length-1)+' confirmed handoffs.');};
function motif(){
  const c=q('motif').getContext('2d');
  const patches=[[-.20,43,66,'#b7c2a1'],[.18,114,65,'#d39a75'],[-.11,187,66,'#6f9991'],[.14,249,65,'#d3be8c']];
  patches.forEach(([angle,x,y,fill],i)=>{c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#64695722';c.fillRect(3,4,69,71);c.fillStyle=fill;c.fillRect(0,0,69,71);c.strokeStyle='#304e42';c.lineWidth=1.1;c.setLineDash([4,3]);c.strokeRect(5,5,59,61);c.setLineDash([]);c.globalAlpha=.42;for(let j=11;j<66;j+=5){c.beginPath();c.moveTo(6,j);c.lineTo(63,j);c.stroke();}c.globalAlpha=1;c.fillStyle='#f2e8ce';c.font='italic 27px Georgia';c.fillText(['s','z','b','p'][i],24,45);c.restore();});
}
motif();render();if(!stored)announce('Device storage is unavailable. You can use the desk and download your handoff sheet this visit.');
