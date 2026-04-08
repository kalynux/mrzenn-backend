export function validateN8nWhatsappPayload(req, res, next) {
    const body = req.body || {};
    const errors = [];

    if (typeof body !== 'object' || Array.isArray(body)) errors.push('Body must be an object');

    // user
    if (!body.user || typeof body.user !== 'object') errors.push('user must be an object');
    else {
        const { phone, name, lang, country, locale, timezone, currency } = body.user;
        if (!phone || typeof phone !== 'string') errors.push('user.phone is required (string)');
        if (name && typeof name !== 'string') errors.push('user.name must be a string');
        if (lang && typeof lang !== 'string') errors.push('user.lang must be a string');
        if (country && typeof country !== 'string') errors.push('user.country must be a string');
        if (locale && typeof locale !== 'string') errors.push('user.locale must be a string');
        if (timezone && typeof timezone !== 'string') errors.push('user.timezone must be a string');
        if (currency && typeof currency !== 'string') errors.push('user.currency must be a string');
    }

    // message
    if (!body.message || typeof body.message !== 'object') errors.push('message must be an object');
    else {
        const { code, content } = body.message;
        if (!code || typeof code !== 'string') errors.push('message.code is required (string)');
        // content can be string or object
        if (content !== undefined && typeof content !== 'string' && typeof content !== 'object') errors.push('message.content must be string or object');
    }

    // meta (optional)
    if (body.meta !== undefined && typeof body.meta !== 'object') errors.push('meta must be an object');

    if (errors.length) return res.status(400).json({ errors });
    return next();
}

export function validateRateConsumePayload(req, res, next) {
    const body = req.body || {};
    const errors = [];

    if (typeof body !== 'object' || Array.isArray(body)) errors.push('Body must be an object');

    if (!body.userId && !body.phone) errors.push('userId or phone is required');
    if (body.userId && typeof body.userId !== 'string') errors.push('userId must be a string');
    if (body.phone && typeof body.phone !== 'string') errors.push('phone must be a string');

    if (body.cost !== undefined && (typeof body.cost !== 'number' || !Number.isFinite(body.cost))) errors.push('cost must be a number');
    if (body.heavy !== undefined && typeof body.heavy !== 'boolean') errors.push('heavy must be a boolean');

    if (errors.length) return res.status(400).json({ errors });
    return next();
}


