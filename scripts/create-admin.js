require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { promptPassword } = require('./password-prompt');

async function main() {
    const [emailInput, ...nameParts] = process.argv.slice(2);
    const email = String(emailInput || '').trim().toLowerCase();
    const fullName = nameParts.join(' ').trim();
    if (!email || !fullName || fullName.length > 150 || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Usage: npm run create-admin -- <email> <full name>');
    }

    const password = await promptPassword('Choose administrator password (12+ characters)');
    const confirmation = await promptPassword('Confirm password');
    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Password must be at least 12 characters and no more than 72 bytes.');
    }
    if (password !== confirmation) throw new Error('Passwords do not match.');

    await db.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES (?, ?, ?, 'admin')`,
        [fullName, email, await bcrypt.hash(password, 12)]
    );
    console.log(`Administrator account created for ${email}.`);
}

main()
    .catch(error => {
        console.error('Could not create administrator:', error.message);
        process.exitCode = 1;
    })
    .finally(() => db.pool.end());
