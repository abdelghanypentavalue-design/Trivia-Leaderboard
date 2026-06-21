/**
 * Create the first admin user in Supabase Auth.
 *
 * Usage:
 *   node scripts/create-admin.js admin@example.com YourSecurePassword123
 *
 * Requires backend/.env with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const { createClient } = require('@supabase/supabase-js');

const email = process.argv[2] || 'abdelghany@admin.com';
const password = process.argv[3] || 'shutterstudio';

if (password.length < 6) {
  console.error('Error: Password must be at least 6 characters.');
  process.exit(1);
}

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey || supabaseUrl.includes('placeholder')) {
  console.error('Error: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: 'admin' },
    user_metadata: { role: 'admin' },
  });

  if (error) {
    if (error.message?.includes('already been registered')) {
      const { data: list } = await supabase.auth.admin.listUsers();
      const existing = list?.users?.find((u) => u.email === email);
      if (existing) {
        const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
          password,
          app_metadata: { ...existing.app_metadata, role: 'admin' },
          user_metadata: { ...existing.user_metadata, role: 'admin' },
        });
        if (updateErr) {
          console.error('Failed to update existing user:', updateErr.message);
          process.exit(1);
        }
        console.log(`Updated existing user to admin: ${email}`);
        return;
      }
    }
    console.error('Failed to create admin:', error.message);
    process.exit(1);
  }

  console.log('Admin user created successfully!');
  console.log(`  Email: ${data.user.email}`);
  console.log(`  ID:    ${data.user.id}`);
  console.log('\nLogin at: http://localhost:5173/admin/login');
}

main();
