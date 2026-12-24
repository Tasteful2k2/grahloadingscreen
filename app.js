(function () {
  "use strict";
  var config = window.LOADING_CONFIG || {};
  // Browser mockup only; the actual game draws its own loading panel.
  if (/(?:\?|&)preview=1(?:&|$)/.test(window.location.search)) {
    document.getElementById("native-preview").hidden = false;
  }
  var audio = document.getElementById("music");
  var ambience = document.getElementById("ambience");
  var ambientConfig = config.ambience || {};
  var ambientBlocked = false;
  var ambientFailed = false;
  var ambientStart = 0;
  var enable = document.getElementById("audio-enable");
  var tracks = (config.tracks || []).filter(function (track) {
    return track && track.src;
  });
  var queue = [];
  var lastSource = null;
  function makeQueue() {
    queue = tracks.slice();
    if (config.shuffle) {
      for (var i = queue.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var item = queue[i];
        queue[i] = queue[j];
        queue[j] = item;
      }
      // Keep the boundary between two shuffled queues free of immediate repeats.
      if (queue.length > 1 && queue[0].src === lastSource) {
        var alternatives = [];
        for (var k = 1; k < queue.length; k++)
          if (queue[k].src !== lastSource) alternatives.push(k);
        if (alternatives.length) {
          var swap =
            alternatives[Math.floor(Math.random() * alternatives.length)];
          var first = queue[0];
          queue[0] = queue[swap];
          queue[swap] = first;
        }
      }
    }
  }
  makeQueue();
  var index = -1,
    finished = false,
    waiting = false,
    blocked = false;
  var gameVolume = 1;
  function number(value, fallback) {
    return typeof value === "number" && isFinite(value)
      ? Math.max(0, value)
      : fallback;
  }
  var userVolume = Math.min(1, number(config.volume, 0.35));
  var fadeIn = number(config.fadeInSeconds, 4);
  var fadeOut = number(config.fadeOutSeconds, 4);
  var gap = number(config.songGapSeconds, 10) * 1000;
  if (config.video) document.getElementById("background").src = config.video;
  function volume() {
    var duration = audio.duration,
      time = audio.currentTime || 0;
    var gain = fadeIn ? Math.min(1, time / fadeIn) : 1;
    if (isFinite(duration) && fadeOut)
      gain = Math.min(gain, Math.max(0, (duration - time) / fadeOut));
    audio.volume = userVolume * gameVolume * gain;
    ambience.volume =
      Math.min(1, number(ambientConfig.volume, 0.12)) * gameVolume;
  }
  function updateButton() {
    enable.hidden = !blocked && !ambientBlocked;
  }
  function playAmbience() {
    if (!ambientConfig.src || ambientFailed) return;
    var result = ambience.play();
    if (result && result.catch)
      result.catch(function (error) {
        if (error.name === "NotAllowedError") {
          ambientBlocked = true;
          updateButton();
        }
      });
  }
  ambience.addEventListener("loadedmetadata", function () {
    ambientStart = number(ambientConfig.startSeconds, 0);
    if (isFinite(ambience.duration) && ambientStart >= ambience.duration)
      ambientStart = 0;
    ambience.currentTime = ambientStart;
  });
  ambience.addEventListener("timeupdate", function () {
    // Native looping seeks to zero; restore the selected start on every loop.
    if (ambientStart && ambience.currentTime < ambientStart)
      ambience.currentTime = ambientStart;
  });
  ambience.addEventListener("playing", function () {
    ambientBlocked = false;
    updateButton();
  });
  ambience.addEventListener("error", function () {
    ambientFailed = true;
    ambientBlocked = false;
    updateButton();
    console.warn("Ambience file could not be played:", ambientConfig.src);
  });
  function play() {
    volume();
    var result = audio.play();
    if (result && result.catch)
      result.catch(function (error) {
        if (!finished && error.name === "NotAllowedError") {
          blocked = true;
          updateButton();
        }
      });
  }
  function next() {
    waiting = false;
    index++;
    if (index >= queue.length && config.repeatPlaylist && queue.length) {
      makeQueue();
      index = 0;
    }
    if (index >= queue.length) {
      finished = true;
      blocked = false;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      updateButton();
      return;
    }
    audio.src = queue[index].src;
    lastSource = queue[index].src;
    audio.volume = 0;
    play();
  }
  function scheduleNext() {
    if (waiting || finished) return;
    blocked = false;
    if (index + 1 >= queue.length && !config.repeatPlaylist) {
      next();
      return;
    }
    waiting = true;
    setTimeout(next, gap);
  }
  audio.addEventListener("ended", scheduleNext);
  audio.addEventListener("error", scheduleNext);
  audio.addEventListener("playing", function () {
    blocked = false;
    updateButton();
  });
  audio.addEventListener("timeupdate", volume);
  setInterval(volume, 50);
  enable.textContent = "Enable audio";
  enable.addEventListener("click", function () {
    playAmbience();
    if (!finished && !waiting && tracks.length) play();
  });
  volume();
  if (ambientConfig.src) {
    ambience.src = ambientConfig.src;
    playAmbience();
  }
  if (tracks.length) next();
  window.GameDetails = function (
    server,
    url,
    map,
    maxPlayers,
    steamId,
    gamemode,
    musicVolume,
  ) {
    window.loadingIdentity.update({ steamId: steamId });
    window.loadingDeployment.update({ map: map, server: server });
    if (typeof musicVolume === "number" && isFinite(musicVolume)) {
      gameVolume = Math.max(0, Math.min(1, musicVolume));
      volume();
    }
  };
})();
