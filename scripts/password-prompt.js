function promptPassword(label) {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
        return Promise.reject(new Error('Run this command in an interactive terminal to enter passwords securely.'));
    }

    return new Promise((resolve, reject) => {
        let value = '';
        const input = process.stdin;
        const finish = (error, password) => {
            input.removeListener('data', onData);
            input.setRawMode(false);
            input.pause();
            process.stdout.write('\n');
            if (error) reject(error);
            else resolve(password);
        };
        const onData = character => {
            if (character === '\u0003') return finish(new Error('Password entry cancelled.'));
            if (character === '\r' || character === '\n') return finish(null, value);
            if (character === '\u007f' || character === '\b') {
                value = value.slice(0, -1);
                return;
            }
            if (character >= ' ') value += character;
        };

        process.stdout.write(`${label}: `);
        input.setEncoding('utf8');
        input.setRawMode(true);
        input.resume();
        input.on('data', onData);
    });
}

module.exports = { promptPassword };
