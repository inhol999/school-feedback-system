const path = require('path');

function getUploadDirectory() {
    const directory = path.resolve(
        process.env.UPLOAD_DIR || path.join(__dirname, '..', 'private_uploads')
    );
    const publicDirectory = path.resolve(__dirname, '..', 'public');
    const relative = path.relative(publicDirectory, directory);
    if (
        relative === '' ||
        (!relative.startsWith(`..${path.sep}`) &&
            relative !== '..' &&
            !path.isAbsolute(relative))
    ) {
        throw new Error('UPLOAD_DIR must be outside the public web directory.');
    }
    return directory;
}

module.exports = { getUploadDirectory };
