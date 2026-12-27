const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');

function trait(id, name, specialization, tier, description) {
  return { id, name, specialization, tier, slot: 'Major', description };
}

const traits = {
  654: trait(654, "Protector's Restoration", 49, 1, 'Cast Lesser Symbol of Protection when you use a healing skill.'),
  549: trait(549, 'Pure of Heart', 49, 2, 'Aegis heals when it blocks an attack.'),
  553: trait(553, 'Pure of Voice', 49, 3, 'Shout skills convert conditions to boons on allies.'),
  633: trait(633, 'Focus Mastery', 13, 1, 'Focus skills grant you protection and gain reduced recharge.'),
  580: trait(580, 'Stalwart Defender', 13, 2, 'Gain toughness when wielding a shield, and shield skills gain reduced recharge.'),
  585: trait(585, 'Altruistic Healing', 13, 3, 'Heal yourself when you grant a boon to an ally.'),
  2101: trait(2101, 'Revelation', 62, 1, 'The final charge of your Mantra skills will grant you pages.'),
  2076: trait(2076, 'Stalwart Speed', 62, 2, 'When you gain pages from Swift Scholar, grant quickness to nearby allies.'),
  2105: trait(2105, 'Righteous Flames', 62, 3, 'Retain the Justice passive while it is on cooldown.')
};

const specializations = {
  49: { id: 49, name: 'Honor', profession: 'Guardian', elite: false, major_traits: [654, 549, 553], minor_traits: [] },
  13: { id: 13, name: 'Valor', profession: 'Guardian', elite: false, major_traits: [633, 580, 585], minor_traits: [] },
  62: { id: 62, name: 'Firebrand', profession: 'Guardian', elite: true, major_traits: [2101, 2076, 2105], minor_traits: [] }
};

const skills = {
  41714: { id: 41714, name: 'Mantra of Solace', slot: 'Heal', specialization: 62, professions: ['Guardian'] },
  9084: { id: 9084, name: 'Advance!', slot: 'Utility', specialization: 0, professions: ['Guardian'] },
  9153: { id: 9153, name: 'Stand Your Ground!', slot: 'Utility', specialization: 0, professions: ['Guardian'] },
  45460: { id: 45460, name: 'Mantra of Lore', slot: 'Utility', specialization: 62, professions: ['Guardian'] },
  43357: { id: 43357, name: 'Mantra of Liberation', slot: 'Elite', specialization: 62, professions: ['Guardian'] }
};

const profession = {
  skills: Object.keys(skills).map(Number),
  specializations: [49, 13, 62],
  weapons: { Axe: {}, Torch: {}, Shield: {}, Focus: {}, Sword: {}, Greatsword: {} }
};

function loadContext() {
  const context = { console };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'Code.gs' });
  return context;
}

function firebrand(weapons) {
  return {
    title: 'Durable WvW Roaming Support Firebrand',
    summary: 'Validation fixture built from live ArenaNet IDs and descriptions.',
    specializations: [
      { id: 49, traitIds: [654, 549, 553] },
      { id: 13, traitIds: [633, 580, 585] },
      { id: 62, traitIds: [2101, 2076, 2105] }
    ],
    skillIds: [41714, 9084, 9153, 45460, 43357],
    weapons,
    playstyle: ['Support'],
    weaknesses: ['Fixture']
  };
}

function harness(data) {
  const context = loadContext();
  let captured = null;
  context.fetchJson_ = function (url) {
    if (url.indexOf('professions/Guardian') !== -1) return profession;
    throw new Error('Unexpected fetch: ' + url);
  };
  context.gw2Batch_ = function (kind, ids) {
    const sourceMap = kind === 'skills' ? skills : (kind === 'specializations' ? specializations : traits);
    const out = {};
    ids.forEach(function (id) {
      if (sourceMap[id]) out[id] = sourceMap[id];
    });
    return out;
  };
  context.callModel_ = function (system, payload) {
    captured = { system, payload };
    return { ok: true, model: 'test-model', data };
  };
  return { context, captured: () => captured };
}

function generate(weapons) {
  const data = firebrand(weapons);
  const run = harness(data);
  const result = run.context.aiGenerateBuild_({
    profession: 'Guardian',
    prompt: 'Durable WvW roaming support',
    mode: 'WvW Roaming'
  });
  return { result, captured: run.captured() };
}

test('weapon-dependent rules cover only traits whose entire effect needs the weapon', function () {
  const context = loadContext();

  assert.equal(context.traitWeaponRequirement_(633, ['Axe', 'Torch', 'Shield']).join('|'), 'Focus');
  assert.equal(context.traitWeaponRequirement_(633, ['Focus']), null);
  assert.equal(context.traitWeaponRequirement_(580, []).join('|'), 'Shield');
  assert.equal(context.traitWeaponRequirement_(580, ['Shield']), null);
  assert.equal(context.traitWeaponRequirement_(708, ['Sword']), null);
  assert.equal(context.traitWeaponRequirement_(708, ['Spear']).join('|'), 'Sword');
  assert.equal(context.traitWeaponRequirement_(708, ['Axe']).join('|'), 'Sword');
  assert.equal(context.traitWeaponRequirement_(744, []).join('|'), 'Focus');
  assert.equal(context.traitWeaponRequirement_(744, ['Focus']), null);
  assert.equal(context.traitWeaponRequirement_(1698, ['Longbow']), null);
  assert.equal(context.traitWeaponRequirement_(1698, ['Rifle']).join('|'), 'Longbow|Speargun');

  // These traits keep an independent effect without the named weapon.
  assert.equal(context.traitWeaponRequirement_(566, []), null);
  assert.equal(context.traitWeaponRequirement_(394, []), null);
});

test('generation rejects Focus Mastery when the build has no focus', function () {
  const { result } = generate(['Axe', 'Torch', 'Shield']);

  assert.equal(result.ok, false);
  assert.match(result.error, /Focus Mastery requires Focus/);
  assert.match(result.error, /Axe, Torch, Shield/);
});

test('generation rejects Stalwart Defender when the build has no shield', function () {
  const { result } = generate(['Axe', 'Torch', 'Focus']);

  assert.equal(result.ok, false);
  assert.match(result.error, /Stalwart Defender requires Shield/);
});

test('generation accepts a build that carries the required weapons', function () {
  const { result } = generate(['Axe', 'Torch', 'Shield', 'Focus']);

  assert.equal(result.ok, true, result.error || '');
  assert.equal(result.build.weapons.join('|'), 'Axe|Torch|Shield|Focus');
});

test('generation exposes weapon requirements to the model', function () {
  const { captured } = generate(['Axe', 'Torch', 'Shield', 'Focus']);

  assert.ok(captured, 'model call should be captured');
  const valor = captured.payload.specializations.filter(function (spec) { return spec.id === 13; })[0];
  assert.ok(valor, 'Valor specialization should be supplied');
  const focusMastery = valor.major.filter(function (entry) { return entry.id === 633; })[0];
  const altruisticHealing = valor.major.filter(function (entry) { return entry.id === 585; })[0];
  assert.equal(focusMastery.requiresWeapons.join('|'), 'Focus');
  assert.equal(altruisticHealing.requiresWeapons, undefined);
});

test('audit trait swaps must match specialization and tier', function () {
  const context = loadContext();
  const removeTrait = { id: 633, slot: 'Major', specialization: 13, tier: 1 };

  assert.equal(context.validAuditTraitSwap_(removeTrait, { id: 581, slot: 'Major', specialization: 13, tier: 1 }, {}), true);
  assert.equal(context.validAuditTraitSwap_(removeTrait, { id: 654, slot: 'Major', specialization: 49, tier: 1 }, {}), false);
  assert.equal(context.validAuditTraitSwap_(removeTrait, { id: 580, slot: 'Major', specialization: 13, tier: 2 }, {}), false);
  assert.equal(context.validAuditTraitSwap_(removeTrait, { id: 581, slot: 'Minor', specialization: 13, tier: 1 }, {}), false);
  assert.equal(context.validAuditTraitSwap_(removeTrait, { id: 581, slot: 'Major', specialization: 13, tier: 1 }, { 581: true }), false);
});
