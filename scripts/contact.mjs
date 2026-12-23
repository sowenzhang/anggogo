const topics = new Map([
  ['pickleball', 'Fair & Square Pickleball Tournament'],
  ['juan-zhong-ke', 'Juan Zhong Ke'],
  ['ari-sam', 'Ari & Sam vs. the AI Apocalypse'],
  ['other', 'Other Topic'],
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createContactHandler({ env = process.env, fetchImpl = fetch } = {}) {
  const attempts = new Map();
  return async (request, response) => {
    const reply = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(body));
    };
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return reply(405, { error: 'Method not allowed.' });
    }
    const origin = request.headers.origin;
    if (origin && !['http:', 'https:'].some(scheme => origin === `${scheme}//${request.headers.host}`)) {
      return reply(403, { error: 'Origin not allowed.' });
    }
    if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return reply(415, { error: 'Expected JSON.' });
    }
    const now = Date.now();
    for (const [ip, entry] of attempts) if (entry.until <= now) attempts.delete(ip);
    // nginx overwrites X-Real-IP; only accept it from a local reverse proxy.
    const address = request.socket.remoteAddress;
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address);
    const ip = local && request.headers['x-real-ip'] || address;
    if (!attempts.has(ip)) {
      if (attempts.size >= 10000) return reply(429, { error: 'Please try again later.' });
      attempts.set(ip, { count: 0, until: now + 60000 });
    }
    if (++attempts.get(ip).count > 5) {
      response.setHeader('Retry-After', Math.ceil((attempts.get(ip).until - now) / 1000));
      return reply(429, { error: 'Too many messages. Please wait a minute.' });
    }
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 16384) return reply(413, { error: 'Message too large.' });
        chunks.push(chunk);
      }
      let data;
      try {
        data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return reply(400, { error: 'Invalid JSON.' });
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return reply(400, { error: 'Invalid form.' });
      }
      const { name, email, topic, message, website } = data;
      const validText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
      if (!validText(name, 64) || /[\r\n]/.test(name) ||
          !validText(email, 254) || !emailPattern.test(email.trim()) ||
          !topics.has(topic) || !validText(message, 4000) || website) {
        return reply(400, { error: 'Check the name, email, topic and message.' });
      }
      if (!env.BREVO_API_KEY) {
        console.error('Contact email: BREVO_API_KEY is not configured');
        return reply(503, { error: 'Contact form is temporarily unavailable.' });
      }
      const cc = (env.FEEDBACK_CC_EMAILS || '').split(',').map(value => value.trim()).filter(Boolean);
      if (cc.some(value => !emailPattern.test(value))) {
        console.error('Contact email: FEEDBACK_CC_EMAILS contains an invalid address');
        return reply(503, { error: 'Contact form is temporarily unavailable.' });
      }
      const result = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-key': env.BREVO_API_KEY },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          sender: {
            email: env.BREVO_SENDER_EMAIL || env.DEFAULT_SENDER_EMAIL || 'noreply@nearbygame.com',
            name: env.BREVO_SENDER_NAME || env.DEFAULT_SENDER_NAME || 'NearbyGame',
          },
          to: [{ email: 'hello@nearbygame.com', name: 'NearbyGame' }],
          ...(cc.length && { cc: cc.map(email => ({ email })) }),
          replyTo: { email: email.trim(), name: name.trim() },
          subject: `angGoGo Studio: ${topics.get(topic)}`,
          textContent: `angGoGo Studio contact\nTopic: ${topics.get(topic)}\nName: ${name.trim()}\nReply-to: ${email.trim()}\n\n${message.trim()}`,
        }),
      });
      if (!result.ok) {
        console.error('Contact email: Brevo returned HTTP', result.status);
        return reply(502, { error: 'Unable to send your message. Please try again.' });
      }
      return reply(200, { ok: true });
    } catch (error) {
      console.error('Contact email failed:', error.name);
      return reply(502, { error: 'Unable to send your message. Please try again.' });
    }
  };
}
