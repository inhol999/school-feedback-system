const test = require('node:test');
const assert = require('node:assert/strict');
const { appUrl, getAppBaseUrl } = require('../lib/appUrl');

function withEnvironment(values, callback) {
    const previous = {};
    for (const [key, value] of Object.entries(values)) {
        previous[key] = process.env[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }

    try {
        callback();
    } finally {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    }
}

test('configured app URL is used for email links', () => {
    withEnvironment({
        NODE_ENV: 'production',
        APP_URL: 'https://feedback.example.edu/',
        VERCEL_URL: 'preview.example.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'feedback.example.vercel.app'
    }, () => {
        assert.equal(appUrl('/auth/verify?token=abc'), 'https://feedback.example.edu/auth/verify?token=abc');
    });
});

test('Vercel preview URL is used when APP_URL is not set', () => {
    withEnvironment({
        NODE_ENV: 'production',
        APP_URL: undefined,
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'school-feedback-git-feature.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'school-feedback.vercel.app'
    }, () => {
        assert.equal(getAppBaseUrl(), 'https://school-feedback-git-feature.vercel.app');
    });
});

test('production email links never fall back to localhost', () => {
    withEnvironment({
        NODE_ENV: 'production',
        APP_URL: undefined,
        VERCEL_ENV: undefined,
        VERCEL_URL: undefined,
        VERCEL_PROJECT_PRODUCTION_URL: undefined
    }, () => {
        assert.throws(() => appUrl('/auth/verify'), /APP_URL must be configured/);
    });
});

test('local development retains the localhost email URL', () => {
    withEnvironment({
        NODE_ENV: 'development',
        APP_URL: undefined,
        VERCEL_ENV: undefined,
        VERCEL_URL: undefined,
        VERCEL_PROJECT_PRODUCTION_URL: undefined,
        PORT: '3000'
    }, () => {
        assert.equal(appUrl('/auth/verify'), 'http://localhost:3000/auth/verify');
    });
});
