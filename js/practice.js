/*
 * practice.js: guided practice. The player gets a practice character (a Human Fighter built from
 * the class data, kept in memory only: see WASD.startPractice in character-store.js) and a short
 * list of real tasks to do with the actual controls: open the Combat page, take damage, heal,
 * roll to hit and damage, roll a saving throw with advantage, and level up.
 *
 * The guide panel at the top of the page says what to do and why. Each task finishes by itself when
 * the app sees it done (checked after every redraw). "Show me" moves focus to the control to use,
 * "Skip this step" moves on, and "End practice" goes back. Nothing from practice is saved.
 *
 * Accessibility: the panel is a labelled region, its buttons are real buttons, and progress is read
 * out through its own polite live region, so it doesn't cut off the app's own announcements.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const panel = document.getElementById('practice-panel');
  const hp = () => WASD.character.combat.hp.current;

  /*
   * Each step: title, task (what to do), why (what it teaches), check(state) -> done?, show() -> the
   * element to focus for "Show me" (it may change the page first), start(state) to note values.
   */
  const STEPS = [
    {
      title: 'Open the Combat page',
      task: 'Open the Combat card on its own page. On the hub, choose “Open Combat page”, or press Quick Page in the bottom bar and choose Combat (or press 1).',
      why: 'Every card has its own page. Quick Page jumps to any card from anywhere.',
      check: () => location.hash === '#/card/combat',
      show: () => document.getElementById('open-quick-page'),
    },
    {
      title: 'Take damage',
      task: 'A goblin hits you for 7. On the Combat card, type 7 in Amount, then press Damage.',
      why: 'Damage comes off temporary hit points first, then hit points. Undo puts it back if you make a mistake.',
      start: (st) => { st.hp = hp(); },
      check: (st) => hp() <= st.hp - 7,
      show: () => { go('#/card/combat'); return document.getElementById('hp-amount'); },
    },
    {
      title: 'Heal',
      task: 'Drink a potion: type 3 in Amount, then press Heal.',
      why: 'Healing can’t go above your hit point maximum.',
      start: (st) => { st.hp = hp(); },
      check: (st) => hp() > st.hp,
      show: () => { go('#/card/combat'); return document.getElementById('hp-amount'); },
    },
    {
      title: 'Roll to hit',
      task: 'Attack the goblin: under Attacks, press “Roll to hit” for the Longsword.',
      why: 'The app rolls a d20 and adds your attack bonus. A natural 20 is a critical hit.',
      start: (st) => { st.roll = WASD.lastRoll; },
      check: (st) => !!WASD.lastRoll && WASD.lastRoll !== st.roll && /roll to hit/.test(WASD.lastRoll.title),
      show: () => { go('#/card/combat'); return document.getElementById('roll-hit-longsword'); },
    },
    {
      title: 'Roll damage',
      task: 'You hit! Press “Roll damage” for the Longsword.',
      why: 'Damage is shown for each damage type, so resistances are easy to apply.',
      start: (st) => { st.roll = WASD.lastRoll; },
      check: (st) => !!WASD.lastRoll && WASD.lastRoll !== st.roll && /roll damage/.test(WASD.lastRoll.title),
      show: () => { go('#/card/combat'); return document.getElementById('roll-dmg-longsword'); },
    },
    {
      title: 'Saving throw with advantage',
      task: 'Something helps you resist a shove. Open the Abilities card, choose Advantage under “Next d20 roll”, then press the Strength Save button.',
      why: 'Advantage rolls two d20s and keeps the higher. It goes back to Normal after one roll.',
      start: (st) => { st.check = WASD.lastCheck; },
      check: (st) => !!WASD.lastCheck && WASD.lastCheck !== st.check && WASD.lastCheck.what === 'Strength saving throw' && /advantage/.test(WASD.lastCheck.rollText || ''),
      show: () => { go('#/card/abilities'); return document.getElementById('roll-mode-abilities-advantage'); },
    },
    {
      title: 'Level up',
      task: 'You earned a level. Press Level Up in the bottom bar, choose “Take the average”, then press Next until “Confirm level up”.',
      why: 'Level Up shows every change before anything is saved. Cancel or Escape throws it away.',
      check: () => WASD.character.identity.level >= 2,
      show: () => document.getElementById('level-up-btn'),
    },
  ];

  let state = null; // { index, done: [bool], step: {} } while practicing

  function go(hash) { if (location.hash !== hash) location.hash = hash; }

  /** The practice character: a Human Fighter with the class's suggested scores (2014 rules). */
  function practiceHero() {
    const f = { charName: 'Practice Hero', className: 'Fighter', race: 'Human' };
    Object.entries(WASD.classData.Fighter.suggested).forEach(([k, v]) => { f[`score-${k}`] = String(v); });
    return WASD.newCharacter.build(f);
  }

  function say(msg) {
    const live = document.getElementById('practice-live');
    if (!live) return;
    live.textContent = '';
    setTimeout(() => { live.textContent = msg; }, 60);
  }

  function render() {
    // Redrawing replaces the panel's buttons: keep focus on the same one (or the title if it's gone).
    const had = panel.contains(document.activeElement) ? document.activeElement.id : '';
    draw();
    if (had) {
      const el = document.getElementById(had) || document.getElementById('practice-title') || document.getElementById('main');
      if (el) el.focus();
    }
  }
  function draw() {
    if (!state) { panel.hidden = true; panel.innerHTML = ''; return; }
    panel.hidden = false;
    const oldList = panel.querySelector('.practice-panel__list');
    const listOpen = !!oldList && oldList.open; // stays open when a step finishes
    const finished = state.index >= STEPS.length;
    const step = STEPS[state.index];
    const list = STEPS.map((s, i) => {
      const mark = state.done[i] === 'done' ? 'Done' : state.done[i] === 'skipped' ? 'Skipped' : i === state.index ? 'Now' : 'To do';
      return `<li${i === state.index ? ' aria-current="step"' : ''}><span class="tag${state.done[i] === 'done' ? ' tag--on' : ''}">${mark}</span> ${esc(s.title)}</li>`;
    }).join('');
    const own = WASD.listCharacters().length;
    panel.innerHTML = `
      <p class="practice-panel__title" id="practice-title" tabindex="-1">
        <strong>Guided practice${finished ? ': finished' : `, step ${state.index + 1} of ${STEPS.length}: ${esc(step.title)}`}</strong></p>
      ${finished
        ? `<p>Well done. You used the sheet the way you will at the table: ${state.done.filter((d) => d === 'done').length} of ${STEPS.length} tasks done.
             Nothing from practice was saved.</p>`
        : `<p id="practice-task">${esc(step.task)}</p><p class="hint">${esc(step.why)}</p>`}
      <div class="button-row">
        ${finished ? '' : `<button type="button" class="btn btn--small btn--primary" id="practice-show" data-action="practice-show">Show me</button>
        <button type="button" class="btn btn--small" id="practice-skip" data-action="practice-skip">Skip this step</button>`}
        ${finished && !own ? '<button type="button" class="btn btn--small btn--primary" id="practice-create" data-action="practice-create" aria-haspopup="dialog">Create my own character</button>' : ''}
        <button type="button" class="btn btn--small${finished && own ? ' btn--primary' : ''}" id="practice-end" data-action="practice-end">End practice</button>
      </div>
      <details class="practice-panel__list"${listOpen ? ' open' : ''}><summary id="practice-list">All practice steps</summary><ol class="plain-list">${list}</ol></details>
      <p class="visually-hidden" id="practice-live" role="status"></p>`;
  }

  /** Begin the current step (note the values its check compares against). */
  function begin() {
    state.step = {};
    const s = STEPS[state.index];
    if (s && s.start) s.start(state.step);
  }

  function advance(how) {
    state.done[state.index] = how;
    state.index += 1;
    if (state.index < STEPS.length) begin();
    render();
    const next = STEPS[state.index];
    const first = how === 'done' ? `Done: ${STEPS[state.index - 1].title}.` : 'Step skipped.';
    say(next ? `${first} Next, step ${state.index + 1} of ${STEPS.length}: ${next.task}` : `${first} Practice finished. Nothing from practice was saved.`);
  }

  /** After every redraw and page change: is the current task done? */
  function check() {
    if (!state) return;
    if (!WASD.inPractice()) { stop(false); return; } // a real character was opened or created
    if (!panel.firstElementChild) render();          // the panel is drawn once, then only on progress
    const s = STEPS[state.index];
    if (s && s.check(state.step)) advance('done');
  }
  document.addEventListener('wasd:refreshed', () => setTimeout(check, 0));
  window.addEventListener('hashchange', () => setTimeout(check, 50));

  function start() {
    WASD.startPractice(practiceHero());
    state = { index: 0, done: STEPS.map(() => ''), step: {} };
    begin();
    location.hash = '#/';
    setTimeout(() => {
      render();
      const t = document.getElementById('practice-title');
      if (t) t.focus();
      say(`Guided practice with a practice character. Nothing is saved. Step 1 of ${STEPS.length}: ${STEPS[0].task}`);
    }, 120);
  }

  function stop(byPlayer) {
    state = null;
    render();
    if (byPlayer) {
      WASD.endPractice();
      location.hash = '#/';
      setTimeout(() => {
        const h = document.getElementById('hub-title');
        if (h) h.focus();
        WASD.announce('Practice ended. Nothing from practice was saved.');
      }, 120);
    }
  }

  WASD.actions['practice-start'] = () => start();
  WASD.actions['practice-skip'] = () => advance('skipped');
  WASD.actions['practice-end'] = () => stop(true);
  WASD.actions['practice-create'] = () => {
    stop(true);
    setTimeout(() => {
      if (document.querySelector('dialog[open]')) return; // the player has already opened something else
      // This button is gone with the panel, so Cancel returns focus to the page's own button.
      WASD.newCharacter.open(document.getElementById('start-new') || document.getElementById('new-character'));
    }, 200);
  };
  WASD.actions['practice-show'] = () => {
    const s = STEPS[state.index];
    const first = s.show();
    const { hash } = location;
    // The page may have changed: find the control again after the redraw.
    setTimeout(() => {
      if (location.hash !== hash || document.querySelector('dialog[open]')) return; // the player has already gone on
      const el = (first && document.body.contains(first) ? first : null) || (s.show() || null);
      if (!el) return;
      el.focus();
      el.classList.add('practice-target');
      setTimeout(() => el.classList.remove('practice-target'), 2500);
    }, 150);
  };

  WASD.practice = { start, stop, active: () => !!state, STEPS };
})(window.WASD);
