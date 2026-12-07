#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite'),Sales=require('./web/engine');
function query(rows,p){
  if(p.clarify)return p;
  const db=new DatabaseSync(':memory:');
  try{
    db.exec('CREATE TABLE orders(id TEXT PRIMARY KEY,date TEXT,region TEXT,ordered INTEGER,paid INTEGER,refund INTEGER)');
    const put=db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?)');
    for(const r of rows)if(p.role==='analyst'||r.region==='North')put.run(r.id,r.date,r.region,r.ordered,r.paid,r.refund);
    db.exec('PRAGMA query_only=ON');
    if(db.prepare('PRAGMA query_only').get().query_only!==1)throw Error('Could not activate read-only mode.');
    const groups=db.prepare(p.sql).all(...p.params).map(row=>({...row}));
    const expected=Sales.evaluate(rows,p);
    if(JSON.stringify(expected.groups)!==JSON.stringify(groups))throw Error('SQLite and the browser evaluator disagree.');
    return {...expected,groups,engine:'SQLite · query_only'};
  }finally{db.close();}
}
if(require.main===module){
  try{
    const [file,question,role='analyst',metric]=process.argv.slice(2);
    if(!question)throw Error('Usage: node cli.js orders.csv "Net sales last month" [analyst|north] [ordered|paid|net]');
    const rows=Sales.parse(fs.readFileSync(file,'utf8')),p=Sales.plan(rows,question,role,metric);
    console.log(JSON.stringify(query(rows,p),null,2));if(p.clarify)process.exitCode=2;
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports=query;
