// The origins of the test host: Playwright's routes answer them, and nothing else is reached.

/** The origin of the host's page. */
export const HOST = "http://host.localhost";

/** The origin of the widgets, another than the host's, as the platform's widgets have a domain of their own. */
export const WIDGETS = "http://widgets.localhost";

/**
 * An origin outside the widgets' domain, where spec's document that navigates out would carry
 * what its URL holds; a name of `.invalid`, which no resolver answers, and no route either.
 */
export const OUTSIDE = "https://outside.invalid";

/** What an origin answers for a path. */
export interface Answer {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

/**
 * A Playwright context's routes: each request an answer gives is answered, after the delay it
 * names, and every other one is refused, so that nothing reaches the network. Each URL requested,
 * answered or not, is kept in `requested`.
 */
export async function routeOrigins(
  context: import("playwright").BrowserContext,
  answers: (origin: string, path: string) => Answer | undefined,
  options: { readonly requested?: string[]; readonly delay?: (path: string) => number } = {},
): Promise<void> {
  await context.route("**/*", async (request) => {
    const url = new URL(request.request().url());
    options.requested?.push(url.href);
    const given = answers(url.origin, url.pathname);
    if (given === undefined) return request.abort();
    const wait = options.delay?.(url.pathname) ?? 0;
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    return request.fulfill({
      status: given.status,
      headers: { ...given.headers },
      body: given.body,
    });
  });
}
