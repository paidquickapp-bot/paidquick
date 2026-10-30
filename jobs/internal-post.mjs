// Calls one protected /api/internal/* route on the running web app.
// Needs NEXT_PUBLIC_APP_URL and CRON_SECRET (same value as the web service).

function fail(message) {
  console.error(message);
  process.exit(1);
}

export async function runInternalPost({ jobName, routePath }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!appUrl) fail(`${jobName}: missing NEXT_PUBLIC_APP_URL.`);

  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) fail(`${jobName}: missing CRON_SECRET.`);

  let endpoint;
  try {
    endpoint = new URL(`${appUrl.replace(/\/+$/, '')}${routePath}`);
  } catch {
    fail(`${jobName}: NEXT_PUBLIC_APP_URL is not a valid URL.`);
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}` },
      redirect: 'manual',
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`${jobName} could not reach ${endpoint}: ${detail}`);
  }

  const responseText = await response.text();
  const detail = responseText.replace(/\s+/g, ' ').trim().slice(0, 300);

  if (response.status >= 300 && response.status < 400) {
    fail(
      `${jobName}: ${endpoint} redirected (HTTP ${response.status}) to ${response.headers.get('location')}. Set NEXT_PUBLIC_APP_URL to the site's final address.`,
    );
  }
  if (response.status === 401 || response.status === 403) {
    fail(
      `${jobName}: rejected CRON_SECRET (HTTP ${response.status}). Use the same value on the web service and the job.`,
    );
  }
  if (!response.ok) fail(`${jobName} failed (HTTP ${response.status}) at ${endpoint}. ${detail}`);

  process.stdout.write(`${jobName}: ${responseText}\n`);
}
