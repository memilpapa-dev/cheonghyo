// 1) 이어 읽기: 이 기기에서만 최근 3개 (로그인·서버 저장 없음)
(function(){
  try{
    var KEY='ch_recent', list=JSON.parse(localStorage.getItem(KEY)||'[]');
    var h1=document.querySelector('h1'), isDetail=document.querySelector('.answer');
    if(isDetail&&h1){
      list=list.filter(function(x){return x.u!==location.pathname});
      list.unshift({u:location.pathname,t:h1.textContent});
      localStorage.setItem(KEY,JSON.stringify(list.slice(0,3)));
    }
    var box=document.getElementById('recent');
    if(box&&list.length){
      box.innerHTML='<h2>이어 읽기</h2><div class="cards">'+list.map(function(x){
        var a=document.createElement('a');a.className='card';a.href=x.u;var s=document.createElement('strong');s.textContent=x.t;a.appendChild(s);return a.outerHTML}).join('')+'</div>';
    }
  }catch(e){}
})();
// 2) 사이트 안 검색 (noindex 페이지, 결과 URL을 만들지 않음)
(function(){
  var res=document.getElementById('results'); if(!res) return;
  var q=document.getElementById('q'), base=document.querySelector('link[href$="tokens.css"]').getAttribute('href').replace('/assets/tokens.css','');
  var params=new URLSearchParams(location.search); q.value=params.get('q')||'';
  fetch(base+'/assets/search-index.json').then(function(r){return r.json()}).then(function(idx){
    function run(){
      var t=q.value.trim(); res.innerHTML='';
      if(!t) return;
      var terms=t.split(/\s+/);
      var hits=idx.map(function(d){var hay=(d.t+' '+d.q+' '+d.a+' '+d.k);var sc=0;terms.forEach(function(w){if(d.t.indexOf(w)>=0)sc+=3;else if(hay.indexOf(w)>=0)sc+=1});return [sc,d]})
        .filter(function(x){return x[0]>0}).sort(function(a,b){return b[0]-a[0]}).slice(0,20);
      if(!hits.length){res.innerHTML='<p>찾는 자료가 없어요. 다른 음식명이나 재료명으로 검색해 보세요.</p>';return}
      hits.forEach(function(h){var d=h[1],a=document.createElement('a');a.className='card';a.href=d.u;
        var s=document.createElement('strong');s.textContent=d.q;var p=document.createElement('p');p.textContent=d.s+' · '+d.a.slice(0,60);
        a.appendChild(s);a.appendChild(p);res.appendChild(a)});
    }
    document.getElementById('sf').addEventListener('submit',function(e){e.preventDefault();history.replaceState(null,'','?q='+encodeURIComponent(q.value));run()});
    run();
  });
})();
