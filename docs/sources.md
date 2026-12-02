# widgets — sources

> The facts of the outside world the repository's documents under `docs/` rest on and no run of ours checks: a law, a regulator, a standard's normative text, a provider's terms and policies, a price, a license, a page that changes in place with no version, a text outside the repositories. Here are their records — the address, the date it was read and a quote in the source's language — and [architecture.md](architecture.md) and the decision log hold the claim and a citation of its one record by its number, `sources 1.1`, not a chain. A record's heading names its topic, not a task.
>
> No record is needed for a library's documentation or code at a version or commit — a link beside the claim —, for a behaviour a test or a measurement checks — they are its evidence —, or for spec's tags and the files of NovaTrail's and MathTrail's repositories — git, at a commit.
>
> A record is a subsection "N.M" of a topic: one source, or one reading of several sources for one decision. A record's number never changes and is never given again: a new one goes at the end of its topic, a new topic at the end of the file, and a record removed leaves a gap. A source read again with the same text changes the record's date; with another text, the claims and decisions on it are rewritten in the same change and the record holds the new reading alone — where a decision waits on the author, an open question, and both readings stand until it is closed. The model is `spec/docs/sources.md`. The results of measurements are not here but in `docs/measurements.md`, which the first measurement starts.

## 1. The HTML Standard

### 1.1. The iframe sandbox, origins, messaging and the iframe's load event, 2026-12-01

Read 2026-12-01, the WHATWG HTML Standard, a living standard with no version, its pages "Last Updated 1 December 2026", for how a widget's iframe and the host talk and how the host notices that the widget's document changed:
- [the `sandbox` attribute of `iframe`](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#attr-iframe-sandbox): "When the attribute is set, the content is treated as being from a unique opaque origin, forms, scripts, and various potentially annoying APIs are disabled, and links are prevented from targeting other navigables." And: "Setting both the allow-scripts and allow-same-origin keywords together when the embedded page has the same origin as the page containing the iframe allows the embedded page to simply remove the sandbox attribute and then reload itself, effectively breaking out of the sandbox altogether.";
- [the serialization of an origin](https://html.spec.whatwg.org/multipage/browsers.html#ascii-serialisation-of-an-origin): "If origin is an opaque origin, then return "null".";
- [cross-document messaging, its advice to authors](https://html.spec.whatwg.org/multipage/web-messaging.html#authors): "Authors should check the origin attribute to ensure that messages are only accepted from domains that they expect to receive messages from.";
- [the `WindowProxy` exotic object](https://html.spec.whatwg.org/multipage/nav-history-apis.html#the-windowproxy-exotic-object), what a message's `source` is: "Each browsing context has an associated WindowProxy object. When the browsing context is navigated, the Window object wrapped by the browsing context's associated WindowProxy object is changed.";
- [channel messaging](https://html.spec.whatwg.org/multipage/web-messaging.html#introduction-14): "Communication channels in this mechanism are implemented as two-ways pipes, with a port at each end.";
- [to completely finish loading a `Document`](https://html.spec.whatwg.org/multipage/document-lifecycle.html#completely-finish-loading), which every document an iframe shows runs once loaded, the first one, `about:blank`, aside: "If container is an iframe element, then queue an element task on the DOM manipulation task source given container to run the iframe load event steps given container."; and of that first one: "Instead, a synchronous load event is fired in a special initial-insertion case when processing the iframe attributes."; and [the iframe load event steps](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#iframe-load-event-steps): "Fire an event named load at element.".

## 2. Channels for an AI outside the platform

### 2.1. WebMCP, 2026-12-02

Read 2026-12-02, for whether a widget's handles could be called through the browser's tools for AI agents:
- [the WebMCP draft](https://webmachinelearning.github.io/webmcp/), "Draft Community Group Report, 1 December 2026": "It is not a W3C Standard nor is it on the W3C Standards Track." Its abstract: "The WebMCP API enables web applications to provide JavaScript-based tools to AI agents." Its [introduction](https://webmachinelearning.github.io/webmcp/#intro): the tools "can be invoked by agents, browser’s agents, and assistive technologies"; and its [terminology](https://webmachinelearning.github.io/webmcp/#terminology), of a browser's agent: "for example, via an extension or plug-in.";
- [Chrome's page of its imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api), "Published: May 18, 2026, Last updated: November 26, 2026", marked "Origin trial": "Tool registration requires a name, description, and input schema with relevant properties." And: "Tool registration is disabled by default in cross-origin iframes. A page must delegate access using the `tools` Permissions Policy".

### 2.2. MCP Apps, 2026-12-02

Read 2026-12-02, for whether a widget could talk to an AI as an app of the Model Context Protocol:
- [the announcement](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/), "Jan 26, 2026": "This is the first official MCP extension, and it's ready for production." Of [what they are](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/#what-are-mcp-apps): "the host renders it in a sandboxed iframe"; of [how they work](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/#how-it-works): "enables bidirectional communication via JSON-RPC over `postMessage`"; and "clients like ChatGPT, Claude, Goose and Visual Studio Code have shipped support for this capability";
- [the extension's README](https://github.com/modelcontextprotocol/ext-apps#how-it-works): "The LLM calls the tool on your server", and "The host passes tool data to the UI via notifications, and the UI can call other tools through the host";
- [its specification](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx), "**Status:** Stable (2026-01-26)": "**Security Model:** Mandatory iframe sandboxing with auditable communication".

## 3. Accessibility

### 3.1. The size of a pointer's target, WCAG 2.2, 2026-12-02

Read 2026-12-02, the W3C's Web Content Accessibility Guidelines 2.2, "W3C Recommendation 12 December 2024", [this version](https://www.w3.org/TR/2024/REC-WCAG22-20241212/), for how large a cell of the sheet has to be laid for a finger to take it:
- [2.5.8 Target Size (Minimum)](https://www.w3.org/TR/WCAG22/#target-size-minimum), Level AA: "The size of the target for pointer inputs is at least 24 by 24 CSS pixels, except when:", its exceptions Spacing, Equivalent, Inline, User Agent Control and Essential following;
- [2.5.5 Target Size (Enhanced)](https://www.w3.org/TR/WCAG22/#target-size-enhanced), Level AAA: "The size of the target for pointer inputs is at least 44 by 44 CSS pixels except when:".
