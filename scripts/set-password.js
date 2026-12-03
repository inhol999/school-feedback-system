require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { promptPassword } = require('./password-prompt');

async function main() {
    const [emailInput] = process.argv.slice(2);
    const email = String(emailInput || '').trim().toLowerCase();
    if (!email) throw new Error('Usage: npm run set-password -- <email>');

    const password = await promptPassword('New password (12+ characters)');
    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Password must be at least 12 characters and no more than 72 bytes.');
    }

    const [result] = await db.query(
        'UPDATE users SET password_hash = ? WHERE email = ?',
        [await bcrypt.hash(password, 12), email]
    );
    if (result.affectedRows === 0) throw new Error(`No account found for ${email}.`);
    console.log(`Password updated for ${email}.`);
}

main()
    .catch(error => {
        console.error('Could not update the password:', error.message);
        process.exitCode = 1;
    })
    .finally(() => db.pool.end());
