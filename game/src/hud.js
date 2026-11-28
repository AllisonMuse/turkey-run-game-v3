// Gobble Run 3D v3 — the DOM layer: HUD, menus, shop, end screens, toasts.
// The 3D canvas shows the farm; everything the player reads lives in the
// DOM above it: score, distance, hearts, feathers, corn, stamina, the
// Fury meter, the combo, the farmer's closeness, the dinner bell, and
// the weather. The shop between stages sells eight upgrades.
// v3's end screen is the WHAT HAPPENED report: what each stage did to
// Pip, where the score came from, and a grade — the flight winner's
// post-run report, done for a turkey.

const GobbleHud = (function () {
  function el(id) { return document.getElementById(id); }

  function hearts(n, max) {
    let s = '';
    for (let i = 0; i < max; i++) s += i < n ? '♥' : '♡';
    return s;
  }

  function gradeFor(state) {
    // S: escaped with most feathers and barely a scratch. C: limped out.
    if (state.mode !== 'escaped') return '—';
    let g = 100;
    g -= (state.maxHearts - state.hearts) * 12;
    g -= Math.max(0, 9 - state.feathers) * 4;
    g -= Math.max(0, 10 - state.nearMiss) * 2;
    g += state.stagesBeatBell * 5;
    if (g >= 95) return 'S';
    if (g >= 80) return 'A';
    if (g >= 65) return 'B';
    return 'C';
  }

  function render(state) {
    const hud = el('hud');
    if (!hud) return;
    hud.style.display = state.mode === 'play' ? 'block' : 'none';
    const gobble = el('gobble-btn');
    if (gobble) gobble.style.display = state.mode === 'play' ? 'block' : 'none';
    if (state.mode !== 'play') return;
    el('hud-score').textContent = 'Score ' + Math.floor(state.score);
    el('hud-dist').textContent = Math.floor(state.totalDistance) + ' m';
    el('hud-hearts').textContent = hearts(state.hearts, state.maxHearts) + (state.shield ? ' 🛡' : '');
    el('hud-feathers').textContent = '◆ ' + state.feathers + '/9';
    el('hud-corn').textContent = '🌽 ' + state.corn + (state.combo > 1 ? ' ×' + state.combo : '');
    el('hud-stage').textContent = GobbleConfig.stages[state.stageIndex % 3].name + (state.endless ? ' · Endless' : '');
    el('hud-weather').textContent = GobbleConfig.stages[state.stageIndex % 3].weather;
    const stamina = el('hud-stamina');
    stamina.style.width = Math.round(state.player.stamina) + '%';
    stamina.style.background = state.player.stamina < 25 ? '#e84a4a' : '#ffd94a';
    // Fury: gold when full, and the button prompt appears with it.
    const fury = el('hud-fury');
    fury.style.width = Math.round(state.fury) + '%';
    fury.style.background = state.fury >= 100 ? '#ffd94a' : '#c98a3c';
    el('hud-fury-label').textContent = state.fury >= 100
      ? 'TURKEY FURY READY — press G!'
      : (GobblePlayer.inFury(state.player, state.now) ? 'TURKEY FURY!' : 'Fury');
    // The farmer meter: how close Bramwell is, from safe green to caught red.
    const gap = state.chaser.gap;
    const closeness = 1 - Math.max(0, Math.min(1, gap / 20));
    const farmer = el('hud-farmer');
    farmer.style.width = Math.round(closeness * 100) + '%';
    farmer.style.background = closeness > 0.75 ? '#e84a4a' : closeness > 0.45 ? '#ff9a3c' : '#7ab85a';
    el('hud-farmer-label').textContent = state.player.hidden
      ? 'HIDDEN'
      : (state.chaser.pincerActive ? 'PINCER! Biscuit is herding you!' : (closeness > 0.75 ? 'HE IS CLOSE!' : 'Farmer'));
    el('hud-bell').textContent = state.bellRang ? '🔔 RANG!' : '🔔 ' + Math.ceil(state.bellLeft) + 's';
    el('hud-hidden').style.display = state.player.hidden ? 'block' : 'none';
    el('hud-sprint').style.display = state.player.sprinting ? 'block' : 'none';
    el('hud-gust').style.display = state.gustWarning > 0 ? 'block' : 'none';
    if (state.gustWarning > 0) {
      el('hud-gust').textContent = state.gustDir < 0 ? '💨 GUST FROM THE RIGHT!' : '💨 GUST FROM THE LEFT!';
    }
    el('hud-net').style.display = state.chaser.netTelegraph > 0 ? 'block' : 'none';
  }

  function toast(message) {
    const t = el('toast');
    if (!t) return;
    t.textContent = message;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.style.opacity = '0'; }, 2600);
  }

  function flashHit() {
    const f = el('hit-flash');
    if (!f) return;
    f.style.opacity = '0.45';
    setTimeout(function () { f.style.opacity = '0'; }, 180);
  }

  function showIntro(name, sub, weather, weatherDesc) {
    el('intro-title').textContent = name;
    el('intro-sub').textContent = sub;
    el('intro-weather').textContent = 'Weather: ' + weather + ' — ' + weatherDesc;
    el('intro-card').style.display = 'block';
    el('hud').style.display = 'none';
  }

  function hideIntro() { el('intro-card').style.display = 'none'; }

  function showShop(state) {
    const list = el('shop-list');
    list.innerHTML = '';
    GobbleConfig.shop.forEach(function (item, i) {
      const level = state.upgrades[item.id];
      const row = document.createElement('div');
      row.className = 'shop-row';
      const next = level >= 3 ? 'MAX' : '🌽 ' + item.cost[level];
      row.innerHTML = '<span class="shop-key">' + (i + 1) + '</span>' +
        '<span class="shop-name">' + item.name + '</span>' +
        '<span class="shop-level">' + '●'.repeat(level) + '○'.repeat(3 - level) + '</span>' +
        '<span class="shop-desc">' + item.desc + '</span>' +
        '<span class="shop-cost">' + next + '</span>';
      row.addEventListener('click', function () { GobbleGame.buyUpgrade(state, i); });
      list.appendChild(row);
    });
    el('shop-corn').textContent = 'Your corn: 🌽 ' + state.corn;
    el('shop-screen').style.display = 'block';
  }

  function renderShop(state) {
    // Re-render the shop after a purchase, keeping the screen open.
    if (el('shop-screen').style.display === 'block') showShop(state);
  }

  function hideShop() { el('shop-screen').style.display = 'none'; }

  // --- The WHAT HAPPENED report. -----------------------------------------
  function stageLine(s) {
    // One line per stage: what happened there, in plain words.
    const bell = s.beatBell ? 'beat the bell (+500)' : 'the bell rang on him';
    const hits = s.hits === 0 ? 'untouched' : s.hits + (s.hits === 1 ? ' stumble' : ' stumbles');
    const hide = s.hides > 0 ? ', hid ' + s.hides + (s.hides === 1 ? ' time' : ' times') : '';
    return GobbleConfig.stages[s.index % 3].name + ': ' + s.metres + ' m, ' +
      s.feathers + ' feather' + (s.feathers === 1 ? '' : 's') + ', ' +
      s.nearMiss + ' near miss' + (s.nearMiss === 1 ? '' : 'es') + ', ' + hits + hide + ', ' + bell + '.';
  }

  function showEnd(escaped, reason, state) {
    el('end-title').textContent = escaped ? 'FREEDOM!' : 'CAUGHT!';
    el('end-title').style.color = escaped ? '#ffd94a' : '#ff6a5a';
    el('end-reason').textContent = escaped
      ? 'Pip slipped through the gate into the moonlit hills. Dinner is cancelled.'
      : reason + '. Tonight, Pip is dinner.';
    // Score breakdown: where every point came from.
    const b = state.scoreParts;
    const lines = state.stageReports.map(stageLine);
    const story = escaped
      ? (state.stageReports.filter(function (s) { return s.hits === 0; }).length === 3
        ? 'Three stages, not a scratch. Bramwell never laid a hand on him.'
        : (state.pincersEscaped > 0
          ? 'He broke out of ' + state.pincersEscaped + (state.pincersEscaped === 1 ? ' pincer' : ' pincers') + ' and outran the bell. A legend in feathers.'
          : 'He outran the farmer, the dog, the knives and the oven — and he did it before dawn.'))
      : (state.chaser.gap <= 0.8
        ? 'Bramwell closed the last metre with his net already swinging.'
        : 'The farm kept what it caught.');
    el('end-stats').innerHTML =
      '<b>WHAT HAPPENED</b><br>' + lines.join('<br>') + '<br><br>' +
      'Score <b>' + Math.floor(state.score) + '</b> — distance ' + b.distance +
      ' · corn ' + b.corn + ' · feathers ' + b.feathers + ' · near misses ' + b.nearMiss +
      ' · bell bonuses ' + b.bell + '<br>' +
      'Distance <b>' + Math.floor(state.totalDistance) + ' m</b> · Corn <b>' + state.corn +
      '</b> · Golden feathers <b>' + state.feathers + '/9</b> · Near misses <b>' + state.nearMiss +
      '</b> · Gobbles <b>' + state.gobbles + '</b> · Furies <b>' + state.furies +
      '</b> · Best stage <b>' + GobbleConfig.stages[state.bestStage % 3].name + '</b><br>' +
      '<b>Grade ' + gradeFor(state) + '</b> — ' + story;
    el('end-continue').textContent = escaped ? 'Keep running — endless mode (Enter)' : 'Run again (Enter)';
    el('end-screen').style.display = 'block';
    el('hud').style.display = 'none';
  }

  function hideEnd() { el('end-screen').style.display = 'none'; }

  function showPause(show) {
    el('pause-screen').style.display = show ? 'block' : 'none';
  }

  return {
    render: render,
    toast: toast,
    flashHit: flashHit,
    showIntro: showIntro,
    hideIntro: hideIntro,
    showShop: showShop,
    renderShop: renderShop,
    hideShop: hideShop,
    showEnd: showEnd,
    hideEnd: hideEnd,
    showPause: showPause,
  };
})();

window.GobbleHud = GobbleHud;
