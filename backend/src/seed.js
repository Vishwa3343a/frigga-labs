const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const { Incident } = require('./models/Incident');
const Runbook = require('./models/Runbook');
const {
  DEMO_USER,
  buildSeedIncidents,
  buildSeedRunbooks,
} = require('./utils/seedData');

async function seed() {
  await connectDB(env.mongodbUri);
  console.log('[Seed] Connected to MongoDB');

  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) {
    const passwordHash = await User.hashPassword(DEMO_USER.password);
    user = await User.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash,
      team: DEMO_USER.team,
      role: DEMO_USER.role,
    });
    console.log(`[Seed] Created demo user: ${DEMO_USER.email}`);
  } else {
    console.log(`[Seed] Demo user already exists: ${DEMO_USER.email}`);
  }

  const existingIncidents = await Incident.countDocuments({ owner: user._id });
  if (existingIncidents === 0) {
    const incidents = buildSeedIncidents(user._id, user.name);
    await Incident.insertMany(incidents);
    console.log(`[Seed] Inserted ${incidents.length} sample incidents`);
  } else {
    console.log(`[Seed] Skipped incidents (${existingIncidents} already exist)`);
  }

  const existingRunbooks = await Runbook.countDocuments({ owner: user._id });
  if (existingRunbooks === 0) {
    const runbooks = buildSeedRunbooks(user._id);
    await Runbook.insertMany(runbooks);
    console.log(`[Seed] Inserted ${runbooks.length} sample runbooks`);
  } else {
    console.log(`[Seed] Skipped runbooks (${existingRunbooks} already exist)`);
  }

  await disconnectDB();
  console.log('[Seed] Done.');
}

seed().catch(async (err) => {
  console.error('[Seed] Error:', err.message);
  await disconnectDB();
  process.exit(1);
});

