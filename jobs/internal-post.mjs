function fail(message) {
  console.error(message);
  process.exit(1);
}

export async function runInternalPost({ jobName, routePath }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!appUrl) {
    fail(
      `Missing required setting NEXT_PUBLIC_APP_URL. Set the app origin in the Polsia deployment environment inherited by scheduled jobs.`,
    );
  }

  const apiKey = process.env.POLSIA_API_KEY?.trim();
  if (!apiKey) {
    fail(
      `Missing required setting POLSIA_API_KEY. Restore the platform-provided value for this app's scheduled-job and deployment runtimes in Polsia environment settings; both values must match.`,
    );
  }

  let endpoint;
  try {
    endpoint = new URL(`${appUrl.replace(/\/+$/, '')}${routePath}`);
  } catch {
    fail(
      `Invalid setting NEXT_PUBLIC_APP_URL. Set it to this app's absolute URL in the Polsia deployment environment inherited by scheduled jobs.`,
    );
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'x-polsia-internal-cron': 'true',
      },
      redirect: 'manual',
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(
      `${jobName} could not reach ${endpoint} using NEXT_PUBLIC_APP_URL: ${detail}. Correct that setting in the Polsia deployment environment inherited by scheduled jobs.`,
    );
  }

  const responseText = await response.text();
  const detail = responseText.replace(/\s+/g, ' ').trim().slice(0, 300);

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location') ?? '(no Location header)';
    fail(
      `${jobName} endpoint redirected (HTTP ${response.status}) to ${location}. Correct NEXT_PUBLIC_APP_URL in the Polsia deployment environment to the app's canonical origin; the job will not forward POLSIA_API_KEY across redirects.`,
    );
  }

  if (response.status === 401 || response.status === 403) {
    fail(
      `${jobName} endpoint rejected POLSIA_API_KEY (HTTP ${response.status}). Ensure Polsia injects the same platform-provided POLSIA_API_KEY into the scheduled-job and app deployment runtimes; correct the app's Polsia environment/secret injection or ask Polsia to restore it. ${detail}`,
    );
  }

  if (!response.ok) {
    fail(
      `${jobName} failed (HTTP ${response.status}) at ${endpoint}.${detail ? ` ${detail}` : ''}`,
    );
  }

  process.stdout.write(`${responseText}\n`);
}
