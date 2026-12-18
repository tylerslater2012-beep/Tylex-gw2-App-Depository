# Elementalist Handler Spec (draft)

Sources are GW2 Wiki pages and Snow Crows, linked per section. All skill values below are wiki-sourced; none are confirmed against the live API yet.

## 1. Core attunements
Sources: https://wiki.guildwars2.com/wiki/Attunement, https://wiki.guildwars2.com/wiki/List_of_elementalist_skills, https://snowcrows.com/guides/professions/introduction-to-elementalist
- F1 Fire, F2 Water, F3 Air, F4 Earth. Unlocks: Fire by default, Water level 5, Air level 11, Earth level 15.
- The active attunement determines weapon skills 1-5. Each weapon has a different skill set per attunement.
- Attunement swap is instant and does not cancel a skill being cast. The attunement left goes on recharge.
- Elementalists cannot weapon-swap in combat, but get 20 skills per weapon set via attunements.
- Sheet: F1-F4 selector above the weapon bar; weapon bar redraws skills 1-5 for the selected weapon and attunement.

### Core cantrips
Sources: https://wiki.guildwars2.com/wiki/Cantrip, https://wiki.guildwars2.com/wiki/List_of_elementalist_skills, https://wiki.guildwars2.com/wiki/Mist_Form, https://wiki.guildwars2.com/wiki/Tornado, and each skill's wiki page (API IDs below were read from those pages; the live API itself was not reachable when this was checked).
| Slot | Cantrip | API ID | PvE recharge | PvP recharge | Effect |
|---|---|---|---|---|---|
| Heal | Ether Renewal | 5507 | 15s | 20s (since Feb 24, 2026) | Channel (8 pulses, cast 2.25s) that cures a condition, heals you and restores some endurance with every pulse. |
| Utility | Armor of Earth | 5639 | 25s | 40s | Gain protection and stability, then barrier for each unique boon you have; breaks stun. |
| Utility | Cleansing Fire | 5535 | 20s (ammunition recharge) | 25s | Ammunition skill with 1 charge. Cure conditions and burn foes; gain might for each condition removed; breaks stun. |
| Utility | Lightning Flash | 5536 | 20s | 35s | Teleport to the target area; no activation time and can be cast in the middle of another skill without interrupting it. |
| Utility | Mist Form | 5554, 15795 | 30s | not captured | Become an invulnerable mist for 3 seconds with a 66% movement speed increase; cannot be cancelled; you can still move, jump and glide. |
| Elite | Tornado | 5534 | 60s (cast 1s) | not captured | Gain stability and become a tornado that damages and launches foes; replaces weapon skills 1-5 while active (pulses every 3s, 5 pulses). |

- Whirlpool (API ID 5602, PvE recharge 60s, PvP 180s, cast 1.25s per the decoded wiki formatting) is the underwater replacement for Tornado, not a separate land elite. Treat it as an aquatic skill.
- Data note: the wiki lists a second Lightning Flash entry (40s, delivers a lightning bolt at your starting location) on the Elementalist cantrip list. Which spec or trait provides it is not established; do not display it until confirmed from the API.
- Cast times other than those shown (Ether Renewal 2.25s, Tornado 1s, Whirlpool 1.25s decoded) are not confirmed here; read them from the API. Recharges marked not captured must also come from the API.
- Traits that refer to cantrips: Soothing Disruption (Water, cantrips grant boons).
- Sheet: heal, three utility and elite slot pickers filtered by the Elementalist skill type, with cantrips as one of the utility types (alongside conjures, glyphs, signets, and spec-specific types). Show PvE values by default.

### Core conjures, glyphs and signets
Source: https://wiki.guildwars2.com/wiki/List_of_elementalist_skills (recharges as listed there, PvE).
| Type | Skills (recharge) |
|---|---|
| Conjures | Conjure Earth Shield (60s), Conjure Flame Axe (60s), Conjure Frost Bow (60s), Conjure Lightning Hammer (60s); elite Conjure Fiery Greatsword (180s) |
| Glyphs | Glyph of Elemental Harmony (heal, 20s), Glyph of Elemental Power (25s), Glyph of Lesser Elementals (40s), Glyph of Renewal (90s), Glyph of Storms (60s); elite Glyph of Elementals (40s) |
| Storm skills | Firestorm (25s), Ice Storm (30s), Lightning Storm (60s), Sandstorm (40s) |
| Signets | Signet of Restoration (heal, 20s), Signet of Air (20s), Signet of Earth (15s), Signet of Fire (12s), Signet of Water (20s) |
| Arcane | Arcane Brilliance (heal); Arcane Blast, Arcane Echo, Arcane Shield, Arcane Wave (utility) |

- Data note: the storm and Arcane groupings and the Glyph of Storms recharge are as read from the wiki list; confirm against the API before display.

### Core trait lines
Source: https://wiki.guildwars2.com/wiki/List_of_elementalist_traits (and https://wiki.guildwars2.com/wiki/Arcane_(specialization) for Arcane). Descriptions are paraphrased; numeric values are read from the API at build time, not typed here.

#### Fire
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Empowering Flame | Gain power while in fire attunement. |
| Major Adept | Burning Precision | Longer burning you inflict; critical hits can inflict burning. |
| Major Adept | Conjurer | Gain fire aura when an ally picks up a conjured weapon. |
| Major Adept | Burning Fire | Cast Lesser Cleansing Fire when you have enough conditions on you. |
| Minor Master | Sunspot | Gain fire aura and damage nearby foes when attuning to fire (also on overloads). |
| Major Master | Burning Rage | Sunspot inflicts burning with a larger radius; increased condition damage. |
| Major Master | Smothering Auras | Fire auras last longer; applying auras to allies removes conditions, and transmuting auras cleanses nearby allies. |
| Major Master | Power Overwhelming | Extra power at or above the might threshold; doubled in fire attunement. |
| Minor Grandmaster | Pyromancer's Training | Reduced recharge on fire weapon skills; more strike damage to burning foes. |
| Major Grandmaster | Persisting Flames | Fire fields from weapon skills last longer; strike damage bonus when fire fields hit or you inflict burning. |
| Major Grandmaster | Pyromancer's Puissance | Gain might for any skill used in fire attunement; Flame Expulsion on leaving fire or completing a fire overload. |
| Major Grandmaster | Inferno | Burning you inflict scales from power instead of condition damage. |

#### Air
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Zephyr's Speed | Increased critical chance; more movement speed in air attunement. |
| Major Adept | Zephyr's Boon | Grant boons to allies you grant auras to. |
| Major Adept | One with Air | Gain superspeed when attuning to air. |
| Major Adept | Ferocious Winds | Gain ferocity based on precision. |
| Minor Master | Electric Discharge | Lightning bolt on your target when attuning to air (also on overloads). |
| Major Master | Inscription | Boons on casting a glyph based on attunement; resistance when attuning to air. |
| Major Master | Raging Storm | Critical hits grant fury; ferocity while under fury. |
| Major Master | Stormsoul | More strike damage to disabled or defiant foes; longer outgoing stuns. |
| Minor Grandmaster | Aeromancer's Training | Gain ferocity (more in air); reduced recharge on air weapon skills. |
| Major Grandmaster | Bolt to the Heart | More strike damage to enemies below the health threshold. |
| Major Grandmaster | Fresh Air | Critical hits recharge air attunement; ferocity boost when attuning to air. |
| Major Grandmaster | Lightning Rod | Cast Lightning Rod when you disable a foe. |

#### Earth
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Stone Flesh | Reduced strike damage taken while in earth attunement. |
| Major Adept | Earth's Embrace | Gain resistance after using a healing skill. |
| Major Adept | Serrated Stones | Longer bleeding you inflict; more damage to bleeding foes. |
| Major Adept | Elemental Shielding | Auras you grant to allies also grant protection. |
| Minor Master | Earthen Blast | Gain barrier and cripple nearby foes when attuning to earth (also on overloads; no barrier when re-attuning to the same element). |
| Major Master | Strength of Stone | Condition damage from toughness; bleeding when you immobilize a foe (once per interval per target). |
| Major Master | Rock Solid | Grant stability to nearby allies when attuning to earth (not when re-attuning to the same element). |
| Major Master | Earthen Blessing | Shorter movement-impairing conditions on you; restore endurance when you receive one. |
| Minor Grandmaster | Geomancer's Training | Reduced strike damage from nearby foes; reduced recharge on earth weapon skills. |
| Major Grandmaster | Diamond Skin | Remove conditions from yourself on a leap-finisher combo and from nearby allies on a blast-finisher combo. |
| Major Grandmaster | Written in Stone | Signets keep their passive bonuses while recharging; gain an aura when using a signet skill. |
| Major Grandmaster | Stone Heart | Reduced strike damage for a time after entering or leaving earth attunement. |

#### Water
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Soothing Mist | You and nearby allies recover health while in water attunement. |
| Major Adept | Soothing Ice | Gain regeneration and frost aura when using a healing skill. |
| Major Adept | Piercing Shards | Longer vulnerability; more strike damage to vulnerable foes (doubled in water attunement). |
| Major Adept | Stop, Drop, and Roll | Dodging removes burning and chilled from nearby allies. |
| Minor Master | Healing Ripple | Heal nearby allies when attuning to water (not when re-attuning to the same element; also on overloads). |
| Major Master | Soothing Disruption | Cantrips grant boons. |
| Major Master | Cleansing Wave | Remove conditions from nearby allies when attuning to water. |
| Major Master | Flow like Water | More strike damage (more above the health threshold); blocking or evading heals you. |
| Minor Grandmaster | Aquamancer's Training | Increased healing to other allies; reduced recharge on water weapon skills. |
| Major Grandmaster | Cleansing Water | Cleanse conditions from allies you grant regeneration to. |
| Major Grandmaster | Powerful Aura | Any aura you grant yourself is also granted to nearby allies. |
| Major Grandmaster | Soothing Power | Gain vitality; Soothing Mist is more effective. |

#### Arcane
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Arcane Prowess | Gain boons when you switch attunements. |
| Major Adept | Arcane Precision | Critical strikes can inflict a condition based on attunement. |
| Major Adept | Renewing Stamina | Gain vigor when you critically strike a foe. |
| Major Adept | Arcane Restoration | Swapping attunements restores health. |
| Minor Master | Elemental Attunement | Grant a boon to nearby allies when changing attunements (not when re-attuning to the same element). |
| Major Master | Arcane Resurrection | Cast Geyser when you begin reviving a downed ally (partially revives); gain an aura based on attunement. |
| Major Master | Elemental Lockdown | Gain a boon based on attunement when you disable a foe. |
| Major Master | Final Shielding | Cast Lesser Arcane Shield when you use an elite skill. |
| Minor Grandmaster | Elemental Enchantment | Gain concentration; attunements have reduced recharge. |
| Major Grandmaster | Evasive Arcana | Cast a skill based on attunement when you dodge. |
| Major Grandmaster | Arcane Lightning | Arcane skills grant ferocity and gain extra effects. |
| Major Grandmaster | Bountiful Power | Gain charges when changing attunements; burst of power at the maximum. |

- Sheet: a five-line trait picker (Fire, Air, Earth, Water, Arcane) plus the elite line; three lines selected, each with a major choice per tier. Selected traits that depend on attunement are flagged in the bar.

## 2. Tempest (Overload)
Sources: https://wiki.guildwars2.com/wiki/Tempest, https://wiki.guildwars2.com/wiki/Overload, https://wiki.guildwars2.com/wiki/Shout, and each shout's wiki page
- Each Overload skill can be used after 6 seconds in the attunement (trait Singularity). Using it gives the attunement a longer recharge when you swap away. If the remaining Overload cooldown is longer than the normal 10 second attunement change cooldown, it is used instead.
- Overloads replace the attunement's F-key skill slot once singularity is reached. Cast time 4s, recharge 20s for all four.

| Key | Skill | Effect summary |
|---|---|---|
| F1 | Overload Fire | Grants might to allies and burns enemies; finishing creates a tornado that keeps granting might and burning foes. |
| F2 | Overload Water | Heals and cleanses allies; on cast end heals the area and applies regeneration. |
| F3 | Overload Air | Summons a nimbus that repeatedly strikes nearby enemies; on completion imbues allies with electricity and leaves a static region. |
| F4 | Overload Earth | Grants protection to allies you move over and cripples enemies; final immobilizing blast leaves a dust cyclone. |

- Warhorn skills 4-5 per attunement (Tempest): Fire Heat Sync / Wildfire; Water Tidal Surge / Water Globe; Air Cyclone / Lightning Orb; Earth Sand Squall / Dust Storm.

### Tempest shouts (utility type unlocked by Singularity)
| Slot | Shout | API ID | Cast (wiki, decoded) | PvE recharge | Effect |
|---|---|---|---|---|---|
| Heal | "Wash the Pain Away!" | 29535 | 1.5s (channeled) | 20s (25s in PvP and WvW) | Mists heal allies in range and cleanse conditions; removes a condition from allies on every pulse. |
| Utility | "Aftershock!" | 30432 | 0.25s | 30s | Cripples and immobilizes foes around you; allies in the initial blast gain a magnetic aura. |
| Utility | "Eye of the Storm!" | 30047 | not captured | 30s | Grants superspeed and swiftness and breaks stun for up to 5 nearby allies (radius 600). |
| Utility | "Feel the Burn!" | 30662 | not captured | 25s (PvP ammunition: 2 charges per version history) | Heat waves damage foes and grant fire aura to allies. |
| Utility | "Flash-Freeze!" | 29948 and 29844 (land and underwater variants; which is which is unconfirmed) | 0.25s | 25s | Ice torrent on enemy locations chills those who cannot escape; grants frost aura and regeneration to allies in range. |
| Elite | "Rebound!" | 29968 | 0.25s | 75s | Allies who would take lethal damage while it is active ignore the deathblow and are healed instead; grants stability (3 stacks, 5s); if it expires naturally, grants an aura based on your current attunement. |

- Cast times are decoded from the wiki's formatting (whole seconds, a hidden decimal and a fraction symbol run together, for example "10.5" followed by a half symbol reads as 1.5s). The decoding matches Ether Renewal's stated 2.25s and the other wiki entries checked. Treat these as wiki-decoded values and confirm against the API.
- IDs and Rebound's recharge were read from each skill's wiki page; Flash-Freeze's two IDs are both listed on its page.
- Trait link: Tempestuous Aria (Tempest, major master) grants allies might when you use a shout. Shout targets are capped at 5 since End of Dragons.

### Tempest trait line
| Tier | Trait | Effect |
|---|---|---|
| Minor Proficiency | Warhorn Proficiency | Can wield the warhorn. |
| Minor Adept | Singularity | Reach singularity by staying in an attunement; then you may overload it. Grants access to Shouts. |
| Major Adept | Gale Song | Grants protection to nearby allies when you use a healing skill. |
| Major Adept | Latent Stamina | Grants vigor to nearby allies when attuning to Water and restores their endurance. |
| Major Adept | Unstable Conduit | Overloads grant an aura based on the attunement. |
| Minor Master | Gathered Focus | Increases your concentration. |
| Major Master | Tempestuous Aria | Shouts grant allies might; granting an aura to an ally increases your outgoing damage for a time. |
| Major Master | Harmonious Conduit | Gain stability and swiftness when starting an Overload. |
| Major Master | Invigorating Torrents | Auras you grant also grant regeneration and vigor. |
| Minor Grandmaster | Hardy Conduit | Overloads grant protection to nearby allies, with increased damage reduction. |
| Major Grandmaster | Transcendent Tempest | Shorter time to singularity; increased damage after completing an Overload. |
| Major Grandmaster | Lucid Singularity | Applies boons to nearby allies while channeling and on completion. |
| Major Grandmaster | Elemental Bastion | Heals allies you grant an aura to; grants frost aura to nearby allies struck below a health threshold. |

- Sheet: Overload button per attunement, disabled until 6s in the attunement (informational timer), plus warhorn skills 4-5 per attunement; shout picker in heal, utility and elite slots; trait picker following the tier layout above.

## 3. Weaver (dual attunement)
Sources: https://wiki.guildwars2.com/wiki/Dual_Attack, https://wiki.guildwars2.com/wiki/Weaver
- Attuning to a new element moves the current main-hand attunement to the off hand (trait Weaver). Attunement recharges are reduced. Grants access to Dual Attack and Stance utility types.
- Main-hand attunement sets skills 1-2, off-hand sets skills 4-5, and skill 3 depends on the combination of both attunements. Order of the pair does not matter. The wiki does not give a per-weapon table for slots 4-5.
- Slot 3 rule: two different elements give the Dual Attack for the main-hand weapon (table below). The same element in both hands (fully attuned) gives the weapon's normal skill 3 for that attunement (for the sword: the table below). The wiki describes Dual Attacks as resulting from being attuned to two different elements.
- 16 attunement combinations (including same-element pairs, which are single attunements).
- Each weapon's six Dual Attacks have their own cooldowns, so changing attunement allows another Dual Attack right away.
- Weaver can wield the sword as a main-hand weapon.
- Attunement-dependent traits only trigger on the matching hand (for example Soothing Mist will not activate with Earth in the main hand and Water in the off hand).

### Weaver trait line
| Tier | Trait | Effect |
|---|---|---|
| Minor Proficiency | Sword Proficiency | Can wield swords in the main hand. |
| Minor Adept | Weaver | Active attunement goes to the main hand, old one to the off hand; reduced attunement recharges; unlocks Dual Attack and Stance utilities. |
| Major Adept | Superior Elements | Dual Attacks weaken enemies; attacks against weakened foes have increased critical chance. |
| Major Adept | Elemental Pursuit | Improved swiftness; gain swiftness when you disable an enemy. |
| Major Adept | Weaver's Prowess | Gain resistance when attuning to a single element. |
| Minor Master | Elemental Refreshment | Gain vitality; gain barrier when using Dual Attacks. |
| Major Master | Master's Fortitude | Gain barrier when you dodge. |
| Major Master | Swift Revenge | Dual Attacks grant extra bonuses based on their elements. |
| Major Master | Bolstered Elements | Gain protection when activating a Stance; activate Lesser Stone Resonance when using an elite skill. |
| Minor Grandmaster | Elemental Polyphony | Gain attributes based on the current attunement (both when dual attuned). |
| Major Grandmaster | Elements of Rage | Bonus to all damage for a time when attuned to a single element; grants access to Unravel. |
| Major Grandmaster | Woven Stride | Gain regeneration and cleanse a condition when you grant yourself swiftness or superspeed. |
| Major Grandmaster | Flow State | Reduced recharge for attunements and Dual Attacks (attunement part does not apply during Weave Self). |

### Weaver sword (main hand) skills
| Attunement | 1 (chain) | 2 | 3 (only when both hands share this element) |
|---|---|---|---|
| Fire | Fire Strike, Fire Swipe, Searing Slash | Flame Uprising (8s) | Cauterizing Strike (15s) |
| Water | Seiche, Clapotis, Breaking Wave | Riptide (12s) | Aqua Siphon (15s) |
| Air | Charged Strike, Polaric Slash, Call Lightning | Polaric Leap (15s) | Quantum Strike (16s) |
| Earth | Crystal Slash, Crystalline Strike, Crystalline Sunder | Earthen Vortex (10s) | Rust Frenzy (15s) |

- Effects: Searing Slash ignites; Cauterizing Strike deals bonus damage to burning enemies; Seiche and Clapotis heal you per target struck and Breaking Wave heals allies; Riptide propels you backward and leaves a healing area; Aqua Siphon makes the struck foe deliver a healing burst to allies; Polaric Slash grants swiftness; Call Lightning calls lightning strikes; Polaric Leap is a shadowstep with daze (superspeed on interrupt); Quantum Strike charges the foe with repeated lightning; Earthen Vortex burrows then erupts.
- Slot 3 resolution (sources: wiki Weaver and Dual Attack pages for the slot rule; fan guide and MetaBattle rotations for same-element behaviour): with two different elements the sword's slot 3 is the Dual Attack, with the same element in both hands it is the skill 3 above. Same-element behaviour is not yet confirmed from the API; verify before display.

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
- Spear Dual Attacks reduce the recharge of the primary attunement and empower the next strike.

### Weaver stances (utility type unlocked by the Weaver trait)
| Slot | Stance | Cast | Recharge | Effect |
|---|---|---|---|---|
| Heal | Aquatic Stance | 0.75s | 20s | Gain endurance; restore some endurance when you dodge while active. |
| Utility | Primordial Stance | - | 5s | Channel the prime elements, dealing damage based on current attunements; fully attuning deals the same condition twice. |
| Utility | Stone Resonance | - | 25s | Gain barrier periodically; protection on you is more effective while active. |
| Utility | Fervent Stance | - | 20s | Gain quickness, fury and swiftness; gain might when you use a Dual Attack. |
| Utility | Twist of Fate | 1s | 25s | Break stun, then spin and briefly evade attacks and remove movement-impairing conditions; you cannot be inflicted with them while active. |
| Elite | Weave Self | 0.75s | 90s | Reduce attunement recharges and gain bonuses for attuning to new elements. Attuning to all elements ends the stance and grants Perfect Weave. |
| Elite follow-up | Tailored Victory | 0.75s | - | Releases all woven elements and ends Weave Self, unravelling gravity around you. |

- Some stances have different effects depending on the two attunements currently melded.
- Sheet: pair picker (main-hand, off-hand), bar shows main-hand skills 1-2, slot 3 per the slot 3 rule (Dual Attack for two different elements, the weapon's skill 3 for the same element), off-hand skills 4-5; stance picker in heal, utility and elite slots; trait picker following the tier layout above.
- Data note: confirm each table cell against the API skill list before display; a cell without an API match stays an empty labelled tile.

## 4. Catalyst (Jade Sphere, Augments, Elemental Empowerment)
Sources: https://wiki.guildwars2.com/wiki/Catalyst, https://wiki.guildwars2.com/wiki/Elemental_Empowerment
- F5 deploys a Jade Sphere: a combo field granting boons to allies in its radius based on the attunement at deployment.
- Costs 10 energy, maximum 30, built by dealing damage (Depth of Elements). Energy is kept between combats. No energy gain from hits while a sphere field is active, unless the trait Sphere Specialist is chosen. Energized Elements also grants energy when switching attunements (in combat only).
- Hammer weapon skills per attunement: Fire (Singeing Strike, Surging Flames, Flame Wheel, Triple Sear, Molten End); Water (Stream Strike / Water Rush / Chilling Crack, Rain of Blows, Icy Coil, Crashing Font, Cleansing Typhoon); Air (Wind Slam, Hurricane of Pain, Crescent Wind, Wind Storm, Shock Blast); Earth (Stonestrike, Whirling Stones, Rocky Loop, Immutable Stone, Ground Pound).
- Skill 3 is a circling projectile (Flame Wheel, Icy Coil, Crescent Wind, Rocky Loop). Each grants a passive while active (damage, condition damage reduction, crit chance, strike damage reduction respectively). Summoning one refreshes the duration of the others. Grand Finale (shares slot 3) redirects active projectiles at the target.

### Catalyst trait line
| Tier | Trait | Effect |
|---|---|---|
| Minor Proficiency | Hammer Proficiency | Can wield hammers. |
| Minor Adept | Depth of Elements | Build elemental energy when you strike foes; spend it to imbue the Jade Sphere with elements. Grants access to Augments. |
| Major Adept | Hardened Auras | More damage reduction when you grant yourself an aura; refreshes all stacks. |
| Major Adept | Vicious Empowerment | Gain Elemental Empowerment and might when you disable or immobilize a foe. |
| Major Adept | Energized Elements | Gain energy and boons when switching attunements (in combat only). |
| Minor Master | Elemental Empowerment | Gain Elemental Empowerment while in combat. |
| Major Master | Empowering Auras | More outgoing damage when you grant yourself an aura; refreshes all stacks. |
| Major Master | Evasive Empowerment | Gain Elemental Empowerment and vigor when evading an attack. |
| Major Master | Spectacular Sphere | Larger Jade Sphere that grants quickness and an extra boon based on the attunement. |
| Minor Grandmaster | Elemental Epitome | Gain an aura when you combo; gain Elemental Empowerment when you grant yourself an aura (once per attunement per interval). |
| Major Grandmaster | Elemental Synergy | Bonus effect when you finish a combo (once per attunement per interval). |
| Major Grandmaster | Empowered Empowerment | Elemental Empowerment is more effective, and further so at maximum stacks. |
| Major Grandmaster | Sphere Specialist | Longer boon duration from the Jade Sphere; you can gain energy while spheres are active. |

### Augments (unlocked by Depth of Elements)
| Slot | Augment | Effect | Sphere interaction | Recharge |
|---|---|---|---|---|
| Heal | Soothing Water | Regenerate health and cleanse conditions over time | Recharge reduced in range of Water Sphere | 25s |
| Utility | Relentless Fire | Increased damage; attacks unblockable | Duration increased in range of Fire Sphere | 20s |
| Utility | Shattering Ice | Successful attacks trigger an extra strike on nearby enemies that applies chill (once per interval) | Duration increased in range of Water Sphere | 20s |
| Utility | Invigorating Air | Increased endurance regeneration and superspeed | Recharge reduced in range of Air Sphere | 20s |
| Utility | Fortified Earth | Block attacks; gain barrier if the channel completes | Recharge reduced in range of Earth Sphere | 20s |
| Elite | Elemental Celerity | Reduces recharge of weapon skills of the current attunement | In range of your sphere, also gain a boon based on its element | 90s |

### Elemental Empowerment
- Buff: +3% all stats per stack, 15s duration per stack, maximum 10 stacks, combat only.
- Sources (traits): Elemental Empowerment (minor master) grants it in combat; Vicious Empowerment (disable or immobilize a foe); Evasive Empowerment (evade an attack, also grants vigor); Elemental Epitome (gain an aura, once per attunement per interval).
- Empowered Empowerment (grandmaster) makes it more effective, and further at maximum stacks.
- Sheet: energy meter (0-30), F5 deploy button, hammer skills per attunement, augment picker per slot, Elemental Empowerment stack counter (0-10) with a note on which selected traits generate it; trait picker following the tier layout above.

## 5. Evoker (Familiar)
Source: https://wiki.guildwars2.com/wiki/Evoker
- F5 selects one of four familiars: Fox, Otter, Hare, Toad, each aligned with an element. One active at a time.
- Basic skill needs 6 charges: one per weapon skill, two for weapon skills of the familiar's element.
- Empowered skill unlocks after the basic skill has been used three times.
- Specializing in an element also reduces the recharge of the matching attunement skill.

### Evoker trait line
| Tier | Trait | Effect |
|---|---|---|
| Minor Adept | Evocation | Select an element to specialize in (much shorter recharge) and gain a familiar of that element. The basic skill charges with weapon skills (faster with the familiar's element); three uses enable the empowered skill. Grants access to meditation skills. |
| Major Adept | Fiery Might | Increased strike damage against burning foes. |
| Major Adept | Altruistic Aspect | Meditation skills grant boons to allies. |
| Major Adept | Spirit's Succor | Heal yourself when you use a familiar skill. |
| Minor Master | Enhanced Potency | Improves a boon based on your familiar. |
| Major Master | Familiar's Focus | Improves Familiar's Prowess. |
| Major Master | Familiar's Blessing | Grants boons to nearby allies when you use a familiar skill. |
| Major Master | Elemental Dynamo | Gain one familiar charge when attuning to the selected element. |
| Minor Grandmaster | Familiar's Prowess | Temporary bonus after using a familiar skill. |
| Major Grandmaster | Galvanic Enchantment | After a familiar skill, your next strike creates chain lightning; evoker chain lightning inflicts burning. |
| Major Grandmaster | Elemental Balance | Every second time you enter the selected attunement, the next elementalist weapon skill recharges faster. |
| Major Grandmaster | Specialized Elements | You cannot leave the selected attunement; the familiar's basic skill recharges faster and recharges weapon skills slightly; the empowered skill recharges weapon skills and triggers traits as if entering the attunement. |

### Evoker meditations (utility type unlocked by Evocation)
| Slot | Meditation | Recharge | Cast (wiki, decoded) |
|---|---|---|---|
| Heal | Rejuvenate | 18s | 0.75s |
| Utility | Fox's Fury | 18s | 0.75s |
| Utility | Otter's Compassion | 20s | not captured |
| Utility | Hare's Agility | 20s | not captured |
| Utility | Toad's Fortitude | 15s | 0.5s |
| Elite | Elemental Procession | 60s | 0.75s |

- Elemental Procession summons all four familiars to use their empowered skills.

### Familiar skills
| Familiar | F5 skill (cast 0.25s) | Passive |
|---|---|---|
| Fox | Conflagration | Ignite |
| Otter | Buoyant Deluge | Splash |
| Hare | Lightning Blitz | Zap |
| Toad | Seismic Impact | Calcify |

- The names of the empowered versions are not captured; read them from the API.
- Sheet: familiar picker, charge meter (x/6), empowered meter (x/3); meditation picker in heal, utility and elite slots; trait picker following the tier layout above. If Specialized Elements is selected, lock the attunement selector to the chosen element.

## 6. Pseudocode
```
state: spec, attune=[main, off], sphereEnergy=0, familiar=null, famCharge=0, famUses=0, timeInAttune=0, empowerment=0, traits=[]

onAttune(e):
  if Evoker && has(Specialized Elements): blocked (locked to selected element)
  Weaver -> off = main; main = e
  else   -> attune = [e]
  timeInAttune = 0

weaponBar():
  Weaver -> [main skills 1-2, slot3(), off skills 4-5]
  else   -> apiWeaponSkills(weapon, attune[0])

slot3():   // Weaver only
  main == off -> weapon skill 3 for that attunement (verify against API)
  else        -> DUAL[mainWeapon][pair(main, off)]

overloadReady():   Tempest && timeInAttune >= 6        // 4s cast, 20s recharge
onOverload():      attunementRecharge = max(overloadRecharge, 10)
onDealDamage():    Catalyst -> sphereEnergy = min(30, sphereEnergy + 1)  // not while a sphere field is active
onF5Catalyst():    if sphereEnergy >= 10: sphereEnergy -= 10; deploySphere(attune[0])
onAugment(a):      cast; if inRange(sphere of a.element): a.recharge reduced (or duration increased for Relentless Fire / Shattering Ice)
gainEmpowerment(): Catalyst -> empowerment = min(10, empowerment + 1)  // each stack 15s, +3% all stats, combat only
onWeaveSelf():     Weaver -> attunement recharges reduced until all elements attuned (Perfect Weave) or Tailored Victory
onWeaponSkill(s):  Evoker -> famCharge += (s.element == familiar.element) ? 2 : 1
onFamiliarBasic(): if famCharge >= 6: famCharge = 0; famUses++
empoweredReady():  famUses >= 3
```

## 7. Open items (research before building)
- Live API check (the API root is reachable, but skill and build endpoint requests failed from the research tools): confirm every cast time and recharge listed above; the cast times still not captured ("Eye of the Storm!", "Feel the Burn!", Otter's Compassion, Hare's Agility); PvP recharges for Mist Form and Tornado; which Flash-Freeze ID is land and which is underwater; the second Lightning Flash entry (40s).
- Weaver slots 4-5 per weapon, and API confirmation of the same-element slot 3 behaviour.
- Names of the Evoker empowered familiar skills.
- Aquatic skills beyond Whirlpool; confirm the glyph, storm and Arcane groupings.
- Coverage report: every Elementalist spec, weapon, attunement and trait has matched API entries; gaps shown as empty labelled tiles, never guessed.
