// Founding seats: what `founding_athlete_count` (Redis) means to the public.
//
// The counter only goes up; it is the last founding number issued. Some of those numbers hold
// no founding athlete: test signups, deleted contacts and failed submits (audited against Loops
// 2027-01-01). They are not claimed seats, so the public count leaves them out.
const FOUNDING_LIMIT = 100;
const VOID_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 19, 20, 21, 22];

// Seats actually held, 0..100.
function claimedSeats(counter) {
  return Math.min(FOUNDING_LIMIT, Math.max(0, Number(counter ?? 0) - VOID_NUMBERS.length));
}

// Founding number for a counter value, or null once all 100 seats are held. Past #100 the
// void numbers are used, so no one is told they are #101 of 100.
function foundingNumber(counter) {
  if (counter <= FOUNDING_LIMIT) return counter;
  return VOID_NUMBERS[counter - FOUNDING_LIMIT - 1] ?? null;
}

module.exports = { FOUNDING_LIMIT, claimedSeats, foundingNumber };
