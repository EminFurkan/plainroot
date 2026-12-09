// The Gradino share card's link: straight on to the App Store, with ?c= as App Analytics' campaign (ct).
// A file of its own, since _headers allows no inline script on the Gradino pages.
(function () {
  var c = (new URLSearchParams(location.search).get("c") || "web").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40) || "web";
  var url = "https://apps.apple.com/app/apple-store/id6825029511?pt=128753951&ct=" + c + "&mt=8";
  document.addEventListener("DOMContentLoaded", function () {
    var links = document.querySelectorAll("a[data-store]");
    for (var i = 0; i < links.length; i++) links[i].href = url;
  });
  location.replace(url);
})();
