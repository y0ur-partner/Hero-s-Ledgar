# NVDA checklist

For anyone testing Hero's Ledger with the NVDA screen reader on Windows. You don't need to have used NVDA before. Testers who use a screen reader every day are especially welcome: work the way you normally do, and use the steps as a list of things to cover.

Each step says what to do, then what you should hear. NVDA adds its own words (such as "button" or "heading level 2"), so listen for the meaning, not the exact sentence. Text in quotes is what the app itself says. Dice are random, so your rolled numbers will differ.

Tick a step (`[x]`) if it works. If not, write it in [Problems found](#problems-found) with the step number, and go on. You can do the parts on different days, but do part 1 first.

| Session | |
|---|---|
| Date | |
| Tester | |
| Uses a screen reader daily? | |
| NVDA version | |
| Browser and version | |
| App version (commit or web address) | |

## Before you start

1. Install [NVDA](https://www.nvaccess.org/) (free) and use Edge, Chrome or Firefox.
2. Open the app in a **new private window**, so your own characters aren't touched. Use the website, or open `index.html` from the project folder.
3. Have `demo/kira.json` from the project folder ready. Kira is the sample character.
4. Optional: in the NVDA menu (NVDA+N), open Tools, then Speech viewer. It shows everything NVDA says as text, which helps when you write down a problem.
5. Turn off the screen or look away if you can. It is easy to miss a problem when you can see the answer.

### Keys you need

The **NVDA key** is Insert (or Caps Lock, if you chose that when installing).

| Key | What it does |
|---|---|
| Ctrl | Stop talking |
| Down / Up arrow | Read the next / previous line |
| Tab / Shift+Tab | Next / previous control |
| H / Shift+H | Next / previous heading |
| D | Next landmark (main areas of the page) |
| B, E, R | Next button, edit field, radio button |
| T, then Ctrl+Alt+arrows | Next table, then move between its cells |
| Enter or Space | Press a button |
| NVDA+Space | Switch between **browse mode** (letters move around) and **focus mode** (letters are typed) |
| NVDA+Tab | Say where the focus is |
| NVDA+T | Say the page title |
| NVDA+Q | Quit NVDA |

NVDA normally switches to focus mode by itself in a text field. If a letter key types instead of moving, or moves instead of typing, press NVDA+Space.

## 1. Start screen and import

- [ ] **1.1** Open the app and let NVDA read. You hear the title "Welcome · Hero's Ledger". On a first visit the tutorial opens by itself: you hear its title and step. Press Escape to close it, then read the short description of the app with the arrow keys.
- [ ] **1.2** Press Tab from the top of the page. The first stop is the link "Skip to content".
- [ ] **1.3** Find the file field "Or import a character file (.json)". You hear its label and a hint that nothing is uploaded.
- [ ] **1.4** Choose `kira.json`. You hear "Imported Kira, a level 4 Human Rogue. HP 27 of 31."

## 2. Finding your way around

- [ ] **2.1** Press H repeatedly. You hear one main heading, then one heading for each of the 7 cards, with a short summary (Combat's includes AC 15 and HP 27/31).
- [ ] **2.2** Press D repeatedly. You can reach the main content and the "Sheet actions" area.
- [ ] **2.3** On the Skills card heading, press Enter. You hear "expanded". Press it again: "collapsed".
- [ ] **2.4** Press **Quick Page** in the bottom bar. You hear that the dialog "Quick Page" opened, and the focus is on the Combat link.
- [ ] **2.5** In Quick Page, press 3. It should open the Skills page. *Listen closely:* in browse mode NVDA uses the number keys to look for headings, so it may say something like "no next heading" instead. Write down what happens, then try again after NVDA+Space.
- [ ] **2.6** On the Skills page, you hear the heading "Skills". NVDA+T says "Skills · Kira · Hero's Ledger".
- [ ] **2.7** Open Quick Page again and press Escape. The focus is back on the Quick Page button.

## 3. Hit points

Open the Combat page.

- [ ] **3.1** Find the hit points with the arrow keys. They read as "27 of 31", not "27 slash 31".
- [ ] **3.2** In the field **Amount**, type 5 and press **Damage**. You hear "Kira took 5 damage. HP 22 of 31." and the focus stays on Damage.
- [ ] **3.3** Type 3 in Amount and press **Heal**. You hear "Kira healed 3. HP 25 of 31."
- [ ] **3.4** Press **Undo**. You hear "Undid heal 3. HP 22 of 31."
- [ ] **3.5** Clear Amount and press Damage. The focus goes to Amount, and you hear "Enter a whole number from 1 to 999." and that the entry is invalid.
- [ ] **3.6** Type 4 in **Temporary HP** and press **Set temp HP**. You hear "Temporary HP set to 4."
- [ ] **3.7** Deal 6 damage. You hear "Kira took 6 damage. 4 absorbed by temporary HP. HP 20 of 31."

## 4. Attacks and dice

Stay on the Combat page.

- [ ] **4.1** Go through the attack buttons with Tab. Each says which weapon it is for, such as "Roll to hit with Shortsword".
- [ ] **4.2** Press **Roll to hit with Shortsword**. You hear the die, the bonus and the total, such as "Shortsword to hit: rolled 12, +5, total 17."
- [ ] **4.3** Press it again several times. Every roll is read, also when you get the same number twice.
- [ ] **4.4** Press **Critical hit**. You hear that it is pressed. Then press **Roll damage for Shortsword**: you hear "critical damage", two dice and the total.
- [ ] **4.5** Choose **Advantage** for the next d20 roll. You hear "Next d20 roll with advantage." The next roll to hit gives both dice and says which one counted.
- [ ] **4.6** Press **Roll** in the bottom bar. The "Dice roller" dialog opens. Press **Roll d20**: you hear the result, such as "1d20: rolled 15. Total 15."
- [ ] **4.7** Type 50 in **Number of dice** and press a die. The focus goes to that field, and you hear "Number of dice must be a whole number from 1 to 20." Write down if you don't hear it, or hear it more than once.
- [ ] **4.8** Press Escape. The focus is back on the Roll button.

## 5. Conditions, death saves and rest

Stay on the Combat page.

- [ ] **5.1** In **Add a condition**, choose Poisoned and press **Add**. You hear "Poisoned on" and what it does.
- [ ] **5.2** Press **Remove Poisoned**. You hear "Poisoned off." and the focus goes to the condition list, not to the top of the page.
- [ ] **5.3** Deal 20 damage. You hear "Kira took 20 damage. Kira is down at 0 HP."
- [ ] **5.4** Find the heading "Death saves" and press **Roll death save**. You hear the roll and the count, such as "1 success, 0 failures." (A 1 counts as two failures. A 20 brings Kira back with 1 HP, and the Death saves section goes away.)
- [ ] **5.5** If Kira is still down, type 5 in Amount and press **Heal**. You hear the new hit points.
- [ ] **5.6** Press **Long rest**. A dialog opens and you hear its question and what the rest does, with the focus on Cancel. Press **Long rest** in the dialog: you hear "Long rest finished. HP 31 of 31. 4 of 4 hit dice left."

## 6. Skills, abilities and equipment

- [ ] **6.1** On the Skills page, read a few rows with the arrow keys. Skills Kira is trained in say "proficient" or "expertise" in words.
- [ ] **6.2** Press **Roll Stealth check, +7**. You hear the roll and the total.
- [ ] **6.3** Press **Proficient only**. You hear that it is pressed and "Showing proficient skills only."
- [ ] **6.4** On the Abilities & Saves page, press T to reach the table. Moving between cells with Ctrl+Alt+arrows, you hear the ability (row) and the column name.
- [ ] **6.5** On the Equipment page, go to the tabs. You hear "Items", that it is a tab, and that it is selected. Right arrow moves to "Modifiers".
- [ ] **6.6** On the Items tab, press **Equipped: Studded leather**. You hear "not pressed" and "Studded leather unequipped. Armor Class 13, Speed 30 feet." Press it again to put it back on.
- [ ] **6.7** On the **Currency & consumables** tab, press **Add 1 gold**. You hear "Gold 16."

## 7. Level up

- [ ] **7.1** Press **Level Up** in the bottom bar. You hear "Level Up: Kira, Rogue 4 → 5" and "Step 1 of 4: Hit points". Write down how NVDA reads the arrow.
- [ ] **7.2** Press **Next** without choosing. You hear "Choose how to increase hit points." and the focus goes to the first choice.
- [ ] **7.3** Choose **Take the average** and press Next. You hear "Step 2 of 4: Proficiency and bonuses".
- [ ] **7.4** Read the step with the arrow keys. All of its text can be read, not only the buttons.
- [ ] **7.5** Go on to step 4, "Review", and press **Confirm level up**. You hear "Kira is now level 5. Max HP 38. Proficiency bonus +3." and the focus is back on the Level Up button.

## 8. New character and spells

- [ ] **8.1** Go back to the hub and press **New character**. You hear "Step 1 of 6 to 9: Name". Press Next with no name: you hear "Enter a name for your character."
- [ ] **8.2** Type Mira and press Next. Choose **Cleric**, then **Human**. At each step you hear the step number and its name, and each choice reads with its description.
- [ ] **8.3** In the Skills step, two skills are already chosen. Try to add a third. You hear "You can choose 2. Remove one first."
- [ ] **8.4** In the Ability scores step, press **Use suggested scores for Cleric**. You hear "Suggested scores filled in for Cleric."
- [ ] **8.5** In the Cantrips step, type a word in **Find a spell by name**. You hear how many spells are shown, and the typing isn't interrupted after every letter. Clear the field again.
- [ ] **8.6** Keep the spells already chosen, go on to Review and press **Create character**. You hear "Created Mira, a level 1 Human Cleric." with HP and AC.
- [ ] **8.7** On the Spellcasting page, press **Cast Guidance**. You hear "Cast Guidance. Concentrating on Guidance."
- [ ] **8.8** Press **Cast Bless**. If a dialog opens, you hear its title and can finish it by keyboard. At the end you hear that Bless was cast.
- [ ] **8.9** Press **About Bless**. You can read the spell's full text.

## 9. Notes, library and settings

- [ ] **9.1** On the Notes page, press **Add a note**, then **Save note** without a title. You hear "Enter a title." and the focus goes to Title.
- [ ] **9.2** Type a title and save. You hear that the note was saved, and you can find it on the page.
- [ ] **9.3** On the Library page, type fire in **Find by name**. You hear how many were found ("9 found." with only the free rules).
- [ ] **9.4** Open one result and read it.
- [ ] **9.5** Press **Settings** at the top. Choose another color theme, then **Large text**. You hear each change, such as "Large text on."
- [ ] **9.6** Press **Done**. The focus is back on the Settings button.
- [ ] **9.7** On the Characters page, press **Delete Mira**. You hear a question first, and Cancel keeps Mira.

## 10. Overall

Answer in a sentence or two. These matter as much as the steps.

1. Was anything read twice, or too long to listen to in the middle of a fight?
2. Was any message cut off or missed? (The message line clears after 6 seconds, but NVDA should have read it by then.)
3. Did you ever not know where you were, or have to start again from the top of the page?
4. Was there a button or field whose name didn't say what it does?
5. What would you change first?

## Problems found

**Severity:** *Blocks* = couldn't finish the step. *Slows* = could finish, but it was confusing. *Minor* = noticed it, no harm.

| Step | What I did | What I heard | What I expected | Severity |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |
