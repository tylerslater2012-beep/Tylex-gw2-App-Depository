# Ranger Handler Spec (draft)

Sources are GW2 Wiki pages, linked per section.

## 1. Shared pet layer (all Ranger specs)
Source: https://wiki.guildwars2.com/wiki/Pet
- State: two land pets, two water pets, one active pet, stowed flag.
- Command bar: F1 Attack My Target, F2 pet Beast skill, F3 Return to Me, F4 Swap Pet.
- Swap Pet gives access to a second Beast skill, since Beast skill recharges are not shared between pets.
- Swapping and stowing are out-of-combat only. Swapping in combat revives a defeated pet with a longer Swap Pet recharge.
- Sheet shows both pets per environment, each with its Beast skill and a source link.

## 2. Soulbeast (Beastmode)
Source: https://wiki.guildwars2.com/wiki/Soulbeast
- F5 toggles Beastmode / Leave Beastmode.
- While merged: F1 and F2 come from the pet's family; F3 comes from the pet's archetype (Stout, Deadly, Versatile, Ferocious, Supportive).
- No pet swap while merged unless the Eternal Bond trait is selected.
- Merging, then leaving Beastmode, fully revives the pet.
- Data gap: pet to family and archetype mapping is a wiki table, not an API field. Store it as a cited data file with one source link per pet.

## 3. Untamed (Unleash)
Source: https://wiki.guildwars2.com/wiki/Untamed
- F5 toggles Unleash Pet / Unleash Ranger.
- F1-F3 are manual pet skills: Venomous Outburst, Rending Vines, Enveloping Haze.
- Hammer skills 2-5 depend on the unleash state. Skill 1 is a chain in both states.
- After unleashing, skill 1 becomes a per-weapon Unleashed Ambush for a short window, once per interval (Unleashed Power).
- Let Loose: ambush skills grant boons to allies; Unleashed Power refreshes on weapon swap.
- Rule: only show state-dependent weapon skills where API data confirms them. Other weapons show their normal bar.

## 4. Pseudocode
```
state: spec, pets, activePet, merged=false, unleash=null, ambushReady=false

mechanicBar():
  Soulbeast && merged -> [family F1, family F2, archetype F3, swap?, Leave Beastmode]
  Untamed             -> [Venomous Outburst, Rending Vines, Enveloping Haze, swap, unleash toggle]
  otherwise           -> [attack, beast skill, return, swap]

onSwapPet():   blocked if merged and no Eternal Bond
onBeastmode(): merged = !merged
onUnleash(m):  unleash = m; ambushReady = true
onWeaponSwap(): if Let Loose -> ambushReady = true
weaponBar():   API skills for (weapon, unleash); slot 1 = ambush when ambushReady
```

## 5. Open items (research before building)
- Druid: Celestial Avatar and Glyph skills.
- Galeshot (Visions of Eternity): Cyclone Bow, Arrow, Squall mechanics.
- Water pets and aquatic weapons.
- Coverage report: every Ranger spec and weapon has matched API skills; gaps shown as empty labelled tiles, never guessed.
