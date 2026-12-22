// The Markt of Bruges: when you can go, who you can talk to and what you can look at.
// The 3D scene is in scene.js next to this file and is only downloaded when it is needed.
// says(s, r) returns [what they say, what it changes]. A thing's key is also its fact in content/facts.
export default {
  id: 'bruges', order: 1, town: 'bruges', name: 'Bruges', sub: 'The market, early', sound: 'bruges', bell: 147,
  open: s => s.lands.flanders.own, facts: ['market'],
  // how the scene looks this turn
  state: s => { const u = s.lands.flanders.unrest; return { trade: Math.max(.08, 1 - u / 95), unrest: u / 100, rain: s.season % 2 ? .8 : .35 } },
  hello: s => { const u = s.lands.flanders.unrest; return u > 60 ? 'Half the stalls are shut. People look away.' : u > 35 ? 'A fair crowd, though not a cheerful one.' : 'The market is full, and so are the purses.' },
  people: {
    merchant: { name: 'A wool merchant', button: 'Talk to the merchant',
      says: s => s.rel.england < -10 ? ['Wool? From England? I could get you a unicorn sooner, sir. Make friends across the water and I shall make you rich.', { rel: { england: 3 } }]
        : s.lands.flanders.unrest > 55 ? ['I am moving my cash box to Antwerp. Nothing personal. It is just that my windows are made of glass.', { gold: 2 }]
        : ['Business is so good that I have begun complaining about small things. Here, for the harbour chapel. No, for you, then.', { gold: 5 }] },
    weaver: { name: 'A weaver', button: 'Talk to the weaver',
      says: s => s.ghent.revolt ? ['My brother is in Ghent, behind the wall. He is not a rebel, he is a dyer. If you see a man with blue hands, please do not shoot at him.', { ghent: -4, unrest: { flanders: -2 } }]
        : s.lands.flanders.unrest > 45 ? ['They have put up a new tax and taken down a good foreman. If I were count, I should come and stand here more often. Oh.', { unrest: { flanders: -6 } }]
        : ['My daughter is learning the broad loom. It takes two people who do not hate each other. That is the whole secret of cloth.', { unrest: { flanders: -4 }, authority: 1 }] },
    fishwife: { name: 'A fishwife', button: 'Talk to the fishwife',
      says: (s, r) => !s.rival.hidden && s.rival.power > 20 ? [`A man was buying drinks for soldiers at the Crane last night. Good boots, ${s.people.rival.name.split(' ').pop()} badge under the cloak. He tipped too much. Honest people never do.`, { rival: -5 }]
        : s.traitor && r.chance(.6) ? ['Your steward sends a boy to the south gate every Thursday, with a letter, and the boy comes back with new shoes. I only sell herring, but I can count shoes.', { flag: 'hint' }]
        : ['Fresh this morning! Well, yesterday morning. For you, sir, this morning.', { supplies: 3 }] },
    friar: { name: 'A friar', button: 'Talk to the friar',
      says: s => s.lands.artois.unrest > 40 ? ['They are hungry in Arras. I have written to the bishop, who has written to me. Perhaps we should have written to a baker.', { unrest: { artois: -8 } }]
        : s.people.margaret.alive && s.people.margaret.op < 30 ? ['The countess comes to the chapel when you are away. She lights one candle, and she argues with it. Go home a little early today.', { op: { margaret: 9 } }]
        : ['You walk about without a guard. Either you trust them, or you have not been paying attention. God is fond of both.', { authority: 2 }] }
  },
  things: {
    belfry: { button: 'Look at the belfry' }, halls: { button: 'Look at the halls' }, waterhalle: { button: 'Look at the Waterhalle' }, chapel: { button: 'Look at the chapel' },
    houses: { button: 'Look at the houses' }, cloth: { button: 'Look at the cloth' }, canal: { button: 'Look at the canal' }
  }
}
