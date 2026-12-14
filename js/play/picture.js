/*
 * picture.js: the character's picture on the Identity card.
 *
 * The player picks a picture file. It is read in the browser (nothing is uploaded), made smaller with a canvas and saved
 * beside the character (WASD.setPicture in js/core/character-store.js), with the player's own description for people who
 * can't see it. Export puts it in the character file. It is shown on the Identity card, the Characters page and the
 * printed sheet.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const MAX_SIDE = 480;     // pixels: sharp on a card and on paper
  const MAX_TEXT = 200000;  // characters as saved text: the browser keeps about 5 million for everything
  const MAX_FILE = 25 * 1024 * 1024;
  const TYPES = /^image\/(jpeg|png|webp|gif|bmp|avif)$/;
  const BAD = /[<>`]/;

  const altText = (pic) => `Picture of ${WASD.character.identity.name}${pic.alt ? `: ${pic.alt}` : ''}`;
  const img = (pic, cls) => `<img class="${cls}" src="${esc(pic.data)}" alt="${esc(altText(pic))}">`;

  /** Read a picture file and make it smaller. Calls done(dataUrl) or fail(message). */
  function read(file, done, fail) {
    if (!TYPES.test(file.type)) { fail('Choose a picture file: JPG, PNG, WebP or GIF.'); return; }
    if (file.size > MAX_FILE) { fail('That picture is too big (over 25 MB). Choose a smaller one.'); return; }
    const reader = new FileReader();
    reader.onerror = () => fail('That picture could not be read.');
    reader.onload = () => {
      const im = new Image();
      im.onerror = () => fail('This browser can’t open that picture. Try it as a JPG or PNG.');
      im.onload = () => {
        const { naturalWidth: w, naturalHeight: h } = im;
        if (!w || !h) { fail('This browser can’t open that picture. Try it as a JPG or PNG.'); return; }
        let side = MAX_SIDE;
        for (let i = 0; i < 6; i++, side = Math.round(side * 0.7)) {
          const scale = Math.min(1, side / Math.max(w, h));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/webp', 0.85);
          if (!data.startsWith('data:image/webp')) { // this browser can't write WebP: JPEG, on white
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            data = canvas.toDataURL('image/jpeg', 0.85);
          }
          if (data.length <= MAX_TEXT) { done(data); return; }
        }
        fail('That picture could not be made small enough to save. Choose another one.');
      };
      im.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  // The picture in the open dialog (not saved yet), and what went wrong with the last file.
  let chosen = '';
  let error = '';
  const previewHTML = () => (error ? `<p class="field-error">${WASD.icon('warning')} ${esc(error)}</p>` : '')
    + (chosen ? `<p>This picture will be used:</p><img class="portrait" src="${esc(chosen)}" alt="The picture you chose">` : '<p class="muted">No picture chosen yet.</p>');
  function showPreview() {
    const box = document.getElementById('picture-preview');
    if (box) box.innerHTML = previewHTML();
  }
  WASD.inputs['picture-file'] = (el) => {
    const file = el.files && el.files[0];
    if (!file) return;
    read(file, (data) => { chosen = data; error = ''; showPreview(); WASD.wizard.say('Picture ready. Now describe it, then press Save picture.'); },
      (message) => { error = message; showPreview(); WASD.wizard.say(message); });
  };

  WASD.actions['picture-edit'] = (el) => {
    const now = WASD.getPicture();
    chosen = now ? now.data : '';
    error = '';
    const { name } = WASD.character.identity;
    WASD.wizard.open({
      title: `Picture of ${name}`,
      finishLabel: 'Save picture',
      opener: el,
      initial: { pictureAlt: now ? now.alt : '' },
      steps: [{
        title: now ? 'Change the picture' : 'Add a picture',
        render: ({ fields: f }) => `
          <div class="field">
            <label for="picture-file">Picture file</label>
            <input type="file" class="input" id="picture-file" data-input="picture-file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif" aria-describedby="picture-file-hint">
            <p class="hint" id="picture-file-hint">JPG, PNG, WebP or GIF. It is made smaller and saved in this browser; nothing is uploaded.</p>
          </div>
          <div id="picture-preview">${previewHTML()}</div>
          <div class="field">
            <label for="picture-alt">Describe the picture (optional)</label>
            <input class="input" type="text" id="picture-alt" name="pictureAlt" maxlength="300" autocomplete="off" value="${esc(f.pictureAlt || '')}" aria-describedby="picture-alt-hint">
            <p class="hint" id="picture-alt-hint">For people who can’t see it, read out by screen readers. For example: a halfling in a green cloak, holding a lantern.</p>
          </div>`,
        validate: ({ fields: f }) => {
          if (!chosen) return { message: error || 'Choose a picture file first.', field: 'picture-file' };
          if (BAD.test(f.pictureAlt || '')) return { message: 'Please leave out the characters < > and `.', field: 'picture-alt' };
          return null;
        },
      }],
      onFinish({ fields: f }) {
        const ok = WASD.setPicture({ data: chosen, alt: String(f.pictureAlt || '').trim() });
        const back = document.getElementById('picture-edit');
        if (back) back.focus();
        WASD.announce(ok ? `Picture of ${name} saved.` : 'The picture could not be saved: this browser’s storage is full. Nothing was changed.');
      },
      onCancel() { WASD.announce('Picture not changed.'); },
    });
  };

  WASD.actions['picture-remove'] = async (el) => {
    const { name } = WASD.character.identity;
    const ok = await WASD.confirm({ opener: el, title: 'Remove the picture?', message: `The picture of ${name} is removed from this browser. The file on your device stays.`, confirmLabel: 'Remove picture' });
    if (!ok) { WASD.announce('Picture kept.'); return; }
    WASD.setPicture(null);
    const next = document.getElementById('picture-edit');
    if (next) next.focus();
    WASD.announce('Picture removed.');
  };

  /** The top of the Identity card: the picture, and the buttons to add, change or remove it. */
  function cardHTML() {
    const pic = WASD.getPicture();
    return `
      <div class="portrait-box">
        ${pic ? img(pic, 'portrait') : ''}
        <div class="button-row">
          <button type="button" class="btn btn--small" id="picture-edit" data-action="picture-edit" aria-haspopup="dialog">${pic ? 'Change picture' : 'Add a picture'}</button>
          ${pic ? '<button type="button" class="btn btn--small" id="picture-remove" data-action="picture-remove" aria-haspopup="dialog">Remove picture</button>' : ''}
        </div>
      </div>`;
  }

  WASD.picture = { cardHTML, img, read };
})(window.WASD);
