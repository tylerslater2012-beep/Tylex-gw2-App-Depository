# Elementalist Handler Spec (draft)

Sources are GW2 Wiki pages and Snow Crows, linked per section.

## 1. Core attunements
Sources: https://wiki.guildwars2.com/wiki/Attunement, https://wiki.guildwars2.com/wiki/List_of_elementalist_skills, https://snowcrows.com/guides/professions/introduction-to-elementalist
- F1 Fire, F2 Water, F3 Air, F4 Earth. Unlocks: Fire by default, Water level 5, Air level 11, Earth level 15.
- The active attunement determines weapon skills 1-5. Each weapon has a different skill set per attunement.
- Attunement swap is instant and does not cancel a skill being cast. The attunement left goes on recharge.
- Elementalists cannot weapon-swap in combat, but get 20 skills per weapon set via attunements.
- Sheet: F1-F4 selector above the weapon bar; weapon bar redraws skills 1-5 for the selected weapon and attunement.

## 2. Tempest (Overload)
Source: https://wiki.guildwars2.com/wiki/Tempest
- Overload skill unlocks after 6 seconds in an attunement.
- Using an Overload puts the attunement on a longer recharge. If the remaining Overload cooldown is longer than the normal 10 second attunement change cooldown, it is used instead.
- Warhorn and shout utilities belong to the spec (not yet researched in detail).

## 3. Weaver (dual attunement)
Sources: https://wiki.guildwars2.com/wiki/Dual_Attack, https://wiki.guildwars2.com/wiki/Weaver
- Attuning to a new element moves the current main-hand attunement to the off hand.
- Main-hand attunement sets skills 1-2, off-hand sets skills 4-5, skill 3 is a Dual Attack from the pair. Order of the pair does not matter.
- 16 attunement combinations (including same-element pairs).
- Weaver also gains Stance utilities.
- Sheet: pair picker for main-hand and off-hand, bar shows both skill sets and the matching Dual Attack.

## 4. Catalyst (Jade Sphere)
Source: https://wiki.guildwars2.com/wiki/Catalyst
- F5 deploys a Jade Sphere: a combo field granting boons based on the attunement at deployment.
- Costs 10 energy, maximum 30, built by dealing damage (one per hit). Energy is kept between combats.
- No energy gain from hits while a sphere field is active, unless the trait Sphere Specialist is chosen. Energized Elements also grants energy.
- Hammer skill 3 differs per element (circling projectile with a passive bonus); Grand Finale redirects active projectiles.
- Sheet: energy meter (0-30), F5 deploy button, hammer skills per attunement.

## 5. Evoker (Familiar)
Source: https://wiki.guildwars2.com/wiki/Evoker
- F5 selects one of four familiars: Fox, Otter, Hare, Toad, each aligned with an element. One active at a time.
- Basic skill needs 6 charges: one per weapon skill, two for weapon skills of the familiar's element.
- Empowered skill unlocks after the basic skill has been used three times.
- Specializing in an element also reduces the recharge of the matching attunement skill.
- Sheet: familiar picker, charge meter (x/6), empowered meter (x/3).

## 6. Pseudocode
```
state: spec, attune=[main, off], sphereEnergy=0, familiar=null, famCharge=0, famUses=0, timeInAttune=0

onAttune(e):
  Weaver -> off = main; main = e
  else   -> attune = [e]
  timeInAttune = 0

weaponBar():
  Weaver -> [main skills 1-2, dualAttack(main, off), off skills 4-5]
  else   -> apiWeaponSkills(weapon, attune[0])

overloadReady():   Tempest && timeInAttune >= 6
onOverload():      attunementRecharge = max(overloadRecharge, 10)
onDealDamage():    Catalyst -> sphereEnergy = min(30, sphereEnergy + 1)  // not while a sphere field is active
onF5Catalyst():    if sphereEnergy >= 10: sphereEnergy -= 10; deploySphere(attune[0])
onWeaponSkill(s):  Evoker -> famCharge += (s.element == familiar.element) ? 2 : 1
onFamiliarBasic(): if famCharge >= 6: famCharge = 0; famUses++
empoweredReady():  famUses >= 3
```

## 7. Open items (research before building)
- Tempest warhorn and shout skills.
- Evoker traits and meditation utilities.
- Coverage report: every Elementalist spec, weapon and attunement has matched API skills; gaps shown as empty labelled tiles, never guessed.
