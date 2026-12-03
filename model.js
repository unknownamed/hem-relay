// All seed examples are original, synthetic repair descriptions. No customer records.
const stations = [
  {id:'seam', name:'Seam & hem',color:'#ce684f',short:'S',examples:[
    'The seam under my arm came open','Restitch the hem of my trousers','The side stitching has come undone','The trouser cuff stitching is unravelling','Hem slipped down on one leg','The jacket lining has separated along a seam','Sew the open shoulder seam closed','My skirt hem is hanging loose','Resew the split seam on the sleeve','The stitching at the waistband has come apart','The hem thread is unravelling','An open side seam needs new stitches']},
  {id:'zip',name:'Zip hardware',color:'#497f82',short:'Z',examples:[
    'The zipper slider is stuck halfway','Jacket zip teeth separate after fastening','The zipper pull tab snapped','Replace the broken zipper on this coat','The slider comes off the zipper track','My backpack zip keeps opening','The metal zip pull fell off','Zip teeth are missing from my bag','The jacket zipper sticks every time','The dress zip has a bent tooth','The zipper tape has pulled loose','The bag slider will not move']},
  {id:'button',name:'Buttons & snaps',color:'#a3813d',short:'B',examples:[
    'A shirt button fell off','The snap fastener will not stay shut','Sew a new button on the cuff','Replace a missing coat button','A press stud came away from the jacket','The buttonhole has frayed','The jeans button popped off','The shirt cuff has a loose button','Reattach the snap on this collar','Button thread came loose','The metal snap is bent','Replace the missing press stud']},
  {id:'patch',name:'Patch & darn',color:'#7c7295',short:'P',examples:[
    'Patch a hole at the knee','The elbow fabric is worn through','Darn the hole in the heel of a sock','A small tear in the denim needs a patch','The seat of these jeans is threadbare','Moths left holes in this wool jumper','The fabric tore across the knee','Reinforce a thin patch on the elbow','There is a rip in the middle of the cloth','Mend a hole in my knitted scarf','The pocket fabric has a tear','The worn sock heel needs darning']}
];
const excluded=new Set('a an and are as at by for from has have i in is it my of on one or that the these this to was will with not new needs please of after every'.split(' '));
function features(text){
  const normalized=text.normalize('NFKC').toLowerCase();
  const tokens=(normalized.match(/[a-z0-9]+/g)||[]).filter(t=>!excluded.has(t));
  const out=new Map();
  function put(k,w){out.set(k,(out.get(k)||0)+w);}
  tokens.forEach(t=>{put('w:'+t,2.8);const padded='^'+t+'$';for(let i=0;i<=padded.length-3;i++)put('c:'+padded.slice(i,i+3),.54);});
  for(let i=1;i<tokens.length;i++)put('b:'+tokens[i-1]+' '+tokens[i],1.2);
  return out;
}
function fit(extra=[]){
  const docs=[...stations.flatMap(s=>s.examples.map(text=>({text,station:s.id}))),...extra];
  const counts=new Map();const raw=docs.map(d=>features(d.text));
  raw.forEach(f=>f.forEach((_,t)=>counts.set(t,(counts.get(t)||0)+1)));
  function vector(f){let normal=0;const out=new Map();f.forEach((v,t)=>{
    if(!counts.has(t))return;const w=Math.log1p(v)*(1+Math.log((docs.length+1)/((counts.get(t)||0)+1)));out.set(t,w);normal+=w*w;
  });if(normal)out.forEach((w,t)=>out.set(t,w/Math.sqrt(normal)));return out;}
  const vectors=raw.map(vector);
  return function infer(text) {
    const rawQuery=features(text), query=vector(rawQuery);
    const words=Array.from(rawQuery.keys()).filter(t=>t.startsWith('w:'));
    const coverage=words.filter(t=>counts.has(t)).length/Math.max(1,words.length);
    const examples=docs.map((d,i)=>{let score=0;query.forEach((w,t)=>score+=w*(vectors[i].get(t)||0));return {...d,score};}).sort((a,b)=>b.score-a.score);
    const rank=stations.map(s=>{const matched=examples.filter(e=>e.station===s.id).slice(0,3);return {id:s.id, score:matched[0].score*.60+matched[1].score*.25+matched[2].score*.15,near:matched[0]};}).sort((a,b)=>b.score-a.score);
    const best=rank[0],second=rank[1];const multiple=best.score>.22&&second.score>.22&&best.score-second.score<.12;
    const review=coverage<.40||best.score<.22||best.score-second.score<.061||multiple;
    return {id:review?null:best.id,reason:!coverage?'No familiar repair terms':coverage<.40?'Mostly unfamiliar words':multiple||best.score-second.score<.061?'Overlapping station evidence':best.score<.22?'Weak match':'Related past examples',rank};
  };
}
if(typeof module!=='undefined')module.exports={stations,fit,features};
