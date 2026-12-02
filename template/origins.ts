// The origins of the test host: Playwright's routes answer them, and nothing else is reached.

/** The origin of the host's page. */
export const HOST = "http://host.localhost";

/** The origin of the widgets, another than the host's, as the platform's widgets have a domain of their own. */
export const WIDGETS = "http://widgets.localhost";

/** An origin outside the widgets' domain, where a widget that navigates out would carry what its URL holds. */
export const OUTSIDE = "http://outside.localhost";
