const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
const H=require('../holidays.js');
const d=(y,m,d)=>({y,m,d});
const today=d(2026,12,23);

test('Q notation: complete weeks + elapsed extra days',()=>{
  assert.equal(C.notation(0),'Q0');assert.equal(C.notation(84),'Q12');assert.equal(C.notation(38),'Q5+3');assert.equal(C.notation(6),'Q0+6');assert.throws(()=>C.notation(-1));
});
test('Elapsed dates, year rollover and leap day',()=>{
  assert.equal(C.difference(d(2026,10,15),today),69);
  assert.equal(C.difference(d(2026,12,15),d(2027,1,10)),26);
  assert.equal(C.difference(d(2024,2,28),d(2024,3,1)),2);
  assert.equal(C.difference(d(2025,2,28),d(2025,3,1)),1);
  assert.equal(C.validDate(d(2026,2,29)),false);assert.equal(C.validDate(d(2024,2,29)),true);
  assert.equal(C.validDate(d(2026,4,31)),false);
});
test('Next dose: interval and year rollover',()=>{
  assert.deepEqual(C.addDays(today,84),d(2027,3,17));
  assert.deepEqual(C.addDays(today,14),d(2027,1,6));
  assert.deepEqual(C.addDays(d(2024,2,28),1),d(2024,2,29));
  assert.equal(C.mondayIndex(d(2026,12,23)),2);
});
test('DST spring and autumn: civil days always count exactly',()=>{
  assert.equal(C.difference(d(2026,3,28),d(2026,3,30)),2);
  assert.equal(C.difference(d(2026,10,24),d(2026,10,26)),2);
  assert.deepEqual(C.addDays(d(2026,3,27),7),d(2026,4,3));
  assert.deepEqual(C.addDays(d(2026,10,23),7),d(2026,10,30));
});
test('Manual date formats, inferred year, invalid and future dates',()=>{
  const jan=d(2027,1,10);
  assert.deepEqual(C.parseDate('15/12',jan),{state:'valid',date:d(2026,12,15)});
  assert.deepEqual(C.parseDate('5/1',jan),{state:'valid',date:d(2027,1,5)});
  assert.equal(C.parseDate('15/01',jan).state,'future');
  assert.deepEqual(C.parseDate('15122025',jan),{state:'valid',date:d(2025,12,15)});
  assert.deepEqual(C.parseDate('1512',jan),{state:'valid',date:d(2026,12,15)});
  assert.deepEqual(C.parseDate('29/02/2024',today),{state:'valid',date:d(2024,2,29)});
  for(const s of ['31/02','30/02/2024','31/04','00/01','01/00','1/13','abc','29/02/2026'])assert.equal(C.parseDate(s,today).state,'invalid',s);
  assert.equal(C.parseDate('24/12/2026',today).state,'future');
  assert.equal(C.parseDate('',today).state,'empty');
});
test('Interval parsing with Q, days, zero, validation',()=>{
  assert.deepEqual(C.parseInterval('Q8+3'),{state:'valid',weeks:8,days:3,total:59});
  assert.deepEqual(C.parseInterval('8 + 0'),{state:'valid',weeks:8,days:0,total:56});
  assert.equal(C.parseInterval('0').total,0);
  assert.equal(C.parseInterval('999+6').total,6999);
  for(const s of ['8+7','-2','1.5','+3','1000','8+','Q','8+02','Infinity'])assert.equal(C.parseInterval(s).state,'invalid',s);
  assert.equal(C.parseInterval('').state,'empty');
});
test('Calendar holiday datasets and translation',()=>{
  assert.deepEqual(H.years,[2025,2026,2027]);
  for(const [year,count] of [[2025,13],[2026,12],[2027,12]]){
    const items=Array.from({length:12},(_,i)=>H.forMonth(year,i+1,'es')).flat();assert.equal(items.length,count);
  }
  assert.equal(H.lookup(d(2026,12,26),'ca').name,'Sant Esteve');
  assert.equal(H.lookup(d(2026,12,26),'en').scope,'regional');
  assert.equal(H.lookup(d(2027,1,6),'es').scope,'national');
  assert.equal(H.lookup(d(2027,3,29),'en').name,'Easter Monday');
  assert.equal(H.lookup(d(2027,12,26)),null);
  assert.equal(H.supports(2028),false);assert.equal(H.forMonth(2028,1,'es').length,0);
});
test('UTC ordinal roundtrip across dates',()=>{
  for(let y=1999;y<=2032;y++)for(let m=1;m<=12;m++)for(let day=1;day<=C.monthLength(y,m);day++)assert.deepEqual(C.fromOrdinal(C.ordinal(d(y,m,day))),d(y,m,day));
});
