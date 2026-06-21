/**
 * Configure the project with a cloud Supabase project.
 * Usage: npm run setup:cloud
 *
 * Get your keys from: https://supabase.com/dashboard → Project → Settings → API
 */

const readline = require('readline');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   Cloud Supabase Setup                       ║');
  console.log('╚══════════════════════════════════════════════╝\n');
  console.log('Get your keys from: https://supabase.com/dashboard');
  console.log('→ Your Project → Settings → API\n');

  const url = await ask('Supabase Project URL (https://xxx.supabase.co): ');
  const anonKey = await ask('Anon / public key: ');
  const serviceKey = await ask('Service role key (secret): ');
  const adminEmail = await ask('Admin email [admin@trivia.local]: ') || 'admin@trivia.local';
  const adminPassword = await ask('Admin password [Admin123!]: ') || 'Admin123!';

  if (!url || !anonKey || !serviceKey) {
    console.error('\n✗ All Supabase keys are required.');
    process.exit(1);
  }

  fs.writeFileSync(path.join(ROOT, 'frontend/.env'), `# Cloud Supabase
VITE_SUPABASE_URL=${url}
VITE_SUPABASE_ANON_KEY=${anonKey}
VITE_API_URL=http://localhost:3001/api
`);

  fs.writeFileSync(path.join(ROOT, 'backend/.env'), `PORT=3001
FRONTEND_URL=http://localhost:5173
JWT_SECRET=shutter-studio-trivia-secret-key-2026
NODE_ENV=development

SUPABASE_URL=${url}
SUPABASE_SERVICE_ROLE_KEY=${serviceKey}
`);

  console.log('\n✓ Wrote frontend/.env and backend/.env');
  console.log('\n▶ Next: run these SQL migrations in Supabase Dashboard → SQL Editor:');
  console.log('    1. supabase/migrations/001_initial_schema.sql');
  console.log('    2. supabase/migrations/002_production_security.sql');
  console.log('    3. supabase/migrations/003_admin_role.sql');

  const runMigrations = await ask('\nHave you already run the migrations? (y/n) [n]: ');
  if (runMigrations.toLowerCase() !== 'y') {
    console.log('\nRun the 3 migration files above, then run:');
    console.log(`  npm run create-admin -- ${adminEmail} ${adminPassword}`);
    process.exit(0);
  }

  console.log('\n▶ Creating admin user...');
  try {
    execSync(`node scripts/create-admin.js ${adminEmail} ${adminPassword}`, {
      stdio: 'inherit',
      cwd: ROOT,
    });
  } catch {
    console.log('⚠  Could not create admin — run manually:');
    console.log(`  npm run create-admin -- ${adminEmail} ${adminPassword}`);
  }

  console.log('\n✓ Setup complete! Run: npm run dev');
  console.log(`  Login: ${adminEmail} / ${adminPassword}\n`);
}

main();
