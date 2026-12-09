/* dashboard.js — period-based coffee calendar, cup collage and spending stats */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('dashboard');
  var all = Store.getPurchases();
  var period = 'month';
  var view = 'calendar';
  var anchor = new Date();
  anchor.setHours(0,0,0,0);
  var visual = document.getElementById('period-visual');
  var imageFallback = 'IMS566/ZUS%20IMAGE/images_(2).jpg';

  function key(d) { return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  function localDate(iso) { return new Date(iso + 'T00:00:00'); }
  function imageFor(p) { var item = Store.MENU.find(function(m){return m.name === p.drink;}); return item && item.image ? item.image : imageFallback; }
  function label() {
    if (period === 'day') return anchor.toLocaleDateString('en-MY',{month:'short',day:'numeric',year:'numeric'});
    if (period === 'week') { var start = new Date(anchor); start.setDate(start.getDate()-((start.getDay()+6)%7)); var end = new Date(start); end.setDate(start.getDate()+6); return start.toLocaleDateString('en-MY',{day:'numeric',month:'short'}) + ' – ' + end.toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'}); }
    if (period === 'month') return anchor.toLocaleDateString('en-MY',{month:'short',year:'numeric'});
    return String(anchor.getFullYear());
  }
  function matchesPeriod(p) {
    var d = localDate(p.date);
    if (period === 'day') return p.date === key(anchor);
    if (period === 'week') { var start=new Date(anchor); start.setDate(start.getDate()-((start.getDay()+6)%7)); var end=new Date(start); end.setDate(end.getDate()+7); return d>=start && d<end; }
    if (period === 'month') return d.getFullYear()===anchor.getFullYear() && d.getMonth()===anchor.getMonth();
    return d.getFullYear()===anchor.getFullYear();
  }
  function card(p) { var time=p.time || p.timeOfDay || ''; return '<article class="day-card"><img class="cup-sticker" src="'+imageFor(p)+'" alt="'+p.drink+'" onerror="this.onerror=null;this.src=\''+imageFallback+'\'"><div><strong>'+p.drink+'</strong><small>'+(time ? time+' · ' : '')+(p.category||'Coffee')+'<br>'+Store.money(p.price)+'</small></div></article>'; }
  function renderVisual(rows) {
    var title=document.getElementById('visual-title');
    document.getElementById('month-view-switch').style.display=period==='month'?'flex':'none';
    if(period==='day') { title.textContent='Cups for this day'; visual.innerHTML=rows.length?'<div class="day-cards">'+rows.map(card).join('')+'</div>':'<div class="empty-state">No cups logged for this day yet.</div>'; return; }
    if(period==='week') { title.textContent='Cups this week'; visual.innerHTML=rows.length?'<div class="day-cards">'+rows.map(card).join('')+'</div>':'<div class="empty-state">No cups logged this week yet.</div>'; return; }
    if(period==='year') {
      title.textContent='Year in Coffee'; var html='<div class="year-grid">';
      for(var m=0;m<12;m++){var list=all.filter(function(p){var d=localDate(p.date);return d.getFullYear()===anchor.getFullYear()&&d.getMonth()===m;});var spend=list.reduce(function(s,p){return s+p.price;},0);html+='<button class="year-month" data-month="'+m+'"><strong>'+new Date(anchor.getFullYear(),m,1).toLocaleDateString('en-MY',{month:'long'})+'</strong><span>'+list.length+' cups · '+Store.money(spend)+'</span></button>';}
      visual.innerHTML=html+'</div>';visual.querySelectorAll('[data-month]').forEach(function(b){b.addEventListener('click',function(){anchor.setMonth(Number(b.dataset.month));period='month';view='calendar';setTabs();render();});});return;
    }
    title.textContent=view==='collage'?'Your Cup Collage':'Coffee Calendar';
    if(view==='collage'){visual.innerHTML=rows.length?'<div class="collage-grid">'+rows.map(function(p){return '<img class="cup-sticker" title="'+p.drink+' · '+Store.fmtDate(p.date)+'" src="'+imageFor(p)+'" alt="'+p.drink+'" onerror="this.onerror=null;this.src=\''+imageFallback+'\'">';}).join('')+'</div>':'<div class="empty-state">No cups logged this month yet.</div>';return;}
    var first=new Date(anchor.getFullYear(),anchor.getMonth(),1), days=new Date(anchor.getFullYear(),anchor.getMonth()+1,0).getDate();
    var html='<div class="weekdays"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div class="month-grid">';
    var offset=(first.getDay()+6)%7;for(var x=0;x<offset;x++)html+='<div class="calendar-cell empty"></div>';
    for(var day=1;day<=days;day++){var dateKey=key(new Date(anchor.getFullYear(),anchor.getMonth(),day));var cups=rows.filter(function(p){return p.date===dateKey;});html+='<button class="calendar-cell'+(cups.length?' has-cups':'')+'" type="button" data-day="'+day+'"><span class="calendar-date">'+day+'</span>'+(cups.length?'<span class="cup-count">'+cups.length+'</span><div class="sticker-row">'+cups.slice(0,2).map(function(p){return '<img class="cup-sticker" src="'+imageFor(p)+'" alt="'+p.drink+'" onerror="this.onerror=null;this.src=\''+imageFallback+'\'">';}).join('')+'</div>':'')+'</button>';}
    visual.innerHTML=html+'</div>';visual.querySelectorAll('[data-day]').forEach(function(b){b.addEventListener('click',function(){anchor.setDate(Number(b.dataset.day));period='day';setTabs();render();});});
  }
  function render() {
    all=Store.getPurchases(); document.getElementById('period-label').textContent=label();
    var rows=all.filter(matchesPeriod); renderVisual(rows);
    var spend=rows.reduce(function(s,p){return s+p.price;},0);var days=period==='day'?1:period==='week'?7:period==='month'?new Date(anchor.getFullYear(),anchor.getMonth()+1,0).getDate():(new Date(anchor.getFullYear(),11,31)-new Date(anchor.getFullYear(),0,1))/86400000+1;
    document.getElementById('period-cups').textContent=rows.length;document.getElementById('period-spend').textContent=Store.money(spend);document.getElementById('period-average').textContent=Store.money(spend/days);
    var now=new Date(),monthRows=all.filter(function(p){var d=localDate(p.date);return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();});var spent=monthRows.reduce(function(s,p){return s+p.price;},0),budget=Store.getBudget(),pct=budget?spent/budget*100:0;
    document.getElementById('bw-spent').textContent=Store.money(spent);document.getElementById('bw-budget').textContent=Store.money(budget);document.getElementById('bw-pct').textContent=Math.round(pct)+'%';document.getElementById('bw-fill').style.width=Math.min(pct,100)+'%';document.getElementById('bw-left').textContent=Store.money(Math.max(budget-spent,0))+' left';document.getElementById('bw-days').textContent=(new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate())+' days left this month';
    var user=Store.getUser(),hour=new Date().getHours(),hello=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';document.getElementById('greeting').textContent=hello+', '+user.name.split(' ')[0]+' — here is your coffee at a glance.';
    lucide.createIcons();
  }
  function setTabs(){document.querySelectorAll('#period-tabs button').forEach(function(b){b.classList.toggle('active',b.dataset.period===period);});}
  document.getElementById('period-tabs').addEventListener('click',function(e){var b=e.target.closest('[data-period]');if(!b)return;period=b.dataset.period;view='calendar';setTabs();render();});
  document.getElementById('month-view-switch').addEventListener('click',function(e){var b=e.target.closest('[data-view]');if(!b)return;view=b.dataset.view;document.querySelectorAll('#month-view-switch button').forEach(function(x){x.classList.toggle('active',x===b);});render();});
  function move(delta){if(period==='day')anchor.setDate(anchor.getDate()+delta);else if(period==='week')anchor.setDate(anchor.getDate()+delta*7);else if(period==='month')anchor.setMonth(anchor.getMonth()+delta);else anchor.setFullYear(anchor.getFullYear()+delta);render();}
  document.getElementById('period-prev').addEventListener('click',function(){move(-1);});document.getElementById('period-next').addEventListener('click',function(){move(1);});
  setTabs();render();
})();
