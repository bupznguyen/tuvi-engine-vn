'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),calendar=require('./calendar.cjs');
const SOURCE='https://www.xemamlich.uhm.vn/calrules_en.html';
// External month-start examples from Ho Ngoc Duc's published 1984/1985 tables.
const references=[
 ['1983-12-04',1983,11,1,false], // outside public birth range? supported (>=1924)
 ['1984-01-03',1983,12,1,false],['1984-02-02',1984,1,1,false],
 ['1984-03-03',1984,2,1,false],['1984-04-01',1984,3,1,false],
 ['1984-05-01',1984,4,1,false],['1984-05-30',1984,5,1,false],
 ['1984-06-29',1984,6,1,false],['1984-07-28',1984,7,1,false],
 ['1984-08-27',1984,8,1,false],['1984-09-25',1984,9,1,false],
 ['1984-10-24',1984,10,1,false],['1984-11-23',1984,11,1,false],
 ['1984-12-22',1984,12,1,false],['1985-01-21',1985,1,1,false],
 ['1985-02-20',1985,2,1,false],['1985-03-21',1985,2,1,true],
 ['1985-04-20',1985,3,1,false],['1985-05-20',1985,4,1,false],
 ['1985-06-18',1985,5,1,false],['1985-07-18',1985,6,1,false],
 ['1985-08-16',1985,7,1,false],['1985-09-15',1985,8,1,false],
 ['1985-10-14',1985,9,1,false],['1985-11-12',1985,10,1,false],
 ['1985-12-12',1985,11,1,false],['1986-01-10',1985,12,1,false]
];
for(const [date,year,month,day,leap] of references){const expected={year,month,day,leap};assert.deepEqual(calendar.solarToLunar(date),expected,date);assert.equal(calendar.format(calendar.lunarToSolar(expected)),calendar.format(calendar.parseDate(date)),date);}
assert.equal(calendar.lunarMonthLength(1985,2,true),30);
assert.throws(()=>calendar.lunarToSolar({year:1984,month:10,day:1,leap:true}));
assert.throws(()=>calendar.lunarToSolar({year:1985,month:2,day:31,leap:true}));
assert.throws(()=>calendar.solarToLunar('2025-02-29'));
assert.throws(()=>calendar.solarToLunar('2024-02/01'));
assert.throws(()=>calendar.solarToLunar(new Date()));
assert.throws(()=>calendar.ganzhi('1985-1-21',12));
assert.throws(()=>calendar.ganzhi('1985-1-21',6,{year:'exact',month:'normal'}));
let roundTrips=0,years=0,leapYears=0;
for(let year=1924;year<=2100;year++){
 const months=calendar.lunarYearMonths(year);years++;if(months.length===13)leapYears++;
 assert.equal(months.filter(m=>m.leap).length,months.length-12);
 for(let month=1;month<=12;month++)assert.equal(months.filter(m=>m.month===month&&!m.leap).length,1);
}
for(let jd=calendar.jdFromDate(1,1,1924);jd<=calendar.jdFromDate(31,12,2100);jd++){
 const dt=new Date((jd-2440588)*86400000),date=dt.toISOString().slice(0,10),l=calendar.solarToLunar(date);
 assert.equal(calendar.format(calendar.lunarToSolar(l)),calendar.format(calendar.parseDate(date)),date);roundTrips++;
}
const {createEngine}=require('./iztro-adapter.cjs'),engine=createEngine();
const detached=engine.facade.getHeavenlyStemAndEarthlyBranchByLunarDate;
assert.deepEqual(detached('1985-1-1',6,false,{year:'normal',month:'normal'}).yearly,['乙','丑']);
const baseline=require(process.env.IZTRO_PATH||'iztro');
const dates=['1968-1-29','1985-1-21','1985-3-21','1985-4-19','1985-4-20','1996-4-5','2023-3-22','2025-7-25','2026-2-16','2026-2-17'];
let charts=0;const examples=[];
for(const date of dates)for(let timeIndex=0;timeIndex<12;timeIndex++)for(const gender of ['Nam','Nữ']){
 const chart=engine.natal({solarDate:date,timeIndex,gender}),l=calendar.solarToLunar(date);
 assert.deepEqual(chart.lunarDate,l);const raw=chart.rawDates.lunarDate;
 assert.equal(raw.lunarYear,l.year);assert.equal(raw.lunarMonth,l.month);assert.equal(raw.lunarDay,l.day);assert.equal(raw.isLeap,l.leap);
 assert.equal(chart.palaces.length,12);const stars=chart.palaces.flatMap(p=>p.majorStars.map(s=>s.name));assert.equal(stars.length,14);assert.equal(new Set(stars).size,14);charts++;
 if(timeIndex===6&&gender==='Nam')examples.push(chart);
}
// Ensure the adapter's private loader never changes the installed/original engine.
const cn=baseline.astro.bySolar('1985-1-21',6,'Nam',false,'vi-VN').rawDates.lunarDate;
assert.equal(cn.lunarYear,1984);assert.equal(cn.lunarMonth,12);
assert.throws(()=>engine.facade.lunar2solar('1984-10-1',true));
assert.throws(()=>engine.natal({solarDate:'1985-1-21',timeIndex:12,gender:'Nam'}));
// Same civil inputs must produce the same result on machines in other time zones.
const {execFileSync}=require('node:child_process');
const tzScript="const c=require('./calendar.cjs');const e=require('./iztro-adapter.cjs').createEngine();console.log(JSON.stringify({lunar:c.solarToLunar('1985-1-21'),solar:c.lunarToSolar({year:1985,month:2,day:30,leap:true}),chart:e.natal({solarDate:'1968-1-29',timeIndex:6,gender:'Nam'})}));";
const zones=['UTC','Asia/Ho_Chi_Minh','America/New_York'];
const outputs=zones.map(TZ=>execFileSync(process.execPath,['-e',tzScript],{cwd:__dirname,env:{...process.env,TZ},encoding:'utf8'}));
assert.ok(outputs.every(s=>s===outputs[0]));
const report={status:'passed',timeZone:7,supportedSolarYears:[1924,2100],externalReferences:references.length,referenceSource:SOURCE,yearsChecked:years,leapYearsChecked:leapYears,roundTrips,calendarWiredChartCases:charts,hostTimeZonesChecked:zones,originalEngineUnchanged:true,lateZiEnabled:false,independentStarPlacementVerified:false,productionChanged:false,examples};
fs.writeFileSync(__dirname+'/test-results.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,examples:examples.slice(0,2).map(c=>({solar:c.solarDate,lunar:c.lunarDate,yearCanChi:c.rawDates.chineseDate.yearly,menh:c.menh,cuc:c.cuc}))},null,2));
