// Run every test in India Standard Time so date tests are deterministic on any
// machine or CI runner (an entry's day is a *local* calendar date).
module.exports = async () => {
  process.env.TZ = 'Asia/Kolkata';
};
