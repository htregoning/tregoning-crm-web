(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.querySelector('nav.main');
  if (btn && nav) btn.addEventListener('click', function () { var o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  document.querySelectorAll('form[data-enquiry]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var out = form.querySelector('.msg'), button = form.querySelector('button[type=submit]');
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.kind = form.getAttribute('data-kind'); data.offers_ok = !!form.querySelector('[name=offers_ok]:checked'); data.page = location.pathname;
      button.disabled = true; out.className = 'msg'; out.textContent = 'Sending...';
      fetch(form.getAttribute('data-enquiry'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.ok) { out.className = 'msg ok'; out.textContent = 'Thank you. We have your message and will be in touch shortly.'; form.reset(); }
          else { out.className = 'msg err'; out.textContent = j.error || 'Sorry, something went wrong. Please call us on 058 585 1190.'; }
        })
        .catch(function () { out.className = 'msg err'; out.textContent = 'Sorry, that did not go through. Please call or WhatsApp us on 058 585 1190.'; })
        .then(function () { button.disabled = false; });
    });
  });
})();
