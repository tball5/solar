/* Dates worth visiting. body: what to fly to (none = the whole system). au: show this many AU around it, at true distances. */
export const MOMENTS = [
  { n: 'Apollo 11 lands', at: '1969-07-20T20:17Z', body: 'Earth', text: 'The Eagle touches down in the Sea of Tranquility. The moon is drawn where it was at that minute, a waxing crescent in the evening sky.', facts: ['moon'] },
  { n: 'Voyager 2 launches', at: '1977-08-20T14:29Z', text: 'The outer planets were lining up in a way that happens about once in 175 years, letting one spacecraft swing past Jupiter, Saturn, Uranus and Neptune in turn. Speed time up and watch Saturn, Uranus and Neptune bunch together through the 1980s.' },
  { n: 'Halley\u2019s last visit', at: '1986-02-09T11:00Z', body: 'Halley', au: 3, text: 'Closest to the sun, inside the orbit of Venus. Earth was almost on the far side of the sun, which is why this was a poor visit to watch from home.', facts: ['sun', 'earth'] },
  { n: 'Voyager 2 at Neptune', at: '1989-08-25T03:56Z', body: 'Neptune', text: 'The last stop of the grand tour, twelve years after launch, and still the only visit any spacecraft has made to Neptune.', facts: ['sun', 'earth'] },
  { n: 'Halley returns', at: '2061-07-28T19:00Z', body: 'Halley', au: 3, text: 'The comet\u2019s next closest approach to the sun. This time Earth is on the same side, so it should be a far better show than 1986.', facts: ['sun', 'earth'] }
];
