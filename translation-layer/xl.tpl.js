/* Exeu extra site languages: German (de) and Swedish (sv). Translates the English UI text at runtime. Arabic and English are untouched. */
(function(){
var LS='exeu.xl',D=/*DICT*/{};
try{
 var p=location.pathname,m=p.match(/^\/(de|sv)(\/|$)/);
 if(m){localStorage.setItem(LS,m[1]);localStorage.setItem('exeu.lang','en');history.replaceState(null,'','/en'+p.slice(3)+location.search+location.hash);}
 else if(/^\/ar(\/|$)/.test(p)){localStorage.removeItem(LS);}
}catch(e){}
var L='';try{L=localStorage.getItem(LS)||''}catch(e){}
if(L!=='de'&&L!=='sv')L='';
if(/^\/(en\/)?admin|admin-console/.test(location.pathname))L='';
window.__xl=L;
window.__xlSet=function(v){try{if(v==='de'||v==='sv'){localStorage.setItem(LS,v);localStorage.setItem('exeu.lang','en')}else localStorage.removeItem(LS)}catch(e){}};
if(!L)return;
var I=L==='de'?0:1;
var R=L==='de'?{
 yrs:function(n){return n+(n==1?' Jahr':' Jahre')},
 vs:function(n){return n+(n==1?' geprüfter Lieferant ›':' geprüfte Lieferanten ›')},
 pr:function(n){return n+(n==1?' Produkt':' Produkte')},
 sp:function(n){return n+(n==1?' Lieferant':' Lieferanten')},
 res:'Ergebnisse für',wb:'Willkommen zurück,',w:'Willkommen,',atc:'In den Warenkorb gelegt',ver:'✓ Geprüft',
 sv:function(n){return n+' geprüfte Lieferanten'},
 save:function(n){return n+' EGP sparen'}
}:{
 yrs:function(n){return n+' år'},
 vs:function(n){return n+(n==1?' verifierad leverantör ›':' verifierade leverantörer ›')},
 pr:function(n){return n+(n==1?' produkt':' produkter')},
 sp:function(n){return n+(n==1?' leverantör':' leverantörer')},
 res:'Resultat för',wb:'Välkommen tillbaka,',w:'Välkommen,',atc:'Lagd i varukorgen',ver:'✓ Verifierad',
 sv:function(n){return n+' verifierade leverantörer'},
 save:function(n){return 'Spara '+n+' EGP'}
};
var NAVS={Home:['Start','Hem'],Categories:['Kategorien','Kategorier'],RFQ:['Anfrage','Offert'],Messages:['Chat','Chatt'],Account:['Konto','Konto'],Startseite:['Start','Hem'],Anfrage:['Anfrage','Offert'],Chat:['Chat','Chatt']};
function tr1(s){
 var v=D[s];if(v)return v[I];
 var m;
 if((m=s.match(/^(\d+) yrs?$/)))return R.yrs(m[1]);
 if((m=s.match(/^(\d+) verified suppliers? ›$/)))return R.vs(m[1]);
 if((m=s.match(/^(\d+) verified suppliers?$/)))return R.sv(m[1]);
 if((m=s.match(/^(\d+) products?$/)))return R.pr(m[1]);
 if((m=s.match(/^(\d+) suppliers?$/)))return R.sp(m[1]);
 if((m=s.match(/^Results for “?"?(.*?)”?"?$/)))return R.res+' „'+m[1]+'“';
 if((m=s.match(/^Welcome back, (.*)$/)))return R.wb+' '+m[1];
 if((m=s.match(/^Welcome, (.*)$/)))return R.w+' '+m[1];
 if((m=s.match(/^e\.g\. (.*)$/))){var z=tr(m[1]);return (I===0?'z. B. ':'t.ex. ')+z}
 if(s==='Added to cart')return R.atc;
 if((m=s.match(/^(.*) ✓ Verified$/))){return tr(m[1])+' '+R.ver}
 if((m=s.match(/^([^\sA-Za-z0-9]+)\s+([A-Za-z].*)$/))){var q=tr(m[2]);if(q!==m[2])return m[1]+' '+q}
 if((m=s.match(/^· (\d+) yrs · ★ (.*)$/)))return '· '+R.yrs(m[1])+' · ★ '+m[2];
 return null;
}
function tr(s){
 var o=tr1(s);if(o!==null)return o;
 if(s.indexOf(' · ')>0){var a=s.split(' · '),ch=false,b=a.map(function(x){var y=tr1(x.trim());if(y===null)return x;ch=true;return y});if(ch)return b.join(' · ')}
 if(s.indexOf(' › ')>0){var a2=s.split(' › '),ch2=false,b2=a2.map(function(x){var y=tr1(x.trim());if(y===null)return x;ch2=true;return y});if(ch2)return b2.join(' › ')}
 return s;
}
function fix(t){
 var s=t.nodeValue;if(!s||!/[A-Za-z]/.test(s))return;
 var k=s.trim();if(!k)return;
 var pp=t.parentNode;if(pp&&pp.parentNode&&pp.parentNode.classList&&pp.parentNode.classList.contains('pt-tab')){var NV=NAVS[k];if(NV){var nv=NV[I];if(nv&&nv!==s)t.nodeValue=nv;return}}
 var o=tr(k);
 if(o!==k){var i=s.indexOf(k);var n=s.slice(0,i)+o+s.slice(i+k.length);if(n!==s)t.nodeValue=n}
}
var AT=['placeholder','title','aria-label','alt','value'];
function fixEl(e){
 for(var i=0;i<AT.length;i++){var a=AT[i];if(a==='value'&&!(e.tagName==='INPUT'&&/^(button|submit)$/.test(e.type)))continue;
  var v=e.getAttribute&&e.getAttribute(a);if(v&&/[A-Za-z]/.test(v)){var o=tr(v.trim());if(o!==v.trim())e.setAttribute(a,o)}}
}
function walk(n){
 if(n.nodeType===3){fix(n);return}
 if(n.nodeType!==1)return;
 var tg=n.tagName;if(tg==='SCRIPT'||tg==='STYLE'||tg==='NOSCRIPT')return;
 fixEl(n);
 for(var c=n.firstChild;c;c=c.nextSibling)walk(c);
}
var busy=false,pend=false;
function run(){walk(document.body);try{var t=document.title;if(/[A-Za-z]/.test(t)){var o=tr(t);if(o!==t)document.title=o}}catch(e){}}
function start(){
 document.documentElement.lang=L;
 try{var st=document.createElement('style');st.textContent='.pt-tab{min-width:0!important}.pt-tab span:not(.pt-orb){font-size:10px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;text-align:center}';document.head.appendChild(st)}catch(e){}
 run();
 var q=[],tm=null;
 new MutationObserver(function(ms){
  for(var i=0;i<ms.length;i++){var m=ms[i];
   if(m.type==='characterData')fix(m.target);
   else if(m.type==='attributes')fixEl(m.target);
   else for(var j=0;j<m.addedNodes.length;j++)walk(m.addedNodes[j]);}
  document.documentElement.lang!==L&&(document.documentElement.lang=L);
 }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});
}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
