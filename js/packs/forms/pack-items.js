/*
 * pack-items.js: the dialog for an item in a content pack (js/packs/packs.js): a weapon, armor, a magic item or other gear.
 *   WASD.packForms.item({ opener, entry })   add one to a content pack, or edit `entry`
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { describe } = WASD.items;
  const { START, fieldsOf, defFrom, weaponStep, armorStep, magicStep, useRadios, kindFields, kindError, baseFacts } = WASD.itemDialogs;
  const { val, input, onSelect, rowActions } = WASD.formParts;

  F.item = ({ opener, entry }) => {
    const from = (f) => defFrom({ ...f, itemMagic: true }, val(f, 'entryName'), ((entry || {}).extra || []).slice(1));
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add an item to a pack',
      finishLabel: 'Save item',
      opener,
      initial: entry ? fieldsOf(entry) : { ...START, ...E.firstPack(), entryName: '' },
      steps: [
        {
          title: 'Name and kind',
          rerenderOnChange: onSelect,
          actions: { toggle: rowActions.toggle }, // the weapons or armors an "any" item can be
          render: ({ fields: f }) => `
            ${entry ? '<p>Characters that already have this item keep their own copy. Change those with Edit on the Equipment card.</p>' : E.packFields(f)}
            ${input(f, 'entryName', 'Item name', { max: K.MAX.name })}
            ${kindFields(f, { facts: baseFacts, any: true })}
            ${f.itemKind === 'gear' ? useRadios(f) : ''}`,
          validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'items', '', entry) || kindError(f),
        },
        weaponStep,
        armorStep,
        { ...magicStep({ make: from }), title: 'Bonuses and magic (optional)' },
        {
          title: 'Review',
          render({ fields: f }) {
            const { value, error } = K.checkEntry('items', from(f));
            return error ? `<p>${esc(error)}</p>` : `<p><strong>${esc(value.name)}</strong><br>${esc(describe(value))}</p>${value.text ? `<p class="pre-line">${esc(value.text)}</p>` : ''}
              <p class="hint">To use it, press Add an item on the Equipment card and choose “From your content packs”.</p>`;
          },
          validate({ fields: f }) { const r = K.checkEntry('items', from(f)); return r.error ? { message: r.error } : null; },
        },
      ],
      onFinish({ fields: f }) {
        const { value } = K.checkEntry('items', from(f));
        const pack = E.store('items', f, value, entry);
        WASD.announce(pack ? `${value.name} saved in ${pack}.` : F.SAVE_FAILED);
      },
      onCancel() { WASD.announce(entry ? `${entry.name} not changed.` : 'No item added.'); },
    });
  };
})(window.WASD);
