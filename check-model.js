'use strict';
const assert=require('node:assert/strict');
const {fit}=require('./model.js');
const cases=[
 ['The trouser hem is coming down','seam'],['Open seam below the arm','seam'],['The stitching came undone at the shoulder','seam'],
 ['My zip opens behind the slider','zip'],['The pull tab on my zipper is missing','zip'],['Several teeth on the bag zip broke','zip'],
 ['Can you replace this collar button?','button'],['One press stud has broken','button'],['The snap on the cuff popped off','button'],
 ['A wool sock has a heel hole','patch'],['The knee of these jeans has worn through','patch'],['The elbow has a tear','patch'],
 ['A bicycle was left outside',null],['점퍼 수선',null],['What time do doors open?',null],['abcdefgh',null]
];
const infer=fit(), results=cases.map(([text,expected])=>({text,expected,predicted:infer(text).id}));
const right=results.filter(x=>x.expected===x.predicted).length;
console.table(results);console.log(right+' / '+results.length+' original synthetic checks');
assert.ok(right>=14);assert.ok(results.slice(-4).every(x=>x.predicted===null));
const local=fit([{text:'My floriwidget is wobbly',station:'zip'}]);
assert.equal(infer('floriwidget').id,null);
assert.equal(local('floriwidget is wobbly').id,'zip');
