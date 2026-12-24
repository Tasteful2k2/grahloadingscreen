(function () {
  "use strict";
  var el = function (id) {
    return document.getElementById(id);
  };
  var total = 0,
    needed = null,
    deploying = false,
    live = false;
  function count(value) {
    value = Number(value);
    return isFinite(value) && value >= 0 ? Math.floor(value) : null;
  }
  function render() {
    var bar = el("download-progress");
    if (deploying) {
      bar.classList.remove("is-indeterminate");
      bar.setAttribute("aria-valuenow", "100");
      el("download-fill").style.width = "100%";
      el("download-percent").textContent = "READY";
      return;
    }
    if (!total || needed === null) return;
    var completed = Math.max(0, Math.min(total, total - needed));
    var percent = Math.round((completed / total) * 100);
    bar.classList.remove("is-indeterminate");
    bar.setAttribute("aria-valuenow", percent);
    el("download-fill").style.width = percent + "%";
    el("download-percent").textContent = percent + "%";
    el("download-count").textContent = completed + " / " + total + " FILES";
    if (needed === 0)
      el("download-file").textContent =
        "Resources received / preparing session";
  }
  el("download-progress").setAttribute("aria-valuemin", "0");
  el("download-progress").setAttribute("aria-valuemax", "100");
  window.SetFilesTotal = function (value) {
    live = true;
    var parsed = count(value);
    if (parsed !== null) {
      total = parsed;
      render();
    }
  };
  window.SetFilesNeeded = function (value) {
    live = true;
    var parsed = count(value);
    if (parsed !== null) {
      needed = parsed;
      render();
    }
  };
  window.DownloadingFile = function (file) {
    live = true;
    el("download-file").textContent = String(file || "Receiving resources");
    if (!deploying) el("download-status").textContent = "DOWNLOADING RESOURCES";
  };
  window.SetStatusChanged = function (status) {
    live = true;
    status = String(status || "Connecting");
    deploying = /(?:start\w*\s+lua|lua\s+start\w*)/i.test(status);
    el("download-status").textContent = deploying
      ? "DEPLOYING OPERATOR"
      : status;
    if (deploying) {
      el("download-file").textContent =
        "Initializing operator / preparing deployment";
      el("download-count").textContent = "SESSION / INITIALIZING";
    }
    render();
  };
  // Only preview mode supplies simulated data; real callbacks always take over.
  if (/(?:\?|&)preview=1(?:&|$)/.test(window.location.search)) {
    var step = 0;
    setInterval(function () {
      if (live) return;
      step = (step + 1) % 25;
      total = 100;
      needed = Math.max(0, 100 - step * 5);
      deploying = step >= 20;
      el("download-status").textContent = deploying
        ? "DEPLOYING OPERATOR"
        : "DOWNLOADING RESOURCES";
      el("download-file").textContent = deploying
        ? "Initializing operator / preparing deployment"
        : "materials/models/operator/visor_" + step + ".vtf";
      el("download-count").textContent = deploying
        ? "SESSION / INITIALIZING"
        : "RESOURCES / RECEIVING";
      render();
    }, 1000);
  }
})();
