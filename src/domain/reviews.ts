/** Sample reviews written for the demo. Averages are computed from these, never typed in. */
export interface Review { stars: 1 | 2 | 3 | 4 | 5; by: string; text: string }

const r = (stars: Review['stars'], by: string, text: string): Review => ({ stars, by, text });

const reviews: Record<string, Review[]> = {
  'market-day-dress': [r(5, 'Demo shopper T.', 'The dye is deeper in person and the sleeves keep their shape.'), r(4, 'Demo shopper L.', 'Lovely cotton. I would have liked pockets.'), r(5, 'Demo shopper R.', 'Square neck sits flat all day.')],
  'sundown-gown': [r(5, 'Demo shopper A.', 'The colour change has no visible join.'), r(4, 'Demo shopper M.', 'Long. I wore it with heels.')],
  'raffia-carryall': [r(5, 'Demo shopper K.', 'Stands up on its own, as promised.'), r(4, 'Demo shopper J.', 'Handles were stiff for the first week.'), r(5, 'Demo shopper S.', 'Fits a full market run.')],
  'loop-runner': [r(4, 'Demo shopper D.', 'Very light. The laces do stay tied.'), r(3, 'Demo shopper P.', 'Nice colours, but the foam is soft for long walks.')],
  'tide-trousers': [r(5, 'Demo shopper N.', 'Springs back after a long train ride.'), r(4, 'Demo shopper E.', 'I let the hem down and it was easy.')],
  'yard-jeans': [r(4, 'Demo shopper W.', 'Stiff at first, then very good.')],
  'sunfan-earrings': [r(5, 'Demo shopper C.', 'Lighter than they look.'), r(5, 'Demo shopper B.', 'The stones catch evening light.')],
  'weft-phone-case': [r(4, 'Demo shopper H.', 'Great grip. A little chunky.'), r(5, 'Demo shopper V.', 'The weave texture is the best part.')],
  'weavers-stool': [r(5, 'Demo shopper G.', 'Solid, no wobble at all.'), r(4, 'Demo shopper F.', 'Took ten days, worth it.')],
  'afterglow-baguette': [r(4, 'Demo shopper Z.', 'Small, but it holds what it says it holds.')],
};

export const reviewsFor = (productId: string): Review[] => reviews[productId] ?? [];
export const averageStars = (list: Review[]) => (list.length ? list.reduce((s, x) => s + x.stars, 0) / list.length : null);
