import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

test('roles, verification and automatic points', async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'sanctuary-'));const port=3197;const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),DB_PATH:path.join(dir,'test.sqlite')},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('Server startup timed out')),15000);server.stdout.on('data',x=>{if(String(x).includes('API listening')){clearTimeout(timer);resolve()}});server.on('exit',code=>reject(Error('Server exited '+code)))});
  let call=async(route,method='GET',body,cookie)=>{let r=await fetch(`http://127.0.0.1:${port}/api${route}`,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}};
  assert.equal((await call('/data')).status,401);
  let admin=(await call('/login','POST',{username:'admin',password:'admin123'})).cookie;
  let officer=(await call('/login','POST',{username:'officer',password:'officer123'})).cookie;
  let member=(await call('/login','POST',{username:'member',password:'member123'})).cookie;
  assert.equal((await call('/members','POST',{name:'No access'},member)).status,403);
  assert.equal((await call('/data','GET',null,member)).data.members.length,1);
  let newMember=await call('/members','POST',{name:'Test Server',joined:'2020-01-01',group_name:'Junior'},admin);assert.equal(newMember.status,200);let id=newMember.data.id;assert.match(id,/^AS-\d{4}-\d{4,}$/);
  await call('/meetings','POST',{title:'Test meeting',date:'2026-12-06',time:'09:00'},admin);
  let data=(await call('/data','GET',null,admin)).data;let meeting=data.meetings.find(m=>m.title==='Test meeting');
  let pending=await call('/attendance','POST',{meeting_id:meeting.id,member_id:id,status:'Late',reason:'Traffic'},officer);assert.equal(pending.data.verified,0);
  data=(await call('/data','GET',null,admin)).data;let a=data.attendance.find(x=>x.member_id===id&&x.meeting_id===meeting.id);assert.equal(data.transactions.filter(x=>x.member_id===id).length,0);
  await call(`/attendance/${a.id}/verify`,'POST',{reason_valid:true},admin);data=(await call('/data','GET',null,admin)).data;assert.equal(data.members.find(x=>x.id===id).total,1);
  await call('/attendance','POST',{meeting_id:meeting.id,member_id:id,status:'Absent',reason:'',reason_valid:false},admin);data=(await call('/data','GET',null,admin)).data;assert.equal(data.members.find(x=>x.id===id).total,-3);assert.equal(data.attendance.filter(x=>x.member_id===id&&x.meeting_id===meeting.id).length,1);
  await call('/schedules','POST',{title:'Test service',date:'2026-12-06',time:'08:00',call_time:'07:45',type:'8 AM'},admin);data=(await call('/data','GET',null,admin)).data;let schedule=data.schedules.find(x=>x.title==='Test service');await call('/assignments','POST',{schedule_id:schedule.id,member_id:id,substitute:true},admin);data=(await call('/data','GET',null,admin)).data;let assignment=data.assignments.find(x=>x.schedule_id===schedule.id&&x.member_id===id);
  await call('/service-attendance','POST',{assignment_id:assignment.id,status:'Present',arrival:'07:30'},officer);data=(await call('/data','GET',null,admin)).data;assert.equal(data.members.find(x=>x.id===id).total,-3);let service=data.serviceAttendance.find(x=>x.assignment_id===assignment.id);await call(`/service-attendance/${service.id}/verify`,'POST',{},admin);data=(await call('/data','GET',null,admin)).data;assert.equal(data.members.find(x=>x.id===id).total,6); // -3 + 3 on time + 1 early + 2 substitute + 3 8AM
  let prior=new Date();prior.setUTCDate(1);prior.setUTCMonth(prior.getUTCMonth()-1);let month=prior.toISOString().slice(0,7);let meetingDate=month+'-10';await call('/meetings','POST',{title:'Closed period meeting',date:meetingDate,time:'09:00'},admin);data=(await call('/data','GET',null,admin)).data;let closed=data.meetings.find(x=>x.title==='Closed period meeting');for(const m of data.meetings.filter(x=>x.date.startsWith(month)))await call('/attendance','POST',{meeting_id:m.id,member_id:id,status:'Present'},admin);await call('/attendance','POST',{meeting_id:closed.id,member_id:id,status:'Present'},admin);data=(await call('/data','GET',null,admin)).data;assert.equal(data.transactions.filter(t=>t.member_id===id&&t.source_key===`bonus:${id}:${month}`).length,1);
  let p={member_id:id,date:'2026-12-06',description:'Using cellphone during meeting'};assert.equal((await call('/points','POST',p,admin)).status,200);assert.equal((await call('/points','POST',p,admin)).status,400);
 } finally {server.kill();rmSync(dir,{recursive:true,force:true})}
});
