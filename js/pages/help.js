/*
 * help.js: the Help page (#/help) and the tutorial.
 * OWNER: Person A
 *
 * The tutorial is a short step-by-step dialog (the same wizard as Level Up),
 * so it has headings like "Step 2 of 6", Back / Next, and Escape to close.
 * It opens by itself once, on a player's first visit (see app.js), and can be
 * reopened any time from the Help page. The Help page also starts guided practice
 * (js/pages/practice.js), lists the keyboard keys, explains offline use and shows
 * "What's new" (js/data/changelog.js).
 */
(function (WASD) {
  'use strict';

  const SEEN_KEY = 'wasd.tutorialSeen.v1';
  const { esc } = WASD;

  const seen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return true; } };
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* ignore */ } };

  /** Tutorial pages: plain text and lists, so they read well with a screen reader. */
  const STEPS = [
    {
      title: 'Welcome',
      html: `
        <p>Hero's Ledger keeps your Dungeons &amp; Dragons 5th edition character sheet (2014 rules) ready at the table.</p>
        <ul class="plain-list plain-list--spaced">
          <li>Use <strong>Next</strong> and <strong>Back</strong> to move through this tour, or press Escape to close it.</li>
          <li>You can open it again any time: press <strong>Help</strong> (the ? button at the top of the screen).</li>
          <li>Your characters are saved in this browser only. Nothing is sent anywhere.</li>
        </ul>`,
    },
    {
      title: 'Your characters',
      html: `
        <ul class="plain-list plain-list--spaced">
          <li><strong>New character</strong> walks you through name, class, race and subrace, and ability scores.</li>
          <li>The <strong>Characters</strong> page lists everyone you have made. Open, export or delete them there, or import a character file.</li>
          <li>Each <strong>Level Up</strong> saves the level before it. If you want to go back, restore it from <strong>Level history</strong> on the Identity card.</li>
        </ul>`,
    },
    {
      title: 'Cards',
      html: `
        <p>Your sheet is a set of cards: Combat, Abilities &amp; Saves, Skills, Spellcasting, Equipment, Features &amp; Backstory and Identity.</p>
        <ul class="plain-list plain-list--spaced">
          <li>Press a card's title to open or close it. "Open … page" shows it on its own page.</li>
          <li><strong>Full width</strong> stretches an open card across the screen, so there is less scrolling.</li>
          <li><strong>Edit layout</strong> moves cards up and down. Put the ones you use most at the top. It also has <strong>All cards full width</strong>, and <strong>Reset order</strong> to start over with every card closed.</li>
          <li>The top of the screen shows three numbers: level, hit points and armor class. Change them in Settings.</li>
        </ul>`,
    },
    {
      title: 'In a fight',
      html: `
        <p>The Combat card has what you need on your turn:</p>
        <ul class="plain-list plain-list--spaced">
          <li>Type an amount, then <strong>Damage</strong> or <strong>Heal</strong>. <strong>Undo</strong> takes back a mistake.</li>
          <li><strong>Roll to hit</strong> and <strong>Roll damage</strong> are separate. A natural 20 turns on <strong>Critical hit</strong>, which doubles the damage dice.</li>
          <li>At 0 hit points, death saves appear. Conditions, exhaustion and rests are on the card too.</li>
          <li>Class powers such as Rage, Second Wind and Divine Smite are buttons: they spend the use and do the math.</li>
          <li>Conditions change your rolls for you. The <strong>Next d20 roll</strong> box lists what is applied, and you can ignore it for one roll.</li>
        </ul>`,
    },
    {
      title: 'The bottom bar',
      html: `
        <ul class="plain-list plain-list--spaced">
          <li><strong>Quick Page</strong> jumps to any card. On a keyboard, press its number (1 to 7, and 8 for Notes).</li>
          <li><strong>Roll</strong> rolls any dice, with a modifier. It also lists your last 100 rolls, from every card.</li>
          <li><strong>Level Up</strong> goes one step at a time. Nothing is saved until you confirm. To multiclass, press <strong>Choose another class</strong> on its first step.</li>
          <li>The line above these buttons shows, and reads out, every change.</li>
        </ul>`,
    },
    {
      title: 'Make it yours',
      html: `
        <ul class="plain-list plain-list--spaced">
          <li><strong>Settings</strong> (the sliders button at the top) has six color themes, Large text, Compact mode and the header stats.</li>
          <li>Keyboard: Tab moves, Enter or Space presses, arrow keys switch tabs and choices, Escape closes.</li>
          <li>The <strong>Help</strong> page lists these keys and what's new in the app.</li>
        </ul>`,
    },
  ];

  /** Open the tutorial. `opener` gets focus back when it closes. */
  function openTutorial(opener) {
    markSeen();
    const fresh = !WASD.hasCharacter();
    WASD.wizard.open({
      title: 'Tutorial',
      finishLabel: fresh ? 'Create my first character' : 'Finish',
      opener: opener || document.getElementById('help-link'),
      steps: STEPS.map((s) => ({ title: s.title, render: () => s.html })),
      onFinish() {
        if (fresh && !WASD.hasCharacter()) WASD.newCharacter.open(document.getElementById('start-new') || opener);
        else WASD.announce('Tutorial finished. Reopen it any time from Help.');
      },
      onCancel() {
        WASD.announce('Tutorial closed. Reopen it any time from Help.');
      },
    });
  }

  WASD.actions['help-tutorial'] = (el) => openTutorial(el);

  WASD.pages.help = {
    title: 'Help',
    render() {
      const log = WASD.changelog.map((e) => `
        <section class="changelog-entry" aria-labelledby="log-${esc(e.date)}-${esc(e.title.replace(/[^A-Za-z]+/g, '-'))}">
          <h3 id="log-${esc(e.date)}-${esc(e.title.replace(/[^A-Za-z]+/g, '-'))}">${esc(e.title)} <span class="muted">(${esc(e.date)})</span></h3>
          <ul class="plain-list plain-list--spaced">${e.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        </section>`).join('');
      return `
        <h2>Tutorial</h2>
        <p>A six-step tour of the sheet: characters, cards, combat, the bottom bar and settings.</p>
        <div class="button-row">
          <button type="button" class="btn btn--primary" id="help-tutorial" data-action="help-tutorial" aria-haspopup="dialog">Start the tutorial</button>
          <button type="button" class="btn" id="help-practice" data-action="practice-start">Start guided practice</button>
        </div>
        <p class="hint">Guided practice: do seven real tasks (take damage, heal, attack, a saving throw, level up) with a practice character. Nothing is saved.</p>
        <h2>Keyboard</h2>
        <ul class="plain-list plain-list--spaced">
          <li><strong>Tab</strong> and <strong>Shift+Tab</strong>: move between controls.</li>
          <li><strong>Enter</strong> or <strong>Space</strong>: press a button.</li>
          <li><strong>Arrow keys</strong>: switch tabs, choices and options.</li>
          <li><strong>Escape</strong>: close a dialog without saving.</li>
          <li><strong>Quick Page, then 1 to 7</strong>: jump to a card. <strong>8</strong> opens Notes.</li>
        </ul>
        <h2>Your own content</h2>
        <p>The app comes with the free rules (SRD). On the Content packs page you can add subclasses, spells, feats, backgrounds and items from a book you own, or your homebrew. The Library has everything, the free rules and your packs, to look up and read.</p>
        <div class="button-row">
          <a href="#/content" class="btn" id="help-content">Content packs</a>
          <a href="#/library" class="btn" id="help-library">Library</a>
        </div>
        <h2>Notes and paper</h2>
        <p>Keep session notes, quests and people on the Notes page. The Print page makes a black-on-white sheet for paper or a PDF.</p>
        <div class="button-row">
          <a href="#/notes" class="btn" id="help-notes">Notes</a>
          <a href="#/print" class="btn" id="help-print">Print</a>
        </div>
        <h2>Use it offline</h2>
        <p>Open Hero's Ledger once while online: it saves itself on your device and then works without internet.
          To keep it like an app, add it to your home screen (Safari: Share, then Add to Home Screen; Chrome or Edge: Install app).</p>
        <p class="hint">Characters stay on the device and browser where you made them. On an iPad or iPhone the home-screen app and
          Safari keep separate characters, so use Export and Import on the Characters page to move them.</p>
        <h2>What's new</h2>
        ${log}`;
    },
  };

  WASD.help = { openTutorial, seen };
})(window.WASD);
