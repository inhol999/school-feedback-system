const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CSPC_EMAIL_PATTERN = /^[^\s@]+@my\.cspc\.edu\.ph$/i;

function isValidEmailAddress(value) {
    const email = String(value || '').trim();
    return email.length <= 254 && EMAIL_ADDRESS_PATTERN.test(email);
}

function isCspcInstitutionalEmail(value) {
    const email = String(value || '').trim();
    return isValidEmailAddress(email) && CSPC_EMAIL_PATTERN.test(email);
}

module.exports = { isValidEmailAddress, isCspcInstitutionalEmail };
