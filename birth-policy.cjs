'use strict';
const calendar=require('./calendar.cjs');
const BRANCHES=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
function normalizeBirth({solarDate,time,dayBoundary,leapRule}){
 calendar.solarToLunar(solarDate);
 if(!['midnight','zi-start'].includes(dayBoundary))throw new RangeError('Choose dayBoundary: midnight or zi-start explicitly.');
 if(!['same-month','split-15'].includes(leapRule))throw new RangeError('Choose leapRule: same-month or split-15 explicitly.');
 if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('A known birth time HH:mm is required.');
 const [hour,minute]=time.split(':').map(Number),date=calendar.parseDate(solarDate);
 let effectiveDate=calendar.format(date),shifted=false;
 if(hour===23&&dayBoundary==='zi-start'){
  const nextJd=calendar.jdFromDate(date.day,date.month,date.year)+1;
  const next=new Date((nextJd-2440588)*86400000);effectiveDate=next.toISOString().slice(0,10);
  calendar.solarToLunar(effectiveDate);shifted=true;
 }
 const timeIndex=Math.floor((hour+1)/2)%12;
 const lunar=calendar.solarToLunar(effectiveDate);
 const calculationMonth=lunar.leap&&leapRule==='split-15'&&lunar.day>15?lunar.month%12+1:lunar.month;
 return Object.freeze({civilDate:calendar.format(date),civilTime:time,effectiveDate,timeIndex,hourBranch:BRANCHES[timeIndex],dayBoundary,leapRule,shifted,lunar,calculationMonth});
}
module.exports={normalizeBirth};
