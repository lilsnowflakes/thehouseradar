/* LA House Radar 2027: filters, row drawer, preview player, theme toggle. Rows are already in the page. */
(function () {
  'use strict';
  var root = document.documentElement, btn = document.getElementById('lhr-theme-toggle');
  var ledger = document.getElementById('lhr-ledger-rows'), filters = document.getElementById('lhr-filters');
  var rows = [].slice.call(ledger.querySelectorAll('.lhr-row'));
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }

  function label() { btn.textContent = root.getAttribute('data-theme') === 'dark' ? 'Light' : 'Dark'; btn.setAttribute('aria-label', btn.textContent + ' mode'); }
  btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('lhr-theme', next); } catch (e) {}
    label();
  });
  label();

  /* "tonight" is the LA night: until 6am it is still last night */
  var today;
  try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(Date.now() - 216e5)); }
  catch (e) { today = new Date().toISOString().slice(0, 10); }
  var t = new Date(today + 'T12:00:00');
  document.getElementById('lhr-today').textContent = 'Live Guide · ' + t.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

  function show(filter) {
    var n = 0, last = '';
    ledger.querySelectorAll('.lhr-day').forEach(function (x) { x.remove(); });
    rows.forEach(function (r) {
      var d = r.getAttribute('data-d');
      var ok = d >= today && (filter === 'Tonight' ? d === today : filter === 'This week' || r.getAttribute('data-tags').split('|').indexOf(filter) !== -1);
      r.hidden = !ok;
      if (!ok) return;
      n++;
      if (filter !== 'Tonight' && d !== last) {
        var h = document.createElement('h2');
        h.className = 'lhr-day';
        h.textContent = d === today ? 'Tonight' : new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
        ledger.insertBefore(h, r);
        last = d;
      }
    });
    document.getElementById('lhr-none').hidden = n > 0;
    filters.querySelectorAll('.lhr-chip').forEach(function (c) {
      var on = c.getAttribute('data-filter') === filter;
      c.classList.toggle('active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  filters.addEventListener('click', function (e) {
    var c = e.target.closest('.lhr-chip');
    if (c) show(c.getAttribute('data-filter'));
  });

  function open(row, on) {
    row.classList.toggle('open', on);
    row.querySelector('.lhr-chevron').setAttribute('aria-expanded', on ? 'true' : 'false');
  }

  var saved = get('labHearts', []);
  function paintSaved() {
    ledger.querySelectorAll('.lhr-save-btn').forEach(function (b) {
      var on = saved.indexOf(b.getAttribute('data-save')) !== -1;
      b.textContent = on ? 'Saved to My picks' : 'Save to My picks';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  var audio = null, playing = null;
  function stop() {
    if (audio) audio.pause();
    if (playing) { playing.innerHTML = '&#9654;'; playing.closest('.lhr-player').classList.remove('playing'); playing = null; }
  }
  function play(b) {
    if (playing === b) { stop(); return; }
    stop();
    if (!audio) { audio = new Audio(); audio.addEventListener('ended', stop); }
    playing = b;
    b.innerHTML = '&#10074;&#10074;';
    b.closest('.lhr-player').classList.add('playing');
    var url = b.getAttribute('data-pv');
    if (url) { audio.src = url; audio.play().catch(stop); return; }
    audio.src = window.RADAR_SILENT; audio.play().catch(function () {});   /* iPhone: start inside the tap */
    window.dzClip(b.getAttribute('data-dz'), function (u) {
      if (playing !== b) return;
      if (!u) { stop(); return; }
      audio.src = u; audio.play().catch(stop);
    });
  }

  ledger.addEventListener('click', function (e) {
    var el = e.target.closest('.lhr-play-btn');
    if (el) { play(el); return; }
    el = e.target.closest('.lhr-save-btn');
    if (el) {
      saved = get('labHearts', []);
      var id = el.getAttribute('data-save'), i = saved.indexOf(id);
      if (i < 0) saved.push(id); else saved.splice(i, 1);
      try { localStorage.setItem('labHearts', JSON.stringify(saved)); } catch (err) {}
      paintSaved();
      return;
    }
    el = e.target.closest('.lhr-share-btn');
    if (el) {
      var row = el.closest('.lhr-row'), url = location.href.split('#')[0] + '#' + row.id;
      if (navigator.share) { navigator.share({ title: row.querySelector('.lhr-title span').textContent, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () {
        el.textContent = 'Link copied';
        setTimeout(function () { el.textContent = 'Share event'; }, 1600);
      }).catch(function () {});
      return;
    }
    if (e.target.closest('a')) return;
    var sum = e.target.closest('.lhr-row-summary');
    if (sum) { var r = sum.parentNode; open(r, !r.classList.contains('open')); }
  });

  paintSaved();
  show('Tonight');
  var linked = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (linked && linked.classList.contains('lhr-row')) {
    if (linked.hidden) show('This week');
    open(linked, true);
    linked.scrollIntoView();
  }
})();
