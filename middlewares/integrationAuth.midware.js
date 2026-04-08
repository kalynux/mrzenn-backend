export default function IntegrationAuth(req, res, next) {
    const token = req.headers['x-n8n-token'] || req.headers['x-integration-token'];
    const expected = process.env.N8N_INTEGRATION_TOKEN;
    if (!expected) return res.status(500).send('Integration token not configured');
    if (!token || token !== expected) return res.status(401).send('Unauthorized');
    return next();
}


