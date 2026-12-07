'use strict';
const Sales=(()=>{
  const metrics={ordered:['Order value','All order amounts, including unpaid balances.','ordered'],
    paid:['Payments','Payments received before refunds.','paid'],net:['Net sales','Payments received minus refunds.','paid - refund']};
  const fields='id,date,region,ordered,paid,refund';
  function parse(raw){
    const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if(lines.shift()!==fields||!lines.length||lines.length>10000)throw Error('Use the sample CSV header and 1–10,000 rows.');
    const seen=new Set();
    return lines.map((line,i)=>{
      const cells=line.split(','),[id,date,region,...nums]=cells;
      const d=new Date(date+'T00:00:00Z');
      if(cells.length!==6||!/^[a-z0-9_-]{1,64}$/i.test(id)||seen.has(id)||
        !/^20\d\d-\d\d-\d\d$/.test(date)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date||
        !['North','West'].includes(region)||!nums.every(n=>/^\d{1,9}$/.test(n)))throw Error('Invalid order or duplicate ID on line '+(i+2)+'.');
      seen.add(id);
      const [ordered,paid,refund]=nums.map(Number);
      if(paid>ordered||refund>paid)throw Error('Expected refund ≤ paid ≤ ordered on line '+(i+2)+'.');
      return {id,date,region,ordered,paid,refund};
    });
  }
  function shift(month,delta){const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);return d.toISOString().slice(0,7);}
  function plan(rows,question,role='analyst',choice=null){
    if(!['analyst','north'].includes(role))throw Error('Choose a valid role.');
    if(typeof question!=='string'||question.length>180)throw Error('Ask one short sales question.');
    const q=question.toLowerCase().replace(/[?.,!]/g,' ').replace(/\s+/g,' ').trim();
    const tokens=q.split(' ');
    const dates=q.match(/\b20\d\d-(?:0[1-9]|1[012])\b/g)||[];
    const allowed='what was were is are our the how much did we make in for by region north west all regions total show me give last this month previous sales revenue orders order ordered value payments paid gross net after refunds before from during'.split(' ');
    if(!/\b(sales|revenue|order|orders|ordered|paid|payments)\b/.test(q)||tokens.some(t=>!allowed.includes(t)&&!dates.includes(t)))
      throw Error('Try “Net sales last month by region” or “North payments in 2026-11”. Use a single month.');
    const last=/\b(last|previous) month\b/.test(q),current=q.includes('this month');
    if(dates.length+Number(last)+Number(current)!==1)throw Error('Specify one month, such as 2026-11, last month or this month.');
    const north=tokens.includes('north'),west=tokens.includes('west');
    if((north&&west)||((north||west)&&tokens.includes('all')))throw Error('Choose a single region or all regions.');
    if(role==='north'&&west)throw Error('West is outside the North manager scope.');
    const region=role==='north'||north?'North':west?'West':null;
    const cutoff=rows.reduce((v,e)=>e.date>v?e.date:v,'');
    const month=dates[0]||shift(cutoff.slice(0,7),last?-1:0);
    const matches=[];
    if(/\b(order|orders|ordered)\b/.test(q))matches.push('ordered');
    if(/\b(paid|payments|before refunds)\b/.test(q)&&!q.includes('after refunds'))matches.push('paid');
    if(/\b(net|after refunds)\b/.test(q))matches.push('net');
    if(matches.length>1||q.includes('gross'))throw Error('Choose one basis. Use order value, payments or net sales.');
    const metric=matches[0]||choice;
    if(!metric)return {clarify:true,month,region,role,cutoff};
    if(!Object.hasOwn(metrics,metric))throw Error('Unknown metric.');
    const params=[month+'-01',shift(month,1)+'-01'];if(region)params.push(region);
    const sql='SELECT region, COUNT(*) AS orders,\n       SUM('+metrics[metric][2]+') AS amount\nFROM orders\nWHERE date >= ? AND date < ?'+(region?' AND region = ?':'')+'\nGROUP BY region ORDER BY region';
    return {month,cutoff,region,role,metric,params,sql};
  }
  function evaluate(rows,p){
    if(p.clarify)throw Error('Select the meaning of sales first.');
    const groups=[];
    for(const region of ['North','West']){
      if(p.region&&p.region!==region)continue;
      const part=rows.filter(r=>r.region===region&&r.date>=p.params[0]&&r.date<p.params[1]);
      if(part.length)groups.push({region,orders:part.length,amount:part.reduce((s,r)=>s+(p.metric==='net'?r.paid-r.refund:r[p.metric]),0)});
    }
    return {...p,groups,total:groups.length?groups.reduce((s,r)=>s+r.amount,0):null};
  }
  return {parse,plan,evaluate,metrics,shift};
})();
if(typeof module!=='undefined')module.exports=Sales;
