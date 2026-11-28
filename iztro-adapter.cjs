'use strict';
// Research bridge: load pinned iztro in a private CommonJS cache, replacing its
// calendar dependency and lunar-date validator. No package/global monkey patches.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const calendar=require('./calendar.cjs');
function defaultIztroRoot(){if(process.env.IZTRO_PATH)return process.env.IZTRO_PATH;try{return path.dirname(require.resolve('iztro/package.json'));}catch{return path.resolve(__dirname,'node_modules','iztro');}}
function createEngine(packageRoot=defaultIztroRoot()){
 const meta=JSON.parse(fs.readFileSync(path.join(packageRoot,'package.json'),'utf8'));
 if(meta.version!=='2.6.2')throw new Error('This bridge has been checked only with iztro 2.6.2.');
 const libRoot=path.resolve(packageRoot,'lib');
 const hostRequire=createRequire(path.join(packageRoot,'package.json'));
 const oldCalendar=hostRequire('lunar-lite');
 const facade=Object.freeze({
  solar2lunar(date){const l=calendar.solarToLunar(date);return {lunarYear:l.year,lunarMonth:l.month,lunarDay:l.day,isLeap:l.leap,toString:()=>calendar.format(l)};},
  lunar2solar(date,isLeap=false){const p=calendar.parseDate(date),s=calendar.lunarToSolar({...p,leap:isLeap});return {solarYear:s.year,solarMonth:s.month,solarDay:s.day,toString:()=>calendar.format(s)};},
  normalizeDateStr(date){const d=calendar.parseDate(date);return [d.year,d.month,d.day];},
  getHeavenlyStemAndEarthlyBranchBySolarDate(date,timeIndex,options){return calendar.ganzhi(date,timeIndex,options);},
  getHeavenlyStemAndEarthlyBranchByLunarDate(date,timeIndex,isLeap,options){return calendar.ganzhi(facade.lunar2solar(date,isLeap).toString(),timeIndex,options);},
  getTotalDaysOfLunarMonth(date){const l=calendar.solarToLunar(date);return calendar.lunarMonthLength(l.year,l.month,l.leap);},
  // Zodiac names and Western Sun-sign lookup have no lunar-date conversion.
  getZodiac:oldCalendar.getZodiac,getSign:oldCalendar.getSign,
 });
 const cache=new Map();
 function load(file){
  file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;
  if(!file.startsWith(libRoot+path.sep))throw new Error('Unexpected internal module path');
  const module={exports:{}};cache.set(file,module);
  if(file.endsWith('.json')){module.exports=JSON.parse(fs.readFileSync(file,'utf8'));return module.exports;}
  const resolve=createRequire(file);
  function requireLocal(name){
   if(name==='lunar-lite')return facade;
   const target=resolve.resolve(name);
   if(target.startsWith(libRoot+path.sep))return load(target);
   return resolve(name);
  }
  new Function('exports','require','module','__filename','__dirname',fs.readFileSync(file,'utf8'))(module.exports,requireLocal,module,file,path.dirname(file));
  if(file===path.join(libRoot,'utils','validation.js')){
   module.exports.validateDate=function(date,type='solar',isLeap=false){
    if(type==='solar'){calendar.solarToLunar(date);return;}
    if(type!=='lunar')throw new RangeError('Unknown date type');
    calendar.lunarToSolar({...calendar.parseDate(date),leap:isLeap});
   };
  }
  return module.exports;
 }
 const iztro=load(path.join(libRoot,'index.js'));
 function natal({solarDate,timeIndex,gender,leapRule='same-month'}){
  if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>11)throw new RangeError('Late Zi is disabled until day-boundary verification is complete.');
  if(!['same-month','split-15'].includes(leapRule))throw new RangeError('Unknown leap-month policy.');
  calendar.solarToLunar(solarDate);
  const chart=iztro.astro.withOptions({type:'solar',dateStr:solarDate,timeIndex,gender,fixLeap:leapRule==='split-15',language:'vi-VN',config:{yearDivide:'normal',horoscopeDivide:'normal',dayDivide:'current',algorithm:'default'}});
  // Return a data snapshot: fortune-period methods and alternate policies are
  // intentionally not exposed as validated features in this calendar task.
  return {calendar:calendar.version,timeZone:'+07:00',engine:'iztro 2.6.2',researchOnly:true,policies:{year:'lunar-new-year',month:'civil-lunar-month',leapMonth:leapRule,lateZi:'use-birth-policy-wrapper'},solarDate:chart.solarDate,lunarDate:{...calendar.solarToLunar(solarDate)},rawDates:JSON.parse(JSON.stringify(chart.rawDates)),menh:chart.earthlyBranchOfSoulPalace,than:chart.earthlyBranchOfBodyPalace,cuc:chart.fiveElementsClass,palaces:chart.palaces.map(p=>({name:p.name,chi:p.earthlyBranch,can:p.heavenlyStem,body:p.isBodyPalace,majorStars:p.majorStars.map(s=>({name:s.name,brightness:s.brightness,mutagen:s.mutagen||null})),minorStars:p.minorStars.map(s=>s.name)}))};
 }
 function birth(input){const policy=require('./birth-policy.cjs').normalizeBirth(input);return {...natal({solarDate:policy.effectiveDate,timeIndex:policy.timeIndex,gender:input.gender,leapRule:policy.leapRule}),birthContext:policy};}
 return Object.freeze({natal,birth,calendar,facade});
}
module.exports={createEngine};
