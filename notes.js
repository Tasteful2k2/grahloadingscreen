(function () {
  "use strict";
  var tips = ((window.LOADING_CONFIG || {}).tips || [])
    .map(function (text, index) {
      return { text: text, number: index + 1 };
    })
    .filter(function (tip) {
      return typeof tip.text === "string" && tip.text.trim();
    });
  var box = document.getElementById("loading-tip");
  var text = document.getElementById("tip-text");
  var content = document.getElementById("notes-content");
  var queue = [],
    current = null;
  if (!tips.length) {
    box.hidden = true;
    return;
  }
  function phase(value) {
    box.dataset.phase = value;
    box.setAttribute("aria-hidden", value === "hidden" ? "true" : "false");
  }
  function shuffle() {
    queue = tips.slice();
    for (var i = queue.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var item = queue[i];
      queue[i] = queue[j];
      queue[j] = item;
    }
    if (current && queue.length > 1 && queue[0].number === current.number) {
      var swap = 1 + Math.floor(Math.random() * (queue.length - 1));
      var first = queue[0];
      queue[0] = queue[swap];
      queue[swap] = first;
    }
  }
  function next() {
    if (!queue.length) shuffle();
    current = queue.shift();
    text.textContent = current.text;
    document.getElementById("tip-number").textContent = (
      "0" + current.number
    ).slice(-2);
    fit();
  }
  function fit() {
    // Fit only the visible note; retain the open frame while its height adjusts.
    box.style.setProperty(
      "--notes-open-height",
      content.scrollHeight + 48 + "px",
    );
  }
  function read() {
    var readingTime = Math.max(8000, Math.min(14000, current.text.length * 65));
    setTimeout(function () {
      phase("changing");
      setTimeout(next, 180);
      setTimeout(function () {
        phase("reading");
        read();
      }, 360);
    }, readingTime);
  }
  window.addEventListener("resize", fit);
  next();
  fit();
  setTimeout(function () {
    phase("appearing");
    setTimeout(function () {
      phase("opening");
      setTimeout(function () {
        phase("reading");
        read();
      }, 650);
    }, 300);
  }, 300);
})();
