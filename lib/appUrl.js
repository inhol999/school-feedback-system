function getAppBaseUrl() {
    const isProduction = process.env.NODE_ENV === 'production';
    const vercelHost = process.env.VERCEL_ENV === 'preview'
        ? process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
        : process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
    const vercelUrl = vercelHost
        ? (/^https?:\/\//i.test(vercelHost) ? vercelHost : `https://${vercelHost}`)
        : null;
    const baseUrl = process.env.APP_URL ||
        vercelUrl ||
        (!isProduction ? `http://localhost:${process.env.PORT || 3000}` : null);

    if (!baseUrl) {
        throw new Error('APP_URL must be configured for production email links.');
    }

    let parsed;
    try {
        parsed = new URL(baseUrl);
    } catch {
        throw new Error('APP_URL must be a valid absolute URL.');
    }

    if (!['http:', 'https:'].includes(parsed.protocol) ||
        parsed.username ||
        parsed.password ||
        (isProduction && parsed.protocol !== 'https:')) {
        throw new Error('APP_URL must use HTTPS in production and must not contain credentials.');
    }

    return parsed.origin;
}

function appUrl(pathname) {
    return new URL(pathname, `${getAppBaseUrl()}/`).toString();
}

module.exports = { appUrl, getAppBaseUrl };
