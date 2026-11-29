// The Gradino waitlist form. Without this script the form still posts, and the page comes back with #joined or
// #bad-email. With it, the page stays put and carries the source from ?h= (mess, private or between).
(function () {
  var form = document.getElementById("waitlist");
  if (!form || !window.fetch || !window.URLSearchParams) return;
  var email = form.elements.email;
  var button = form.querySelector("button");
  var messages = { bad: document.getElementById("bad-email"), retry: document.getElementById("try-again"), ok: document.getElementById("joined") };

  // The server checks h too; anything it doesn't know is stored as "none".
  var h = new URLSearchParams(location.search).get("h");
  if (h) form.elements.h.value = h.slice(0, 20);

  // The same rule as the server, so most typos are caught before sending.
  var shape = /^[^\s@]{1,64}@[^\s@]+\.[^\s@.]{2,}$/;

  function show(which) {
    for (var k in messages) messages[k].classList.toggle("shown", k === which);
    email.setAttribute("aria-invalid", which === "bad" ? "true" : "false");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var value = email.value.trim();
    if (value.length > 254 || !shape.test(value)) { show("bad"); email.focus(); return; }
    button.disabled = true;
    fetch(form.action, {
      method: "POST",
      headers: { "Accept": "application/json" },
      body: new URLSearchParams(new FormData(form)),
      credentials: "omit",
      referrerPolicy: "no-referrer"
    }).then(function (response) {
      return response.json().catch(function () { return { ok: false }; }).then(function (body) {
        if (body.ok) {
          show("ok");
          form.classList.add("done");
          messages.ok.focus();
        } else {
          show(body.error === "email" ? "bad" : "retry");
          if (body.error === "email") email.focus();
        }
      });
    }).catch(function () {
      show("retry");
    }).then(function () {
      button.disabled = false;
    });
  });

  email.addEventListener("input", function () {
    if (email.getAttribute("aria-invalid") === "true") show(null);
  });
})();
