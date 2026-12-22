// Short lines for the shared voice. They name what the child can do, or the
// picture that is finished. None of them is praise, and none is long enough
// to be cut off by the system voice.

const PEOPLE = ['audrey', 'mia', 'daddy', 'mommy', 'luke'];

export function tipLine(tip) {
  if (tip === 'turn') return { who: 'mia', text: 'Tap the shape to turn it.' };
  if (tip === 'peek') return { who: 'mommy', text: 'Peek at the little card.' };
  return { who: 'audrey', text: 'Drag the shape to where it fits.' };
}

/** A quiet label for the finished picture, spoken by one of the family. */
export function madeLine(level) {
  const name = String(level?.name || 'picture').replace(/\s+/g, ' ').trim();
  const index = Math.abs(Number(level?.id) || 0) % PEOPLE.length;
  return { who: PEOPLE[index], text: `The ${name}.` };
}

export const LINE_PEOPLE = PEOPLE;
