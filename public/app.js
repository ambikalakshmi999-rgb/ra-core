let page = 'incidents';
let resolved = false;
document.querySelectorAll('[data-page]').forEach(button => button.onclick = () => {
  page = button.dataset.page; render();
});
function render() {
  document.querySelectorAll('[data-page]').forEach(button => button.setAttribute('aria-pressed',button.dataset.page===page));
  const services = rows('services');
  const lookup = new Map(services.map(row => [row.data.Service,row.data]));
  $('#operations').innerHTML = page === 'incidents' ? incidents(lookup) : page === 'services' ? serviceCatalog(services) : checks();
  if ($('#resolved')) $('#resolved').onchange = event => { resolved = event.target.checked; render(); $('#resolved').focus(); };
}
function incidents(lookup) {
  const list = rows('incidents').filter(row => resolved || row.data.Status !== 'Resolved');
  return '<div class="controls">'+editButton('incidents',null,'Open incident')+
    '<label><input type="checkbox" id="resolved"'+(resolved?' checked':'')+'> Include resolved</label></div>'+
    list.map(row => {
      const data = row.data;
      const service = lookup.get(data.Service);
      return '<article class="panel incident"><div><span class="state">'+escape(data.Status)+'</span><h2>'+
        escape(data.Incident)+'</h2><p>'+escape(data.Service)+(service?' · '+escape(service.Owner):' · No matching service')+
        '</p>'+editButton('incidents',row,'Update incident')+'</div><div><h3>Impact</h3><p>'+escape(data.Impact)+
        '</p><h3>Next action</h3><p>'+escape(data['Next action'])+'</p>'+(service?'<details><summary>Service runbook</summary><p>'+
        escape(service.Runbook)+'</p></details>':'')+'</div></article>';
    }).join('')+(list.length?'':'<p>No incidents match the current view.</p>');
}
function serviceCatalog(services) {
  const incidentsByService = Map.groupBy(rows('incidents').filter(row=>row.data.Status!=='Resolved'),row=>row.data.Service);
  return '<section class="panel"><h2>Service map</h2><p>Use comma-separated service names in Depends on to record upstream dependencies.</p>'+editButton('services',null,'Register service')+services.map(row =>
    '<article class="service"><span class="state">'+escape(row.data.Status)+'</span><h3>'+escape(row.data.Service)+'</h3><p>'+
    escape(row.data.Type+' · '+row.data.Owner)+'</p><p>'+escape(row.data['Depends on'] ? 'Upstream: '+row.data['Depends on'] : 'No upstream services recorded')+'</p><p>'+escape(downstream(row.data.Service,services))+'</p><details><summary>Linked incidents and runbook</summary><ul>'+
    (incidentsByService.get(row.data.Service)||[]).map(item=>'<li>'+escape(item.data.Incident)+'</li>').join('')+
    '</ul><p>'+escape(row.data.Runbook)+'</p></details>'+editButton('services',row)+'</article>').join('')+'</section>';
}
function checks() {
  return '<section class="panel"><h2>Endpoint observations</h2>'+actionButton('probe','Check endpoint')+
    '<ul>'+rows('checks').map(({data})=>'<li>'+escape(data.Target+' · '+data.Status+' · '+data.Response+' · '+
      displayTime(data.Time))+'</li>').join('')+'</ul></section>';
}

function downstream(service, services) {
  const seen = new Set([service]);
  const queue = [service];
  for (const upstream of queue) {
    for (const {data} of services) {
      const dependencies = (data['Depends on'] || '').split(',').map(name => name.trim());
      if (!seen.has(data.Service) && dependencies.includes(upstream)) {
        seen.add(data.Service);
        queue.push(data.Service);
      }
    }
  }
  return queue.length > 1 ? 'Potential downstream impact: '+queue.slice(1).join(', ') : 'No downstream dependencies recorded';
}
