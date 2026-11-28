'use strict';
// Vietnamese civil calendar, UTC+7. Astronomical formulas retained from the
// site's calendar core; rules: Ho Ngoc Duc, Computing the Vietnamese calendar.
// This module has no browser, network, local-time-zone or astrology dependency.
const MIN_YEAR=1924,MAX_YEAR=2100,TIME_ZONE=7;
const mod=(v,n)=>((v%n)+n)%n;
function jdFromDate(d,m,y){const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;}
function fromJd(jd){const dt=new Date((jd-2440588)*86400000);return {year:dt.getUTCFullYear(),month:dt.getUTCMonth()+1,day:dt.getUTCDate()};}
function newMoon(k){
 const T=k/1236.85,T2=T*T,T3=T2*T,dr=Math.PI/180;
 let jd=2415020.75933+29.53058868*k+0.0001178*T2-0.000000155*T3;
 jd+=0.00033*Math.sin((166.56+132.87*T-0.009173*T2)*dr);
 const M=359.2242+29.10535608*k-0.0000333*T2-0.00000347*T3;
 const Mp=306.0253+385.81691806*k+0.0107306*T2+0.00001236*T3;
 const F=21.2964+390.67050646*k-0.0016528*T2-0.00000239*T3;
 const C=(0.1734-0.000393*T)*Math.sin(M*dr)+0.0021*Math.sin(2*dr*M)-0.4068*Math.sin(Mp*dr)+0.0161*Math.sin(2*dr*Mp)-0.0004*Math.sin(3*dr*Mp)-0.0104*Math.sin(2*dr*F)-0.0051*Math.sin(dr*(M+Mp))-0.0074*Math.sin(dr*(M-Mp))+0.0004*Math.sin(dr*(2*F+M))-0.0004*Math.sin(dr*(2*F-M))-0.0006*Math.sin(dr*(2*F+Mp))+0.0010*Math.sin(dr*(2*F-Mp))+0.0005*Math.sin(dr*(2*Mp+M));
 const dt=T < -11?0.001+0.000839*T+0.0002261*T2-0.00000845*T3-0.000000081*T*T3:-0.000278+0.000265*T+0.000262*T2;
 return Math.floor(jd+C-dt+0.5+TIME_ZONE/24);
}
function sunSector(jd){const T=(jd-2451545.5-TIME_ZONE/24)/36525,T2=T*T,dr=Math.PI/180;const M=357.52910+35999.05030*T-0.0001559*T2-0.00000048*T*T2;const L0=280.46645+36000.76983*T+0.0003032*T2;const DL=(1.914600-0.004817*T-0.000014*T2)*Math.sin(dr*M)+(0.019993-0.000101*T)*Math.sin(2*dr*M)+0.000290*Math.sin(3*dr*M);let L=(L0+DL)*dr;L-=2*Math.PI*Math.floor(L/(2*Math.PI));return Math.floor(L/(2*Math.PI)*12);}
function month11(year){const k=Math.floor((jdFromDate(31,12,year)-2415021)/29.530588853);let nm=newMoon(k);if(sunSector(nm)>=9)nm=newMoon(k-1);return nm;}
function leapOffset(a11){const k=Math.floor((a11-2415021.076998695)/29.530588853+0.5);let last=0,i=1,arc=sunSector(newMoon(k+i));do{last=arc;i++;arc=sunSector(newMoon(k+i));}while(arc!==last&&i<14);return i-1;}
function rawLunar(d,m,y){
 const jd=jdFromDate(d,m,y);let k=Math.floor((jd-2415021.076998695)/29.530588853);
 // The approximate lunation index is not always the preceding civil new moon.
 // Bracket it explicitly (e.g. 2062-04-09 otherwise becomes lunar day zero).
 let start=newMoon(k);
 while(start>jd){k--;start=newMoon(k);}
 while(newMoon(k+1)<=jd){k++;start=newMoon(k);}
 let a11=month11(y),b11=a11,year;
 if(a11>=start){year=y;a11=month11(y-1);}else{year=y+1;b11=month11(y+1);}
 const day=jd-start+1,diff=Math.floor((start-a11)/29);let leap=false,month=diff+11;
 if(b11-a11>365){const offset=leapOffset(a11);if(diff>=offset){month=diff+10;leap=diff===offset;}}
 if(month>12)month-=12;if(month>=11&&diff<4)year--;
 return {year,month,day,leap};
}
function parseDate(value){
 // Date objects represent instants and would invite a hidden host-time-zone policy.
 if(typeof value!=='string')throw new TypeError('Use an explicit YYYY-MM-DD civil date string.');
 const match=/^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(value);if(!match)throw new RangeError('Invalid civil date syntax.');
 return {year:Number(match[1]),month:Number(match[3]),day:Number(match[4])};
}
function validateSolarParts(date,allowInternal=false){
 const {year:y,month:m,day:d}=date;
 const low=allowInternal?MIN_YEAR-1:MIN_YEAR,high=allowInternal?MAX_YEAR+1:MAX_YEAR;
 if(![y,m,d].every(Number.isInteger)||y<low||y>high||m<1||m>12||d<1||d>31)throw new RangeError('Solar date outside supported range or invalid.');
 const back=fromJd(jdFromDate(d,m,y));if(back.year!==y||back.month!==m||back.day!==d)throw new RangeError('Solar date does not exist.');return date;
}
function solarToLunar(value){const p=validateSolarParts(parseDate(value));return Object.freeze(rawLunar(p.day,p.month,p.year));}
const yearCache=new Map();
function lunarYearMonths(year){
 if(!Number.isInteger(year)||year<MIN_YEAR-1||year>MAX_YEAR)throw new RangeError('Lunar year outside supported range.');
 if(yearCache.has(year))return yearCache.get(year);
 const result=[];let current;
 const start=jdFromDate(1,1,year),end=jdFromDate(1,3,year+1);
 for(let jd=start;jd<end;jd++){
  const s=fromJd(jd),l=rawLunar(s.day,s.month,s.year);if(l.year!==year)continue;
  if(!current||current.month!==l.month||current.leap!==l.leap){current={year,month:l.month,leap:l.leap,startJd:jd,length:0};result.push(current);}
  current.length++;
 }
 if(![12,13].includes(result.length)||result.some(m=>![29,30].includes(m.length)))throw new Error('Calendar month invariant failed for '+year);
 const frozen=Object.freeze(result.map(m=>Object.freeze(m)));yearCache.set(year,frozen);return frozen;
}
function lunarToSolar({year,month,day,leap=false}){
 if(typeof leap!=='boolean'||![year,month,day].every(Number.isInteger))throw new TypeError('Lunar fields must be integers and leap must be boolean.');
 const slot=lunarYearMonths(year).find(x=>x.month===month&&x.leap===leap);
 if(!slot)throw new RangeError('This lunar month or leap month does not exist.');
 if(day<1||day>slot.length)throw new RangeError('This lunar day does not exist.');
 const solar=fromJd(slot.startJd+day-1);validateSolarParts(solar);return Object.freeze(solar);
}
function lunarMonthLength(year,month,leap=false){if(typeof leap!=='boolean')throw new TypeError('leap must be boolean');const slot=lunarYearMonths(year).find(x=>x.month===month&&x.leap===leap);if(!slot)throw new RangeError('Lunar month does not exist.');return slot.length;}
const STEMS=Object.freeze(['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']);
const BRANCHES=Object.freeze(['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']);
function ganzhi(value,timeIndex=0,options={year:'normal',month:'normal'}){
 if(options.year!==undefined&&options.year!=='normal'||options.month!==undefined&&options.month!=='normal')throw new RangeError('Step 1 supports lunar-year/month boundaries only; solar-term boundaries are not enabled.');
 // Late Zi is deliberately gated until the separate day-boundary task.
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>11)throw new RangeError('Late Zi hour requires the separately verified day-boundary policy.');
 const p=validateSolarParts(parseDate(value)),l=rawLunar(p.day,p.month,p.year),off=mod(l.year-1984,60);
 const jd=jdFromDate(p.day,p.month,p.year),dayStem=mod(jd+9,10),monthStem=mod((off%10%5)*2+2+l.month-1,10);
 const result={yearly:[STEMS[off%10],BRANCHES[off%12]],monthly:[STEMS[monthStem],BRANCHES[(l.month+1)%12]],daily:[STEMS[dayStem],BRANCHES[mod(jd+1,12)]],hourly:[STEMS[mod((dayStem%5)*2+timeIndex,10)],BRANCHES[timeIndex]]};
 result.toString=()=>['yearly','monthly','daily','hourly'].map(k=>result[k].join('')).join(' ');return result;
}
const format=d=>d.year+'-'+d.month+'-'+d.day;
module.exports={version:'vn-calendar-step1-0.1.0',timeZone:TIME_ZONE,supportedSolarYears:[MIN_YEAR,MAX_YEAR],solarToLunar,lunarToSolar,lunarMonthLength,lunarYearMonths,ganzhi,parseDate,format,jdFromDate};
