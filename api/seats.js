const { Redis } = require('@upstash/redis');
const { FOUNDING_LIMIT, claimedSeats } = require('./_seats');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const raw = await redis.get('founding_athlete_count');
    const claimed = claimedSeats(raw);
    return res.status(200).json({ claimed, remaining: FOUNDING_LIMIT - claimed, total: FOUNDING_LIMIT });
  } catch (err) {
    console.error('seats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
