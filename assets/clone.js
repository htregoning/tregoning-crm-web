(function(){
var f=document.getElementById('wf'),m=document.getElementById('wmsg');if(!f)return;
function say(t){m.textContent=t;m.hidden=false;setTimeout(function(){m.hidden=true},6000)}
f.addEventListener('submit',function(ev){ev.preventDefault();var em=Array.prototype.filter.call(document.querySelectorAll('input[form="wf"][name=email]'),function(x){return x.offsetParent})[0];if(em&&!em.value.trim()){say('Please enter your email address.');return}var b={kind:f.dataset.kind||'offers',offers_ok:true,page:location.pathname};
 document.querySelectorAll('[form="wf"]').forEach(function(x){if(x.name&&x.offsetParent!==null)b[x.name]=x.value;else if(x.name==='website')b[x.name]=x.value});
 if(b.kind==='offers'&&!b.name)b.name='Website sign-up (offers)';
 fetch(f.dataset.enquiry,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().catch(function(){return{}})}).then(function(j){if(j&&j.error)say(j.error);else{say('Thank you - we have received your details.');document.querySelectorAll('[form="wf"]').forEach(function(x){if(x.name&&x.name!=='website')x.value=''})}}).catch(function(){say('Sorry, that did not send. Please call 058 585 1190.')})});
})();
