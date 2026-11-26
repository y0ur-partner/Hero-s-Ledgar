/*
 * spells.js: every spell of level 0 (cantrips) to 5 in the System Reference
 * Document 5.1, with its text word for word (CC BY 4.0, credit in README.md).
 * Characters up to level 10 can't cast higher than 5th level.
 *
 * Generated from the SRD PDF, then the rolling data was checked by hand.
 *   { name, level, school, ritual, castingTime, range, components, duration,
 *     concentration, classes, text: [paragraphs], higher,
 *     roll: { attack: 'melee'|'ranged', save: 'dex'..., damage: [{ dice, type, bonus, addMod }],
 *             heal: { dice, addMod }, upcast: '1d6' (per slot level above, or per upcastEvery levels),
 *             cantripScale (more dice at 5th, 11th, 17th level), multi: 'darts'|'rays'|'beams',
 *             pool: { dice, label }, tempHp: { dice, bonus }, upcastFlat, note } }
 */
WASD.spells = [
 {
  "name": "Acid Splash",
  "level": 0,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You hurl a bubble of acid. Choose one creature within range, or choose two creatures within range that are within 5 feet of each other. A target must succeed on a Dexterity saving throw or take 1d6 acid damage.",
   "This spell's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6)."
  ],
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "1d6",
     "type": "acid"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Chill Touch",
  "level": 0,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You create a ghostly, skeletal hand in the space of a creature within range. Make a ranged spell attack against the creature to assail it with the chill of the grave. On a hit, the target takes 1d8 necrotic damage, and it can't regain hit points until the start of your next turn. Until then, the hand clings to the target.",
   "If you hit an undead target, it also has disadvantage on attack rolls against you until the end of your next turn.",
   "This spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8)."
  ],
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "1d8",
     "type": "necrotic"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Dancing Lights",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a bit of phosphorus or wychwood, or a glowworm)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create up to four torch-sized lights within range, making them appear as torches, lanterns, or glowing orbs that hover in the air for the duration. You can also combine the four lights into one glowing vaguely humanoid form of Medium size. Whichever form you choose, each light sheds dim light in a 10— foot radius.",
   "As a bonus action on your turn, you can move the lights up to 60 feet to a new spot within range. A light must be within 20 feet of another light created by this spell, and a light winks out if it exceeds the spell's range."
  ]
 },
 {
  "name": "Druidcraft",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid"
  ],
  "text": [
   "Whispering to the spirits of nature, you create one of the following effects within range: • You create a tiny, harmless sensory effect that predicts what the weather will be at your location for the next 24 hours. The effect might manifest as a golden orb for clear skies, a cloud for rain, falling snowflakes for snow, and so on. This effect persists for 1 round. • You instantly make a flower blossom, a seed pod open, or a leaf bud bloom.",
   "• You create an instantaneous, harmless sensory effect, such as falling leaves, a puff of wind, the sound of a small animal, or the faint odor of skunk. The effect must fit in a 5-foot cube. • You instantly light or snuff out a candle, a torch, or a small campfire."
  ]
 },
 {
  "name": "Eldritch Blast",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Warlock"
  ],
  "text": [
   "A beam of crackling energy streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 force damage.",
   "The spell creates more than one beam when you reach higher levels: two beams at 5th level, three beams at 11th level, and four beams at 17th level. You can direct the beams at the same target or at different ones. Make a separate attack roll for each beam."
  ],
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "1d10",
     "type": "force"
    }
   ],
   "multi": "beams"
  }
 },
 {
  "name": "Fire Bolt",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You hurl a mote of fire at a creature or object within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 fire damage. A flammable object hit by this spell ignites if it isn't being worn or carried.",
   "This spell's damage increases by 1d10 when you reach 5th level (2d10), 11th level (3d10), and 17th level (4d10)."
  ],
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "1d10",
     "type": "fire"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Guidance",
  "level": 0,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid"
  ],
  "text": [
   "You touch one willing creature. Once before the spell ends, the target can roll a d4 and add the number rolled to one ability check of its choice. It can roll the die before or after making the ability check. The spell then ends."
  ]
 },
 {
  "name": "Light",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, M (a firefly or phosphorescent moss)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You touch one object that is no larger than 10 feet in any dimension. Until the spell ends, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be colored as you like. Completely covering the object with something opaque blocks the light. The spell ends if you cast it again or dismiss it as an action.",
   "If you target an object held or worn by a hostile creature, that creature must succeed on a Dexterity saving throw to avoid the spell."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Mage Hand",
  "level": 0,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "A spectral, floating hand appears at a point you choose within range. The hand lasts for the duration or until you dismiss it as an action. The hand vanishes if it is ever more than 30 feet away from you or if you cast this spell again.",
   "You can use your action to control the hand. You can use the hand to manipulate an object, open an unlocked door or container, stow or retrieve an item from an open container, or pour the contents out of a vial. You can move the hand up to 30 feet each time you use it.",
   "The hand can't attack, activate magic items, or carry more than 10 pounds."
  ]
 },
 {
  "name": "Mending",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "Touch",
  "components": "V, S, M (two lodestones)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell repairs a single break or tear in an object you touch, such as a broken chain link, two halves of a broken key, a torn cloak, or a leaking wineskin. As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage.",
   "This spell can physically repair a magic item or construct, but the spell can't restore magic to such an object."
  ]
 },
 {
  "name": "Message",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a short piece of copper wire)",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You point your finger toward a creature within range and whisper a message. The target (and only the target) hears the message and can reply in a whisper that only you can hear.",
   "You can cast this spell through solid objects if you are familiar with the target and know it is beyond the barrier. Magical silence, 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood blocks the spell. The spell doesn't have to follow a straight line and can travel freely around corners or through openings."
  ]
 },
 {
  "name": "Minor Illusion",
  "level": 0,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "S, M (a bit of fleece)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You create a sound or an image of an object within range that lasts for the duration. The illusion also ends if you dismiss it as an action or cast this spell again.",
   "If you create a sound, its volume can range from a whisper to a scream. It can be your voice, someone else's voice, a lion's roar, a beating of drums, or any other sound you choose. The sound continues unabated throughout the duration, or you can make discrete sounds at different times before the spell ends.",
   "If you create an image of an object-such as a chair, muddy footprints, or a small chest-it must be no larger than a 5-foot cube. The image can't create sound, light, smell, or any other sensory effect. Physical interaction with the image reveals it to be an illusion, because things can pass through it.",
   "If a creature uses its action to examine the sound or image, the creature can determine that it is an illusion with a successful Intelligence (Investigation) check against your spell save DC. If a creature discerns the illusion for what it is, the illusion becomes faint to the creature."
  ]
 },
 {
  "name": "Poison Spray",
  "level": 0,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "10 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You extend your hand toward a creature you can see within range and project a puff of noxious gas from your palm. The creature must succeed on a Constitution saving throw or take 1d12 poison damage.",
   "This spell's damage increases by 1d12 when you reach 5th level (2d12), 11th level (3d12), and 17th level (4d12)."
  ],
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "1d12",
     "type": "poison"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Prestidigitation",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "10 feet",
  "components": "V, S",
  "duration": "Up to 1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "This spell is a minor magical trick that novice spellcasters use for practice. You create one of the following magical effects within range: • You create an instantaneous, harmless sensory effect, such as a shower of sparks, a puff of wind, faint musical notes, or an odd odor. • You instantaneously light or snuff out a candle, a torch, or a small campfire. • You instantaneously clean or soil an object no larger than 1 cubic foot. • You chill, warm, or flavor up to 1 cubic foot of nonliving material for 1 hour. • You make a color, a small mark, or a symbol appear on an object or a surface for 1 hour. • You create a nonmagical trinket or an illusory image that can fit in your hand and that lasts until the end of your next turn. If you cast this spell multiple times, you can have up to three of its non-instantaneous effects active at a time, and you can dismiss such an effect as an action."
  ]
 },
 {
  "name": "Produce Flame",
  "level": 0,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Druid"
  ],
  "text": [
   "A flickering flame appears in your hand. The flame remains there for the duration and harms neither you nor your equipment. The flame sheds bright light in a 10-foot radius and dim light for an additional 10 feet. The spell ends if you dismiss it as an action or if you cast it again.",
   "You can also attack with the flame, although doing so ends the spell. When you cast this spell, or as an action on a later turn, you can hurl the flame at a creature within 30 feet of you. Make a ranged spell attack. On a hit, the target takes 1d8 fire damage.",
   "This spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8)."
  ],
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "1d8",
     "type": "fire"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Ray of Frost",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A frigid beam of blue-white light streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, it takes 1d8 cold damage, and its speed is reduced by 10 feet until the start of your next turn.",
   "The spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8)."
  ],
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "1d8",
     "type": "cold"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Resistance",
  "level": 0,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a miniature cloak)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid"
  ],
  "text": [
   "You touch one willing creature. Once before the spell ends, the target can roll a d4 and add the number rolled to one saving throw of its choice. It can roll the die before or after making the saving throw. The spell then ends."
  ]
 },
 {
  "name": "Sacred Flame",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "Flame-like radiance descends on a creature that you can see within range. The target must succeed on a Dexterity saving throw or take 1d8 radiant damage. The target gains no benefit from cover for this saving throw.",
   "The spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8)."
  ],
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "1d8",
     "type": "radiant"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Shillelagh",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Touch",
  "components": "V, S, M (mistletoe, a shamrock leaf, and a club or quarterstaff)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Druid"
  ],
  "text": [
   "The wood of a club or quarterstaff you are holding is imbued with nature's power. For the duration, you can use your spellcasting ability instead of Strength for the attack and damage rolls of melee attacks using that weapon, and the weapon's damage die becomes a d8. The weapon also becomes magical, if it isn't already. The spell ends if you cast it again or if you let go of the weapon."
  ]
 },
 {
  "name": "Shocking Grasp",
  "level": 0,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Lightning springs from your hand to deliver a shock to a creature you try to touch. Make a melee spell attack against the target. You have advantage on the attack roll if the target is wearing armor made of metal. On a hit, the target takes 1d8 lightning damage, and it can't take reactions until the start of its next turn.",
   "The spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8)."
  ],
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "1d8",
     "type": "lightning"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Spare the Dying",
  "level": 0,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You touch a living creature that has 0 hit points. The creature becomes stable. This spell has no effect on undead or constructs."
  ]
 },
 {
  "name": "Thaumaturgy",
  "level": 0,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V",
  "duration": "Up to 1 minute",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You manifest a minor wonder, a sign of supernatural power, within range. You create one of the following magical effects within range: • Your voice booms up to three times as loud as normal for 1 minute. • You cause flames to flicker, brighten, dim, or change color for 1 minute. • You cause harmless tremors in the ground for 1 minute. • You create an instantaneous sound that originates from a point of your choice within range, such as a rumble of thunder, the cry of a raven, or ominous whispers. • You instantaneously cause an unlocked door or window to fly open or slam shut. • You alter the appearance of your eyes for 1 minute. If you cast this spell multiple times, you can have up to three of its 1-minute effects active at a time, and you can dismiss such an effect as an action."
  ]
 },
 {
  "name": "True Strike",
  "level": 0,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "S",
  "duration": "Concentration, up to 1 round",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You extend your hand and point a finger at a target in range. Your magic grants you a brief insight into the target's defenses. On your next turn, you gain advantage on your first attack roll against the target, provided that this spell hasn't ended."
  ]
 },
 {
  "name": "Vicious Mockery",
  "level": 0,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard"
  ],
  "text": [
   "You unleash a string of insults laced with subtle enchantments at a creature you can see within range. If the target can hear you (though it need not understand you), it must succeed on a Wisdom saving throw or take 1d4 psychic damage and have disadvantage on the next attack roll it makes before the end of its next turn.",
   "This spell's damage increases by 1d4 when you reach 5th level (2d4), 11th level (3d4), and 17th level (4d4)."
  ],
  "roll": {
   "save": "wis",
   "damage": [
    {
     "dice": "1d4",
     "type": "psychic"
    }
   ],
   "cantripScale": true
  }
 },
 {
  "name": "Alarm",
  "level": 1,
  "school": "abjuration",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "30 feet",
  "components": "V, S, M (a tiny bell and a piece of fine silver wire)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Ranger",
   "Wizard"
  ],
  "text": [
   "You set an alarm against unwanted intrusion. Choose a door, a window, or an area within range that is no larger than a 20-foot cube. Until the spell ends, an alarm alerts you whenever a Tiny or larger creature touches or enters the warded area. When you cast the spell, you can designate creatures that won't set off the alarm. You also choose whether the alarm is mental or audible.",
   "A mental alarm alerts you with a ping in your mind if you are within 1 mile of the warded area. This ping awakens you if you are sleeping.",
   "An audible alarm produces the sound of a hand bell for 10 seconds within 60 feet."
  ]
 },
 {
  "name": "Animal Friendship",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a morsel of food)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "This spell lets you convince a beast that you mean it no harm. Choose a beast that you can see within range. It must see and hear you. If the beast's Intelligence is 4 or higher, the spell fails. Otherwise, the beast must succeed on a Wisdom saving throw or be charmed by you for the spell's duration. If you or one of your companions harms the target, the spells ends."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can affect one additional beast t level above 1st.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Bane",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a drop of blood)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric"
  ],
  "text": [
   "Up to three creatures of your choice that you can see within range must make Charisma saving throws. Whenever a target that fails this saving throw makes an attack roll or a saving throw before the spell ends, the target must roll a d4 and subtract the number rolled from the attack roll or saving throw."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st.",
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Bless",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a sprinkling of holy water)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You bless up to three creatures of your choice within range. Whenever a target makes an attack roll or a saving throw before the spell ends, the target can roll a d4 and add the number rolled to the attack roll or saving throw."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st."
 },
 {
  "name": "Burning Hands",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (15-foot cone)",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth from your outstretched fingertips. Each creature in a 15-foot cone must make a Dexterity saving throw. A creature takes 3d6 fire damage on a failed save, or half as much damage on a successful one.",
   "The fire ignites any flammable objects in the area that aren't being worn or carried."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "3d6",
     "type": "fire"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Charm Person",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You attempt to charm a humanoid you can see within range. It must make a Wisdom saving throw, and does so with advantage if you or your companions are fighting it. If it fails the saving throw, it is charmed by you until the spell ends or until you or your companions do anything harmful to it. The charmed creature regards you as a friendly acquaintance. When the spell ends, the creature knows it was charmed by you."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st. The creatures must be within 30 feet of each other when you target them.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Color Spray",
  "level": 1,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (15-foot cone)",
  "components": "V, S, M (a pinch of powder or sand that is colored red, yellow, and blue)",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A dazzling array of flashing, colored light springs from your hand. Roll 6d10; the total is how many hit points of creatures this spell can effect. Creatures in a 15-foot cone originating from you are affected in ascending order of their current hit points (ignoring unconscious creatures and creatures that can't see).",
   "Starting with the creature that has the lowest current hit points, each creature affected by this spell is blinded until the spell ends. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, roll an additional 2d10 for each slot level above 1st.",
  "roll": {
   "pool": {
    "dice": "6d10",
    "label": "hit points of creatures that are blinded"
   },
   "upcast": "2d10"
  }
 },
 {
  "name": "Command",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You speak a one-word command to a creature you can see within range. The target must succeed on a Wisdom saving throw or follow the command on its next turn. The spell has no effect if the target is undead, if it doesn't understand your language, or if your command is directly harmful to it.",
   "Some typical commands and their effects follow. You might issue a command other than one described here. If you do so, the GM determines how",
   "the target behaves. If the target can't follow your command, the spell ends.",
   "Approach. The target moves toward you by the shortest and most direct route, ending its turn if it moves within 5 feet of you.",
   "Drop. The target drops whatever it is holding and then ends its turn.",
   "Flee. The target spends its turn moving away from you by the fastest available means.",
   "Grovel. The target falls prone and then ends its turn.",
   "Halt. The target doesn't move and takes no actions. A flying creature stays aloft, provided that it is able to do so. If it must move to stay aloft, it flies the minimum distance needed to remain in the air."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can affect one additional creature for each slot level above 1st. The creatures must be within 30 feet of each other when you target them.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Comprehend Languages",
  "level": 1,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a pinch of soot and salt)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "For the duration, you understand the literal meaning of any spoken language that you hear. You also understand any written language that you see, but you must be touching the surface on which the words are written. It takes about 1 minute to read one page of text.",
   "This spell doesn't decode secret messages in a text or a glyph, such as an arcane sigil, that isn't part of a written language."
  ]
 },
 {
  "name": "Create or Destroy Water",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a drop of water if creating water or a few grains of sand if destroying it)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid"
  ],
  "text": [
   "You either create or destroy water.",
   "Create Water. You create up to 10 gallons of clean water within range in an open container. Alternatively, the water falls as rain in a 30-foot cube within range, extinguishing exposed flames in the area.",
   "Destroy Water. You destroy up to 10 gallons of water in an open container within range. Alternatively, you destroy fog in a 30-foot cube within range."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you create or destroy 10 additional gallons of water, or the size of the cube increases by 5 feet, for each slot level above 1st."
 },
 {
  "name": "Cure Wounds",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger"
  ],
  "text": [
   "A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the healing increases by 1d8 for each slot level above 1st.",
  "roll": {
   "heal": {
    "dice": "1d8",
    "addMod": true
   },
   "upcast": "1d8"
  }
 },
 {
  "name": "Detect Evil and Good",
  "level": 1,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "For the duration, you know if there is an aberration, celestial, elemental, fey, fiend, or undead within 30 feet of you, as well as where the creature is located. Similarly, you know if there is a place or object within 30 feet of you that has been magically consecrated or desecrated.",
   "The spell can penetrate most barriers, but it is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt."
  ]
 },
 {
  "name": "Detect Magic",
  "level": 1,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "For the duration, you sense the presence of magic within 30 feet of you. If you sense magic in this way, you can use your action to see a faint aura around any visible creature or object in the area that bears magic, and you learn its school of magic, if any.",
   "The spell can penetrate most barriers, but it is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt."
  ]
 },
 {
  "name": "Detect Poison and Disease",
  "level": 1,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a yew leaf)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger"
  ],
  "text": [
   "For the duration, you can sense the presence and location of poisons, poisonous creatures, and diseases within 30 feet of you. You also identify the kind of poison, poisonous creature, or disease in each case.",
   "The spell can penetrate most barriers, but it is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt."
  ]
 },
 {
  "name": "Disguise Self",
  "level": 1,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You make yourself-including your clothing, armor, weapons, and other belongings on your person— look different until the spell ends or until you use your action to dismiss it. You can seem 1 foot shorter or taller and can appear thin, fat, or in between. You can't change your body type, so you must adopt a form that has the same basic arrangement of limbs. Otherwise, the extent of the illusion is up to you.",
   "The changes wrought by this spell fail to hold up to physical inspection. For example, if you use this spell to add a hat to your outfit, objects pass through the hat, and anyone who touches it would feel nothing or would feel your head and hair. If you use this spell to appear thinner than you are, the hand of someone who reaches out to touch you would bump into you while it was seemingly still in midair.",
   "To discern that you are disguised, a creature can use its action to inspect your appearance and must succeed on an Intelligence (Investigation) check against your spell save DC."
  ]
 },
 {
  "name": "Divine Favor",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Paladin"
  ],
  "text": [
   "Your prayer empowers you with divine radiance. Until the spell ends, your weapon attacks deal an extra 1d4 radiant damage on a hit."
  ],
  "roll": {
   "damage": [
    {
     "dice": "1d4",
     "type": "radiant"
    }
   ]
  }
 },
 {
  "name": "Entangle",
  "level": 1,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "Grasping weeds and vines sprout from the ground in a 20-foot square starting from a point within range. For the duration, these plants turn the ground in the area into difficult terrain.",
   "A creature in the area when you cast the spell must succeed on a Strength saving throw or be restrained by the entangling plants until the spell ends. A creature restrained by the plants can use its action to make a Strength check against your spell save DC. On a success, it frees itself.",
   "When the spell ends, the conjured plants wilt away."
  ],
  "roll": {
   "save": "str"
  }
 },
 {
  "name": "Expeditious Retreat",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "This spell allows you to move at an incredible pace. When you cast this spell, and then as a bonus action on each of your turns until the spell ends, you can take the Dash action."
  ]
 },
 {
  "name": "Faerie Fire",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Druid"
  ],
  "text": [
   "Each object in a 20-foot cube within range is outlined in blue, green, or violet light (your choice). Any creature in the area when the spell is cast is also outlined in light if it fails a Dexterity saving throw. For the duration, objects and affected creatures shed dim light in a 10-foot radius.",
   "Any attack roll against an affected creature or object has advantage if the attacker can see it, and the affected creature or object can't benefit from being invisible."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "False Life",
  "level": 1,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a small amount of alcohol or distilled spirits)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Bolstering yourself with a necromantic facsimile of life, you gain 1d4 + 4 temporary hit points for the duration."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you gain 5 additional temporary hit points for each slot level above 1st.",
  "roll": {
   "tempHp": {
    "dice": "1d4",
    "bonus": 4
   },
   "upcastFlat": 5
  }
 },
 {
  "name": "Feather Fall",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 reaction, which you take when you or a creature within 60 feet of you falls",
  "range": "60 feet",
  "components": "V, M (a small feather or piece of down)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Choose up to five falling creatures within range. A falling creature's rate of descent slows to 60 feet per round until the spell ends. If the creature lands before the spell ends, it takes no falling damage and can land on its feet, and the spell ends for that creature."
  ]
 },
 {
  "name": "Find Familiar",
  "level": 1,
  "school": "conjuration",
  "ritual": true,
  "castingTime": "1 hour",
  "range": "10 feet",
  "components": "V, S, M (10 gp worth of charcoal, incense, and herbs that must be consumed by fire in a brass brazier)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You gain the service of a familiar, a spirit that takes an animal form you choose: bat, cat, crab, frog (toad), hawk, lizard, octopus, owl, poisonous snake, fish (quipper), rat, raven, sea horse, spider, or weasel. Appearing in an unoccupied space within range, the familiar has the statistics of the chosen form, though it is a celestial, fey, or fiend (your choice) instead of a beast.",
   "Your familiar acts independently of you, but it always obeys your commands. In combat, it rolls its own initiative and acts on its own turn. A familiar can't attack, but it can take other actions as normal.",
   "When the familiar drops to 0 hit points, it disappears, leaving behind no physical form. It reappears after you cast this spell again",
   "While your familiar is within 100 feet of you, you can communicate with it telepathically. Additionally, as an action, you can see through your familiar's eyes and hear what it hears until the start of your next turn, gaining the benefits of any special senses that the familiar has. During this time, you are deaf and blind with regard to your own senses.",
   "As an action, you can temporarily dismiss your familiar. It disappears into a pocket dimension where it awaits your summons. Alternatively, you can dismiss it forever. As an action while it is temporarily dismissed, you can cause it to reappear in any unoccupied space within 30 feet of you.",
   "You can't have more than one familiar at a time. If you cast this spell while you already have a familiar, you instead cause it to adopt a new form. Choose one of the forms from the above list. Your familiar transforms into the chosen creature.",
   "Finally, when you cast a spell with a range of touch, your familiar can deliver the spell as if it had cast the spell. Your familiar must be within 100 feet of you, and it must use its reaction to deliver the spell when you cast it. If the spell requires an attack roll, you use your attack modifier for the roll."
  ]
 },
 {
  "name": "Floating Disk",
  "level": 1,
  "school": "conjuration",
  "ritual": true,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a drop of mercury)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "This spell creates a circular, horizontal plane of force, 3 feet in diameter and 1 inch thick, that floats 3 feet above the ground in an unoccupied space of your choice that you can see within range. The disk remains for the duration, and can hold up to 500 pounds. If more weight is placed on it, the spell ends, and everything on the disk falls to the ground.",
   "The disk is immobile while you are within 20 feet of it. If you move more than 20 feet away from it, the disk follows you so that it remains within 20 feet of you. It can move across uneven terrain, up or down stairs, slopes and the like, but it can't cross an elevation change of 10 feet or more. For example, the disk can't move across a 10-foot-deep pit, nor could it leave such a pit if it was created at the bottom.",
   "If you move more than 100 feet from the disk (typically because it can't move around an obstacle to follow you), the spell ends."
  ]
 },
 {
  "name": "Fog Cloud",
  "level": 1,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create a 20-foot-radius sphere of fog centered on a point within range. The sphere spreads around corners, and its area is heavily obscured. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the radius of the fog increases by 20 feet for each slot level above 1st."
 },
 {
  "name": "Goodberry",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a sprig of mistletoe)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "Up to ten berries appear in your hand and are infused with magic for the duration. A creature can use its action to eat one berry. Eating a berry restores 1 hit point, and the berry provides enough nourishment to sustain a creature for one day.",
   "The berries lose their potency if they have not been consumed within 24 hours of the casting of this spell."
  ]
 },
 {
  "name": "Grease",
  "level": 1,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a bit of pork rind or butter)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "Slick grease covers the ground in a 10-foot square centered on a point within range and turns it into difficult terrain for the duration.",
   "When the grease appears, each creature standing in its area must succeed on a Dexterity saving throw or fall prone. A creature that enters the area or ends its turn there must also succeed on a Dexterity saving throw or fall prone."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Guiding Bolt",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "A flash of light streaks toward a creature of your choice within range. Make a ranged spell attack against the target. On a hit, the target takes 4d6 radiant damage, and the next attack roll made",
   "against this target before the end of your next turn has advantage, thanks to the mystical dim light glittering on the target until then."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d6 for each slot level above 1st.",
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "4d6",
     "type": "radiant"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Healing Word",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "60 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid"
  ],
  "text": [
   "A creature of your choice that you can see within range regains hit points equal to 1d4 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the healing increases by 1d4 for each slot level above 1st.",
  "roll": {
   "heal": {
    "dice": "1d4",
    "addMod": true
   },
   "upcast": "1d4"
  }
 },
 {
  "name": "Hellish Rebuke",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 reaction, which you take in response to being damaged by a creature within 60 feet of you that you can see",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Warlock"
  ],
  "text": [
   "You point your finger, and the creature that damaged you is momentarily surrounded by hellish flames. The creature must make a Dexterity saving throw. It takes 2d10 fire damage on a failed save, or half as much damage on a successful one."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d10 for each slot level above 1st.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "2d10",
     "type": "fire"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Heroism",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Paladin"
  ],
  "text": [
   "A willing creature you touch is imbued with bravery. Until the spell ends, the creature is immune to being frightened and gains temporary hit points equal to your spellcasting ability modifier at the start of each of its turns. When the spell ends, the target loses any remaining temporary hit points from this spell."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st."
 },
 {
  "name": "Hideous Laughter",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (tiny tarts and a feather that is waved in the air)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "A creature of your choice that you can see within range perceives everything as hilariously funny and falls into fits of laughter if this spell affects it. The target must succeed on a Wisdom saving throw or fall prone, becoming incapacitated and unable to stand up for the duration. A creature with an Intelligence score of 4 or less isn't affected.",
   "At the end of each of its turns, and each time it takes damage, the target can make another Wisdom saving throw. The target has advantage on the saving throw if it's triggered by damage. On a success, the spell ends."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Hunter's Mark",
  "level": 1,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "90 feet",
  "components": "V",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Ranger"
  ],
  "text": [
   "You choose a creature you can see within range and mystically mark it as your quarry. Until the spell ends, you deal an extra 1d6 damage to the target whenever you hit it with a weapon attack, and you have advantage on any Wisdom (Perception) or Wisdom (Survival) check you make to find it. If the target drops to 0 hit points before this spell ends, you can use a bonus action on a subsequent turn of yours to mark a new creature."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd or 4th level, you can maintain your concentration on the spell for up to 8 hours. When you use a spell slot of 5th level or higher, you can maintain your concentration on the spell for up to 24 hours.",
  "roll": {
   "damage": [
    {
     "dice": "1d6",
     "type": "extra damage (same type as the weapon)"
    }
   ],
   "note": "Add this to each weapon hit on the marked target."
  }
 },
 {
  "name": "Identify",
  "level": 1,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Touch",
  "components": "V, S, M (a pearl worth at least 100 gp and an owl feather)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "You choose one object that you must touch throughout the casting of the spell. If it is a magic item or some other magic-imbued object, you learn its properties and how to use them, whether it requires attunement to use, and how many charges it has, if any. You learn whether any spells are affecting the item and what they are. If the item was created by a spell, you learn which spell created it.",
   "If you instead touch a creature throughout the casting, you learn what spells, if any, are currently affecting it."
  ]
 },
 {
  "name": "Illusory Script",
  "level": 1,
  "school": "illusion",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Touch",
  "components": "S, M (a lead-based ink worth at least 10 gp, which the spell consumes)",
  "duration": "10 days",
  "concentration": false,
  "classes": [
   "Bard",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You write on parchment, paper, or some other suitable writing material and imbue it with a potent illusion that lasts for the duration.",
   "To you and any creatures you designate when you cast the spell, the writing appears normal, written in your hand, and conveys whatever meaning you intended when you wrote the text. To all others, the writing appears as if it were written in an unknown or magical script that is unintelligible. Alternatively, you can cause the writing to appear to be an entirely different message, written in a different hand and language, though the language must be one you know.",
   "Should the spell be dispelled, the original script and the illusion both disappear.",
   "A creature with truesight can read the hidden message."
  ]
 },
 {
  "name": "Inflict Wounds",
  "level": 1,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "Make a melee spell attack against a creature you can reach. On a hit, the target takes 3d10 necrotic damage."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d10 for each slot level above 1st.",
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "3d10",
     "type": "necrotic"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Jump",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a grasshopper's hind leg)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You touch a creature. The creature's jump distance is tripled until the spell ends."
  ]
 },
 {
  "name": "Longstrider",
  "level": 1,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a pinch of dirt)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger",
   "Wizard"
  ],
  "text": [
   "You touch a creature. The target's speed increases by 10 feet until the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st."
 },
 {
  "name": "Mage Armor",
  "level": 1,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a piece of cured leather)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You touch a willing creature who isn't wearing armor, and a protective magical force surrounds it until the spell ends. The target's base AC becomes 13 + its Dexterity modifier. The spell ends if the target dons armor or if you dismiss the spell as an action."
  ]
 },
 {
  "name": "Magic Missile",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range. A dart deals 1d4 + 1 force damage to its target. The darts all strike simultaneously, and you can direct them to hit one creature or several."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the spell creates one more dart for each slot level above 1st.",
  "roll": {
   "damage": [
    {
     "dice": "1d4",
     "type": "force",
     "bonus": 1
    }
   ],
   "multi": "darts",
   "note": "Each dart hits automatically."
  }
 },
 {
  "name": "Protection from Evil and Good",
  "level": 1,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (holy water or powdered silver and iron, which the spell consumes)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Until the spell ends, one willing creature you touch is protected against certain types of creatures: aberrations, celestials, elementals, fey, fiends, and undead.",
   "The protection grants several benefits. Creatures of those types have disadvantage on attack rolls against the target. The target also can't be charmed, frightened, or possessed by them. If the target is already charmed, frightened, or possessed by such a creature, the target has advantage on any new saving throw against the relevant effect."
  ]
 },
 {
  "name": "Purify Food and Drink",
  "level": 1,
  "school": "transmutation",
  "ritual": true,
  "castingTime": "1 action",
  "range": "10 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Paladin"
  ],
  "text": [
   "All nonmagical food and drink within a 5-foot-radius sphere centered on a point of your choice within range is purified and rendered free of poison and disease."
  ]
 },
 {
  "name": "Sanctuary",
  "level": 1,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "30 feet",
  "components": "V, S, M (a small silver mirror)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You ward a creature within range against attack. Until the spell ends, any creature who targets the warded creature with an attack or a harmful spell must first make a Wisdom saving throw. On a failed save, the creature must choose a new target or lose the attack or spell. This spell doesn't protect the warded creature from area effects, such as the explosion of a fireball.",
   "If the warded creature makes an attack or casts a spell that affects an enemy creature, this spell ends."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Shield",
  "level": 1,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 reaction, which you take when you are hit by an attack or targeted by the magic missile spell",
  "range": "Self",
  "components": "V, S",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from magic missile."
  ]
 },
 {
  "name": "Shield of Faith",
  "level": 1,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "60 feet",
  "components": "V, S, M (a small parchment with a bit of holy text written on it)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "A shimmering field appears and surrounds a creature of your choice within range, granting it a +2 bonus to AC for the duration."
  ]
 },
 {
  "name": "Silent Image",
  "level": 1,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a bit of fleece)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create the image of an object, a creature, or some other visible phenomenon that is no larger than a 15-foot cube. The image appears at a spot within range and lasts for the duration. The image is purely visual; it isn't accompanied by sound, smell, or other sensory effects.",
   "You can use your action to cause the image to move to any spot within range. As the image changes location, you can alter its appearance so that its movements appear natural for the image. For example, if you create an image of a creature and move it, you can alter the image so that it appears to be walking.",
   "Physical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your spell save DC. If a creature discerns the illusion for what it is, the creature can see through the image."
  ]
 },
 {
  "name": "Sleep",
  "level": 1,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (a pinch of fine sand, rose petals, or a cricket)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell sends creatures into a magical slumber. Roll 5d8; the total is how many hit points of creatures this spell can affect. Creatures within 20 feet of a point you choose within range are affected in ascending order of their current hit points (ignoring unconscious creatures).",
   "Starting with the creature that has the lowest current hit points, each creature affected by this spell falls unconscious until the spell ends, the sleeper takes damage, or someone uses an action to shake or slap the sleeper awake. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.",
   "Undead and creatures immune to being charmed aren't affected by this spell."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, roll an additional 2d8 for each slot level above 1st.",
  "roll": {
   "pool": {
    "dice": "5d8",
    "label": "hit points of creatures that fall asleep"
   },
   "upcast": "2d8"
  }
 },
 {
  "name": "Speak with Animals",
  "level": 1,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "You gain the ability to comprehend and verbally communicate with beasts for the duration. The knowledge and awareness of many beasts is limited by their intelligence, but at minimum, beasts can give you information about nearby locations and monsters, including whatever they can perceive or have perceived within the past day. You might be able to persuade a beast to perform a small favor for you, at the GM's discretion."
  ]
 },
 {
  "name": "Thunderwave",
  "level": 1,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (15-foot cube)",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a Constitution saving throw. On a failed save, a creature takes 2d8 thunder damage and is pushed 10 feet away from you. On a successful save, the creature takes half as much damage and isn't pushed.",
   "In addition, unsecured objects that are completely within the area of effect are automatically pushed 10 feet away from you by the spell's effect, and the spell emits a thunderous boom audible out to 300 feet."
  ],
  "higher": "When you cast this spell using a spell slot of 2nd level or higher, the damage increases by 1d8 for each slot level above 1st.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "2d8",
     "type": "thunder"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Unseen Servant",
  "level": 1,
  "school": "conjuration",
  "ritual": true,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a piece of string and a bit of wood)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "This spell creates an invisible, mindless, shapeless force that performs simple tasks at your command until the spell ends. The servant springs into existence in an unoccupied space on the ground within range. It has AC 10, 1 hit point, and a Strength of 2, and it can't attack. If it drops to 0 hit points, the spell ends.",
   "Once on each of your turns as a bonus action, you can mentally command the servant to move up to 15 feet and interact with an object. The servant can perform simple tasks that a human servant could do, such as fetching things, cleaning, mending, folding clothes, lighting fires, serving food, and pouring wine. Once you give the command, the servant performs the task to the best of its ability until it completes the task, then waits for your next command.",
   "If you command the servant to perform a task that would move it more than 60 feet away from you, the spell ends."
  ]
 },
 {
  "name": "Acid Arrow",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (powdered rhubarb leaf and an adder's stomach)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "A shimmering green arrow streaks toward a target within range and bursts in a spray of acid. Make a ranged spell attack against the target. On a hit, the target takes 4d4 acid damage immediately and 2d4 acid damage at the end of its next turn. On a miss, the arrow splashes the target with acid for half as much of the initial damage and no damage at the end of its next turn."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage (both initial and later) increases by 1d4 for each slot level above 2nd.",
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "4d4",
     "type": "acid"
    }
   ],
   "upcast": "1d4",
   "note": "On a hit, 2d4 more acid damage at the end of its next turn (that also gets +1d4 per slot level above 2nd). On a miss, half the first damage only."
  }
 },
 {
  "name": "Aid",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a tiny strip of white cloth)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "Your spell bolsters your allies with toughness and resolve. Choose up to three creatures within range. Each target's hit point maximum and current hit points increase by 5 for the duration."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, a target's hit points increase by an additional 5 for each slot level above 2nd."
 },
 {
  "name": "Alter Self",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You assume a different form. When you cast the spell, choose one of the following options, the effects of which last for the duration of the spell. While the spell lasts, you can end one option as an action to gain the benefits of a different one.",
   "Aquatic Adaptation. You adapt your body to an aquatic environment, sprouting gills and growing webbing between your fingers. You can breathe underwater and gain a swimming speed equal to your walking speed.",
   "Change Appearance. You transform your appearance. You decide what you look like, including your height, weight, facial features, sound of your voice, hair length, coloration, and distinguishing characteristics, if any. You can make yourself appear as a member of another race, though none of your statistics change. You also can't appear as a creature of a different size than you, and your basic shape stays the same; if you're bipedal, you can't use this spell to become quadrupedal, for instance. At any",
   "time for the duration of the spell, you can use your action to change your appearance in this way again.",
   "Natural Weapons. You grow claws, fangs, spines, horns, or a different natural weapon of your choice. Your unarmed strikes deal 1d6 bludgeoning, piercing, or slashing damage, as appropriate to the natural weapon you chose, and you are proficient with your unarmed strikes. Finally, the natural weapon is magic and you have a +1 bonus to the attack and damage rolls you make using it."
  ]
 },
 {
  "name": "Animal Messenger",
  "level": 2,
  "school": "enchantment",
  "ritual": true,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a morsel of food)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "By means of this spell, you use an animal to deliver a message. Choose a Tiny beast you can see within range, such as a squirrel, a blue jay, or a bat. You specify a location, which you must have visited, and a recipient who matches a general description, such as \"a man or woman dressed in the uniform of the town guard\" or \"a red-haired dwarf wearing a pointed hat.\" You also speak a message of up to twenty-five words. The target beast travels for the duration of the spell toward the specified location, covering about 50 miles per 24 hours for a flying messenger, or 25 miles for other animals.",
   "When the messenger arrives, it delivers your message to the creature that you described, replicating the sound of your voice. The messenger speaks only to a creature matching the description you gave. If the messenger doesn't reach its destination before the spell ends, the message is lost, and the beast makes its way back to where you cast this spell."
  ],
  "higher": "If you cast this spell using a spell slot of 3nd level or higher, the duration of the spell increases by 48 hours for each slot level above 2nd."
 },
 {
  "name": "Arcane Lock",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (gold dust worth at least 25 gp, which the spell consumes)",
  "duration": "Until dispelled",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You touch a closed door, window, gate, chest, or other entryway, and it becomes locked for the duration. You and the creatures you designate when you cast this spell can open the object normally. You can also set a password that, when spoken within 5 feet of the object, suppresses this spell for 1 minute. Otherwise, it is impassable until it is broken or the spell is dispelled or suppressed. Casting knock on the object suppresses arcane lock for 10 minutes.",
   "While affected by this spell, the object is more difficult to break or force open; the DC to break it or pick any locks on it increases by 10."
  ]
 },
 {
  "name": "Arcanist's Magic Aura",
  "level": 2,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a small square of silk)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You place an illusion on a creature or an object you touch so that divination spells reveal false information about it. The target can be a willing creature or an object that isn't being carried or worn by another creature.",
   "When you cast the spell, choose one or both of the following effects. The effect lasts for the duration. If you cast this spell on the same creature or object every day for 30 days, placing the same effect on it each time, the illusion lasts until it is dispelled.",
   "False Aura. You change the way the target appears to spells and magical effects, such as detect magic, that detect magical auras. You can make a nonmagical object appear magical, a magical object appear nonmagical, or change the object's magical aura so that it appears to belong to a specific school of magic that you choose. When you use this effect on an object, you can make the false magic apparent to any creature that handles the item.",
   "Mask. You change the way the target appears to spells and magical effects that detect creature types, such as a paladin's Divine Sense or the trigger of a symbol spell. You choose a creature type and other spells and magical effects treat the target as if it were a creature of that type or of that alignment."
  ]
 },
 {
  "name": "Augury",
  "level": 2,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Self",
  "components": "V, S, M (specially marked sticks, bones, or similar tokens worth at least 25 gp)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "By casting gem-inlaid sticks, rolling dragon bones, laying out ornate cards, or employing some other divining tool, you receive an omen from an otherworldly entity about the results of a specific course of action that you plan to take within the next 30 minutes. The GM chooses from the following possible omens: • Weal, for good results • Woe, for bad results • Weal and woe, for both good and bad results • Nothing, for results that aren't especially good or bad The spell doesn't take into account any possible circumstances that might change the outcome, such as the casting of additional spells or the loss or gain of a companion.",
   "If you cast the spell two or more times before completing your next long rest, there is a cumulative 25 percent chance for each casting after the first that you get a random reading. The GM makes this roll in secret."
  ]
 },
 {
  "name": "Barkskin",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a handful of oak bark)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "You touch a willing creature. Until the spell ends, the target's skin has a rough, bark-like appearance, and the target's AC can't be less than 16, regardless of what kind of armor it is wearing."
  ]
 },
 {
  "name": "Blindness/Deafness",
  "level": 2,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You can blind or deafen a foe. Choose one creature that you can see within range to make a Constitution saving throw. If it fails, the target is either blinded or deafened (your choice) for the duration. At the end of each of its turns, the target can make a Constitution saving throw. On a success, the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd.",
  "roll": {
   "save": "con"
  }
 },
 {
  "name": "Blur",
  "level": 2,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Your body becomes blurred, shifting and wavering to all who can see you. For the duration, any creature has disadvantage on attack rolls against you. An attacker is immune to this effect if it doesn't rely on sight, as with blindsight, or can see through illusions, as with truesight."
  ]
 },
 {
  "name": "Branding Smite",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Self",
  "components": "V",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Paladin"
  ],
  "text": [
   "The next time you hit a creature with a weapon attack before this spell ends, the weapon gleams with astral radiance as you strike. The attack deals an extra 2d6 radiant damage to the target, which becomes visible if it's invisible, and the target sheds dim light in a 5-foot radius and can't become invisible until the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the extra damage increases by 1d6 for each slot level above 2nd.",
  "roll": {
   "damage": [
    {
     "dice": "2d6",
     "type": "radiant"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Calm Emotions",
  "level": 2,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric"
  ],
  "text": [
   "You attempt to suppress strong emotions in a group of people. Each humanoid in a 20-foot-radius sphere centered on a point you choose within range must make a Charisma saving throw; a creature can choose to fail this saving throw if it wishes. If a creature fails its saving throw, choose one of the following two effects.",
   "You can suppress any effect causing a target to be charmed or frightened. When this spell ends, any suppressed effect resumes, provided that its duration has not expired in the meantime.",
   "Alternatively, you can make a target indifferent about creatures of your choice that it is hostile toward. This indifference ends if the target is attacked or harmed by a spell or if it witnesses any",
   "of its friends being harmed. When the spell ends, the creature becomes hostile again, unless the GM rules otherwise."
  ],
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Continual Flame",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (ruby dust worth 50 gp, which the spell consumes)",
  "duration": "Until dispelled",
  "concentration": false,
  "classes": [
   "Cleric",
   "Wizard"
  ],
  "text": [
   "A flame, equivalent in brightness to a torch, springs forth from an object that you touch. The effect looks like a regular flame, but it creates no heat and doesn't use oxygen. A continual flame can be covered or hidden but not smothered or quenched."
  ]
 },
 {
  "name": "Darkness",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, M (bat fur and a drop of pitch or piece of coal)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Magical darkness spreads from a point you choose within range to fill a 15-foot-radius sphere for the duration. The darkness spreads around corners. A creature with darkvision can't see through this darkness, and nonmagical light can't illuminate it.",
   "If the point you choose is on an object you are holding or one that isn't being worn or carried, the darkness emanates from the object and moves with it. Completely covering the source of the darkness with an opaque object, such as a bowl or a helm, blocks the darkness.",
   "If any of this spell's area overlaps with an area of light created by a spell of 2nd level or lower, the spell that created the light is dispelled."
  ]
 },
 {
  "name": "Darkvision",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (either a pinch of dried carrot or an agate)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You touch a willing creature to grant it the ability to see in the dark. For the duration, that creature has darkvision out to a range of 60 feet."
  ]
 },
 {
  "name": "Detect Thoughts",
  "level": 2,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a copper piece)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "For the duration, you can read the thoughts of certain creatures. When you cast the spell and as your action on each turn until the spell ends, you can focus your mind on any one creature that you can see within 30 feet of you. If the creature you choose has an Intelligence of 3 or lower or doesn't speak any language, the creature is unaffected.",
   "You initially learn the surface thoughts of the creature-what is most on its mind in that moment. As an action, you can either shift your attention to another creature's thoughts or attempt to probe deeper into the same creature's mind. If you probe deeper, the target must make a Wisdom saving throw. If it fails, you gain insight into its reasoning (if any), its emotional state, and something that looms large in its mind (such as something it worries over, loves, or hates). If it succeeds, the spell ends. Either way, the target knows that you are probing into its mind, and unless you shift your attention to another creature's thoughts, the creature can use its action on its turn to make an Intelligence check contested by your Intelligence check; if it succeeds, the spell ends.",
   "Questions verbally directed at the target creature naturally shape the course of its thoughts, so this spell is particularly effective as part of an interrogation.",
   "You can also use this spell to detect the presence of thinking creatures you can't see. When you cast the spell or as your action during the duration, you can search for thoughts within 30 feet of you. The spell can penetrate barriers, but 2 feet of rock, 2 inches of any metal other than lead, or a thin sheet of lead blocks you. You can't detect a creature with an Intelligence of 3 or lower or one that doesn't speak any language.",
   "Once you detect the presence of a creature in this way, you can read its thoughts for the rest of the duration as described above, even if you can't see it, but it must still be within range."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Enhance Ability",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (fur or a feather from a beast)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Sorcerer"
  ],
  "text": [
   ". You touch a creature and bestow upon it a magical enhancement. Choose one of the following effects; the target gains that effect until the spell ends.",
   "Bear's Endurance. The target has advantage on Constitution checks. It also gains 2d6 temporary hit points, which are lost when the spell ends.",
   "Bull's Strength. The target has advantage on Strength checks, and his or her carrying capacity doubles.",
   "Cat's Grace. The target has advantage on Dexterity checks. It also doesn't take damage from falling 20 feet or less if it isn't incapacitated.",
   "Eagle's Splendor. The target has advantage on Charisma checks.",
   "Fox's Cunning. The target has advantage on Intelligence checks.",
   "Owl's Wisdom. The target has advantage on Wisdom checks."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd.",
  "roll": {
   "note": "Bear's Endurance also gives 2d6 temporary hit points."
  }
 },
 {
  "name": "Enlarge/Reduce",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a pinch of powdered iron)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You cause a creature or an object you can see within range to grow larger or smaller for the duration. Choose either a creature or an object that is neither worn nor carried. If the target is unwilling, it can make a Constitution saving throw. On a success, the spell has no effect.",
   "If the target is a creature, everything it is wearing and carrying changes size with it. Any item dropped by an affected creature returns to normal size at once.",
   "Enlarge. The target's size doubles in all dimensions, and its weight is multiplied by eight. This growth increases its size by one category— from Medium to Large, for example. If there isn't enough room for the target to double its size, the creature or object attains the maximum possible size in the space available. Until the spell ends, the target also has advantage on Strength checks and Strength saving throws. The target's weapons also grow to match its new size. While these weapons are enlarged, the target's attacks with them deal 1d4 extra damage.",
   "Reduce. The target's size is halved in all dimensions, and its weight is reduced to one-eighth of normal. This reduction decreases its size by one category-from Medium to Small, for example. Until the spell ends, the target also has disadvantage on Strength checks and Strength saving throws. The target's weapons also shrink to match its new size. While these weapons are reduced, the target's attacks with them deal 1d4 less damage (this can't reduce the damage below 1)."
  ],
  "roll": {
   "save": "con"
  }
 },
 {
  "name": "Enthrall",
  "level": 2,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Bard",
   "Warlock"
  ],
  "text": [
   "You weave a distracting string of words, causing creatures of your choice that you can see within range and that can hear you to make a Wisdom saving throw. Any creature that can't be charmed succeeds on this saving throw automatically, and if you or your companions are fighting a creature, it has advantage on the save. On a failed save, the target has disadvantage on Wisdom (Perception) checks made to perceive any creature other than you until the spell ends or until the target can no longer hear you. The spell ends if you are incapacitated or can no longer speak."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Find Steed",
  "level": 2,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Paladin"
  ],
  "text": [
   "You summon a spirit that assumes the form of an unusually intelligent, strong, and loyal steed, creating a long-lasting bond with it. Appearing in an unoccupied space within range, the steed takes on a form that you choose: a warhorse, a pony, a camel, an elk, or a mastiff. (Your GM might allow other animals to be summoned as steeds.) The steed has the statistics of the chosen form, though it is a celestial, fey, or fiend (your choice) instead of its normal type. Additionally, if your steed has an Intelligence of 5 or less, its Intelligence becomes 6, and it gains the ability to understand one language of your choice that you speak.",
   "Your steed serves you as a mount, both in combat and out, and you have an instinctive bond with it that allows you to fight as a seamless unit. While mounted on your steed, you can make any spell you cast that targets only you also target your steed.",
   "When the steed drops to 0 hit points, it disappears, leaving behind no physical form. You can also dismiss your steed at any time as an action, causing it to disappear. In either case, casting this spell again summons the same steed, restored to its hit point maximum.",
   "While your steed is within 1 mile of you, you can communicate with it telepathically.",
   "You can't have more than one steed bonded by this spell at a time. As an action, you can release the steed from its bond at any time, causing it to disappear."
  ]
 },
 {
  "name": "Find Traps",
  "level": 2,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Ranger"
  ],
  "text": [
   "You sense the presence of any trap within range that is within line of sight. A trap, for the purpose of this spell, includes anything that would inflict a sudden or unexpected effect you consider harmful or undesirable, which was specifically intended as such by its creator. Thus, the spell would sense an area affected by the alarm spell, a glyph of warding, or a mechanical pit trap, but it would not reveal a natural weakness in the floor, an unstable ceiling, or a hidden sinkhole.",
   "This spell merely reveals that a trap is present. You don't learn the location of each trap, but you do learn the general nature of the danger posed by a trap you sense."
  ]
 },
 {
  "name": "Flame Blade",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Self",
  "components": "V, S, M (leaf of sumac)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "You evoke a fiery blade in your free hand. The blade is similar in size and shape to a scimitar, and it lasts for the duration. If you let go of the blade, it disappears, but you can evoke the blade again as a bonus action.",
   "You can use your action to make a melee spell attack with the fiery blade. On a hit, the target takes 3d6 fire damage.",
   "The flaming blade sheds bright light in a 10-foot radius and dim light for an additional 10 feet."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for every two slot levels above 2nd.",
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "3d6",
     "type": "fire"
    }
   ],
   "upcast": "1d6",
   "upcastEvery": 2
  }
 },
 {
  "name": "Flaming Sphere",
  "level": 2,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a bit of tallow, a pinch of brimstone, and a dusting of powdered iron)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Wizard"
  ],
  "text": [
   "A 5-foot-diameter sphere of fire appears in an unoccupied space of your choice within range and lasts for the duration. Any creature that ends its turn within 5 feet of the sphere must make a Dexterity saving throw. The creature takes 2d6 fire damage on a failed save, or half as much damage on a successful one.",
   "As a bonus action, you can move the sphere up to 30 feet. If you ram the sphere into a creature, that creature must make the saving throw against the sphere's damage, and the sphere stops moving this turn.",
   "When you move the sphere, you can direct it over barriers up to 5 feet tall and jump it across pits up to 10 feet wide. The sphere ignites flammable objects not being worn or carried, and it sheds bright light in a 20-foot radius and dim light for an additional 20 feet."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d6 for each slot level above 2nd.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "2d6",
     "type": "fire"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Gentle Repose",
  "level": 2,
  "school": "necromancy",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a pinch of salt and one copper piece placed on each of the corpse's eyes, which must remain there for the duration)",
  "duration": "10 days",
  "concentration": false,
  "classes": [
   "Cleric",
   "Wizard"
  ],
  "text": [
   "You touch a corpse or other remains. For the duration, the target is protected from decay and can't become undead.",
   "The spell also effectively extends the time limit on raising the target from the dead, since days spent under the influence of this spell don't count against the time limit of spells such as raise dead."
  ]
 },
 {
  "name": "Gust of Wind",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (60-foot line)",
  "components": "V, S, M (a legume seed)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A line of strong wind 60 feet long and 10 feet wide blasts from you in a direction you choose for the spell's duration. Each creature that starts its turn in the line must succeed on a Strength saving throw or be pushed 15 feet away from you in a direction following the line.",
   "Any creature in the line must spend 2 feet of movement for every 1 foot it moves when moving closer to you.",
   "The gust disperses gas or vapor, and it extinguishes candles, torches, and similar unprotected flames in the area. It causes protected flames, such as those of lanterns, to dance wildly and has a 50 percent chance to extinguish them.",
   "As a bonus action on each of your turns before the spell ends, you can change the direction in which the line blasts from you."
  ],
  "roll": {
   "save": "str"
  }
 },
 {
  "name": "Heat Metal",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a piece of iron and a flame)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Druid"
  ],
  "text": [
   "Choose a manufactured metal object, such as a metal weapon or a suit of heavy or medium metal armor, that you can see within range. You cause the object to glow red-hot. Any creature in physical contact with the object takes 2d8 fire damage when you cast the spell. Until the spell ends, you can use a bonus action on each of your subsequent turns to cause this damage again.",
   "If a creature is holding or wearing the object and takes the damage from it, the creature must succeed on a Constitution saving throw or drop the object if it can. If it doesn't drop the object, it has disadvantage on attack rolls and ability checks until the start of your next turn."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "2d8",
     "type": "fire"
    }
   ],
   "upcast": "1d8",
   "note": "The damage needs no attack or save; the Constitution save is to keep holding the object."
  }
 },
 {
  "name": "Hold Person",
  "level": 2,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a small, straight piece of iron)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Choose a humanoid that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the spell ends on the target."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, you can target one additional humanoid for each slot level above 2nd. The humanoids must be within 30 feet of each other when you target them.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Invisibility",
  "level": 2,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (an eyelash encased in gum arabic)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "A creature you touch becomes invisible until the spell ends. Anything the target is wearing or carrying is invisible as long as it is on the target's",
   "person. The spell ends for a target that attacks or casts a spell."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, you can target one additional creature for each slot level above 2nd."
 },
 {
  "name": "Knock",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Choose an object that you can see within range. The object can be a door, a box, a chest, a set of manacles, a padlock, or another object that contains a mundane or magical means that prevents access.",
   "A target that is held shut by a mundane lock or that is stuck or barred becomes unlocked, unstuck, or unbarred. If the object has multiple locks, only one of them is unlocked.",
   "If you choose a target that is held shut with arcane lock, that spell is suppressed for 10 minutes, during which time the target can be opened and shut normally.",
   "When you cast the spell, a loud knock, audible from as far away as 300 feet, emanates from the target object."
  ]
 },
 {
  "name": "Lesser Restoration",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger"
  ],
  "text": [
   "You touch a creature and can end either one disease or one condition afflicting it. The condition can be blinded, deafened, paralyzed, or poisoned."
  ]
 },
 {
  "name": "Levitate",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (either a small leather loop or a piece of golden wire bent into a cup shape with a long shank on one end)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "One creature or object of your choice that you can see within range rises vertically, up to 20 feet, and remains suspended there for the duration. The spell can levitate a target that weighs up to 500 pounds. An unwilling creature that succeeds on a Constitution saving throw is unaffected.",
   "The target can move only by pushing or pulling against a fixed object or surface within reach (such as a wall or a ceiling), which allows it to move as if it were climbing. You can change the target's altitude by up to 20 feet in either direction on your turn. If you are the target, you can move up or down as part of your move. Otherwise, you can use your action to move the target, which must remain within the spell's range.",
   "When the spell ends, the target floats gently to the ground if it is still aloft."
  ],
  "roll": {
   "save": "con"
  }
 },
 {
  "name": "Locate Animals or Plants",
  "level": 2,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a bit of fur from a bloodhound)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "Describe or name a specific kind of beast or plant. Concentrating on the voice of nature in your surroundings, you learn the direction and distance to the closest creature or plant of that kind within 5 miles, if any are present."
  ]
 },
 {
  "name": "Locate Object",
  "level": 2,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a forked twig)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger",
   "Wizard"
  ],
  "text": [
   "Describe or name an object that is familiar to you. You sense the direction to the object's location, as long as that object is within 1,000 feet of you. If the object is in motion, you know the direction of its movement.",
   "The spell can locate a specific object known to you, as long as you have seen it up close-within 30 feet-at least once. Alternatively, the spell can locate the nearest object of a particular kind, such as a certain kind of apparel, jewelry, furniture, tool, or weapon.",
   "This spell can't locate an object if any thickness of lead, even a thin sheet, blocks a direct path between you and the object."
  ]
 },
 {
  "name": "Magic Mouth",
  "level": 2,
  "school": "illusion",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "30 feet",
  "components": "V, S, M (a small bit of honeycomb and jade dust worth at least 10 gp, which the spell consumes)",
  "duration": "Until dispelled",
  "concentration": false,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "You implant a message within an object in range, a message that is uttered when a trigger condition is met. Choose an object that you can see and that isn't being worn or carried by another creature. Then speak the message, which must be 25 words or less, though it can be delivered over as long as 10 minutes. Finally, determine the circumstance that will trigger the spell to deliver your message.",
   "When that circumstance occurs, a magical mouth appears on the object and recites the message in your voice and at the same volume you spoke. If the object you chose has a mouth or something that looks like a mouth (for example, the mouth of a statue), the magical mouth appears there so that the words appear to come from the object's mouth. When you cast this spell, you can have the spell end after it delivers its message, or it can remain and repeat its message whenever the trigger occurs.",
   "The triggering circumstance can be as general or as detailed as you like, though it must be based on visual or audible conditions that occur within 30 feet of the object. For example, you could instruct the mouth to speak when any creature moves within 30 feet of the object or when a silver bell rings within 30 feet of it."
  ]
 },
 {
  "name": "Magic Weapon",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Paladin",
   "Wizard"
  ],
  "text": [
   "You touch a nonmagical weapon. Until the spell ends, that weapon becomes a magic weapon with a +1 bonus to attack rolls and damage rolls."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the bonus increases to +2. When you use a spell slot of 6th level or higher, the bonus increases to +3."
 },
 {
  "name": "Mirror Image",
  "level": 2,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Three illusory duplicates of yourself appear in your space. Until the spell ends, the duplicates move with you and mimic your actions, shifting position so it's impossible to track which image is real. You can use your action to dismiss the illusory duplicates.",
   "Each time a creature targets you with an attack during the spell's duration, roll a d20 to determine whether the attack instead targets one of your duplicates.",
   "If you have three duplicates, you must roll a 6 or higher to change the attack's target to a duplicate. With two duplicates, you must roll an 8 or higher. With one duplicate, you must roll an 11 or higher.",
   "A duplicate's AC equals 10 + your Dexterity modifier. If an attack hits a duplicate, the duplicate is destroyed. A duplicate can be destroyed only by an attack that hits it. It ignores all other damage and effects. The spell ends when all three duplicates are destroyed.",
   "A creature is unaffected by this spell if it can't see, if it relies on senses other than sight, such as blindsight, or if it can perceive illusions as false, as with truesight."
  ]
 },
 {
  "name": "Misty Step",
  "level": 2,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "Self",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space that you can see."
  ]
 },
 {
  "name": "Moonbeam",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (several seeds of any moonseed plant and a piece of opalescent feldspar)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "A silvery beam of pale light shines down in a 5-foot— radius, 40-foot-high cylinder centered on a point within range. Until the spell ends, dim light fills the cylinder.",
   "When a creature enters the spell's area for the first time on a turn or starts its turn there, it is engulfed in ghostly flames that cause searing pain, and it must make a Constitution saving throw. It takes 2d10 radiant damage on a failed save, or half as much damage on a successful one.",
   "A shapechanger makes its saving throw with disadvantage. If it fails, it also instantly reverts to its original form and can't assume a different form until it leaves the spell's light.",
   "On each of your turns after you cast this spell, you can use an action to move the beam 60 feet in any direction."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d10 for each slot level above 2nd.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "2d10",
     "type": "radiant"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Pass without Trace",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (ashes from a burned leaf of mistletoe and a sprig of spruce)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "A veil of shadows and silence radiates from you, masking you and your companions from detection. For the duration, each creature you choose within 30 feet of you (including you) has a +10 bonus to Dexterity (Stealth) checks and can't be tracked except by magical means. A creature that receives this bonus leaves behind no tracks or other traces of its passage."
  ]
 },
 {
  "name": "Prayer of Healing",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "30 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "Up to six creatures of your choice that you can see within range each regain hit points equal to 2d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the healing increases by 1d8 for each slot level above 2nd.",
  "roll": {
   "heal": {
    "dice": "2d8",
    "addMod": true
   },
   "upcast": "1d8"
  }
 },
 {
  "name": "Protection from Poison",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger"
  ],
  "text": [
   "You touch a creature. If it is poisoned, you neutralize the poison. If more than one poison afflicts the target, you neutralize one poison that you know is present, or you neutralize one at random.",
   "For the duration, the target has advantage on saving throws against being poisoned, and it has resistance to poison damage."
  ]
 },
 {
  "name": "Ray of Enfeeblement",
  "level": 2,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Warlock",
   "Wizard"
  ],
  "text": [
   "A black beam of enervating energy springs from your finger toward a creature within range. Make a ranged spell attack against the target. On a hit, the target deals only half damage with weapon attacks that use Strength until the spell ends.",
   "At the end of each of the target's turns, it can make a Constitution saving throw against the spell. On a success, the spell ends."
  ],
  "roll": {
   "attack": "ranged",
   "save": "con"
  }
 },
 {
  "name": "Rope Trick",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (powdered corn extract and a twisted loop of parchment)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You touch a length of rope that is up to 60 feet long. One end of the rope then rises into the air until the whole rope hangs perpendicular to the ground. At the upper end of the rope, an invisible entrance opens to an extradimensional space that lasts until the spell ends.",
   "The extradimensional space can be reached by climbing to the top of the rope. The space can hold as many as eight Medium or smaller creatures. The rope can be pulled into the space, making the rope disappear from view outside the space.",
   "Attacks and spells can't cross through the entrance into or out of the extradimensional space, but those inside can see out of it as if through a 3-foot-by-5— foot window centered on the rope.",
   "Anything inside the extradimensional space drops out when the spell ends."
  ]
 },
 {
  "name": "Scorching Ray",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create three rays of fire and hurl them at targets within range. You can hurl them at one target or several.",
   "Make a ranged spell attack for each ray. On a hit, the target takes 2d6 fire damage."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, you create one additional ray for each slot level above 2nd.",
  "roll": {
   "attack": "ranged",
   "damage": [
    {
     "dice": "2d6",
     "type": "fire"
    }
   ],
   "multi": "rays"
  }
 },
 {
  "name": "See Invisibility",
  "level": 2,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a pinch of talc and a small sprinkling of powdered silver)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "For the duration, you see invisible creatures and objects as if they were visible, and you can see into the Ethereal Plane. Ethereal creatures and objects appear ghostly and translucent."
  ]
 },
 {
  "name": "Shatter",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a chip of mica)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "A sudden loud ringing noise, painfully intense, erupts from a point of your choice within range. Each creature in a 10-foot-radius sphere centered on that point must make a Constitution saving throw. A creature takes 3d8 thunder damage on a failed save, or half as much damage on a successful one. A creature made of inorganic material such as stone,",
   "crystal, or metal has disadvantage on this saving throw.",
   "A nonmagical object that isn't being worn or carried also takes the damage if it's in the spell's area."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d8 for each slot level above 2nd.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "3d8",
     "type": "thunder"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Silence",
  "level": 2,
  "school": "illusion",
  "ritual": true,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Ranger"
  ],
  "text": [
   "For the duration, no sound can be created within or pass through a 20-foot-radius sphere centered on a point you choose within range. Any creature or object entirely inside the sphere is immune to thunder damage, and creatures are deafened while entirely inside it. Casting a spell that includes a verbal component is impossible there."
  ]
 },
 {
  "name": "Spider Climb",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a drop of bitumen and a spider)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Until the spell ends, one willing creature you touch gains the ability to move up, down, and across vertical surfaces and upside down along ceilings, while leaving its hands free. The target also gains a climbing speed equal to its walking speed."
  ]
 },
 {
  "name": "Spike Growth",
  "level": 2,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "150 feet",
  "components": "V, S, M (seven sharp thorns or seven small twigs, each sharpened to a point)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "The ground in a 20-foot radius centered on a point within range twists and sprouts hard spikes and thorns. The area becomes difficult terrain for the duration. When a creature moves into or within the area, it takes 2d4 piercing damage for every 5 feet it travels.",
   "The transformation of the ground is camouflaged to look natural. Any creature that can't see the area at the time the spell is cast must make a Wisdom (Perception) check against your spell save DC to recognize the terrain as hazardous before entering it."
  ],
  "roll": {
   "damage": [
    {
     "dice": "2d4",
     "type": "piercing"
    }
   ]
  }
 },
 {
  "name": "Spiritual Weapon",
  "level": 2,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You create a floating, spectral weapon within range that lasts for the duration or until you cast this spell again. When you cast the spell, you can make a melee spell attack against a creature within 5 feet of the weapon. On a hit, the target takes force damage equal to 1d8 + your spellcasting ability modifier.",
   "As a bonus action on your turn, you can move the weapon up to 20 feet and repeat the attack against a creature within 5 feet of it.",
   "The weapon can take whatever form you choose. Clerics of deities who are associated with a particular weapon (as St. Cuthbert is known for his mace and Thor for his hammer) make this spell's effect resemble that weapon."
  ],
  "higher": "When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d8 for every two slot levels above 2nd.",
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "1d8",
     "type": "force",
     "addMod": true
    }
   ],
   "upcast": "1d8",
   "upcastEvery": 2
  }
 },
 {
  "name": "Suggestion",
  "level": 2,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, M (a snake's tongue and either a bit of honeycomb or a drop of sweet oil)",
  "duration": "Concentration, up to 8 hours",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You suggest a course of activity (limited to a sentence or two) and magically influence a creature you can see within range that can hear and understand you. Creatures that can't be charmed are immune to this effect. The suggestion must be worded in such a manner as to make the course of action sound reasonable. Asking the creature to stab itself, throw itself onto a spear, immolate itself, or do some other obviously harmful act ends the spell.",
   "The target must make a Wisdom saving throw. On a failed save, it pursues the course of action you described to the best of its ability. The suggested course of action can continue for the entire duration. If the suggested activity can be completed in a shorter time, the spell ends when the subject finishes what it was asked to do.",
   "You can also specify conditions that will trigger a special activity during the duration. For example, you might suggest that a knight give her warhorse to the first beggar she meets. If the condition isn't met before the spell expires, the activity isn't performed.",
   "If you or any of your companions damage the target, the spell ends."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Warding Bond",
  "level": 2,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a pair of platinum rings worth at least 50 gp each, which you and the target must wear for the duration)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "This spell wards a willing creature you touch and creates a mystic connection between you and the target until the spell ends. While the target is within 60 feet of you, it gains a +1 bonus to AC and saving throws, and it has resistance to all damage. Also, each time it takes damage, you take the same amount of damage.",
   "The spell ends if you drop to 0 hit points or if you and the target become separated by more than 60 feet. It also ends if the spell is cast again on either of the connected creatures. You can also dismiss the spell as an action."
  ]
 },
 {
  "name": "Web",
  "level": 2,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a bit of spiderweb)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You conjure a mass of thick, sticky webbing at a point of your choice within range. The webs fill a 20— foot cube from that point for the duration. The webs are difficult terrain and lightly obscure their area.",
   "If the webs aren't anchored between two solid masses (such as walls or trees) or layered across a floor, wall, or ceiling, the conjured web collapses on itself, and the spell ends at the start of your next turn. Webs layered over a flat surface have a depth of 5 feet.",
   "Each creature that starts its turn in the webs or that enters them during its turn must make a Dexterity saving throw. On a failed save, the creature is restrained as long as it remains in the webs or until it breaks free.",
   "A creature restrained by the webs can use its action to make a Strength check against your spell save DC. If it succeeds, it is no longer restrained.",
   "The webs are flammable. Any 5-foot cube of webs exposed to fire burns away in 1 round, dealing 2d4 fire damage to any creature that starts its turn in the fire."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Zone of Truth",
  "level": 2,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You create a magical zone that guards against deception in a 15-foot-radius sphere centered on a point of your choice within range. Until the spell ends, a creature that enters the spell's area for the first time on a turn or starts its turn there must make a Charisma saving throw. On a failed save, a creature can't speak a deliberate lie while in the radius. You know whether each creature succeeds or fails on its saving throw.",
   "An affected creature is aware of the spell and can thus avoid answering questions to which it would normally respond with a lie. Such a creature can be evasive in its answers as long as it remains within the boundaries of the truth."
  ],
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Animate Dead",
  "level": 3,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "10 feet",
  "components": "V, S, M (a drop of blood, a piece of flesh, and a pinch of bone dust)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Wizard"
  ],
  "text": [
   "This spell creates an undead servant. Choose a pile of bones or a corpse of a Medium or Small humanoid within range. Your spell imbues the target with a foul mimicry of life, raising it as an undead creature. The target becomes a skeleton if you chose bones or",
   "a zombie if you chose a corpse (the GM has the creature's game statistics).",
   "On each of your turns, you can use a bonus action to mentally command any creature you made with this spell if the creature is within 60 feet of you (if you control multiple creatures, you can command any or all of them at the same time, issuing the same command to each one). You decide what action the creature will take and where it will move during its next turn, or you can issue a general command, such as to guard a particular chamber or corridor. If you issue no commands, the creature only defends itself against hostile creatures. Once given an order, the creature continues to follow it until its task is complete.",
   "The creature is under your control for 24 hours, after which it stops obeying any command you've given it. To maintain control of the creature for another 24 hours, you must cast this spell on the creature again before the current 24-hour period ends. This use of the spell reasserts your control over up to four creatures you have animated with this spell, rather than animating a new one."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, you animate or reassert control over two additional undead creatures for each slot level above 3rd. Each of the creatures must come from a different corpse or pile of bones."
 },
 {
  "name": "Beacon of Hope",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric"
  ],
  "text": [
   "This spell bestows hope and vitality. Choose any number of creatures within range. For the duration, each target has advantage on Wisdom saving throws and death saving throws, and regains the maximum number of hit points possible from any healing."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Bestow Curse",
  "level": 3,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Wizard"
  ],
  "text": [
   "You touch a creature, and that creature must succeed on a Wisdom saving throw or become cursed for the duration of the spell. When you cast this spell, choose the nature of the curse from the following options: • Choose one ability score. While cursed, the target has disadvantage on ability checks and saving throws made with that ability score. • While cursed, the target has disadvantage on attack rolls against you. • While cursed, the target must make a Wisdom saving throw at the start of each of its turns. If it fails, it wastes its action that turn doing nothing. • While the target is cursed, your attacks and spells deal an extra 1d8 necrotic damage to the target. A remove curse spell ends this effect. At the GM's option, you may choose an alternative curse effect, but it should be no more powerful than those described above. The GM has final say on such a curse's effect."
  ],
  "higher": "If you cast this spell using a spell slot of 4th level or higher, the duration is concentration, up to 10 minutes. If you use a spell slot of 5th level or higher, the duration is 8 hours. If you use a spell slot of 7th level or higher, the duration is 24 hours. If you use a 9th level spell slot, the spell lasts until it is dispelled. Using a spell slot of 5th level or higher grants a duration that doesn't require concentration.",
  "roll": {
   "save": "wis",
   "note": "One curse option deals an extra 1d8 necrotic damage whenever your attacks hit the target."
  }
 },
 {
  "name": "Blink",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Roll a d20 at the end of each of your turns for the duration of the spell. On a roll of 11 or higher, you vanish from your current plane of existence and appear in the Ethereal Plane (the spell fails and the casting is wasted if you were already on that plane). At the start of your next turn, and when the spell ends if you are on the Ethereal Plane, you return to an unoccupied space of your choice that you can see within 10 feet of the space you vanished from. If no unoccupied space is available within that range, you appear in the nearest unoccupied space (chosen at random if more than one space is equally near). You can dismiss this spell as an action.",
   "While on the Ethereal Plane, you can see and hear the plane you originated from, which is cast in shades of gray, and you can't see anything there more than 60 feet away. You can only affect and be affected by other creatures on the Ethereal Plane.",
   "Creatures that aren't there can't perceive you or interact with you, unless they have the ability to do so."
  ]
 },
 {
  "name": "Call Lightning",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "A storm cloud appears in the shape of a cylinder that is 10 feet tall with a 60-foot radius, centered on a point you can see 100 feet directly above you. The spell fails if you can't see a point in the air where the storm cloud could appear (for example, if you are in a room that can't accommodate the cloud).",
   "When you cast the spell, choose a point you can see within range. A bolt of lightning flashes down from the cloud to that point. Each creature within 5 feet of that point must make a Dexterity saving throw. A creature takes 3d10 lightning damage on a failed save, or half as much damage on a successful one. On each of your turns until the spell ends, you can use your action to call down lightning in this way again, targeting the same point or a different one.",
   "If you are outdoors in stormy conditions when you cast this spell, the spell gives you control over the existing storm instead of creating a new one. Under such conditions, the spell's damage increases by 1d10."
  ],
  "higher": "When you cast this spell using a spell slot of 4th or higher level, the damage increases by 1d10 for each slot level above 3rd.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "3d10",
     "type": "lightning"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Clairvoyance",
  "level": 3,
  "school": "divination",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "1 mile",
  "components": "V, S, M (a focus worth at least 100 gp, either a jeweled horn for hearing or a glass eye for seeing)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create an invisible sensor within range in a location familiar to you (a place you have visited or seen before) or in an obvious location that is unfamiliar to you (such as behind a door, around a corner, or in a grove of trees). The sensor remains in place for the duration, and it can't be attacked or otherwise interacted with.",
   "When you cast the spell, you choose seeing or hearing. You can use the chosen sense through the sensor as if you were in its space. As your action, you can switch between seeing and hearing.",
   "A creature that can see the sensor (such as a creature benefiting from see invisibility or truesight) sees a luminous, intangible orb about the size of your fist."
  ]
 },
 {
  "name": "Conjure Animals",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "You summon fey spirits that take the form of beasts and appear in unoccupied spaces that you can see within range. Choose one of the following options for what appears: • One beast of challenge rating 2 or lower • Two beasts of challenge rating 1 or lower • Four beasts of challenge rating 1/2 or lower • Eight beasts of challenge rating 1/4 or lower Each beast is also considered fey, and it disappears when it drops to 0 hit points or when the spell ends.",
   "The summoned creatures are friendly to you and your companions. Roll initiative for the summoned creatures as a group, which has its own turns. They obey any verbal commands that you issue to them (no action required by you). If you don't issue any commands to them, they defend themselves from hostile creatures, but otherwise take no actions.",
   "The GM has the creatures' statistics."
  ],
  "higher": "When you cast this spell using certain higher-level spell slots, you choose one of the summoning options above, and more creatures appear: twice as many with a 5th-level slot, three times as many with a 7th-level slot, and four times as many with a 9th-level slot."
 },
 {
  "name": "Counterspell",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 reaction, which you take when you see a creature within 60 feet of you casting a spell",
  "range": "60 feet",
  "components": "S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You attempt to interrupt a creature in the process of casting a spell. If the creature is casting a spell of 3rd level or lower, its spell fails and has no effect. If it is casting a spell of 4th level or higher, make an ability check using your spellcasting ability. The DC equals 10 + the spell's level. On a success, the creature's spell fails and has no effect."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the interrupted spell has no effect if its level is less than or equal to the level of the spell slot you used."
 },
 {
  "name": "Create Food and Water",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You create 45 pounds of food and 30 gallons of water on the ground or in containers within range, enough to sustain up to fifteen humanoids or five steeds for 24 hours. The food is bland but nourishing, and spoils if uneaten after 24 hours. The water is clean and doesn't go bad."
  ]
 },
 {
  "name": "Daylight",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger",
   "Sorcerer"
  ],
  "text": [
   "A 60-foot-radius sphere of light spreads out from a point you choose within range. The sphere is bright light and sheds dim light for an additional 60 feet.",
   "If you chose a point on an object you are holding or one that isn't being worn or carried, the light shines from the object and moves with it. Completely covering the affected object with an opaque object, such as a bowl or a helm, blocks the light.",
   "If any of this spell's area overlaps with an area of darkness created by a spell of 3rd level or lower, the spell that created the darkness is dispelled."
  ]
 },
 {
  "name": "Dispel Magic",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Choose one creature, object, or magical effect within range. Any spell of 3rd level or lower on the target ends. For each spell of 4th level or higher on the target, make an ability check using your spellcasting ability. The DC equals 10 + the spell's level. On a successful check, the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, you automatically end the effects of a spell on the target if the spell's level is equal to or less than the level of the spell slot you used."
 },
 {
  "name": "Fear",
  "level": 3,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (30-foot cone)",
  "components": "V, S, M (a white feather or the heart of a hen)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You project a phantasmal image of a creature's worst fears. Each creature in a 30-foot cone must succeed on a Wisdom saving throw or drop whatever it is holding and become frightened for the duration.",
   "While frightened by this spell, a creature must take the Dash action and move away from you by the safest available route on each of its turns, unless there is nowhere to move. If the creature ends its turn in a location where it doesn't have line of sight to you, the creature can make a Wisdom saving throw. On a successful save, the spell ends for that creature."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Fireball",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "150 feet",
  "components": "V, S, M (a tiny ball of bat guano and sulfur)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into an explosion of flame. Each creature in a 20-foot-radius sphere centered on that point must make a Dexterity saving throw. A target takes 8d6 fire damage on a failed save, or half as much damage on a successful one.",
   "The fire spreads around corners. It ignites flammable objects in the area that aren't being worn or carried."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "8d6",
     "type": "fire"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Fly",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a wing feather from any bird)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You touch a willing creature. The target gains a flying speed of 60 feet for the duration. When the spell ends, the target falls if it is still aloft, unless it can stop the fall."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, you can target one additional creature for each slot level above 3rd."
 },
 {
  "name": "Gaseous Form",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a bit of gauze and a wisp of smoke)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You transform a willing creature you touch, along with everything it's wearing and carrying, into a misty cloud for the duration. The spell ends if the creature drops to 0 hit points. An incorporeal creature isn't affected.",
   "While in this form, the target's only method of movement is a flying speed of 10 feet. The target can enter and occupy the space of another creature. The target has resistance to nonmagical damage, and it has advantage on Strength, Dexterity, and Constitution saving throws. The target can pass through small holes, narrow openings, and even mere cracks, though it treats liquids as though they were solid surfaces. The target can't fall and remains hovering in the air even when stunned or otherwise incapacitated.",
   "While in the form of a misty cloud, the target can't talk or manipulate objects, and any objects it was carrying or holding can't be dropped, used, or otherwise interacted with. The target can't attack or cast spells."
  ],
  "roll": {
   "save": "con"
  }
 },
 {
  "name": "Glyph of Warding",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 hour",
  "range": "Touch",
  "components": "V, S, M (incense and powdered diamond worth at least 200 gp, which the spell consumes)",
  "duration": "Until dispelled or triggered",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Wizard"
  ],
  "text": [
   "When you cast this spell, you inscribe a glyph that harms other creatures, either upon a surface (such as a table or a section of floor or wall) or within an object that can be closed (such as a book, a scroll, or a treasure chest) to conceal the glyph. If you choose a surface, the glyph can cover an area of the surface no larger than 10 feet in diameter. If you choose an object, that object must remain in its place; if the object is moved more than 10 feet from where you cast this spell, the glyph is broken, and the spell ends without being triggered.",
   "The glyph is nearly invisible and requires a successful Intelligence (Investigation) check against your spell save DC to be found.",
   "You decide what triggers the glyph when you cast the spell. For glyphs inscribed on a surface, the most typical triggers include touching or standing on the glyph, removing another object covering the glyph, approaching within a certain distance of the glyph, or manipulating the object on which the glyph is inscribed. For glyphs inscribed within an object, the most common triggers include opening that object, approaching within a certain distance of the object, or seeing or reading the glyph. Once a glyph is triggered, this spell ends.",
   "You can further refine the trigger so the spell activates only under certain circumstances or according to physical characteristics (such as height or weight), creature kind (for example, the ward could be set to affect aberrations or drow), or alignment. You can also set conditions for creatures that don't trigger the glyph, such as those who say a certain password.",
   "When you inscribe the glyph, choose explosive runes or a spell glyph.",
   "Explosive Runes. When triggered, the glyph erupts with magical energy in a 20-foot-radius sphere centered on the glyph. The sphere spreads around corners. Each creature in the area must make a Dexterity saving throw. A creature takes 5d8 acid, cold, fire, lightning, or thunder damage on a failed saving throw (your choice when you create the glyph), or half as much damage on a successful one.",
   "Spell Glyph. You can store a prepared spell of 3rd level or lower in the glyph by casting it as part of creating the glyph. The spell must target a single creature or an area. The spell being stored has no immediate effect when cast in this way. When the glyph is triggered, the stored spell is cast. If the spell has a target, it targets the creature that triggered the glyph. If the spell affects an area, the area is centered on that creature. If the spell summons hostile creatures or creates harmful objects or traps, they appear as close as possible to the intruder and attack it. If the spell requires concentration, it lasts until the end of its full duration."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage of an explosive runes glyph increases by 1d8 for each slot level above 3rd. If you create a spell glyph, you can store any spell of up to the same level as the slot you use for the glyph of warding.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "5d8",
     "type": "acid, cold, fire, lightning or thunder (chosen when cast)"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Haste",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a shaving of licorice root)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Choose a willing creature that you can see within range. Until the spell ends, the target's speed is doubled, it gains a +2 bonus to AC, it has advantage on Dexterity saving throws, and it gains an additional action on each of its turns. That action can be used only to take the Attack (one weapon attack only), Dash, Disengage, Hide, or Use an Object action.",
   "When the spell ends, the target can't move or take actions until after its next turn, as a wave of lethargy sweeps over it."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Hypnotic Pattern",
  "level": 3,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "S, M (a glowing stick of incense or a crystal vial filled with phosphorescent material)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You create a twisting pattern of colors that weaves through the air inside a 30-foot cube within range. The pattern appears for a moment and vanishes. Each creature in the area who sees the pattern must make a Wisdom saving throw. On a failed save, the creature becomes charmed for the duration. While charmed by this spell, the creature is incapacitated and has a speed of 0.",
   "The spell ends for an affected creature if it takes any damage or if someone else uses an action to shake the creature out of its stupor."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Lightning Bolt",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (100-foot line)",
  "components": "V, S, M (a bit of fur and a rod of amber, crystal, or glass)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A stroke of lightning forming a line 100 feet long and 5 feet wide blasts out from you in a direction you choose. Each creature in the line must make a Dexterity saving throw. A creature takes 8d6 lightning damage on a failed save, or half as much damage on a successful one.",
   "The lightning ignites flammable objects in the area that aren't being worn or carried."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "8d6",
     "type": "lightning"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Magic Circle",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "10 feet",
  "components": "V, S, M (holy water or powdered silver and iron worth at least 100 gp, which the spell consumes)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You create a 10-foot-radius, 20-foot-tall cylinder of magical energy centered on a point on the ground that you can see within range. Glowing runes appear wherever the cylinder intersects with the floor or other surface.",
   "Choose one or more of the following types of creatures: celestials, elementals, fey, fiends, or undead. The circle affects a creature of the chosen type in the following ways: • The creature can't willingly enter the cylinder by nonmagical means. If the creature tries to use teleportation or interplanar travel to do so, it must first succeed on a Charisma saving throw. • The creature has disadvantage on attack rolls against targets within the cylinder. • Targets within the cylinder can't be charmed, frightened, or possessed by the creature.",
   "When you cast this spell, you can elect to cause its magic to operate in the reverse direction, preventing a creature of the specified type from leaving the cylinder and protecting targets outside it."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the duration increases by 1 hour for each slot level above 3rd.",
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Major Image",
  "level": 3,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a bit of fleece)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You create the image of an object, a creature, or some other visible phenomenon that is no larger than a 20-foot cube. The image appears at a spot that you can see within range and lasts for the duration. It seems completely real, including sounds, smells, and temperature appropriate to the thing depicted. You can't create sufficient heat or cold to cause damage, a sound loud enough to deal thunder damage or deafen a creature, or a smell that might sicken a creature (like a troglodyte's stench).",
   "As long as you are within range of the illusion, you can use your action to cause the image to move to any other spot within range. As the image changes location, you can alter its appearance so that its movements appear natural for the image. For example, if you create an image of a creature and move it, you can alter the image so that it appears to be walking. Similarly, you can cause the illusion to make different sounds at different times, even making it carry on a conversation, for example.",
   "Physical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your spell save DC. If a creature discerns the illusion for what it is, the creature can see through the image, and its other sensory qualities become faint to the creature."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the spell lasts until dispelled, without requiring your concentration."
 },
 {
  "name": "Mass Healing Word",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 bonus action",
  "range": "60 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "As you call out words of restoration, up to six creatures of your choice that you can see within range regain hit points equal to 1d4 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the healing increases by 1d4 for each slot level above 3rd.",
  "roll": {
   "heal": {
    "dice": "1d4",
    "addMod": true
   },
   "upcast": "1d4"
  }
 },
 {
  "name": "Meld into Stone",
  "level": 3,
  "school": "transmutation",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid"
  ],
  "text": [
   "You step into a stone object or surface large enough to fully contain your body, melding yourself and all the equipment you carry with the stone for the duration. Using your movement, you step into the stone at a point you can touch. Nothing of your presence remains visible or otherwise detectable by nonmagical senses.",
   "While merged with the stone, you can't see what occurs outside it, and any Wisdom (Perception)",
   "checks you make to hear sounds outside it are made with disadvantage. You remain aware of the passage of time and can cast spells on yourself while merged in the stone. You can use your movement to leave the stone where you entered it, which ends the spell. You otherwise can't move.",
   "Minor physical damage to the stone doesn't harm you, but its partial destruction or a change in its shape (to the extent that you no longer fit within it) expels you and deals 6d6 bludgeoning damage to you. The stone's complete destruction (or transmutation into a different substance) expels you and deals 50 bludgeoning damage to you. If expelled, you fall prone in an unoccupied space closest to where you first entered."
  ]
 },
 {
  "name": "Nondetection",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a pinch of diamond dust worth 25 gp sprinkled over the target, which the spell consumes)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Ranger",
   "Wizard"
  ],
  "text": [
   "For the duration, you hide a target that you touch from divination magic. The target can be a willing creature or a place or an object no larger than 10 feet in any dimension. The target can't be targeted by any divination magic or perceived through magical scrying sensors."
  ]
 },
 {
  "name": "Phantom Steed",
  "level": 3,
  "school": "illusion",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "30 feet",
  "components": "V, S",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "A Large quasi-real, horselike creature appears on the ground in an unoccupied space of your choice within range. You decide the creature's appearance, but it is equipped with a saddle, bit, and bridle. Any of the equipment created by the spell vanishes in a puff of smoke if it is carried more than 10 feet away from the steed.",
   "For the duration, you or a creature you choose can ride the steed. The creature uses the statistics for a riding horse, except it has a speed of 100 feet and can travel 10 miles in an hour, or 13 miles at a fast",
   "pace. When the spell ends, the steed gradually fades, giving the rider 1 minute to dismount. The spell ends if you use an action to dismiss it or if the steed takes any damage."
  ]
 },
 {
  "name": "Plant Growth",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action or 8 hours",
  "range": "150 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "This spell channels vitality into plants within a specific area. There are two possible uses for the spell, granting either immediate or long-term benefits.",
   "If you cast this spell using 1 action, choose a point within range. All normal plants in a 100-foot radius centered on that point become thick and overgrown. A creature moving through the area must spend 4 feet of movement for every 1 foot it moves.",
   "You can exclude one or more areas of any size within the spell's area from being affected.",
   "If you cast this spell over 8 hours, you enrich the land. All plants in a half-mile radius centered on a point within range become enriched for 1 year. The plants yield twice the normal amount of food when harvested."
  ]
 },
 {
  "name": "Protection from Energy",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "For the duration, the willing creature you touch has resistance to one damage type of your choice: acid, cold, fire, lightning, or thunder."
  ]
 },
 {
  "name": "Remove Curse",
  "level": 3,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "At your touch, all curses affecting one creature or object end. If the object is a cursed magic item, its curse remains, but the spell breaks its owner's",
   "attunement to the object so it can be removed or discarded."
  ]
 },
 {
  "name": "Revivify",
  "level": 3,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (diamonds worth 300 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You touch a creature that has died within the last minute. That creature returns to life with 1 hit point. This spell can't return to life a creature that has died of old age, nor can it restore any missing body parts."
  ]
 },
 {
  "name": "Sending",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Unlimited",
  "components": "V, S, M (a short piece of fine copper wire)",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Wizard"
  ],
  "text": [
   "You send a short message of twenty-five words or less to a creature with which you are familiar. The creature hears the message in its mind, recognizes you as the sender if it knows you, and can answer in a like manner immediately. The spell enables",
   "creatures with Intelligence scores of at least 1 to understand the meaning of your message.",
   "You can send the message across any distance and even to other planes of existence, but if the target is on a different plane than you, there is a 5 percent chance that the message doesn't arrive."
  ]
 },
 {
  "name": "Sleet Storm",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "150 feet",
  "components": "V, S, M (a pinch of dust and a few drops of water)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Until the spell ends, freezing rain and sleet fall in a 20-foot-tall cylinder with a 40-foot radius centered on a point you choose within range. The area is heavily obscured, and exposed flames in the area are doused.",
   "The ground in the area is covered with slick ice, making it difficult terrain. When a creature enters the spell's area for the first time on a turn or starts its turn there, it must make a Dexterity saving throw. On a failed save, it falls prone.",
   "If a creature is concentrating in the spell's area, the creature must make a successful Constitution saving throw against your spell save DC or lose concentration."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Slow",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a drop of molasses)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You alter time around up to six creatures of your choice in a 40-foot cube within range. Each target must succeed on a Wisdom saving throw or be affected by this spell for the duration.",
   "An affected target's speed is halved, it takes a -2 penalty to AC and Dexterity saving throws, and it can't use reactions. On its turn, it can use either an action or a bonus action, not both. Regardless of the creature's abilities or magic items, it can't make more than one melee or ranged attack during its turn.",
   "If the creature attempts to cast a spell with a casting time of 1 action, roll a d20. On an 11 or higher, the spell doesn't take effect until the creature's next turn, and the creature must use its action on that turn to complete the spell. If it can't, the spell is wasted.",
   "A creature affected by this spell makes another Wisdom saving throw at the end of its turn. On a successful save, the effect ends for it."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Speak with Dead",
  "level": 3,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "10 feet",
  "components": "V, S, M (burning incense)",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric"
  ],
  "text": [
   "You grant the semblance of life and intelligence to a corpse of your choice within range, allowing it to answer the questions you pose. The corpse must still have a mouth and can't be undead. The spell fails if the corpse was the target of this spell within the last 10 days.",
   "Until the spell ends, you can ask the corpse up to five questions. The corpse knows only what it knew in life, including the languages it knew. Answers are usually brief, cryptic, or repetitive, and the corpse is under no compulsion to offer a truthful answer if you are hostile to it or it recognizes you as an enemy. This spell doesn't return the creature's soul to its body, only its animating spirit. Thus, the corpse can't learn new information, doesn't comprehend anything that has happened since it died, and can't speculate about future events."
  ]
 },
 {
  "name": "Speak with Plants",
  "level": 3,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (30-foot radius)",
  "components": "V, S",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Ranger"
  ],
  "text": [
   "You imbue plants within 30 feet of you with limited sentience and animation, giving them the ability to communicate with you and follow your simple commands. You can question plants about events in the spell's area within the past day, gaining information about creatures that have passed, weather, and other circumstances.",
   "You can also turn difficult terrain caused by plant growth (such as thickets and undergrowth) into ordinary terrain that lasts for the duration. Or you can turn ordinary terrain where plants are present into difficult terrain that lasts for the duration, causing vines and branches to hinder pursuers, for example.",
   "Plants might be able to perform other tasks on your behalf, at the GM's discretion. The spell doesn't enable plants to uproot themselves and move about, but they can freely move branches, tendrils, and stalks.",
   "If a plant creature is in the area, you can communicate with it as if you shared a common language, but you gain no magical ability to influence it.",
   "This spell can cause the plants created by the entangle spell to release a restrained creature."
  ]
 },
 {
  "name": "Spirit Guardians",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (15-foot radius)",
  "components": "V, S, M (a holy symbol)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You call forth spirits to protect you. They flit around you to a distance of 15 feet for the duration. If you are good or neutral, their spectral form appears angelic or fey (your choice). If you are evil, they appear fiendish.",
   "When you cast this spell, you can designate any number of creatures you can see to be unaffected by it. An affected creature's speed is halved in the area, and when the creature enters the area for the first time on a turn or starts its turn there, it must make a Wisdom saving throw. On a failed save, the creature takes 3d8 radiant damage (if you are good or neutral) or 3d8 necrotic damage (if you are evil). On a successful save, the creature takes half as much damage."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d8 for each slot level above 3rd.",
  "roll": {
   "save": "wis",
   "damage": [
    {
     "dice": "3d8",
     "type": "radiant (necrotic if you are evil)"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Stinking Cloud",
  "level": 3,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (a rotten egg or several skunk cabbage leaves)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create a 20-foot-radius sphere of yellow, nauseating gas centered on a point within range. The cloud spreads around corners, and its area is heavily obscured. The cloud lingers in the air for the duration.",
   "Each creature that is completely within the cloud at the start of its turn must make a Constitution saving throw against poison. On a failed save, the creature spends its action that turn retching and reeling. Creatures that don't need to breathe or are immune to poison automatically succeed on this saving throw.",
   "A moderate wind (at least 10 miles per hour) disperses the cloud after 4 rounds. A strong wind (at least 20 miles per hour) disperses it after 1 round."
  ],
  "roll": {
   "save": "con"
  }
 },
 {
  "name": "Tiny Hut",
  "level": 3,
  "school": "evocation",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Self (10-foot-radius hemisphere)",
  "components": "V, S, M (a small crystal bead)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "A 10-foot-radius immobile dome of force springs into existence around and above you and remains stationary for the duration. The spell ends if you leave its area.",
   "Nine creatures of Medium size or smaller can fit inside the dome with you. The spell fails if its area includes a larger creature or more than nine creatures. Creatures and objects within the dome when you cast this spell can move through it freely. All other creatures and objects are barred from passing through it. Spells and other magical effects can't extend through the dome or be cast through it. The atmosphere inside the space is comfortable and dry, regardless of the weather outside.",
   "Until the spell ends, you can command the interior to become dimly lit or dark. The dome is opaque from the outside, of any color you choose, but it is transparent from the inside."
  ]
 },
 {
  "name": "Tongues",
  "level": 3,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, M (a small clay model of a ziggurat)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "This spell grants the creature you touch the ability to understand any spoken language it hears. Moreover,",
   "when the target speaks, any creature that knows at least one language and can hear the target understands what it says."
  ]
 },
 {
  "name": "Vampiric Touch",
  "level": 3,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Warlock",
   "Wizard"
  ],
  "text": [
   "The touch of your shadow-wreathed hand can siphon life force from others to heal your wounds. Make a melee spell attack against a creature within your reach. On a hit, the target takes 3d6 necrotic damage, and you regain hit points equal to half the amount of necrotic damage dealt. Until the spell ends, you can make the attack again on each of your turns as an action."
  ],
  "higher": "When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.",
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "3d6",
     "type": "necrotic"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Water Breathing",
  "level": 3,
  "school": "transmutation",
  "ritual": true,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a short reed or piece of straw)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell grants up to ten willing creatures you can see within range the ability to breathe underwater until the spell ends. Affected creatures also retain their normal mode of respiration."
  ]
 },
 {
  "name": "Water Walk",
  "level": 3,
  "school": "transmutation",
  "ritual": true,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a piece of cork)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Ranger",
   "Sorcerer"
  ],
  "text": [
   "This spell grants the ability to move across any liquid surface-such as water, acid, mud, snow, quicksand, or lava-as if it were harmless solid ground (creatures crossing molten lava can still take damage from the heat). Up to ten willing creatures you can see within range gain this ability for the duration.",
   "If you target a creature submerged in a liquid, the spell carries the target to the surface of the liquid at a rate of 60 feet per round."
  ]
 },
 {
  "name": "Wind Wall",
  "level": 3,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a tiny fan and a feather of exotic origin)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "A wall of strong wind rises from the ground at a point you choose within range. You can make the wall up to 50 feet long, 15 feet high, and 1 foot thick. You can shape the wall in any way you choose so long as it makes one continuous path along the ground. The wall lasts for the duration.",
   "When the wall appears, each creature within its area must make a Strength saving throw. A creature takes 3d8 bludgeoning damage on a failed save, or half as much damage on a successful one.",
   "The strong wind keeps fog, smoke, and other gases at bay. Small or smaller flying creatures or objects can't pass through the wall. Loose, lightweight materials brought into the wall fly upward. Arrows, bolts, and other ordinary projectiles launched at targets behind the wall are deflected upward and automatically miss. (Boulders hurled by giants or siege engines, and similar projectiles, are unaffected.) Creatures in gaseous form can't pass through it."
  ],
  "roll": {
   "save": "str",
   "damage": [
    {
     "dice": "3d8",
     "type": "bludgeoning"
    }
   ]
  }
 },
 {
  "name": "Arcane Eye",
  "level": 4,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a bit of bat fur)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You create an invisible, magical eye within range that hovers in the air for the duration.",
   "You mentally receive visual information from the eye, which has normal vision and darkvision out to 30 feet. The eye can look in every direction.",
   "As an action, you can move the eye up to 30 feet in any direction. There is no limit to how far away from you the eye can move, but it can't enter another plane of existence. A solid barrier blocks the eye's movement, but the eye can pass through an opening as small as 1 inch in diameter."
  ]
 },
 {
  "name": "Banishment",
  "level": 4,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (an item distasteful to the target)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You attempt to send one creature that you can see within range to another plane of existence. The target must succeed on a Charisma saving throw or be banished.",
   "If the target is native to the plane of existence you're on, you banish the target to a harmless demiplane. While there, the target is incapacitated. The target remains there until the spell ends, at which point the target reappears in the space it left or in the nearest unoccupied space if that space is occupied.",
   "If the target is native to a different plane of existence than the one you're on, the target is banished with a faint popping noise, returning to its home plane. If the spell ends before 1 minute has passed, the target reappears in the space it left or in the nearest unoccupied space if that space is occupied. Otherwise, the target doesn't return."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, you can target one additional creature for each slot level above 4th.",
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Black Tentacles",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (a piece of tentacle from a giant octopus or a giant squid)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "Squirming, ebony tentacles fill a 20-foot square on ground that you can see within range. For the duration, these tentacles turn the ground in the area into difficult terrain.",
   "When a creature enters the affected area for the first time on a turn or starts its turn there, the creature must succeed on a Dexterity saving throw or take 3d6 bludgeoning damage and be restrained by the tentacles until the spell ends. A creature that starts its turn in the area and is already restrained by the tentacles takes 3d6 bludgeoning damage.",
   "A creature restrained by the tentacles can use its action to make a Strength or Dexterity check (its choice) against your spell save DC. On a success, it frees itself."
  ],
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "3d6",
     "type": "bludgeoning"
    }
   ]
  }
 },
 {
  "name": "Blight",
  "level": 4,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Necromantic energy washes over a creature of your choice that you can see within range, draining moisture and vitality from it. The target must make a Constitution saving throw. The target takes 8d8 necrotic damage on a failed save, or half as much damage on a successful one. This spell has no effect on undead or constructs.",
   "If you target a plant creature or a magical plant, it makes the saving throw with disadvantage, and the spell deals maximum damage to it.",
   "If you target a nonmagical plant that isn't a creature, such as a tree or shrub, it doesn't make a saving throw; it simply withers and dies."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, the damage increases by 1d8 for each slot level above 4th.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "8d8",
     "type": "necrotic"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Compulsion",
  "level": 4,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard"
  ],
  "text": [
   "Creatures of your choice that you can see within range and that can hear you must make a Wisdom saving throw. A target automatically succeeds on this saving throw if it can't be charmed. On a failed save, a target is affected by this spell. Until the spell ends, you can use a bonus action on each of your turns to designate a direction that is horizontal to",
   "you. Each affected target must use as much of its movement as possible to move in that direction on its next turn. It can take its action before it moves. After moving in this way, it can make another Wisdom saving to try to end the effect.",
   "A target isn't compelled to move into an obviously deadly hazard, such as a fire or pit, but it will provoke opportunity attacks to move in the designated direction."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Confusion",
  "level": 4,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (three nut shells)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell assaults and twists creatures' minds, spawning delusions and provoking uncontrolled action. Each creature in a 10-foot-radius sphere centered on a point you choose within range must succeed on a Wisdom saving throw when you cast this spell or be affected by it.",
   "An affected target can't take reactions and must roll a d10 at the start of each of its turns to determine its behavior for that turn. d10 Behavior 1 The creature uses all its movement to move in a random direction. To determine the direction, roll a d8 and assign a direction to each die face. The creature doesn't take an action this turn. 2•6 The creature doesn't move or take actions this turn. 7•8 The creature uses its action to make a melee attack against a randomly determined creature within its reach. If there is no creature within its reach, the creature does nothing this turn. 9•10 The creature can act and move normally.",
   "At the end of each of its turns, an affected target can make a Wisdom saving throw. If it succeeds, this effect ends for that target."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, the radius of the sphere increases by 5 feet for each slot level above 4th.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Conjure Minor Elementals",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "90 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Wizard"
  ],
  "text": [
   "You summon elementals that appear in unoccupied spaces that you can see within range. You choose one the following options for what appears: • One elemental of challenge rating 2 or lower • Two elementals of challenge rating 1 or lower • Four elementals of challenge rating 1/2 or lower • Eight elementals of challenge rating 1/4 or lower. An elemental summoned by this spell disappears when it drops to 0 hit points or when the spell ends.",
   "The summoned creatures are friendly to you and your companions. Roll initiative for the summoned creatures as a group, which has its own turns. They obey any verbal commands that you issue to them",
   "(no action required by you). If you don't issue any commands to them, they defend themselves from hostile creatures, but otherwise take no actions.",
   "The GM has the creatures' statistics."
  ],
  "higher": "When you cast this spell using certain higher-level spell slots, you choose one of the summoning options above, and more creatures appear: twice as many with a 6th-level slot and three times as many with an 8th-level slot."
 },
 {
  "name": "Conjure Woodland Beings",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (one holly berry per creature summoned)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "You summon fey creatures that appear in unoccupied spaces that you can see within range. Choose one of the following options for what appears: • One fey creature of challenge rating 2 or lower • Two fey creatures of challenge rating 1 or lower • Four fey creatures of challenge rating 1/2 or lower • Eight fey creatures of challenge rating 1/4 or lower A summoned creature disappears when it drops to 0 hit points or when the spell ends.",
   "The summoned creatures are friendly to you and your companions. Roll initiative for the summoned creatures as a group, which have their own turns. They obey any verbal commands that you issue to them (no action required by you). If you don't issue any commands to them, they defend themselves from hostile creatures, but otherwise take no actions.",
   "The GM has the creatures' statistics."
  ],
  "higher": "When you cast this spell using certain higher-level spell slots, you choose one of the summoning options above, and more creatures appear: twice as many with a 6th-level slot and three times as many with an 8th-level slot."
 },
 {
  "name": "Control Water",
  "level": 4,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "300 feet",
  "components": "V, S, M (a drop of water and a pinch of dust)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid",
   "Wizard"
  ],
  "text": [
   "Until the spell ends, you control any freestanding water inside an area you choose that is a cube up to 100 feet on a side. You can choose from any of the following effects when you cast this spell. As an action on your turn, you can repeat the same effect or choose a different one.",
   "Flood. You cause the water level of all standing water in the area to rise by as much as 20 feet. If the area includes a shore, the flooding water spills over onto dry land.",
   "If you choose an area in a large body of water, you instead create a 20-foot tall wave that travels from one side of the area to the other and then crashes down. Any Huge or smaller vehicles in the wave's path are carried with it to the other side. Any Huge or smaller vehicles struck by the wave have a 25 percent chance of capsizing.",
   "The water level remains elevated until the spell ends or you choose a different effect. If this effect produced a wave, the wave repeats on the start of your next turn while the flood effect lasts.",
   "Part Water. You cause water in the area to move apart and create a trench. The trench extends across the spell's area, and the separated water forms a wall to either side. The trench remains until the spell ends or you choose a different effect. The water then slowly fills in the trench over the course of the next round until the normal water level is restored.",
   "Redirect Flow. You cause flowing water in the area to move in a direction you choose, even if the water has to flow over obstacles, up walls, or in other unlikely directions. The water in the area moves as you direct it, but once it moves beyond the spell's area, it resumes its flow based on the terrain conditions. The water continues to move in the direction you chose until the spell ends or you choose a different effect.",
   "Whirlpool. This effect requires a body of water at least 50 feet square and 25 feet deep. You cause a whirlpool to form in the center of the area. The whirlpool forms a vortex that is 5 feet wide at the",
   "base, up to 50 feet wide at the top, and 25 feet tall. Any creature or object in the water and within 25 feet of the vortex is pulled 10 feet toward it. A creature can swim away from the vortex by making a Strength (Athletics) check against your spell save DC.",
   "When a creature enters the vortex for the first time on a turn or starts its turn there, it must make a Strength saving throw. On a failed save, the creature takes 2d8 bludgeoning damage and is caught in the vortex until the spell ends. On a successful save, the creature takes half damage, and isn't caught in the vortex. A creature caught in the vortex can use its action to try to swim away from the vortex as described above, but has disadvantage on the Strength (Athletics) check to do so.",
   "The first time each turn that an object enters the vortex, the object takes 2d8 bludgeoning damage; this damage occurs each round it remains in the vortex."
  ],
  "roll": {
   "save": "str",
   "damage": [
    {
     "dice": "2d8",
     "type": "bludgeoning"
    }
   ]
  }
 },
 {
  "name": "Death Ward",
  "level": 4,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You touch a creature and grant it a measure of protection from death.",
   "The first time the target would drop to 0 hit points as a result of taking damage, the target instead drops to 1 hit point, and the spell ends.",
   "If the spell is still in effect when the target is subjected to an effect that would kill it instantaneously without dealing damage, that effect is instead negated against the target, and the spell ends."
  ]
 },
 {
  "name": "Dimension Door",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "500 feet",
  "components": "V",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You teleport yourself from your current location to any other spot within range. You arrive at exactly the spot desired. It can be a place you can see, one you can visualize, or one you can describe by stating distance and direction, such as \"200 feet straight downward\" or \"upward to the northwest at a 45— degree angle, 300 feet.\"",
   "You can bring along objects as long as their weight doesn't exceed what you can carry. You can also bring one willing creature of your size or smaller who is carrying gear up to its carrying capacity. The creature must be within 5 feet of you when you cast this spell.",
   "If you would arrive in a place already occupied by an object or a creature, you and any creature traveling with you each take 4d6 force damage, and the spell fails to teleport you."
  ]
 },
 {
  "name": "Divination",
  "level": 4,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (incense and a sacrificial offering appropriate to your religion, together worth at least 25 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "Your magic and an offering put you in contact with a god or a god's servants. You ask a single question concerning a specific goal, event, or activity to occur within 7 days. The GM offers a truthful reply. The reply might be a short phrase, a cryptic rhyme, or an omen.",
   "The spell doesn't take into account any possible circumstances that might change the outcome, such as the casting of additional spells or the loss or gain of a companion.",
   "If you cast the spell two or more times before finishing your next long rest, there is a cumulative 25 percent chance for each casting after the first that you get a random reading. The GM makes this roll in secret."
  ]
 },
 {
  "name": "Dominate Beast",
  "level": 4,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Sorcerer"
  ],
  "text": [
   "You attempt to beguile a beast that you can see within range. It must succeed on a Wisdom saving throw or be charmed by you for the duration. If you or creatures that are friendly to you are fighting it, it has advantage on the saving throw.",
   "While the beast is charmed, you have a telepathic link with it as long as the two of you are on the same plane of existence. You can use this telepathic link to issue commands to the creature while you are conscious (no action required), which it does its best to obey. You can specify a simple and general course of action, such as \"Attack that creature,\" \"Run over there,\" or \"Fetch that object.\" If the creature completes the order and doesn't receive further direction from you, it defends and preserves itself to the best of its ability.",
   "You can use your action to take total and precise control of the target. Until the end of your next turn, the creature takes only the actions you choose, and doesn't do anything that you don't allow it to do. During this time, you can also cause the creature to use a reaction, but this requires you to use your own reaction as well.",
   "Each time the target takes damage, it makes a new Wisdom saving throw against the spell. If the saving throw succeeds, the spell ends."
  ],
  "higher": "When you cast this spell with a 5th-level spell slot, the duration is concentration, up to 10 minutes. When you use a 6th-level spell slot, the duration is concentration, up to 1 hour. When you use a spell slot of 7th level or higher, the duration is concentration, up to 8 hours.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Fabricate",
  "level": 4,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You convert raw materials into products of the same material. For example, you can fabricate a wooden bridge from a clump of trees, a rope from a patch of hemp, and clothes from flax or wool.",
   "Choose raw materials that you can see within range. You can fabricate a Large or smaller object (contained within a 10-foot cube, or eight connected 5-foot cubes), given a sufficient quantity of raw material. If you are working with metal, stone, or another mineral substance, however, the fabricated object can be no larger than Medium (contained within a single 5-foot cube). The quality of objects made by the spell is commensurate with the quality of the raw materials.",
   "Creatures or magic items can't be created or transmuted by this spell. You also can't use it to create items that ordinarily require a high degree of craftsmanship, such as jewelry, weapons, glass, or armor, unless you have proficiency with the type of artisan's tools used to craft such objects."
  ]
 },
 {
  "name": "Faithful Hound",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a tiny silver whistle, a piece of bone, and a thread)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You conjure a phantom watchdog in an unoccupied space that you can see within range, where it remains for the duration, until you dismiss it as an action, or until you move more than 100 feet away from it.",
   "The hound is invisible to all creatures except you and can't be harmed. When a Small or larger creature comes within 30 feet of it without first speaking the password that you specify when you cast this spell, the hound starts barking loudly. The hound sees invisible creatures and can see into the Ethereal Plane. It ignores illusions.",
   "At the start of each of your turns, the hound attempts to bite one creature within 5 feet of it that is hostile to you. The hound's attack bonus is equal to your spellcasting ability modifier + your proficiency bonus. On a hit, it deals 4d8 piercing damage."
  ],
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "4d8",
     "type": "piercing"
    }
   ]
  }
 },
 {
  "name": "Fire Shield",
  "level": 4,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a bit of phosphorus or a firefly)",
  "duration": "10 minutes",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "Thin and wispy flames wreathe your body for the duration, shedding bright light in a 10-foot radius and dim light for an additional 10 feet. You can end the spell early by using an action to dismiss it.",
   "The flames provide you with a warm shield or a chill shield, as you choose. The warm shield grants you resistance to cold damage, and the chill shield grants you resistance to fire damage.",
   "In addition, whenever a creature within 5 feet of you hits you with a melee attack, the shield erupts with flame. The attacker takes 2d8 fire damage from a warm shield, or 2d8 cold damage from a cold shield."
  ],
  "roll": {
   "note": "Warm shield: 2d8 fire damage to a creature within 5 feet that hits you with a melee attack. Chill shield: 2d8 cold."
  }
 },
 {
  "name": "Freedom of Movement",
  "level": 4,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (a leather strap, bound around the arm or a similar appendage)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Ranger"
  ],
  "text": [
   "You touch a willing creature. For the duration, the target's movement is unaffected by difficult terrain, and spells and other magical effects can neither reduce the target's speed nor cause the target to be paralyzed or restrained.",
   "The target can also spend 5 feet of movement to automatically escape from nonmagical restraints, such as manacles or a creature that has it grappled. Finally, being underwater imposes no penalties on the target's movement or attacks."
  ]
 },
 {
  "name": "Giant Insect",
  "level": 4,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "You transform up to ten centipedes, three spiders, five wasps, or one scorpion within range into giant versions of their natural forms for the duration. A centipede becomes a giant centipede, a spider becomes a giant spider, a wasp becomes a giant wasp, and a scorpion becomes a giant scorpion.",
   "Each creature obeys your verbal commands, and in combat, they act on your turn each round. The GM has the statistics for these creatures and resolves their actions and movement.",
   "A creature remains in its giant size for the duration, until it drops to 0 hit points, or until you use an action to dismiss the effect on it.",
   "The GM might allow you to choose different targets. For example, if you transform a bee, its giant version might have the same statistics as a giant wasp."
  ]
 },
 {
  "name": "Greater Invisibility",
  "level": 4,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You or a creature you touch becomes invisible until the spell ends. Anything the target is wearing or carrying is invisible as long as it is on the target's person."
  ]
 },
 {
  "name": "Guardian of Faith",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "A Large spectral guardian appears and hovers for the duration in an unoccupied space of your choice that you can see within range. The guardian occupies that space and is indistinct except for a gleaming sword and shield emblazoned with the symbol of your deity.",
   "Any creature hostile to you that moves to a space within 10 feet of the guardian for the first time on a turn must succeed on a Dexterity saving throw. The creature takes 20 radiant damage on a failed save, or half as much damage on a successful one. The guardian vanishes when it has dealt a total of 60 damage."
  ],
  "roll": {
   "save": "dex",
   "note": "A hostile creature that enters its space or ends its turn there takes 20 radiant damage (half on a successful save)."
  }
 },
 {
  "name": "Hallucinatory Terrain",
  "level": 4,
  "school": "illusion",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "300 feet",
  "components": "V, S, M (a stone, a twig, and a bit of green plant)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You make natural terrain in a 150-foot cube in range look, sound, and smell like some other sort of natural terrain. Thus, open fields or a road can be made to resemble a swamp, hill, crevasse, or some other",
   "difficult or impassable terrain. A pond can be made to seem like a grassy meadow, a precipice like a gentle slope, or a rock-strewn gully like a wide and smooth road. Manufactured structures, equipment, and creatures within the area aren't changed in appearance.",
   "The tactile characteristics of the terrain are unchanged, so creatures entering the area are likely to see through the illusion. If the difference isn't obvious by touch, a creature carefully examining the illusion can attempt an Intelligence (Investigation) check against your spell save DC to disbelieve it. A creature who discerns the illusion for what it is, sees it as a vague image superimposed on the terrain."
  ]
 },
 {
  "name": "Ice Storm",
  "level": 4,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "300 feet",
  "components": "V, S, M (a pinch of dust and a few drops of water)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A hail of rock-hard ice pounds to the ground in a 20— foot-radius, 40-foot-high cylinder centered on a point within range. Each creature in the cylinder must make a Dexterity saving throw. A creature takes 2d8 bludgeoning damage and 4d6 cold damage on a failed save, or half as much damage on a successful one.",
   "Hailstones turn the storm's area of effect into difficult terrain until the end of your next turn."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, the bludgeoning damage increases by 1d8 for each slot level above 4th.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "2d8",
     "type": "bludgeoning"
    },
    {
     "dice": "4d6",
     "type": "cold"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Locate Creature",
  "level": 4,
  "school": "divination",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (a bit of fur from a bloodhound)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Ranger",
   "Wizard"
  ],
  "text": [
   "Describe or name a creature that is familiar to you. You sense the direction to the creature's location, as long as that creature is within 1,000 feet of you. If the creature is moving, you know the direction of its movement.",
   "The spell can locate a specific creature known to you, or the nearest creature of a specific kind (such as a human or a unicorn), so long as you have seen such a creature up close-within 30 feet-at least once. If the creature you described or named is in a different form, such as being under the effects of a polymorph spell, this spell doesn't locate the creature.",
   "This spell can't locate a creature if running water at least 10 feet wide blocks a direct path between you and the creature."
  ]
 },
 {
  "name": "Phantasmal Killer",
  "level": 4,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You tap into the nightmares of a creature you can see within range and create an illusory manifestation of its deepest fears, visible only to that creature. The target must make a Wisdom saving throw. On a failed save, the target becomes frightened for the duration. At the end of each of the target's turns before the spell ends, the target must succeed on a Wisdom saving throw or take 4d10 psychic damage. On a successful save, the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, the damage increases by 1d10 for each slot level above 4th.",
  "roll": {
   "save": "wis",
   "damage": [
    {
     "dice": "4d10",
     "type": "psychic"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Polymorph",
  "level": 4,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (a caterpillar cocoon)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Bard",
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell transforms a creature that you can see within range into a new form. An unwilling creature must make a Wisdom saving throw to avoid the effect. The spell has no effect on a shapechanger or a creature with 0 hit points.",
   "The transformation lasts for the duration, or until the target drops to 0 hit points or dies. The new form can be any beast whose challenge rating is equal to or less than the target's (or the target's level, if it doesn't have a challenge rating). The target's game statistics, including mental ability scores, are replaced by the statistics of the chosen beast. It retains its alignment and personality.",
   "The target assumes the hit points of its new form. When it reverts to its normal form, the creature returns to the number of hit points it had before it transformed. If it reverts as a result of dropping to 0 hit points, any excess damage carries over to its normal form. As long as the excess damage doesn't reduce the creature's normal form to 0 hit points, it isn't knocked unconscious.",
   "The creature is limited in the actions it can perform by the nature of its new form, and it can't speak, cast spells, or take any other action that requires hands or speech.",
   "The target's gear melds into the new form. The creature can't activate, use, wield, or otherwise benefit from any of its equipment."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Private Sanctum",
  "level": 4,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "120 feet",
  "components": "V, S, M (a thin sheet of lead, a piece of opaque glass, a wad of cotton or cloth, and powdered chrysolite)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You make an area within range magically secure. The area is a cube that can be as small as 5 feet to as large as 100 feet on each side. The spell lasts for the duration or until you use an action to dismiss it.",
   "When you cast the spell, you decide what sort of security the spell provides, choosing any or all of the following properties: • Sound can't pass through the barrier at the edge of the warded area. • The barrier of the warded area appears dark and foggy, preventing vision (including darkvision) through it. • Sensors created by divination spells can't appear inside the protected area or pass through the barrier at its perimeter. • Creatures in the area can't be targeted by divination spells. • Nothing can teleport into or out of the warded area. • Planar travel is blocked within the warded area.",
   "Casting this spell on the same spot every day for a year makes this effect permanent."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, you can increase the size of the cube by 100 feet for each slot level beyond 4th. Thus you could protect a cube that can be up to 200 feet on one side by using a spell slot of 5th level."
 },
 {
  "name": "Resilient Sphere",
  "level": 4,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a hemispherical piece of clear crystal and a matching hemispherical piece of gum arabic)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "A sphere of shimmering force encloses a creature or object of Large size or smaller within range. An unwilling creature must make a Dexterity saving throw. On a failed save, the creature is enclosed for the duration.",
   "Nothing-not physical objects, energy, or other spell effects-can pass through the barrier, in or out, though a creature in the sphere can breathe there. The sphere is immune to all damage, and a creature or object inside can't be damaged by attacks or effects originating from outside, nor can a creature inside the sphere damage anything outside it.",
   "The sphere is weightless and just large enough to contain the creature or object inside. An enclosed creature can use its action to push against the sphere's walls and thus roll the sphere at up to half the creature's speed. Similarly, the globe can be picked up and moved by other creatures.",
   "A disintegrate spell targeting the globe destroys it without harming anything inside it."
  ],
  "roll": {
   "save": "dex"
  }
 },
 {
  "name": "Secret Chest",
  "level": 4,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (an exquisite chest, 3 feet by 2 feet by 2 feet, constructed from rare materials worth at least 5,000 gp, and a Tiny replica made from the same materials worth at least 50 gp)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You hide a chest, and all its contents, on the Ethereal Plane. You must touch the chest and the miniature replica that serves as a material component for the spell. The chest can contain up to 12 cubic feet of nonliving material (3 feet by 2 feet by 2 feet).",
   "While the chest remains on the Ethereal Plane, you can use an action and touch the replica to recall the chest. It appears in an unoccupied space on the ground within 5 feet of you. You can send the chest back to the Ethereal Plane by using an action and touching both the chest and the replica.",
   "After 60 days, there is a cumulative 5 percent chance per day that the spell's effect ends. This effect ends if you cast this spell again, if the smaller replica chest is destroyed, or if you choose to end the spell as an action. If the spell ends and the larger chest is on the Ethereal Plane, it is irretrievably lost."
  ]
 },
 {
  "name": "Stone Shape",
  "level": 4,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (soft clay, which must be worked into roughly the desired shape of the stone object)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid",
   "Wizard"
  ],
  "text": [
   "You touch a stone object of Medium size or smaller or a section of stone no more than 5 feet in any dimension and form it into any shape that suits your purpose. So, for example, you could shape a large rock into a weapon, idol, or coffer, or make a small passage through a wall, as long as the wall is less than 5 feet thick. You could also shape a stone door or its frame to seal the door shut. The object you create can have up to two hinges and a latch, but finer mechanical detail isn't possible."
  ]
 },
 {
  "name": "Stoneskin",
  "level": 4,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (diamond dust worth 100 gp, which the spell consumes)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell turns the flesh of a willing creature you touch as hard as stone. Until the spell ends, the target has resistance to nonmagical bludgeoning, piercing, and slashing damage."
  ]
 },
 {
  "name": "Wall of Fire",
  "level": 4,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a small piece of phosphorus)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create a wall of fire on a solid surface within range. You can make the wall up to 60 feet long, 20 feet high, and 1 foot thick, or a ringed wall up to 20 feet in diameter, 20 feet high, and 1 foot thick. The wall is opaque and lasts for the duration.",
   "When the wall appears, each creature within its area must make a Dexterity saving throw. On a failed save, a creature takes 5d8 fire damage, or half as much damage on a successful save.",
   "One side of the wall, selected by you when you cast this spell, deals 5d8 fire damage to each creature that ends its turn within 10 feet of that side or inside the wall. A creature takes the same damage when it enters the wall for the first time on a turn or ends its turn there. The other side of the wall deals no damage."
  ],
  "higher": "When you cast this spell using a spell slot of 5th level or higher, the damage increases by 1d8 for each slot level above 4th.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "5d8",
     "type": "fire"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Animate Objects",
  "level": 5,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "Objects come to life at your command. Choose up to ten nonmagical objects within range that are not being worn or carried. Medium targets count as two objects, Large targets count as four objects, Huge targets count as eight objects. You can't animate any object larger than Huge. Each target animates and becomes a creature under your control until the spell ends or until reduced to 0 hit points.",
   "As a bonus action, you can mentally command any creature you made with this spell if the creature is within 500 feet of you (if you control multiple creatures, you can command any or all of them at the same time, issuing the same command to each one). You decide what action the creature will take and where it will move during its next turn, or you can issue a general command, such as to guard a particular chamber or corridor. If you issue no commands, the creature only defends itself against hostile creatures. Once given an order, the creature continues to follow it until its task is complete. Animated Object Statistics Size HP AC Attack Str Dex Tiny 20 18 +8 to hit, 1d4 + 4 damage 4 18 Small 25 16 +6 to hit, 1d8 + 2 damage 6 14 Medium 40 13 +5 to hit, 2d6 + 1 damage 10 12 Large 50 10 +6 to hit, 2d10 + 2 14 10 damage Huge 80 10 +8 to hit, 2d12 + 4 18 6 damage",
   "An animated object is a construct with AC, hit points, attacks, Strength, and Dexterity determined by its size. Its Constitution is 10 and its Intelligence and Wisdom are 3, and its Charisma is 1. Its speed is 30 feet; if the object lacks legs or other appendages it can use for locomotion, it instead has a flying speed of 30 feet and can hover. If the object is securely attached to a surface or a larger object, such as a chain bolted to a wall, its speed is 0. It has blindsight with a radius of 30 feet and is blind beyond that distance. When the animated object drops to 0 hit points, it reverts to its original object form, and any remaining damage carries over to its original object form.",
   "If you command an object to attack, it can make a single melee attack against a creature within 5 feet of it. It makes a slam attack with an attack bonus and bludgeoning damage determined by its size. The GM might rule that a specific object inflicts slashing or piercing damage based on its form."
  ],
  "higher": "If you cast this spell using a spell slot of 6th level or higher, you can animate two additional objects for each slot level above 5th."
 },
 {
  "name": "Antilife Shell",
  "level": 5,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (10-foot radius)",
  "components": "V, S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid"
  ],
  "text": [
   "A shimmering barrier extends out from you in a 10— foot radius and moves with you, remaining centered on you and hedging out creatures other than undead and constructs. The barrier lasts for the duration.",
   "The barrier prevents an affected creature from passing or reaching through. An affected creature can cast spells or make attacks with ranged or reach weapons through the barrier.",
   "If you move so that an affected creature is forced to pass through the barrier, the spell ends."
  ]
 },
 {
  "name": "Arcane Hand",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (an eggshell and a snakeskin glove)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You create a Large hand of shimmering, translucent force in an unoccupied space that you can see within range. The hand lasts for the spell's duration, and it moves at your command, mimicking the movements of your own hand.",
   "The hand is an object that has AC 20 and hit points equal to your hit point maximum. If it drops to 0 hit points, the spell ends. It has a Strength of 26 (+8) and a Dexterity of 10 (+0). The hand doesn't fill its space.",
   "When you cast the spell and as a bonus action on your subsequent turns, you can move the hand up to 60 feet and then cause one of the following effects with it.",
   "Clenched Fist. The hand strikes one creature or object within 5 feet of it. Make a melee spell attack for the hand using your game statistics. On a hit, the target takes 4d8 force damage.",
   "Forceful Hand. The hand attempts to push a creature within 5 feet of it in a direction you choose. Make a check with the hand's Strength contested by the Strength (Athletics) check of the target. If the target is Medium or smaller, you have advantage on the check. If you succeed, the hand pushes the target up to 5 feet plus a number of feet equal to five times your spellcasting ability modifier. The hand moves with the target to remain within 5 feet of it.",
   "Grasping Hand. The hand attempts to grapple a Huge or smaller creature within 5 feet of it. You use the hand's Strength score to resolve the grapple. If the target is Medium or smaller, you have advantage on the check. While the hand is grappling the target, you can use a bonus action to have the hand crush it. When you do so, the target takes bludgeoning damage equal to 2d6 + your spellcasting ability modifier.",
   "Interposing Hand. The hand interposes itself between you and a creature you choose until you give the hand a different command. The hand moves to stay between you and the target, providing you with half cover against the target. The target can't move through the hand's space if its Strength score is less than or equal to the hand's Strength score. If its Strength score is higher than the hand's Strength score, the target can move toward you through the hand's space, but that space is difficult terrain for the target."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the damage from the clenched fist option increases by 2d8 and the damage from the grasping hand increases by 2d6 for each slot level above 5th.",
  "roll": {
   "attack": "melee",
   "damage": [
    {
     "dice": "4d8",
     "type": "force"
    }
   ],
   "upcast": "2d8",
   "note": "Rolls are for the Clenched Fist. Grasping Hand: 2d6 + your spellcasting ability modifier bludgeoning (+2d6 per slot level above 5th)."
  }
 },
 {
  "name": "Awaken",
  "level": 5,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "8 hours",
  "range": "Touch",
  "components": "V, S, M (an agate worth at least 1,000 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Druid"
  ],
  "text": [
   "After spending the casting time tracing magical pathways within a precious gemstone, you touch a Huge or smaller beast or plant. The target must have either no Intelligence score or an Intelligence of 3 or less. The target gains an Intelligence of 10. The target also gains the ability to speak one language you know. If the target is a plant, it gains the ability to move its limbs, roots, vines, creepers, and so forth, and it gains senses similar to a human's. Your GM chooses statistics appropriate for the awakened plant, such as the statistics for the awakened shrub or the awakened tree.",
   "The awakened beast or plant is charmed by you for 30 days or until you or your companions do anything harmful to it. When the charmed condition ends, the awakened creature chooses whether to remain friendly to you, based on how you treated it while it was charmed."
  ]
 },
 {
  "name": "Cloudkill",
  "level": 5,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You create a 20-foot-radius sphere of poisonous, yellow-green fog centered on a point you choose within range. The fog spreads around corners. It lasts for the duration or until strong wind disperses the fog, ending the spell. Its area is heavily obscured.",
   "When a creature enters the spell's area for the first time on a turn or starts its turn there, that creature must make a Constitution saving throw. The creature takes 5d8 poison damage on a failed save, or half as much damage on a successful one. Creatures are affected even if they hold their breath or don't need to breathe.",
   "The fog moves 10 feet away from you at the start of each of your turns, rolling along the surface of the ground. The vapors, being heavier than air, sink to the lowest level of the land, even pouring down openings."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the damage increases by 1d8 for each slot level above 5th.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "5d8",
     "type": "poison"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Commune",
  "level": 5,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Self",
  "components": "V, S, M (incense and a vial of holy or unholy water)",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You contact your deity or a divine proxy and ask up to three questions that can be answered with a yes or no. You must ask your questions before the spell ends. You receive a correct answer for each question.",
   "Divine beings aren't necessarily omniscient, so you might receive \"unclear\" as an answer if a question pertains to information that lies beyond the deity's knowledge. In a case where a one-word answer could be misleading or contrary to the deity's interests, the GM might offer a short phrase as an answer instead.",
   "If you cast the spell two or more times before finishing your next long rest, there is a cumulative 25 percent chance for each casting after the first that you get no answer. The GM makes this roll in secret."
  ]
 },
 {
  "name": "Commune with Nature",
  "level": 5,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Self",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "You briefly become one with nature and gain knowledge of the surrounding territory. In the outdoors, the spell gives you knowledge of the land within 3 miles of you. In caves and other natural underground settings, the radius is limited to 300 feet. The spell doesn't function where nature has been replaced by construction, such as in dungeons and towns.",
   "You instantly gain knowledge of up to three facts of your choice about any of the following subjects as they relate to the area: • terrain and bodies of water • prevalent plants, minerals, animals, or peoples • powerful celestials, fey, fiends, elementals, or undead • influence from other planes of existence • buildings",
   "For example, you could determine the location of powerful undead in the area, the location of major sources of safe drinking water, and the location of any nearby towns."
  ]
 },
 {
  "name": "Cone of Cold",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self (60-foot cone)",
  "components": "V, S, M (a small crystal or glass cone)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A blast of cold air erupts from your hands. Each creature in a 60-foot cone must make a Constitution saving throw. A creature takes 8d8 cold damage on a failed save, or half as much damage on a successful one.",
   "A creature killed by this spell becomes a frozen statue until it thaws."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the damage increases by 1d8 for each slot level above 5th.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "8d8",
     "type": "cold"
    }
   ],
   "upcast": "1d8"
  }
 },
 {
  "name": "Conjure Elemental",
  "level": 5,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "90 feet",
  "components": "V, S, M (burning incense for air, soft clay for earth, sulfur and phosphorus for fire, or water and sand for water)",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Druid",
   "Wizard"
  ],
  "text": [
   "You call forth an elemental servant. Choose an area of air, earth, fire, or water that fills a 10-foot cube within range. An elemental of challenge rating 5 or lower appropriate to the area you chose appears in an unoccupied space within 10 feet of it. For example, a fire elemental emerges from a bonfire, and an earth elemental rises up from the ground. The elemental disappears when it drops to 0 hit points or when the spell ends.",
   "The elemental is friendly to you and your companions for the duration. Roll initiative for the elemental, which has its own turns. It obeys any verbal commands that you issue to it (no action required by you). If you don't issue any commands to the elemental, it defends itself from hostile creatures but otherwise takes no actions.",
   "If your concentration is broken, the elemental doesn't disappear. Instead, you lose control of the elemental, it becomes hostile toward you and your companions, and it might attack. An uncontrolled elemental can't be dismissed by you, and it disappears 1 hour after you summoned it.",
   "The GM has the elemental's statistics."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the challenge rating increases by 1 for each slot level above 5th."
 },
 {
  "name": "Contact Other Plane",
  "level": 5,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 minute",
  "range": "Self",
  "components": "V",
  "duration": "1 minute",
  "concentration": false,
  "classes": [
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You mentally contact a demigod, the spirit of a long— dead sage, or some other mysterious entity from another plane. Contacting this extraplanar intelligence can strain or even break your mind. When you cast this spell, make a DC 15 Intelligence saving throw. On a failure, you take 6d6 psychic damage and are insane until you finish a long rest. While insane, you can't take actions, can't understand what other creatures say, can't read, and speak only in gibberish. A greater restoration spell cast on you ends this effect.",
   "On a successful save, you can ask the entity up to five questions. You must ask your questions before the spell ends. The GM answers each question with one word, such as \"yes,\" \"no,\" \"maybe,\" \"never,\" \"irrelevant,\" or \"unclear\" (if the entity doesn't know the answer to the question). If a one-word answer would be misleading, the GM might instead offer a short phrase as an answer."
  ],
  "roll": {
   "note": "You make a DC 15 Intelligence save; on a failure you take 6d6 psychic damage and are driven insane."
  }
 },
 {
  "name": "Contagion",
  "level": 5,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S",
  "duration": "7 days",
  "concentration": false,
  "classes": [
   "Cleric",
   "Druid"
  ],
  "text": [
   "Your touch inflicts disease. Make a melee spell attack against a creature within your reach. On a hit, you afflict the creature with a disease of your choice from any of the ones described below.",
   "At the end of each of the target's turns, it must make a Constitution saving throw. After failing three of these saving throws, the disease's effects last for the duration, and the creature stops making these saves. After succeeding on three of these saving throws, the creature recovers from the disease, and the spell ends.",
   "Since this spell induces a natural disease in its target, any effect that removes a disease or otherwise ameliorates a disease's effects apply to it.",
   "Blinding Sickness. Pain grips the creature's mind, and its eyes turn milky white. The creature has disadvantage on Wisdom checks and Wisdom saving throws and is blinded.",
   "Filth Fever. A raging fever sweeps through the creature's body. The creature has disadvantage on Strength checks, Strength saving throws, and attack rolls that use Strength.",
   "Flesh Rot. The creature's flesh decays. The creature has disadvantage on Charisma checks and vulnerability to all damage.",
   "Mindfire. The creature's mind becomes feverish. The creature has disadvantage on Intelligence checks and Intelligence saving throws, and the",
   "creature behaves as if under the effects of the confusion spell during combat.",
   "Seizure. The creature is overcome with shaking. The creature has disadvantage on Dexterity checks, Dexterity saving throws, and attack rolls that use Dexterity.",
   "Slimy Doom. The creature begins to bleed uncontrollably. The creature has disadvantage on Constitution checks and Constitution saving throws. In addition, whenever the creature takes damage, it is stunned until the end of its next turn."
  ],
  "roll": {
   "attack": "melee",
   "save": "con"
  }
 },
 {
  "name": "Creation",
  "level": 5,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "30 feet",
  "components": "V, S, M (a tiny piece of matter of the same type of the item you plan to create)",
  "duration": "Special",
  "concentration": false,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You pull wisps of shadow material from the Shadowfell to create a nonliving object of vegetable matter within range: soft goods, rope, wood, or something similar. You can also use this spell to create mineral objects such as stone, crystal, or metal. The object created must be no larger than a 5— foot cube, and the object must be of a form and material that you have seen before.",
   "The duration depends on the object's material. If the object is composed of multiple materials, use the shortest duration. Material Duration Vegetable matter 1 day Stone or crystal 12 hours Precious metals 1 hour Gems 10 minutes Adamantine or mithral 1 minute",
   "Using any material created by this spell as another spell's material component causes that spell to fail."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the cube increases by 5 feet for each slot level above 5th."
 },
 {
  "name": "Dispel Evil and Good",
  "level": 5,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S, M (holy water or powdered silver and iron)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Cleric",
   "Paladin"
  ],
  "text": [
   "Shimmering energy surrounds and protects you from fey, undead, and creatures originating from beyond the Material Plane. For the duration, celestials, elementals, fey, fiends, and undead have disadvantage on attack rolls against you.",
   "You can end the spell early by using either of the following special functions.",
   "Break Enchantment. As your action, you touch a creature you can reach that is charmed, frightened, or possessed by a celestial, an elemental, a fey, a fiend, or an undead. The creature you touch is no longer charmed, frightened, or possessed by such creatures.",
   "Dismissal. As your action, make a melee spell attack against a celestial, an elemental, a fey, a fiend, or an undead you can reach. On a hit, you attempt to drive the creature back to its home plane. The creature must succeed on a Charisma saving throw or be sent back to its home plane (if it isn't there already). If they aren't on their home plane, undead are sent to the Shadowfell, and fey are sent to the Feywild."
  ],
  "roll": {
   "attack": "melee",
   "save": "cha"
  }
 },
 {
  "name": "Dominate Person",
  "level": 5,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You attempt to beguile a humanoid that you can see within range. It must succeed on a Wisdom saving throw or be charmed by you for the duration. If you or creatures that are friendly to you are fighting it, it has advantage on the saving throw.",
   "While the target is charmed, you have a telepathic link with it as long as the two of you are on the same plane of existence. You can use this telepathic link to issue commands to the creature while you are conscious (no action required), which it does its best to obey. You can specify a simple and general course of action, such as \"Attack that creature,\" \"Run over there,\" or \"Fetch that object.\" If the creature completes the order and doesn't receive further direction from you, it defends and preserves itself to the best of its ability.",
   "You can use your action to take total and precise control of the target. Until the end of your next turn, the creature takes only the actions you choose, and doesn't do anything that you don't allow it to do. During this time you can also cause the creature to use a reaction, but this requires you to use your own reaction as well.",
   "Each time the target takes damage, it makes a new Wisdom saving throw against the spell. If the saving throw succeeds, the spell ends."
  ],
  "higher": "When you cast this spell using a 6th-level spell slot, the duration is concentration, up to 10 minutes. When you use a 7th-level spell slot, the duration is concentration, up to 1 hour. When you use a spell slot of 8th level or higher, the duration is concentration, up to 8 hours.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Dream",
  "level": 5,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "Special",
  "components": "V, S, M (a handful of sand, a dab of ink, and a writing quill plucked from a sleeping bird)",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "This spell shapes a creature's dreams. Choose a creature known to you as the target of this spell. The target must be on the same plane of existence as you. Creatures that don't sleep, such as elves, can't be contacted by this spell. You, or a willing creature you touch, enters a trance state, acting as a messenger. While in the trance, the messenger is aware of his or her surroundings, but can't take actions or move.",
   "If the target is asleep, the messenger appears in the target's dreams and can converse with the target as long as it remains asleep, through the duration of the spell. The messenger can also shape the environment of the dream, creating landscapes, objects, and other images. The messenger can emerge from the trance at any time, ending the effect of the spell early. The target recalls the dream perfectly upon waking. If the target is awake when you cast the spell, the messenger knows it, and can either end the trance (and the spell) or wait for the target to fall asleep, at which point the messenger appears in the target's dreams.",
   "You can make the messenger appear monstrous and terrifying to the target. If you do, the messenger can deliver a message of no more than ten words and then the target must make a Wisdom saving throw. On a failed save, echoes of the phantasmal monstrosity spawn a nightmare that lasts the duration of the target's sleep and prevents the target from gaining any benefit from that rest. In addition, when the target wakes up, it takes 3d6 psychic damage.",
   "If you have a body part, lock of hair, clipping from a nail, or similar portion of the target's body, the target makes its saving throw with disadvantage."
  ],
  "roll": {
   "save": "wis",
   "damage": [
    {
     "dice": "3d6",
     "type": "psychic"
    }
   ]
  }
 },
 {
  "name": "Flame Strike",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S, M (pinch of sulfur)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "A vertical column of divine fire roars down from the heavens in a location you specify. Each creature in a 10-foot-radius, 40-foot-high cylinder centered on a point within range must make a Dexterity saving throw. A creature takes 4d6 fire damage and 4d6 radiant damage on a failed save, or half as much damage on a successful one."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the fire damage or the radiant damage (your choice) increases by 1d6 for each slot level above 5th.",
  "roll": {
   "save": "dex",
   "damage": [
    {
     "dice": "4d6",
     "type": "fire"
    },
    {
     "dice": "4d6",
     "type": "radiant"
    }
   ],
   "upcast": "1d6"
  }
 },
 {
  "name": "Geas",
  "level": 5,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "60 feet",
  "components": "V",
  "duration": "30 days",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Paladin",
   "Wizard"
  ],
  "text": [
   "You place a magical command on a creature that you can see within range, forcing it to carry out some service or refrain from some action or course of activity as you decide. If the creature can understand you, it must succeed on a Wisdom saving throw or become charmed by you for the duration. While the creature is charmed by you, it takes 5d10 psychic damage each time it acts in a manner directly counter to your instructions, but no more than once each day. A creature that can't understand you is unaffected by the spell.",
   "You can issue any command you choose, short of an activity that would result in certain death. Should you issue a suicidal command, the spell ends.",
   "You can end the spell early by using an action to dismiss it. A remove curse, greater restoration, or wish spell also ends it."
  ],
  "higher": "When you cast this spell using a spell slot of 7th or 8th level, the duration is 1 year. When you cast this spell using a spell slot of 9th level, the spell lasts until it is ended by one of the spells mentioned above.",
  "roll": {
   "save": "wis",
   "note": "The target takes 5d10 psychic damage each time it acts against your instructions (once per day)."
  }
 },
 {
  "name": "Greater Restoration",
  "level": 5,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Touch",
  "components": "V, S, M (diamond dust worth at least 100 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid"
  ],
  "text": [
   "You imbue a creature you touch with positive energy to undo a debilitating effect. You can reduce the target's exhaustion level by one, or end one of the following effects on the target: • One effect that charmed or petrified the target • One curse, including the target's attunement to a cursed magic item • Any reduction to one of the target's ability scores • One effect reducing the target's hit point maximum"
  ]
 },
 {
  "name": "Hallow",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "24 hours",
  "range": "Touch",
  "components": "V, S, M (herbs, oils, and incense worth at least 1,000 gp, which the spell consumes)",
  "duration": "Until dispelled",
  "concentration": false,
  "classes": [
   "Cleric"
  ],
  "text": [
   "You touch a point and infuse an area around it with holy (or unholy) power. The area can have a radius up to 60 feet, and the spell fails if the radius includes an area already under the effect a hallow spell. The affected area is subject to the following effects.",
   "First, celestials, elementals, fey, fiends, and undead can't enter the area, nor can such creatures charm, frighten, or possess creatures within it. Any creature charmed, frightened, or possessed by such a creature is no longer charmed, frightened, or possessed upon entering the area. You can exclude one or more of those types of creatures from this effect.",
   "Second, you can bind an extra effect to the area. Choose the effect from the following list, or choose an effect offered by the GM. Some of these effects apply to creatures in the area; you can designate whether the effect applies to all creatures, creatures that follow a specific deity or leader, or creatures of a specific sort, such as orcs or trolls. When a creature that would be affected enters the spell's area for the first time on a turn or starts its turn there, it can make a Charisma saving throw. On a success, the creature ignores the extra effect until it leaves the area.",
   "Courage. Affected creatures can't be frightened while in the area.",
   "Darkness. Darkness fills the area. Normal light, as well as magical light created by spells of a lower level than the slot you used to cast this spell, can't illuminate the area.",
   "Daylight. Bright light fills the area. Magical darkness created by spells of a lower level than the slot you used to cast this spell can't extinguish the light.",
   "Energy Protection. Affected creatures in the area have resistance to one damage type of your choice, except for bludgeoning, piercing, or slashing.",
   "Energy Vulnerability. Affected creatures in the area have vulnerability to one damage type of your choice, except for bludgeoning, piercing, or slashing.",
   "Everlasting Rest. Dead bodies interred in the area can't be turned into undead.",
   "Extradimensional Interference. Affected creatures can't move or travel using teleportation or by extradimensional or interplanar means.",
   "Fear. Affected creatures are frightened while in the area.",
   "Silence. No sound can emanate from within the area, and no sound can reach into it.",
   "Tongues. Affected creatures can communicate with any other creature in the area, even if they don't share a common language."
  ],
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Hold Monster",
  "level": 5,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "90 feet",
  "components": "V, S, M (a small, straight piece of iron)",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Sorcerer",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "Choose a creature that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. This spell has no effect on undead. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the spell ends on the target."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, you can target one additional creature for each slot level above 5th. The creatures must be within 30 feet of each other when you target them.",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Insect Plague",
  "level": 5,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "300 feet",
  "components": "V, S, M (a few grains of sugar, some kernels of grain, and a smear of fat)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Cleric",
   "Druid",
   "Sorcerer"
  ],
  "text": [
   "Swarming, biting locusts fill a 20-foot-radius sphere centered on a point you choose within range. The sphere spreads around corners. The sphere remains for the duration, and its area is lightly obscured. The sphere's area is difficult terrain.",
   "When the area appears, each creature in it must make a Constitution saving throw. A creature takes 4d10 piercing damage on a failed save, or half as much damage on a successful one. A creature must also make this saving throw when it enters the spell's area for the first time on a turn or ends its turn there."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the damage increases by 1d10 for each slot level above 5th.",
  "roll": {
   "save": "con",
   "damage": [
    {
     "dice": "4d10",
     "type": "piercing"
    }
   ],
   "upcast": "1d10"
  }
 },
 {
  "name": "Legend Lore",
  "level": 5,
  "school": "divination",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "Self",
  "components": "V, S, M (incense worth at least 250 gp, which the spell consumes, and four ivory strips worth at least 50 gp each)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Wizard"
  ],
  "text": [
   "Name or describe a person, place, or object. The spell brings to your mind a brief summary of the significant lore about the thing you named. The lore might consist of current tales, forgotten stories, or even secret lore that has never been widely known. If the thing you named isn't of legendary importance, you gain no information. The more information you already have about the thing, the more precise and detailed the information you receive is.",
   "The information you learn is accurate but might be couched in figurative language. For example, if you have a mysterious magic axe on hand, the spell might yield this information: \"Woe to the evildoer whose hand touches the axe, for even the haft slices the hand of the evil ones. Only a true Child of Stone, lover and beloved of Moradin, may awaken the true powers of the axe, and only with the sacred word Rudnogg on the lips.\""
  ]
 },
 {
  "name": "Mass Cure Wounds",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid"
  ],
  "text": [
   "A wave of healing energy washes out from a point of your choice within range. Choose up to six creatures in a 30-foot-radius sphere centered on that point. Each target regains hit points equal to 3d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
  ],
  "higher": "When you cast this spell using a spell slot of 6th level or higher, the healing increases by 1d8 for each slot level above 5th.",
  "roll": {
   "heal": {
    "dice": "3d8",
    "addMod": true
   },
   "upcast": "1d8"
  }
 },
 {
  "name": "Mislead",
  "level": 5,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "S",
  "duration": "Concentration, up to 1 hour",
  "concentration": true,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "You become invisible at the same time that an illusory double of you appears where you are standing. The double lasts for the duration, but the invisibility ends if you attack or cast a spell.",
   "You can use your action to move your illusory double up to twice your speed and make it gesture, speak, and behave in whatever way you choose.",
   "You can see through its eyes and hear through its ears as if you were located where it is. On each of your turns as a bonus action, you can switch from using its senses to using your own, or back again. While you are using its senses, you are blinded and deafened in regard to your own surroundings."
  ]
 },
 {
  "name": "Modify Memory",
  "level": 5,
  "school": "enchantment",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Bard",
   "Wizard"
  ],
  "text": [
   "You attempt to reshape another creature's memories. One creature that you can see must make a Wisdom saving throw. If you are fighting the creature, it has advantage on the saving throw. On a failed save, the target becomes charmed by you for the duration. The charmed target is incapacitated and unaware of its surroundings, though it can still hear you. If it takes any damage or is targeted by another spell, this spell ends, and none of the target's memories are modified.",
   "While this charm lasts, you can affect the target's memory of an event that it experienced within the last 24 hours and that lasted no more than 10 minutes. You can permanently eliminate all memory of the event, allow the target to recall the event with perfect clarity and exacting detail, change its memory of the details of the event, or create a memory of some other event.",
   "You must speak to the target to describe how its memories are affected, and it must be able to understand your language for the modified memories to take root. Its mind fills in any gaps in the details of your description. If the spell ends before you have finished describing the modified memories, the creature's memory isn't altered. Otherwise, the modified memories take hold when the spell ends.",
   "A modified memory doesn't necessarily affect how a creature behaves, particularly if the memory contradicts the creature's natural inclinations, alignment, or beliefs. An illogical modified memory, such as implanting a memory of how much the creature enjoyed dousing itself in acid, is dismissed, perhaps as a bad dream. The GM might deem a modified memory too nonsensical to affect a creature in a significant manner.",
   "A remove curse or greater restoration spell cast on the target restores the creature's true memory."
  ],
  "higher": "If you cast this spell using a spell slot of 6th level or higher, you can alter the target's memories of an event that took place up to 7 days ago (6th level), 30 days ago (7th level), 1 year ago (8th level), or any time in the creature's past (9th level).",
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Passwall",
  "level": 5,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (a pinch of sesame seeds)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "A passage appears at a point of your choice that you can see on a wooden, plaster, or stone surface (such as a wall, a ceiling, or a floor) within range, and lasts for the duration. You choose the opening's dimensions: up to 5 feet wide, 8 feet tall, and 20 feet deep. The passage creates no instability in a structure surrounding it.",
   "When the opening disappears, any creatures or objects still in the passage created by the spell are safely ejected to an unoccupied space nearest to the surface on which you cast the spell."
  ]
 },
 {
  "name": "Planar Binding",
  "level": 5,
  "school": "abjuration",
  "ritual": false,
  "castingTime": "1 hour",
  "range": "60 feet",
  "components": "V, S, M (a jewel worth at least 1,000 gp, which the spell consumes)",
  "duration": "24 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Wizard"
  ],
  "text": [
   "With this spell, you attempt to bind a celestial, an elemental, a fey, or a fiend to your service. The creature must be within range for the entire casting of the spell. (Typically, the creature is first summoned into the center of an inverted magic circle in order to keep it trapped while this spell is cast.) At the completion of the casting, the target must make a Charisma saving throw. On a failed save, it is bound to serve you for the duration. If the creature was summoned or created by another spell, that spell's duration is extended to match the duration of this spell.",
   "A bound creature must follow your instructions to the best of its ability. You might command the creature to accompany you on an adventure, to guard a location, or to deliver a message. The creature obeys the letter of your instructions, but if the creature is hostile to you, it strives to twist your words to achieve its own objectives. If the creature carries out your instructions completely before the spell ends, it travels to you to report this fact if you are on the same plane of existence. If you are on a different plane of existence, it returns to the place where you bound it and remains there until the spell ends."
  ],
  "higher": "When you cast this spell using a spell slot of a higher level, the duration increases to 10 days with a 6th-level slot, to 30 days with a 7th— level slot, to 180 days with an 8th-level slot, and to a year and a day with a 9th-level spell slot.",
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Raise Dead",
  "level": 5,
  "school": "necromancy",
  "ritual": false,
  "castingTime": "1 hour",
  "range": "Touch",
  "components": "V, S, M (a diamond worth at least 500 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Bard",
   "Cleric",
   "Paladin"
  ],
  "text": [
   "You return a dead creature you touch to life, provided that it has been dead no longer than 10 days. If the creature's soul is both willing and at liberty to rejoin the body, the creature returns to life with 1 hit point.",
   "This spell also neutralizes any poisons and cures nonmagical diseases that affected the creature at the time it died. This spell doesn't, however, remove magical diseases, curses, or similar effects; if these aren't first removed prior to casting the spell, they take effect when the creature returns to life. The spell can't return an undead creature to life.",
   "This spell closes all mortal wounds, but it doesn't restore missing body parts. If the creature is lacking body parts or organs integral for its survival-its head, for instance-the spell automatically fails.",
   "Coming back from the dead is an ordeal. The target takes a -4 penalty to all attack rolls, saving throws, and ability checks. Every time the target finishes a long rest, the penalty is reduced by 1 until it disappears."
  ]
 },
 {
  "name": "Reincarnate",
  "level": 5,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 hour",
  "range": "Touch",
  "components": "V, S, M (rare oils and unguents worth at least 1,000 gp, which the spell consumes)",
  "duration": "Instantaneous",
  "concentration": false,
  "classes": [
   "Druid"
  ],
  "text": [
   "You touch a dead humanoid or a piece of a dead humanoid. Provided that the creature has been dead no longer than 10 days, the spell forms a new adult body for it and then calls the soul to enter that body. If the target's soul isn't free or willing to do so, the spell fails.",
   "The magic fashions a new body for the creature to inhabit, which likely causes the creature's race to change. The GM rolls a d100 and consults the following table to determine what form the creature takes when restored to life, or the GM chooses a form. d100 Race 01•04 Dragonborn 05•13 Dwarf, hill 14•21 Dwarf, mountain 22•25 Elf, dark 26•34 Elf, high 35•42 Elf, wood 43•46 Gnome, forest 47•52 Gnome, rock 53•56 Half-elf 57•60 Half-orc 61•68 Halfling, lightfoot 69•76 Halfling, stout 77•96 Human 97•00 Tiefling",
   "The reincarnated creature recalls its former life and experiences. It retains the capabilities it had in its original form, except it exchanges its original race for the new one and changes its racial traits accordingly."
  ]
 },
 {
  "name": "Scrying",
  "level": 5,
  "school": "divination",
  "ritual": false,
  "castingTime": "10 minutes",
  "range": "Self",
  "components": "V, S, M (a focus worth at least 1,000 gp, such as a crystal ball, a silver mirror, or a font filled with holy water)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Bard",
   "Cleric",
   "Druid",
   "Warlock",
   "Wizard"
  ],
  "text": [
   "You can see and hear a particular creature you choose that is on the same plane of existence as you. The target must make a Wisdom saving throw, which is modified by how well you know the target and the sort of physical connection you have to it. If a target knows you're casting this spell, it can fail the saving throw voluntarily if it wants to be observed. Knowledge Secondhand (you have heard of the target) Firsthand (you have met the target) Familiar (you know the target well) Connection Likeness or picture Possession or garment Body part, lock of hair, bit of nail, or the like",
   "Save Modifier +5 +0 -5 Save Modifier -2 -4 -10",
   "On a successful save, the target isn't affected, and you can't use this spell against it again for 24 hours.",
   "On a failed save, the spell creates an invisible sensor within 10 feet of the target. You can see and hear through the sensor as if you were there. The sensor moves with the target, remaining within 10 feet of it for the duration. A creature that can see invisible objects sees the sensor as a luminous orb about the size of your fist.",
   "Instead of targeting a creature, you can choose a location you have seen before as the target of this spell. When you do, the sensor appears at that location and doesn't move."
  ],
  "roll": {
   "save": "wis"
  }
 },
 {
  "name": "Seeming",
  "level": 5,
  "school": "illusion",
  "ritual": false,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S",
  "duration": "8 hours",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "This spell allows you to change the appearance of any number of creatures that you can see within range. You give each target you choose a new, illusory appearance. An unwilling target can make a Charisma saving throw, and if it succeeds, it is unaffected by this spell.",
   "The spell disguises physical appearance as well as clothing, armor, weapons, and equipment. You can make each creature seem 1 foot shorter or taller and appear thin, fat, or in between. You can't change a target's body type, so you must choose a form that has the same basic arrangement of limbs. Otherwise, the extent of the illusion is up to you. The spell lasts for the duration, unless you use your action to dismiss it sooner.",
   "The changes wrought by this spell fail to hold up to physical inspection. For example, if you use this spell to add a hat to a creature's outfit, objects pass through the hat, and anyone who touches it would feel nothing or would feel the creature's head and hair. If you use this spell to appear thinner than you are, the hand of someone who reaches out to touch you would bump into you while it was seemingly still in midair.",
   "A creature can use its action to inspect a target and make an Intelligence (Investigation) check against your spell save DC. If it succeeds, it becomes aware that the target is disguised."
  ],
  "roll": {
   "save": "cha"
  }
 },
 {
  "name": "Telekinesis",
  "level": 5,
  "school": "transmutation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "60 feet",
  "components": "V, S",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "You gain the ability to move or manipulate creatures or objects by thought. When you cast the spell, and as your action each round for the duration, you can exert your will on one creature or object that you can see within range, causing the appropriate effect below. You can affect the same target round after round, or choose a new one at any time. If you switch targets, the prior target is no longer affected by the spell.",
   "Creature. You can try to move a Huge or smaller creature. Make an ability check with your spellcasting ability contested by the creature's Strength check. If you win the contest, you move the creature up to 30 feet in any direction, including upward but not beyond the range of this spell. Until the end of your next turn, the creature is restrained in your telekinetic grip. A creature lifted upward is suspended in mid-air.",
   "On subsequent rounds, you can use your action to attempt to maintain your telekinetic grip on the creature by repeating the contest.",
   "Object. You can try to move an object that weighs up to 1,000 pounds. If the object isn't being worn or carried, you automatically move it up to 30 feet in any direction, but not beyond the range of this spell.",
   "If the object is worn or carried by a creature, you must make an ability check with your spellcasting ability contested by that creature's Strength check. If you succeed, you pull the object away from that creature and can move it up to 30 feet in any direction but not beyond the range of this spell.",
   "You can exert fine control on objects with your telekinetic grip, such as manipulating a simple tool, opening a door or a container, stowing or retrieving an item from an open container, or pouring the contents from a vial."
  ]
 },
 {
  "name": "Telepathic Bond",
  "level": 5,
  "school": "divination",
  "ritual": true,
  "castingTime": "1 action",
  "range": "30 feet",
  "components": "V, S, M (pieces of eggshell from two different kinds of creatures)",
  "duration": "1 hour",
  "concentration": false,
  "classes": [
   "Wizard"
  ],
  "text": [
   "You forge a telepathic link among up to eight willing creatures of your choice within range, psychically linking each creature to all the others for the duration. Creatures with Intelligence scores of 2 or less aren't affected by this spell.",
   "Until the spell ends, the targets can communicate telepathically through the bond whether or not they have a common language. The communication is possible over any distance, though it can't extend to other planes of existence."
  ]
 },
 {
  "name": "Teleportation Circle",
  "level": 5,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 minute",
  "range": "10 feet",
  "components": "V, M (rare chalks and inks infused with precious gems with 50 gp, which the spell consumes)",
  "duration": "1 round",
  "concentration": false,
  "classes": [
   "Bard",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "As you cast the spell, you draw a 10-foot-diameter circle on the ground inscribed with sigils that link your location to a permanent teleportation circle of your choice whose sigil sequence you know and that is on the same plane of existence as you. A shimmering portal opens within the circle you drew and remains open until the end of your next turn. Any creature that enters the portal instantly appears within 5 feet of the destination circle or in the nearest unoccupied space if that space is occupied.",
   "Many major temples, guilds, and other important places have permanent teleportation circles inscribed somewhere within their confines. Each such circle includes a unique sigil sequence-a string of magical runes arranged in a particular pattern. When you first gain the ability to cast this spell, you learn the sigil sequences for two destinations on the Material Plane, determined by the GM. You can learn additional sigil sequences during your adventures. You can commit a new sigil sequence to memory after studying it for 1 minute.",
   "You can create a permanent teleportation circle by casting this spell in the same location every day for",
   "one year. You need not use the circle to teleport when you cast the spell in this way."
  ]
 },
 {
  "name": "Tree Stride",
  "level": 5,
  "school": "conjuration",
  "ritual": false,
  "castingTime": "1 action",
  "range": "Self",
  "components": "V, S",
  "duration": "Concentration, up to 1 minute",
  "concentration": true,
  "classes": [
   "Druid",
   "Ranger"
  ],
  "text": [
   "You gain the ability to enter a tree and move from inside it to inside another tree of the same kind within 500 feet. Both trees must be living and at least the same size as you. You must use 5 feet of movement to enter a tree. You instantly know the location of all other trees of the same kind within 500 feet and, as part of the move used to enter the tree, can either pass into one of those trees or step out of the tree you're in. You appear in a spot of your choice within 5 feet of the destination tree, using another 5 feet of movement. If you have no movement left, you appear within 5 feet of the tree you entered.",
   "You can use this transportation ability once per round for the duration. You must end each turn outside a tree."
  ]
 },
 {
  "name": "Wall of Force",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a pinch of powder made by crushing a clear gemstone)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Wizard"
  ],
  "text": [
   "An invisible wall of force springs into existence at a point you choose within range. The wall appears in any orientation you choose, as a horizontal or vertical barrier or at an angle. It can be free floating or resting on a solid surface. You can form it into a hemispherical dome or a sphere with a radius of up to 10 feet, or you can shape a flat surface made up of ten 10-foot-by-10-foot panels. Each panel must be contiguous with another panel. In any form, the wall is 1/4 inch thick. It lasts for the duration. If the wall cuts through a creature's space when it appears, the creature is pushed to one side of the wall (your choice which side).",
   "Nothing can physically pass through the wall. It is immune to all damage and can't be dispelled by dispel magic. A disintegrate spell destroys the wall instantly, however. The wall also extends into the Ethereal Plane, blocking ethereal travel through the wall."
  ]
 },
 {
  "name": "Wall of Stone",
  "level": 5,
  "school": "evocation",
  "ritual": false,
  "castingTime": "1 action",
  "range": "120 feet",
  "components": "V, S, M (a small block of granite)",
  "duration": "Concentration, up to 10 minutes",
  "concentration": true,
  "classes": [
   "Druid",
   "Sorcerer",
   "Wizard"
  ],
  "text": [
   "A nonmagical wall of solid stone springs into existence at a point you choose within range. The wall is 6 inches thick and is composed of ten 10-foot— by-10-foot panels. Each panel must be contiguous with at least one other panel. Alternatively, you can create 10-foot-by-20-foot panels that are only 3 inches thick.",
   "If the wall cuts through a creature's space when it appears, the creature is pushed to one side of the wall (your choice). If a creature would be surrounded on all sides by the wall (or the wall and another solid surface), that creature can make a Dexterity saving throw. On a success, it can use its reaction to move up to its speed so that it is no longer enclosed by the wall.",
   "The wall can have any shape you desire, though it can't occupy the same space as a creature or object. The wall doesn't need to be vertical or rest on any firm foundation. It must, however, merge with and be solidly supported by existing stone. Thus, you can use this spell to bridge a chasm or create a ramp.",
   "If you create a span greater than 20 feet in length, you must halve the size of each panel to create supports. You can crudely shape the wall to create crenellations, battlements, and so on.",
   "The wall is an object made of stone that can be damaged and thus breached. Each panel has AC 15 and 30 hit points per inch of thickness. Reducing a panel to 0 hit points destroys it and might cause connected panels to collapse at the GM's discretion.",
   "If you maintain your concentration on this spell for its whole duration, the wall becomes permanent and can't be dispelled. Otherwise, the wall disappears when the spell ends."
  ],
  "roll": {
   "save": "dex"
  }
 }
];
