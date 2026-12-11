# Changelog

## [v3.1.0] Unreleased

### General

- Major underlying changes to how the script is generated. Please report any issues you encounter!
- Homebrew submissions can now name other characters to reference for night order.

### Character Updates

- Cannibal: Now uses modern TPI flavor text.
- Philosopher: Causes a chosen in-play character to become drunk again. Simplified reconsideration text.
- Damsel: Add Poisoned reminder token.
- Sweetheart: Now learns privately, instead of being publicly announced.
- Summoner, Vigormortis: Now correctly inherits official properties.
- Alchemist, Drunk, Hermit, Lunatic, Marionette, Scarlet Woman, Legion: Reminder tokens now match modern TPI capitalization.

### Base Jinxes

- Princess/Leviathan: Tuned: A player the Princess nominates & executes on their first day registers as evil to the Leviathan.
- Heretic/Atheist: Added: If the Storyteller is executed and no Atheist has their ability, the Heretic is poisoned.

### Homebrew Jinxes

- Partyhost/Lleech: Restore lost jinx.

## [v3.0.14] 2026-11-29

### Base Jinxes

- Summoner/Riot: Removed.

## [v3.0.13] 2026-11-28

### Greedier Homebrew

- Set 15 has been finalized! Congratulations to: Bellwether, Percy Jackson, Psychiatrist, Crux, Secretkeeper, Cupid, Famine, and Sin Of Lust.
- Note: Bellwether may be reclassified as part of a different set in a future update.

## [v3.0.12] 2026-11-28

### Character Updates

- Lunatic: No longer has an omega suffix.
- Organ Grinder: Now has a "Be drunk today?" preset signal to send. STs commonly typed out a full question when asking, and players commonly asked for clarification if sent a "Use your ability?" card.

### General

- Fixed Damsel, Goblin, and Organ Grinder overrides.

## [v3.0.11] 2026-11-26

### Character Updates

- Riot, Summoner: Reverted to use absolute days again.
- Summoner: If the Demon would receive bluffs, so does the Summoner. If Demon bluffs are enabled in the website, the Summoner's ability is adjusted to reflect this.

## [v3.0.10] 2026-11-25

### General

- Removed characters are now listed without a trailing Omega in the bootlegger.

## [v3.0.9] 2026-11-25

### Base Jinxes

- Vizier/Cerenovus: A player voting in compliance with madness might register as evil to the Vizier. This is mostly intended for madness as Zealot, but other niche situations could apply.

### Website

- Special "travellers" from the base script are no longer shown for filtering/banning.

## [v3.0.8] 2026-11-25

### General

- Fixed Damsel icon

## [v3.0.7] 2026-11-20

### Homebrew Characters
- Greedier Travellers can now be selected when Greedier homebrew is enabled.
- Ensure all sets define characters in a consistent (character type, then alphabetical) order.

## [v3.0.6] 2026-11-20

### Homebrew Characters
- Greedier Lorics can now be selected when Greedier homebrew is enabled.

### Options

- The Demon receiving no bluffs is now optional.
- Changed default options. Local preferences are still saved and will not be overridden.

### Website

- Shortened "too many characters" warning text.
- Display Changelog on site.

## [v3.0.5] 2026-11-07

### Character Updated

- Secretkeeper: Fixed first night reminder text.

## [v3.0.4] 2026-11-06

### Simplifications

- Updated all references in the website and character selection to use "exceptional" and "non-exceptional" terminology instead of "abnormal" and "normal".

### Character Updates

- Heretic: Shortened ability text.

### General

- Dealer's Choice: No longer has the "clean" suffix or the trailing Ω.

### Quotes

- Assigned quotes: Damsel, and Goblin.

### Homebrew Characters

- Hosted and optimized all remaining Bloodstar and Klutzbanana images. 21.4MB -> 4.5MB.
- Dragon: Good must vote for Dragon's win to trigger.
- Secretkeeper: Force a choice. 1st night for now.

### Website

- Visually reworked for consistency with Jay's background.
- Character and jinx references make better use of horizontal space when available.
- Flattened many nested elements.
- Adjusted "popular" homebrew preset: Removed Hypnotist, Lolth, Bing Bong, Baffler, Potion Seller, Skaldi, Hawkmoth, Joe. Added Crux.

## [v3.0.3] 2026-09-27

### Base Character Updates

- Hatter: Choosing a new character is no longer mandatory, consistent with base character behavior.

## [v3.0.2] 2026-09-24

Remove underscores from all character IDs. TPI now validates character IDs as all alphanumeric only.

## [v3.0.1] 2026-09-22

### Character selection

- Magician and Poppy Grower are now default abnormal picks.

### Base Character Updates

- Recluse: No longer misregisters living status.

### Base Jinxes

- Vizier/Alsaahir: Now optionally suppresses announcement.
- Vizier/Investigator: Now optionally suppresses announcement.
- Vizier/Mastermind: Added. The Vizier might fail to push an execution if a Mastermind day is active.

### Homebrew Character Updates

- Ancient One: Fixed replace-character & setup
- Hero: Reminder token changed to "Safe" for consistency.
- Immortalized: Simplified ability text. Abilities are kept to the point, and don't include text which would be implied by the ability being pointless otherwise. See: Ravenkeeper, Banshee.
- Pathologist: Copy-edited flavor text.
- Pilgrim: Fixed templating on setup ability.
- Sniper: Reworked ability for in-person play. It is still likely best played online.
- Made minor text fixes to many characters for ability and reminder text templating consistency.

### Homebrew Jinxes

- Vizier/Secretary: Now optionally suppresses announcement.

## [v3.0.0] 2026-09-22

### Simplifications

- The character selection process has been simplified. It now follows the "Evil Overload" template for all abnormal choices: Players must provide at least 2 normal picks for each character type.
- Yes, that means players may now ask for both Alchemist and Philosopher, as long as they also give the Storyteller enough normal Townsfolk to work with.
- The special soft restriction on choosing Atheist, Lil Monsta, and Legion has been removed.
- The special hard restriction on choosing Alchemist, Cult Leader, and Philosopher has been removed.
- Atheist and Summoner no longer need special classification as Demons, since they can no longer count towards the minimum number of normal picks for any character type.
- Most NPCs have been removed or merged.
- Removed the "Greedbuffet" NPC. Character selection rules have been moved to the Bootlegger NPC, which already contained most of those rules. The night order reminder to ask for mechanical bluffs is now handled by the "Dealer's Choice" NPC.
- Removed the "Jinxes" NPC. The Discord guild link is now provided through the script's Almanac link, which is clickable in the app. A short note has been added to the Bootlegger NPC to point people there.
- Removed the "Fussy" NPC. Storyteller bans are covered by a short line on the Bootlegger NPC.
- Removed the "Evil Overload" NPC. Providing extra picks for selections that make bag building difficult is now part of the standard selection process.
- Removed the "Ban Hammer" NPC. The "2 Votes" token has been moved to the "Dealer's Choice" NPC. Its ability text only reiterated standard Storyteller responsibilities.

### Character Updates

- Al-Hadikhia: Now a Greedy modified character. It may not choose another Demon.
- Flowergirl: Added reminder tokens.
- Heretic: Clarified Greedy's clause.
- Leviathan: No Death At Night (NDAN) jinx night choices made optional.
- Magician: Fixed blank first-night reminder.
- Mathematician: Changed reminder tokens from `Abnormalities` to `Abnormal` to match TPI's tokens.
- Riot: NDAN jinx night choices made optional. Added jinx selection reminder tokens.
- Soldier: Can now also be woken on the first night, if a Demon would have acted harmfully on the first night.
- Summoner: Consolidated failure modes from various jinxes into the ability, where they are told and given the option to reconsider if any part of a summoning, such as a Lord of Typhon minion being created, would fail.
- Vizier: Added a public reminder token.
- Yaggababble: Added missing first-night reminder. Added multiple kill reminder tokens.
- Night reminder texts have been heavily updated to match modern official versions, or follow modern templating.
- Made minor text fixes to many characters for templating consistency, and to keep them within the schema's character limits.

### Base Jinxes

- Overrode Leviathan's NDAN jinx with Ravenkeeper to add a missing "good".
- Created an optional "Use No Death At Night jinxes" ruleset for Leviathan, Riot, and Greedier's Armageddon with characters who depend on Demon attacks: Banshee, Exorcist, Farmer, Grandmother, Innkeeper, Monk, Ravenkeeper, Sage, Soldier, and the Greedier Journalist and Pathologist.
- When NDAN jinxes are disabled, those rarely-ran jinxes are omitted even when other jinx listings are enabled.
- Alchemist/Fearmonger: Removed. Now uses the default, no-jinx ability.
- Alchemist/Marionette: Reverted to standard TPI.
- Barber: Added missing jinxes Boffin/Pit-Hag style where Evil players could turn Good.
- Cannibal/Juggler: Reverted to standard TPI. The Cannibal now only learns a Juggler number if the Juggler was executed and killed before the night they would learn it.
- Cannibal/Princess: Reverted to standard TPI. It almost never comes up, and when it does, it's not worth the overhead to do it differently.
- Heretic: Reverted to standard TPI hate jinxes. Heretic/Baron has instead been removed entirely.
- Heretic/Lleech: Reworded to a Heretic host remaining poisoned if their death ends the game. Covers Scarlet Woman, Mastermind, and Evil Twin edge cases.
- Legion/{Hatter, Summoner}: Reverted to standard TPI. All currently Evil players become Legion if created midgame, and the Hatter has no ability if Legion is in play.
- Leviathan, Riot jinxes: Reverted to standard TPI, with a fixed version used for Leviathan/Ravenkeeper to add a missing "good".
- Magician/Vizier: Reverted to standard TPI. The Magicican loses their regular ability if the Vizier is in play.
- Riot/Atheist: Now requires a majority of players to vote for the ST, rather than the standard living count. No counternominations were possible on a Riot day, so Evil could get a very uninteractive victory when most players were dead.

### Homebrew Characters

- All Greedier character are available for inclusion, and have merged any post-season balance updates from Greediest.
- Manually reviewed and updated all Greedier character data, including ability text, setup metadata, reminder tokens, night reminders, and night order.
- Ancient One: Simplified to be a deluded character pair. They may now receive misinformation accordingly.
- Armageddon: Now uses Riot-level "This must happen." priority.
- Baroness: Now has explicit first-night reminder.
- Clergyman: Now +1 or +2 Clergymen at setup, avoiding a blank token at +0.
- Informant: Can now learn players who woke up for any reason, matching the original character design.
- Jester: Clarify Goblin-style nomination condition.
- Reflector: Added icons. Reflection is now optional. The character takes an Outsider slot, and should not be a super-Mayor that continues to live even if mechanically confirmed.
- Shepherd: Added icons.
- Truthsayer: Now has explicit No Ability reminder.
- Set 14 has been released in partial form, with some missing icons.
- Set 15 playtest is active, with missing icons.

### Homebrew Jinxes

- Added Greedier-specific jinx data.
- Redundant or official-equivalent jinxes have been removed.
- Manually reviewed and updated all Greedier jinx data.

### Optional quirks

- Added an option to permit duplicate characters during setup. This adds a note to the Bootlegger.
- Added an option to include the Spirit of Ivory.
- Added an option for "Alejo rules" first-night ordering. The Snake Charmer then acts before Minion and Demon info.

### Night Cards

- Added signal card: Ask Minions and Demons what they are mechanically bluffing as.
- Added signal card: Ask players for more character choices, if they have not provided enough normal picks.

### Night Order

- Night order is now consistent with the standard night order. There are too many to list, but this includes Snitch going immediately after Minion info; Princess immediately before Demon actions; Lunatic before Demon actions but now after potential poisoning, and so on.
- Riot and Leviathan now use their upstream TPI night order, reminders, and reminder tokens by default. When No Death At Night jinxes are enabled, they instead receive the Greedy jinx-selection night position after other Demons. Greedier's Armageddon uses the same jinx-selection position when included.
- Soldier still acts immediately before Chambermaid. They may also now receive a notification on the first night if they were protected from a Pukka, Lleech, certain Minions holding Lil Monsta, or other exceptional cases.
- Hermit still has a reminder before player characters, but acts after Duchess or Toymaker, if the Storyteller really wishes to run GWB with these NPCs.

### Fixes, Cleanup, & Other

- The JSON is now fully schema compliant! The app can finally load GWB without showing a dialog full of errors!
- Removed `_meta` night-order arrays from the JSON. Listing more than 30 characters is a schema error, so these arrays could not be used for GWB without causing errors.
- Night order now follows character-defined night order priority. Every character has had their night order priority manually reviewed and corrected.
- Character names and ability text have been rewritten to stay within the 30/250 character limits.
- Removed invalid references to the removed Shushing Stick and custom Cacklejack.
- The script file is now formatted consistently.
- Replaced third-party image URLs for base characters with optimized self-hosted icons.
- Added a background image, courtesy of Jay!

---

## [v2.0] Upstream Release

Upstream release of Greedy Whalebuffet+ v2.0.
