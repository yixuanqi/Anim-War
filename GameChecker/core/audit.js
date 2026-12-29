(() => {
  'use strict';
  const model=JSON.parse(document.getElementById('audit-data').textContent);
  const root=document.getElementById('audit');
  function node(tag,value,cls){
    const n=document.createElement(tag);
    if(value!==undefined)n.textContent=value;
    if(cls)n.className=cls;
    return n;
  }
  const tabs=node('div',undefined,'audit-tabs row'),body=node('div',undefined,'audit-body');
  for(const p of model.problems){
    const issue=node('div',undefined,'audit-issue');
    issue.append(node('strong',p.suite+(Number.isInteger(p.step)?' · 第 '+p.step+' 步':'')),
      node('span',p.message),node('code',p.id));
    root.append(issue);
  }
  root.append(tabs,body);
  function table(part){
    const container=node('article');
    const bar=node('div',undefined,'row');
    const count=node('span',undefined,'audit-count');
    const box=node('div',undefined,'audit-scroll');
    box.tabIndex=0;
    const grid=node('table'),head=node('tr'),rows=node('tbody');
    grid.setAttribute('aria-label',part.title);
    for(const name of part.columns)head.append(node('th',name));
    grid.createTHead().append(head);
    grid.append(rows);
    box.append(grid);
    bar.append(node('h3',part.title),count);
    container.append(bar,node('p',part.note,'muted'),box);
    function show(group){
      rows.replaceChildren();
      let n=0;
      for(const r of part.rows){
        if(group&&r.group!==group)continue;
        const tr=node('tr');
        if(r.ok===false)tr.className='audit-fail';
        for(const c of r.cells)tr.append(node('td',c==null||c===''?'—':c));
        rows.append(tr);
        n++;
      }
      count.textContent=n+' 条';
      box.scrollTop=0;
    }
    const groups=[...new Set(part.rows.map(r=>r.group).filter(Boolean))];
    if(groups.length){
      const select=node('select');
      select.setAttribute('aria-label','筛选'+part.title);
      select.append(new Option('全部记录',''));
      for(const g of groups)select.append(new Option(g,g));
      select.onchange=()=>show(select.value);
      bar.append(select);
    }
    show();
    return container;
  }
  function choose(tab){
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===tab.label));
    body.replaceChildren(...tab.tables.map(table));
  }
  for(const tab of model.tabs){
    const b=node('button',tab.label);
    b.onclick=()=>choose(tab);
    tabs.append(b);
  }
  choose(model.tabs[0]);
})();
