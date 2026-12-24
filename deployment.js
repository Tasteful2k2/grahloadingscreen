(function () {
  "use strict";
  var settings = (window.LOADING_CONFIG || {}).deployment || {};
  var el = function (id) {
    return document.getElementById(id);
  };
  var currentMap = null;
  var revision = 0;
  function loadImage(map) {
    var request = ++revision;
    var image = el("deployment-image");
    image.hidden = true;
    el("deployment-artwork").hidden = true;
    el("deployment-no-data").hidden = false;
    if (!/^[a-zA-Z0-9_-]+$/.test(map)) {
      image.removeAttribute("src");
      return;
    }
    var configured = (settings.mapImages || {})[map];
    var paths = configured
      ? [configured]
      : [
          "assets/maps/" + map + ".jpg",
          "assets/maps/" + map + ".png",
          "assets/maps/" + map + ".webp",
        ];
    var index = 0;
    image.onload = function () {
      if (request !== revision) return;
      image.hidden = false;
      el("deployment-artwork").hidden = false;
      el("deployment-no-data").hidden = true;
    };
    image.onerror = function () {
      if (request !== revision) return;
      if (++index < paths.length) image.src = paths[index];
    };
    image.src = paths[0];
  }
  window.loadingDeployment = {
    update: function (data) {
      var map = String(data.map || "");
      el("deployment-location").setAttribute(
        "aria-label",
        "Deployment location: " + (map || "Awaiting coordinates"),
      );
      el("deployment-location").title = map || "Awaiting coordinates";
      el("deployment-image").alt = map ? "Map: " + map : "Deployment map";
      if (map !== currentMap) {
        currentMap = map;
        loadImage(map);
      }
    },
  };
  var parameters = new URLSearchParams(window.location.search);
  var suppliedMap = parameters.get("map") || parameters.get("Map") || "";
  if (/^[a-zA-Z0-9_-]+$/.test(suppliedMap)) {
    window.loadingDeployment.update({ map: suppliedMap });
  } else if (/(?:\?|&)preview=1(?:&|$)/.test(window.location.search)) {
    window.loadingDeployment.update({
      map: "gm_construct",
      server: "OPERATIONS NETWORK",
    });
  }
})();
