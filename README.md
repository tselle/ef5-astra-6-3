# Emberfall: The Emberwild Saga

An unofficial, non-commercial fantasy fan project. It is not endorsed by a tabletop publisher and is not a licensed computer-game product.

Open **`index.html`** in a recent browser. No installation or network is needed. For another device on the same LAN, run `python3 -m http.server 8000` in this folder and open `http://HOST:8000/` using that computer's address. Keep `index.html`, `css/` and `js/` together. The artwork is drawn at runtime.

## A first expedition

1. Choose **New Game → The Cellars of Thornwick → Assemble the Company**. Add up to six adventurers. The first three able members deploy in front. The six waiting heroes already have equipment; new level-one recruits contribute gold instead.
2. Walk north, go around the fountain, then east along the street. Face north and walk into the Elder's Longhouse. **Journal** lists the commissions you have received. Look for the inn in the northwest, the store in the southwest and the brewery stair due north.
3. Inside the cellar, listen at doors, search near walls and look for kobolds with a brass key. A marked floor trap can be safely crossed. Walk onto a chest to open it. Retrieve any dropped gear on the same square.
4. Return to the longhouse to report your work. If you finished a deed before getting the commission, visit again to claim payment. The last main commission ends the adventure, not the game. Stay, follow the next lead, or use **Menu → Campaign** in town. Travel takes fourteen days. Living veterans keep their levels; less experienced companions train to the destination's starting level.

## Controls

- **Local:** W/S walk forward/back, A/D turn, Q/E sidestep, F search (ten minutes). The arrow keys also walk and turn. Bump a door or gate *forwards*. Use the cross-shaped control in the HUD or **Menu → Touch Controls** to cycle the direction pads through Off, Right, Left, Both. Hold a direction to repeat.
- **Wilderness:** WASD or arrows move north/west/south/east, Q/E/Z/C move diagonally, or tap towards a point. Visit a site again with **Visit**, Enter or Space. Tiles are miles. Roads are fast; trees, marsh and hills take longer. Use bridges for rivers. Travel gets slower after ten hours on the march. Night reduces visibility and increases risk.
- **Either:** P opens the party drawer. 1–6 open a hero's sheet. Use digits or left/right to change heroes without reordering them. M opens the survey map, J the journal, B the bestiary and R rest options. Esc opens Menu. Tab and Shift+Tab cycle dialog controls, Enter or Space activates the focused button, Esc cancels an optional decision. A required encounter needs a deliberate answer.
- **Combat:** click highlighted squares to move, click foes to strike, or use WASD/arrows along board axes. Move before attacking. With no adjacent foe, a readied missile weapon can shoot a clear target in range. Leaving a foe's reach can provoke a free strike. C casts, U uses an item, T turns undead, H hides, L lays on hands, B bandages, F flees at the edge *for this hero only*. Enter/Space ends the turn. Q toggles weapon-only Auto; Stop Auto yields at the next player decision. P and numbered sheets are for inspection only during battle.
- **Targeting:** Tab/Shift+Tab cycles legal targets. Move the preview with arrows or WASD. Confirm with Enter, Space or the button. Mouse clicks confirm; touch once to preview and again to commit. Esc, right-click or Cancel backs out without spending the action. Area spells can strike friends. Drag to pan; +/− zoom, 0 fits. Click the speed control to cycle Normal, Fast and Instant.

## Rules and recovery

A surprised side loses its first round. Hearing a band through a door, a lightly equipped scout, or a ranger in the company helps. You may be offered an attack before the enemy can react, a retreat, or a chance for a thief to sneak closer. On the road, consider evasion or negotiation.

Lower armor class and THAC0 are better. An attacker needs a d20 plus hit bonuses to meet THAC0 minus the target's AC. Silver or enchanted steel is necessary against certain opponents. Select a hero to inspect current modifiers, equip items, give them to companions, choose spells, or cast eligible recovery magic. The Bestiary reveals more after fighting each creature.

A known spell is not necessarily ready. Use **+ / −** to choose copies for your *next* rest. Casting consumes a ready copy. A caster hit this round cannot cast from memory. Mages can learn from wizard scrolls or training. A mage carrying a Knock scroll can also use it at a locked door without learning the spell. Paladin healing by touch is a separate once-per-rest battle action.

At 0 to −9 HP a hero is unconscious. Bandage during combat to stop bleeding. Surviving casualties are automatically stabilized on victory; at −10 HP a hero dies. A temple can attempt to raise the dead. Venom may take effect while traveling or sleeping.

In town, visit the inn. Elsewhere use R. **Rest once** spends no spells. **Rest until healed** uses ready cures before each attempt, never inventory or Lay on Hands. Interruptions do not restore spells. Inns cost 1 gp per marcher per night and restore 3 HP. Field rests take eight hours and normally restore 1 HP. Shrines are safe. A completed rest restores chosen spells and daily powers. ↑ marks heroes ready to pay for training (100 gp per current level).

## Saves and exchange

- Continue resumes the newest local slot. There are three manual slots plus autosave. Local storage belongs to the current browser, device and origin; opening the same folder by file and HTTP can show different saves. Keep downloaded backups before clearing browser storage.
- **Menu → Export** offers heroes, campaign or complete journey. A hero file keeps equipment, charges, training, preparation and death, but not quest items, current injuries or gold. Export one hero on their sheet or from the roster. Bring heroes into the waiting roster at assembly or at the inn, or choose them before starting a new game.
- **Library** accepts a file, drop or pasted JSON. Review it before importing. Imported campaigns have separate chooser tabs and can be removed. A saved journey requires matching campaign fingerprints; keep the campaign file as well. Download a file or use Copy text and save the JSON as UTF-8. No cloud is involved.
- **New Game → Bring from a slot** takes an existing roster and its progress to another starting hub, without copying its transient log, notes, bestiary or ground piles. Use ordinary Campaign travel instead to keep those world records.

`tests/hero.json` and `tests/campaign.json` are the two exchange examples from the specification. The latter is a playable short adventure. Developers with Node can run `node tests/check.cjs` from this directory to check the built-in content, connectivity, sample fingerprint, selected rules and file validation. Node is not required to play. See [playtest notes](tests/PLAYTEST.md) for the browser checks and their limits.
