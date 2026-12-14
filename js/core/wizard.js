/*
 * wizard.js: one step-by-step dialog, shared by Level Up and the guided build.
 *
 *   WASD.wizard.open({
 *     title: 'Level Up',                 // small label above the step heading (text, or state => text)
 *     finishLabel: 'Confirm level up',   // text of the button on the last step
 *     opener: buttonEl,                  // focus returns here when the wizard closes
 *     initial: { ... },                  // starting values for state.fields
 *     steps: [{
 *       title: 'Hit points',
 *       render(state) -> HTML string,
 *       validate(state) -> null | { message, field }   // field = id to focus
 *       actions: { name(state, el) },     // <button data-wiz-action="name">; if it makes a `when` step
 *                                         // appear before this one, that step is shown.
 *                                         // It can set state.focus to the id that gets focus after the redraw
 *       rerenderOnChange: true,           // redraw after a field changes, or (el) => boolean
 *       when(state) -> boolean,            // optional: show this step only when true
 *       maybe(state) -> boolean,           // optional: while `when` is false, could it still come, after a choice not made
 *                                          // yet (a class that casts)? The heading then gives a range: "Step 1 of 6 to 9"
 *     }, ...],
 *     onFinish(state),                   // after the last step validates
 *   });
 *
 * Accessibility:
 *   - Native <dialog> + showModal(): the page behind is inert, Escape closes.
 *   - Each step's heading reads "Step 2 of 4: Proficiency" and gets focus when
 *     the step changes, so screen readers announce where you are.
 *   - Errors appear in a role="alert" message and focus moves to the field.
 *   - Form fields with a `name` are saved to state.fields automatically.
 *   - Nothing is changed until onFinish; Cancel or Escape discards everything.
 *   - A click outside does NOT close it (no lost choices by accident).
 */
(function (WASD) {
  'use strict';

  const dlg = document.getElementById('wizard-dialog');
  const form = document.getElementById('wizard-form');
  const kicker = document.getElementById('wizard-kicker');
  const heading = document.getElementById('wizard-heading');
  const body = document.getElementById('wizard-body');
  const errorEl = document.getElementById('wizard-error');
  const live = document.getElementById('wizard-live');
  const backBtn = document.getElementById('wizard-back');
  const nextBtn = document.getElementById('wizard-next');
  const cancelBtn = document.getElementById('wizard-cancel');

  let cfg = null;
  let state = null;
  let index = 0;
  let finished = false;

  const modal = WASD.modal(dlg, {
    backdropClose: false,
    onClose() {
      if (cfg && !finished && cfg.onCancel) cfg.onCancel();
      cfg = null;
    },
  });

  // A step can have `when(state)`: it is only shown (and counted) when that returns true,
  // e.g. the Spells step of New character only for classes that cast at 1st level.
  const visible = () => cfg.steps.filter((s) => !s.when || s.when(state));
  const step = () => visible()[index];
  /** Steps not shown now that a choice still to be made could add. */
  const possible = () => cfg.steps.filter((s) => s.when && s.maybe && !s.when(state) && s.maybe(state)).length;

  /** Announce inside the dialog (the page's own status region is inert while it is open). */
  function say(message) {
    live.textContent = '';
    setTimeout(() => { live.textContent = message; }, 50);
  }

  function showError(err) {
    body.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (!err) {
      errorEl.hidden = true;
      errorEl.textContent = '';
      return;
    }
    errorEl.textContent = err.message;
    errorEl.hidden = false;
    const field = err.field && document.getElementById(err.field);
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  /** The title, "Step 2 of 4: ..." ("Step 1 of 6 to 9: ..." while choices can still add steps) and Next or the finish label. Choices can change them (another class has other steps). */
  function labels() {
    const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    set(nextBtn, index === visible().length - 1 ? cfg.finishLabel : 'Next');
    set(kicker, typeof cfg.title === 'function' ? cfg.title(state) : cfg.title);
    const n = visible().length;
    const more = possible();
    set(heading, `Step ${index + 1} of ${more ? `${n} to ${n + more}` : n}: ${step().title}`);
  }

  /** Draw the current step. focusHeading: true when arriving at a new step. */
  function render(focusHeading) {
    labels();
    body.innerHTML = step().render(state);
    showError(null);
    backBtn.hidden = index === 0;
    if (focusHeading) heading.focus();
  }

  /**
   * Redraw the same step after a change, keeping focus on the same control.
   * If that control is gone (e.g. "Roll d8" is replaced by the result), focus
   * moves to Next, the logical next action, so focus never falls out of the dialog.
   */
  function redraw(focusId) {
    labels();
    body.innerHTML = step().render(state);
    const el = focusId && document.getElementById(focusId);
    if (el) el.focus();
    else nextBtn.focus();
  }

  // Save every named field into state.fields.
  function store(el) {
    if (!el.name) return;
    if (el.type === 'radio') { if (el.checked) state.fields[el.name] = el.value; }
    else state.fields[el.name] = el.value;
  }
  body.addEventListener('input', (event) => store(event.target));
  body.addEventListener('change', (event) => {
    store(event.target);
    const again = step().rerenderOnChange;
    if (event.target.name && (typeof again === 'function' ? again(event.target) : again)) redraw(event.target.id);
  });

  body.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-wiz-action]');
    if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
    const fn = step().actions && step().actions[btn.dataset.wizAction];
    if (!fn) return;
    const was = step();
    const message = fn(state, btn);
    showError(null);
    if (step() !== was) render(true); // the action added a step here: go to it
    else redraw(state.focus || btn.id);
    state.focus = '';
    if (message) say(message);
  });

  // Next / Finish is the form's submit button, so Enter in a text field moves on too.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!cfg) return;
    body.querySelectorAll('[name]').forEach(store);
    const err = step().validate ? step().validate(state) : null;
    if (err) { showError(err); return; }
    if (index === visible().length - 1) {
      finished = true;
      const done = cfg.onFinish;
      const s = state;
      modal.close();
      done(s);
      return;
    }
    index += 1;
    render(true);
  });

  backBtn.addEventListener('click', () => {
    if (index === 0) return;
    index -= 1;
    render(true);
  });

  cancelBtn.addEventListener('click', () => modal.close());

  WASD.wizard = {
    open(config) {
      cfg = config;
      state = { fields: { ...(config.initial || {}) } };
      index = 0;
      finished = false;
      render(false);
      modal.open(config.opener, heading);
    },
    say,
  };
})(window.WASD);
