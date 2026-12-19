(function () {
  'use strict';

  if (window !== window.top) return;
  if (window.__TIZENPREHRAJTO__) return;
  window.__TIZENPREHRAJTO__ = true;

  function pageType() {
      var p = location.pathname;
      if (p === '/' || p === '')
          return 'home';
      if (p.indexOf('/oblibena-videa') === 0)
          return 'favorites';
      try {
          var wp = sessionStorage.getItem('pt-watched-path');
          if (wp && p.indexOf(wp) === 0)
              return 'favorites';
      }
      catch (e) { }
      if (p.indexOf('/hledej/') === 0)
          return 'search';
      if (document.getElementById('video-wrap'))
          return 'video';
      return 'other';
  }
  function whenDomReady(fn) {
      if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', fn);
      }
      else {
          fn();
      }
  }
  function isVisible(el, rect) {
      if (!el)
          return false;
      var r = rect || el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0)
          return false;
      var cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function activeVideo() {
      return document.getElementById('content_video_html5_api') || document.querySelector('video');
  }
  function openDialog() {
      var dialogs = document.querySelectorAll('.dialog.reveal:not(.hidden), .reveal.dialog:not(.hidden)');
      for (var i = 0; i < dialogs.length; i++) {
          if (isVisible(dialogs[i]))
              return dialogs[i];
      }
      return null;
  }
  function firstVideoLink() {
      var links = document.querySelectorAll('main a.pt-hist-card, main a.video--link');
      for (var i = 0; i < links.length; i++) {
          if (isVisible(links[i]))
              return links[i];
      }
      return null;
  }

  var KEY$1 = {
      BACK: 10009,
      ENTER: 13,
      LEFT: 37,
      UP: 38,
      RIGHT: 39,
      DOWN: 40,
      MEDIA_PLAY_PAUSE: 10252,
      MEDIA_PLAY: 415,
      MEDIA_PAUSE: 19,
      MEDIA_STOP: 413,
      MEDIA_FAST_FORWARD: 417,
      MEDIA_REWIND: 412,
      CHANNEL_UP: 427,
      CHANNEL_DOWN: 428,
  };
  var IS_WEBOS = !!window.PalmSystem || /Web0S|webOS/.test(navigator.userAgent || '');
  var WEBOS_KEYS = { 461: KEY$1.BACK, 33: KEY$1.CHANNEL_UP, 34: KEY$1.CHANNEL_DOWN };
  var IS_ANDROID = !!(window.PtAndroid && window.PtAndroid.exit);
  function keyOf(e) {
      var k = e.keyCode;
      if (IS_WEBOS && WEBOS_KEYS[k])
          return WEBOS_KEYS[k];
      return k;
  }
  var SEEK_STEP_SECONDS = 10;
  function registerMediaKeys() {
      try {
          ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind', 'ChannelUp', 'ChannelDown'].forEach(function (name) {
              try {
                  if (window.tizen)
                      window.tizen.tvinputdevice.registerKey(name);
              }
              catch (e) { }
          });
      }
      catch (e) { }
  }
  function exitApp() {
      try {
          if (IS_WEBOS) {
              window.close();
              return;
          }
          if (IS_ANDROID && window.PtAndroid) {
              window.PtAndroid.exit();
              return;
          }
          if (!window.tizen)
              return window.close();
          window.tizen.application.getCurrentApplication().exit();
      }
      catch (e) {
          try {
              window.close();
          }
          catch (e2) { }
      }
  }

  var SCROLL_MS = 260;
  var RECO_INSTANT = IS_WEBOS;
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame ||
      function (cb) { return setTimeout(cb, 16); };
  var cancelRaf = window.cancelAnimationFrame || window.webkitCancelAnimationFrame ||
      function (id) { clearTimeout(id); };
  function easeOutCubic(t) { var u = 1 - t; return 1 - u * u * u; }
  function tweenScroll(holder, from, to, set, ms) {
      if (holder.raf)
          cancelRaf(holder.raf);
      holder.raf = 0;
      if (!ms || Math.abs(to - from) < 2) {
          holder.target = null;
          set(to);
          return;
      }
      holder.target = to;
      var start = Date.now();
      function frame() {
          var t = Math.min(1, (Date.now() - start) / ms);
          set(from + (to - from) * easeOutCubic(t));
          if (t < 1) {
              holder.raf = raf(frame);
          }
          else {
              holder.raf = 0;
              holder.target = null;
          }
      }
      holder.raf = raf(frame);
  }
  var winScroll = { raf: 0, target: null };
  function windowScrollY() {
      return window.pageYOffset || document.documentElement.scrollTop || 0;
  }
  function viewportHeight() {
      return window.innerHeight || document.documentElement.clientHeight;
  }
  function smoothScrollWindowTo(y, instant) {
      var de = document.documentElement;
      var max = Math.max(de.scrollHeight, document.body ? document.body.scrollHeight : 0) - viewportHeight();
      y = Math.round(Math.max(0, Math.min(Math.max(0, max), y)));
      var x = window.pageXOffset || 0;
      tweenScroll(winScroll, windowScrollY(), y, function (v) {
          window.scrollTo(x, Math.round(v));
      }, instant ? 0 : SCROLL_MS);
  }
  function centerInWindow(el, instant) {
      var r = el.getBoundingClientRect();
      smoothScrollWindowTo(r.top + windowScrollY() + r.height / 2 - viewportHeight() / 2, instant);
  }
  function ensureInWindow(el, instant) {
      var r = el.getBoundingClientRect();
      var margin = 60;
      if (r.top < margin || r.bottom > viewportHeight() - margin)
          centerInWindow(el, instant);
  }
  function scrollWindowToCard(card, instant) {
      if (instant === void 0) { instant = false; }
      var rowEl = card.closest('.pt-reco-row');
      var groupEl = card.closest('.pt-reco-group');
      if (rowEl && groupEl && groupEl.parentElement && groupEl === groupEl.parentElement.firstElementChild &&
          rowEl === groupEl.firstElementChild) {
          smoothScrollWindowTo(0, instant || RECO_INSTANT);
          return;
      }
      centerInWindow(card, instant || RECO_INSTANT);
  }
  function scrollStripToCard(strip, card, instant) {
      if (instant === void 0) { instant = false; }
      var holder = strip.__ptScroll || (strip.__ptScroll = { raf: 0, target: null });
      var cur = strip.scrollLeft;
      var view = holder.target !== null ? holder.target : cur;
      var sr = strip.getBoundingClientRect();
      var cr = card.getBoundingClientRect();
      var left = cr.left - sr.left + cur;
      var right = left + cr.width;
      var to = view;
      if (right > view + sr.width - 10) {
          to = right - sr.width + 120;
      }
      else if (left < view + 10) {
          to = left - 120;
      }
      to = Math.round(Math.max(0, Math.min(strip.scrollWidth - strip.clientWidth, to)));
      if (to === view && !instant)
          return;
      if (RECO_INSTANT && strip.classList.contains('pt-reco-strip'))
          instant = true;
      tweenScroll(holder, cur, to, function (v) { strip.scrollLeft = v; }, instant ? 0 : SCROLL_MS);
  }

  var FOCUS_SELECTORS = {
      home: 'input.video-search-phrase, .header__links a[href="#login"]',
      favorites: 'input.video-search-phrase, a.pt-switch, span.pt-reco-return, .pt-filter-group a, .pt-filter-group button, a.pt-hist-card, a.video--link, .pagination a, #pt-reco-gate input, #pt-reco-gate button, .pt-reco-card, .pt-season-active, .pt-episode:enabled',
      search: 'input.video-search-phrase, .button--filters, #snippet-videoListing-videoListingWrapper a.video--link, .pagination a',
      other: 'main a[href], main button, main input:not([type=hidden]), .header__links a, input.video-search-phrase',
  };
  function focusables() {
      var dialog = openDialog();
      var root = dialog || document;
      var selector = dialog
          ? 'a[href], button, input:not([type=hidden])'
          : FOCUS_SELECTORS[pageType()] || FOCUS_SELECTORS.other;
      var list = [];
      var nodes = root.querySelectorAll(selector);
      for (var i = 0; i < nodes.length; i++) {
          var rect = nodes[i].getBoundingClientRect();
          if (isVisible(nodes[i], rect))
              list.push({ el: nodes[i], rect: rect });
      }
      list.sort(function (a, b) {
          var ra = a.rect;
          var rb = b.rect;
          var dy = ra.top - rb.top;
          if (Math.abs(dy) < 10)
              return ra.left - rb.left;
          return dy;
      });
      return list;
  }
  function focusEl(node, instant) {
      if (instant === void 0) { instant = false; }
      var el = node;
      if (!el)
          return;
      if (el.closest && el.closest('#pt-suggest')) {
          el.focus();
          return;
      }
      var sx = window.pageXOffset || 0;
      var sy = windowScrollY();
      var parent = el.parentElement;
      var strip = parent && parent.classList &&
          (parent.classList.contains('pt-reco-strip') || parent.classList.contains('pt-history-row')) ? parent : null;
      var sl = strip ? strip.scrollLeft : 0;
      try {
          el.focus({ preventScroll: true });
      }
      catch (e) {
          el.focus();
      }
      if (windowScrollY() !== sy || (window.pageXOffset || 0) !== sx)
          window.scrollTo(sx, sy);
      if (strip && strip.scrollLeft !== sl)
          strip.scrollLeft = sl;
      if (strip && strip.classList.contains('pt-history-row'))
          scrollStripToCard(strip, el, instant);
      if (!strip || strip.classList.contains('pt-history-row'))
          ensureInWindow(el, instant);
  }
  function favControlFor(videoLink) {
      if (!videoLink || !videoLink.closest)
          return null;
      var wrap = videoLink.closest('.video-wrapper') || videoLink.parentElement;
      if (!wrap)
          return null;
      var fav = wrap.querySelector('.video-favorite button, .video-favorite a, .video-favorite input');
      if (!fav) {
          fav = wrap.querySelector('.video-favorite');
          if (fav && fav.tabIndex < 0)
              fav.setAttribute('tabindex', '-1');
      }
      return fav && isVisible(fav) ? fav : null;
  }
  function ownerVideoLink(el) {
      if (!el || !el.closest || !el.closest('.video-favorite'))
          return null;
      var wrap = el.closest('.video-wrapper');
      return el.closest('a.video--link') ||
          (wrap && wrap.querySelector('a.video--link'));
  }
  function indexOfFocus(list, el) {
      for (var i = 0; i < list.length; i++)
          if (list[i].el === el)
              return i;
      return -1;
  }
  function moveFocus(dir) {
      var list = focusables();
      if (!list.length)
          return;
      var cur = document.activeElement || document.body;
      var owner = ownerVideoLink(cur);
      var idx = indexOfFocus(list, owner || cur);
      var next;
      if (idx === -1) {
          next = list[0];
      }
      else {
          next = list[Math.max(0, Math.min(list.length - 1, idx + dir))];
      }
      focusEl(next.el);
  }
  function moveFocusRow(dir, origin) {
      var list = focusables();
      if (!list.length)
          return;
      var cur = origin || document.activeElement || document.body;
      var owner = ownerVideoLink(cur);
      var index = indexOfFocus(list, owner || cur);
      if (owner) {
          if (dir < 0) {
              focusEl(owner);
              return;
          }
          cur = owner;
      }
      else if (index === -1) {
          focusEl(list[0].el);
          return;
      }
      else if (dir > 0 && cur.classList && cur.classList.contains('video--link')) {
          var fav = favControlFor(cur);
          if (fav) {
              focusEl(fav);
              return;
          }
      }
      var cr = index >= 0 ? list[index].rect : cur.getBoundingClientRect();
      var cx = cr.left + cr.width / 2;
      var cy = cr.top + cr.height / 2;
      var ROW_TOLERANCE = 30;
      var candidates = [];
      var minDy = Infinity;
      for (var i = 0; i < list.length; i++) {
          if (i === index)
              continue;
          var r = list[i].rect;
          var y = r.top + r.height / 2;
          if (dir > 0 ? y <= cy + ROW_TOLERANCE : y >= cy - ROW_TOLERANCE)
              continue;
          var dy = Math.abs(y - cy);
          candidates.push({ el: list[i].el, dy: dy, dx: Math.abs(r.left + r.width / 2 - cx) });
          if (dy < minDy)
              minDy = dy;
      }
      if (!candidates.length)
          return;
      var best = null;
      for (var j = 0; j < candidates.length; j++) {
          var c = candidates[j];
          if (c.dy > minDy + ROW_TOLERANCE)
              continue;
          if (!best || c.dx < best.dx)
              best = c;
      }
      if (best) {
          focusEl(best.el);
          var input = best.el;
          if (input instanceof HTMLInputElement && input.classList.contains('video-search-phrase') && input.selectionStart !== null) {
              if (document.getElementById('pt-language-switch'))
                  input.select();
              else
                  input.setSelectionRange(input.value.length, input.value.length);
          }
      }
  }

  var PROFILE_KEY = 'tizenprehrajto.profile';
  function readProfile() {
      try {
          return localStorage.getItem(PROFILE_KEY) === 'adult';
      }
      catch (e) {
          return false;
      }
  }
  var adultMode = false;
  function toggleProfile() {
      adultMode = !adultMode;
      try {
          localStorage.setItem(PROFILE_KEY, adultMode ? 'adult' : 'kids');
      }
      catch (e) { }
  }
  function refreshProfile() {
      var previous = adultMode;
      adultMode = readProfile();
      return previous !== adultMode;
  }

  function normTitle(str) {
      var s = String(str || '').toLowerCase();
      if (s.normalize)
          s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return ' ' + s.replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '') + ' ';
  }
  var METADATA = / (cz|cze|cs|sk|svk|en|eng|dabing|dab|titulky|tit|cztit|cztitulky|czsub|czsubs|sktit|czdab|czdabin|czdabing|czen|czsk|skcz|kinorip|skdab|cesky dabing|ceske titulky|s ceskymi titulky|cesky|1080p?|720p|2160p|480p|4k|uhd|fhd|hd|hdr|hdrip|webrip|webdl|web dl|web rip|blu ray|bluray|brrip|dvdrip|x264|x265|h264|hevc|mkv|avi|mp4|cam|camrip|extended|remaster|director s cut|dolby vision|dual|multi|bez dabingu|bez titulku|original)(?= )/;
  var SERIES_CUT = / (s\d{1,2}(?: ?e\d{1,3})?|e\d{1,3}|\d{1,2}x\d{1,3}|(?:serie|season|dil|dily|epizoda|epizody|ep) ?\d{1,3}|\d{1,3} (?:dil|serie|epizoda)) /;
  function isSeriesEpisode(name) {
      return SERIES_CUT.test(normTitle(name));
  }
  function parseTitle(name) {
      var s = normTitle(name);
      var explicit = /[(\[]\s*((?:19|20)\d\d)\s*[)\]]/.exec(name);
      var years = / ((?:19|20)\d\d)(?= )/g;
      var year = null;
      var end = s.length;
      var match;
      while ((match = years.exec(s))) {
          if (!match.index || (explicit && match[1] !== explicit[1]))
              continue;
          if (!explicit && +match[1] > new Date().getFullYear() + 1)
              continue;
          year = match[1];
          end = match.index;
      }
      var episode = SERIES_CUT.exec(s);
      if (episode && episode.index)
          end = Math.min(end, episode.index);
      var start = s.indexOf(' ', 1);
      var noise = METADATA.exec(s.slice(start));
      if (noise)
          end = Math.min(end, start + noise.index);
      return { title: s.slice(0, end).trim(), year: year };
  }
  var cleanMovieQuery = parseTitle;
  var videoTitleQuery = parseTitle;
  var ROMAN = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10' };
  function titleKey(title) {
      return normTitle(title).trim()
          .replace(/ (ii|iii|iv|vi|vii|viii|ix)(?= |$)/g, function (_, n) { return ' ' + ROMAN[n]; })
          .replace(/ (v|x)$/, function (_, n) { return ' ' + ROMAN[n]; });
  }
  function videoQueryCandidates(title) {
      var words = title.split(' ');
      var out = [title];
      for (var d = 1; d <= 2 && words.length - d >= 1; d++) {
          var rest = words.slice(0, words.length - d);
          var dropped = words.slice(words.length - d);
          if (rest.length < 2 && !/^\d+$/.test(dropped.join('')))
              break;
          out.push(rest.join(' '));
      }
      return out;
  }
  function pickTitleMatch(list, query, year) {
      var want = normTitle(query);
      var best = null;
      var bestScore = -1;
      for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (m.media_type && m.media_type !== 'movie' && m.media_type !== 'tv')
              continue;
          if (!m.backdrop_path && !m.poster_path)
              continue;
          if (normTitle(m.title || m.name) !== want &&
              normTitle(m.original_title || m.original_name) !== want)
              continue;
          var y = (m.release_date || m.first_air_date || '').slice(0, 4);
          var score = (year && y === year ? 1e9 : 0) + (m.vote_count || 0);
          if (score > bestScore) {
              best = m;
              bestScore = score;
          }
      }
      return best;
  }

  var marker = / (?:s ?(\d{1,2}) ?e ?(\d{1,3})|(\d{1,2}) ?x ?(\d{1,3})|(\d{1,2}) serie (\d{1,3}) (?:dil|epizoda))(?= )/;
  function episodeNumber(title) {
      var match = marker.exec(normTitle(title));
      if (!match)
          return null;
      return { season: +(match[1] || match[3] || match[5]), episode: +(match[2] || match[4] || match[6]) };
  }
  function matchesEpisode(title, show, ep) {
      var found = episodeNumber(title);
      if (!found || found.season !== ep.season || found.episode !== ep.episode)
          return false;
      var text = normTitle(title);
      if (/ (trailer|ukazka|upoutavka|teaser|bonus) /.test(text))
          return false;
      var prefix = text.slice(0, text.search(marker)).trim();
      var cleaned = videoTitleQuery(prefix).title;
      var names = [normTitle(show.title).trim(), normTitle(show.orig).trim()].filter(Boolean);
      if (names.length === 2 && names[0] !== names[1]) {
          names.push(names[0] + ' ' + names[1], names[1] + ' ' + names[0]);
      }
      return names.some(function (name) { return name === prefix || name === cleaned; });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function episodeCode(ep) {
      return 'S' + pad(ep.season) + 'E' + pad(ep.episode);
  }
  function episodeQueries(show, ep, adult) {
      var titles = [show.title];
      if (show.orig && normTitle(show.orig) !== normTitle(show.title))
          titles.push(show.orig);
      if (adult)
          titles.reverse();
      var queries = [];
      for (var _i = 0, _a = [episodeCode(ep), ep.season + 'x' + ep.episode]; _i < _a.length; _i++) {
          var code = _a[_i];
          for (var _b = 0, titles_1 = titles; _b < titles_1.length; _b++) {
              var title = titles_1[_b];
              queries.push(title + ' ' + code);
          }
      }
      return queries;
  }
  function progressFor(show, history, saved) {
      if (saved === void 0) { saved = {}; }
      var progress = Object.assign({}, saved);
      for (var _i = 0, history_1 = history; _i < history_1.length; _i++) {
          var item = history_1[_i];
          var ep = item.series || episodeNumber(item.title);
          if (!ep || (item.series ? item.series.show.id !== show.id : !matchesEpisode(item.title, show, ep)))
              continue;
          var key = episodeCode(ep);
          var position = item.position, duration = item.duration, finished = item.finished, t = item.t;
          if (!progress[key] || progress[key].t < t) {
              progress[key] = { season: ep.season, episode: ep.episode, position: position, duration: duration, finished: finished, t: t };
          }
      }
      return progress;
  }
  function nextEpisode(seasons, progress) {
      var _a;
      var first = { season: seasons[0].season_number, episode: 1 };
      var latest;
      var _loop_1 = function (code) {
          var item = progress[code];
          if ((!latest || item.t > latest.t) && seasons.some(function (s) { return s.season_number === item.season; }))
              latest = item;
      };
      for (var _i = 0, _b = Object.keys(progress); _i < _b.length; _i++) {
          var code = _b[_i];
          _loop_1(code);
      }
      if (!latest)
          return first;
      if (latest.finished) {
          for (var _c = 0, seasons_1 = seasons; _c < seasons_1.length; _c++) {
              var s = seasons_1[_c];
              if (s.season_number < latest.season)
                  continue;
              var start = s.season_number === latest.season ? latest.episode + 1 : 1;
              for (var i = start; i <= s.episode_count; i++) {
                  var ep = { season: s.season_number, episode: i };
                  if (!((_a = progress[episodeCode(ep)]) === null || _a === void 0 ? void 0 : _a.finished))
                      return ep;
              }
          }
      }
      return { season: latest.season, episode: latest.episode };
  }
  function seriesOrder() {
      var visible = {};
      var leading = {};
      return function (results, cfg) {
          var list = results.filter(function (m) { return m.poster_path && (!cfg.wide || m.backdrop_path); });
          var priority = cfg.priorityIds || [];
          var ranked = priority.map(function (id) { return list.find(function (m) { return m.id === id; }); }).filter(function (m) { return !!m; })
              .concat(list.filter(function (m) { return priority.indexOf(m.id) < 0; }));
          var fresh = ranked.filter(function (m) { return !visible[m.id]; });
          var searchable = function (m) { return normTitle(m.name).trim() || normTitle(m.original_name).trim(); };
          var ordered = fresh.filter(searchable).concat(fresh.filter(function (m) { return !searchable(m); }), ranked.filter(function (m) { return visible[m.id] && !leading[m.id]; }), ranked.filter(function (m) { return leading[m.id]; }));
          if (ordered.length)
              leading[ordered[0].id] = true;
          for (var _i = 0, _a = ordered.slice(0, cfg.wide ? 4 : 8); _i < _a.length; _i++) {
              var m = _a[_i];
              visible[m.id] = true;
          }
          return ordered;
      };
  }

  function key() {
      return 'tizenprehrajto.series' + (adultMode ? '.adult' : '');
  }
  function recentSeries() {
      try {
          var rows = JSON.parse(localStorage.getItem(key()) || '[]');
          return Array.isArray(rows) ? rows.filter(function (item) { var _a; return ((_a = item === null || item === void 0 ? void 0 : item.show) === null || _a === void 0 ? void 0 : _a.id) && item.progress; }) : [];
      }
      catch (_a) {
          return [];
      }
  }
  function episodeProgress(ref) {
      var _a;
      return (_a = recentSeries().find(function (item) { return item.show.id === ref.show.id; })) === null || _a === void 0 ? void 0 : _a.progress[episodeCode(ref)];
  }
  function saveEpisode(ref, video) {
      var _a;
      var list = recentSeries();
      var show = ref.show, season = ref.season, episode = ref.episode;
      var position = video.position, duration = video.duration, finished = video.finished, t = video.t;
      var progress = ((_a = list.find(function (entry) { return entry.show.id === show.id; })) === null || _a === void 0 ? void 0 : _a.progress) || {};
      progress[episodeCode(ref)] = { season: season, episode: episode, position: position, duration: duration, finished: finished, t: t };
      var rows = list.filter(function (entry) { return entry.show.id !== show.id; });
      rows.unshift({ show: show, progress: progress });
      try {
          localStorage.setItem(key(), JSON.stringify(rows.slice(0, 30)));
      }
      catch (_b) { }
  }

  var TMDB_ENC = "C4Dpa0ZQuhxgbRu77mgTZA/j4E3ofp/o57EAUaYoyvlXMVJYXoFEM/JKhbNpPs6BTQ3VyHD/OamJuQKH00EqBd7uu5dPXLaKCvzgbQ==";
  var TMDB_LS_KEY = 'tizenprehrajto.tmdbKey';
  var TMDB_PBKDF2_ITERATIONS = 120000;
  function getTmdbKey() {
      try {
          return localStorage.getItem(TMDB_LS_KEY);
      }
      catch (e) {
          return null;
      }
  }
  function b64ToBytes(b64) {
      var bin = atob(b64);
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++)
          out[i] = bin.charCodeAt(i);
      return out;
  }
  function decryptTmdbKey(password) {
      var subtle = window.crypto && window.crypto.subtle;
      if (!subtle)
          return Promise.reject(new Error('no webcrypto'));
      var data = b64ToBytes(TMDB_ENC);
      var salt = data.slice(0, 16);
      var iv = data.slice(16, 28);
      var ct = data.slice(28);
      return subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, ['deriveKey'])
          .then(function (base) {
          return subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: TMDB_PBKDF2_ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      })
          .then(function (key) { return subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct); })
          .then(function (buf) { return new TextDecoder().decode(buf); });
  }
  function tmdbFetch(row, page) {
      var params = row.params.replace(/@today(-(\d+))?/g, function (_m, _g, days) {
          var d = new Date(Date.now() - (days ? parseInt(days, 10) : 0) * 86400000);
          return d.toISOString().slice(0, 10);
      });
      return tmdbGet(row.path, '&include_adult=false&page=' + page + params);
  }
  function searchTmdb(kind, query, year) {
      var params = '&include_adult=false&query=' + encodeURIComponent(query) +
          (year ? '&primary_release_year=' + year : '');
      return tmdbGet('/search/' + kind, params);
  }
  function seriesDetail(id) {
      return tmdbGet('/tv/' + id, '');
  }
  function seasonDetail(id, season) {
      return tmdbGet('/tv/' + id + '/season/' + season, '');
  }
  function movieDetail(id) {
      return tmdbGet('/movie/' + id, '&append_to_response=credits,alternative_titles');
  }
  function englishTitle(id) {
      return tmdbGet('/movie/' + id, '', 'en-US').then(function (d) { return d.title || ''; });
  }
  function tmdbGet(path, params, language) {
      if (language === void 0) { language = 'cs-CZ'; }
      var url = 'https://api.themoviedb.org/3' + path +
          '?api_key=' + encodeURIComponent(getTmdbKey() || '') + '&language=' + language + (params || '');
      return fetch(url).then(function (res) {
          if (!res.ok)
              throw new Error('TMDB ' + res.status);
          return res.json();
      });
  }

  function trackLanguage(value) {
      var n = normTitle(value);
      if (/ (cz|cs|cze|ces|cesky|cestina|czech) /.test(n))
          return 'cs';
      if (/ (sk|svk|slk|slo|slovensky|slovencina|slovak) /.test(n))
          return 'sk';
      if (/ (en|eng|english|anglicky|anglictina) /.test(n))
          return 'en';
      return n.trim().split(' ')[0];
  }
  function describeVideo(item) {
      var n = normTitle(item.title)
          .replace(/ (cz|sk|en)(cz|sk|en)(?= )/g, ' $1 $2')
          .replace(/ czdabin /g, ' cz dabing ')
          .replace(/ bez (cz|ceskeho|ceskych) (dabingu|titulku) /g, ' bez $2 ')
          .replace(/^ cesky (?!(dab|dabing|dub) )/, ' ')
          .replace(/ (cz|cs|cze|sk|svk|en|eng)(tit|titl|titulky|titulkami|sub|subs|dab|dabing|dub)(?= )/g, ' $1 $2')
          .replace(/ (cs|cze|ceske|ceskymi|czech|cestina)(?= )/g, ' cz')
          .replace(/ (svk|slovenske|slovak)(?= )/g, ' sk')
          .replace(/ (eng|english|anglicke)(?= )/g, ' en');
      var noDub = / (bez dabingu|nedabovany|no dub) /.test(n);
      var noSub = / (bez titulku|no subs) /.test(n);
      var audio = n.replace(/ (titl|titulky|titulkami|sub|subs|subtitles)(?= )/g, ' tit')
          .replace(/ tit (cz|sk|en)(?= )(?!(?: dab| dub))/g, ' $1 tit');
      var tit = !noSub && / tit /.test(audio);
      var czSub = false, skSub = false, foreignSub = false;
      if (tit) {
          audio = audio.replace(/ (cz|sk|en|de|pl|ru) tit(?= )| tit (cz|sk|en|de|pl|ru)(?= |$)/g, function (_, a, b) {
              var language = a || b;
              if (language === 'cz')
                  czSub = true;
              else if (language === 'sk')
                  skSub = true;
              else
                  foreignSub = true;
              return ' ';
          });
      }
      var dub = !noDub && / (dab|dabing|dabingem|dabovane|dub|dubbing) /.test(audio);
      var sk = / (sk|slovensky) /.test(audio);
      var en = / en /.test(audio);
      var original = / (orig|original) /.test(audio);
      var foreign = en || / (de|pl|ru|fr|ita|german|orig|original) /.test(audio);
      var explicit = / (cz|cesky) /.test(audio);
      var cz = !noDub && (explicit || (dub && !sk && !foreign));
      var unknown = !cz && !sk && !foreign && !tit && !noDub;
      var subtitles = !tit ? '' : / (natvrdo|hardsub|vypalene|pevne) /.test(n) ? 'hard'
          : / (softsub|vypinatelne|externi|srt|vtt) /.test(n) ? 'soft' : 'unknown';
      var dubbing = !dub ? '' : / (ai|umela inteligence) /.test(n) ? 'AI' :
          / (amatersky|fan|fanmade) /.test(n) ? 'amatérský' : / (oficialni|official) /.test(n) ? 'oficiální' : 'unknown';
      var resolution = / (2160p?|4k|uhd) /.test(n) ? '4K' : / (1080p?|fhd|full ?hd) /.test(n) ? '1080p' :
          / (720p?|hd) /.test(n) ? '720p' : / (480p|sd) /.test(n) ? '480p' : '';
      var source = / (cam|camrip|kinorip|hdcam|telesync|ts|hdts|tc|telecine) /.test(n) ? 'CAM' :
          / (blu ?ray|bdrip|brrip|bdremux) /.test(n) ? 'BluRay' : / web ?dl /.test(n) ? 'WEB-DL' :
              / web ?rip /.test(n) ? 'WEBRip' : / hdtv /.test(n) ? 'HDTV' : / dvd ?rip /.test(n) ? 'DVDRip' : '';
      var stereo3d = / (3d|h ?sbs|full ?sbs|sbs|half sbs|h ?ou|side by side) /.test(n);
      var codec = / (hevc|[xh] ?265) /.test(n) ? 'HEVC' : / (avc|[xh] ?264) /.test(n) ? 'H.264' : / av1 /.test(n) ? 'AV1' : '';
      var hdr = / (dolby vision|dovi|dv) /.test(n) ? 'Dolby Vision' : / hdr(10)? /.test(n) ? 'HDR' : / sdr /.test(n) ? 'SDR' : '';
      var sound = / atmos /.test(n) ? 'Atmos' : / 5 1 /.test(n) ? '5.1' : / stereo /.test(n) ? 'Stereo' : '';
      var edition = / extended /.test(n) ? 'Extended' : / director ?s cut /.test(n) ? "Director's Cut" :
          / remaster(ed)? /.test(n) ? 'Remaster' : '';
      var mbps = item.bytes && item.duration ? Math.round(item.bytes * 8 / item.duration / 100000) / 10 : 0;
      return { cz: cz, sk: sk, en: en, original: original, foreign: foreign, unknown: unknown, noDub: noDub, czSub: czSub, skSub: skSub, foreignSub: foreignSub, tit: tit, subtitles: subtitles, dubbing: dubbing, confidence: unknown ? 'unknown' : explicit && dub || tit || noDub ? 'explicit' : 'likely', resolution: resolution, source: source, stereo3d: stereo3d, codec: codec, hdr: hdr, sound: sound, edition: edition, mbps: mbps };
  }
  function qualityLabel(info) {
      return [info.resolution, info.source, info.stereo3d ? '3D' : '', info.codec, info.hdr, info.sound, info.edition,
          info.mbps ? '≈ ' + info.mbps + ' Mb/s' : '', info.dubbing === 'AI' || info.dubbing === 'amatérský' ? info.dubbing + ' dabing' : '',
          info.subtitles === 'hard' ? 'Titulky natvrdo' : info.subtitles === 'soft' ? 'Volitelné titulky' : ''].filter(Boolean).join(' · ');
  }

  function currentYear() { return String(new Date().getFullYear()); }
  function isUsableVersion(item, runtime) {
      var minimum = runtime ? Math.min(40 * 60, runtime * 60 * .65) : 40 * 60;
      if (item.duration != null && item.duration < minimum)
          return false;
      return !(item.rating < 0);
  }
  function matchTitle(name, m, favorite) {
      if (favorite === void 0) { favorite = false; }
      var n = normTitle(name);
      if (isSeriesEpisode(name) || / (trailer|upoutavka|teaser|bonus|bonusy|making of|film o filmu|dokument o filmu) /.test(n))
          return 0;
      var parsed = videoTitleQuery(name);
      var title = titleKey(parsed.title);
      var names = [m.title, m.orig].concat(m.aliases || []).filter(Boolean).map(titleKey).filter(Boolean);
      if (!title || !names.some(function (a) { return title === a || title === a + ' 1' || names.some(function (b) { return title === a + ' ' + b; }); }))
          return 0;
      if (!m.year || parsed.year === m.year)
          return 3;
      if (!parsed.year)
          return favorite || m.year !== currentYear() ? 1 : 0;
      return !favorite && m.year !== currentYear() && Math.abs(+parsed.year - +m.year) === 1 ? 2 : 0;
  }
  function isMovieVersion(item, m) {
      if (m.runtime && item.duration != null) {
          var ratio = item.duration / (m.runtime * 60);
          if (ratio < .65 || ratio > 1.45)
              return false;
      }
      return !!matchTitle(item.title, m);
  }
  function isFavoriteVersion(item, m) {
      return !!matchTitle(item.title, m, true);
  }
  function scoreVersion(item, preferSubtitles, info) {
      if (preferSubtitles === void 0) { preferSubtitles = false; }
      if (info === void 0) { info = describeVideo(item); }
      var score = info.cz ? 100 : info.sk ? 40 : 0;
      if (preferSubtitles) {
          if (info.czSub)
              score = 300;
          else if (info.skSub)
              score = 180;
          else if (info.tit && !info.foreignSub)
              score = 200;
          if (info.subtitles === 'soft')
              score += 4;
      }
      if (info.dubbing === 'AI' || info.dubbing === 'amatérský')
          score -= 12;
      if (info.resolution === '4K')
          score += 25;
      else if (info.resolution === '1080p')
          score += 20;
      else if (info.resolution === '720p')
          score += 10;
      if (info.source === 'BluRay' || info.source === 'WEB-DL')
          score += 5;
      else if (info.source === 'WEBRip' || info.source === 'HDTV')
          score += 2;
      if (info.mbps)
          score += Math.min(4, Math.floor(info.mbps / 3));
      if (info.stereo3d)
          score -= 90;
      if (info.source === 'CAM')
          score -= 500;
      return score + Math.min(Math.max(item.rating || 0, 0), 50);
  }
  function summarizeVersions(items, m, penalty) {
      var _a, _b, _c, _d;
      var summary = { n: 0, d: 0, low: true, skOnly: true, foreign: true };
      var cz = 0, sub = 0;
      var top = [-Infinity, -Infinity];
      for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
          var item = items_1[_i];
          if (!isUsableVersion(item, m.runtime) || !isMovieVersion(item, m))
              continue;
          var info = describeVideo(item);
          summary.n++;
          if (info.cz || info.unknown)
              summary.d++;
          if (info.cz)
              cz++;
          if (info.czSub)
              sub++;
          if (info.unknown || (info.tit && !info.czSub && !info.foreignSub && !info.skSub))
              summary.unknown = true;
          if (!info.sk || info.cz || info.czSub || info.en)
              summary.skOnly = false;
          if (!info.foreign && !info.foreignSub)
              summary.foreign = false;
          if (info.source !== 'CAM')
              summary.low = false;
          var cost = penalty ? penalty(info) : 0;
          var href = item.href.replace(/^https?:\/\/prehrajto\.cz/i, '').split(/[?#]/)[0];
          for (var mode = 0; mode < 2; mode++) {
              var score = scoreVersion(item, !!mode, info) - cost;
              if (score <= top[mode])
                  continue;
              top[mode] = score;
              var detail = info.source === 'CAM' ? 'KINO' : info.resolution;
              summary[mode ? 'adult' : 'kids'] = { href: /^\/[^/]/.test(href) ? href.slice(0, 250) : '', detail: detail };
          }
      }
      summary.cz = cz;
      summary.sub = sub;
      if (((_a = summary.adult) === null || _a === void 0 ? void 0 : _a.href) === ((_b = summary.kids) === null || _b === void 0 ? void 0 : _b.href) && ((_c = summary.adult) === null || _c === void 0 ? void 0 : _c.detail) === ((_d = summary.kids) === null || _d === void 0 ? void 0 : _d.detail))
          delete summary.adult;
      return summary;
  }
  function warningFor(s, adult) {
      if (!s.n)
          return 'Nedostupné';
      if (s.low)
          return 'Špatná kvalita';
      if (s.unknown)
          return '';
      if (s.skOnly)
          return 'Jen slovensky';
      if (!s.d && !s.sub && s.foreign)
          return 'Bez češtiny';
      if (adult && s.sub)
          return '';
      if (adult && s.cz && !s.sub)
          return 'Jen dabing';
      return s.d ? '' : 'Bez dabingu';
  }
  function posterQuality(detail, low) {
      if (low)
          return 'KINO';
      switch ((detail || '').split(' · ')[0]) {
          case 'KINO': return 'KINO';
          case '4K': return '4K';
          case '1080p': return 'FHD';
          case '720p': return 'HD';
          case '480p': return 'SD';
          default: return '';
      }
  }

  var KEY = 'pt-playback';
  function rememberOriginalLanguage(movie, series) {
      var language = movie.language;
      if (!language && !movie.id)
          return;
      document.addEventListener('click', function (event) {
          var _a;
          var target = event.target;
          var link = target.closest('a.video--link');
          if (!link || target.closest('.video-favorite'))
              return;
          var title = ((_a = link.querySelector('.video__title')) === null || _a === void 0 ? void 0 : _a.textContent) || link.title;
          if (series ? !matchesEpisode(title, movie, series) : !matchTitle(title, movie))
              return;
          try {
              sessionStorage.setItem(KEY, JSON.stringify({ path: link.pathname, id: series ? undefined : movie.id, series: series, language: language, t: Date.now() }));
          }
          catch (e) { }
      }, true);
  }
  function playbackContext() {
      try {
          var data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
          if (data && data.path === location.pathname && Date.now() - data.t < 1800000)
              return data;
      }
      catch (e) { }
  }
  function originalLanguage() {
      var _a;
      return ((_a = playbackContext()) === null || _a === void 0 ? void 0 : _a.language) || '';
  }

  var HISTORY_MAX = 20;
  function historyKey() {
      return adultMode ? 'tizenprehrajto.history.adult' : 'tizenprehrajto.history';
  }
  function readHistory() {
      try {
          var list = JSON.parse(localStorage.getItem(historyKey()) || '[]');
          return Array.isArray(list) ? list.filter(function (item) { return item && typeof item.href === 'string'; }) : [];
      }
      catch (e) {
          return [];
      }
  }
  var restart = null;
  function restartVideo() {
      if (restart)
          restart();
  }
  function followPlayback(video, notify) {
      var _a, _b;
      var title = document.querySelector('h1.title span, h1.title');
      var old = readHistory().filter(function (entry) { return entry.href === location.pathname; })[0];
      var context = playbackContext();
      var series = (context === null || context === void 0 ? void 0 : context.series) || (old === null || old === void 0 ? void 0 : old.series);
      var episode = series && episodeProgress(series);
      var resume = episode && (!old || episode.t > old.t) ? episode : old;
      var entry = {
          href: location.pathname,
          tmdbId: (context === null || context === void 0 ? void 0 : context.id) || (old === null || old === void 0 ? void 0 : old.tmdbId),
          series: series,
          title: (((_a = title === null || title === void 0 ? void 0 : title.querySelector('span')) === null || _a === void 0 ? void 0 : _a.textContent) || (title === null || title === void 0 ? void 0 : title.textContent) || document.title || '').replace(/\s+/g, ' ').trim(),
          thumb: ((_b = document.querySelector('meta[property="og:image"]')) === null || _b === void 0 ? void 0 : _b.getAttribute('content')) || '',
          t: Date.now(),
          position: resume === null || resume === void 0 ? void 0 : resume.position, duration: resume === null || resume === void 0 ? void 0 : resume.duration, finished: resume === null || resume === void 0 ? void 0 : resume.finished,
      };
      var playing = !video.paused;
      var restored = false;
      var saved = 0;
      function restore() {
          if (restored || !isFinite(video.duration) || !video.duration)
              return;
          var pos = entry.position || 0;
          if (!entry.finished && pos >= 20 && pos < video.duration * .95 &&
              (!entry.duration || Math.abs(entry.duration - video.duration) < 60)) {
              try {
                  video.currentTime = pos - 5;
              }
              catch (_a) {
                  return;
              }
              notify('Pokračuji v přehrávání    ↑ Pustit od začátku');
          }
          restored = true;
      }
      function save() {
          if (!playing)
              return;
          if (restored && isFinite(video.duration) && video.duration > 0) {
              entry.duration = Math.round(video.duration);
              entry.position = Math.floor(video.currentTime);
              entry.finished = video.ended || video.currentTime >= video.duration * .95;
          }
          entry.t = saved = Date.now();
          var list = readHistory().filter(function (item) { return item.href !== entry.href; });
          list.unshift(entry);
          if (entry.series)
              saveEpisode(entry.series, entry);
          try {
              localStorage.setItem(historyKey(), JSON.stringify(list.slice(0, HISTORY_MAX)));
          }
          catch (e) { }
      }
      restart = function () {
          if (!video.duration || !isFinite(video.duration))
              return;
          video.currentTime = 0;
          restored = true;
          save();
          notify('Přehrávání od začátku');
      };
      video.addEventListener('loadedmetadata', restore);
      video.addEventListener('durationchange', restore);
      video.addEventListener('play', function () { playing = true; restore(); save(); });
      video.addEventListener('timeupdate', function () {
          if (!video.paused && Date.now() - saved >= 15000)
              save();
      });
      video.addEventListener('pause', save);
      video.addEventListener('ended', save);
      window.addEventListener('pagehide', save);
      document.addEventListener('visibilitychange', function () { if (document.hidden)
          save(); });
      restore();
      if (playing)
          save();
  }
  function refreshHistory() {
      var _a;
      (_a = document.getElementById('pt-history')) === null || _a === void 0 ? void 0 : _a.remove();
      renderHistory();
  }
  function renderHistory() {
      if (location.pathname.indexOf('/oblibena-videa') !== 0 || document.getElementById('pt-history'))
          return;
      var list = readHistory().slice(0, HISTORY_MAX);
      var grid = document.querySelector('.pt-fav-grid');
      if (!list.length || !grid || !grid.parentElement)
          return;
      var box = document.createElement('div');
      box.id = 'pt-history';
      var h = document.createElement('h2');
      h.className = 'pt-history-title';
      h.textContent = 'Naposledy přehrávané';
      var row = document.createElement('div');
      row.className = 'pt-history-row';
      for (var i = 0; i < list.length; i++) {
          var a = document.createElement('a');
          a.className = 'pt-hist-card';
          a.href = list[i].href;
          var pic = document.createElement('span');
          pic.className = 'pt-hist-thumb';
          if (list[i].thumb) {
              var img = document.createElement('img');
              img.onerror = function () { if (this.parentNode)
                  this.parentNode.removeChild(this); };
              img.src = list[i].thumb;
              img.alt = '';
              pic.appendChild(img);
          }
          var t = document.createElement('span');
          t.className = 'pt-hist-title';
          t.textContent = list[i].title;
          var item = list[i];
          if (item.duration && item.position && (item.position >= 20 || item.finished)) {
              var progress = document.createElement('span');
              progress.className = 'pt-hist-progress';
              progress.style.width = (item.finished ? 100 : Math.min(100, item.position * 100 / item.duration)) + '%';
              var remaining = document.createElement('span');
              remaining.className = 'pt-hist-remaining';
              remaining.textContent = item.finished ? 'Dokoukáno' : 'Zbývá ' + Math.ceil((item.duration - item.position) / 60) + ' min';
              pic.appendChild(remaining);
              pic.appendChild(progress);
          }
          a.appendChild(pic);
          a.appendChild(t);
          row.appendChild(a);
      }
      box.appendChild(h);
      box.appendChild(row);
      grid.parentElement.insertBefore(box, grid);
  }

  var recoState = [];
  var catalog = { seriesQuery: null };
  var byTitle = Object.create(null);
  var availKey = function (m) { return m.series ? 'tv:' + m.id : m.id ? 'tmdb:' + m.id : m.year + '|' + m.title; };
  function register(card) {
      var key = availKey(card.__ptMovie);
      (byTitle[key] || (byTitle[key] = [])).push(card);
  }
  function unregister(card) {
      var key = availKey(card.__ptMovie);
      var list = byTitle[key];
      list.splice(list.indexOf(card), 1);
      if (!list.length)
          delete byTitle[key];
  }
  function forEachAvailCard(key, fn) {
      var cards = byTitle[key];
      if (cards)
          cards.forEach(fn);
  }
  function allRecoCards() {
      var out = [];
      for (var _i = 0, recoState_1 = recoState; _i < recoState_1.length; _i++) {
          var row = recoState_1[_i];
          for (var i = row.lo; i <= row.hi; i++)
              out.push(row.views[i]);
      }
      return out;
  }

  var RECO_POS_KEY = 'tizenprehrajto.recoPos';
  var RECO_POS_TTL = 6 * 60 * 60 * 1000;
  function saveRecoPos(card, selected) {
      var strip = card.parentElement;
      var rowEl = card.closest('.pt-reco-row');
      var groupEl = card.closest('.pt-reco-group');
      var rows = document.getElementById('pt-reco-rows');
      if (!strip || !rowEl || !groupEl || !rows)
          return;
      var bases = [];
      for (var i = 0; i < recoState.length; i++)
          bases.push(recoState[i].base);
      try {
          localStorage.setItem(RECO_POS_KEY, JSON.stringify({
              g: Array.prototype.indexOf.call(rows.children, groupEl),
              r: Array.prototype.indexOf.call(groupEl.children, rowEl),
              c: typeof card.__ptIdx === 'number' ? card.__ptIdx : Array.prototype.indexOf.call(strip.children, card),
              adult: adultMode,
              series: selected ? { query: catalog.seriesQuery, selected: selected, row: card.__ptState.cfg.title } : undefined,
              personal: card.__ptState.personal,
              bases: bases,
              t: Date.now(),
          }));
      }
      catch (e) { }
  }
  function validIndex(n) {
      return typeof n === 'number' && n >= 0 && n === Math.floor(n) && isFinite(n);
  }
  function readRecoPos() {
      var _a, _b;
      try {
          var pos = JSON.parse(localStorage.getItem(RECO_POS_KEY) || 'null');
          if (!pos || !validIndex(pos.g) || !validIndex(pos.r) || !validIndex(pos.c) ||
              pos.c >= 10000 || !validIndex(pos.t) || Date.now() - pos.t > RECO_POS_TTL)
              return null;
          if (pos.series && (typeof pos.series.query !== 'string' || !validIndex((_b = (_a = pos.series.selected) === null || _a === void 0 ? void 0 : _a.show) === null || _b === void 0 ? void 0 : _b.id) ||
              !validIndex(pos.series.selected.season) || !validIndex(pos.series.selected.episode)))
              return null;
          if (!!pos.adult !== adultMode)
              return { g: 0, r: 0, c: 0, bases: [], t: pos.t };
          return pos;
      }
      catch (e) {
          return null;
      }
  }
  function isBackNavigation() {
      try {
          var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
          if (nav && nav.type)
              return nav.type === 'back_forward';
      }
      catch (e) { }
      try {
          return !!(performance.navigation && performance.navigation.type === 2);
      }
      catch (e2) {
          return false;
      }
  }
  function clearRecoPos() {
      try {
          localStorage.removeItem(RECO_POS_KEY);
      }
      catch (e) { }
  }

  var SEARCH_CTX_KEY = 'pt-search-ctx';
  var SEARCH_CTX_TTL = 30 * 60 * 1000;
  function saveSearchContext(m, query, options) {
      if (options === void 0) { options = {}; }
      var english = options.english, _a = options.auto, auto = _a === void 0 ? false : _a, missed = options.missed, series = options.series;
      try {
          sessionStorage.setItem(SEARCH_CTX_KEY, JSON.stringify({
              query: query,
              english: english,
              auto: auto,
              missed: missed,
              series: series,
              aliases: english && english !== m.orig ? [english] : undefined,
              id: m.id, title: m.title, orig: m.orig, year: m.year, vote: m.vote, language: m.language, t: Date.now(),
          }));
      }
      catch (e) { }
  }
  function searchPhrase() {
      try {
          return decodeURIComponent(location.pathname.replace(/^\/hledej\//, '')).replace(/\/$/, '');
      }
      catch (e) {
          return '';
      }
  }
  function readSearchContext() {
      try {
          var c = JSON.parse(sessionStorage.getItem(SEARCH_CTX_KEY) || 'null');
          if (!c || Date.now() - c.t > SEARCH_CTX_TTL)
              return null;
          return searchPhrase() === (c.query || c.title) ? c : null;
      }
      catch (e) {
          return null;
      }
  }

  function persistentMap(key, limit, delay) {
      if (delay === void 0) { delay = 100; }
      var entries;
      var timer;
      var dirty = false;
      function read() {
          if (!entries) {
              try {
                  var data = JSON.parse(localStorage.getItem(key) || 'null');
                  if (data && typeof data === 'object' && !Array.isArray(data))
                      entries = data;
              }
              catch (_a) { }
              if (!entries)
                  entries = Object.create(null);
          }
          return entries;
      }
      function flush() {
          if (!dirty)
              return;
          clearTimeout(timer);
          dirty = false;
          var entries = read();
          var keys = Object.keys(entries);
          if (keys.length > limit) {
              keys.sort(function (a, b) { return entries[a].t - entries[b].t; });
              for (var i = 0; i < keys.length - limit; i++)
                  delete entries[keys[i]];
          }
          try {
              localStorage.setItem(key, JSON.stringify(entries));
          }
          catch (_a) { }
      }
      return {
          get: function (id) { return read()[id]; },
          set: function (id, entry) {
              read()[id] = entry;
              if (!dirty)
                  timer = setTimeout(flush, delay);
              dirty = true;
              return entry;
          },
          removeWhere: function (predicate) {
              var current = read();
              for (var _i = 0, _a = Object.keys(current); _i < _a.length; _i++) {
                  var id = _a[_i];
                  if (predicate(current[id])) {
                      delete current[id];
                      dirty = true;
                  }
              }
          },
          reload: function () { entries = undefined; dirty = false; clearTimeout(timer); },
          flush: flush,
      };
  }

  var names = persistentMap('tizenprehrajto.englishTitles', 400);
  var flushTitles = names.flush;
  var pending = {};
  function distinct(movie, title) {
      return normTitle(movie.title) === normTitle(title) ? '' : title;
  }
  function knownEnglish(movie) {
      if (movie.language === 'en' && movie.orig)
          return distinct(movie, movie.orig);
      if (!movie.id || !movie.language)
          return '';
      var saved = names.get(String(movie.id));
      if (saved && Date.now() - saved.t < 30 * 86400000)
          return distinct(movie, saved.title);
      return undefined;
  }
  function resolveEnglish(movie) {
      var known = knownEnglish(movie);
      if (known !== undefined)
          return Promise.resolve(known);
      var id = movie.id;
      var running = pending[id];
      if (running)
          return running;
      var request = new Promise(function (resolve, reject) {
          var timeout = setTimeout(function () { return reject(new Error('TMDB timeout')); }, 1800);
          englishTitle(id).then(function (title) {
              clearTimeout(timeout);
              names.set(String(id), { title: title, t: Date.now() });
              resolve(distinct(movie, title));
          }, function (err) { clearTimeout(timeout); reject(err); });
      });
      pending[id] = request;
      var clear = function () { delete pending[id]; };
      request.then(clear, clear);
      return request;
  }

  var target;
  function prepareLanguageSwitch(movie, knownEnglish) {
      function prepare(english) {
          if (!english || normTitle(movie.title) === normTitle(english))
              return;
          var phrase = searchPhrase();
          var toCzech = phrase === english || (phrase !== movie.title &&
              cleanMovieQuery(phrase).title === cleanMovieQuery(english).title);
          target = { movie: movie, english: english, toCzech: toCzech };
          mountLanguageSwitch();
      }
      if (knownEnglish)
          prepare(knownEnglish);
      else
          resolveEnglish(movie).then(prepare).catch(function () { });
  }
  function mountLanguageSwitch() {
      var _a;
      if (!target || document.getElementById('pt-language-switch'))
          return;
      var input = document.querySelector('.header input.video-search-phrase');
      if (!input)
          return;
      var movie = target.movie, english = target.english, toCzech = target.toCzech;
      var query = toCzech ? movie.title : english;
      var button = document.createElement('button');
      button.id = 'pt-language-switch';
      button.type = 'button';
      button.tabIndex = -1;
      button.setAttribute('aria-label', (toCzech ? 'Vyhledat česky ' : 'Vyhledat anglicky ') + query);
      button.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">' +
          '<circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>' + (toCzech ? 'CZ' : 'EN');
      button.onclick = function () {
          saveSearchContext(movie, query, { english: english });
          location.replace('/hledej/' + encodeURIComponent(query));
      };
      var bar = input.closest('.top-bar-right');
      if (bar) {
          bar.classList.add('pt-language-bar');
          bar.insertBefore(button, bar.firstChild);
      }
      else {
          input.classList.add('pt-language-input');
          (_a = input.parentNode) === null || _a === void 0 ? void 0 : _a.insertBefore(button, input);
      }
  }
  function tryAlternateSearch() {
      var ctx = readSearchContext();
      if ((ctx === null || ctx === void 0 ? void 0 : ctx.series) || !(ctx === null || ctx === void 0 ? void 0 : ctx.auto) || !document.getElementById('snippet-videoListing-videoListingWrapper'))
          return;
      var first = searchPhrase();
      saveSearchContext(ctx, first, { english: ctx.english });
      if (location.search || document.querySelector('.pt-best'))
          return;
      var replace = function (english) {
          if (!english)
              return;
          var query = first === english ? ctx.title : english;
          if (query === first)
              return;
          saveSearchContext(ctx, query, { english: english, missed: first });
          location.replace('/hledej/' + encodeURIComponent(query));
      };
      if (ctx.english)
          return replace(ctx.english);
      var cancelled = false;
      var cancel = function () { cancelled = true; };
      var events = ['keydown', 'click', 'input', 'pagehide'];
      for (var _i = 0, events_1 = events; _i < events_1.length; _i++) {
          var event = events_1[_i];
          window.addEventListener(event, cancel, true);
      }
      resolveEnglish(ctx).catch(function () { return ''; }).then(function (en) {
          for (var _i = 0, events_2 = events; _i < events_2.length; _i++) {
              var event = events_2[_i];
              window.removeEventListener(event, cancel, true);
          }
          if (!cancelled)
              replace(en);
      });
  }

  var recoBackdropToken = 0;
  var recoBackdropUrl = '';
  function showRecoBackdrop(url) {
      var bg = document.getElementById('pt-reco-backdrop');
      if (!bg) {
          bg = document.createElement('div');
          bg.id = 'pt-reco-backdrop';
          document.body.appendChild(bg);
      }
      bg.className = 'pt-visible';
      if (url === recoBackdropUrl)
          return;
      recoBackdropUrl = url;
      var token = ++recoBackdropToken;
      var img = new Image();
      img.onload = function () {
          if (token !== recoBackdropToken)
              return;
          var layer = document.createElement('div');
          layer.className = 'pt-reco-layer';
          layer.style.backgroundImage = 'url("' + url + '")';
          while (bg.childNodes.length > 1)
              bg.removeChild(bg.firstChild);
          var old = bg.lastElementChild;
          bg.appendChild(layer);
          void layer.offsetWidth;
          layer.className = 'pt-reco-layer pt-reco-layer--on';
          if (old) {
              old.className = 'pt-reco-layer';
              setTimeout(function () {
                  if (old.parentNode && old !== bg.lastChild)
                      old.parentNode.removeChild(old);
              }, 350);
          }
      };
      img.src = url;
  }
  function hideRecoBackdrop() {
      var bg = document.getElementById('pt-reco-backdrop');
      if (bg)
          bg.className = '';
      recoBackdropUrl = '';
      recoBackdropToken++;
  }

  var searchMovie = null;
  function useMovieDetails(d) {
      var _a;
      var ctx = readSearchContext();
      var aliases = (((_a = d.alternative_titles) === null || _a === void 0 ? void 0 : _a.titles) || [])
          .filter(function (a) { return /^(CZ|SK|US|GB)$/.test(a.iso_3166_1); })
          .map(function (a) { return a.title; }).slice(0, 6);
      if (ctx === null || ctx === void 0 ? void 0 : ctx.english)
          aliases.unshift(ctx.english);
      searchMovie = {
          title: (ctx === null || ctx === void 0 ? void 0 : ctx.title) || d.title || searchPhrase(), orig: (ctx === null || ctx === void 0 ? void 0 : ctx.orig) || d.original_title || '',
          year: (ctx === null || ctx === void 0 ? void 0 : ctx.year) || (d.release_date || '').slice(0, 4), id: d.id, vote: d.vote_average || 0,
          aliases: aliases,
          runtime: d.runtime, language: d.original_language || (ctx === null || ctx === void 0 ? void 0 : ctx.language),
      };
      rememberOriginalLanguage(searchMovie);
      renderMovieInfo(d);
      prepareLanguageSwitch(searchMovie, ctx === null || ctx === void 0 ? void 0 : ctx.english);
  }
  var movieInfoState = 0;
  function findSearchMovieId() {
      var ctx = readSearchContext();
      if (ctx && ctx.id)
          return Promise.resolve(ctx.id);
      var q = cleanMovieQuery(ctx ? ctx.title : searchPhrase());
      if (!q.title)
          return Promise.resolve(null);
      var year = (ctx && ctx.year) || q.year;
      return searchTmdb('movie', q.title, year)
          .then(function (data) {
          var want = normTitle(q.title);
          var list = data.results || [];
          var best = null;
          for (var i = 0; i < list.length; i++) {
              var m = list[i];
              if (normTitle(m.title) !== want && normTitle(m.original_title) !== want)
                  continue;
              if (!best || (m.vote_count || 0) > (best.vote_count || 0))
                  best = m;
          }
          return best ? best.id : null;
      });
  }
  function formatRuntime(min) {
      if (!min)
          return '';
      var h = Math.floor(min / 60);
      var m = min % 60;
      return (h ? h + ' h ' : '') + (m ? m + ' min' : '');
  }
  function infoEl(tag, cls, text) {
      var el = document.createElement(tag);
      el.className = cls;
      if (text)
          el.textContent = text;
      return el;
  }
  function renderMovieInfo(d, host) {
      if (document.getElementById('pt-movie'))
          return;
      var title = d.title || d.original_title || '';
      if (!title)
          return;
      var box = infoEl('div', '');
      box.id = 'pt-movie';
      var poster = null;
      if (d.poster_path) {
          poster = infoEl('div', 'pt-movie-poster');
          poster.style.backgroundImage = 'url("https://image.tmdb.org/t/p/w342' + d.poster_path + '")';
          box.appendChild(poster);
      }
      var body = infoEl('div', 'pt-movie-body');
      var h = infoEl('h2', 'pt-movie-title', title);
      body.appendChild(h);
      if (d.original_title && normTitle(d.original_title) !== normTitle(title)) {
          body.appendChild(infoEl('p', 'pt-movie-orig', d.original_title));
      }
      var meta = infoEl('div', 'pt-movie-meta');
      if (typeof d.vote_average === 'number' && d.vote_average > 0) {
          meta.appendChild(infoEl('span', 'pt-movie-chip pt-movie-chip--rating', '\u2605 ' + d.vote_average.toFixed(1)));
      }
      var year = (d.release_date || '').slice(0, 4);
      if (year)
          meta.appendChild(infoEl('span', 'pt-movie-chip', year));
      var rt = formatRuntime(d.runtime);
      if (rt)
          meta.appendChild(infoEl('span', 'pt-movie-chip', rt));
      var genres = [];
      for (var _i = 0, _a = d.genres || []; _i < _a.length; _i++) {
          var genre = _a[_i];
          genres.push(genre.name);
      }
      if (genres.length)
          meta.appendChild(infoEl('span', 'pt-movie-chip pt-movie-chip--plain', genres.join(', ')));
      if (meta.firstChild)
          body.appendChild(meta);
      if (d.tagline)
          body.appendChild(infoEl('p', 'pt-movie-tagline', d.tagline));
      if (d.overview)
          body.appendChild(infoEl('p', 'pt-movie-overview', d.overview));
      var credits = d.credits || {};
      var directors = [];
      var crew = credits.crew || [];
      for (var c = 0; c < crew.length && directors.length < 2; c++) {
          if (crew[c].job === 'Director')
              directors.push(crew[c].name);
      }
      var cast = [];
      var cl = credits.cast || [];
      for (var a = 0; a < cl.length && cast.length < 6; a++)
          cast.push(cl[a].name);
      var addCredit = function (label, names) {
          if (!names.length)
              return;
          var p = infoEl('p', 'pt-movie-credit');
          p.appendChild(infoEl('span', 'pt-movie-label', label + ' '));
          p.appendChild(document.createTextNode(names.join(', ')));
          body.appendChild(p);
      };
      addCredit('Režie:', directors);
      addCredit('Hrají:', cast);
      box.appendChild(body);
      var anchor = document.querySelector('main .section__header') ||
          document.getElementById('snippet-videoListing-filterBar') ||
          document.getElementById('snippet-videoListing-videoListingWrapper');
      if (!host)
          document.body.classList.add('pt-movie-info');
      if (host) {
          host.appendChild(box);
      }
      else if (anchor && anchor.parentNode) {
          anchor.parentNode.insertBefore(box, anchor);
      }
      else {
          var main = document.querySelector('main') || document.body;
          main.insertBefore(box, main.firstChild);
      }
      if (poster) {
          fitMoviePoster(box, poster);
          setTimeout(function () { fitMoviePoster(box, poster); }, 600);
          if (!host)
              window.addEventListener('load', function () { fitMoviePoster(box, poster); });
      }
      if (d.backdrop_path || d.poster_path) {
          if (!host)
              document.body.classList.add('pt-movie-bg');
          showRecoBackdrop(d.backdrop_path
              ? 'https://image.tmdb.org/t/p/w1280' + d.backdrop_path
              : 'https://image.tmdb.org/t/p/w780' + d.poster_path);
      }
  }
  var MOVIE_POSTER_OVER = 18;
  var MOVIE_POSTER_LEFT = 20;
  var MOVIE_POSTER_GAP = 30;
  function fitMoviePoster(box, poster) {
      for (var i = 0; i < 4; i++) {
          var h = box.offsetHeight + 2 * MOVIE_POSTER_OVER;
          var w = Math.round(h * 2 / 3);
          if (!h || poster.offsetWidth === w)
              return;
          poster.style.width = w + 'px';
          box.style.paddingLeft = (MOVIE_POSTER_LEFT + w + MOVIE_POSTER_GAP) + 'px';
      }
  }
  function movieInfoStep() {
      if (movieInfoState === 2)
          return true;
      if (movieInfoState === 1)
          return false;
      var ctx = readSearchContext();
      if (ctx === null || ctx === void 0 ? void 0 : ctx.series) {
          var _a = ctx.series, show = _a.show, season = _a.season, episode = _a.episode;
          rememberOriginalLanguage(ctx, { show: show, season: season, episode: episode });
          movieInfoState = 2;
          return true;
      }
      if (!getTmdbKey()) {
          movieInfoState = 2;
          return true;
      }
      movieInfoState = 1;
      findSearchMovieId()
          .then(function (id) {
          if (!id)
              return null;
          return movieDetail(id);
      })
          .then(function (d) { if (d)
          useMovieDetails(d); })
          .catch(function () { })
          .then(function () { movieInfoState = 2; });
      return false;
  }

  var COLUMNS = 5;
  var current;
  function closeSeries(restore) {
      var _a;
      if (restore === void 0) { restore = true; }
      if (!current)
          return false;
      var root = current.root, card = current.card;
      (_a = current.cleanup) === null || _a === void 0 ? void 0 : _a.call(current);
      current = undefined;
      root.remove();
      document.body.classList.remove('pt-series-detail');
      if (restore && document.body.contains(card)) {
          focusEl(card, true);
          scrollStripToCard(card.__ptState.strip, card, true);
          scrollWindowToCard(card, true);
      }
      return true;
  }
  function refreshSeries() {
      var _a;
      (_a = current === null || current === void 0 ? void 0 : current.refresh) === null || _a === void 0 ? void 0 : _a.call(current);
  }
  function seriesKey(code, active) {
      var _a, _b, _c;
      if (!current || (active === null || active === void 0 ? void 0 : active.id) === 'pt-profile-switch')
          return false;
      if (code === KEY$1.BACK && !document.getElementById('pt-suggest') && !(active instanceof HTMLInputElement))
          return closeSeries();
      if (!current.root.contains(active))
          return false;
      var horizontal = code === KEY$1.LEFT || code === KEY$1.RIGHT;
      if (active.classList.contains('pt-season')) {
          if (horizontal)
              (_a = current.move) === null || _a === void 0 ? void 0 : _a.call(current, code === KEY$1.LEFT ? -1 : 1, true);
          if (code === KEY$1.DOWN || code === KEY$1.ENTER)
              (_b = current.enter) === null || _b === void 0 ? void 0 : _b.call(current);
          return horizontal || code === KEY$1.DOWN || code === KEY$1.ENTER;
      }
      if (!active.classList.contains('pt-episode') || (!horizontal && code !== KEY$1.UP && code !== KEY$1.DOWN))
          return false;
      var tiles = active.parentElement.children;
      var index = Number(active.getAttribute('data-index'));
      var step = horizontal ? 1 : COLUMNS;
      var next = index + (code === KEY$1.LEFT || code === KEY$1.UP ? -step : step);
      if (horizontal && (next < 0 || next >= tiles.length)) {
          (_c = current.move) === null || _c === void 0 ? void 0 : _c.call(current, next < 0 ? -1 : 1, false);
      }
      else if (next < 0) {
          focusEl(current.root.querySelector('.pt-season-active'), true);
          smoothScrollWindowTo(0, RECO_INSTANT);
      }
      else {
          if (code === KEY$1.DOWN) {
              var rowStart = (Math.floor(index / COLUMNS) + 1) * COLUMNS;
              next = Math.min(next, tiles.length - 1);
              while (next >= rowStart && tiles[next].hasAttribute('disabled'))
                  next--;
              if (next < rowStart)
                  return true;
          }
          if (!tiles[next].hasAttribute('disabled'))
              focusEl(tiles[next], RECO_INSTANT);
      }
      return true;
  }
  function watchThumbnails(list) {
      var frame = 0;
      function load() {
          frame = 0;
          var tiles = list.children;
          if (!tiles.length || !tiles[0].classList.contains('pt-episode'))
              return;
          var first = tiles[0].getBoundingClientRect();
          var step = tiles.length > COLUMNS ? tiles[COLUMNS].getBoundingClientRect().top - first.top : first.height;
          if (step <= 0)
              return;
          var from = Math.max(0, Math.floor(-first.top / step) - 1) * COLUMNS;
          var to = Math.min(tiles.length, (Math.ceil((window.innerHeight - first.top) / step) + 1) * COLUMNS);
          for (var i = from; i < to; i++) {
              var img = tiles[i].querySelector('img[data-src]');
              if (img) {
                  img.src = img.getAttribute('data-src');
                  img.removeAttribute('data-src');
              }
          }
      }
      function schedule() {
          if (!frame)
              frame = requestAnimationFrame(load);
      }
      window.addEventListener('scroll', schedule);
      window.addEventListener('resize', schedule);
      return { schedule: schedule, cleanup: function () {
              if (frame)
                  cancelAnimationFrame(frame);
              window.removeEventListener('scroll', schedule);
              window.removeEventListener('resize', schedule);
          } };
  }
  function element(tag, cls, text) {
      if (text === void 0) { text = ''; }
      var el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      return el;
  }
  function message(host, text) {
      host.textContent = '';
      host.appendChild(element('p', 'pt-series-message', text));
  }
  function episodeButton(item, ep, show, card, watched, upcoming) {
      var movie = card.__ptMovie;
      var button = element('button', 'pt-episode');
      var picture = element('span', 'pt-episode-picture');
      var fallback = movie.backdrop;
      var img = document.createElement('img');
      img.alt = '';
      img.setAttribute('data-src', item.still_path ? 'https://image.tmdb.org/t/p/w300' + item.still_path : fallback);
      img.onerror = function () {
          if (img.src !== fallback)
              img.src = fallback;
          else
              img.remove();
      };
      picture.appendChild(img);
      picture.appendChild(element('span', 'pt-episode-code', episodeCode(ep)));
      if (item.vote_average) {
          var meta = element('span', 'pt-reco-meta');
          meta.appendChild(element('span', 'pt-reco-rating', '★ ' + item.vote_average.toFixed(1)));
          picture.appendChild(meta);
      }
      if (item.runtime)
          picture.appendChild(element('span', 'pt-episode-time', item.runtime + ' min'));
      if (watched) {
          var state = watched.finished ? '✓ Dokoukáno' : 'Rozkoukáno';
          picture.appendChild(element('span', 'pt-episode-state', state));
          var percent = watched.duration && watched.position ? 100 * watched.position / watched.duration : 0;
          if (watched.finished || percent) {
              var progress = element('span', 'pt-episode-progress');
              progress.style.width = (watched.finished ? 100 : Math.min(100, percent)) + '%';
              picture.appendChild(progress);
          }
      }
      button.appendChild(picture);
      var body = element('span', 'pt-episode-text');
      body.appendChild(element('strong', '', item.name || 'Díl ' + ep.episode));
      if (upcoming) {
          button.setAttribute('disabled', '');
          body.appendChild(element('span', 'pt-episode-overview', 'Premiéra ' + item.air_date));
      }
      else {
          if (item.overview)
              body.appendChild(element('span', 'pt-episode-overview', item.overview));
          button.onclick = function () {
              if (movie !== card.__ptMovie)
                  return;
              var queries = episodeQueries(movie, ep, adultMode);
              var selected = { season: ep.season, episode: ep.episode, show: show };
              saveRecoPos(card, selected);
              saveSearchContext(movie, queries[0], {
                  auto: true, series: Object.assign({ queries: queries, runtime: item.runtime }, selected),
              });
              location.href = '/hledej/' + encodeURIComponent(queries[0]);
          };
      }
      button.appendChild(body);
      return button;
  }
  function openSeries(card, restore) {
      closeSeries(false);
      var movie = card.__ptMovie;
      var root = element('div', '');
      root.id = 'pt-series';
      root.tabIndex = -1;
      var view = current = { root: root, card: card };
      document.body.classList.add('pt-series-detail');
      document.getElementById('pt-reco').appendChild(root);
      message(root, 'Načítám seriál…');
      focusEl(root, true);
      smoothScrollWindowTo(0, true);
      seriesDetail(movie.id).then(function (data) {
          var _a;
          if (current !== view || movie !== card.__ptMovie)
              return;
          var id = data.id, name = data.name, original_name = data.original_name, first_air_date = data.first_air_date, poster_path = data.poster_path, backdrop_path = data.backdrop_path, original_language = data.original_language, vote_average = data.vote_average;
          var show = { id: id, name: name, original_name: original_name, first_air_date: first_air_date, poster_path: poster_path, backdrop_path: backdrop_path, original_language: original_language, vote_average: vote_average };
          var today = new Date().toISOString().slice(0, 10);
          var seasons = data.seasons.filter(function (s) { return s.season_number > 0 && s.episode_count && (!s.air_date || s.air_date <= today); })
              .sort(function (a, b) { return a.season_number - b.season_number; });
          root.textContent = '';
          renderMovieInfo(Object.assign({ title: name, original_title: original_name, release_date: first_air_date }, data), root);
          if (!seasons.length) {
              root.appendChild(element('p', 'pt-series-message', 'Zatím nejsou k dispozici žádné řady.'));
              return;
          }
          var nav = element('div', 'pt-seasons');
          var strip = element('div', 'pt-season-strip');
          var list = element('div', 'pt-episodes');
          nav.appendChild(strip);
          root.appendChild(nav);
          root.appendChild(list);
          var thumbs = watchThumbnails(list);
          view.cleanup = thumbs.cleanup;
          var active;
          var request = 0;
          var progress = readProgress();
          function readProgress() {
              var saved = recentSeries().find(function (item) { return item.show.id === id; });
              return progressFor(movie, readHistory(), saved === null || saved === void 0 ? void 0 : saved.progress);
          }
          function select(season, target, stayOnTab) {
              var _a;
              active = season;
              var token = ++request;
              var tab = strip.children[seasons.indexOf(season)];
              (_a = strip.querySelector('.pt-season-active')) === null || _a === void 0 ? void 0 : _a.classList.remove('pt-season-active');
              tab.classList.add('pt-season-active');
              if (root.contains(document.activeElement)) {
                  focusEl(tab, true);
                  smoothScrollWindowTo(0, true);
              }
              scrollStripToCard(strip, tab, true);
              message(list, 'Načítám díly…');
              var focusEpisode = !stayOnTab;
              var selected;
              view.enter = function () {
                  focusEpisode = true;
                  if (selected)
                      focusEl(selected, true);
              };
              seasonDetail(id, season.season_number).then(function (_a) {
                  var episodes = _a.episodes;
                  if (current !== view || token !== request || movie !== card.__ptMovie)
                      return;
                  if (!(episodes === null || episodes === void 0 ? void 0 : episodes.length))
                      return message(list, 'Pro tuto řadu zatím nejsou uvedené díly.');
                  list.textContent = '';
                  for (var _i = 0, episodes_1 = episodes; _i < episodes_1.length; _i++) {
                      var item = episodes_1[_i];
                      var ep = { season: season.season_number, episode: item.episode_number };
                      var upcoming = !!item.air_date && item.air_date > today;
                      var button = episodeButton(item, ep, show, card, progress[episodeCode(ep)], upcoming);
                      if (!upcoming && (!selected || ep.episode <= target))
                          selected = button;
                      button.setAttribute('data-index', String(list.children.length));
                      list.appendChild(button);
                  }
                  if (focusEpisode && selected && document.activeElement === tab)
                      focusEl(selected, true);
                  thumbs.schedule();
              }).catch(function () {
                  if (current !== view || token !== request)
                      return;
                  message(list, 'Díly se nepodařilo načíst. Stiskni OK pro nový pokus.');
                  view.enter = function () { return select(season, target, false); };
              });
          }
          function jump(target, stayOnTab) {
              if (stayOnTab === void 0) { stayOnTab = false; }
              select(seasons.find(function (s) { return s.season_number === target.season; }) || seasons[0], target.episode, stayOnTab);
          }
          view.move = function (direction, stayOnTab) {
              var season = seasons[seasons.indexOf(active) + direction];
              if (season)
                  jump(nextEpisode([season], progress), stayOnTab);
          };
          var _loop_1 = function (s) {
              var tab = element('button', 'pt-season', 'Řada ' + s.season_number);
              tab.onclick = function () { return jump(nextEpisode([s], progress)); };
              strip.appendChild(tab);
          };
          for (var _i = 0, seasons_1 = seasons; _i < seasons_1.length; _i++) {
              var s = seasons_1[_i];
              _loop_1(s);
          }
          view.refresh = function () {
              var updated = readProgress();
              if (!Object.keys(updated).some(function (key) { return !progress[key] || updated[key].t > progress[key].t; }))
                  return;
              progress = updated;
              jump(nextEpisode(seasons, progress));
          };
          var selected = (_a = restore === null || restore === void 0 ? void 0 : restore.series) === null || _a === void 0 ? void 0 : _a.selected;
          var played = restore && Object.keys(progress).some(function (key) { return progress[key].t >= restore.t; });
          jump(selected && selected.show.id === id && !played ? selected : nextEpisode(seasons, progress));
      }).catch(function () {
          if (current === view)
              message(root, 'Seriál se nepodařilo načíst. Tlačítkem Zpět se vrátíš k posterům.');
      });
  }

  function firstSeriesPages(rows) {
      var order = seriesOrder();
      var previous = Promise.resolve();
      return rows.map(function (cfg) {
          var request = cfg.recent ? Promise.resolve({ results: cfg.recent, total_pages: 1 }) : tmdbFetch(cfg, 1);
          var page = Promise.all([previous, request.catch(function () { return null; })]).then(function (_a) {
              var data = _a[1];
              if (!data)
                  throw new Error('Sekce seriálů není dostupná');
              return { results: order(data.results || [], cfg), total_pages: data.total_pages };
          });
          previous = page.then(function () { }, function () { });
          return page;
      });
  }

  var failures = persistentMap('tizenprehrajto.decode', 64);
  var format = function (info) { return [info.codec, info.resolution, info.hdr].join('|'); };
  function compatibilityPenalty(info) {
      if (!info.codec)
          return 0;
      var entry = failures.get(format(info));
      return entry && entry.count >= 2 && Date.now() - entry.t < 30 * 86400000 ? 400 : 0;
  }
  function observeDecoding(video, info) {
      if (!info.codec)
          return;
      var key = format(info);
      var failed = false;
      function onError() {
          if (failed || !video.error || (video.error.code !== 3 && video.error.code !== 4))
              return;
          failed = true;
          var previous = failures.get(key);
          var count = previous && Date.now() - previous.t < 30 * 86400000 ? previous.count : 0;
          failures.set(key, { t: Date.now(), count: count + 1 });
          failures.flush();
      }
      video.addEventListener('error', onError);
      onError();
      if (failures.get(key))
          video.addEventListener('playing', function () {
              if (!failed) {
                  failures.set(key, { t: Date.now(), count: 0 });
                  failures.flush();
              }
          });
  }

  var cache = persistentMap('tizenprehrajto.avail5', 4000);
  var AVAIL_REFRESH = 24 * 60 * 60 * 1000;
  var reloadChecks = cache.reload;
  function flushAvailability() {
      cache.flush();
      flushTitles();
  }
  function cached(m) {
      return cache.get(availKey(m)) || cache.get(m.year + '|' + m.title);
  }
  function checkFor(m, query) {
      var _a;
      var entry = cached(m);
      if (!entry || (entry.query || m.title) === query)
          return entry;
      return ((_a = entry.other) === null || _a === void 0 ? void 0 : _a.query) === query ? entry.other : undefined;
  }
  function fresh(entry) {
      var preferred = adultMode ? entry.sub : entry.cz == null ? entry.d : entry.cz;
      return Date.now() - entry.t < (preferred && !entry.low ? 60 : 1) * AVAIL_REFRESH;
  }
  function availCacheGet(m) {
      var _a;
      var entry = cached(m);
      if (!entry)
          return;
      var en = knownEnglish(m);
      var primary = checkFor(m, adultMode && en || m.title);
      if (primary === null || primary === void 0 ? void 0 : primary.n)
          return primary;
      if (entry.n)
          return entry;
      if ((_a = entry.other) === null || _a === void 0 ? void 0 : _a.n)
          return entry.other;
      if (en === '' || (en && checkFor(m, en) && checkFor(m, m.title)))
          return entry;
  }
  function searchTarget(m, english) {
      if (!english)
          return m.title;
      var query = adultMode ? english : m.title;
      var other = adultMode ? m.title : english;
      var first = checkFor(m, query);
      var second = checkFor(m, other);
      return first && !first.n && fresh(first) && (second === null || second === void 0 ? void 0 : second.n) ? other : query;
  }
  function summarize(m, items, query) {
      var prior = cached(m);
      var runtime = m.runtime || (prior === null || prior === void 0 ? void 0 : prior.runtime);
      var aliases = (m.aliases || (prior === null || prior === void 0 ? void 0 : prior.aliases) || []).slice();
      if (query !== m.title && query !== m.orig && aliases.indexOf(query) === -1)
          aliases.push(query);
      var movie = Object.assign({}, m, { runtime: runtime, aliases: aliases });
      return Object.assign(summarizeVersions(items, movie, compatibilityPenalty), { query: query, runtime: runtime, aliases: aliases, t: Date.now() });
  }
  function storeCheck(m, result, missed) {
      var old = cached(m);
      if (missed && missed !== result.query) {
          result.other = { query: missed, n: 0, d: 0, t: Date.now() };
      }
      else if (old) {
          var other = (old.query || m.title) === result.query ? old.other : old;
          if (other)
              result.other = Object.assign({}, other, { query: other.query || m.title, other: undefined });
      }
      cache.set(availKey(m), result);
  }
  function updateFromSearch(m, items, query, missed) {
      if (m.id && m.year && items.length && !location.search && document.getElementById('snippet-videoListing-videoListingWrapper')) {
          var result = summarize(m, items, query);
          if (result.n)
              storeCheck(m, result, missed);
      }
  }
  function invalidateDeletedVideo() {
      var notice = document.querySelector('main h1, main .alert, main .callout');
      if (!notice || !/video (?:bylo |je )?(?:smazáno|odstraněno|neexistuje)|video nebylo nalezeno/i.test(notice.textContent || ''))
          return;
      var path = location.pathname.replace(/\/+$/, '');
      cache.removeWhere(function (entry) { var _a, _b; return [entry.kids, entry.adult, (_a = entry.other) === null || _a === void 0 ? void 0 : _a.kids, (_b = entry.other) === null || _b === void 0 ? void 0 : _b.adult].some(function (choice) { return !!(choice === null || choice === void 0 ? void 0 : choice.href) && choice.href.replace(/\/+$/, '') === path; }); });
      cache.flush();
  }

  var PILL_ORDER = ['reco', 'new'];
  function setCardBadge(card, slot, text, kind) {
      var poster = card.querySelector('.pt-reco-poster');
      if (!poster)
          return;
      var parent = poster;
      if (slot !== 'ribbon') {
          parent = poster.querySelector('.pt-reco-pills');
          if (!parent) {
              if (!text)
                  return;
              parent = document.createElement('span');
              parent.className = 'pt-reco-pills';
              poster.appendChild(parent);
          }
      }
      var badge = parent.querySelector('.pt-reco-badge--' + slot);
      if (!text) {
          if (badge)
              parent.removeChild(badge);
          return;
      }
      if (!badge) {
          badge = document.createElement('span');
          badge.__ptOrder = PILL_ORDER.indexOf(slot);
          var before = null;
          for (var i = 0; i < parent.children.length; i++) {
              if ((parent.children[i].__ptOrder || 0) > badge.__ptOrder) {
                  before = parent.children[i];
                  break;
              }
          }
          parent.insertBefore(badge, before);
      }
      badge.className = 'pt-reco-badge' + (slot === 'ribbon' ? '' : ' pt-reco-badge--pill') +
          ' pt-reco-badge--' + slot + (kind ? ' pt-reco-badge--' + kind : '');
      badge.textContent = text;
  }

  function fetchSearchResults(query) {
      return fetch('/hledej/' + encodeURIComponent(query), { credentials: 'same-origin' })
          .then(function (res) {
          if (res.status === 429) {
              var tooMany = new Error('search 429');
              tooMany.blocked = true;
              tooMany.status = 429;
              throw tooMany;
          }
          if (!res.ok)
              throw new Error('search ' + res.status);
          return res.text();
      })
          .then(function (html) {
          if (html.indexOf('snippet-videoListing-videoListingWrapper') === -1) {
              var err = new Error('search blocked');
              err.blocked = true;
              throw err;
          }
          return parseSearchResults(html);
      });
  }
  function decodeEntities(str) {
      return str
          .replace(/&#(\d+);/g, function (_m, n) { return String.fromCharCode(parseInt(n, 10)); })
          .replace(/&#x([0-9a-f]+);/gi, function (_m, n) { return String.fromCharCode(parseInt(n, 16)); })
          .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  }
  function parseSearchResults(html) {
      var at = html.indexOf('snippet-videoListing-videoListingWrapper');
      var part = at >= 0 ? html.slice(at) : html;
      var linkRe = /<a\s[^>]*class="[^"]*\bvideo--link\b[^"]*"[^>]*>/g;
      var hits = [];
      var m;
      while ((m = linkRe.exec(part)))
          hits.push({ tag: m[0], index: m.index });
      var items = [];
      for (var i = 0; i < hits.length; i++) {
          var start = hits[i].index;
          var end = i + 1 < hits.length ? hits[i + 1].index : part.indexOf('</a>', start);
          var chunk = part.slice(start, end >= 0 ? end : start + 32000);
          var h = chunk.match(/class="[^"]*\bvideo__title\b[^"]*"[^>]*>([^<]*)/);
          var attrTitle = (hits[i].tag.match(/\stitle="([^"]*)"/) || [])[1] || '';
          var href = (hits[i].tag.match(/\shref="([^"]*)"/) || [])[1] || '';
          items.push({
              title: decodeEntities(h && h[1].trim() ? h[1] : attrTitle).replace(/\s+/g, ' ').trim(),
              href: decodeEntities(href),
              duration: parseDuration(chunk),
              bytes: parseBytes(chunk),
              rating: parseRating(chunk),
          });
      }
      return items;
  }
  function parseDuration(chunk) {
      var m = chunk.match(/video__tag--time[^>]*>\s*([0-9:]+)\s*</);
      if (!m)
          return null;
      var parts = m[1].split(':');
      var sec = 0;
      for (var i = 0; i < parts.length; i++)
          sec = sec * 60 + (parseInt(parts[i], 10) || 0);
      return sec;
  }
  function parseRating(chunk) {
      var at = chunk.indexOf('video__tag--likes');
      if (at === -1)
          return 0;
      var end = chunk.indexOf('video__tag--size', at);
      if (end === -1)
          end = chunk.indexOf('video__play', at);
      var block = chunk.slice(at, end === -1 ? at + 1500 : end);
      var text = block.replace(/<[^>]*>/g, ' ');
      var m = text.match(/[-\u2212]?\s*\d+/);
      if (!m)
          return 0;
      var n = parseInt(m[0].replace(/[\s\u2212]/g, function (c) { return c === '\u2212' ? '-' : ''; }), 10) || 0;
      if (n > 0 && /dislike/i.test(block))
          n = -n;
      return n;
  }
  function parseBytes(chunk) {
      var size = /video__tag--size[^>]*>\s*([0-9]+(?:[.,][0-9]+)?)(?:\s|&nbsp;)*(GB|MB|GiB|MiB)/i.exec(chunk);
      if (!size)
          return undefined;
      var unit = /i/i.test(size[2]) ? 1024 : 1000;
      return parseFloat(size[1].replace(',', '.')) * Math.pow(unit, /^g/i.test(size[2]) ? 3 : 2);
  }

  var backgroundPending = function () { return false; };
  function setBackgroundCheck(check) {
      backgroundPending = check;
  }
  var SCRAPE_CFG = window.__PT_SCRAPE__ || {};
  var SCRAPE_LIMIT_USER = 20;
  var SCRAPE_LIMIT_ANON = 5;
  var scrapeLoggedIn = null;
  function isLoggedIn() {
      if (scrapeLoggedIn !== null)
          return scrapeLoggedIn;
      if (!document.body)
          return false;
      scrapeLoggedIn = location.pathname.indexOf('/oblibena-videa') === 0 ||
          !document.querySelector('a[href="#login"]');
      return scrapeLoggedIn;
  }
  function scrapePerMin() {
      return SCRAPE_CFG.perMin || (isLoggedIn() ? SCRAPE_LIMIT_USER : SCRAPE_LIMIT_ANON);
  }
  function scrapeReserve() {
      if (typeof SCRAPE_CFG.reserve === 'number')
          return SCRAPE_CFG.reserve;
      return scrapePerMin() >= 10 ? 4 : 2;
  }
  function scrapeConcurrency() {
      return SCRAPE_CFG.concurrency || (isLoggedIn() ? 2 : 1);
  }
  var SCRAPE_WINDOW = SCRAPE_CFG.window || 60 * 1000;
  var SCRAPE_MIN_PAUSE = SCRAPE_CFG.pause || 10 * 1000;
  var SCRAPE_MAX_PAUSE = 60 * 1000;
  var scrapeTimes = [];
  var scrapeActive = 0;
  var scrapeWaiters = { user: [], bg: [], idle: [] };
  var scrapeBlockedUntil = 0;
  var scrapeStreak = 0;
  var scrapeTimer = 0;
  var scrapeDebug = false;
  try {
      scrapeDebug = localStorage.getItem('tizenprehrajto.debug') === '1';
  }
  catch (e) { }
  function scrapeLog() {
      var values = [];
      for (var _i = 0; _i < arguments.length; _i++) {
          values[_i] = arguments[_i];
      }
      if (!scrapeDebug || !window.console)
          return;
      var args = ['[pt-scrape]'];
      for (var i = 0; i < values.length; i++)
          args.push(String(values[i]));
      args.push('| okno=' + scrapeTimes.length + ' čeká user/bg/idle=' + scrapeWaiters.user.length + '/' +
          scrapeWaiters.bg.length + '/' + scrapeWaiters.idle.length);
      console.log.apply(console, args);
  }
  function scrapeTrim() {
      var now = Date.now();
      while (scrapeTimes.length && now - scrapeTimes[0] >= SCRAPE_WINDOW)
          scrapeTimes.shift();
  }
  function scrapeBlock(startedAt) {
      var i = scrapeTimes.indexOf(startedAt);
      if (i !== -1)
          scrapeTimes.splice(i, 1);
      scrapeStreak++;
      var pause = Math.min(SCRAPE_MAX_PAUSE, SCRAPE_MIN_PAUSE * Math.pow(2, scrapeStreak - 1));
      scrapeBlockedUntil = Date.now() + pause;
      scrapeLog('429 → pauza', pause + ' ms');
  }
  function scrapeWaitFor(kind) {
      scrapeTrim();
      var now = Date.now();
      var wait = Math.max(0, scrapeBlockedUntil - now);
      var perMin = scrapePerMin();
      var limit = kind === 'user' ? perMin : Math.max(1, perMin - scrapeReserve());
      if (scrapeTimes.length >= limit) {
          wait = Math.max(wait, scrapeTimes[scrapeTimes.length - limit] + SCRAPE_WINDOW - now);
      }
      return wait;
  }
  function scrapeAcquire(cb, kind) {
      if (kind === void 0) { kind = 'bg'; }
      scrapeWaiters[kind || 'bg'].push(cb);
      scrapeDrain();
  }
  function scrapeDrain() {
      clearTimeout(scrapeTimer);
      var minWait = Infinity;
      var kinds = ['user', 'bg', 'idle'];
      var _loop_1 = function () {
          var kind = null;
          for (var k = 0; k < kinds.length; k++) {
              var list = scrapeWaiters[kinds[k]];
              if (!list.length)
                  continue;
              if (kinds[k] === 'idle' && (scrapeWaiters.bg.length || backgroundPending()))
                  continue;
              var w = scrapeWaitFor(kinds[k] === 'user' ? 'user' : 'bg');
              if (w === 0) {
                  kind = kinds[k];
                  break;
              }
              if (w < minWait)
                  minWait = w;
          }
          if (!kind)
              return "break";
          var cb = scrapeWaiters[kind].shift();
          scrapeActive++;
          var started = Date.now();
          scrapeTimes.push(started);
          scrapeLog('dotaz', kind);
          (function (started) {
              var finished = false;
              cb(function (status) {
                  if (finished)
                      return;
                  finished = true;
                  scrapeActive--;
                  if (status === 429)
                      scrapeBlock(started);
                  else if (status)
                      scrapeStreak = 0;
                  scrapeDrain();
              });
          })(started);
      };
      while (scrapeActive < scrapeConcurrency()) {
          var state_1 = _loop_1();
          if (state_1 === "break")
              break;
      }
      if (minWait < Infinity)
          scrapeTimer = setTimeout(scrapeDrain, minWait + 50);
  }

  var AVAIL_FEW = 3;
  var AVAIL_DWELL_MS = 300;
  var AVAIL_RETRY_DELAY = 60 * 1000;
  var AVAIL_MAX_RETRIES = 5;
  var AVAIL_MAX_BLOCKS = 5;
  var AVAIL_ZERO_RECHECK = (window.__PT_SCRAPE__ && window.__PT_SCRAPE__.zeroRecheck) || 30 * 1000;
  var AVAIL_START_DELAY = 1000;
  var RECO_MIN_VOTE = 7;
  var availJobs = {};
  var availQueue = [];
  setBackgroundCheck(function () { return availQueue.length > 0; });
  var availRunning = {};
  var availWaitingUser = false;
  var availWaitingBg = false;
  var availReady = false;
  var availStartTimer = 0;
  function cancelAvailabilityQueue() {
      availQueue.length = 0;
      for (var _i = 0, _a = Object.keys(availJobs); _i < _a.length; _i++) {
          var key = _a[_i];
          if (!availRunning[key])
              delete availJobs[key];
          else
              availJobs[key].cancelled = true;
      }
  }
  function reloadAvailability() {
      reloadChecks();
      allRecoCards().filter(function (card) { return !card.__ptMovie.series; }).forEach(bindAvailability);
  }
  function applyAvailability(card, entry) {
      var m = card.__ptMovie;
      var ribbon = warningFor(entry, adultMode);
      card.classList.toggle('pt-reco-card--unavailable', entry.n === 0);
      setCardBadge(card, 'ribbon', ribbon || null, entry.n ? 'dark' : 'red');
      setCardBadge(card, 'new', m.year === currentYear() && entry.n > 0 && entry.n <= AVAIL_FEW ? 'Novinka' : null, 'red');
      var preferred = adultMode ? entry.sub : (entry.cz == null ? entry.d : entry.cz);
      setCardBadge(card, 'reco', preferred && !entry.low && m.vote >= RECO_MIN_VOTE && isTrending(m.id) ? 'Doporučené' : null, 'yellow');
      var choice = adultMode && entry.adult || entry.kids;
      var info = card.querySelector('.pt-reco-quality');
      if (info)
          info.textContent = entry.n ? posterQuality(choice === null || choice === void 0 ? void 0 : choice.detail, entry.low) : '';
  }
  function applyAvailabilityToAll(m, entry) {
      forEachAvailCard(availKey(m), function (c) {
          applyAvailability(c, entry);
          updateAvailDot(c);
      });
  }
  function updateAvailDot(card) {
      var m = card.__ptMovie;
      var poster = card.querySelector('.pt-reco-poster');
      if (!m || !m.title || !m.year || !poster)
          return;
      var state = availRunning[availKey(m)] ? 'loading' : (availCacheGet(m) ? null : 'missing');
      var dot = poster.querySelector('.pt-reco-dot');
      if (!state) {
          if (dot)
              poster.removeChild(dot);
          return;
      }
      if (!dot) {
          dot = document.createElement('span');
          poster.appendChild(dot);
      }
      dot.className = 'pt-reco-dot pt-reco-dot--' + state;
  }
  function setAvailRunning(key, on) {
      if (on)
          availRunning[key] = true;
      else
          delete availRunning[key];
      forEachAvailCard(key, updateAvailDot);
  }
  function bindAvailability(card) {
      var m = card.__ptMovie;
      if (!m || !m.title || !m.year)
          return;
      var cached = availCacheGet(m);
      if (cached)
          applyAvailability(card, cached);
      else if (card.querySelector('.pt-reco-badge, .pt-reco-quality:not(:empty)')) {
          for (var _i = 0, _a = ['ribbon', 'new', 'reco']; _i < _a.length; _i++) {
              var slot = _a[_i];
              setCardBadge(card, slot, null, null);
          }
          card.classList.remove('pt-reco-card--unavailable');
          card.querySelector('.pt-reco-quality').textContent = '';
      }
      updateAvailDot(card);
  }
  function trackAvailability(m) {
      if (!m.title || !m.year || availJobs[availKey(m)])
          return;
      if (m.year === currentYear() && !availCacheGet(m))
          enqueueAvailability(m, 'normal');
  }
  function enqueueAvailability(m, prio) {
      if (availRunning[availKey(m)])
          return;
      var key = availKey(m);
      var inQ = availQueue.indexOf(key);
      if (!availJobs[key])
          availJobs[key] = { movie: m, adult: adultMode, empty: [] };
      if (prio === 'front')
          availJobs[key].user = true;
      if (inQ !== -1)
          availQueue.splice(inQ, 1);
      if (prio === 'front')
          availQueue.unshift(key);
      else if (inQ !== -1)
          availQueue.splice(inQ, 0, key);
      else
          availQueue.push(key);
      if (!availReady && !availStartTimer) {
          availStartTimer = setTimeout(function () {
              availReady = true;
              pumpAvailability();
          }, AVAIL_START_DELAY);
      }
      pumpAvailability();
  }
  function prioritizeAvailability(card) {
      var m = card.__ptMovie;
      if (!m)
          return;
      var key = availKey(m);
      if (availQueue.indexOf(key) > 0)
          enqueueAvailability(m, 'front');
  }
  function refreshAvailability(card) {
      var m = card.__ptMovie;
      if (!m || !m.title || !m.year)
          return;
      var en = knownEnglish(m);
      var first = checkFor(m, adultMode && en || m.title);
      if ((!adultMode || en !== undefined) && first && fresh(first)) {
          if (first.n || en === '')
              return;
          var second = en && checkFor(m, adultMode ? m.title : en);
          if (second && fresh(second))
              return;
      }
      availReady = true;
      enqueueAvailability(m, 'front');
  }
  function takeAvailKey(userOnly) {
      for (var i = 0; i < availQueue.length; i++) {
          var job = availJobs[availQueue[i]];
          if (!userOnly || (job && job.user))
              return availQueue.splice(i, 1)[0];
      }
      return null;
  }
  function hasAvailWork(user) {
      for (var i = 0; i < availQueue.length; i++) {
          var job = availJobs[availQueue[i]];
          if (!!(job && job.user) === user)
              return true;
      }
      return false;
  }
  function pumpAvailability() {
      if (!availReady)
          return;
      if (!availWaitingUser && hasAvailWork(true)) {
          availWaitingUser = true;
          scrapeAcquire(function (done) {
              availWaitingUser = false;
              startAvailability(takeAvailKey(true) || takeAvailKey(false), done);
          }, 'user');
      }
      if (!availWaitingBg && hasAvailWork(false)) {
          availWaitingBg = true;
          scrapeAcquire(function (done) {
              availWaitingBg = false;
              startAvailability(takeAvailKey(false), done);
          }, 'bg');
      }
  }
  function startAvailability(key, done) {
      if (!key || !availJobs[key]) {
          done(0);
          pumpAvailability();
          return;
      }
      runAvailability(key, done);
      pumpAvailability();
  }
  function continueSearch(key, job, query, delay) {
      if (delay === void 0) { delay = 0; }
      job.query = query;
      var enqueue = function () {
          if (availJobs[key] !== job || job.cancelled || availQueue.indexOf(key) !== -1)
              return;
          if (job.user)
              availQueue.unshift(key);
          else
              availQueue.push(key);
          if (delay)
              pumpAvailability();
      };
      if (delay)
          setTimeout(enqueue, delay);
      else
          enqueue();
  }
  function finishCheck(key, job, result) {
      delete availJobs[key];
      storeCheck(job.movie, result, job.missed);
      applyAvailabilityToAll(job.movie, result);
  }
  function checkResults(key, job, query, items) {
      if (job.cancelled) {
          delete availJobs[key];
          return;
      }
      var m = job.movie;
      var result = summarize(m, items, query);
      if (result.n)
          return finishCheck(key, job, result);
      if (!items.length && !job.rechecking)
          job.empty.push(query);
      function complete() {
          var empty = job.empty.shift();
          if (empty) {
              var delay = job.rechecking ? 0 : AVAIL_ZERO_RECHECK;
              job.rechecking = true;
              if (empty !== query)
                  job.missed = query;
              continueSearch(key, job, empty, delay);
          }
          else
              finishCheck(key, job, result);
      }
      if (job.missed || job.rechecking)
          return complete();
      return resolveEnglish(m).then(function (en) {
          if (job.cancelled) {
              delete availJobs[key];
              return;
          }
          if (!en)
              return complete();
          var other = query === en ? m.title : en;
          job.missed = query;
          var prior = checkFor(m, other);
          if ((prior === null || prior === void 0 ? void 0 : prior.n) && fresh(prior)) {
              return finishCheck(key, job, Object.assign({}, prior, { query: other, other: undefined }));
          }
          continueSearch(key, job, other);
      });
  }
  function firstQuery(job) {
      if (job.query)
          return Promise.resolve(job.query);
      var movie = job.movie;
      var cs = checkFor(movie, movie.title);
      if (!job.adult && (!cs || cs.n || !fresh(cs)))
          return Promise.resolve(movie.title);
      return resolveEnglish(movie).then(function (en) {
          if (!en)
              return movie.title;
          var first = job.adult ? en : movie.title;
          var prior = checkFor(movie, first);
          if (!prior || prior.n || !fresh(prior))
              return first;
          job.missed = first;
          return job.adult ? movie.title : en;
      }, function () { return movie.title; });
  }
  function runAvailability(key, done) {
      var job = availJobs[key];
      var status = 200;
      setAvailRunning(key, true);
      firstQuery(job).then(function (query) {
          if (job.cancelled) {
              delete availJobs[key];
              return;
          }
          job.query = query;
          scrapeLog('hledání', query, job.user ? '(fokus)' : '');
          return fetchSearchResults(query).then(function (items) { return checkResults(key, job, query, items); });
      })
          .catch(function (err) {
          status = err && err.blocked ? 429 : 0;
          if (job.cancelled) {
              delete availJobs[key];
              return;
          }
          if (err && err.blocked) {
              job.blocks = (job.blocks || 0) + 1;
              if (job.blocks > AVAIL_MAX_BLOCKS) {
                  delete availJobs[key];
              }
              else if (err.status === 429) {
                  availQueue.unshift(key);
              }
              else {
                  availQueue.push(key);
              }
              return;
          }
          job.retries = (job.retries || 0) + 1;
          if (job.retries > AVAIL_MAX_RETRIES) {
              delete availJobs[key];
              return;
          }
          setTimeout(function () {
              if (availJobs[key] === job && availQueue.indexOf(key) === -1) {
                  availQueue.push(key);
                  pumpAvailability();
              }
          }, AVAIL_RETRY_DELAY);
      })
          .then(function () {
          setAvailRunning(key, false);
          done(status);
          pumpAvailability();
      });
  }
  var TRENDING_KEY = 'tizenprehrajto.trending';
  var TRENDING_TTL = 12 * 60 * 60 * 1000;
  var TRENDING_PAGES = 5;
  var trendingIds = null;
  function loadTrendingCache() {
      if (trendingIds)
          return trendingIds;
      try {
          var c = JSON.parse(localStorage.getItem(TRENDING_KEY) || 'null');
          if (c && c.ids)
              trendingIds = c;
      }
      catch (e) { }
      return trendingIds;
  }
  function isTrending(id) {
      var c = loadTrendingCache();
      return !!(c && id && c.ids.indexOf(id) !== -1);
  }
  function loadTrending() {
      var c = loadTrendingCache();
      if ((c && Date.now() - c.t < TRENDING_TTL) || !getTmdbKey())
          return;
      var ids = [];
      var done = 0;
      var cfg = { path: '/trending/movie/week', params: '' };
      for (var p = 1; p <= TRENDING_PAGES; p++) {
          tmdbFetch(cfg, p).then(function (data) {
              var r = data.results || [];
              for (var i = 0; i < r.length; i++)
                  ids.push(r[i].id);
          }).catch(function () { }).then(function () {
              if (++done < TRENDING_PAGES || !ids.length)
                  return;
              trendingIds = { ids: ids, t: Date.now() };
              try {
                  localStorage.setItem(TRENDING_KEY, JSON.stringify(trendingIds));
              }
              catch (e) { }
              var cards = allRecoCards();
              for (var k = 0; k < cards.length; k++) {
                  var m = cards[k].__ptMovie;
                  var e = m && !m.series && availCacheGet(m);
                  if (e)
                      applyAvailability(cards[k], e);
              }
          });
      }
  }

  function watchedFilms(history) {
      var films = [];
      var _loop_1 = function (item) {
          if (item.series || !item.title || isSeriesEpisode(item.title))
              return "continue";
          var _a = videoTitleQuery(item.title), title = _a.title, year = _a.year;
          if (!title && !item.tmdbId)
              return "continue";
          if (films.some(function (f) { return item.tmdbId && f.id ? item.tmdbId === f.id : title && title === f.title && year === f.year; }))
              return "continue";
          films.push({ id: item.tmdbId, title: title, year: year });
      };
      for (var _i = 0, history_1 = history; _i < history_1.length; _i++) {
          var item = history_1[_i];
          _loop_1(item);
      }
      return films;
  }
  var familyGenres = [10751, 16, 14, 878, 12];
  function watched(movie, history) {
      var _a;
      var year = (_a = movie.release_date) === null || _a === void 0 ? void 0 : _a.slice(0, 4);
      var title = titleKey(movie.title || '');
      var orig = titleKey(movie.original_title || '');
      return history.some(function (f) {
          if (f.id)
              return movie.id === f.id;
          if (f.year && year && f.year !== year)
              return false;
          var key = titleKey(f.title);
          return key && (key === title || key === orig);
      });
  }
  function mixSuggestions(related, history, adult, discover) {
      if (discover === void 0) { discover = []; }
      var today = new Date().toISOString().slice(0, 10);
      var seen = {};
      var out = [];
      var lists = related.concat([discover]);
      var offsets = lists.map(function () { return 0; });
      var progress = true;
      while (progress && out.length < 20) {
          progress = false;
          for (var i = 0; i < lists.length && out.length < 20; i++) {
              var list = lists[i];
              while (offsets[i] < list.length) {
                  var m = list[offsets[i]++];
                  if (seen[m.id] || !m.poster_path || !m.title || m.adult || !m.release_date || m.release_date > today)
                      continue;
                  var genres = m.genre_ids || [];
                  if (!adult && (genres.indexOf(27) >= 0 || (i < related.length && !genres.some(function (g) { return familyGenres.indexOf(g) >= 0; }))))
                      continue;
                  if (watched(m, history))
                      continue;
                  seen[m.id] = true;
                  var id = m.id, title = m.title, original_title = m.original_title, original_language = m.original_language, poster_path = m.poster_path, backdrop_path = m.backdrop_path, release_date = m.release_date, vote_average = m.vote_average;
                  out.push({ id: id, title: title, original_title: original_title, original_language: original_language, poster_path: poster_path, backdrop_path: backdrop_path, release_date: release_date, vote_average: vote_average });
                  progress = true;
                  break;
              }
          }
      }
      return out;
  }

  var FAV_CACHE_KEY = 'tizenprehrajto.favTitles';
  var FAV_TIME_KEY = 'tizenprehrajto.favTitlesAt';
  var FAV_HREF_KEY = 'tizenprehrajto.favHrefs';
  var FAV_TTL = 6 * 60 * 60 * 1000;
  var FAV_MAX_PAGES = 15;
  var favTitles = null;
  var favHrefs = null;
  var favLoading = false;
  function favLoadCache() {
      if (favTitles)
          return favTitles;
      try {
          favTitles = JSON.parse(localStorage.getItem(FAV_CACHE_KEY) || 'null') || null;
      }
      catch (e) {
          favTitles = null;
      }
      return favTitles;
  }
  function favoriteTitles() {
      return favLoadCache() || [];
  }
  function favHrefsLoad() {
      if (favHrefs)
          return favHrefs;
      try {
          favHrefs = JSON.parse(localStorage.getItem(FAV_HREF_KEY) || 'null') || null;
      }
      catch (e) {
          favHrefs = null;
      }
      if (favHrefs) {
          for (var i = 0; i < favHrefs.length; i++)
              favHrefs[i] = normHref(favHrefs[i]);
      }
      return favHrefs;
  }
  function normHref(href) {
      return String(href || '').replace(/^[a-z]+:\/\/[^\/]+/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  }
  function isFavoriteHref(href) {
      var list = favHrefsLoad();
      return !!list && !!href && list.indexOf(normHref(href)) !== -1;
  }
  function saveFavCache() {
      try {
          localStorage.setItem(FAV_CACHE_KEY, JSON.stringify(favTitles || []));
          localStorage.setItem(FAV_HREF_KEY, JSON.stringify(favHrefs || []));
      }
      catch (e) { }
  }
  function noteFavoriteToggle(link, liked) {
      if (!link || !link.getAttribute)
          return;
      var href = normHref(link.getAttribute('href'));
      if (!href)
          return;
      var wrap = (link.closest && link.closest('.video-wrapper')) || link;
      var item = parseSearchResults(wrap.outerHTML)[0];
      var title = item && item.title ? normTitle(item.title) : '';
      favLoadCache();
      favHrefsLoad();
      if (!favTitles)
          favTitles = [];
      if (!favHrefs)
          favHrefs = [];
      var hi = favHrefs.indexOf(href);
      var ti = title ? favTitles.indexOf(title) : -1;
      if (liked) {
          if (hi === -1)
              favHrefs.push(href);
          if (title && ti === -1)
              favTitles.push(title);
      }
      else {
          if (hi !== -1)
              favHrefs.splice(hi, 1);
          if (ti !== -1)
              favTitles.splice(ti, 1);
      }
      saveFavCache();
      scrapeLog('oblíbené ' + (liked ? '+' : '−') + ' ' + href);
  }
  function isFavoriteMovie(m) {
      var list = favLoadCache();
      if (!list || !list.length || !m)
          return false;
      var names = [normTitle(m.title), normTitle(m.orig)].filter(function (name) { return name.trim(); });
      return list.some(function (title) { return names.some(function (name) { return title.indexOf(name) !== -1; }) && !!matchTitle(title, m, true); });
  }
  function markFavoriteCard(card) {
      if (!card.__ptMovie || card.__ptMovie.series)
          return;
      card.classList.toggle('pt-reco-card--fav', isFavoriteMovie(card.__ptMovie));
  }
  function markAllFavoriteCards() {
      var cards = allRecoCards();
      for (var i = 0; i < cards.length; i++)
          markFavoriteCard(cards[i]);
  }
  function favPageLinks(html) {
      var out = [];
      var re = /class="[^"]*\bpagination\b[^"]*"/g;
      var m;
      while ((m = re.exec(html))) {
          var end = html.indexOf('</ul>', m.index);
          var nav = html.indexOf('</nav>', m.index);
          if (end === -1 || (nav !== -1 && nav < end))
              end = nav;
          var block = html.slice(m.index, end === -1 ? m.index + 5000 : end);
          var hre = /href="([^"#]+)"/g;
          var h = void 0;
          while ((h = hre.exec(block))) {
              var href = decodeEntities(h[1]);
              if (href.indexOf('/oblibena-videa') !== -1 && out.indexOf(href) === -1)
                  out.push(href);
          }
      }
      return out;
  }
  function loadFavorites() {
      if (favLoading)
          return;
      var at = 0;
      try {
          at = parseInt(localStorage.getItem(FAV_TIME_KEY) || '0', 10) || 0;
      }
      catch (e) { }
      if (favLoadCache() && favHrefsLoad() && Date.now() - at < FAV_TTL)
          return;
      favLoading = true;
      var queue = ['/oblibena-videa/'];
      var seen = {};
      var titles = [];
      var hrefs = [];
      function collect(items) {
          for (var ci = 0; ci < items.length; ci++) {
              titles.push(normTitle(items[ci].title));
              var h = normHref(items[ci].href);
              if (h && hrefs.indexOf(h) === -1)
                  hrefs.push(h);
          }
      }
      var fetched = 0;
      if (location.pathname.indexOf('/oblibena-videa') === 0 && !location.search) {
          var own = document.documentElement.outerHTML;
          collect(parseSearchResults(own));
          seen['/oblibena-videa/'] = true;
          queue = favPageLinks(own);
      }
      function next() {
          var url = null;
          while (queue.length && !url) {
              var u = queue.shift();
              if (u && !seen[u])
                  url = u;
          }
          if (!url || fetched >= FAV_MAX_PAGES) {
              favLoading = false;
              favTitles = titles;
              favHrefs = hrefs;
              saveFavCache();
              try {
                  localStorage.setItem(FAV_TIME_KEY, String(Date.now()));
              }
              catch (e) { }
              markAllFavoriteCards();
              return;
          }
          seen[url] = true;
          scrapeAcquire(function (done) {
              fetched++;
              fetch(url, { credentials: 'same-origin' })
                  .then(function (res) {
                  if (res.status === 429) {
                      var tooMany = new Error('fav 429');
                      tooMany.blocked = true;
                      throw tooMany;
                  }
                  if (!res.ok || (res.url && res.url.indexOf('/oblibena-videa') === -1))
                      throw new Error('fav');
                  return res.text();
              })
                  .then(function (html) {
                  done(200);
                  collect(parseSearchResults(html));
                  var links = favPageLinks(html);
                  for (var j = 0; j < links.length; j++) {
                      if (!seen[links[j]])
                          queue.push(links[j]);
                  }
                  next();
              })
                  .catch(function (err) {
                  done(err && err.blocked ? 429 : 0);
                  if (err && err.blocked) {
                      fetched--;
                      delete seen[url];
                      queue.unshift(url);
                      next();
                      return;
                  }
                  if (fetched === 1) {
                      favLoading = false;
                      return;
                  }
                  next();
              });
          }, 'idle');
      }
      next();
  }

  var ids = persistentMap('tizenprehrajto.movieIds', 60);
  function resolveId(film) {
      if (film.id)
          return Promise.resolve(film.id);
      var key = (film.year || '') + '|' + film.title;
      var cached = ids.get(key);
      if (cached && Date.now() - cached.t < 7 * 86400000)
          return Promise.resolve(cached.id);
      return searchTmdb('movie', film.title, film.year).then(function (data) {
          var _a;
          var m = pickTitleMatch(data.results || [], film.title, film.year);
          var id = m && (!film.year || ((_a = m.release_date) === null || _a === void 0 ? void 0 : _a.slice(0, 4)) === film.year) ? m.id : 0;
          ids.set(key, { id: id, t: Date.now() });
          return id;
      });
  }
  function relatedFilms(history) {
      var seeds = history.slice(0, 2);
      var _loop_1 = function (title) {
          var film = watchedFilms([{ title: title }])[0];
          if (film && !history.some(function (w) { return w.title === film.title && (!film.year || !w.year || film.year === w.year); })) {
              seeds.push(film);
              return "break";
          }
      };
      for (var _i = 0, _a = favoriteTitles().slice(0, 20); _i < _a.length; _i++) {
          var title = _a[_i];
          var state_1 = _loop_1(title);
          if (state_1 === "break")
              break;
      }
      if (!seeds.length)
          return Promise.resolve([]);
      var lists = seeds.map(function () { return []; });
      var requested = {};
      return new Promise(function (resolve) {
          var done = false;
          var finish = function () {
              done = true;
              clearTimeout(timer);
              resolve(lists);
          };
          var timer = setTimeout(finish, 1800);
          Promise.all(seeds.map(function (film, i) { return resolveId(film).then(function (id) {
              if (done || !id)
                  return;
              film.id = id;
              if (requested[id])
                  return;
              requested[id] = true;
              return tmdbFetch({ path: '/movie/' + id + '/recommendations', params: '' }, 1)
                  .then(function (data) { if (!done)
                  lists[i] = data.results || []; });
          }).catch(function () { }); })).then(finish);
      });
  }
  function personalPage(selection, config, page, first, adult) {
      if (first && selection.firstPage)
          return Promise.resolve(selection.firstPage);
      var related = first ? relatedFilms(selection.watched) : Promise.resolve([]);
      var discovery = tmdbFetch(config, page).catch(function () { return null; });
      return Promise.all([related, discovery]).then(function (_a) {
          var lists = _a[0], data = _a[1];
          var results = mixSuggestions(lists, selection.watched, adult, data === null || data === void 0 ? void 0 : data.results);
          if (!data && !results.length)
              throw new Error('Doporučení nejsou dostupná');
          var result = { results: results, total_pages: (data === null || data === void 0 ? void 0 : data.total_pages) || page };
          if (first && results.length && page <= result.total_pages)
              selection.firstPage = result;
          return result;
      });
  }

  var images = 'https://image.tmdb.org/t/p/';
  function toPoster(movie, wide, series) {
      if (series === void 0) { series = false; }
      return {
          id: movie.id,
          series: series,
          title: movie.title || movie.name || '',
          orig: movie.original_title || movie.original_name || '',
          year: (movie.release_date || movie.first_air_date || '').slice(0, 4),
          language: movie.original_language,
          vote: movie.vote_average || 0,
          cover: images + (wide ? 'w780' + movie.backdrop_path : 'w342' + movie.poster_path),
          backdrop: images + (movie.backdrop_path ? 'w1280' + movie.backdrop_path : 'w780' + movie.poster_path),
      };
  }
  function createCard() {
      var card = document.createElement('a');
      card.innerHTML = '<span class="pt-reco-poster"><img alt=""><span class="pt-reco-fav"></span>' +
          '<span class="pt-reco-meta"><span class="pt-reco-quality"></span><span class="pt-reco-rating"></span></span></span>' +
          '<span class="pt-reco-title"></span><span class="pt-reco-year"></span>';
      var heart = card.querySelector('.pt-reco-fav');
      heart.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">' +
          '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09' +
          'C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      return card;
  }
  function bindCard(row, index, reusable) {
      var card = reusable || createCard();
      var movie = row.movies[index];
      if (reusable) {
          card.querySelector('.pt-reco-quality').textContent = '';
          var stale = card.querySelectorAll('.pt-reco-pills, .pt-reco-badge, .pt-reco-dot');
          for (var i = 0; i < stale.length; i++)
              stale[i].remove();
          card.querySelector('img').removeAttribute('src');
      }
      card.__ptMovie = movie;
      card.__ptState = row;
      card.__ptIdx = index;
      card.className = 'pt-reco-card' + (row.cfg.wide ? ' pt-reco-card--wide' : '');
      card.href = movie.series ? '#serial-' + movie.id : '/hledej/' + encodeURIComponent(movie.title);
      card.querySelector('.pt-reco-title').textContent = movie.title;
      card.querySelector('.pt-reco-year').textContent = movie.year;
      var rating = card.querySelector('.pt-reco-rating');
      rating.textContent = movie.vote ? '★ ' + movie.vote.toFixed(1) : '';
      register(card);
      if (!movie.series) {
          markFavoriteCard(card);
          bindAvailability(card);
      }
      return card;
  }

  var RELEASED = '&with_release_type=4%7C5&release_date.lte=@today';
  var NO_HORROR = '&without_genres=27';
  var FAMILY_GENRES = familyGenres.join('%7C');
  var NEW_RELEASES = { title: 'Nově ke zhlédnutí', path: '/discover/movie', params: '&with_release_type=4%7C5&release_date.gte=@today-120&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: true };
  var POPULAR = { title: 'Populární', path: '/discover/movie', params: '&with_release_type=4%7C5&primary_release_date.lte=@today-150&sort_by=popularity.desc&vote_count.gte=500', wide: true };
  var COMEDY = { title: 'Komedie', path: '/discover/movie', params: RELEASED + '&with_genres=35&sort_by=popularity.desc&vote_count.gte=100', shuffle: 10 };
  var TOP_RATED = { title: 'Vysoce hodnocené', path: '/discover/movie', params: '&primary_release_date.gte=1990-01-01&sort_by=vote_average.desc&vote_count.gte=3000', shuffle: 3, wide: true };
  var ACTION = { title: 'Akční', path: '/discover/movie', params: RELEASED + '&with_genres=28&sort_by=popularity.desc&vote_count.gte=100', shuffle: 10 };
  function personal(adult) {
      var filter = adult ? '' : NO_HORROR + '&with_genres=' + FAMILY_GENRES;
      return { title: 'Pro vás', personal: true, path: '/discover/movie', shuffle: 5,
          params: RELEASED + filter + '&sort_by=popularity.desc&vote_average.gte=6.5&vote_count.gte=300' };
  }
  var RECO_ROWS = [
      { title: 'Rodinné', path: '/discover/movie', params: RELEASED + '&with_genres=10751&sort_by=popularity.desc&vote_count.gte=100', shuffle: 5 },
      { title: 'Animované', path: '/discover/movie', params: RELEASED + '&with_genres=16&sort_by=popularity.desc&vote_count.gte=100', shuffle: 5 },
      NEW_RELEASES,
      personal(false),
      { title: 'Fantasy', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=14&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
      POPULAR,
      COMEDY,
      { title: 'Náhodný tip', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=' + FAMILY_GENRES + '&primary_release_date.gte=1990-01-01&sort_by=popularity.desc&vote_average.gte=7&vote_count.gte=500', shuffle: 40 },
      { title: 'Skryté klenoty', path: '/discover/movie', params: '&with_genres=' + FAMILY_GENRES + '&without_genres=27%2C53&primary_release_date.gte=2000-01-01&primary_release_date.lte=@today-365&sort_by=popularity.desc&vote_average.gte=7.2&vote_count.gte=300&vote_count.lte=3000', shuffle: 15 },
      { title: 'Rodinné komedie', path: '/discover/movie', params: RELEASED + '&with_genres=10751%2C35&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
      { title: 'Novinky pro celou rodinu', path: '/discover/movie', params: '&with_genres=10751%7C16&with_release_type=4%7C5&release_date.gte=@today-365&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: 'yellow' },
      { title: 'Rodinná klasika (1990–2010)', path: '/discover/movie', params: '&with_genres=10751&primary_release_date.gte=1990-01-01&primary_release_date.lte=2010-12-31&sort_by=popularity.desc&vote_count.gte=1000', shuffle: 10 },
      { title: 'České filmy a pohádky', path: '/discover/movie', params: '&with_original_language=cs&with_genres=10751%7C14%7C16%7C35&sort_by=popularity.desc&vote_count.gte=20', shuffle: 3 },
      TOP_RATED,
      { title: 'Sci-Fi', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=878&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
      ACTION,
  ];
  function genre(title, id) {
      return { title: title, path: '/discover/movie', params: RELEASED + '&with_genres=' + id + '&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 };
  }
  var ADULT_ROWS = [
      genre('Thrillery', 53),
      genre('Sci-Fi', 878),
      NEW_RELEASES,
      personal(true),
      genre('Krimi', 80),
      POPULAR,
      COMEDY,
      genre('Horory', 27),
      { title: 'Skryté klenoty', path: '/discover/movie', params: '&primary_release_date.gte=2000-01-01&primary_release_date.lte=@today-365&sort_by=popularity.desc&vote_average.gte=7.2&vote_count.gte=300&vote_count.lte=3000', shuffle: 15 },
      genre('Mysteriózní', 9648),
      { title: 'Nové thrillery', path: '/discover/movie', params: '&with_genres=53&with_release_type=4%7C5&release_date.gte=@today-365&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: 'yellow' },
      { title: 'Filmová klasika (1990–2010)', path: '/discover/movie', params: '&primary_release_date.gte=1990-01-01&primary_release_date.lte=2010-12-31&sort_by=popularity.desc&vote_count.gte=1000', shuffle: 10 },
      { title: 'České filmy', path: '/discover/movie', params: '&with_original_language=cs&sort_by=popularity.desc&vote_count.gte=20', shuffle: 3 },
      TOP_RATED,
      genre('Fantasy', 14),
      ACTION,
  ];
  var RECO_GROUP_SIZE = 8;
  var RECO_SEASONAL = [
      {
          from: [11, 15], to: [12, 31], replace: 0,
          restyle: [{ index: 2, boxed: 'gray' }],
          adultParams: RELEASED + '&with_keywords=207317&sort_by=popularity.desc&vote_count.gte=100',
          row: { title: 'Vánoční', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_keywords=207317&with_genres=10751%7C35%7C16%7C14&sort_by=popularity.desc&vote_count.gte=100', shuffle: 3, theme: 'xmas', snow: true },
      },
  ];
  function recoNow() {
      return typeof window.__PT_NOW__ === 'number' ? new Date(window.__PT_NOW__) : new Date();
  }
  function activeRecoRows(d, adult) {
      if (d === void 0) { d = recoNow(); }
      if (adult === void 0) { adult = false; }
      var rows = (adult ? ADULT_ROWS : RECO_ROWS).slice();
      var md = (d.getMonth() + 1) * 100 + d.getDate();
      for (var i = 0; i < RECO_SEASONAL.length; i++) {
          var s = RECO_SEASONAL[i];
          if (md < s.from[0] * 100 + s.from[1] || md > s.to[0] * 100 + s.to[1])
              continue;
          rows[s.replace] = adult ? Object.assign({}, s.row, { params: s.adultParams }) : s.row;
          for (var j = 0; s.restyle && j < s.restyle.length; j++) {
              var src = rows[s.restyle[j].index];
              var copy = Object.assign({}, src);
              copy.boxed = s.restyle[j].boxed;
              rows[s.restyle[j].index] = copy;
          }
      }
      return rows;
  }
  function seriesRows(adult, query, recent) {
      if (query)
          return [{ title: 'Seriály pro „' + query + '“', path: '/search/tv', params: '&query=' + encodeURIComponent(query) }];
      function discover(title, filter, sort) {
          if (sort === void 0) { sort = 'vote_count.desc'; }
          return { title: title, path: '/discover/tv', params: '&sort_by=' + sort + filter +
                  (filter.indexOf('first_air_date.lte=') < 0 ? '&first_air_date.lte=@today' : '') + (adult ? '' : '&without_genres=80') };
      }
      var genre = function (title, id) { return discover(title, '&with_genres=' + id); };
      var comedy = genre('Komedie', 35);
      comedy.priorityIds = [456, 1418, 2190, 1668, 1100, 2316, 48891];
      var czech = discover('České seriály', '&with_original_language=cs');
      czech.priorityIds = [19384, 85328, 17784, 5464, 5322, 74401];
      var animated = genre('Animované', 16);
      animated.priorityIds = [1434, 246, 94605, 60625, 91363, 37854];
      var newShows = discover('Nové seriály', '&first_air_date.gte=@today-180&vote_count.gte=10');
      var popular = discover('Populární', '&vote_count.gte=1500', 'popularity.desc');
      var family = genre('Rodinné', 10751);
      var drama = genre('Drama', 18);
      var profile = adult ? genre('Krimi', 80) : genre('Pro děti', 10762);
      var fantasy = genre('Sci-fi a fantasy', 10765);
      var history = { title: 'Naposledy sledované seriály', recent: recent, path: '', params: '' };
      var hidden = discover('Skryté klenoty', '&vote_average.gte=7.7&vote_count.gte=200&vote_count.lte=1000');
      var rows = recent.length
          ? [history, comedy, newShows, czech, profile, popular, animated, fantasy]
          : [comedy, czech, newShows, profile, animated, popular, fantasy, hidden];
      newShows.boxed = true;
      popular.wide = true;
      var classic = discover('Seriálová klasika', '&first_air_date.lte=2005-12-31');
      classic.boxed = 'yellow';
      var best = discover('Vysoce hodnocené', '&vote_count.gte=2000', 'vote_average.desc');
      best.wide = true;
      rows.push(discover('Minisérie na víkend', '&with_type=2'), adult ? drama : family, classic, genre('Akční a dobrodružné', 10759), genre('Mysteriózní', 9648), best, genre('Dokumentární', 99), adult ? family : drama);
      return rows;
  }

  var sledArt = "\n<svg viewBox=\"0 0 52 18\" width=\"52\" height=\"18\" stroke=\"#000\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\">\n  <path d=\"M8 14L10 6H14L12 14ZM22 15L23 6H27L26 15ZM37 14L36 6H40L41 14Z\" fill=\"#a8743a\"/>\n  <path d=\"M3 3Q22 4.1 42 2.5L42 6Q23 7.5 3 6Z\" fill=\"#d0a264\"/>\n  <path d=\"M3 13Q23 14.4 40 12.8Q47 11.6 47 5Q47 3 50 4Q51 14 41 16Q21 17.5 3 16Z\" fill=\"#bd8e52\"/>\n  <path d=\"M41 3Q44 8 49 4\" fill=\"none\"/>\n</svg>";
  var ballArt = "\n<div class=\"pt-xmas-roll\">\n  <svg viewBox=\"0 0 100 100\" width=\"32\" height=\"32\">\n    <circle cx=\"50\" cy=\"50\" r=\"46.5\" fill=\"#bb4f00\"/>\n    <path d=\"M78 13A46.5 46.5 0 0 1 11 75A42.8 42.8 0 0 0 78 13\" fill=\"#aa4700\"/>\n    <path d=\"M16 45A34.4 34.4 0 0 1 37.3 18\" fill=\"none\" stroke=\"#d0661a\" stroke-width=\"6\" stroke-linecap=\"round\"/>\n    <circle cx=\"50\" cy=\"50\" r=\"46.5\" stroke=\"#000\" stroke-width=\"7\" fill=\"none\"/>\n  </svg>\n</div>\n<div class=\"pt-xmas-gaze\"><div class=\"pt-xmas-ball-eyes\">\n  <svg width=\"12\" height=\"10\"><ellipse cx=\"2.5\" cy=\"5\" rx=\"1.55\" ry=\"4.1\"/><ellipse cx=\"9.5\" cy=\"5\" rx=\"1.55\" ry=\"4.1\"/></svg>\n</div></div>";
  var penguinArt = "\n<div class=\"pt-xmas-waddle\"><div class=\"pt-xmas-turn\">\n  <svg viewBox=\"0 0 140 124\" width=\"42\" height=\"37.2\" stroke=\"#000\" stroke-width=\"4.6\" stroke-linejoin=\"round\">\n    <g fill=\"#f7a41d\">\n      <ellipse cx=\"43\" cy=\"113\" rx=\"17\" ry=\"8\" transform=\"rotate(-7 43 113)\"/>\n      <ellipse cx=\"95\" cy=\"113\" rx=\"17\" ry=\"8\" transform=\"rotate(6 95 113)\"/>\n    </g>\n    <g fill=\"#262a33\">\n      <path d=\"M34 28Q5 36 4 72Q4 94 24 82L42 59Z\"/>\n      <path d=\"M106 27Q133 37 136 70Q136 94 116 81L98 59Z\"/>\n      <path d=\"M70 4Q100 6 115 34Q129 58 116 87Q102 117 70 117Q37 117 24 89Q10 59 25 32Q41 6 70 4Z\"/>\n    </g>\n    <path d=\"M30 37Q37 21 55 15\" stroke=\"#454b59\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/>\n    <g stroke=\"none\">\n      <path fill=\"#fff\" d=\"M65 113C38 113 25 89 28 63C30 36 39 21 50 21Q60 21 65 31Q71 19 82 21C94 22 101 37 103 61C104 89 93 113 65 113Z\"/>\n      <path fill=\"#dfe6ee\" d=\"M94 30Q103 45 103 65Q104 112 65 113Q52 113 43 106Q77 119 92 84Q103 59 94 30\"/>\n    </g>\n    <path d=\"M50 58Q62 54 74 59L60 73Z\" fill=\"#f7a41d\"/>\n    <path d=\"M55 61L67 63L60 69Z\" stroke=\"none\" fill=\"#e2850f\"/>\n  </svg>\n  <div class=\"pt-xmas-penguin-eyes\">\n    <svg width=\"12\" height=\"7\"><ellipse cx=\"2.1\" cy=\"3.5\" rx=\"1.7\" ry=\"2.8\"/><ellipse cx=\"9.7\" cy=\"3.5\" rx=\"1.7\" ry=\"2.8\"/></svg>\n  </div>\n</div></div>";
  function sprig(x, y, color) {
      return "<g transform=\"translate(".concat(x, " ").concat(y, ")\">\n    <path d=\"M0 10V-9M0 4L-6 0M0 0L6 -5M0 -4L-5 -8M0 6L5 2\" fill=\"none\" stroke=\"").concat(color, "\" stroke-width=\"2.4\"/>\n    <circle cy=\"-10\" r=\"1.9\" fill=\"#cf3039\" stroke=\"none\"/>\n  </g>");
  }
  var snowmanArt = "\n<svg viewBox=\"0 0 242 322\" width=\"54\" height=\"72\" stroke=\"#000\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M89 158L50 144L43 127L37 127L41 143L28 140L15 127L10 129L18 140L4 139L5 145L28 148L58 159L89 168Z\n    M160 155L208 135L224 125L231 115L236 118L229 130L219 138L230 146L225 151L210 142L162 165Z\" fill=\"#7a4f2b\"/>\n  <path d=\"M121 186C157 185 183 211 184 249Q186 277 166 296Q144 316 120 316Q97 314 75 295Q52 276 54 249C54 214 82 186 121 186Z\" fill=\"#fff\"/>\n  <path d=\"M158 202Q195 229 175 277Q157 308 120 313Q88 308 69 286Q112 315 151 281Q182 247 158 202\" stroke=\"none\" fill=\"#d5e4ef\"/>\n  <path d=\"M120 116Q162 116 169 152Q174 186 146 204Q120 219 96 203Q72 188 78 152Q84 118 120 116Z\" fill=\"#fff\"/>\n  <path d=\"M152 132Q171 148 165 174Q154 215 111 207L99 201Q137 204 151 173Q159 150 152 132\" fill=\"#d5e4ef\" stroke=\"none\"/>\n  <path d=\"M110 140L116 140L119 145L115 149H110L108 145ZM108 159L114 160L116 165L112 169L106 168L105 164ZM110 181L116 180L118 185L115 189H110L108 185Z\" fill=\"#22252b\" stroke=\"none\"/>\n  <path d=\"M118 59C139 59 153 75 152 96Q151 125 124 131Q102 135 88 117Q76 101 88 79Q98 60 118 59Z\" fill=\"#fff\"/>\n  <path d=\"M145 79Q158 117 122 129Q105 131 93 117Q114 128 134 111Q147 99 145 79\" fill=\"#d5e4ef\" stroke=\"none\"/>\n  <ellipse cx=\"103\" cy=\"84\" rx=\"3.5\" ry=\"8.6\" stroke=\"none\"/><ellipse cx=\"120\" cy=\"84\" rx=\"3.5\" ry=\"8.6\" stroke=\"none\"/>\n  <path fill=\"#f2861c\" d=\"M52 110L103 94L108 95L111 108L105 111L53 113Z\"/>\n  <path d=\"M70 106L104 103L108 107L103 109L59 111Z\" fill=\"#cf6a0f\" stroke=\"none\"/>\n  <path d=\"M83 102L82 106M94 99L93 103\" fill=\"none\" stroke-width=\"1.6\" stroke=\"#7d400b\"/>\n  <g transform=\"rotate(7 119 63)\">\n    <path d=\"M106 32Q100 27 104 21Q102 15 108 14Q110 8 116 10Q120 6 124 11Q130 8 131 15Q138 17 134 24Q137 29 131 33Z\" fill=\"#c2252f\"/>\n    <path d=\"M89 61Q86 26 118 26Q151 25 150 62Z\" fill=\"#1f5b3d\"/>\n    <path d=\"M136 33Q148 40 147 60H137Q141 45 136 33\" fill=\"#17462f\" stroke=\"none\"/>\n    ".concat(sprig(102, 47, '#f3ecd2')).concat(sprig(118, 43, '#e3c56d')).concat(sprig(135, 47, '#e3c56d'), "\n    <path d=\"M87 57Q88 55 92 55L147 56Q154 57 152 65Q152 73 145 72L91 71Q84 70 87 57Z\" fill=\"#d8b45c\"/>\n    <path d=\"M140 58L148 59Q152 65 147 70H139Z\" fill=\"#b99443\" stroke=\"none\"/>\n    <path d=\"M97 60H110V68H97Z\" fill=\"#143a27\" stroke=\"none\"/>\n  </g>\n</svg>");
  function giftArt(blue) {
      var box = blue ? '#3d8fe0' : '#e2413a';
      var ribbon = blue ? '#f4c531' : '#f6e7a1';
      var width = blue ? 22 : 28;
      var height = blue ? 30 : 21;
      return "<svg width=\"".concat(blue ? 14 : 17, "\" height=\"").concat(blue ? 20 : 15, "\" viewBox=\"-16 -8 32 ").concat(height + 10, "\" stroke=\"#000\" stroke-width=\"2.2\" stroke-linejoin=\"round\">\n    <g transform=\"rotate(").concat(blue ? 2 : -2, ")\">\n      <path fill=\"").concat(box, "\" d=\"M").concat(-width / 2, " ").concat(height, "L").concat(1 - width / 2, " 0L").concat(width / 2, " 1L").concat(width / 2 - 0.5, " ").concat(height, "Z\"/>\n      <path fill=\"").concat(ribbon, "\" stroke=\"none\" d=\"M-2.5 1h5v").concat(height - 2, "h-5Z\"/>\n      <path fill=\"").concat(ribbon, "\" d=\"M0 0Q-10 -11 -8.5 -1ZM0 0Q10 -11 8.5 -1Z\"/>\n    </g>\n  </svg>");
  }
  var decorations = "\n  <path fill=\"none\" stroke-width=\"6\" d=\"M25 173Q76 187 124 163M38 135Q77 145 113 128M53 102Q77 111 103 96\"/>\n  <path fill=\"none\" stroke=\"#f6e7a1\" stroke-width=\"3\" d=\"M25 173Q76 187 124 163M38 135Q77 145 113 128M53 102Q77 111 103 96\"/>\n  <circle cx=\"33\" cy=\"187\" r=\"5\" fill=\"#e2413a\"/>\n  <circle cx=\"70\" cy=\"190\" r=\"5.5\" fill=\"#f4c531\"/>\n  <circle cx=\"120\" cy=\"179\" r=\"5\" fill=\"#3d8fe0\"/>\n  <circle cx=\"50\" cy=\"150\" r=\"5\" fill=\"#e2413a\"/>\n  <circle cx=\"95\" cy=\"150\" r=\"5\" fill=\"#f08a2c\"/>\n  <circle cx=\"67\" cy=\"116\" r=\"5\" fill=\"#e2413a\"/>\n  <circle cx=\"100\" cy=\"113\" r=\"4.5\" fill=\"#f4c531\"/>\n  <circle cx=\"72\" cy=\"82\" r=\"4.5\" fill=\"#3d8fe0\"/>\n  <circle cx=\"85\" cy=\"61\" r=\"4\" fill=\"#e2413a\"/>\n  <path fill=\"#ffd53d\" stroke-width=\"3\" d=\"M76 2Q73 8 71 14Q65 14 59 15Q63 21 67 26Q66 33 66 40Q72 37 78 32Q83 36 89 39Q89 32 88 26Q93 21 97 15Q90 14 84 14Q80 8 76 2Z\"/>\n  <path fill=\"#e9a41c\" stroke=\"none\" d=\"M68 37L78 30L86 34L85 24L94 17L86 26L87 36L78 30.5Z\"/>";
  function treeArt(width, height, decorated) {
      return "<svg viewBox=\"".concat(decorated ? '0 0 150 220' : '0 24 150 196', "\" width=\"").concat(width, "\" height=\"").concat(height, "\" stroke=\"#000\" stroke-width=\"2.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\">\n  <path fill=\"#6d4526\" d=\"M66 218L69 180H83L85 218Z\"/>\n  <path fill=\"#2f8a4c\" d=\"M70 128Q40 162 10 188Q20 200 28 199Q36 192 43 190Q53 198 61 197Q70 192 77 190Q87 198 95 197Q103 192 110 191Q120 198 128 197Q137 192 144 186Q110 159 84 128Z\"/>\n  <path fill=\"#236b3b\" stroke=\"none\" d=\"M13 188Q78 164 141 186L128 195L110 189L95 195L77 188L61 195L43 188L28 197Z\"/>\n  <path fill=\"#fff\" d=\"M48 149Q30 165 18 180Q25 184 35 174Q38 169 44 175Q46 161 51 164Q57 165 48 149ZM101 145Q112 154 118 164Q112 170 107 160Q104 165 100 158Q90 164 101 145ZM130 173Q137 177 140 183Q126 188 130 173Z\"/>\n  <path fill=\"#2f8a4c\" d=\"M65 95Q45 127 19 151Q29 159 36 159Q42 154 48 154Q55 163 62 162Q69 155 74 153Q82 159 89 159Q95 154 101 152Q108 162 115 161Q122 155 127 149Q101 124 83 95Z\"/>\n  <path fill=\"#236b3b\" stroke=\"none\" d=\"M22 151Q74 130 124 149L115 159L101 150L89 157L74 151L62 160L48 152L36 157Z\"/>\n  <path fill=\"#fff\" d=\"M47 118Q39 126 36 133Q44 142 47 129Q58 135 47 118ZM98 114Q113 129 122 144Q117 147 111 140Q105 145 102 133Q94 137 93 128Q92 124 98 114Z\"/>\n  <path fill=\"#2f8a4c\" d=\"M66 65Q55 95 34 117Q45 128 52 127Q58 121 64 119Q72 126 78 125Q85 120 90 119Q98 125 105 125Q112 120 117 115Q97 92 88 65Z\"/>\n  <path fill=\"#236b3b\" stroke=\"none\" d=\"M37 117Q75 97 114 115L105 123L90 117L78 123L64 117L52 125Z\"/>\n  <path fill=\"#fff\" d=\"M55 86Q44 100 37 113Q43 118 48 106Q55 113 56 98Q70 101 55 86ZM99 87Q104 94 106 101Q96 105 94 95Z\"/>\n  <path fill=\"#2f8a4c\" d=\"M76 29Q63 62 46 87Q56 97 60 96Q65 91 69 87Q74 97 78 96Q83 91 87 90Q92 97 96 96Q101 91 105 85Q91 59 79 29Z\"/>\n  <path fill=\"#236b3b\" stroke=\"none\" d=\"M49 87Q79 67 102 85L96 94L87 88L78 94L69 85L60 94Z\"/>\n  <path fill=\"#fff\" d=\"M61 59Q56 66 54 73Q71 74 61 59ZM89 48Q97 65 102 80Q95 79 94 70Q88 73 86 60Q77 59 89 48Z\"/>\n  ").concat(decorated ? decorations : '', "\n</svg>");
  }

  var XMAS_H = 104;
  var XMAS_SLED_FROM = 585;
  var XMAS_SLED_TO = 960;
  function xmasGround(x) {
      return 89 + 7 * Math.sin(x / 170 + 0.5) + 3 * Math.sin(x / 61) -
          31 * Math.exp(-Math.pow((x - 560) / 170, 2));
  }
  function xmasBackHill(x) {
      return 58 + 12 * Math.sin(x / 230 + 2) + 6 * Math.sin(x / 97 + 1);
  }
  function xmasHillPath(fn, w) {
      var d = 'M0 ' + XMAS_H;
      for (var x = 0; x <= w + 16; x += 16)
          d += 'L' + x + ' ' + fn(x).toFixed(1);
      return d + 'L' + (w + 16) + ' ' + XMAS_H + 'Z';
  }
  function svgWrap(viewBox, w, h, body) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" width="' + w + '" height="' + h + '">' + body + '</svg>';
  }
  function xmasSprite(cls, svg, x, w, h, sink, delay) {
      if (delay === void 0) { delay = 0; }
      var d = document.createElement('div');
      d.className = 'pt-xmas-sprite' + (cls ? ' ' + cls : '');
      d.style.left = Math.round(x - w / 2) + 'px';
      d.style.top = Math.round(xmasGround(x) - h + sink) + 'px';
      if (delay)
          d.style.animationDelay = '-' + delay + 's';
      d.innerHTML = svg;
      return d;
  }
  var RADIUS = 15;
  var TOW = 52;
  function slopeAt(x) {
      return Math.atan((xmasGround(x + 6) - xmasGround(x - 6)) / 12);
  }
  function seat(x) {
      var a = slopeAt(x);
      return { x: x - 4 * Math.cos(a) + 28 * Math.sin(a), y: xmasGround(x) - 28 * Math.cos(a) - 4 * Math.sin(a) };
  }
  function groundBall(x) {
      var a = slopeAt(x);
      return { x: x + RADIUS * Math.sin(a), y: xmasGround(x) - RADIUS * Math.cos(a) };
  }
  function move(x, y) {
      return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
  }
  function frame(time, transform) {
      return time.toFixed(3) + '%{transform:' + transform + '}';
  }
  function keyframes(name, frames) {
      return '@keyframes pt-xmas-' + name + '{' + frames + '}';
  }
  function xmasSledCss() {
      var top = XMAS_SLED_FROM;
      var bottom = XMAS_SLED_TO;
      var sled = '';
      var ball = '';
      var roll = '';
      var rope = '';
      function placeSled(time, x) {
          sled += frame(time, move(x, xmasGround(x)) + ' rotate(' + slopeAt(x).toFixed(4) + 'rad)');
      }
      function placeBall(time, center) {
          ball += frame(time, move(center.x, center.y));
      }
      function towLine(time, x, center) {
          var a = slopeAt(x);
          var dx = center.x - x;
          var dy = center.y - xmasGround(x);
          var left = -22 - dx * Math.cos(a) - dy * Math.sin(a);
          var up = -11 + dx * Math.sin(a) - dy * Math.cos(a);
          var length = Math.sqrt(left * left + up * up) - RADIUS + 2;
          var turn = Math.atan2(up, left).toFixed(4);
          rope += frame(time, 'rotate(' + turn + 'rad) scaleX(' + (length / 25).toFixed(3) + ')');
      }
      function jump(at, x, onto) {
          var deck = seat(x);
          var snow = groundBall(x - TOW);
          for (var i = 0; i <= 8; i++) {
              var t = onto ? i / 8 : 1 - i / 8;
              var center = {
                  x: snow.x + (deck.x - snow.x) * t,
                  y: snow.y + (deck.y - snow.y) * t - 44 * t * (1 - t),
              };
              placeBall(at + i / 2, center);
              towLine(at + i / 2, x, center);
          }
      }
      for (var i = 0; i <= 24; i++) {
          var t = i / 24;
          var x = top + (bottom - top) * t * t * (3 - 2 * t);
          placeSled(t * 14, x);
          placeBall(t * 14, seat(x));
      }
      var stowed = 'rotate(2.4rad) scaleX(0)';
      rope += frame(0, stowed) + frame(21, stowed);
      jump(22, bottom, false);
      var previous = groundBall(bottom - TOW);
      var angle = 0;
      for (var i = 0; i <= 24; i++) {
          var phase = i / 24;
          var time = 28 + 55 * phase;
          var t = phase - Math.sin(2 * Math.PI * phase) * 0.065;
          var x = bottom + (top - bottom) * t;
          var center = groundBall(x - TOW);
          var dx = center.x - previous.x;
          var dy = center.y - previous.y;
          angle -= Math.sqrt(dx * dx + dy * dy) / RADIUS;
          roll += frame(time, 'rotate(' + angle.toFixed(4) + 'rad)');
          placeSled(time, x);
          if (i < 24) {
              placeBall(time, center);
              towLine(time, x, center);
          }
          previous = center;
      }
      jump(83, top, true);
      rope += frame(88, stowed) + frame(100, stowed);
      placeSled(100, top);
      placeBall(100, seat(top));
      var turns = Math.round(angle / (2 * Math.PI));
      var resting = 'rotate(' + turns * 360 + 'deg)';
      roll += frame(87, resting) + frame(100, resting);
      return keyframes('sled', sled) + keyframes('ball', ball) + keyframes('roll', roll) + keyframes('rope', rope);
  }
  function penguinCss() {
      var path = '';
      for (var i = 0; i <= 16; i++) {
          var x = 209 + 14 * Math.min(i, 16 - i);
          path += frame(100 * i / 16, move(x, xmasGround(x) + 1));
      }
      return keyframes('penguin', path);
  }
  function buildXmasScene(decor, w) {
      decor.innerHTML = svgWrap('0 0 ' + w + ' ' + XMAS_H, w, XMAS_H, '<path d="' + xmasHillPath(xmasBackHill, w) + '" fill="#fff" opacity="0.35"/>' +
          '<path d="' + xmasHillPath(xmasGround, w) + '" fill="#fff"/>');
      var trees = [[92, 82], [158, 61], [372, 69], [1092, 88], [1156, 60], [1486, 74], [1700, 62], [1890, 76]];
      for (var i = 0; i < trees.length; i++) {
          var _a = trees[i], x = _a[0], height = _a[1];
          if (x > w)
              continue;
          var decorated = i === 3;
          var width = Math.round(height * 150 / (decorated ? 220 : 196));
          decor.appendChild(xmasSprite('pt-xmas-sway', treeArt(width, height, decorated), x, width, height, 3, i * 0.7 + 0.1));
      }
      decor.appendChild(xmasSprite('pt-xmas-gifts', giftArt(false), 1061, 17, 15, 2));
      decor.appendChild(xmasSprite('pt-xmas-gifts', giftArt(true), 1123, 14, 20, 2));
      decor.appendChild(xmasSprite('pt-xmas-snowman', snowmanArt, 1290, 54, 72, 2));
      var actors = document.createElement('div');
      actors.className = 'pt-xmas-actors';
      actors.innerHTML = '<div class="pt-xmas-penguin">' + penguinArt + '</div>' +
          '<div class="pt-xmas-sled"><div class="pt-xmas-rope"></div>' + sledArt + '</div>' +
          '<div class="pt-xmas-ball"><div class="pt-xmas-bounce">' + ballArt + '</div></div>';
      decor.appendChild(actors);
      return xmasSledCss() + penguinCss();
  }
  var RECO_SCENES = { xmas: buildXmasScene };

  var RECO_SNOW_COUNT = 40;
  function buildRecoSnow(el, w, h) {
      var rule = '';
      for (var i = 1; i <= RECO_SNOW_COUNT; i++) {
          var x = Math.round(Math.random() * w);
          var drift = Math.random() * 120;
          var yoyo = 0.3 + Math.random() * 0.5;
          var scale = (0.3 + Math.random() * 0.7).toFixed(2);
          var dur = (6 + Math.random() * 8).toFixed(1);
          var delay = (Math.random() * 14).toFixed(1);
          rule += '.pt-snow i:nth-child(' + i + '){opacity:' + (0.3 + Math.random() * 0.6).toFixed(2) +
              ';transform:translate(' + x + 'px,-12px) scale(' + scale + ');' +
              'animation:pt-snow-' + i + ' ' + dur + 's -' + delay + 's linear infinite}' +
              '@keyframes pt-snow-' + i + '{' + (yoyo * 100).toFixed(0) + '%{transform:translate(' +
              Math.round(x + drift) + 'px,' + Math.round(yoyo * h) + 'px) scale(' + scale + ')}' +
              'to{transform:translate(' + Math.round(x + drift / 2) + 'px,' + (h + 12) + 'px) scale(' + scale + ')}}';
          el.appendChild(document.createElement('i'));
      }
      return rule;
  }
  function setupThemeRow(rowEl, cfg) {
      if (!rowEl || !cfg.theme || rowEl.__ptTheme)
          return;
      var rect = rowEl.getBoundingClientRect();
      if (!rect.width || !rect.height)
          return;
      rowEl.__ptTheme = true;
      var left = Math.max(0, Math.round(rect.left + (window.pageXOffset || 0)));
      var w = Math.round(rect.width) + left;
      var css = '';
      var bleed = document.createElement('div');
      bleed.className = 'pt-reco-bleed';
      bleed.style.left = -left + 'px';
      if (RECO_SCENES[cfg.theme]) {
          var decor = document.createElement('div');
          decor.className = 'pt-reco-decor';
          css += RECO_SCENES[cfg.theme](decor, w);
          bleed.appendChild(decor);
      }
      rowEl.insertBefore(bleed, rowEl.firstChild);
      var snow = null;
      if (cfg.snow) {
          snow = document.createElement('div');
          snow.className = 'pt-snow';
          snow.style.left = -left + 'px';
          css += buildRecoSnow(snow, w, Math.round(rect.height));
          rowEl.appendChild(snow);
      }
      if (css) {
          var style = document.createElement('style');
          style.id = 'pt-theme-css';
          style.textContent = css;
          document.head.appendChild(style);
      }
      if (snow) {
          void snow.offsetWidth;
          snow.className = 'pt-snow pt-snow--on';
      }
  }

  var SIDE = 16;
  var SLACK = 6;
  function recoWindow(row, center) {
      var n = row.movies.length;
      if (!n)
          return;
      center = Math.max(0, Math.min(n - 1, center));
      row.anchor = center;
      if (!row.stride && row.hi > row.lo) {
          row.stride = row.views[row.lo + 1].getBoundingClientRect().left -
              row.views[row.lo].getBoundingClientRect().left;
      }
      var lo = Math.max(0, center - SIDE);
      var hi = Math.min(n - 1, center + SIDE);
      if (lo === row.lo && hi === row.hi)
          return;
      var pool = [];
      for (var i = row.lo; i <= row.hi; i++) {
          if (i >= lo && i <= hi)
              continue;
          var card = row.views[i];
          unregister(card);
          row.strip.removeChild(card);
          delete row.views[i];
          pool.push(card);
      }
      var next = null;
      for (var i = hi; i >= lo; i--) {
          if (!row.views[i]) {
              row.views[i] = bindCard(row, i, pool.pop());
              row.strip.insertBefore(row.views[i], next);
          }
          next = row.views[i];
      }
      row.lo = lo;
      row.hi = hi;
      if (lo > 0 && !row.spacer) {
          row.spacer = document.createElement('span');
          row.spacer.className = 'pt-reco-spacer';
          row.strip.insertBefore(row.spacer, row.strip.firstChild);
      }
      if (row.spacer)
          row.spacer.style.width = lo * row.stride + 'px';
  }
  function keepWindow(row, index) {
      if (!row.views[index] || (row.lo > 0 && index - row.lo < SLACK) ||
          (row.hi < row.movies.length - 1 && row.hi - index < SLACK)) {
          recoWindow(row, index);
      }
      else
          row.anchor = index;
      return row.views[index];
  }
  function loadCovers(row) {
      if (!row.movies.length)
          return;
      var radius = row.cfg.wide ? 5 : 10;
      var first = Math.max(row.lo, row.anchor - radius);
      var last = Math.min(row.hi, row.anchor + radius);
      for (var i = first; i <= last; i++) {
          var img = row.views[i].querySelector('img');
          if (img && !img.hasAttribute('src'))
              img.src = row.movies[i].cover;
      }
  }

  function cardFor(event) {
      return event.target.closest('.pt-reco-card');
  }
  function bindRowEvents(strip) {
      var background;
      var dwell;
      var opening = 0;
      strip.addEventListener('focus', function (event) {
          var card = cardFor(event);
          if (!card)
              return;
          var row = card.__ptState;
          keepWindow(row, card.__ptIdx);
          loadCovers(row);
          background = setTimeout(function () {
              if (document.activeElement === card)
                  showRecoBackdrop(card.__ptMovie.backdrop);
          }, 150);
          if (card.__ptMovie.series)
              return;
          prioritizeAvailability(card);
          dwell = setTimeout(function () {
              if (document.activeElement === card)
                  refreshAvailability(card);
          }, AVAIL_DWELL_MS);
      }, true);
      strip.addEventListener('blur', function () {
          opening++;
          clearTimeout(background);
          clearTimeout(dwell);
      }, true);
      strip.addEventListener('click', function (event) {
          var card = cardFor(event);
          if (!card)
              return;
          event.preventDefault();
          var movie = card.__ptMovie;
          if (movie.series)
              return openSeries(card);
          var adult = adultMode;
          var token = ++opening;
          var open = function (english) {
              if (token !== opening || movie !== card.__ptMovie || adult !== adultMode || !document.body.contains(card))
                  return;
              var query = searchTarget(movie, english);
              saveRecoPos(card);
              saveSearchContext(movie, query, { english: english, auto: true });
              var input = document.querySelector('input.video-search-phrase');
              if (input)
                  input.value = query;
              location.href = '/hledej/' + encodeURIComponent(query);
          };
          var english = knownEnglish(movie);
          if (adult && english === undefined)
              resolveEnglish(movie).then(open, function () { return open(); });
          else
              open(english);
      });
  }

  function recoContainer() {
      var el = document.getElementById('pt-reco');
      if (el)
          return el;
      el = document.createElement('div');
      el.id = 'pt-reco';
      var main = document.querySelector('main') || document.body;
      main.appendChild(el);
      return el;
  }
  function recoSwitchEl() {
      var row = document.querySelector('.pt-switch-row');
      return row ? row.querySelector(catalog.seriesQuery === null ? '.pt-reco-switch' : '.pt-series-switch') : null;
  }
  function syncSeriesInput() {
      var input = document.querySelector('input.video-search-phrase');
      if (!input)
          return;
      var previous = input.getAttribute('data-pt-placeholder');
      if (document.body.classList.contains('pt-reco') && catalog.seriesQuery !== null) {
          if (previous !== null)
              return;
          input.setAttribute('data-pt-placeholder', input.placeholder);
          input.placeholder = 'Hledat seriál';
          if (catalog.seriesQuery)
              input.value = catalog.seriesQuery;
      }
      else if (previous !== null) {
          input.placeholder = previous;
          input.removeAttribute('data-pt-placeholder');
      }
  }
  function openReco(restore, query) {
      var _a, _b;
      if (query === void 0) { query = (_b = (_a = restore === null || restore === void 0 ? void 0 : restore.series) === null || _a === void 0 ? void 0 : _a.query) !== null && _b !== void 0 ? _b : null; }
      closeSeries(false);
      if (catalog.seriesQuery !== query) {
          discardRows();
          var field = document.querySelector('input.video-search-phrase');
          if (field && field.value === catalog.seriesQuery)
              field.value = query || '';
          catalog.seriesQuery = query;
          hideRecoBackdrop();
          smoothScrollWindowTo(0, true);
      }
      document.body.classList.add('pt-reco');
      if (!document.getElementById('pt-reco-fade')) {
          var fade = document.createElement('div');
          fade.id = 'pt-reco-fade';
          document.body.appendChild(fade);
      }
      activateRecoSwitch();
      syncSeriesInput();
      var box = recoContainer();
      if (query === null) {
          loadFavorites();
          loadTrending();
      }
      if (getTmdbKey()) {
          buildRecoRows(box, restore);
      }
      else {
          showRecoGate(box);
      }
  }
  function activateRecoSwitch() {
      var _a;
      var sw = recoSwitchEl();
      var row = document.querySelector('.pt-switch-row');
      (_a = row === null || row === void 0 ? void 0 : row.querySelector('a.pt-switch--active')) === null || _a === void 0 ? void 0 : _a.classList.remove('pt-switch--active');
      if (sw)
          sw.classList.add('pt-switch--active');
      if (row) {
          var orig = row.querySelector('span.pt-switch--active:not(.pt-reco-switch)');
          if (orig) {
              orig.classList.remove('pt-switch--active');
              orig.classList.add('pt-reco-return');
              orig.setAttribute('tabindex', '0');
              if (!orig.__ptReturn) {
                  orig.__ptReturn = true;
                  orig.addEventListener('click', function () { closeReco(); });
              }
          }
      }
  }
  function closeReco() {
      closeSeries(false);
      cancelRestore();
      clearRecoPos();
      document.body.classList.remove('pt-reco');
      syncSeriesInput();
      hideRecoBackdrop();
      var sw = recoSwitchEl();
      if (sw)
          sw.classList.remove('pt-switch--active');
      var orig = document.querySelector('.pt-switch-row .pt-reco-return');
      if (orig) {
          orig.classList.add('pt-switch--active');
          orig.classList.remove('pt-reco-return');
          orig.removeAttribute('tabindex');
      }
      focusEl(firstVideoLink() || sw);
  }
  function showRecoGate(box) {
      var gate = document.getElementById('pt-reco-gate');
      if (gate) {
          focusEl(gate.querySelector('input'));
          return;
      }
      gate = document.createElement('form');
      gate.id = 'pt-reco-gate';
      var label = document.createElement('p');
      label.textContent = 'Zadej heslo pro odemčení filmů a seriálů';
      var input = document.createElement('input');
      input.type = 'password';
      input.id = 'pt-reco-pass';
      input.autocomplete = 'off';
      var btn = document.createElement('button');
      btn.type = 'submit';
      btn.textContent = 'Odemknout';
      var err = document.createElement('p');
      err.className = 'pt-reco-err';
      gate.appendChild(label);
      gate.appendChild(input);
      gate.appendChild(btn);
      gate.appendChild(err);
      gate.addEventListener('submit', function (ev) {
          ev.preventDefault();
          err.textContent = '';
          btn.disabled = true;
          decryptTmdbKey(input.value)
              .then(function (key) {
              try {
                  localStorage.setItem(TMDB_LS_KEY, key);
              }
              catch (e) { }
              gate.remove();
              buildRecoRows(recoContainer());
          })
              .catch(function () {
              btn.disabled = false;
              err.textContent = 'Špatné heslo, zkus to znovu.';
              input.value = '';
              focusEl(input);
          });
      });
      box.appendChild(gate);
      focusEl(input);
  }
  var recoGroups = [];
  var recoGroupIndex = 0;
  function discardRows() {
      var _a;
      var rows = document.getElementById('pt-reco-rows');
      if (!rows)
          return;
      cancelRestore();
      cancelAvailabilityQueue();
      allRecoCards().forEach(unregister);
      recoState.length = 0;
      recoGroups = [];
      rows.remove();
      (_a = document.getElementById('pt-theme-css')) === null || _a === void 0 ? void 0 : _a.remove();
  }
  function resetRecoForProfile(focusFirst) {
      if (focusFirst === void 0) { focusFirst = false; }
      if (!document.getElementById('pt-reco-rows'))
          return;
      closeSeries(false);
      discardRows();
      if (document.body.classList.contains('pt-reco')) {
          hideRecoBackdrop();
          buildRecoRows(recoContainer(), undefined, focusFirst);
      }
  }
  function buildRecoRows(box, restore, focusFirst) {
      if (focusFirst === void 0) { focusFirst = true; }
      var rows = document.getElementById('pt-reco-rows');
      if (rows) {
          cancelRestore();
          smoothScrollWindowTo(0, true);
          activateRecoGroup(0, false);
          queueCovers();
          return;
      }
      rows = document.createElement('div');
      rows.id = 'pt-reco-rows';
      box.appendChild(rows);
      recoState.length = 0;
      recoGroups = [];
      recoGroupIndex = 0;
      var half = RECO_GROUP_SIZE;
      var allRows = catalog.seriesQuery === null ? activeRecoRows(undefined, adultMode) :
          seriesRows(adultMode, catalog.seriesQuery, recentSeries().map(function (item) { return item.show; }));
      var initial = restore && restore.g >= 0 && restore.g * half < allRows.length ? restore.g : 0;
      for (var g = 0; g * half < allRows.length; g++) {
          var groupEl = document.createElement('div');
          groupEl.className = 'pt-reco-group' + (g !== initial ? ' pt-reco-group--hidden' : '');
          rows.appendChild(groupEl);
          var group = { el: groupEl, states: [], loaded: false };
          recoGroups.push(group);
          var slice = allRows.slice(g * half, (g + 1) * half);
          for (var i = 0; i < slice.length; i++) {
              var cfg = slice[i];
              var rowEl = document.createElement('div');
              rowEl.className = 'pt-reco-row' + (cfg.boxed ? ' pt-reco-row--boxed' : '') +
                  (cfg.boxed === 'yellow' ? ' pt-reco-row--yellow' : '') +
                  (cfg.boxed === 'gray' ? ' pt-reco-row--gray' : '') +
                  (cfg.wide ? ' pt-reco-row--wide' : '') +
                  (cfg.theme ? ' pt-reco-row--theme pt-reco-row--' + cfg.theme : '');
              var h = document.createElement('h2');
              h.className = 'pt-reco-row-title';
              h.textContent = cfg.title;
              var strip = document.createElement('div');
              strip.className = 'pt-reco-strip';
              addRecoSkeletons(strip, !!cfg.wide);
              rowEl.appendChild(h);
              rowEl.appendChild(strip);
              groupEl.appendChild(rowEl);
              var globalIdx = g * half + i;
              var base = restore && restore.bases && typeof restore.bases[globalIdx] === 'number'
                  ? restore.bases[globalIdx]
                  : (cfg.shuffle ? Math.floor(Math.random() * cfg.shuffle) : 0);
              var state = {
                  cfg: cfg,
                  personal: cfg.personal ? (restore === null || restore === void 0 ? void 0 : restore.personal) || { watched: watchedFilms(readHistory()) } : undefined,
                  page: 0,
                  base: base,
                  totalPages: 1,
                  loading: false,
                  seen: {},
                  strip: strip,
                  focusFirst: focusFirst && !restore && g === 0 && i === 0,
                  movies: [],
                  views: {},
                  lo: 0,
                  hi: -1,
                  anchor: 0,
                  stride: 0,
                  spacer: null,
              };
              strip.__ptState = state;
              recoState.push(state);
              group.states.push(state);
              bindRowEvents(strip);
          }
      }
      showRecoGroup(initial);
      if (restore)
          restoreRecoFocus(restore);
      window.addEventListener('scroll', queueCovers);
      window.addEventListener('resize', queueCovers);
      queueCovers();
  }
  var coversPending = false;
  function queueCovers() {
      if (coversPending || !document.body.classList.contains('pt-reco'))
          return;
      coversPending = true;
      requestAnimationFrame(function () {
          coversPending = false;
          var group = recoGroups[recoGroupIndex];
          if (!group || !document.body.classList.contains('pt-reco'))
              return;
          var visible = group.states.filter(function (row) {
              var rect = row.strip.getBoundingClientRect();
              return rect.bottom > -500 && rect.top < window.innerHeight + 500;
          });
          visible.forEach(loadCovers);
      });
  }
  function showRecoGroup(idx) {
      var group = recoGroups[idx];
      if (!group)
          return;
      for (var i = 0; i < recoGroups.length; i++) {
          recoGroups[i].el.className = 'pt-reco-group' + (i === idx ? '' : ' pt-reco-group--hidden');
      }
      recoGroupIndex = idx;
      for (var t = 0; t < group.states.length; t++) {
          if (group.states[t].cfg.theme)
              setupThemeRow(group.states[t].strip.parentElement, group.states[t].cfg);
      }
      queueCovers();
      if (!group.loaded) {
          group.loaded = true;
          var pages = catalog.seriesQuery === '' ? firstSeriesPages(group.states.map(function (row) { return row.cfg; })) : [];
          for (var j = 0; j < group.states.length; j++)
              loadRecoPage(group.states[j], pages[j]);
      }
  }
  function activateRecoGroup(idx, focusLast) {
      var group = recoGroups[idx];
      if (!group)
          return;
      var state = group.states[focusLast ? group.states.length - 1 : 0];
      state.focusFirst = !state.movies.length;
      showRecoGroup(idx);
      if (state.movies.length) {
          recoWindow(state, 0);
          var cardEl = state.views[0];
          focusEl(cardEl);
          scrollStripToCard(state.strip, cardEl, true);
          scrollWindowToCard(cardEl, !document.body.classList.contains('pt-ready'));
      }
  }
  var recoRestoring = false;
  var restoreTarget = null;
  function cancelRestore() {
      if (restoreTarget)
          clearTimeout(restoreTarget.timer);
      restoreTarget = null;
      recoRestoring = false;
  }
  function restoreRecoFocus(pos) {
      var group = recoGroups[pos.g] || recoGroups[0];
      var source = pos.series && group.states.find(function (item) { var _a; return item.cfg.title === ((_a = pos.series) === null || _a === void 0 ? void 0 : _a.row); });
      var recent = pos.series && group.states.find(function (item) { var _a; return (_a = item.cfg.recent) === null || _a === void 0 ? void 0 : _a.some(function (m) { var _a; return m.id === ((_a = pos.series) === null || _a === void 0 ? void 0 : _a.selected.show.id); }); });
      var row = source || recent || group.states[pos.r] || group.states[0];
      recoRestoring = true;
      restoreTarget = { row: row, pos: pos, timer: setTimeout(function () { return continueRestore(row, true); }, 20000) };
  }
  function continueRestore(row, stop) {
      var _a;
      if (stop === void 0) { stop = false; }
      if (!restoreTarget || restoreTarget.row !== row)
          return;
      var pos = restoreTarget.pos;
      var target = pos.c;
      if (!stop && row.movies.length <= target && row.base + row.page < row.totalPages) {
          loadRecoPage(row);
          return;
      }
      cancelRestore();
      var savedId = (_a = pos.series) === null || _a === void 0 ? void 0 : _a.selected.show.id;
      var found = savedId ? row.movies.findIndex(function (m) { return m.id === savedId; }) : -1;
      var index = found >= 0 ? found : Math.min(row.movies.length - 1, target);
      if (index < 0 || !document.body.classList.contains('pt-reco'))
          return;
      recoWindow(row, index);
      var card = row.views[index];
      focusEl(card, true);
      scrollStripToCard(row.strip, card, true);
      scrollWindowToCard(card, true);
      if (found >= 0)
          openSeries(card, pos);
  }
  var RECO_SKELETONS = 9;
  var RECO_SKELETONS_WIDE = 5;
  function addRecoSkeletons(strip, wide) {
      var n = wide ? RECO_SKELETONS_WIDE : RECO_SKELETONS;
      for (var i = 0; i < n; i++) {
          var sk = document.createElement('div');
          sk.className = 'pt-reco-skel' + (wide ? ' pt-reco-skel--wide' : '');
          sk.innerHTML = '<span class="pt-reco-skel-img"></span>' +
              '<span class="pt-reco-skel-line"></span>' +
              '<span class="pt-reco-skel-line pt-reco-skel-line--short"></span>';
          strip.appendChild(sk);
      }
  }
  function removeRecoSkeletons(strip) {
      var sk = strip.querySelectorAll('.pt-reco-skel');
      for (var i = 0; i < sk.length; i++)
          strip.removeChild(sk[i]);
  }
  function loadRecoPage(state, firstPage) {
      if (state.loading || (state.page > 0 && state.base + state.page >= state.totalPages))
          return;
      state.loading = true;
      var wanted = state.base + state.page + 1;
      var request = firstPage || (state.personal
          ? personalPage(state.personal, state.cfg, wanted, !state.page, adultMode)
          : tmdbFetch(state.cfg, wanted));
      request
          .then(function (data) {
          if (recoState.indexOf(state) === -1)
              return;
          state.loading = false;
          state.totalPages = Math.min(data.total_pages || 1, 500);
          var list = data.results || [];
          if (!state.page && state.base && (state.base >= state.totalPages || !list.length)) {
              state.base = 0;
              loadRecoPage(state);
              return;
          }
          state.page = wanted - state.base;
          removeRecoSkeletons(state.strip);
          var wide = !!state.cfg.wide;
          for (var i = 0; i < list.length; i++) {
              var m = list[i];
              if (!m.poster_path || (wide && !m.backdrop_path) || state.seen[m.id])
                  continue;
              state.seen[m.id] = true;
              var movie = toPoster(m, wide, catalog.seriesQuery !== null);
              state.movies.push(movie);
              if (!movie.series)
                  trackAvailability(movie);
          }
          if (!state.movies.length && catalog.seriesQuery !== null) {
              var empty = document.createElement('p');
              empty.textContent = 'Žádné seriály nenalezeny.';
              state.strip.appendChild(empty);
          }
          recoWindow(state, state.anchor);
          queueCovers();
          if (state.cfg.theme)
              setupThemeRow(state.strip.parentElement, state.cfg);
          continueRestore(state);
          if (state.focusFirst) {
              state.focusFirst = false;
              var first = state.views[0];
              if (first && recoGroups[recoGroupIndex].states.indexOf(state) >= 0 && document.body.classList.contains('pt-reco') &&
                  !document.getElementById('pt-reco-gate')) {
                  focusEl(first);
                  scrollWindowToCard(first, !document.body.classList.contains('pt-ready'));
              }
          }
      })
          .catch(function () {
          if (recoState.indexOf(state) === -1)
              return;
          state.loading = false;
          removeRecoSkeletons(state.strip);
          continueRestore(state, true);
          if (!state.strip.firstChild) {
              var err = document.createElement('p');
              err.className = 'pt-reco-err';
              err.textContent = 'Nepodařilo se načíst (zkontroluj klíč/síť).';
              state.strip.appendChild(err);
          }
      });
  }
  function recoNavHorizontal(card, dir) {
      var state = card.__ptState;
      var index = card.__ptIdx + dir;
      if (state.movies[index]) {
          var next = keepWindow(state, index);
          focusEl(next);
          scrollStripToCard(state.strip, next);
      }
      if (dir > 0 && state.movies.length - index <= 6)
          loadRecoPage(state);
  }
  function recoNavVertical(card, dir) {
      var rowEl = card.closest('.pt-reco-row');
      if (!rowEl)
          return;
      var target = dir > 0 ? rowEl.nextElementSibling : rowEl.previousElementSibling;
      if (!target) {
          if (dir > 0) {
              activateRecoGroup(recoGroupIndex + 1, false);
          }
          else if (recoGroupIndex > 0) {
              activateRecoGroup(recoGroupIndex - 1, true);
          }
          else {
              var sw = recoSwitchEl();
              focusEl(sw || document.querySelector('input.video-search-phrase'));
              smoothScrollWindowTo(0, RECO_INSTANT);
          }
          return;
      }
      var strip = target.querySelector('.pt-reco-strip');
      if (!strip)
          return;
      var cards = strip.querySelectorAll('.pt-reco-card');
      if (!cards.length)
          return;
      var rect = card.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var best = cards[0];
      var bestDx = Infinity;
      for (var i = 0; i < cards.length; i++) {
          var r = cards[i].getBoundingClientRect();
          var dx = Math.abs(r.left + r.width / 2 - cx);
          if (dx < bestDx) {
              bestDx = dx;
              best = cards[i];
          }
      }
      focusEl(best);
      scrollStripToCard(strip, best);
      scrollWindowToCard(best);
  }

  var originals;
  var lastMovie = null;
  var lastPick = null;
  var lastMode = false;
  function sameResults(wrappers) {
      if (!originals || originals.length !== wrappers.length)
          return false;
      for (var i = 0; i < wrappers.length; i++) {
          if (originals[i] !== wrappers[i])
              return false;
      }
      return true;
  }
  function injectBestPick() {
      var _a;
      var ctx = readSearchContext();
      var manual = cleanMovieQuery(searchPhrase());
      var movie = searchMovie || ctx || { title: manual.title, orig: '', year: manual.year || '', id: 0, vote: 0 };
      if (!movie.title)
          return true;
      var listing = document.querySelector('#snippet-videoListing-videoListingWrapper .video-listing') ||
          document.querySelector('.video-listing');
      if (!listing)
          return false;
      var wrappers = listing.querySelectorAll('.video-wrapper:not(.pt-best)');
      var current = listing.querySelector('.video-wrapper.pt-best');
      if (lastMovie === searchMovie && lastMode === adultMode && current === lastPick && sameResults(wrappers))
          return true;
      originals = wrappers;
      lastMovie = searchMovie;
      lastMode = adultMode;
      var items = [];
      var best = null;
      for (var i = 0; i < wrappers.length; i++) {
          var item = parseSearchResults(wrappers[i].outerHTML)[0];
          if (!item)
              continue;
          items.push(item);
          var info = describeVideo(item);
          var link = wrappers[i].querySelector('a.video--link');
          var quality = qualityLabel(info);
          if (link && quality && !link.querySelector('.pt-quality')) {
              var label = document.createElement('span');
              label.className = 'pt-quality';
              label.textContent = quality;
              link.appendChild(label);
          }
          if (!ctx && !adultMode)
              continue;
          var fav = isFavoriteHref(item.href);
          if (ctx === null || ctx === void 0 ? void 0 : ctx.series) {
              var match = matchesEpisode(item.title, movie, ctx.series);
              wrappers[i].classList.toggle('pt-other-episode', !match);
              if (!match)
                  continue;
              var duration = item.duration;
              var runtime = ctx.series.runtime;
              if (!fav && duration && runtime) {
                  var ratio = duration / (runtime * 60);
                  if (ratio < .6 || ratio > 1.5)
                      continue;
              }
          }
          else if (fav ? !isFavoriteVersion(item, movie) : !isUsableVersion(item, movie.runtime) || !isMovieVersion(item, movie))
              continue;
          var sc = scoreVersion(item, adultMode, info) - compatibilityPenalty(info) + (fav ? 10000 : 0);
          if (!best || sc > best.sc)
              best = { el: wrappers[i], sc: sc, fav: fav };
      }
      if (!(ctx === null || ctx === void 0 ? void 0 : ctx.series))
          updateFromSearch(movie, items, (ctx === null || ctx === void 0 ? void 0 : ctx.query) || (movie.orig === searchPhrase() ? movie.orig : movie.title), ctx === null || ctx === void 0 ? void 0 : ctx.missed);
      if (current && best && current.__ptOrig === best.el) {
          current.classList.toggle('pt-best--fav', best.fav);
          lastPick = current;
          return true;
      }
      current === null || current === void 0 ? void 0 : current.remove();
      lastPick = null;
      if (!best)
          return true;
      if (ctx === null || ctx === void 0 ? void 0 : ctx.series)
          (_a = document.querySelector('.pt-no-episode')) === null || _a === void 0 ? void 0 : _a.remove();
      var clone = best.el.cloneNode(true);
      clone.classList.add('pt-best');
      if (best.fav)
          clone.classList.add('pt-best--fav');
      clone.__ptOrig = best.el;
      var favs = clone.querySelectorAll('.video-favorite');
      for (var f = 0; f < favs.length; f++)
          favs[f].remove();
      var ids = clone.querySelectorAll('[id]');
      for (var k = 0; k < ids.length; k++)
          ids[k].removeAttribute('id');
      listing.insertBefore(clone, listing.firstChild);
      lastPick = clone;
      syncBestHeart();
      return true;
  }
  function syncBestHeart() {
      var clone = document.querySelector('.video-wrapper.pt-best');
      if (!clone)
          return;
      var orig = clone.__ptOrig;
      if (!orig)
          return;
      var own = clone.querySelectorAll('.video-favorite:not(.pt-fav-mirror)');
      for (var o = 0; o < own.length; o++)
          own[o].remove();
      var mirror = clone.querySelector('.pt-fav-mirror');
      var src = orig.querySelector('.video-favorite');
      var header = clone.querySelector('.video__header');
      if (!src || !src.classList.contains('pt-fav-tag') || !header) {
          if (mirror)
              mirror.remove();
          return;
      }
      var sig = src.className + '|' + (src.getAttribute('style') || '') + '|' + src.innerHTML;
      if (mirror && mirror.__ptSig === sig)
          return;
      var hadFocus = !!(mirror && document.activeElement && mirror.contains(document.activeElement));
      var copy = src.cloneNode(true);
      var ids = copy.querySelectorAll('[id]');
      for (var k = 0; k < ids.length; k++)
          ids[k].removeAttribute('id');
      copy.removeAttribute('id');
      copy.classList.add('pt-fav-mirror');
      copy.__ptSig = sig;
      copy.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var cur = orig.querySelector('.video-favorite');
          if (!cur)
              return;
          var ctl = cur.querySelector('button, a, input') || cur;
          ctl.click();
      }, true);
      if (mirror && mirror.parentNode)
          mirror.parentNode.replaceChild(copy, mirror);
      else
          header.appendChild(copy);
      if (hadFocus) {
          var ctl2 = favControlFor(clone.querySelector('a.video--link'));
          if (ctl2)
              focusEl(ctl2, true);
      }
  }

  var icon = '<svg aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">';
  var child = icon +
      '<path d="M5 16a3 3 0 0 0 0 6m26-6a3 3 0 0 1 0 6"/>' +
      '<circle cx="18" cy="19" r="13"/><path d="M19 3c-1 4-5 5-2 7 2 1 4-1 2-2M14 24q4 5 8 0"/>' +
      '<path stroke-width="3.2" d="M13 18h.1M23 18h.1"/></svg>';
  var adult = icon +
      '<circle cx="18" cy="12" r="7.5"/><path d="M12 20Q5 22 5 31h26q0-9-7-11"/></svg>';
  function reflectMode(button) {
      button.setAttribute('aria-checked', String(adultMode));
      button.title = adultMode ? 'Přepnout na dětský režim' : 'Přepnout na režim pro dospělé';
  }
  function applyProfile(fromHistory) {
      if (fromHistory === void 0) { fromHistory = false; }
      var button = document.getElementById('pt-profile-switch');
      if (button)
          reflectMode(button);
      resetRecoForProfile(fromHistory);
      refreshHistory();
      if (document.body.classList.contains('pt-search')) {
          injectBestPick();
      }
  }
  function mountProfileSwitch() {
      var _a;
      var input = document.querySelector('.header input.video-search-phrase');
      if (!input || document.getElementById('pt-profile-switch'))
          return;
      var button = document.createElement('button');
      button.type = 'button';
      button.id = 'pt-profile-switch';
      button.tabIndex = -1;
      button.setAttribute('role', 'switch');
      button.setAttribute('aria-label', 'Režim pro dospělé');
      button.innerHTML = child + adult;
      reflectMode(button);
      button.addEventListener('click', function () {
          toggleProfile();
          applyProfile();
      });
      var bar = input.closest('.top-bar-right');
      if (bar) {
          bar.classList.add('pt-profile-bar');
          bar.appendChild(button);
      }
      else {
          input.classList.add('pt-profile-input');
          (_a = input.parentNode) === null || _a === void 0 ? void 0 : _a.insertBefore(button, input.nextSibling);
      }
  }

  function hasLayout(el) {
      var r = el.getBoundingClientRect();
      return r.width > 0 || r.height > 0;
  }
  function markExisting() {
      var all = document.getElementsByTagName('*');
      for (var i = 0; i < all.length; i++)
          all[i].__ptPre = true;
  }
  function snapshotBoxes() {
      var all = document.querySelectorAll('input[type=checkbox]');
      var snap = [];
      for (var i = 0; i < all.length; i++) {
          snap.push({ el: all[i], vis: hasLayout(all[i]) });
      }
      return snap;
  }
  function autoResolveFavDialog(preBoxes, heart, onDone) {
      document.body.classList.add('pt-fav-auto');
      var tries = 0;
      var timer = setInterval(function () {
          var all = document.querySelectorAll('input[type=checkbox]');
          var fresh = [];
          for (var i = 0; i < all.length; i++) {
              var known = null;
              for (var k = 0; k < preBoxes.length; k++) {
                  if (preBoxes[k].el === all[i]) {
                      known = preBoxes[k];
                      break;
                  }
              }
              if (!known || (!known.vis && hasLayout(all[i])))
                  fresh.push(all[i]);
          }
          if (!fresh.length) {
              if (++tries > 20) {
                  clearInterval(timer);
                  document.body.classList.remove('pt-fav-auto');
                  if (onDone)
                      onDone(true);
              }
              return;
          }
          clearInterval(timer);
          var target = null;
          for (var j = 0; j < fresh.length; j++) {
              if (fresh[j].checked) {
                  target = fresh[j];
                  break;
              }
          }
          var unlike = !!target;
          if (!target)
              target = fresh[0];
          var root = target;
          while (root.parentElement && root.parentElement !== document.body &&
              !root.parentElement.__ptPre) {
              root = root.parentElement;
          }
          if (root === target) {
              root = (target.closest &&
                  target.closest('.reveal, .dialog, .modal, [class*="popup"], [class*="tooltip"], [class*="dialog"], [class*="favorite-list"]')) ||
                  target.parentElement;
          }
          if (root && root.classList)
              root.classList.add('pt-fav-dialog');
          target.click();
          if (onDone)
              onDone(!unlike);
          setTimeout(function () {
              var close = root && root.querySelector &&
                  root.querySelector('.close-button, [data-close], button[class*="close"]');
              if (close) {
                  close.click();
              }
              else if (heart && heart.click) {
                  heart.click();
              }
              document.body.classList.remove('pt-fav-auto');
          }, 400);
      }, 100);
  }

  function language(t) {
      var code = trackLanguage(t.language || '');
      return code && code !== 'und' ? code : trackLanguage(t.label || '');
  }
  function trackKey(track, index) {
      return language(track) + ':' + (track.label || String(index));
  }
  function find(tracks, test) {
      for (var i = 0; i < tracks.length; i++)
          if (test(tracks[i], i))
              return i;
      return -1;
  }
  function selectTracks(audio, subs, adult, saved, original, fallbackAudio) {
      if (fallbackAudio === void 0) { fallbackAudio = ''; }
      var forced = function (t) { return / (forced|vynucene|vynuceny) /.test(normTitle(t.label)); };
      var dub = find(audio, function (t) { return language(t) === 'cs'; });
      var slovak = find(audio, function (t) { return language(t) === 'sk'; });
      var local = dub >= 0 ? dub : slovak;
      var full = function (lang) { return find(subs, function (t) { return language(t) === lang && !forced(t); }); };
      var text = full('cs');
      if (text < 0)
          text = full('sk');
      var sound = local;
      if (adult && text >= 0) {
          var orig_1 = original && trackLanguage(original);
          sound = find(audio, function (t) { return !!orig_1 && language(t) === orig_1; });
          if (sound < 0)
              sound = find(audio, function (t) { return / (original|orig) /.test(normTitle(t.label)); });
          if (sound < 0 && !orig_1)
              sound = find(audio, function (t) { return language(t) === 'en'; });
          if (sound < 0)
              sound = find(audio, function (t) { return !!language(t) && language(t) !== 'cs' && language(t) !== 'sk'; });
          if (sound < 0)
              sound = local;
      }
      var manual = find(audio, function (t, i) { return trackKey(t, i) === saved.audio; });
      if (manual >= 0)
          sound = manual;
      if (sound < 0)
          sound = find(audio, function (t) { return !!t.enabled; });
      var spoken = sound >= 0 ? language(audio[sound]) : fallbackAudio;
      if (spoken === 'cs' || spoken === 'sk' && !adult) {
          text = find(subs, function (t) { return forced(t) && language(t) === spoken; });
      }
      else if (text < 0 && subs.length) {
          text = Math.max(0, find(subs, function (t) { return !!t.def; }));
      }
      var remembered = find(subs, function (t, i) { return trackKey(t, i) === saved.subtitles; });
      if (remembered >= 0)
          text = remembered;
      if (saved.subtitles === 'off')
          text = -1;
      return { sound: sound, text: text };
  }

  function parseCueTime(str) {
      var m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/.exec(str);
      if (!m)
          return NaN;
      return (parseInt(m[1] || '0', 10) * 3600) + parseInt(m[2], 10) * 60 +
          parseInt(m[3], 10) + parseInt((m[4] + '00').slice(0, 3), 10) / 1000;
  }
  function parseSubtitles(raw) {
      var blocks = String(raw).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
      var cues = [];
      for (var i = 0; i < blocks.length; i++) {
          var lines = blocks[i].split('\n');
          for (var j = 0; j < lines.length; j++) {
              if (lines[j].indexOf('-->') === -1)
                  continue;
              var parts = lines[j].split('-->');
              var s = parseCueTime(parts[0]);
              var e = parseCueTime(parts[1]);
              var text = lines.slice(j + 1).join('\n').replace(/^\s+|\s+$/g, '');
              if (!isNaN(s) && !isNaN(e) && text)
                  cues.push({ s: s, e: e, text: text });
              break;
          }
      }
      cues.sort(function (a, b) { return a.s - b.s; });
      return cues;
  }

  function setPausedClass(paused) {
      document.body.classList.toggle('pt-paused', paused);
  }
  var seekTimer;
  var osdTimer;
  var subtitlesInitialized = false;
  function initVideoPage() {
      document.body.classList.add('pt-paused');
      var tries = 0;
      var timer = setInterval(function () {
          var video = activeVideo();
          var player = document.getElementById('content_video');
          if (!video || !player) {
              if (++tries > 60)
                  clearInterval(timer);
              return;
          }
          clearInterval(timer);
          player.classList.remove('hidden');
          followPlayback(video, showOsd);
          initSubtitles(video);
          video.addEventListener('play', function () {
              setPausedClass(false);
          });
          video.addEventListener('pause', function () { setPausedClass(true); });
          var p = video.play();
          if (p && p.catch)
              p.catch(function () { });
          if (document.activeElement instanceof HTMLElement)
              document.activeElement.blur();
      }, 250);
  }
  function seek(delta) {
      var video = activeVideo();
      if (!video)
          return;
      var t = video.currentTime + delta;
      if (video.duration)
          t = Math.min(video.duration - 1, t);
      video.currentTime = Math.max(0, t);
      document.body.classList.add('pt-seeking');
      clearTimeout(seekTimer);
      seekTimer = setTimeout(function () {
          document.body.classList.remove('pt-seeking');
      }, 1800);
  }
  function showOsd(text) {
      var el = document.getElementById('pt-osd');
      if (!el) {
          el = document.createElement('div');
          el.id = 'pt-osd';
          document.body.appendChild(el);
      }
      el.textContent = text;
      el.classList.add('pt-osd--visible');
      clearTimeout(osdTimer);
      osdTimer = setTimeout(function () { el.classList.remove('pt-osd--visible'); }, 2000);
  }
  function getTrackLists() {
      var audio = null;
      var text = null;
      var p = null;
      try {
          if (window.videojs) {
              if (window.videojs.getPlayer)
                  p = window.videojs.getPlayer('content_video');
              if (!p && window.videojs.players) {
                  var ids = Object.keys(window.videojs.players);
                  if (ids.length)
                      p = window.videojs.players[ids[0]];
              }
          }
      }
      catch (e) { }
      try {
          if (p && p.audioTracks)
              audio = p.audioTracks();
      }
      catch (e) { }
      try {
          if (p && p.textTracks)
              text = p.textTracks();
      }
      catch (e) { }
      var v = activeVideo();
      if ((!audio || !audio.length) && v)
          audio = v.audioTracks;
      if ((!text || !text.length) && v)
          text = v.textTracks;
      return { audio: audio, text: text };
  }
  function trackName(t, idx) {
      return t.label || t.language || ('stopa ' + (idx + 1));
  }
  function cycleAudio() {
      var tracks = getTrackLists().audio;
      if (!tracks || tracks.length < 2) {
          showOsd('Jen jedna zvuková stopa');
          return;
      }
      var cur = 0;
      for (var i = 0; i < tracks.length; i++) {
          if (tracks[i].enabled) {
              cur = i;
              break;
          }
      }
      var next = (cur + 1) % tracks.length;
      for (var j = 0; j < tracks.length; j++)
          tracks[j].enabled = (j === next);
      remember('audio', trackKey(tracks[next], next));
      showOsd('Zvuk: ' + trackName(tracks[next], next));
  }
  function subtitleTracks(list) {
      var subs = [];
      if (list) {
          for (var i = 0; i < list.length; i++) {
              if (list[i].kind === 'subtitles' || list[i].kind === 'captions')
                  subs.push(list[i]);
          }
      }
      return subs;
  }
  var subsDefs = null;
  var subsIdx = -1;
  var subsCues = null;
  var subsToken = 0;
  var subsShown = '';
  function pageSubtitleDefs() {
      var out = [];
      var add = function (src, label, def, language) {
          if (!src || typeof src !== 'string')
              return;
          for (var i = 0; i < out.length; i++)
              if (out[i].src === src)
                  return;
          out.push({ src: src, label: label || '', language: language, def: !!def });
      };
      var list = null;
      try {
          if (window.sources && window.sources.tracks)
              list = window.sources.tracks;
          else if (window.tracks && window.tracks.length)
              list = window.tracks;
      }
      catch (e) {
          list = null;
      }
      if (list) {
          for (var i = 0; i < list.length; i++) {
              var t = list[i] || {};
              if (t.kind && t.kind !== 'captions' && t.kind !== 'subtitles')
                  continue;
              add(t.src || t.file, t.label || t.srclang, t['default'], t.srclang);
          }
      }
      var els = document.querySelectorAll('video track');
      for (var j = 0; j < els.length; j++) {
          var k = els[j].getAttribute('kind');
          if (k && k !== 'captions' && k !== 'subtitles')
              continue;
          add(els[j].src, els[j].label || els[j].srclang, els[j].hasAttribute('default'), els[j].srclang);
      }
      return out;
  }
  function renderCueText(el, text) {
      if (!el)
          return;
      el.innerHTML = '';
      var stack = [el];
      var re = /<\/?([a-z]+)[^>]*>|[^<]+|</gi;
      var m;
      while ((m = re.exec(text))) {
          var tok = m[0];
          var cur = stack[stack.length - 1];
          if (m[1]) {
              var tag = m[1].toLowerCase();
              if (tag !== 'i' && tag !== 'b' && tag !== 'u')
                  continue;
              if (tok.charAt(1) === '/') {
                  if (stack.length > 1 && stack[stack.length - 1].tagName.toLowerCase() === tag)
                      stack.pop();
              }
              else {
                  var node = document.createElement(tag);
                  cur.appendChild(node);
                  stack.push(node);
              }
          }
          else {
              cur.appendChild(document.createTextNode(decodeEntities(tok)));
          }
      }
  }
  function decodeSubtitleBytes(buf) {
      var bytes = new Uint8Array(buf);
      var text = '';
      try {
          text = new TextDecoder('utf-8').decode(bytes);
      }
      catch (e) {
          text = '';
      }
      if (text.indexOf('�') !== -1) {
          try {
              text = new TextDecoder('windows-1250').decode(bytes);
          }
          catch (e2) { }
      }
      return text;
  }
  function subsLayer() {
      var el = document.getElementById('pt-subs');
      if (!el) {
          el = document.createElement('div');
          el.id = 'pt-subs';
          el.innerHTML = '<span class="pt-subs-text"></span>';
          document.body.appendChild(el);
      }
      return el;
  }
  function muteNativeSubtitles() {
      var lists = [];
      var t = getTrackLists().text;
      if (t)
          lists.push(t);
      var v = activeVideo();
      if (v && v.textTracks && lists.indexOf(v.textTracks) === -1)
          lists.push(v.textTracks);
      for (var l = 0; l < lists.length; l++) {
          var subs = subtitleTracks(lists[l]);
          for (var k = 0; k < subs.length; k++) {
              if (subs[k].mode === 'showing')
                  subs[k].mode = 'disabled';
          }
      }
  }
  function updateSubtitles() {
      if (subsDefs && subsDefs.length)
          muteNativeSubtitles();
      if (subsIdx < 0)
          return;
      var layer = subsLayer();
      var v = activeVideo();
      var text = '';
      if (v && subsCues) {
          var t = v.currentTime;
          var lo = 0;
          var hi = subsCues.length - 1;
          var at = -1;
          while (lo <= hi) {
              var mid = (lo + hi) >> 1;
              if (subsCues[mid].s <= t) {
                  at = mid;
                  lo = mid + 1;
              }
              else {
                  hi = mid - 1;
              }
          }
          var parts = [];
          for (var i = at; i >= 0 && i > at - 5; i--) {
              if (subsCues[i].e > t)
                  parts.unshift(subsCues[i].text);
          }
          text = parts.join('\n');
      }
      if (text === subsShown)
          return;
      subsShown = text;
      renderCueText(layer.firstElementChild, text);
      layer.className = text ? 'pt-subs--on' : '';
  }
  var failedAutoTrack = null;
  function subtitleFailed(idx) {
      showOsd('Titulky se nepodařilo načíst');
      if (failedAutoTrack)
          failedAutoTrack(idx);
  }
  function setSubtitleTrack(idx) {
      subsIdx = idx;
      subsCues = null;
      subsShown = '';
      var token = ++subsToken;
      var layer = subsLayer();
      renderCueText(layer.firstElementChild, '');
      layer.className = '';
      if (idx < 0 || !subsDefs || !subsDefs[idx])
          return;
      muteNativeSubtitles();
      fetch(subsDefs[idx].src)
          .then(function (res) {
          if (!res.ok)
              throw new Error('subs ' + res.status);
          return res.arrayBuffer();
      })
          .then(function (buf) {
          if (token !== subsToken)
              return;
          subsCues = parseSubtitles(decodeSubtitleBytes(buf));
          if (!subsCues.length) {
              subtitleFailed(idx);
              return;
          }
          updateSubtitles();
      })
          .catch(function () {
          if (token === subsToken)
              subtitleFailed(idx);
      });
  }
  var choices = persistentMap('tizenprehrajto.tracks', 120);
  function choiceKey() {
      return (adultMode ? 'adult:' : 'kids:') + location.pathname;
  }
  function remember(track, value) {
      var key = choiceKey();
      var next = choices.get(key) || { t: 0 };
      next.t = Date.now();
      next[track] = value;
      choices.set(key, next);
      choices.flush();
  }
  function setNative(tracks, index) {
      var v = activeVideo();
      var lists = [tracks];
      if (v && v.textTracks)
          lists.push(subtitleTracks(v.textTracks));
      for (var _i = 0, lists_1 = lists; _i < lists_1.length; _i++) {
          var list = lists_1[_i];
          for (var i = 0; i < list.length; i++) {
              var mode = i === index ? 'showing' : 'disabled';
              if (list[i].mode !== mode)
                  list[i].mode = mode;
          }
      }
  }
  function initSubtitles(video) {
      var _a, _b, _c;
      if (subtitlesInitialized)
          return;
      subtitlesInitialized = true;
      var title = ((_a = document.querySelector('h1.title span, h1.title')) === null || _a === void 0 ? void 0 : _a.textContent) || document.title;
      var info = describeVideo({ title: title, duration: null});
      observeDecoding(video, info);
      var original = originalLanguage();
      var signature = '';
      var failed = Object.create(null);
      failedAutoTrack = function (idx) {
          var saved = choices.get(choiceKey());
          if (!(subsDefs === null || subsDefs === void 0 ? void 0 : subsDefs[idx]) || (saved === null || saved === void 0 ? void 0 : saved.subtitles) || (saved === null || saved === void 0 ? void 0 : saved.audio))
              return;
          failed[subsDefs[idx].src] = true;
          signature = '';
          applyTracks();
      };
      function applyTracks() {
          var _a, _b;
          var lists = getTrackLists();
          var audio = lists.audio || [];
          var defs = pageSubtitleDefs();
          var native = lists.text ? subtitleTracks(lists.text) : [];
          var remaining = defs.filter(function (t) { return !failed[t.src]; });
          var subtitles = defs.length ? remaining : native;
          var keys = [];
          for (var i = 0; i < audio.length; i++)
              keys.push(trackKey(audio[i], i));
          var next = keys.join(',') + '|' + subtitles.map(trackKey).join(',') + '|' + defs.map(function (d) { return d.src; }).join(',');
          if (next === signature)
              return;
          signature = next;
          var previous = (_a = subsDefs === null || subsDefs === void 0 ? void 0 : subsDefs[subsIdx]) === null || _a === void 0 ? void 0 : _a.src;
          subsDefs = defs;
          var pref = selectTracks(audio, subtitles, adultMode, choices.get(choiceKey()) || {}, original, info.cz ? 'cs' : info.sk ? 'sk' : '');
          if (pref.sound >= 0 && !audio[pref.sound].enabled) {
              for (var i = 0; i < audio.length; i++)
                  audio[i].enabled = i === pref.sound;
          }
          if (defs.length) {
              var index = pref.text < 0 ? -1 : defs.indexOf(remaining[pref.text]);
              if (previous !== ((_b = defs[index]) === null || _b === void 0 ? void 0 : _b.src) || subsIdx !== index)
                  setSubtitleTrack(index);
              muteNativeSubtitles();
          }
          else if (native.length)
              setNative(native, pref.text);
      }
      applyTracks();
      video.addEventListener('loadedmetadata', applyTracks);
      video.addEventListener('loadeddata', applyTracks);
      video.addEventListener('playing', applyTracks);
      if ((_b = video.audioTracks) === null || _b === void 0 ? void 0 : _b.addEventListener)
          video.audioTracks.addEventListener('addtrack', applyTracks);
      if ((_c = video.textTracks) === null || _c === void 0 ? void 0 : _c.addEventListener)
          video.textTracks.addEventListener('addtrack', applyTracks);
      for (var _i = 0, _d = [500, 1500, 4000]; _i < _d.length; _i++) {
          var delay = _d[_i];
          setTimeout(applyTracks, delay);
      }
      video.addEventListener('timeupdate', updateSubtitles);
      video.addEventListener('seeked', updateSubtitles);
      setInterval(function () { if (!video.paused && subsDefs && subsDefs.length)
          updateSubtitles(); }, 200);
  }
  function cycleSubtitles() {
      if (!subsDefs)
          subsDefs = pageSubtitleDefs();
      if (subsDefs.length) {
          var next = subsIdx + 1;
          if (next >= subsDefs.length)
              next = -1;
          remember('subtitles', next < 0 ? 'off' : trackKey(subsDefs[next], next));
          setSubtitleTrack(next);
          if (next >= 0)
              showOsd('Titulky: ' + (subsDefs[next].label || ('stopa ' + (next + 1))));
          else
              showOsd('Titulky: vypnuto');
          return;
      }
      cycleNativeSubtitles();
  }
  function cycleNativeSubtitles() {
      var lists = [];
      var t = getTrackLists().text;
      if (t)
          lists.push(t);
      var v = activeVideo();
      if (v && v.textTracks && lists.indexOf(v.textTracks) === -1)
          lists.push(v.textTracks);
      var primary = null;
      for (var i = 0; i < lists.length; i++) {
          var s = subtitleTracks(lists[i]);
          if (s.length) {
              primary = s;
              break;
          }
      }
      if (!primary) {
          showOsd('Žádné titulky');
          return;
      }
      var cur = -1;
      for (var j = 0; j < primary.length; j++) {
          if (primary[j].mode === 'showing') {
              cur = j;
              break;
          }
      }
      var next = cur + 1;
      remember('subtitles', next >= primary.length ? 'off' : trackKey(primary[next], next));
      setNative(primary, next);
      if (next < primary.length) {
          showOsd('Titulky: ' + trackName(primary[next], next));
      }
      else {
          showOsd('Titulky: vypnuto');
      }
  }
  function togglePlay() {
      var video = activeVideo();
      if (!video)
          return;
      if (video.paused) {
          var p = video.play();
          if (p && p.catch)
              p.catch(function () { });
      }
      else {
          video.pause();
      }
  }

  function submitSearch(input) {
      var q = (input.value || '').trim();
      if (!q)
          return;
      location.href = '/hledej/' + encodeURIComponent(q);
  }
  function suggestItems() {
      var boxes = document.querySelectorAll('.suggest, .suggest-wrapper');
      var raw = [];
      for (var b = 0; b < boxes.length; b++) {
          if (!isVisible(boxes[b]))
              continue;
          var nodes = boxes[b].querySelectorAll('a, li, [class*="suggest-item"], [class*="suggest__item"]');
          for (var i = 0; i < nodes.length; i++) {
              if (isVisible(nodes[i]) && raw.indexOf(nodes[i]) === -1)
                  raw.push(nodes[i]);
          }
      }
      var items = [];
      for (var j = 0; j < raw.length; j++) {
          var nested = false;
          for (var k = 0; k < raw.length; k++) {
              if (j !== k && raw[j].contains(raw[k])) {
                  nested = true;
                  break;
              }
          }
          if (!nested)
              items.push(raw[j]);
      }
      return items;
  }
  var lastSuggest = null;
  var hiddenNativeSuggest = [];
  function hideNativeSuggest(items, input) {
      for (var i = 0; i < items.length; i++) {
          var el = items[i];
          while (el.parentElement && !el.parentElement.contains(input)) {
              el = el.parentElement;
          }
          if (el && hiddenNativeSuggest.indexOf(el) === -1) {
              el.classList.add('pt-native-suggest-hidden');
              hiddenNativeSuggest.push(el);
          }
      }
  }
  function closeSuggestOverlay(refocus) {
      var box = document.getElementById('pt-suggest');
      if (box && box.parentElement)
          box.parentElement.removeChild(box);
      for (var i = 0; i < hiddenNativeSuggest.length; i++) {
          hiddenNativeSuggest[i].classList.remove('pt-native-suggest-hidden');
      }
      hiddenNativeSuggest = [];
      if (refocus) {
          var input = document.querySelector('input.video-search-phrase');
          if (input)
              focusEl(input);
      }
  }
  function openSuggestOverlay() {
      var input = document.querySelector('input.video-search-phrase');
      if (!input)
          return false;
      var live = suggestItems();
      var entries = [];
      for (var i = 0; i < live.length; i++) {
          var src = live[i];
          var link = src.tagName === 'A' ? src : (src.querySelector && src.querySelector('a'));
          entries.push({
              href: link && link.getAttribute('href'),
              text: (src.textContent || '').trim(),
              el: src,
          });
      }
      if (entries.length) {
          lastSuggest = { value: input.value, entries: entries };
      }
      else if (lastSuggest && lastSuggest.value === input.value) {
          entries = lastSuggest.entries;
      }
      if (!entries.length)
          return false;
      closeSuggestOverlay(false);
      if (live.length)
          hideNativeSuggest(live, input);
      var box = document.createElement('div');
      box.id = 'pt-suggest';
      for (var j = 0; j < entries.length; j++) {
          (function (entry) {
              var a = document.createElement('a');
              a.className = 'pt-suggest-item';
              a.href = entry.href || '#';
              a.textContent = entry.text;
              if (!entry.href) {
                  a.addEventListener('click', function (ev) {
                      ev.preventDefault();
                      if (entry.el && entry.el.click)
                          entry.el.click();
                  });
              }
              box.appendChild(a);
          })(entries[j]);
      }
      var r = input.getBoundingClientRect();
      box.style.left = r.left + 'px';
      box.style.top = (r.bottom + 4) + 'px';
      box.style.width = r.width + 'px';
      document.body.appendChild(box);
      input.blur();
      focusEl(box.firstChild);
      return true;
  }

  function onKeyDown(e) {
      var active = document.activeElement;
      var type = pageType();
      var video = activeVideo();
      var dialog = openDialog();
      var code = keyOf(e);
      if (!dialog && seriesKey(code, active)) {
          e.preventDefault();
          e.stopPropagation();
          return;
      }
      if (!dialog && (code === KEY$1.LEFT || code === KEY$1.RIGHT) && active instanceof HTMLInputElement &&
          active.classList.contains('video-search-phrase') && !e.shiftKey) {
          var all = active.selectionStart === 0 && active.selectionEnd === active.value.length &&
              document.getElementById('pt-language-switch');
          var edge = code === KEY$1.LEFT ? active.selectionEnd === 0 : active.selectionStart === active.value.length;
          var button = (edge || all) && document.getElementById(code === KEY$1.LEFT ? 'pt-language-switch' : 'pt-profile-switch');
          if (button) {
              e.preventDefault();
              e.stopPropagation();
              focusEl(button);
              return;
          }
      }
      var language = active && active.id === 'pt-language-switch';
      if (!dialog && active && (language || active.id === 'pt-profile-switch') &&
          (code === KEY$1.ENTER || code === KEY$1.BACK || code === KEY$1.LEFT || code === KEY$1.RIGHT || code === KEY$1.UP || code === KEY$1.DOWN)) {
          e.preventDefault();
          e.stopPropagation();
          var input = document.querySelector('input.video-search-phrase');
          if (code === KEY$1.ENTER && !e.repeat)
              active.click();
          if (code === (language ? KEY$1.RIGHT : KEY$1.LEFT) || code === KEY$1.BACK) {
              focusEl(input);
              if (input instanceof HTMLInputElement && document.getElementById('pt-language-switch'))
                  input.select();
          }
          if (code === KEY$1.DOWN)
              moveFocusRow(1, input);
          return;
      }
      switch (code) {
          case KEY$1.BACK:
              e.preventDefault();
              e.stopPropagation();
              if (dialog) {
                  var close = dialog.querySelector('.close-button');
                  if (close)
                      close.click();
              }
              else if (document.getElementById('pt-suggest')) {
                  closeSuggestOverlay(true);
              }
              else if (active && active.classList &&
                  active.classList.contains('video-search-phrase')) {
                  if (!openSuggestOverlay())
                      active.blur();
              }
              else if (active && active.id === 'pt-reco-pass') {
                  active.blur();
              }
              else if (document.body.classList.contains('pt-reco')) {
                  if (catalog.seriesQuery)
                      openReco(undefined, '');
                  else
                      closeReco();
              }
              else if (type === 'home' ||
                  (type === 'favorites' && location.pathname.indexOf('/oblibena-videa') === 0)) {
                  exitApp();
              }
              else {
                  history.back();
              }
              return;
          case KEY$1.UP:
          case KEY$1.DOWN:
              if (type === 'video' && !dialog) {
                  e.preventDefault();
                  if (code === KEY$1.UP && !e.repeat)
                      restartVideo();
                  return;
              }
              e.preventDefault();
              e.stopPropagation();
              if (active && active.classList &&
                  active.classList.contains('pt-suggest-item')) {
                  var item = active;
                  if (code === KEY$1.DOWN) {
                      if (item.nextElementSibling)
                          focusEl(item.nextElementSibling);
                  }
                  else if (item.previousElementSibling) {
                      focusEl(item.previousElementSibling);
                  }
                  else {
                      closeSuggestOverlay(true);
                  }
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('pt-reco-card')) {
                  recoNavVertical(active, code === KEY$1.DOWN ? 1 : -1);
                  return;
              }
              if (code === KEY$1.DOWN &&
                  active && active.classList &&
                  active.classList.contains('video-search-phrase') &&
                  openSuggestOverlay()) {
                  return;
              }
              moveFocusRow(code === KEY$1.DOWN ? 1 : -1);
              return;
          case KEY$1.LEFT:
          case KEY$1.RIGHT:
              if (type === 'video' && !dialog) {
                  e.preventDefault();
                  seek(code === KEY$1.RIGHT ? SEEK_STEP_SECONDS : -SEEK_STEP_SECONDS);
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('pt-suggest-item')) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('pt-reco-card')) {
                  e.preventDefault();
                  e.stopPropagation();
                  recoNavHorizontal(active, code === KEY$1.RIGHT ? 1 : -1);
                  return;
              }
              if (active && active.tagName !== 'INPUT') {
                  e.preventDefault();
                  e.stopPropagation();
                  moveFocus(code === KEY$1.RIGHT ? 1 : -1);
              }
              return;
          case KEY$1.ENTER:
              if (type === 'video' && !dialog) {
                  e.preventDefault();
                  togglePlay();
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('pt-reco-return')) {
                  e.preventDefault();
                  e.stopPropagation();
                  closeReco();
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('pt-suggest-item')) {
                  e.preventDefault();
                  e.stopPropagation();
                  active.click();
                  return;
              }
              if (active && active.classList &&
                  active.classList.contains('video-search-phrase')) {
                  e.preventDefault();
                  e.stopPropagation();
                  var input = active;
                  if (document.body.classList.contains('pt-reco') && catalog.seriesQuery !== null) {
                      openReco(undefined, input.value.trim());
                  }
                  else
                      submitSearch(input);
                  return;
              }
              if (active && active.closest &&
                  active.closest('.video-favorite')) {
                  e.preventDefault();
                  e.stopPropagation();
                  var heart = active;
                  var heartVideo_1 = ownerVideoLink(heart);
                  markExisting();
                  var preBoxes = snapshotBoxes();
                  heart.click();
                  autoResolveFavDialog(preBoxes, heart, function (liked) {
                      noteFavoriteToggle(heartVideo_1, liked);
                  });
              }
              return;
          case KEY$1.MEDIA_PLAY_PAUSE:
              togglePlay();
              break;
          case KEY$1.MEDIA_PLAY:
              if (video)
                  video.play();
              break;
          case KEY$1.MEDIA_PAUSE:
              if (video)
                  video.pause();
              break;
          case KEY$1.MEDIA_STOP:
              if (video) {
                  video.pause();
                  video.currentTime = 0;
              }
              break;
          case KEY$1.MEDIA_FAST_FORWARD:
              seek(SEEK_STEP_SECONDS);
              break;
          case KEY$1.MEDIA_REWIND:
              seek(-SEEK_STEP_SECONDS);
              break;
          case KEY$1.CHANNEL_UP:
              if (!video)
                  return;
              cycleAudio();
              break;
          case KEY$1.CHANNEL_DOWN:
              if (!video)
                  return;
              cycleSubtitles();
              break;
          default:
              return;
      }
      e.preventDefault();
      e.stopPropagation();
  }

  function tryEpisodeSearch(ctx, interacted) {
      var _a;
      var series = ctx.series, query = ctx.query;
      var listing = document.getElementById('snippet-videoListing-videoListingWrapper');
      if (!ctx.auto || !series || !listing)
          return;
      saveSearchContext(ctx, query, { series: series });
      if (interacted || location.search || document.querySelector('.pt-best'))
          return;
      var index = series.queries.indexOf(query);
      if (index < 0)
          return;
      var next = series.queries[index + 1];
      if (!next) {
          var notice = document.createElement('p');
          notice.className = 'pt-series-message pt-no-episode';
          notice.textContent = 'Tento díl se nepodařilo najít. Zkus upravit název ve vyhledávání.';
          (_a = listing.parentNode) === null || _a === void 0 ? void 0 : _a.insertBefore(notice, listing);
          return;
      }
      var cancelled = false;
      var cancel = function () { cancelled = true; };
      var events = ['keydown', 'click', 'input', 'pagehide'];
      for (var _i = 0, events_1 = events; _i < events_1.length; _i++) {
          var event = events_1[_i];
          window.addEventListener(event, cancel, true);
      }
      setTimeout(function () {
          scrapeAcquire(function (done) {
              for (var _i = 0, events_2 = events; _i < events_2.length; _i++) {
                  var event = events_2[_i];
                  window.removeEventListener(event, cancel, true);
              }
              done(0);
              if (cancelled || document.querySelector('.pt-best') || !document.body.contains(listing))
                  return;
              saveSearchContext(ctx, next, { auto: true, series: series });
              location.replace('/hledej/' + encodeURIComponent(next));
          }, 'user');
      }, 350);
  }

  function tidyAccountBar() {
      var items = document.querySelectorAll('.header__links li');
      for (var i = 0; i < items.length; i++) {
          var item = items[i];
          var text = (item.textContent || '').toLowerCase();
          if (text.indexOf('premium') !== -1 || /\d+\s*dn/.test(text) ||
              !text.replace(/\s+/g, '')) {
              item.style.display = 'none';
              continue;
          }
          var a = item.querySelector('a, button');
          var href = a ? (a.getAttribute('href') || '') : '';
          if (/odhl|logout|sign-?out|profil|ucet|\u00fa\u010det/.test(text + ' ' + href)) {
              item.style.display = 'none';
          }
      }
      var links = document.querySelectorAll('.header a, .header button, .top-bar a, .top-bar button');
      for (var j = 0; j < links.length; j++) {
          var t = (links[j].textContent || '').trim().toLowerCase();
          if (/prodlou/.test(t) && !/\d+\s*dn/.test(t))
              links[j].style.display = 'none';
      }
      var lists = document.querySelectorAll('.header__links');
      for (var k = 0; k < lists.length; k++) {
          var kids = lists[k].children;
          var anyVisible = false;
          for (var m = 0; m < kids.length; m++) {
              if (kids[m].style.display !== 'none') {
                  anyVisible = true;
                  break;
              }
          }
          lists[k].style.display = anyVisible ? '' : 'none';
      }
      hideEmptyHeaderBoxes();
  }
  function hasPaintedBox(cs) {
      var bg = cs.backgroundColor;
      if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg))
          return true;
      if (cs.backgroundImage && cs.backgroundImage !== 'none')
          return true;
      var sides = ['top', 'right', 'bottom', 'left'];
      for (var i = 0; i < sides.length; i++) {
          if (parseFloat(cs.getPropertyValue('border-' + sides[i] + '-width')) > 0 &&
              cs.getPropertyValue('border-' + sides[i] + '-style') !== 'none')
              return true;
      }
      return false;
  }
  function hasVisibleContent(el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var n;
      while ((n = walker.nextNode())) {
          if (!/\S/.test(n.nodeValue || ''))
              continue;
          var p = n.parentElement;
          if (!p || p.nodeType !== 1 || getComputedStyle(p).visibility === 'hidden')
              continue;
          var range = document.createRange();
          range.selectNodeContents(n);
          var rr = range.getBoundingClientRect();
          if (rr.width > 0 && rr.height > 0)
              return true;
      }
      var ctrls = el.querySelectorAll('input:not([type=hidden]), select, textarea, video');
      for (var i = 0; i < ctrls.length; i++) {
          if (isVisible(ctrls[i]))
              return true;
      }
      return false;
  }
  function hideEmptyHeaderBoxes() {
      var header = document.querySelector('.header');
      if (!header)
          return;
      var input = document.querySelector('input.video-search-phrase');
      var switchRow = header.querySelector('.pt-switch-row');
      var all = header.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
          var el = all[i];
          if ('ownerSVGElement' in el || el.tagName.toLowerCase() === 'svg')
              continue;
          if (el.style.display === 'none')
              continue;
          if (input && (el === input || el.contains(input) || input.contains(el)))
              continue;
          if (switchRow && (el.contains(switchRow) || switchRow.contains(el)))
              continue;
          if (el.closest('#pt-suggest, #pt-profile-switch, #pt-language-switch'))
              continue;
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height)
              continue;
          var cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || !hasPaintedBox(cs))
              continue;
          if (!hasVisibleContent(el))
              el.style.display = 'none';
      }
  }
  function tidyFavoritesLayout() {
      var link = document.querySelector('a.video--link');
      if (!link)
          return false;
      var wrapper = (link.closest && link.closest('.video-wrapper')) || link;
      var main = document.querySelector('main') || document.body;
      if (!main.contains(wrapper))
          return true;
      if (wrapper.parentElement)
          wrapper.parentElement.classList.add('pt-fav-grid');
      var el = wrapper.parentElement;
      while (el && el !== main && el !== document.body) {
          if (!el.parentElement)
              break;
          var sibs = el.parentElement.children;
          for (var i = 0; i < sibs.length; i++) {
              var sib = sibs[i];
              if (sib === el)
                  continue;
              if (sib.querySelector('a.video--link') || sib.querySelector('input.video-search-phrase') ||
                  sib.querySelector('.pagination-item') ||
                  (sib.classList && sib.classList.contains('pagination')) ||
                  sib.id === 'pt-reco' || sib.querySelector('#pt-reco') ||
                  sib.id === 'pt-history')
                  continue;
              sib.style.display = 'none';
          }
          el.style.width = '100%';
          el.style.maxWidth = 'none';
          el = el.parentElement;
      }
      return true;
  }
  function watchedPath() {
      try {
          var stored = sessionStorage.getItem('pt-watched-path');
          if (stored)
              return stored;
      }
      catch (e) { }
      var links = document.querySelectorAll('a[href^="/"]');
      for (var i = 0; i < links.length; i++) {
          if (links[i].classList.contains('pt-switch'))
              continue;
          if (/pr[áa]v[ěe]\s+sledovan/i.test(links[i].textContent || '')) {
              var path = links[i].getAttribute('href');
              if (!path)
                  continue;
              try {
                  sessionStorage.setItem('pt-watched-path', path);
              }
              catch (e) { }
              return path;
          }
      }
      return null;
  }
  function makeSwitch(label, href) {
      var el = document.createElement(href ? 'a' : 'span');
      el.className = 'pt-switch' + (href ? '' : ' pt-switch--active');
      if (href)
          el.setAttribute('href', href);
      el.textContent = label;
      return el;
  }
  function addSwitchButton() {
      if (document.querySelector('.pt-switch-row'))
          return;
      var header = document.querySelector('.header');
      if (!header)
          return;
      var onFavorites = location.pathname.indexOf('/oblibena-videa') === 0;
      var row = document.createElement('div');
      row.className = 'pt-switch-row';
      row.appendChild(makeSwitch('Oblíbená videa', onFavorites ? null : '/oblibena-videa/'));
      var wp = onFavorites ? watchedPath() : null;
      if (!onFavorites) {
          row.appendChild(makeSwitch('Právě sledované uživateli', null));
      }
      else if (wp) {
          row.appendChild(makeSwitch('Právě sledované uživateli', wp));
      }
      var reco = makeSwitch('Filmy', '#filmy');
      reco.classList.add('pt-reco-switch');
      reco.addEventListener('click', function (ev) {
          ev.preventDefault();
          clearRecoPos();
          openReco();
      });
      row.appendChild(reco);
      var series = makeSwitch('Seriály', '#serialy');
      series.classList.add('pt-series-switch');
      series.addEventListener('click', function (ev) {
          ev.preventDefault();
          clearRecoPos();
          openReco(undefined, '');
      });
      row.appendChild(series);
      header.appendChild(row);
      if (document.body.classList.contains('pt-reco'))
          activateRecoSwitch();
  }
  function placeFavorites() {
      var links = document.querySelectorAll('a.video--link');
      for (var i = 0; i < links.length; i++) {
          var wrap = (links[i].closest && links[i].closest('.video-wrapper')) || links[i];
          var fav = wrap.querySelector('.video-favorite:not(.pt-fav-tag)');
          if (!fav)
              continue;
          var header = links[i].querySelector('.video__header');
          if (!header)
              continue;
          fav.classList.add('pt-fav-tag');
          header.appendChild(fav);
          var ref = header.querySelector('.video__tag--time') ||
              header.querySelector('.video__tag');
          if (ref) {
              var cs = getComputedStyle(ref);
              fav.style.background = cs.backgroundColor;
              fav.style.borderRadius = cs.borderRadius;
              fav.style.color = cs.color;
              fav.style.fontSize = cs.fontSize;
              fav.style.padding = cs.padding;
          }
      }
  }
  function moveTimeFilters() {
      if (location.pathname.indexOf('/oblibena-videa') === 0)
          return;
      var row = document.querySelector('.pt-switch-row');
      if (!row)
          return;
      var group = row.querySelector('.pt-filter-group');
      if (group && group.children.length >= 3)
          return;
      var nodes = document.querySelectorAll('main a, main button, main label, main span, main strong');
      for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (el.classList.contains('pt-filter'))
              continue;
          if (el.closest && el.closest('.pt-filter-group'))
              continue;
          var t = (el.textContent || '').trim();
          if (!/^(24\s*hodin|7\s*dn[íi]|14\s*dn[íi])$/i.test(t))
              continue;
          if (el.querySelector && el.querySelector('a, button, span, strong'))
              continue;
          if (!group) {
              group = document.createElement('div');
              group.className = 'pt-filter-group';
              row.appendChild(group);
          }
          el.classList.add('pt-filter');
          group.appendChild(el);
      }
      if (group)
          markActiveFilter(group);
  }
  function markActiveFilter(group) {
      var btns = group.querySelectorAll('.pt-filter');
      var active = null;
      for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          b.classList.remove('pt-filter--active');
          if (/(^|\s)(active|is-active|selected|current)(\s|$)/.test(b.className)) {
              active = b;
          }
          else if (b.tagName !== 'A' && b.tagName !== 'BUTTON') {
              if (!active)
                  active = b;
          }
          else if (b.getAttribute('href')) {
              try {
                  var u = new URL(b.getAttribute('href'), location.href);
                  if (u.pathname === location.pathname && u.search === location.search && location.search) {
                      active = b;
                  }
              }
              catch (e) { }
          }
      }
      if (!active && !location.search && btns.length)
          active = btns[0];
      if (active)
          active.classList.add('pt-filter--active');
  }
  function alignPremiumToSearch() {
      var input = document.querySelector('input.video-search-phrase');
      var links = document.querySelector('.header__links');
      if (!input || !links)
          return;
      var item = null;
      var lis = links.querySelectorAll('li');
      for (var i = 0; i < lis.length; i++) {
          if (isVisible(lis[i])) {
              item = lis[i];
              break;
          }
      }
      var box = item ? (item.querySelector('a, button') || item) : links;
      var r = box.getBoundingClientRect();
      var ir = (document.getElementById('pt-profile-switch') || input).getBoundingClientRect();
      if (!r.width || !ir.width)
          return;
      var d = Math.round(r.right - ir.right);
      if (d) {
          links.style.marginRight =
              ((parseFloat(getComputedStyle(links).marginRight) || 0) + d) + 'px';
      }
  }
  function alignPagination() {
      var grid = document.querySelector('.pt-fav-grid, .video-listing');
      var pag = document.querySelector('.pagination');
      if (!grid || !pag || !isVisible(pag))
          return;
      var first = grid.querySelector('.video-wrapper') || grid.firstElementChild;
      if (!first)
          return;
      var g = grid.getBoundingClientRect();
      var left = first.getBoundingClientRect().left;
      var inset = left - g.left;
      var p = pag.getBoundingClientRect();
      if (!p.width)
          return;
      var dl = Math.round(left - p.left);
      if (dl) {
          pag.style.marginLeft =
              ((parseFloat(getComputedStyle(pag).marginLeft) || 0) + dl) + 'px';
      }
      var dr = Math.round(p.right - (g.right - inset));
      if (dr) {
          pag.style.marginRight =
              ((parseFloat(getComputedStyle(pag).marginRight) || 0) + dr) + 'px';
      }
  }

  function isAppLaunch() {
      try {
          if (sessionStorage.getItem('pt-launched'))
              return false;
          sessionStorage.setItem('pt-launched', '1');
          return true;
      }
      catch (e) {
          return false;
      }
  }
  function autofocus(type) {
      if (document.body.classList.contains('pt-reco'))
          return;
      if (type === 'home') {
          focusEl(document.querySelector('input.video-search-phrase'));
      }
      else if (type === 'favorites') {
          focusEl(firstVideoLink() || document.querySelector('input.video-search-phrase'));
      }
  }
  var initialSearchFocus = null;
  var searchInteracted = false;
  function refreshSearchResults() {
      var _a;
      injectBestPick();
      if (searchInteracted)
          return;
      var first = document.querySelector('.video-wrapper.pt-best a.video--link') ||
          (!((_a = readSearchContext()) === null || _a === void 0 ? void 0 : _a.series) && document.querySelector('#snippet-videoListing-videoListingWrapper a.video--link')) ||
          document.querySelector('input.video-search-phrase');
      if (first && first !== initialSearchFocus) {
          initialSearchFocus = first;
          focusEl(first);
      }
  }
  function layoutSettled(type) {
      var input = document.querySelector('input.video-search-phrase');
      if (type === 'favorites') {
          if (document.body.classList.contains('pt-reco'))
              return !!input && !recoRestoring;
          var tidy = tidyFavoritesLayout();
          if (tidy)
              renderHistory();
          moveTimeFilters();
          placeFavorites();
          alignPagination();
          return !!input && tidy;
      }
      if (type === 'search') {
          var info = movieInfoStep();
          var picked = info && injectBestPick();
          placeFavorites();
          syncBestHeart();
          alignPagination();
          return !!input && picked && info;
      }
      if (type === 'home') {
          alignPremiumToSearch();
          return !!input;
      }
      return true;
  }
  var autofocused = false;
  function autofocusOnce(type) {
      if (autofocused)
          return;
      autofocused = true;
      autofocus(type);
  }
  var BLOCKED_RETRY_S = (window.__PT_SCRAPE__ && window.__PT_SCRAPE__.blockedRetry) || 15;
  var BLOCKED_MAX_RETRIES = 5;
  var BLOCKED_KEY = 'pt-search-retries';
  function handleBlockedSearch() {
      var retries = 0;
      try {
          retries = parseInt(sessionStorage.getItem(BLOCKED_KEY) || '0', 10) || 0;
      }
      catch (e) { }
      if (document.getElementById('snippet-videoListing-videoListingWrapper')) {
          try {
              sessionStorage.removeItem(BLOCKED_KEY);
          }
          catch (e) { }
          return;
      }
      if (document.getElementById('pt-blocked'))
          return;
      var box = document.createElement('div');
      box.id = 'pt-blocked';
      var h = document.createElement('p');
      h.className = 'pt-blocked-title';
      h.textContent = 'Příliš mnoho požadavků na prehrajto.cz';
      var sub = document.createElement('p');
      sub.className = 'pt-blocked-sub';
      box.appendChild(h);
      box.appendChild(sub);
      (document.querySelector('main') || document.body).appendChild(box);
      if (retries >= BLOCKED_MAX_RETRIES) {
          sub.textContent = 'Web teď vyhledávání omezuje. Zkus to prosím za chvíli znovu.';
          return;
      }
      var left = BLOCKED_RETRY_S;
      var tick = function () {
          sub.textContent = 'Web teď vyhledávání omezuje – zkusím to znovu za ' + left + ' s.';
          if (left-- <= 0) {
              try {
                  sessionStorage.setItem(BLOCKED_KEY, String(retries + 1));
              }
              catch (e) { }
              location.reload();
              return;
          }
          setTimeout(tick, 1000);
      };
      tick();
  }
  function revealPage(type) {
      tidyAccountBar();
      if (type === 'search') {
          refreshSearchResults();
          handleBlockedSearch();
          var ctx = readSearchContext();
          if (ctx === null || ctx === void 0 ? void 0 : ctx.series)
              tryEpisodeSearch(ctx, searchInteracted);
          else
              tryAlternateSearch();
      }
      else if (document.querySelector('input.video-search-phrase')) {
          autofocusOnce(type);
      }
      document.body.classList.add('pt-ready');
      document.documentElement.classList.remove('pt-loading');
  }
  function revealWhenSettled(type) {
      if (type === 'search') {
          var events_2 = ['keydown', 'mousedown', 'click', 'input'];
          var stop_1 = function () {
              searchInteracted = true;
              initialSearchFocus = null;
              for (var _i = 0, events_3 = events_2; _i < events_3.length; _i++) {
                  var event = events_3[_i];
                  window.removeEventListener(event, stop_1, true);
              }
          };
          for (var _i = 0, events_1 = events_2; _i < events_1.length; _i++) {
              var event = events_1[_i];
              window.addEventListener(event, stop_1, true);
          }
      }
      var start = Date.now();
      var max = document.body.classList.contains('pt-reco') ? 3000 : 1500;
      var stable = 0;
      (function step() {
          var done = true;
          try {
              done = layoutSettled(type);
          }
          catch (e) { }
          stable = done ? stable + 1 : 0;
          if (stable >= 2 || Date.now() - start > max) {
              revealPage(type);
              return;
          }
          setTimeout(step, 50);
      })();
  }

  var CUSTOM_CSS = "/*\n * Funkční styly aplikace TizenPrehrajTo (režimy stránek, fokus, fullscreen player).\n * Vlastní vizuální úpravy patří do userStyles.css, ne sem.\n *\n * Jednotná paleta ovládacích prvků (CSS proměnné nejsou kvůli starším\n * Tizenům – hodnoty držet synchronní ručně):\n *   pozadí tlačítek  #333\n *   rámeček          2px solid #777\n *   text             #fff\n *   akcent (aktivní) #ffb400, text na akcentu #000\n *   border-radius    8px\n *   fokus/hover      outline 4px solid #ffb400, offset 2px\n */\n\n/* ===== Globální ===== */\n/* všude border-box a rozměry v px (TV renderuje vždy 1920×1080) */\nhtml {\n  box-sizing: border-box;\n}\n\n*,\n*:before,\n*:after {\n  box-sizing: inherit;\n}\n\n/* Načítání a přechody stránek: dokud skript neusadí layout, je vidět\n   jen tmavé pozadí (html.pt-loading + body bez .pt-ready), pak se obsah\n   plynule prolne. Při odchodu ze stránky skript vrátí html.pt-loading\n   a obsah se rychle ztratí do pozadí. Barva = pozadí tmavého webu. */\nhtml.pt-loading {\n  background: #1a1a1a !important;\n}\n\nbody:not(.pt-ready),\nhtml.pt-loading body {\n  opacity: 0 !important;\n}\n\nbody.pt-ready {\n  opacity: 1;\n  transition: opacity 0.25s ease-out;\n}\n\nhtml.pt-loading body.pt-ready {\n  transition-duration: 0.15s;\n}\n\n/* srdíčko „přidat do oblíbených“ – skript ho přesouvá z thumbnailu do\n   řádku štítků pod ním (úplně vpravo); background/radius kopíruje ze\n   štítku s délkou videa */\nbody.pt-search .video__header .video-favorite,\nbody.pt-favorites .video__header .video-favorite {\n  position: static !important;\n  margin: 5px 0 0 8px !important;\n  justify-content: center;\n}\n\nbody.pt-search .video__header .video-favorite a,\nbody.pt-favorites .video__header .video-favorite a,\nbody.pt-search .video__header .video-favorite button,\nbody.pt-favorites .video__header .video-favorite button {\n  background: transparent !important;\n  border: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  color: inherit !important;\n  font-size: inherit !important;\n  line-height: 1;\n  display: inline-flex;\n  align-items: center;\n}\n\n/* všechny štítky pod thumbnailem (délka, lajky, velikost i srdíčko)\n   mají stejnou výšku */\nbody.pt-search .video__header .video__tag,\nbody.pt-favorites .video__header .video__tag,\nbody.pt-search .video__header .video-favorite,\nbody.pt-favorites .video__header .video-favorite {\n  height: 36px;\n  box-sizing: border-box;\n  display: inline-flex !important;\n  align-items: center;\n}\n\n/* štítky uvnitř skupiny vpravo nesmí dědit horní odsazení řádku */\nbody.pt-search .video__header .video__tag--others .video__tag,\nbody.pt-favorites .video__header .video__tag--others .video__tag {\n  margin-top: 0 !important;\n}\n\n/* srdíčko „přidat do oblíbených“ – fokus šipkou dolů z videa */\nbody.pt-search .video-favorite:focus,\nbody.pt-favorites .video-favorite:focus,\nbody.pt-search .video-favorite :focus,\nbody.pt-favorites .video-favorite :focus {\n  outline: 4px solid #ffb400 !important;\n  outline-offset: 2px;\n  border-radius: 4px;\n}\n\n/* dialog výběru seznamů po kliknutí na srdíčko vyřizuje skript sám\n   (odklikne checkbox) – nemá ani probliknout; visibility (ne display)\n   kvůli zachování layoutu pro detekci checkboxů */\nbody.pt-fav-auto .reveal-overlay,\nbody.pt-fav-auto .reveal,\nbody.pt-fav-auto .dialog,\nbody.pt-fav-auto .modal,\nbody.pt-fav-auto [class*=\"popup\"],\nbody.pt-fav-auto [class*=\"tooltip\"] {\n  visibility: hidden !important;\n}\n\n/* jednou obsloužený dialog/popover zůstává neviditelný napořád –\n   visibility (ne display), aby mu zůstal layout pro příští detekci */\n.pt-fav-dialog {\n  visibility: hidden !important;\n}\n\n/* OSD hláška (přepínání zvuku/titulků) */\n#pt-osd {\n  position: fixed;\n  left: 50%;\n  bottom: 86px;\n  transform: translateX(-50%);\n  z-index: 9500;\n  background: rgba(0, 0, 0, 0.75);\n  color: #fff;\n  font-size: 22px;\n  padding: 10px 22px;\n  border-radius: 8px;\n  opacity: 0;\n  pointer-events: none;\n  transition: opacity 0.2s;\n}\n\n#pt-osd.pt-osd--visible {\n  opacity: 1;\n}\n\n/* vlastní našeptávač (#pt-suggest) – kopie nabídky webu s reálně\n   fokusovatelnými položkami; fokus musí z inputu odejít, jinak OK\n   na TV jen znovu otevře klávesnici */\n#pt-suggest {\n  position: fixed;\n  z-index: 9600;\n  background: #333;\n  border: 2px solid #777;\n  border-radius: 8px;\n  max-height: 648px;\n  overflow: auto;\n  padding: 5px 0;\n}\n\n/* nativní dropdown webu je po dobu otevřeného overlaye schovaný,\n   aby pod ním neprosvítal (třídu přidává/odebírá skript) */\n.pt-native-suggest-hidden {\n  visibility: hidden !important;\n}\n\n.pt-suggest-item {\n  display: block;\n  padding: 8px 16px;\n  color: #fff;\n  font-size: 20px;\n  text-decoration: none;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.pt-suggest-item:focus {\n  outline: none;\n  background: #ffb400;\n  color: #000;\n}\n\n#feedback,\n.popup,\n.nav--mobile,\n.button--menu,\nfooter.footer {\n  display: none !important;\n}\n\n/* jednotný fokus/hover pro všechny ovládací prvky */\ninput.video-search-phrase:focus,\n.header__links a:focus,\n.button--filters:focus,\n.button--filters:hover,\n.filters-group__item:focus,\n.dialog a:focus,\n.dialog button:focus,\n.dialog input:focus,\n.pagination a:focus,\n.pagination a:hover,\na.pt-switch:focus,\na.pt-switch:hover,\n.pt-reco-return:focus,\n.pt-reco-return:hover,\n.pt-filter:focus,\n.pt-filter:hover {\n  outline: 4px solid #ffb400 !important;\n  outline-offset: 2px;\n}\n\na.video--link:focus {\n  outline: 4px solid #ffb400 !important;\n  outline-offset: 2px;\n  border-radius: 8px;\n}\n\n/* ===== Domovská stránka – stejná hlavička jako na oblíbených ===== */\nbody.pt-home .logo,\nbody.pt-home .nav,\nbody.pt-home .top-bar-left,\nbody.pt-home main .section,\nbody.pt-home #switch-theme-form,\nbody.pt-home .header a[href=\"#registration\"],\nbody.pt-home .header a[href=\"/profil/nahrat-soubor\"] {\n  display: none !important;\n}\n\nbody.pt-home .grid-container {\n  max-width: none !important;\n  width: 100% !important;\n  padding-left: 24px !important;\n  padding-right: 24px !important;\n}\n\nbody.pt-home .top-bar {\n  background: transparent !important;\n}\n\nbody.pt-home .top-bar-right,\nbody.pt-home .suggest-wrapper,\nbody.pt-home .suggest,\nbody.pt-home .form-search,\nbody.pt-home .form__group--search {\n  width: 100% !important;\n  max-width: none !important;\n  float: none !important;\n}\n\nbody.pt-home input.video-search-phrase {\n  width: 100% !important;\n}\n\nbody.pt-home .header__section {\n  display: block !important;\n}\n\nbody.pt-home .header__links {\n  justify-content: flex-end;\n  background: transparent !important;\n}\n\n/* ===== Výsledky vyhledávání – vyhledávání + filtry + videa ===== */\nbody.pt-search .logo,\nbody.pt-search .nav,\nbody.pt-search #switch-theme-form,\nbody.pt-search .header__section.show-for-large,\nbody.pt-search main > .grid-x:not(:last-child) h1 {\n  display: none !important;\n}\n\n/* obsah přes celou šířku obrazovky (web omezuje .page na 1184 px) */\nbody.pt-search .page,\nbody.pt-favorites .page {\n  max-width: none !important;\n  width: 100% !important;\n  margin: 0 !important;\n}\n\nbody.pt-search .grid-container {\n  max-width: none !important;\n  width: 100% !important;\n  padding-left: 24px !important;\n  padding-right: 24px !important;\n}\n\n/* vyhledávání přes celou šířku (logo je schované) */\nbody.pt-search .top-bar-left {\n  display: none !important;\n}\n\nbody.pt-search .top-bar-right,\nbody.pt-search .suggest-wrapper,\nbody.pt-search .suggest,\nbody.pt-search .form-search,\nbody.pt-search .form__group--search {\n  width: 100% !important;\n  max-width: none !important;\n  float: none !important;\n}\n\nbody.pt-search input.video-search-phrase {\n  width: 100% !important;\n}\n\n/* tlačítko filtrů ve výsledcích – stejné žluté zvýraznění jako\n   aktivní přepínač/filtr na oblíbených */\nbody.pt-search .button--filters {\n  background: #ffb400 !important;\n  border: 2px solid #ffb400 !important;\n  border-radius: 8px;\n  color: #000 !important;\n  /* proporce jako přepínače na oblíbených (.pt-switch) */\n  font-size: 18px !important;\n  line-height: 1.2 !important;\n  padding: 6px 20px !important;\n  margin: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n}\n\n/* ikonka filtru pryč – stačí text, jako u ostatních tlačítek */\nbody.pt-search .button--filters img,\nbody.pt-search .button--filters svg,\nbody.pt-search .button--filters .icon {\n  display: none !important;\n}\n\nbody.pt-search .button--filters:focus {\n  outline: 4px solid #ffb400 !important;\n  outline-offset: 3px;\n}\n\n/* Přepínač režimu vedle vyhledávání. V jednoduché hlavičce je přímo za polem. */\n.header .pt-profile-bar {\n  position: relative;\n  box-sizing: border-box;\n  padding-right: 166px !important;\n  min-height: 50px;\n}\n\nbody .header input.video-search-phrase.pt-profile-input {\n  width: calc(100% - 166px) !important;\n  display: inline-block;\n  vertical-align: middle;\n}\n\n#pt-profile-switch {\n  display: inline-flex;\n  position: relative;\n  z-index: 101;\n  box-sizing: border-box;\n  vertical-align: middle;\n  align-items: center;\n  justify-content: space-around;\n  margin: 0 0 0 16px;\n  padding: 3px;\n  width: 150px;\n  height: 50px;\n  background: #2e2e2e;\n  border: 2px solid #838383;\n  border-radius: 25px;\n  cursor: pointer;\n}\n\n.pt-profile-bar > #pt-profile-switch {\n  position: absolute;\n  right: 0;\n  top: 50%;\n  margin: -25px 0 0;\n}\n\n#pt-profile-switch:before {\n  content: \"\";\n  position: absolute;\n  left: 3px;\n  top: 3px;\n  width: 70px;\n  height: 40px;\n  background: #ffba00;\n  border-radius: 20px;\n  transition: transform .16s ease;\n}\n\n#pt-profile-switch[aria-checked=\"true\"]:before {\n  transform: translateX(100%);\n}\n\n#pt-profile-switch svg {\n  position: relative;\n  width: 35px;\n  height: 35px;\n  color: white;\n}\n\n#pt-profile-switch[aria-checked=\"false\"] svg:first-child,\n#pt-profile-switch[aria-checked=\"true\"] svg:last-child {\n  color: #101010;\n}\n\n#pt-profile-switch:hover,\n#pt-profile-switch:focus {\n  outline: none !important;\n  border-color: #fff;\n  box-shadow: 0 0 0 3px #fff;\n}\n\n.header .pt-language-bar {\n  padding-left: 112px !important;\n}\n\nbody .header input.video-search-phrase.pt-profile-input.pt-language-input {\n  width: calc(100% - 278px) !important;\n}\n\n#pt-language-switch {\n  display: inline-flex;\n  position: relative;\n  z-index: 101;\n  box-sizing: border-box;\n  vertical-align: middle;\n  align-items: center;\n  justify-content: center;\n  width: 96px;\n  height: 50px;\n  margin: 0 16px 0 0;\n  padding: 0;\n  border: 2px solid #838383;\n  border-radius: 25px;\n  background: #2e2e2e;\n  color: #fff;\n  font-size: 19px;\n  font-weight: bold;\n  cursor: pointer;\n}\n\n.pt-language-bar > #pt-language-switch {\n  position: absolute;\n  left: 0;\n  top: 50%;\n  margin: -25px 0 0;\n}\n\n#pt-language-switch svg {\n  margin-right: 8px;\n}\n\n#pt-language-switch:hover,\n#pt-language-switch:focus {\n  background: #ffb400;\n  border-color: #ffb400;\n  color: #121212;\n  outline: none;\n}\n\n/* ===== Oblíbená videa (výchozí stránka) – search + premium + videa ===== */\nbody.pt-favorites .logo,\nbody.pt-favorites .nav,\nbody.pt-favorites .top-bar-left,\nbody.pt-favorites #switch-theme-form,\nbody.pt-favorites .section__header,\nbody.pt-favorites .breadcrumbs {\n  display: none !important;\n}\n\nbody.pt-favorites .grid-container {\n  max-width: none !important;\n  width: 100% !important;\n  padding-left: 24px !important;\n  padding-right: 24px !important;\n}\n\nbody.pt-favorites .top-bar-right,\nbody.pt-favorites .suggest-wrapper,\nbody.pt-favorites .suggest,\nbody.pt-favorites .form-search,\nbody.pt-favorites .form__group--search {\n  width: 100% !important;\n  max-width: none !important;\n  float: none !important;\n}\n\nbody.pt-favorites input.video-search-phrase {\n  width: 100% !important;\n}\n\n/* premium info v liště – stejný šedý box jako ostatní prvky,\n   pravou hranou zarovnaný na search (dorovnává skript) */\nbody.pt-favorites .header__links {\n  justify-content: flex-end;\n}\n\nbody.pt-favorites .header__links li a,\nbody.pt-favorites .header__links li button,\nbody.pt-home .header__links li a,\nbody.pt-home .header__links li button {\n  display: inline-flex;\n  align-items: center;\n  padding: 6px 20px;\n  background: #333;\n  color: #fff !important;\n  border: 2px solid #777;\n  border-radius: 8px;\n  text-decoration: none;\n}\n\n/* přepínač Oblíbená videa / Právě sledovaná pod vyhledáváním\n   (stejná mezera nad i pod – dole přičti 8px margin karty videa,\n   obsah stránky nemá vlastní horní odsazení) */\nbody.pt-favorites .pt-switch-row {\n  position: relative;\n  display: flex;\n  justify-content: center;\n  margin: 16px 0 24px;\n}\n\n/* mezera mezi přepínači (flex gap staré Tizen Chromium neumí) */\nbody.pt-favorites .pt-switch-row > .pt-switch {\n  margin: 0 8px;\n}\n\n/* v doporučeních odsazení dělá #pt-reco + nadpis řady */\nbody.pt-reco .pt-switch-row {\n  margin-bottom: 8px;\n}\n\n/* filtry doby (\"24 hodin\", \"7 dní\", \"14 dní\") přesunuté z právě\n   sledovaných – vpravo na úrovni přepínače, vzhled jako tlačítka */\nbody.pt-favorites .pt-filter-group {\n  position: absolute;\n  right: 24px;\n  top: 50%;\n  transform: translateY(-50%);\n  display: flex;\n  align-items: center;\n}\n\nbody.pt-favorites .pt-filter-group .pt-filter + .pt-filter {\n  margin-left: 12px;\n}\n\nbody.pt-favorites .pt-filter-group .pt-filter {\n  display: inline-flex;\n  align-items: center;\n  font-size: 18px;\n  line-height: 1.2;\n  padding: 6px 20px;\n  background: #333;\n  color: #fff !important;\n  border: 2px solid #777;\n  border-radius: 8px;\n  text-decoration: none;\n  cursor: pointer;\n}\n\n/* aktivní filtr – značí ho skript podle třídy od webu nebo shody URL */\nbody.pt-favorites .pt-filter-group .pt-filter--active {\n  background: #ffb400;\n  border-color: #ffb400;\n  color: #000 !important;\n}\n\nbody.pt-favorites main,\nbody.pt-favorites main .section {\n  padding-top: 0 !important;\n  margin-top: 0 !important;\n}\n\n/* paginace – šedá tlačítka, okraje zarovnává skript na hrany mřížky */\nbody.pt-favorites .pagination a,\nbody.pt-search .pagination a {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px 16px;\n  background: #333;\n  color: #fff !important;\n  border: 2px solid #777;\n  border-radius: 8px;\n  text-decoration: none;\n}\n\n/* aktuální stránka v paginaci – žlutá jako ostatní aktivní prvky */\nbody.pt-favorites .pagination a.pagination-active,\nbody.pt-search .pagination a.pagination-active {\n  background: #ffb400;\n  border-color: #ffb400;\n  color: #000 !important;\n}\n\nbody.pt-favorites .pt-switch {\n  font-size: 18px;\n  padding: 6px 20px;\n  background: #333;\n  color: #fff;\n  border: 2px solid #777;\n  border-radius: 8px;\n}\n\n/* aktivní stránka – zvýrazněná, nejde fokusovat (je to span) */\nbody.pt-favorites .pt-switch--active {\n  background: #ffb400;\n  border-color: #ffb400;\n  color: #000;\n}\n\n/* ===== Mřížka videí (oblíbená i vyhledávání): 5 karet vedle sebe,\n   zarovnané doleva; .pt-fav-grid přidává na oblíbených skript ===== */\nbody.pt-favorites .pt-fav-grid,\nbody.pt-search .video-listing {\n  display: flex !important;\n  flex-wrap: wrap;\n  justify-content: flex-start;\n  width: auto !important;\n  max-width: none !important;\n  margin: 0 8px !important;\n}\n\n/* ve hledání je .grid-container flex řádek – .video-listing by se\n   smrskl na obsah a při pár výsledcích by karty (20 % šířky) byly menší;\n   takhle má vždy celou šířku */\nbody.pt-search .video-listing {\n  -webkit-box-flex: 1;\n  flex: 1 1 100%;\n  min-width: 0;\n}\n\n/* obal karty = 1/5 řádku, mezery tvoří jeho padding (16 px mezi kartami);\n   vnitřní kontejner webu má vlastní margin 12 px – ten pryč, jinak karta\n   přetéká obal */\nbody.pt-favorites .pt-fav-grid > *,\nbody.pt-search .video-listing > .video-wrapper {\n  flex: 0 0 auto;\n  width: 20% !important;\n  max-width: none !important;\n  margin: 0 0 16px !important;\n  padding: 0 8px !important;\n}\n\nbody.pt-favorites .video__picture--container,\nbody.pt-search .video__picture--container {\n  margin: 0 !important;\n}\n\nbody.pt-favorites .video-wrapper .video,\nbody.pt-search .video-wrapper .video,\nbody.pt-favorites .video__picture--container,\nbody.pt-search .video__picture--container,\nbody.pt-favorites .video__title,\nbody.pt-search .video__title {\n  width: 100% !important;\n  max-width: 100% !important;\n}\n\n/* karta: do thumbnailu nic nezasahuje – pod ním délka vlevo,\n   HD/lajky/velikost vpravo, pak teprve název */\nbody.pt-favorites .video__header,\nbody.pt-search .video__header {\n  display: flex !important;\n  flex-wrap: wrap;\n  align-items: center;\n}\n\nbody.pt-favorites .video__header .video__picture,\nbody.pt-search .video__header .video__picture {\n  width: 100% !important;\n}\n\nbody.pt-favorites .video__header img.thumb,\nbody.pt-search .video__header img.thumb {\n  width: 100% !important;\n  height: auto !important;\n}\n\nbody.pt-favorites .video__header .video__tag,\nbody.pt-search .video__header .video__tag,\nbody.pt-favorites .video__header .video__tag--others,\nbody.pt-search .video__header .video__tag--others {\n  position: static !important;\n  margin: 5px 0 0 !important;\n}\n\nbody.pt-favorites .video__header .video__tag--time,\nbody.pt-search .video__header .video__tag--time {\n  margin-right: auto !important;\n}\n\nbody.pt-favorites .video__header .video__tag--others,\nbody.pt-search .video__header .video__tag--others {\n  display: flex !important;\n  align-items: center;\n}\n\nbody.pt-favorites .video__header .video__tag--size,\nbody.pt-search .video__header .video__tag--size {\n  margin-left: 8px !important;\n}\n\n/* ikonka kvality (HD) je zbytečná (selektor s .video__header musí\n   přebít display:inline-flex štítků výše) */\nbody.pt-favorites .video__tag--format,\nbody.pt-search .video__tag--format,\nbody.pt-favorites .video__header .video__tag--format,\nbody.pt-search .video__header .video__tag--format {\n  display: none !important;\n}\n\n/* ikona play překrývala thumbnail */\nbody.pt-favorites .video__play,\nbody.pt-search .video__play {\n  display: none !important;\n}\n\n/* ===== Video stránka – fullscreen player + titulek + hodnocení ===== */\nbody.pt-video {\n  overflow: hidden !important;\n}\n\nbody.pt-video #video-player-row {\n  position: fixed;\n  top: 0;\n  right: 0;\n  bottom: 0;\n  left: 0;\n  margin: 0 !important;\n  z-index: 9000;\n  background: #000;\n}\n\nbody.pt-video #video-player-row .cell,\nbody.pt-video .video--detail,\nbody.pt-video #video-wrap {\n  width: 100vw !important;\n  height: 100vh !important;\n  max-width: none !important;\n  margin: 0 !important;\n  padding: 0 !important;\n}\n\nbody.pt-video #content_video {\n  width: 100vw !important;\n  height: 100vh !important;\n  padding-top: 0 !important;\n}\n\nbody.pt-video #content_video video {\n  object-fit: contain;\n  width: 100%;\n  height: 100%;\n}\n\n/* Ovládací lišta video.js: při přehrávání schovaná (zbytečně se\n   překresluje), ukáže se při pauze a krátce při přetáčení šipkami */\nbody.pt-video .vjs-control-bar,\nbody.pt-video .vjs-big-play-button {\n  display: none !important;\n}\n\nbody.pt-video.pt-paused .vjs-control-bar,\nbody.pt-video.pt-seeking .vjs-control-bar {\n  display: flex !important;\n  opacity: 1 !important;\n  visibility: visible !important;\n  font-size: 13px;\n}\n\n/* vrstva s titulky (video.js) musí zůstat viditelná i se schovanou\n   ovládací lištou */\nbody.pt-video .vjs-text-track-display {\n  display: block !important;\n  visibility: visible !important;\n  opacity: 1 !important;\n  z-index: 9002;\n}\n\n/* vlastní titulky modu (TV nevykreslí stopy webu) – nad videem, při\n   pauze výš, ať je nepřekryje ovládací lišta */\n#pt-subs {\n  display: none;\n  position: fixed;\n  left: 0;\n  right: 0;\n  bottom: 56px;\n  z-index: 9003;\n  text-align: center;\n  pointer-events: none;\n}\n\nbody.pt-video #pt-subs.pt-subs--on {\n  display: block;\n}\n\nbody.pt-video.pt-paused #pt-subs,\nbody.pt-video.pt-seeking #pt-subs {\n  bottom: 120px;\n}\n\n/* jako na streamovacích službách: bez výrazného boxu, bílé písmo\n   s tmavým obrysem (víc stínů = obrys; -webkit-text-stroke kreslí na TV\n   hrubě) a jemné podložení kvůli čitelnosti na světlé scéně */\n.pt-subs-text {\n  display: inline-block;\n  max-width: 76%;\n  padding: 2px 14px;\n  font-size: 36px;\n  line-height: 1.28;\n  font-weight: 600;\n  letter-spacing: 0.2px;\n  color: #fff;\n  white-space: pre-line;\n  background: rgba(0, 0, 0, 0.28);\n  border-radius: 6px;\n  text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000,\n    0 2px 6px rgba(0, 0, 0, 0.9);\n}\n\n/* Titulek a hodnocení jako overlay – viditelné jen při pauze */\nbody.pt-video h1.title {\n  position: fixed;\n  top: 22px;\n  left: 38px;\n  max-width: 1344px;\n  z-index: 9001;\n  color: #fff !important;\n  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9);\n  transition: opacity 0.3s;\n  margin: 0;\n}\n\nbody.pt-video h1.title span {\n  color: #fff !important;\n}\n\nbody.pt-video .rate {\n  position: fixed;\n  top: 22px;\n  right: 38px;\n  z-index: 9001;\n  color: #fff !important;\n  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9);\n  transition: opacity 0.3s;\n  background: rgba(0, 0, 0, 0.5);\n  padding: 6px 12px;\n  border-radius: 6px;\n}\n\nbody.pt-video .rate span {\n  color: #fff !important;\n}\n\nbody.pt-video:not(.pt-paused) h1.title,\nbody.pt-video:not(.pt-paused) .rate {\n  opacity: 0;\n  pointer-events: none;\n}\n\n/* ------------------------------------------------------------------ */\n/* Doporučení (TMDB)                                                   */\n/* ------------------------------------------------------------------ */\n#pt-reco {\n  display: none;\n}\n\nbody.pt-reco #pt-reco {\n  display: block;\n  padding: 8px 0 0 40px;\n}\n\n/* backdrop fokusovaného filmu musí prosvítat skrz obal stránky\n   i hlavičku (vyhledávání + navigaci) až k hornímu okraji */\nbody.pt-reco .content,\nbody.pt-reco .header {\n  background: transparent !important;\n}\n\n#pt-reco-backdrop {\n  position: fixed;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  z-index: -1;\n  opacity: 0;\n  transition: opacity 0.4s;\n  pointer-events: none;\n}\n\nbody.pt-reco #pt-reco-backdrop.pt-visible {\n  opacity: 0.3;\n}\n\n/* fade na pravém okraji – jeden fixní element přes celou výšku okna\n   nad vším (řady, mezery, backdrop), postery „mizí\" do pozadí; dřív byl\n   po řadách a v mezerách mezi nimi zůstávaly „díry\" */\n#pt-reco-fade {\n  display: none;\n  position: fixed;\n  top: 0;\n  right: 0;\n  bottom: 0;\n  width: 160px;\n  z-index: 100;\n  background: linear-gradient(to right, rgba(26, 26, 26, 0), #1a1a1a);\n  pointer-events: none;\n}\n\nbody.pt-reco #pt-reco-fade {\n  display: block;\n}\n\n/* jednotlivé obrázky se prolínají jako vrstvy uvnitř kontejneru */\n.pt-reco-layer {\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  background-size: cover;\n  background-position: center;\n  opacity: 0;\n  transition: opacity 0.3s;\n}\n\n.pt-reco-layer--on {\n  opacity: 1;\n}\n\nbody.pt-reco .pt-fav-grid,\nbody.pt-reco .pagination,\nbody.pt-reco .pt-filter-group {\n  display: none !important;\n}\n\n#pt-reco-gate {\n  margin: 130px auto 0;\n  text-align: center;\n}\n\n#pt-reco-gate p {\n  color: #fff;\n  font-size: 20px;\n  margin: 0 0 16px;\n}\n\n#pt-reco-gate input {\n  display: block;\n  width: 420px;\n  max-width: 90%;\n  margin: 0 auto 16px;\n  padding: 10px 16px;\n  font-size: 18px;\n  color: #fff;\n  background: #333;\n  border: 2px solid #777;\n  border-radius: 8px;\n}\n\n#pt-reco-gate button {\n  padding: 8px 26px;\n  font-size: 18px;\n  color: #fff;\n  background: #333;\n  border: 2px solid #777;\n  border-radius: 8px;\n  cursor: pointer;\n}\n\n.pt-reco-err {\n  color: #ff6b6b;\n  min-height: 22px;\n  margin: 12px 0 0;\n}\n\n.pt-reco-group--hidden {\n  display: none;\n}\n\n/* zvýrazněná řada – červený box přes celou sekci; vpravo navazuje\n   na fade gradient, proto je zakulacený jen vlevo */\n.pt-reco-row--boxed {\n  background: rgba(190, 30, 30, 0.5);\n  border-radius: 8px 0 0 8px;\n  padding: 4px 12px 10px;\n  margin-left: -12px;\n}\n\n/* žlutý blok (2. skupina) – stejná opacita jako červený, text tmavý;\n   fokusovaná karta má tmavé pozadí, tam zůstává červený nadpis a šedý rok */\n.pt-reco-row--yellow {\n  background: rgba(255, 180, 0, 0.5);\n}\n\n.pt-reco-row--yellow .pt-reco-row-title,\n.pt-reco-row--yellow .pt-reco-title {\n  color: #1a1a1a;\n}\n\n.pt-reco-row--yellow .pt-reco-year {\n  color: #3a3a3a;\n}\n\n.pt-reco-row--yellow a.pt-reco-card:focus .pt-reco-year,\n.pt-reco-row--yellow a.pt-reco-card:hover .pt-reco-year {\n  color: #9a9a9a;\n}\n\n/* šedý blok (přes restyle sezónní řady) – jako #pt-history */\n.pt-reco-row--gray {\n  background: rgba(34, 34, 34, 0.72);\n}\n\n/* tematický (sezónní) pás – pozadí, malůvky i sníh přes celou šířku\n   stránky až k levému kraji, bez zaoblení; dole místo na scénu\n   (XMAS_H v christmas.ts). Pozadí nese .pt-reco-bleed, který JS\n   natáhne doleva (setupThemeRow); obsah řady je nad ním. */\n.pt-reco-row--theme {\n  padding: 4px 12px 100px;\n  margin-left: -12px;\n}\n\n.pt-reco-row--theme .pt-reco-row-title,\n.pt-reco-row--theme .pt-reco-strip {\n  position: relative;\n  z-index: 1;\n}\n\n.pt-reco-bleed {\n  position: absolute;\n  top: 0;\n  right: 0;\n  bottom: 0;\n  left: -12px;\n  overflow: hidden;\n  pointer-events: none;\n  z-index: 0;\n}\n\n/* Vánoce: červený pás (stejná červená jako box novinek) */\n.pt-reco-row--xmas .pt-reco-bleed {\n  background: rgba(190, 30, 30, 0.5);\n}\n\n/* scéna pod postery */\n.pt-reco-decor {\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  height: 104px;\n}\n\n.pt-reco-decor svg {\n  display: block;\n}\n\n.pt-xmas-sprite {\n  position: absolute;\n}\n\n/* stromečky se pohupují (otáčení kolem paty); sněhulák stojí */\n.pt-xmas-sway {\n  transform-origin: 50% 100%;\n  animation: pt-xmas-sway 3.6s ease-in-out infinite alternate;\n}\n\n@keyframes pt-xmas-sway {\n  from { transform: rotate(-4deg); }\n  to { transform: rotate(4deg); }\n}\n\n/* Dráhy na svahu generuje christmas.ts. Saně a míček se pohybují\n   samostatně, aby mohl míček seskočit a vytáhnout saně nahoru. */\n.pt-xmas-actors div {\n  position: absolute;\n  left: 0;\n  top: 0;\n}\n\n.pt-xmas-actors .pt-xmas-sled {\n  left: -26px;\n  top: -16px;\n  transform-origin: 26px 16px;\n  animation: pt-xmas-sled 18s linear infinite;\n}\n\n.pt-xmas-actors .pt-xmas-rope {\n  width: 25px;\n  height: 2px;\n  left: -21px;\n  top: 4px;\n  background: #28170e;\n  transform-origin: 100% 50%;\n  animation: pt-xmas-rope 18s linear infinite;\n}\n\n.pt-xmas-actors .pt-xmas-ball {\n  left: -16px;\n  top: -16px;\n  animation: pt-xmas-ball 18s linear infinite;\n}\n\n.pt-xmas-bounce {\n  width: 32px;\n  height: 32px;\n  transform-origin: 50% 100%;\n  animation: pt-xmas-bounce 18s linear infinite;\n}\n\n@keyframes pt-xmas-bounce {\n  0%, 21%, 22%, 25.8%, 27.5%, 82%, 83%, 86.8%, 88.5%, 100% { transform: scale(1); }\n  21.6%, 82.6% { transform: scale(1.05, 0.94); }\n  26.2%, 87.2% { transform: scale(1.11, 0.87); }\n  26.9%, 87.9% { transform: scale(0.98, 1.03); }\n}\n\n.pt-xmas-roll {\n  width: 32px;\n  height: 32px;\n  animation: pt-xmas-roll 18s linear infinite;\n}\n\n.pt-xmas-actors .pt-xmas-gaze {\n  left: 10px;\n  top: 9px;\n  animation: pt-xmas-gaze 18s ease-in-out infinite;\n}\n\n@keyframes pt-xmas-gaze {\n  0%, 16%, 89%, 100% { transform: translateX(0); }\n  3%, 13% { transform: translate(4px, 1px); }\n  20%, 81% { transform: translate(-4px, -1px); }\n  83%, 86% { transform: translate(4px, -1px); }\n}\n\n.pt-xmas-ball-eyes {\n  animation: pt-xmas-blink 3.7s steps(1) infinite;\n}\n\n@keyframes pt-xmas-blink {\n  0% { transform: scaleY(1); }\n  96.76% { transform: scaleY(0.15); }\n}\n\n.pt-xmas-actors .pt-xmas-penguin {\n  left: -21px;\n  top: -37px;\n  animation: pt-xmas-penguin 12.6s linear infinite;\n}\n\n/* Ballness WADDLE – kolébání o 0,1 rad, dva drobné poskoky za periodu. */\n.pt-xmas-waddle {\n  width: 42px;\n  height: 37px;\n  transform-origin: 50% 100%;\n  animation: pt-xmas-waddle 1.164s ease-in-out infinite;\n}\n\n@keyframes pt-xmas-waddle {\n  0%, 50%, 100% { transform: translateY(0) rotate(0deg); }\n  25% { transform: translateY(-1.8px) rotate(5.73deg); }\n  75% { transform: translateY(-1.8px) rotate(-5.73deg); }\n}\n\n.pt-xmas-turn {\n  width: 42px;\n  animation: pt-xmas-turn 12.6s steps(1) infinite;\n}\n\n@keyframes pt-xmas-turn {\n  0% { transform: scaleX(-1); }\n  50%, 100% { transform: scaleX(1); }\n}\n\n.pt-xmas-actors .pt-xmas-penguin-eyes {\n  left: 12.7px;\n  top: 8.7px;\n  animation: pt-xmas-penguin-blink 4.1s steps(1) infinite;\n}\n\n@keyframes pt-xmas-penguin-blink {\n  0% { transform: scaleY(1); }\n  97.07% { transform: scaleY(0.196); }\n}\n\n/* padající sníh přes celý pás (vločky a jejich @keyframes generuje\n   buildRecoSnow), běží trvale; při vzniku se rozsvítí přes opacity */\n.pt-snow {\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  overflow: hidden;\n  pointer-events: none;\n  z-index: 3;\n  opacity: 0;\n  transition: opacity 0.6s;\n}\n\n.pt-snow--on {\n  opacity: 1;\n}\n\n.pt-snow i {\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 10px;\n  height: 10px;\n  background: #fff;\n  border-radius: 50%;\n}\n\n.pt-reco-row {\n  position: relative;\n  margin: 0 0 22px;\n}\n\n.pt-reco-row-title {\n  color: #fff;\n  font-size: 22px;\n  margin: 12px 0 8px;\n}\n\n.pt-reco-strip {\n  display: flex;\n  overflow: hidden;\n  padding: 8px 4px;\n}\n\na.pt-reco-card {\n  position: relative;\n  flex: none;\n  width: 220px;\n  margin-right: 12px;\n  color: #fff;\n  text-decoration: none;\n  border-radius: 8px;\n}\n\n/* Oba štítky patří dovnitř obrázku, včetně širokých karet. */\n.pt-reco-poster > .pt-reco-meta,\n.pt-episode-picture > .pt-reco-meta {\n  position: absolute;\n  top: 6px;\n  right: 6px;\n  z-index: 3;\n  white-space: nowrap;\n  line-height: 0;\n  pointer-events: none;\n}\n\n.pt-reco-meta > .pt-reco-quality,\n.pt-reco-meta > .pt-reco-rating {\n  display: none;\n  padding: 2px 7px;\n  line-height: 18px;\n  background: rgba(0, 0, 0, 0.75);\n  color: #ffb400;\n  font-size: 14px;\n  font-weight: normal;\n  border-radius: 6px;\n}\n\na.pt-reco-card:focus .pt-reco-quality:not(:empty),\na.pt-reco-card:focus .pt-reco-rating:not(:empty),\na.pt-reco-card:hover .pt-reco-rating:not(:empty),\n.pt-episode:focus .pt-reco-rating,\n.pt-episode:hover .pt-reco-rating {\n  display: inline-block;\n}\n\na.pt-reco-card:focus .pt-reco-quality:not(:empty) + .pt-reco-rating {\n  margin-left: 4px;\n}\n\na.pt-reco-card img {\n  display: block;\n  width: 220px;\n  height: 330px;\n  object-fit: cover;\n  border-radius: 8px;\n  background: #333;\n}\n\n.pt-reco-title {\n  display: block;\n  padding: 0 2px; /* text nenalepený na kraje karty (fokus pozadí) */\n  margin-top: 6px;\n  font-size: 16px;\n  text-align: center;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.pt-reco-year {\n  display: block;\n  padding: 0 2px;\n  margin-top: 2px;\n  font-size: 14px;\n  color: #9a9a9a;\n  text-align: center;\n}\n\na.pt-reco-card:focus,\n#pt-reco-gate input:focus,\n#pt-reco-gate button:focus {\n  outline: 4px solid #ffb400 !important;\n  outline-offset: 2px;\n}\n\n/* plné pozadí pod vybranou kartou, ať je text čitelný i přes backdrop */\na.pt-reco-card:focus {\n  background: #1a1a1a;\n}\n\n/* na PC dělá červený nadpis :hover webu, na TV je jen :focus */\na.pt-reco-card:focus .pt-reco-title,\na.pt-reco-card:hover .pt-reco-title {\n  color: #be1e1e;\n}\n\n/* nadpis výsledků hledání – stejné proporce i barva jako nadpis řady\n   v doporučeních (.pt-reco-row-title) */\nbody.pt-search main h1.title {\n  font-size: 22px !important;\n  line-height: 1.2 !important;\n  margin: 12px 0 8px 16px !important;\n}\n\n/* menší mezera pod vyhledáváním (jako přepínače + nadpis řady) */\nbody.pt-search main section.section {\n  padding-top: 16px !important;\n}\n\n/* tlačítko Filtry svisle na střed nadpisu (12px + půl řádku nadpisu\n   − půl tlačítka) */\nbody.pt-search .video-listing__filters-bar {\n  margin-top: 8px !important;\n}\n\nbody.pt-search main h1.title span {\n  color: #fff !important;\n}\n\n/* ===== Doporučení – řada s postery na šířku (backdropy), karta zabere\n   místo dvou běžných (2 × 220 px + mezera) ===== */\na.pt-reco-card--wide {\n  width: 452px;\n}\n\na.pt-reco-card--wide img {\n  width: 452px;\n  height: 254px;\n}\n\n/* obal posteru – kotva pro badge; ořez rohu pro šikmou pásku */\n.pt-reco-poster {\n  position: relative;\n  display: block;\n  overflow: hidden;\n  border-radius: 8px;\n}\n\n/* badge na posteru – společný základ (slot určuje místo a tvar) */\n.pt-reco-badge {\n  position: absolute;\n  z-index: 1;\n  box-sizing: border-box;\n  background: #be1e1e;\n  color: #fff;\n  font-weight: bold;\n  line-height: 1.2;\n  /* černý stín, ať badge vynikne i na světlém/červeném posteru */\n  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.9), 0 0 2px rgba(0, 0, 0, 0.8);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* štítky vlevo dole – kontejner (~10 % od spodu), víc štítků nad sebou */\n.pt-reco-pills {\n  position: absolute;\n  left: 0;\n  bottom: 10%;\n  z-index: 1;\n  max-width: 92%;\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n}\n\n/* puntík stavu dostupnosti v levém spodním rohu: šedý = ještě nezjištěno,\n   žlutý = právě se hledá; po načtení zmizí */\n.pt-reco-dot {\n  position: absolute;\n  left: 8px;\n  bottom: 8px;\n  z-index: 2;\n  width: 12px;\n  height: 12px;\n  border-radius: 50%;\n  border: 2px solid rgba(0, 0, 0, 0.7);\n  box-sizing: border-box;\n}\n\n.pt-reco-dot--missing {\n  background: #888;\n}\n\n.pt-reco-dot--loading {\n  background: #ffb400;\n}\n\n/* štítek („pill\") – u levého kraje, vpravo zakulacený, šířka podle textu */\n.pt-reco-badge--pill {\n  position: relative;\n  max-width: 100%;\n  margin-top: 6px;\n  padding: 6px 14px;\n  font-size: 16px;\n  border-radius: 0 999px 999px 0;\n}\n\n.pt-reco-badge--pill:first-child {\n  margin-top: 0;\n}\n\n/* barvy badge: červená je výchozí, žlutá pro doporučení, tmavá (barva\n   pozadí) pro nenápadné informace jako „Bez dabingu\" */\n.pt-reco-badge--yellow {\n  background: #ffb400;\n  color: #000;\n}\n\n.pt-reco-badge--dark {\n  background: #1a1a1a;\n  color: #bbb;\n}\n\n/* slot 'ribbon' – šikmá páska přes levý horní roh (stoupá zleva\n   doprava); konce ořízne poster (overflow hidden) */\n.pt-reco-badge--ribbon {\n  top: 30px;\n  left: -46px;\n  width: 180px;\n  padding: 5px 0;\n  font-size: 14px;\n  text-align: center;\n  letter-spacing: 0.5px;\n  text-overflow: clip;\n  transform: rotate(-45deg);\n}\n\n/* skeleton karty, než dorazí data z TMDB – stejné rozměry jako karta\n   (poster 220×330 + nadpis + rok), šedá jako podklad posteru */\n.pt-reco-skel {\n  flex: none;\n  width: 220px;\n  margin-right: 12px;\n}\n\n.pt-reco-skel-img {\n  display: block;\n  width: 220px;\n  height: 330px;\n  border-radius: 8px;\n  background: #333;\n}\n\n.pt-reco-skel--wide,\n.pt-reco-skel--wide .pt-reco-skel-img {\n  width: 452px;\n}\n\n.pt-reco-skel--wide .pt-reco-skel-img {\n  height: 254px;\n}\n\n/* pruhy místo nadpisu a roku – výška odpovídá jejich řádkům */\n.pt-reco-skel-line {\n  display: block;\n  width: 70%;\n  height: 14px;\n  margin: 9px auto 0;\n  border-radius: 4px;\n  background: #333;\n}\n\n.pt-reco-skel-line--short {\n  width: 30%;\n  height: 12px;\n  margin-top: 5px;\n}\n\n/* původní stránka (Oblíbená/Právě sledované) v režimu doporučení je\n   klikatelný návrat – vypadá a reaguje jako ostatní přepínače */\nbody.pt-favorites .pt-reco-return {\n  cursor: pointer;\n}\n\n/* srdíčko „v oblíbených\" – vlevo dole na posteru, jen při fokusu/hoveru\n   (třídu pt-reco-card--fav dává skript podle seznamu oblíbených) */\n.pt-reco-fav {\n  display: none;\n  position: absolute;\n  left: 6px;\n  bottom: 2px;\n  z-index: 2;\n  line-height: 0;\n}\n\n.pt-reco-fav svg {\n  fill: #be1e1e;\n  -webkit-filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.9));\n  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.9));\n}\n\na.pt-reco-card--fav:focus .pt-reco-fav,\na.pt-reco-card--fav:hover .pt-reco-fav {\n  display: block;\n}\n\n/* ===== Hledání z posteru – nejlepší verze jako první karta =====\n   Červený rámeček stejné šířky/odsazení jako žlutý fokus (při fokusu ho\n   nahradí). Kreslí se přes box-shadow – ten na rozdíl od outline sleduje\n   border-radius i na starém Tizen Chromium; pozadí jako poster při fokusu. */\nbody.pt-search .video-listing > .video-wrapper.pt-best a.video--link {\n  display: block;\n  padding: 8px;\n  background: #1a1a1a;\n  border-radius: 8px;\n  outline: none !important;\n  box-shadow: 0 0 0 2px #1a1a1a, 0 0 0 8px #be1e1e;\n}\n\nbody.pt-search .video-listing > .video-wrapper.pt-best a.video--link:focus,\nbody.pt-search .video-listing > .video-wrapper.pt-best a.video--link:hover {\n  outline: none !important;\n  /* žlutý fokus uvnitř, vně zůstává 2 px červené – pořád poznat, že je\n     to nejlepší verze */\n  box-shadow: 0 0 0 2px #1a1a1a, 0 0 0 6px #ffb400, 0 0 0 8px #be1e1e;\n}\n\n.pt-quality {\n  display: block;\n  font-size: 13px;\n  line-height: 18px;\n  color: #bfbfbf;\n  margin-top: 4px;\n  overflow-wrap: break-word;\n}\n\n/* ===== Oblíbená – naposledy přehrávané (šedý blok nad videi) ===== */\n#pt-history {\n  margin: 0 8px 16px;\n  padding: 4px 12px 8px;\n  /* tmavě šedá, poloprůhledná – prosvítá backdrop (jako boxy v doporučení\n     a dlaždice filmu ve hledání) */\n  background: rgba(34, 34, 34, 0.72);\n  border-radius: 8px;\n}\n\nbody.pt-reco #pt-history {\n  display: none !important;\n}\n\n.pt-history-title {\n  color: #fff;\n  font-size: 22px;\n  margin: 12px 0 8px; /* + 8 px padding řádku = 16 px k náhledům */\n}\n\n.pt-history-row {\n  display: flex;\n  overflow: hidden; /* posun šipkami (scrollStripToCard), jako řady doporučení */\n  padding: 8px 4px; /* místo pro fokus rámeček */\n  margin: 0 -4px;\n}\n\n/* karta na 2/3 běžné (náhled 237×133) – vejde se jich ~7, poslední\n   oříznutá naznačuje, že řádek pokračuje */\na.pt-hist-card {\n  flex: none;\n  width: 237px;\n  margin-right: 12px;\n  color: #fff;\n  text-decoration: none;\n  border-radius: 8px;\n}\n\na.pt-hist-card:last-child {\n  margin-right: 0;\n}\n\n/* náhled 16:9 drží výšku i před načtením obrázku (bez aspect-ratio) */\n.pt-hist-thumb {\n  position: relative;\n  display: block;\n  padding-top: 56.25%;\n  background: #1a1a1a; /* šedý blok má #333 – zástupce musí být vidět */\n  border-radius: 8px;\n  overflow: hidden;\n}\n\n.pt-hist-thumb img {\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n\n.pt-hist-title {\n  display: block;\n  margin-top: 4px;\n  padding: 0 4px 4px;\n  font-size: 14px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* fokus jako u doporučené verze ve hledání: box-shadow sleduje zaoblení\n   karty i na starém Tizen Chromium, pozadí jako poster při fokusu */\na.pt-hist-card:focus,\na.pt-hist-card:hover {\n  outline: none !important;\n  background: #1a1a1a;\n  box-shadow: 0 0 0 2px #1a1a1a, 0 0 0 6px #ffb400;\n}\n\na.pt-hist-card:focus .pt-hist-title,\na.pt-hist-card:hover .pt-hist-title {\n  color: #be1e1e;\n}\n\n.pt-hist-progress {\n  position: absolute;\n  height: 5px;\n  left: 0;\n  bottom: 0;\n  background: #e72d2d;\n}\n\n.pt-hist-remaining {\n  position: absolute;\n  right: 6px;\n  bottom: 10px;\n  border-radius: 4px;\n  background: rgba(0, 0, 0, .85);\n  color: #fff;\n  padding: 3px 6px;\n  font-size: 14px;\n}\n\n/* ===== Karty videí (hledání, oblíbená, právě sledované) – typografie\n   jako nadpis karty v doporučeních: bílý, normální řez, 16px; zarovnání\n   vlevo a víc řádků zůstává. Fokus/hover = červený jako u posteru. ===== */\nbody.pt-search .video__title,\nbody.pt-favorites .video__title {\n  color: #fff !important;\n  /* názvy souborů bývají dlouhé – menší písmo (jako rok u posteru) */\n  font-size: 14px !important;\n  font-weight: 400 !important;\n  line-height: 1.3 !important;\n  margin-top: 6px !important;\n}\n\n/* plné pozadí pod vybranou dlaždicí (jako u posteru v doporučeních),\n   ať je název čitelný i přes backdrop */\nbody.pt-search a.video--link:focus,\nbody.pt-search a.video--link:hover,\nbody.pt-favorites a.video--link:focus,\nbody.pt-favorites a.video--link:hover {\n  background: #1a1a1a;\n  border-radius: 8px;\n}\n\nbody.pt-search a.video--link:focus .video__title,\nbody.pt-search a.video--link:hover .video__title,\nbody.pt-favorites a.video--link:focus .video__title,\nbody.pt-favorites a.video--link:hover .video__title {\n  color: #be1e1e !important;\n}\n\n/* lajky/dislajky – malý štítek v pravém horním rohu náhledu (jako\n   hvězdička v doporučeních), bez ikonky; lajk žlutý, dislike červený */\nbody.pt-search .video__header,\nbody.pt-favorites .video__header {\n  position: relative;\n}\n\nbody.pt-search .video__tag--likes,\nbody.pt-favorites .video__tag--likes {\n  position: absolute !important;\n  top: 6px;\n  right: 6px;\n  z-index: 2;\n  width: auto !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  background: transparent !important;\n}\n\nbody.pt-search .video__tag--like,\nbody.pt-favorites .video__tag--like,\nbody.pt-search .video__tag--dislike,\nbody.pt-favorites .video__tag--dislike {\n  display: block !important;\n  width: auto !important;\n  min-width: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n  padding: 2px 8px !important;\n  text-align: center;\n  background: rgba(0, 0, 0, 0.75) !important;\n  color: #ffb400 !important;\n  font-size: 14px !important;\n  font-weight: 400 !important;\n  line-height: 1.4 !important;\n  border-radius: 6px !important;\n}\n\nbody.pt-search .video__tag--dislike,\nbody.pt-favorites .video__tag--dislike {\n  color: #d8232a !important;\n}\n\nbody.pt-search .video__tag--likes picture,\nbody.pt-favorites .video__tag--likes picture,\nbody.pt-search .video__tag--likes img,\nbody.pt-favorites .video__tag--likes img {\n  display: none !important;\n}\n\n/* prázdný blok lajků (video bez hodnocení) nic nezobrazuje */\nbody.pt-search .video__tag--likes:empty,\nbody.pt-favorites .video__tag--likes:empty {\n  display: none !important;\n}\n\n/* ikonka palce před počtem (jako hvězdička u posteru) – inline SVG\n   (Material Icons, Apache 2.0) v barvě štítku */\nbody.pt-search .video__tag--like:before,\nbody.pt-favorites .video__tag--like:before,\nbody.pt-search .video__tag--dislike:before,\nbody.pt-favorites .video__tag--dislike:before {\n  content: \"\";\n  display: inline-block;\n  width: 13px;\n  height: 13px;\n  margin-right: 5px;\n  vertical-align: -1px;\n  background-repeat: no-repeat;\n  background-position: center;\n  background-size: contain;\n}\n\nbody.pt-search .video__tag--like:before,\nbody.pt-favorites .video__tag--like:before {\n  background-image: url(\"data:image/svg+xml;charset=utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ffb400' d='M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z'/%3E%3C/svg%3E\");\n}\n\nbody.pt-search .video__tag--dislike:before,\nbody.pt-favorites .video__tag--dislike:before {\n  background-image: url(\"data:image/svg+xml;charset=utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23d8232a' d='M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z'/%3E%3C/svg%3E\");\n}\n\n/* nedostupný titul (na prehrajto není použitelná verze) – ztlumený jen\n   samotný obrázek nad tmavým podkladem (jen pod obrázkem, ne pod\n   textem); název, rok i badge zůstávají plně vidět; při fokusu/hoveru\n   i obrázek naplno */\na.pt-reco-card--unavailable .pt-reco-poster {\n  background: #1a1a1a;\n}\n\na.pt-reco-card--unavailable .pt-reco-poster img {\n  opacity: 0.5;\n}\n\na.pt-reco-card--unavailable:focus .pt-reco-poster img,\na.pt-reco-card--unavailable:hover .pt-reco-poster img {\n  opacity: 1;\n}\n\n/* hledání omezené webem (429) – hláška s odpočtem nového pokusu */\n#pt-blocked {\n  max-width: 900px;\n  margin: 60px auto;\n  padding: 24px 28px;\n  background: #222;\n  border-left: 6px solid #be1e1e;\n  border-radius: 8px;\n}\n\n.pt-blocked-title {\n  margin: 0 0 8px;\n  color: #fff;\n  font-size: 22px;\n  font-weight: bold;\n}\n\n.pt-blocked-sub {\n  margin: 0;\n  color: #bbb;\n  font-size: 16px;\n}\n\n/* virtualizace řady doporučení – náhrada odpojených karet vlevo */\n.pt-reco-spacer {\n  display: block;\n  flex: none;\n  height: 1px;\n}\n\n/* ===== Hledání – dlaždice s informacemi o filmu (TMDB) ===== */\n/* backdrop filmu za stránkou jako v doporučeních */\nbody.pt-movie-bg #pt-reco-backdrop.pt-visible {\n  opacity: 0.3;\n}\n\nbody.pt-movie-bg .content,\nbody.pt-movie-bg .header,\nbody.pt-movie-bg main,\nbody.pt-movie-bg .section {\n  background: transparent !important;\n}\n\n/* rodič (.grid-container) je ve hledání flex řádek se zalamováním –\n   dlaždice musí zabrat celý řádek. Okraje lícují s náhledy videí\n   (obal karty má padding 8 px + okraj výpisu 8 px). Poster je absolutně pozicovaný a o kus\n   přesahuje box nahoře i dole (výška se řídí boxem); šířku v poměru\n   2:3 a odsazení textu dopočítá skript (fitMoviePoster). */\n#pt-movie {\n  position: relative;\n  -webkit-box-flex: 0;\n  flex: 0 0 auto;\n  width: calc(100% - 32px);\n  min-height: 262px;\n  margin: 22px 16px 34px;\n  padding: 16px 24px 16px 248px;\n  background: rgba(20, 20, 20, 0.72);\n  border-radius: 10px;\n  color: #fff;\n}\n\n.pt-movie-poster {\n  position: absolute;\n  top: -18px;\n  bottom: -18px;\n  left: 20px;\n  width: 199px;\n  background-color: #333;\n  background-size: cover;\n  background-position: center;\n  border-radius: 8px;\n  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.7);\n}\n\n.pt-movie-body {\n  min-width: 0;\n}\n\n#pt-movie .pt-movie-title {\n  margin: 0 0 2px;\n  font-size: 36px;\n  line-height: 1.15;\n  font-weight: bold;\n  color: #be1e1e;\n}\n\n.pt-movie-orig {\n  margin: 0 0 6px;\n  font-size: 23px;\n  color: #bbb;\n}\n\n.pt-movie-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  margin: 6px 0 8px;\n}\n\n.pt-movie-chip {\n  margin: 0 8px 4px 0;\n  padding: 3px 10px;\n  font-size: 17px;\n  line-height: 1.3;\n  color: #fff;\n  background: rgba(255, 255, 255, 0.12);\n  border-radius: 6px;\n}\n\n.pt-movie-chip--rating {\n  color: #000;\n  font-weight: bold;\n  background: #ffb400;\n}\n\n.pt-movie-chip--plain {\n  padding-left: 4px;\n  background: transparent;\n  color: #ddd;\n}\n\n.pt-movie-tagline {\n  margin: 0 0 6px;\n  font-size: 18px;\n  font-style: italic;\n  color: #ccc;\n}\n\n.pt-movie-overview {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 4;\n  overflow: hidden;\n  max-width: 1300px;\n  margin: 0 0 8px;\n  font-size: 19px;\n  line-height: 1.42;\n  color: #eee;\n}\n\n/* režie/herci – vedlejší, zašedlé */\n.pt-movie-credit {\n  margin: 0 0 2px;\n  font-size: 15px;\n  line-height: 1.4;\n  color: #777;\n}\n\n.pt-movie-label {\n  color: #5c5c5c;\n}\n\n/* s dlaždicí je nadpis s dotazem zbytečný (dotaz je ve vyhledávání)\n   a ubraná výška drží první řadu výsledků na obrazovce */\nbody.pt-movie-info main .section__header {\n  display: none !important;\n}\n\n/* ===== Právě sledované – backdrop filmu fokusovaného videa (TMDB) ===== */\nbody.pt-watched-bg #pt-reco-backdrop.pt-visible {\n  opacity: 0.3;\n}\n\nbody.pt-watched-bg .content,\nbody.pt-watched-bg .header,\nbody.pt-watched-bg main,\nbody.pt-watched-bg .section {\n  background: transparent !important;\n}\n\nbody.pt-series-detail #pt-reco-rows,\nbody.pt-series-detail #pt-reco-fade,\n.pt-other-episode {\n  display: none !important;\n}\n\n#pt-series {\n  margin: 0 40px 48px 0;\n  outline: none;\n  color: #fff;\n}\n\n#pt-series #pt-movie {\n  width: 100%;\n  margin: 24px 0 42px;\n  min-height: 292px;\n  box-sizing: border-box;\n}\n\n#pt-series .pt-movie-title {\n  color: #fff;\n  font-size: 40px;\n  margin-bottom: 6px;\n}\n\n#pt-series .pt-movie-overview {\n  font-size: 21px;\n  -webkit-line-clamp: 5;\n}\n\n.pt-season-strip {\n  display: flex;\n  align-items: center;\n}\n\n.pt-seasons {\n  margin: 0 -7px 16px;\n}\n\n.pt-season-strip {\n  overflow: hidden;\n  padding: 7px;\n}\n\n#pt-series button {\n  font: inherit;\n  color: #fff;\n  background: rgba(30, 30, 30, 0.9);\n  border: 2px solid #555;\n  border-radius: 9px;\n  cursor: pointer;\n}\n\n#pt-series .pt-season {\n  flex: none;\n  font-size: 21px;\n  padding: 9px 22px;\n  margin-right: 12px;\n}\n\n#pt-series .pt-season-active {\n  background: #ffb400;\n  color: #171717;\n  border-color: #ffb400;\n  font-weight: bold;\n}\n\n.pt-episodes {\n  display: flex;\n  flex-wrap: wrap;\n  margin: 0 -10px;\n}\n\n/* Pět sloupců odpovídá kroku svislé navigace v detail.ts. */\n#pt-series .pt-episode {\n  flex: none;\n  width: calc(20% - 20px);\n  margin: 0 10px 24px;\n  padding: 0;\n  text-align: left;\n  border: 0;\n  background: rgba(22, 22, 22, 0.94);\n}\n\n#pt-series button:focus, #pt-series button:hover {\n  outline: 4px solid #ffb400;\n  outline-offset: 2px;\n}\n\n#pt-series .pt-episode:focus, #pt-series .pt-episode:hover {\n  background: #333;\n}\n\n#pt-series .pt-episode:disabled {\n  opacity: 0.6;\n  cursor: default;\n}\n\n.pt-episode-picture {\n  display: block;\n  position: relative;\n  padding-top: 56.25%;\n  overflow: hidden;\n  border-radius: 9px 9px 0 0;\n  background: #303030;\n}\n\n.pt-episode-picture img {\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n\n.pt-episode-code, .pt-episode-time, .pt-episode-state {\n  position: absolute;\n  background: rgba(10, 10, 10, 0.86);\n  border-radius: 5px;\n  font-size: 16px;\n  line-height: 1.25;\n  padding: 4px 8px;\n}\n\n.pt-episode-code {\n  top: 10px;\n  left: 10px;\n  color: #ffbd26;\n  font-weight: bold;\n}\n\n.pt-episode-time {\n  right: 10px;\n  bottom: 10px;\n}\n\n.pt-episode-state {\n  bottom: 10px;\n  left: 10px;\n  color: #88e4ae;\n  font-weight: bold;\n}\n\n.pt-episode-progress {\n  position: absolute;\n  bottom: 0;\n  left: 0;\n  height: 5px;\n  background: #ffb400;\n}\n\n.pt-episode-text {\n  display: block;\n  height: 101px;\n  padding: 12px 14px;\n}\n\n.pt-episode-text strong {\n  display: block;\n  font-size: 21px;\n  line-height: 26px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.pt-episode-overview {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  margin-top: 6px;\n  color: #ccc;\n  font-size: 17px;\n  line-height: 22px;\n  overflow: hidden;\n}\n\n.pt-series-message {\n  color: #fff;\n  font-size: 23px;\n  margin: 24px;\n}\n\n/* Vlastní styly uživatele. */";
  function markLoading() {
      var de = document.documentElement;
      if (de && de.classList)
          de.classList.add('pt-loading');
      return !!de;
  }
  function forceDarkTheme() {
      try {
          if (!/(^|;\s*)theme=dark(;|$)/.test(document.cookie || '')) {
              document.cookie = 'theme=dark; path=/; max-age=31536000';
          }
      }
      catch (e) { }
      var de = document.documentElement;
      if (de && de.getAttribute('data-theme') !== 'dark')
          de.setAttribute('data-theme', 'dark');
  }
  function injectCss() {
      if (document.getElementById('tizenprehrajto-styles'))
          return;
      var parent = document.head || document.documentElement;
      if (!parent)
          return;
      var style = document.createElement('style');
      style.id = 'tizenprehrajto-styles';
      style.textContent = CUSTOM_CSS;
      parent.appendChild(style);
  }

  function observeLayout(type) {
      var listing = type === 'search' || type === 'favorites';
      var pending = false;
      var observer;
      function watch() {
          if (!observer)
              return;
          var header = document.querySelector('.header');
          var main = document.querySelector('main');
          var options = { childList: true, subtree: true, characterData: true };
          if (header) {
              observer.observe(header, options);
              if (header.parentElement)
                  observer.observe(header.parentElement, { childList: true });
          }
          if (listing && main) {
              if (main.parentElement && main.parentElement !== header)
                  observer.observe(main.parentElement, { childList: true });
              observer.observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
          }
          if (!header || (listing && !main))
              observer.observe(document.body, options);
      }
      function refresh() {
          pending = false;
          if (observer)
              observer.disconnect();
          try {
              if (type === 'home' || listing)
                  mountProfileSwitch();
              if (type === 'search')
                  mountLanguageSwitch();
              tidyAccountBar();
              if (type === 'home')
                  alignPremiumToSearch();
              if (type === 'favorites') {
                  addSwitchButton();
                  syncSeriesInput();
                  if (tidyFavoritesLayout())
                      renderHistory();
                  moveTimeFilters();
              }
              if (listing) {
                  if (type === 'search' && document.body.classList.contains('pt-ready'))
                      refreshSearchResults();
                  placeFavorites();
                  if (type === 'search')
                      syncBestHeart();
                  alignPagination();
              }
          }
          finally {
              watch();
          }
      }
      function schedule() {
          if (pending)
              return;
          pending = true;
          requestAnimationFrame(refresh);
      }
      if (window.MutationObserver) {
          observer = new MutationObserver(function (records) {
              for (var _i = 0, records_1 = records; _i < records_1.length; _i++) {
                  var change = records_1[_i];
                  var el = change.target.nodeType === 1 ? change.target : change.target.parentElement;
                  if (!el || el.closest('#pt-reco, #pt-history, #pt-reco-backdrop, #pt-subs, #pt-suggest'))
                      continue;
                  if (change.type === 'attributes' && !el.closest('.video-favorite, .pagination'))
                      continue;
                  schedule();
                  return;
              }
          });
      }
      else {
          var tries_1 = 0;
          var fallback_1 = setInterval(function () {
              schedule();
              if (++tries_1 === 10)
                  clearInterval(fallback_1);
          }, 500);
      }
      window.addEventListener('resize', schedule);
      window.addEventListener('load', schedule);
      refresh();
  }

  var WATCHED_DWELL_MS = 250;
  var WATCHED_CACHE_KEY = 'tizenprehrajto.tmdbVideo3';
  var WATCHED_CACHE_MAX = 400;
  var watchedCache = null;
  var watchedToken = 0;
  function watchedCacheLoad() {
      if (watchedCache)
          return watchedCache;
      try {
          localStorage.removeItem('tizenprehrajto.tmdbVideo2');
          var data = JSON.parse(localStorage.getItem(WATCHED_CACHE_KEY) || 'null');
          watchedCache = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
      }
      catch (e) {
          watchedCache = {};
      }
      return watchedCache || {};
  }
  function watchedCacheSet(key, url) {
      var c = watchedCacheLoad();
      if (Object.keys(c).length >= WATCHED_CACHE_MAX)
          c = watchedCache = {};
      c[key] = url;
      try {
          localStorage.setItem(WATCHED_CACHE_KEY, JSON.stringify(c));
      }
      catch (e) { }
  }
  function lookupVideoBackdrop(name, cb) {
      var q = videoTitleQuery(name);
      if (!q.title || q.title.length < 2) {
          cb('');
          return;
      }
      var key = q.title + '|' + (q.year || '');
      var c = watchedCacheLoad();
      if (typeof c[key] === 'string') {
          cb(c[key]);
          return;
      }
      var cands = videoQueryCandidates(q.title);
      var i = 0;
      var next = function () {
          if (i >= cands.length) {
              watchedCacheSet(key, '');
              cb('');
              return;
          }
          var cand = cands[i++];
          searchTmdb('multi', cand)
              .then(function (data) {
              var m = pickTitleMatch(data.results || [], cand, q.year);
              if (!m) {
                  next();
                  return;
              }
              var url = m.backdrop_path
                  ? 'https://image.tmdb.org/t/p/w1280' + m.backdrop_path
                  : 'https://image.tmdb.org/t/p/w780' + m.poster_path;
              watchedCacheSet(key, url);
              cb(url);
          })
              .catch(function () { cb(''); });
      };
      next();
  }
  function initWatchedBackdrop() {
      document.body.classList.add('pt-watched-bg');
      var timer = 0;
      document.addEventListener('focus', function (ev) {
          var a = ev.target;
          if (!a || !a.classList || document.body.classList.contains('pt-reco') || !getTmdbKey())
              return;
          var t = null;
          if (a.classList.contains('video--link'))
              t = a.querySelector('.video__title');
          else if (a.classList.contains('pt-hist-card'))
              t = a.querySelector('.pt-hist-title');
          else
              return;
          clearTimeout(timer);
          var token = ++watchedToken;
          timer = setTimeout(function () {
              var name = ((t && t.textContent) || a.getAttribute('title') || '').replace(/\s+/g, ' ');
              lookupVideoBackdrop(name, function (url) {
                  if (token !== watchedToken || document.body.classList.contains('pt-reco'))
                      return;
                  if (url)
                      showRecoBackdrop(url);
                  else
                      hideRecoBackdrop();
              });
          }, WATCHED_DWELL_MS);
      }, true);
  }

  var THUMB_MS = 500;
  var thumbTimer = 0;
  var thumbLink = null;
  function thumbImages(link) {
      return link.querySelectorAll('img.thumb');
  }
  function showThumb(imgs, idx) {
      for (var i = 0; i < imgs.length; i++)
          imgs[i].style.display = i === idx ? '' : 'none';
  }
  function stopThumbs() {
      clearInterval(thumbTimer);
      thumbTimer = 0;
      if (thumbLink) {
          var imgs = thumbImages(thumbLink);
          if (imgs.length > 1)
              showThumb(imgs, 0);
      }
      thumbLink = null;
  }
  function startThumbs(link) {
      stopThumbs();
      var imgs = thumbImages(link);
      if (imgs.length < 2)
          return;
      for (var i = 0; i < imgs.length; i++) {
          var ds = imgs[i].getAttribute('data-src');
          if (ds && imgs[i].getAttribute('src') !== ds)
              imgs[i].setAttribute('src', ds);
      }
      thumbLink = link;
      var idx = 0;
      thumbTimer = setInterval(function () {
          var hovered = false;
          try {
              hovered = link.matches(':hover');
          }
          catch (e) { }
          if (hovered)
              return;
          idx = (idx + 1) % imgs.length;
          showThumb(imgs, idx);
      }, THUMB_MS);
  }
  function initThumbRotation() {
      document.addEventListener('focus', function (ev) {
          var a = ev.target;
          if (a && a.classList && a.classList.contains('video--link'))
              startThumbs(a);
      }, true);
      document.addEventListener('blur', function (ev) {
          if (ev.target === thumbLink)
              stopThumbs();
      }, true);
  }

  function start() {
      markLoading();
      forceDarkTheme();
      document.addEventListener('DOMContentLoaded', forceDarkTheme);
      if (location.pathname === '/' || location.pathname === '') {
          var lastHomeRedirect = 0;
          try {
              lastHomeRedirect = parseInt(sessionStorage.getItem('pt-home-redirect') || '0', 10) || 0;
          }
          catch (e) { }
          if (Date.now() - lastHomeRedirect > 15000) {
              try {
                  sessionStorage.setItem('pt-home-redirect', String(Date.now()));
              }
              catch (e) { }
              location.replace('/oblibena-videa/');
              return;
          }
      }
      var leaveTimer = 0;
      window.addEventListener('pagehide', flushAvailability);
      document.addEventListener('visibilitychange', function () { if (document.hidden)
          flushAvailability(); });
      window.addEventListener('beforeunload', function () {
          flushAvailability();
          markLoading();
          clearTimeout(leaveTimer);
          leaveTimer = setTimeout(function () {
              document.documentElement.classList.remove('pt-loading');
          }, 4000);
      });
      window.addEventListener('pageshow', function (ev) {
          if (ev.persisted && document.body && document.body.classList.contains('pt-ready')) {
              document.documentElement.classList.remove('pt-loading');
              if (document.body.classList.contains('pt-favorites'))
                  reloadAvailability();
              if (refreshProfile())
                  applyProfile(true);
              else {
                  refreshHistory();
                  refreshSeries();
              }
          }
      });
      injectCss();
      if (!document.getElementById('tizenprehrajto-styles')) {
          var earlyDone_1 = function () {
              markLoading();
              injectCss();
              return !!document.getElementById('tizenprehrajto-styles');
          };
          var cssTimer_1 = setInterval(function () {
              if (earlyDone_1())
                  clearInterval(cssTimer_1);
          }, 10);
          if (window.MutationObserver) {
              try {
                  var earlyObs_1 = new MutationObserver(function () {
                      if (earlyDone_1()) {
                          earlyObs_1.disconnect();
                          clearInterval(cssTimer_1);
                      }
                  });
                  earlyObs_1.observe(document, { childList: true, subtree: true });
              }
              catch (e) { }
          }
      }
      registerMediaKeys();
      window.addEventListener('keydown', onKeyDown, true);
      whenDomReady(function () {
          refreshProfile();
          markLoading();
          injectCss();
          var type = pageType();
          var launch = isAppLaunch();
          document.body.classList.add('pt-' + type);
          if (type === 'other')
              invalidateDeletedVideo();
          if (type === 'video')
              initVideoPage();
          if (type === 'search' || type === 'favorites')
              initThumbRotation();
          if (type === 'favorites') {
              addSwitchButton();
              initWatchedBackdrop();
              var recoPos = isBackNavigation() ? readRecoPos() : null;
              clearRecoPos();
              if (recoPos && getTmdbKey()) {
                  openReco(recoPos);
              }
              else if (launch && location.pathname.indexOf('/oblibena-videa') === 0) {
                  clearRecoPos();
                  openReco();
              }
          }
          observeLayout(type);
          revealWhenSettled(type);
          if (type === 'home' || type === 'favorites') {
              var tries_1 = 0;
              var timer_1 = setInterval(function () {
                  var input = document.querySelector('input.video-search-phrase');
                  if (input || ++tries_1 > 20) {
                      clearInterval(timer_1);
                      autofocusOnce(type);
                  }
              }, 250);
          }
      });
  }
  start();

})();
