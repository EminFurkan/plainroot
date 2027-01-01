// Every style of film: its name, its lines, and what it needs.
const many = (n) => n.toLocaleString("en-US");
const close = (why) => ["love", "valentine", "miss"].includes(why);

// head: the headline while this style plays. bare: works without a photo. night: light writing on a dark ground. lines(count, why) gives both captions and the small line on the card.
export const LOOKS = {
  flowers: { head: "Turn a photo into 12,000 flowers", name: "Flowers", verb: "Make it bloom", lines: (n) => ["I couldn’t pick one flower.", "So I picked them all.", `${many(n)} flowers, only one you`] },
  bouquet: { head: "Send a bouquet that never wilts", name: "Bouquet", go: "Make a bouquet", verb: "Tie the bouquet", bare: true, lines: () => ["No vase, no water.", "They just stay.", "picked one by one"] },
  butterflies: { head: "Turn a photo into 8,000 butterflies", name: "Butterflies", lines: (n, why) => (close(why) ? ["You give me butterflies.", `About ${many(n)} of them.`, `${many(n)} butterflies, all your fault`] : ["Someone told the butterflies.", `All ${many(n)} of them came.`, `${many(n)} butterflies, here for you`]) },
  words: { head: "Write a face in your own words", name: "Your words", night: true, lines: (n) => (n > 600 ? ["I only had one thing to say.", `So I wrote it ${many(n)} times.`, "and I mean every one"] : ["I had a few things to tell you.", `So I wrote them ${many(n)} times.`, "and I mean every word"]) },
  hearts: { head: "Turn a photo into 10,000 hearts", name: "Hearts", lines: (n) => ["One heart wasn’t enough.", `So here are ${many(n)}.`, `${many(n)} hearts, all yours`] },
  diamonds: { head: "Turn a photo into 11,000 diamonds", name: "Diamonds", night: true, lines: (n) => ["I couldn’t afford one diamond.", `So I got you ${many(n)}.`, `${many(n)} diamonds, no receipt`] },
  stars: { head: "Find a face in 11,000 stars", name: "Stars", night: true, lines: (n) => ["I looked up last night.", "And there you were.", `${many(n)} stars, only one you`] },
  confetti: { head: "Turn a photo into a confetti party", name: "Confetti", lines: (n) => ["One piece of confetti looked lonely.", `So I threw in ${many(n)} more.`, `${many(n)} pieces, no sweeping up`] },
  heart: { head: "Say I love you in 60 languages", name: "Languages", go: "Make this heart", bare: true, night: true, lines: (n) => ["I wanted to say it properly.", `So I said it in ${n} languages.`, "in any language"] },
  photos: { head: "Turn all your photos into one face", name: "Photos", night: true, lines: (n) => (n > 1 ? ["Every good day this year", "had you in it.", `${many(n)} photos, one favorite`] : ["I looked at this photo once.", "And then a few more times.", "14,400 looks, still not enough"]) },
};
export const ORDER = Object.keys(LOOKS);

export const WHY = {
  birthday: { label: "Birthday", card: (n) => (n ? `Happy birthday, ${n}` : "Happy birthday"), words: (n) => (n ? `Happy birthday, ${n}!` : "Happy birthday!") },
  love: { label: "Love", card: (n) => (n ? `I love you, ${n}` : "I love you"), words: (n) => (n ? `I love you, ${n}.` : "I love you.") },
  valentine: { label: "Valentine’s", card: (n) => (n ? `Be my Valentine, ${n}` : "Be my Valentine"), words: (n) => (n ? `Be mine, ${n}.` : "Be mine.") },
  thanks: { label: "Thank you", card: (n) => (n ? `Thank you, ${n}` : "Thank you"), words: (n) => (n ? `Thank you, ${n}.` : "Thank you.") },
  miss: { label: "Miss you", card: (n) => (n ? `I miss you, ${n}` : "I miss you"), words: (n) => (n ? `I miss you, ${n}.` : "I miss you.") },
  sorry: { label: "Sorry", card: (n) => (n ? `I’m sorry, ${n}` : "I’m sorry"), words: (n) => (n ? `I’m sorry, ${n}.` : "I’m sorry.") },
};
