const currency=n=>'$'+n.toLocaleString('en-US');
const sample=$('sample').textContent.trim();
let rows=Sales.parse(sample),result;
function clear(){$('export').disabled=true;result=null;$('result').replaceChildren();error();}
const run=guard(choice=>{
  clear();
  const p=Sales.plan(rows,$('question').value,$('role').value,choice);
  if(p.clarify){
    $('result').innerHTML='<div class="empty"><h2>Which sales figure do you mean?</h2><div class="choose">'+Object.entries(Sales.metrics).map(([id,[label,hint]])=>'<button data-select="'+id+'">'+label+'<small>'+hint+'</small></button>').join('')+'</div></div>';return;
  }
  result=Sales.evaluate(rows,p);
  const {groups,total}=result, [label,explain]=Sales.metrics[p.metric];
  const max=Math.max(1,...groups.map(x=>x.amount));
  $('result').innerHTML='<div class="split answer"><div class="stack"><div class="spread"><h2>'+label+'</h2><span class="pill good">'+p.month+' · '+(p.region||'All regions')+'</span></div><div class="big">'+(total===null?'No data':currency(total))+'</div><p class="note">'+explain+'</p><div class="bars">'+groups.map(g=>'<div class="row"><b>'+g.region+'</b><span class="muted">'+g.orders+' orders</span><b>'+currency(g.amount)+'</b></div><div class="bar"><i style="width:'+100*g.amount/max+'%"></i></div>').join('')+'</div><div class="rule fine">USD · Order date · Data through '+p.cutoff+'</div></div><div class="box soft stack"><div class="spread"><h3>Query plan</h3><span class="pill good">Read only</span></div><pre>'+esc(p.sql)+'</pre><div class="label">Bound values</div><div class="fine">'+esc(p.params.join(' · '))+'</div><p class="note">This tab evaluates the same filters locally. Run the CLI to verify the totals in SQLite.</p></div></div>';
  $('export').disabled=false;
});
$('result').onclick=e=>{const c=e.target.closest('[data-select]');if(c)run(c.dataset.select);};
$('presets').onclick=e=>{if(e.target.tagName==='BUTTON'){$('question').value=e.target.textContent;run();}};
$('question').oninput=clear;$('question').onkeydown=e=>{if(e.key==='Enter')run();};
$('run').onclick=()=>run();$('role').onchange=()=>run();
$('action').onclick=()=>$('file').click();
$('export').onclick=()=>download('sales-result.json',result);
$('csv').onclick=()=>download('orders.csv',sample+'\n');
function load(text,source){
  rows=Sales.parse(text);$('source').textContent=source;
  $('asof').textContent='Through '+rows.map(r=>r.date).sort().at(-1);
  $('question').value='What were our net sales last month?';run();
}
$('reset').onclick=()=>load(sample,'Sample orders');
fileInput('file',s=>load(s,'Local CSV'));
load(sample,'Sample orders');
