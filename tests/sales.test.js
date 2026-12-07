const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const S=require('../web/engine'),query=require('../cli'),raw=fs.readFileSync('examples/orders.csv','utf8'),rows=S.parse(raw);
const run=(q,role,choice)=>query(rows,S.plan(rows,q,role,choice));
test('ambiguous sales require clarification',()=>{
  const p=run('Sales last month');a.equal(p.clarify,true);a.ok(!p.sql);
  a.equal(run('Sales last month','analyst','ordered').total,21600);
});
test('independent totals and date boundary',()=>{
  a.equal(run('Net sales last month').total,17300);
  a.equal(run('Payments last month').total,19800);
  a.equal(run('Net sales in 2026-10').total,15200);
  a.equal(run('Net sales this month').total,1200);
  a.equal(S.shift('2026-01',-1),'2025-12');
});
test('scope is applied to SQL and browser groups',()=>{
  const r=run('Net sales last month','north');a.equal(r.total,10600);
  a.deepEqual(r.groups,[{region:'North',orders:3,amount:10600}]);
  a.ok(!JSON.stringify(r).includes('West'));a.throws(()=>run('West payments last month','north'));
  a.equal(run('West payments last month').total,7400);
});
test('plan values are bound and the SQL only selects',()=>{
  const r=run('North payments last month');
  a.match(r.sql,/^SELECT /);a.ok(!r.sql.includes('North'));a.equal(r.params[2],'North');
  a.equal(r.engine,'SQLite · query_only');
});
test('reject unknown dates, operations, regions and conflicting metrics',()=>{
  for(const s of ['sales last month; DROP TABLE orders','net sales in 2026-13','east net sales last month','gross sales last month','net payments last month','net sales last month in 2026-09','sales'])a.throws(()=>run(s));
  a.throws(()=>run('Net sales last month','admin'));
});
test('missing period differs from zero',()=>{
  a.equal(run('Payments in 2024-01').total,null);
  const data=S.parse('id,date,region,ordered,paid,refund\na,2026-01-01,West,10,10,10');
  a.equal(query(data,S.plan(data,'net sales this month')).total,0);
});
test('validation rejects duplicate orders, invalid dates and impossible refunds',()=>{
  for(const s of [raw.replace('O02','O01'),raw.replace('2026-10-06','2026-02-30'),raw.replace(',4000,200',',4000,4001'),raw.replace('West','East')])a.throws(()=>S.parse(s));
});
test('SQLite independently reproduces all browser group sums',()=>{
  for(const month of ['2026-10','2026-11','2026-12'])for(const role of ['analyst','north'])for(const metric of Object.keys(S.metrics)){
    const plan=S.plan(rows,'Sales in '+month,role,metric);
    a.deepEqual(query(rows,plan).groups,S.evaluate(rows,plan).groups);
  }
});
