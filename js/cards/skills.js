/*
 * SKILLS CARD
 * OWNER: Person B
 *
 * "Proficient only" filter: a toggle button (aria-pressed) that hides untrained skills.
 * Each bonus is a button that rolls a d20 + the bonus (WASD.rollCheck, in abilities.js).
 */
(function (WASD) {
  'use strict';

  let proficientOnly = false;

  WASD.actions['skills-filter'] = () => {
    proficientOnly = !proficientOnly;
    WASD.refresh();
    WASD.announce(proficientOnly ? 'Showing proficient skills only.' : 'Showing all skills.');
  };

  const LEVELS = [['none', 'Not proficient'], ['proficient', 'Proficient'], ['expertise', 'Expertise (double)']];
  const slug = (n) => n.toLowerCase().replace(/[^a-z]+/g, '-');

  /** Change skills: one dialog with a dropdown per skill. For background, race and feat skills too. */
  WASD.actions['change-skills'] = (btn) => {
    const ch = WASD.character;
    const initial = {};
    ch.skills.forEach((s) => { initial[`skill-${slug(s.name)}`] = s.proficiency; });
    const cls = WASD.classData[ch.identity.className];
    const sc = cls && cls.skillChoice;
    const classHint = sc ? `${ch.identity.className}: ${sc.count} skills from ${sc.from ? sc.from.join(', ') : 'any skills'}.` : '';
    WASD.wizard.open({
      title: 'Change skills',
      finishLabel: 'Save skills',
      opener: btn,
      initial,
      steps: [{
        title: 'Skill proficiencies',
        render: ({ fields: f }) => `
          <p class="hint">${WASD.esc(classHint)} Your background gives two more, and some races and feats give others. Expertise doubles your proficiency bonus (Rogue and Bard features).</p>
          <div class="skill-edit">${ch.skills.map((s) => {
            const id = `skill-${slug(s.name)}`;
            return `<div class="field">
              <label for="edit-${id}">${WASD.esc(s.name)} <span class="tag">${WASD.esc(s.ability.toUpperCase())}</span></label>
              <select class="input" id="edit-${id}" name="${id}">${LEVELS.map(([v, l]) => `<option value="${v}"${f[id] === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
            </div>`;
          }).join('')}</div>`,
      }],
      onFinish({ fields: f }) {
        const before = WASD.raw.proficiencies.skills || {};
        WASD.updateCharacter((raw) => {
          const skills = {};
          // What the background, a feat or a choice gives isn't saved here too, or it would look like you had it twice.
          const given = WASD.character.skills.filter((s) => s.proficiency === 'proficient' && !before[s.name]).map((s) => s.name);
          WASD.character.skills.forEach((s) => {
            const v = f[`skill-${slug(s.name)}`];
            if ((v === 'proficient' && !given.includes(s.name)) || v === 'expertise') skills[s.name] = v;
          });
          raw.proficiencies.skills = skills;
        });
        const n = WASD.character.skills.filter((s) => s.proficiency !== 'none').length;
        WASD.announce(`Skills saved. Proficient in ${n} skill${n === 1 ? '' : 's'}.`);
      },
    });
  };

  WASD.registerCard({
    id: 'skills',
    title: 'Skills',
    icon: 'check',

    summary(ch) {
      const best = ch.skills.reduce((top, s) => (s.bonus > top.bonus ? s : top));
      return `${best.name} ${WASD.signed(best.bonus)} · Passive Perception ${ch.passivePerception}`;
    },

    render(ch) {
      const { esc } = WASD;

      // Proficiency is shown as a TEXT tag, not just an icon or color.
      const shown = ch.skills.filter((s) => !proficientOnly || s.proficiency !== 'none');
      const rows = shown.map((s) => {
        const tag = (s.proficiency === 'none' ? '' : ` <span class="tag tag--on">${esc(s.proficiency)}</span>`)
          + (s.disadvantage ? ` <span class="tag">disadvantage (${esc(s.disadvantage)})</span>` : '');
        const id = `skill-${s.name.toLowerCase().replace(/[^a-z]+/g, '-')}`;
        return `<li class="skill-row"><span>${esc(s.name)} <span class="tag">${esc(s.ability.toUpperCase())}</span>${tag}</span>${WASD.rollButton(id, `${s.name} check`, s.bonus, { effects: s.effects, always: s.disadvantage, minRoll: s.minRoll, minTotal: s.minTotal })}</li>`;
      }).join('');

      return `
        <p><strong>Passive Perception:</strong> ${ch.passivePerception}</p>
        <div class="button-row">
          <button type="button" class="btn btn--small btn--toggle" id="skills-filter" data-action="skills-filter"
                  aria-pressed="${proficientOnly}">Proficient only</button>
          <button type="button" class="btn btn--small" id="change-skills" data-action="change-skills" aria-haspopup="dialog">Change skills</button>
        </div>
        <p class="hint">Press a bonus to roll a d20 with it.</p>
        ${WASD.rollModeHTML('skills')}
        <ul class="skill-list">${rows}</ul>
        ${WASD.lastCheckHTML('skills')}`;
    },
  });
})(window.WASD);
