'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const calendar=require('./calendar.cjs'),{normalizeBirth}=require('./birth-policy.cjs'),engine=require('./iztro-adapter.cjs').createEngine();
const BRANCHES=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
const all=[],inputRows=[],boundaryChecks=[];
function add(solarDate,time,dayBoundary,leapRule,gender='Nam'){
 const input={solarDate,time,dayBoundary,leapRule,gender},context=normalizeBirth(input),chart=engine.birth(input),id=all.length;
 assert.deepEqual(chart.lunarDate,context.lunar);assert.equal(chart.birthContext.effectiveDate,context.effectiveDate);
 all.push({id,input,context,chart});inputRows.push({id,year:context.lunar.year,month:context.calculationMonth,day:context.lunar.day,timeIndex:context.timeIndex,gender});return chart;
}
const baseDates=['1968-01-28','1985-01-20','1985-03-20','1985-04-19','1999-12-31','2000-02-28','2000-02-29','2023-03-21','2025-07-24','2025-08-08','2025-08-09','2025-08-22','2026-02-16','2026-12-31'];
for(const date of baseDates)for(const dayBoundary of ['midnight','zi-start'])for(const leapRule of ['same-month','split-15'])for(const gender of ['Nam','Nữ']){
 const late=add(date,'23:00',dayBoundary,leapRule,gender);
 add(date,'22:59',dayBoundary,leapRule,gender);add(date,'23:59',dayBoundary,leapRule,gender);
 const effective=late.birthContext.effectiveDate;
 const midnight=engine.birth({solarDate:effective,time:'00:00',dayBoundary,leapRule,gender});
 assert.deepEqual(late.palaces,midnight.palaces);assert.deepEqual(late.rawDates,midnight.rawDates);
 if(dayBoundary==='midnight')assert.equal(effective,calendar.format(calendar.parseDate(date)));
 else assert.notEqual(effective,calendar.format(calendar.parseDate(date)));
 boundaryChecks.push({date,dayBoundary,leapRule,gender,calculationDate:effective});
}
assert.throws(()=>normalizeBirth({solarDate:'2026-1-1',time:'23:00',leapRule:'same-month'}));
assert.throws(()=>normalizeBirth({solarDate:'2026-1-1',time:'24:00',dayBoundary:'midnight',leapRule:'same-month'}));
assert.throws(()=>normalizeBirth({solarDate:'2100-12-31',time:'23:00',dayBoundary:'zi-start',leapRule:'same-month'}));
// Broad ordinary-date coverage across all ten year stems.
for(let year=1984;year<=1993;year++)for(const month of [1,6,12])for(const day of [1,15,29]){
 const solar=calendar.format(calendar.lunarToSolar({year,month,day}));
 for(const hour of ['00:00','06:00','12:00','18:00'])for(const gender of ['Nam','Nữ'])add(solar,hour,'midnight','same-month',gender);
}
// Find one full lunar month/hour for each Cục, then cover all 30 birth days.
const seeds=new Map();
outer:for(let year=1984;year<=1993;year++)for(let month=1;month<=12;month++){
 if(calendar.lunarMonthLength(year,month)!==30)continue;
 const solar=calendar.format(calendar.lunarToSolar({year,month,day:1}));
 for(let timeIndex=0;timeIndex<12;timeIndex++){
  const chart=engine.natal({solarDate:solar,timeIndex,gender:'Nam'}),cuc=Number((chart.cuc.match(/[2-6]/)||[])[0])||({'Thủy Nhị Cục':2,'Mộc Tam Cục':3,'Kim Tứ Cục':4,'Thổ Ngũ Cục':5,'Hỏa Lục Cục':6})[chart.cuc];
  if(!seeds.has(cuc))seeds.set(cuc,{year,month,timeIndex});if(seeds.size===5)break outer;
 }
}
assert.equal(seeds.size,5);
const tableCases=[];
for(const [cuc,seed] of seeds)for(let day=1;day<=30;day++){
 const solar=calendar.format(calendar.lunarToSolar({year:seed.year,month:seed.month,day})),time=String(seed.timeIndex*2).padStart(2,'0')+':00';
 const chart=add(solar,time,'midnight','same-month');tableCases.push({id:all.length-1,cuc,day,chart});
}
const stdout=execFileSync('python',['-W','ignore',__dirname+'/reference-runner.py'],{input:JSON.stringify({charts:inputRows}),encoding:'utf8',maxBuffer:20*1024*1024,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
const reference=JSON.parse(stdout),referenceById=new Map(reference.charts.map(r=>[r.id,r])),differences=[],brightnessDifferences=[];
for(const row of all){
 const r=referenceById.get(row.id),c=row.chart,stars=Object.fromEntries(c.palaces.flatMap(p=>p.majorStars.map(s=>[s.name.toLocaleLowerCase('vi'),p.chi])));
 const cuc=({'Thủy Nhị Cục':2,'Mộc Tam Cục':3,'Kim Tứ Cục':4,'Thổ Ngũ Cục':5,'Hỏa Lục Cục':6})[c.cuc];
 const fields=[];if(c.menh!==r.menh)fields.push({field:'menh',ours:c.menh,reference:r.menh});if(c.than!==r.than)fields.push({field:'than',ours:c.than,reference:r.than});if(cuc!==r.cuc)fields.push({field:'cuc',ours:cuc,reference:r.cuc});
 for(const [name,chi] of Object.entries(r.stars))if(stars[name]!==chi)fields.push({field:name,ours:stars[name],reference:chi});
 if(fields.length)differences.push({id:row.id,input:row.input,normalized:row.context,fields});
}
const ziweiTable=new Map(reference.ziweiTable.map(r=>[r.cuc+'-'+r.day,r.branchIndex]));
for(const row of tableCases){const palace=row.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='Tử Vi'));assert.equal(BRANCHES.indexOf(palace.chi),ziweiTable.get(row.cuc+'-'+row.day),'Cục '+row.cuc+', ngày '+row.day);}
const leap15=calendar.format(calendar.lunarToSolar({year:1985,month:2,day:15,leap:true})),leap16=calendar.format(calendar.lunarToSolar({year:1985,month:2,day:16,leap:true}));
assert.equal(normalizeBirth({solarDate:leap15,time:'12:00',dayBoundary:'midnight',leapRule:'split-15'}).calculationMonth,2);
assert.equal(normalizeBirth({solarDate:leap16,time:'12:00',dayBoundary:'midnight',leapRule:'split-15'}).calculationMonth,3);
const report={status:differences.length?'differences-found':'passed',cases:all.length,boundaryCases:boundaryChecks.length,independentMajorStarComparisons:all.length*14,ziweiDayCucTableCases:tableCases.length,reference:{repository:'https://github.com/doanguyen/lasotuvi',commit:'ace8379a3ea033674e8a9096f5b98a9e2041eace',license:'MIT',input:'Normalized Vietnamese lunar date; placement compared independently, normalization checked separately.'},policies:{dayBoundary:['midnight','zi-start'],leapRule:['same-month','split-15']},differences,notVerified:['Minor/auxiliary star placements','Brightness tables','Tứ Hóa rules','Fortune periods','Consensus of all schools'],productionChanged:false};
fs.writeFileSync(__dirname+'/policy-reference-results.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,differences:differences.slice(0,3)},null,2));
assert.equal(differences.length,0);
