// Product photo thumbnails: swap the main photo. Without JavaScript the thumbnails still open the full photo.
(function () {
  var main = document.getElementById("mainphoto");
  var thumbs = document.querySelectorAll(".thumbs a");
  if (!main || !thumbs.length) return;
  var mainLink = main.parentNode;
  thumbs.forEach(function (a) {
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      var img = a.querySelector("img");
      main.src = a.getAttribute("href");
      main.alt = img ? img.alt.replace(/, photo \d+$/, "") : main.alt;
      mainLink.setAttribute("href", a.getAttribute("href"));
      thumbs.forEach(function (t) { t.classList.remove("sel"); });
      a.classList.add("sel");
    });
  });
})();
