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

## 4. Druid (Celestial Avatar)
Sources: https://wiki.guildwars2.com/wiki/Druid and https://wiki.guildwars2.com/wiki/Celestial_Avatar
- Astral force is gained by healing allies and damaging foes (trait Celestial Being). Natural Mender adds force over time outside the form; Eclipse adds force when striking enemies.
- F5 toggles Celestial Avatar / Release Celestial Avatar. The form lasts 15 seconds and consumes the astral force.
- In the form, the weapon bar is replaced by five fixed skills (Cosmic Ray, Seed of Life, Lunar Impact, Rejuvenating Tides, Natural Convergence), with separate land and aquatic versions.
- Glyph skills swap to a support variant in the form; both variants share a cooldown.
- Weapon-swap triggers fire on entering and leaving the form.
- Using a mount key deactivates the form and loses remaining astral force.
- Sheet: Celestial Avatar toggle beside F5, form skills in the weapon bar, glyph tiles showing both variants, land/aquatic switch.

## 5. Galeshot (Cyclone Bow)
Sources: https://wiki.guildwars2.com/wiki/Galeshot and https://wiki.guildwars2.com/wiki/Cyclone_Bow
- F5 toggles Summon Cyclone Bow / Dismiss Cyclone Bow. Dismissing loses all Wind Force. The bow is available at will in addition to the two weapon sets; underwater it is a harpoon gun.
- Bow skills: Keen Shot, Bluster, Fleeting Zephyr, Quarry's Peril, Supersonic Arrow. Pelt is a traited slot 4 option.
- Keen Shot costs no arrows; the other skills consume arrows. Arrows replenish about one every 5 seconds by default, up to 8.
- Spending arrows builds Wind Force. At 5 stacks Keen Shot becomes Hawkeye.
- F5 again returns to the equipped weapon set; the bow returns after a minimal cooldown.
- Sheet: bow toggle at F5, arrow meter (0-8), Wind Force counter, land/water versions.
- Open: Squall skills and the trait that generates arrows per interval are not yet researched.

## 6. Pseudocode
```
state: spec, pets, activePet, merged=false, unleash=null, ambushReady=false, astral=0, ca=false, bowOut=false, arrows=8, windForce=0

mechanicBar():
  Soulbeast && merged -> [family F1, family F2, archetype F3, swap?, Leave Beastmode]
  Untamed             -> [Venomous Outburst, Rending Vines, Enveloping Haze, swap, unleash toggle]
  Druid               -> [pet commands, F5 = ca ? Release Celestial Avatar : Celestial Avatar]
  Galeshot            -> [pet commands, F5 = bowOut ? Dismiss Cyclone Bow : Summon Cyclone Bow]
  otherwise           -> [attack, beast skill, return, swap]

onSwapPet():   blocked if merged and no Eternal Bond
onBeastmode(): merged = !merged
onUnleash(m):  unleash = m; ambushReady = true
onWeaponSwap(): if Let Loose -> ambushReady = true
onEnterCA():   if astral >= max: ca = true; astral = 0
onLeaveCA():   ca = false
onMount():     ca = false; astral = 0
glyphSlot(g):  ca ? g.celestialVariant : g.standardVariant
onBowF5():     bowOut = !bowOut; if !bowOut: windForce = 0
useBowSkill(i): if i > 0 and arrows == 0: blocked; if i > 0: arrows--, windForce++
bowTick(5s):   arrows = min(arrows + 1, 8)
weaponBar():
  Druid && ca     -> celestial form skills (land or aquatic)
  Galeshot && bowOut -> bow skills; slot 1 = Hawkeye when windForce >= 5; slot 4 = Pelt if traited
  otherwise       -> API skills for (weapon, unleash); slot 1 = ambush when ambushReady
```

## 7. Open items (research before building)
- Galeshot Squall skills and arrow-generation trait.
- Water pets and aquatic weapons.
- Coverage report: every Ranger spec and weapon has matched API skills; gaps shown as empty labelled tiles, never guessed.
