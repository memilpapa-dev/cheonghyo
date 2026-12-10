{
const b=document.body,h=document.querySelector('header'),bt=document.querySelector('.burger');
const setMenu=o=>{b.classList.toggle('menu-open',o);bt.setAttribute('aria-expanded',o);bt.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기')};
bt&&bt.addEventListener('click',()=>setMenu(!b.classList.contains('menu-open')));
document.querySelectorAll('.overlay a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&b.classList.contains('menu-open')){setMenu(false);bt.focus()}});
const onScroll=()=>h.classList.toggle('scrolled',scrollY>8);addEventListener('scroll',onScroll,{passive:true});onScroll();
// 화면 아래 10% 를 남기고 1px 라도 보이면 시작
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px -10% 0px'});
document.querySelectorAll('.m1,.m2,.g1,.g2,.g3,.g4,.g5').forEach(el=>io.observe(el));
const s=document.querySelector('#search');
if(s)s.addEventListener('input',()=>{let n=0;document.querySelectorAll('.cat li').forEach(li=>{li.hidden=!li.textContent.includes(s.value.trim());if(!li.hidden)n++});document.querySelectorAll('.cat-group').forEach(g=>{g.hidden=!g.querySelector('li:not([hidden])')});document.querySelector('#empty').hidden=n!==0});
const open=()=>{const el=location.hash&&document.getElementById(location.hash.slice(1));if(el&&el.tagName==='DETAILS')el.open=true};addEventListener('hashchange',open);open();
const r=document.querySelector('.menu-rail');
if(r){const step=d=>r.scrollBy({left:d*r.querySelector('article').offsetWidth,behavior:'smooth'});
document.querySelector('.rail-prev').addEventListener('click',()=>step(-1));document.querySelector('.rail-next').addEventListener('click',()=>step(1));
r.addEventListener('keydown',e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)})}
}
