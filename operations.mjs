const configured = JSON.parse(process.env.CHECK_TARGETS || '{}');
const targets = new Map(Object.entries(configured).map(([name,value])=>{
  const url = new URL(value);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.hash) {
    throw Error('CHECK_TARGETS must contain HTTP(S) URLs without credentials or fragments');
  }
  return [name,url];
}));

async function check(target){
  const start=performance.now();
  let status='Unavailable', detail='Connection failed or timed out';
  try {
    const response=await fetch(target,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(3500)});
    await response.body?.cancel();
    detail='HTTP '+response.status;
    if (response.ok) status='Healthy';
  } catch {}
  return {status,detail,latency:Math.round(performance.now()-start)};
}
let scheduledRunning=false;
export const actions={
  async probe({input,name,role,insert,fail,scheduled=false}) {
    if (role!=='admin') fail('Administrator access required',403);
    const alias=input.data?.Target;
    if (!scheduled&&!targets.has(alias)) fail(targets.size?'Configured targets: '+[...targets.keys()].join(', '):'Configure CHECK_TARGETS on the server first');
    if (scheduledRunning) fail('A monitoring pass is in progress',409);
    scheduledRunning=true;
    try {
      const selected=scheduled?targets:[[alias,targets.get(alias)]];
      let message;
      for (const [label,url] of selected){
        const {status,detail,latency}=await check(url);
        insert('checks',name,{Target:label,Status:status,Response:detail,'Latency ms':latency,Time:new Date().toISOString()});
        message=label+': '+status;
      }
      return {message};
    } finally {scheduledRunning=false;}
  }
};
