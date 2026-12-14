# Accessibility (first pass 2026-11-20, updated 2026-11-26)

How Hero's Ledger was checked, what was fixed, and the known limits.

## How it was tested

| Check | How | Result |
|---|---|---|
| Automated WCAG 2.2 AA + best practice | axe-core 4.10 on **1,074 states**: every card page, every tab, every dialog, every wizard step, error states, half HP and 0 HP, death saves, conditions, spell slots, race choices, a full-width card, the start screen, every tutorial step, Help, Characters, Level history, class powers, several classes, content packs (every form, including classes, spellcasting, races, subraces and option lists), magic items, ammunition, earlier rolls, features open and closed, and Compact mode, in all **6 themes** | **0 issues** (the audit runs at desktop width; an earlier manual phone-width scan found only the sticky-bar false positive below) |
| Phone width and zoom | Same scan at 500px wide, and at 640px with Large text (like a laptop at 250% zoom); layout measured at 320, 360 and 640px, also in Compact mode | No sideways scrolling anywhere |
| Theme contrast | Every color pair the UI uses, in every theme (text 4.5:1, borders, icons and focus ring 3:1) | All pass |
| Focus not hidden by the sticky bar | Focused every control on the Combat page at phone width, normal and Large text | 13 of 13 fully visible |
| Keyboard and focus | Scripted tests of every flow: dialogs move focus in and return it, Escape closes, tabs use the arrow keys, focus survives every redraw | Part of the 1,828 checks that pass |
| Full walkthrough | One play session as a test (the `demo` suite): import, combat, equipment, Level Up, guided build, themes, level history; every number checked | Pass |
| Random "monkey" testing | Random keyboard actions (buttons, tabs, radios, dropdowns, disclosures, Escape, junk typed into number fields) with checks after every step: no errors, HP in range, no negatives, no duplicate ids, screen and saved data match, focus never lost. 4,800 actions on every full test run; 17,000 in the first pass | 0 failures after fixes |
| Saved data | Old-format, corrupt and unknown saved data planted before load; page reloaded mid-test | App always loads; changes survive reload |

All of these checks can be rerun with `bash tests/run.sh all` (see `tests/README.md`).

## What was fixed

1. **Duplicate ids:** returning to the Hub left the previous card page hidden in the page. Its ids (e.g. the Features tabs) then existed twice, which can confuse screen readers and focus. The hidden page is now emptied.
2. **"Reduce motion" setting was backwards:** the rule set a tiny transition duration on everything. Transitions default to *all properties*, so this **created** hundreds of transitions on every theme change. It now turns transitions and animations off completely.
3. **Controls hidden behind the bottom bar:** a keyboard user could tab to a field sitting under the sticky action bar (WCAG 2.4.11). The page now scrolls focused controls above the bar.
4. **Hub heading said too little:** the page `<h1>` was only "Ready for the next move". It now reads "Character overview: Ready for the next move", and the card list has its own label ("Character cards") instead of borrowing the heading.
5. **Pressed toggles relied on fill color:** Edit layout, Proficient only and Equipped now all show a ✓ when on, so the state is visible without color.
6. **Windows High Contrast (forced colors):** pressed buttons, the selected tab, the selected choice and the focus ring now stay visible when Windows replaces the app's colors.
7. **Extra Tab stops in tabs:** tab panels that already contain buttons no longer add an extra stop. Text-only panels keep one so their text can be reached and scrolled.
8. **Ignored label on coin counts:** removed an `aria-label` on a plain `<span>` (screen readers ignore it). The visible "Gold 15" already reads correctly.
9. **Focus fell out of the Level Up dialog** (found by random testing): pressing "Roll d8" replaces the button with the result, so keyboard focus dropped onto the page behind the dialog. Focus now moves to Next whenever the pressed control disappears.
10. **Abilities table with Large text on a phone** was wider than the screen. It now scrolls inside its own labelled box (allowed for data tables), so the page itself never scrolls sideways.
11. **Condition checkboxes were too small** (20 px, found by the audit when the conditions tracker was added). They are now 24 px, the WCAG 2.2 minimum target size.
12. **Focus lost when the guided practice panel redrew** (found by random testing): the button you were on was replaced. Focus now stays on the same button, or moves to the panel title if that button is gone.
13. **"Show all conditions" could close itself** when a condition was picked right after opening it (found by random testing). Its open state is now read before the card redraws.

Built in during the first pass: five themes (Parchment, Dark, High contrast, Forest, Arcane; a sixth, Volcanic, was added on 2026-11-25 with the original crimson palette when Parchment became brown and cream on white) and Large text (125%), in a keyboard-accessible Settings dialog. Since 2026-12-08 (players' request) the first visit uses High contrast, or Dark when the device is set to dark; Dark is now white on neutral gray.

## Known limits

- **No full screen-reader session was recorded.** The ARIA, focus order and announcements are all checked by script, and every dialog and live message was written for screen readers, but a full NVDA or VoiceOver run (the manual check in `tests/README.md`) was not done.
- **Sticky-bar false positive:** at phone width, axe flags whichever control happens to sit under the bottom bar at scroll position 0. axe does not scroll the page. Focusing any control scrolls it clear (fix 3). Since 2026-11-26 the audit skips `target-size` only when the bottom bar overlaps a control that is itself at least 24 px; every other target-size result still fails.
- **Touch:** used on a tablet, but there was no formal touch test. Targets are at least 44×44px by design (36px in Compact mode, which is off unless you turn it on; WCAG 2.2 AA asks for 24px).
