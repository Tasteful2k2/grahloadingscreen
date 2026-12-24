(function () {
  "use strict";
  var config = window.LOADING_CONFIG || {};
  var settings = config.identity || {};
  var el = function (id) {
    return document.getElementById(id);
  };
  var identity = "";
  function image(id, missing, url) {
    var img = el(id);
    img.hidden = true;
    el(missing).hidden = false;
    img.onload = function () {
      img.hidden = false;
      el(missing).hidden = true;
    };
    img.onerror = function () {
      img.hidden = true;
      el(missing).hidden = false;
    };
    if (
      url &&
      (/^https:\/\//.test(url) ||
        /^(?:img|assets)\/[a-zA-Z0-9_./ -]+$/.test(url))
    )
      img.src = url;
    else img.removeAttribute("src");
  }
  function applyProfile(profile, steamId) {
    if (identity !== steamId) return;
    el("card-name").textContent = profile.name || "IDENTITY UNAVAILABLE";
    image("card-avatar", "card-avatar-missing", profile.avatar);
  }
  function profile(steamId) {
    if (steamId === identity) return;
    identity = steamId;
    el("card-name").textContent = "AWAITING IDENTIFICATION";
    image("card-avatar", "card-avatar-missing", "");
    if (!/^\d{17}$/.test(steamId)) return;
    var known = (settings.profiles || {})[steamId];
    if (known) {
      applyProfile(known, steamId);
      return;
    }
    // A configured CORS endpoint returns {name, avatar}. Never expose a Steam API key here.
    var endpoint = settings.profileEndpoint;
    var url = endpoint
      ? endpoint.replace("{steamid}", encodeURIComponent(steamId))
      : "https://steamcommunity.com/profiles/" + steamId + "/?xml=1";
    var expired = false;
    var timeout = setTimeout(function () {
      expired = true;
      applyProfile({}, steamId);
    }, 7000);
    fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" })
      .then(function (response) {
        if (!response.ok) throw new Error("Profile unavailable");
        return endpoint
          ? response.json()
          : response.text().then(function (xml) {
              var doc = new DOMParser().parseFromString(xml, "text/xml");
              return {
                name: (doc.querySelector("steamID") || {}).textContent,
                avatar: (doc.querySelector("avatarFull") || {}).textContent,
              };
            });
      })
      .then(function (data) {
        if (!expired) applyProfile(data, steamId);
      })
      .catch(function () {
        if (!expired) applyProfile({}, steamId);
      })
      .then(function () {
        clearTimeout(timeout);
      });
  }
  window.loadingIdentity = {
    update: function (data) {
      var steamId = String(data.steamId || "");
      el("card-steamid").textContent = steamId || "AWAITING UPLINK";
      profile(steamId);
    },
  };
  var parameters = new URLSearchParams(window.location.search);
  var suppliedSteamId =
    parameters.get("steamid") || parameters.get("SteamId") || "";
  if (/^\d{17}$/.test(suppliedSteamId)) {
    window.loadingIdentity.update({ steamId: suppliedSteamId });
  } else if (/(?:\?|&)preview=1(?:&|$)/.test(window.location.search)) {
    el("card-name").textContent = "UNIDENTIFIED OPERATOR";
  }
})();
