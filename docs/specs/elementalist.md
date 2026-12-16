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
Sources: https://wiki.guildwars2.com/wiki/Tempest, https://wiki.guildwars2.com/wiki/Overload
- Each Overload skill can be used after 6 seconds in the attunement (trait Singularity). Using it gives the attunement a longer recharge when you swap away. If the remaining Overload cooldown is longer than the normal 10 second attunement change cooldown, it is used instead.
- Overloads replace the attunement's F-key skill slot once singularity is reached. Cast time 4s, recharge 20s for all four.

| Key | Skill | Effect summary |
|---|---|---|
| F1 | Overload Fire | Grants might to allies and burns enemies; finishing creates a tornado that keeps granting might and burning foes. |
| F2 | Overload Water | Heals and cleanses allies; on cast end heals the area and applies regeneration. |
| F3 | Overload Air | Summons a nimbus that repeatedly strikes nearby enemies; on completion imbues allies with electricity and leaves a static region. |
| F4 | Overload Earth | Grants protection to allies you move over and cripples enemies; final immobilizing blast leaves a dust cyclone. |

- Warhorn skills 4-5 per attunement (Tempest): Fire Heat Sync / Wildfire; Water Tidal Surge / Water Globe; Air Cyclone / Lightning Orb; Earth Sand Squall / Dust Storm.
- Relevant traits: Singularity (minor adept, gain Shouts), Unstable Conduit (Overloads grant an aura by attunement), Harmonious Conduit (stability and swiftness when starting an Overload), Hardy Conduit (Overloads grant protection to nearby allies), Transcendent Tempest (shorter time to singularity; damage after a completed Overload), Lucid Singularity (boons while channeling and on completion).
- Sheet: Overload button per attunement, disabled until 6s in the attunement (informational timer), plus warhorn skills 4-5 per attunement.

## 3. Weaver (dual attunement)
Sources: https://wiki.guildwars2.com/wiki/Dual_Attack, https://wiki.guildwars2.com/wiki/Weaver
- Attuning to a new element moves the current main-hand attunement to the off hand.
- Main-hand attunement sets skills 1-2, off-hand sets skills 4-5, skill 3 is a Dual Attack from the pair. Order of the pair does not matter.
- 16 attunement combinations (including same-element pairs, which are single attunements).
- Each weapon's six Dual Attacks have their own cooldowns, so changing attunement allows another Dual Attack right away.
- Weaver can wield the sword as a main-hand weapon.

### Dual Attack table (skill 3 by main-hand weapon and element pair)
| Pair | Dagger | Hammer | Pistol | Scepter | Spear | Staff | Sword | Trident |
|---|---|---|---|---|---|---|---|---|
| Fire + Water | Steam Surge | Dual Orbits: Fire and Water | Frostfire Flurry | Fiery Frost | Frostfire Ward | Pressure Blast | Twin Strike | Hydrothermal Vent |
| Fire + Air | Plasma Burst | Dual Orbits: Fire and Air | Purblinding Plasma | Plasma Beam | Galvanize | Plasma Blast | Pyro Vortex | Plasmic Strike |
| Fire + Earth | Ashen Blast | Dual Orbits: Fire and Earth | Molten Meteor | Fracturing Strike | Fiery Impact | Pyroclastic Blast | Lava Skin | Molten Burst |
| Water + Air | Katabatic Wind | Dual Orbits: Water and Air | Flowing Finesse | Glacial Drift | Elutriate | Monsoon | Shearing Edge | Absolute Zero |
| Water + Earth | Mud Slide | Dual Orbits: Water and Earth | Echoing Erosion | Stone Tide | Soothing Burst | Lahar | Natural Frenzy | Elemental Compression |
| Air + Earth | Grinding Stones | Dual Orbits: Air and Earth | Enervating Earth | Earthen Synergy | Shale Storm | Pile Driver | Gale Strike | Sodden Swath |

- Dual Attacks do not gain recharge reduction from attunement-specific traits such as Pyromancer's Training. Flow State reduces recharge of attunements and Dual Attacks.
- Stance skills: Aquatic Stance (heal), Primordial Stance, Stone Resonance, Fervent Stance, Twist of Fate (utilities), Weave Self (elite, 90s recharge).
- Sheet: pair picker (main-hand, off-hand), bar shows main-hand skills 1-2, the Dual Attack from the table for the equipped main-hand weapon, off-hand skills 4-5.
- Data note: confirm each table cell against the API skill list before display; a cell without an API match stays an empty labelled tile.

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
  Weaver -> [main skills 1-2, DUAL[mainWeapon][pair(main, off)], off skills 4-5]
  else   -> apiWeaponSkills(weapon, attune[0])

overloadReady():   Tempest && timeInAttune >= 6        // 4s cast, 20s recharge
onOverload():      attunementRecharge = max(overloadRecharge, 10)
onDealDamage():    Catalyst -> sphereEnergy = min(30, sphereEnergy + 1)  // not while a sphere field is active
onF5Catalyst():    if sphereEnergy >= 10: sphereEnergy -= 10; deploySphere(attune[0])
onWeaponSkill(s):  Evoker -> famCharge += (s.element == familiar.element) ? 2 : 1
onFamiliarBasic(): if famCharge >= 6: famCharge = 0; famUses++
empoweredReady():  famUses >= 3
```

## 7. Open items (research before building)
- Tempest shout skills.
- Catalyst augments and Elemental Empowerment.
- Evoker traits and meditation utilities.
- Core utility types (cantrips, conjures, glyphs, signets) and aquatic skills.
- Coverage report: every Elementalist spec, weapon and attunement has matched API skills; gaps shown as empty labelled tiles, never guessed.
