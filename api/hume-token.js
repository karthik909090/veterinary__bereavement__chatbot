// Vercel serverless function: GET /api/hume-token
// Swaps the Hume API key and secret key (server-side environment variables)
// for a short-lived access token, so the keys never reach the browser.

const HUME_TOKEN_URL = 'https://api.hume.ai/oauth2-cc/token';

const json = (body, status) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET() {
  const apiKey = process.env.HUME_API_KEY;
  const secretKey = process.env.HUME_SECRET_KEY;

  if (!apiKey || !secretKey) {
    console.error('HUME_API_KEY and HUME_SECRET_KEY must both be set.');
    return json({ error: 'Server is not configured.' }, 500);
  }

  try {
    const response = await fetch(HUME_TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
    });

    if (!response.ok) {
      console.error(`Hume token request failed with status ${response.status}.`);
      return json({ error: 'Could not get an access token.' }, 502);
    }

    const { access_token: accessToken, expires_in: expiresIn } = await response.json();
    if (!accessToken) {
      console.error('Hume token response had no access_token.');
      return json({ error: 'Could not get an access token.' }, 502);
    }

    return json({ accessToken, expiresIn }, 200);
  } catch (error) {
    console.error('Hume token request failed:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'Could not get an access token.' }, 502);
  }
}
