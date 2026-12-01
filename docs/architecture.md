# widgets — architecture

> Status: the widget's side of the protocol, its test host, and a kind's solver with its scene vectors are designed; the other points are still to decide.
>
> What the component does, what it does not do, and what is still to decide about it. This is the detail of its card in `spec/docs/architecture.md`, the one its heading names `widgets`. The card stays the summary: if the detail changes what the card says, the card is changed in `spec` the same way as a question for its registers, by a row «В реестр spec».
>
> Why it was decided so and not otherwise is in [decisions.md](decisions.md); the work plan is in [RUN.md](../RUN.md). The concepts are the glossary of `spec/docs/concepts.md`. The documents and decisions of `spec` are under `spec/docs/`; a text here says in words what it takes from them, and cites none.
>
> A fact no run of ours checks — a provider's terms, a price, a law, a page with no version — becomes a record of [sources.md](sources.md), with its address, the date read and a quote, and a claim here cites the record; a library's documentation or code at a version or commit is a link beside the claim, a test or a measurement its evidence. The results of measurements — what was measured, how, and the numbers — go to `docs/measurements.md`, which the first measurement starts, and here goes only what was decided from them.

## 1. Purpose and bounds

- **Does:** each widget kind draws its scene — data an author, a model or a generator writes —, takes the learner's moves on it — drags, folds, rolls, weighings —, reports the learner's state and events to the app, and from its states computes the hints, the state graph and the walkthrough of a solution, with its forks. The kinds are thirteen, each with its modes: a number line, a logic table, boxes, a dial and cycle, strips of parts, an expression, a sheet of cells, a puzzle of moves and a game, a tree of choices, dots and lines, balances, circles of sets and solids. They share five cores of solvers: search over states, games and adversaries, constraints, enumeration and exact arithmetic of the model. The shell gives every kind its side of the widget protocol, the handles an AI may call with the rights of child and grown-up mode, a log of calls, highlights, notes and the camera.
- **Does not:** it gives no verdict — the module's check decides it, and may read the state the widget reports; in child mode it refuses a handle that would solve the task, with its reason. It does not go to the network and holds no learner's data beyond the attempt's state it reports. It writes no lesson and no task.
- **Data and links:** its data are its kinds' scene schemas, their solvers and the scene vectors that keep a solver and a module's check equal. `app` opens a widget through the widget host of `canvas`, in an iframe sandbox on a separate domain; an AI reaches its handles only through the platform's server, never from the device. Each kind's scene is data of the kind's own schema, not a scene of `picture-kit`, and the kind's solver also proves a scene's key when a module is built; it takes no NovaTrail library. Its bundles are files of its releases, signed by the shared release of `.github`, which `modules` takes at a tag and pins by hash; its kinds' solvers go to a module's build as an npm package of the same release. It is TypeScript, set up ahead of stage 3: its kinds reach the learners of the official modules with their interactive lessons, after the first slice and before the beta.

## 2. To decide when detailed

The points of the card's *To decide when detailed* — a subsection for each. Each is decided by a task of its own in epic E1 of [RUN.md](../RUN.md). A decided point leaves for the design below, and its why goes into the log. A question that goes beyond this repository goes «в реестр spec».

### 2.2. Whether the reported state can be trusted

- **Gist:** whether the module's check reads the state the widget reported, or a state repeated on the server from the widget's seed and the learner's events.
- **What is known:** spec's open question Т-24. A check is a Starlark predicate of the module on a state; repeating a state on the server needs the kind's rules where the server can run them. The rules are TypeScript here, in the same npm package as the solver, which runs in Node, so a repeat by `api` in Go needs Node beside it or a second code of the rules, held to the first by the kind's scene vectors. The widget reports its whole state at each version with the events since the one before — the moves on the widget alone, with no clock —, and its seed comes from the server, which keeps it with the attempt: what a repeat would read is there either way.
- **Options:** empty for now — the task brings them.

### 2.3. The withdrawal of a harmful version

- **Gist:** how a version of a widget found harmful stops reaching learners.
- **What is known:** a withdrawn version of a module withdraws the bundles of its widgets, and the device no longer loads them; the reason "dangerous bundle" comes as a minor version of the module format together with the widget protocol. A bundle is pinned by its hash in a module package, and the package to the attempt.
- **Options:** empty for now — the task brings them.

### 2.5. The lesson's interactive segment and the catalog of classes

- **Gist:** how a lesson names a widget kind, its version and its scene and carries the walkthrough with its forks, and where the classes of problems live — their signals in a statement, their tools and traps — that a walkthrough teaches.
- **What is known:** spec has decided the form: a lesson segment `interactive` that names the widget kind, its version and the scene and carries the walkthrough with its forks, a catalog of classes `classes.yaml` — each class's signals in a statement, its tools and its traps —, and a task's field `class`, in a minor version of the module format with the first interactive lesson. Left here: what the widget takes from the segment, and what the walkthrough stores in the lesson and what the widget computes from its solver's graph. A lesson's segments are explanations, worked examples and tasks; a module has techniques but no classes, and its solving steps are no longer led (Т-42). The format is spec's; this repository decides what a widget takes from the lesson.
- **Options:** empty for now — the task brings them.

### 2.6. The handles and their rights

- **Gist:** whether the handles an AI may call, and the rights of each mode, are a part of the widget protocol, which `app` and the server know, or of the shell alone.
- **What is known:** in child mode a handle that would solve the task is refused with its reason; in grown-up mode an AI may show a solution on the widget. The device calls no AI provider: a model's calls of handles come with its words from the server, after its check for a leak of the answer, bound to the version of the state they answer.
- **Options:** empty for now — the task brings them.

## 3. Design

What is decided of the points above: what parts the component is made of, its types and data, how it is linked with other repositories. The protocol, the module format and how `modules` builds are spec's: until spec writes them, what follows is this repository's side of them as it builds it, and what spec has still to settle is the rows В1 and В2 of [run/QUESTIONS.md](../run/QUESTIONS.md) for the protocol, and В3, В4 and В5 for a kind's solver and its scene vectors.

### 3.1. The widget's side of the protocol

The shell holds it; a kind is written against the shell and never touches the port.

- **The channel.** The host sets the iframe's `src` and `sandbox` before it puts the iframe into the page, and at the `load` of the widget's own document it posts the widget's window one message, `connect`, with one port of a `MessageChannel`; all else goes over that port.
  - The shell adds its window's `message` listener in the first script the document runs, before any import that waits, since a message to a window with no listener yet is lost and `connect` comes once.
  - The shell takes `connect` only from its parent, `event.source` the window's `parent`, and only its first port; then it removes its listener from the window and ignores every later message and port the window gets. Another frame of the page, a second widget among them, can post to the widget's window too.
  - A widget never navigates: no links, no forms, no `location`. The host takes every later `load` of the iframe for the widget gone — it closes the port and shows the widget's place as failed —, and its page lets an iframe load only from the widgets' domain, so that a widget that navigates anyway carries nothing out in a URL; by what means, spec's host decides (В1).
  - Why: without `allow-same-origin` the widget's origin is opaque, serialized as "null", so the host checking a message's origin tells nothing; a message's `source` is the iframe's `WindowProxy`, the same across the documents it shows; and the iframe fires `load` for each document it shows once loaded, and once at once for the first, `about:blank`, if it went into the page with no `src` (sources 1.1). A document the widget navigated to never got the port, and the host sees that it came. The widget's side is the other way round: its parent's `WindowProxy` is one the frames beside it cannot be.
- **The shape.** Messages are objects, sent as they are, and are JSON-RPC 2.0, `jsonrpc: "2.0"` in each: a request `{jsonrpc, id, method, params}`, its response `{jsonrpc, id, result}` or `{jsonrpc, id, error: {code, message}}` with an integer `code`, a notification `{jsonrpc, method, params}`. The shell checks each message it gets against the protocol's schema: a request that fails is answered with an error, a notification that fails is dropped; nothing throws. The shell's types are generated from spec's JSON Schemas of the protocol; a kind's scene, state and events are JSON by the kind's own schemas.
- **From the host to the widget:**

  | Message | Kind | Carries | Answer |
  |---|---|---|---|
  | `init` | request | the host's protocol version; the scene; the mode, child or grown-up; the widget's seed; the interface language; the theme; reduced motion; to go on with an attempt, a state and its version | `ready`: the widget's protocol version, its kind and the kind's version, the state's version, its parts, the proportions it wants |
  | `mode` | notification | child or grown-up, when the grown-up's PIN opens or closes the mode | — |
  | `settings` | notification | a new theme, language or reduced motion | — |
  | `call` | request | a handle's name and arguments, the state's version the model's reply answers, the reply's batch | done with its result; refused with its reason; stale |

  Which handles there are, the rights of each mode and the undo of a batch are still to decide, with the handles and their rights above; `call` is only their envelope.
- **From the widget to the host**, each with the state's version:

  | Message | Carries |
  |---|---|
  | `state` | the new version, the whole state, the events since the version before, each marked the learner's or the tutor's |
  | `parts` | each part's ID, label, box in the widget's CSS pixels, and `changed`, the version it last changed at; or that the parts are moving |
  | `size` | the proportions the widget wants, or its height at a given width |
  | `failed` | an error the widget cannot go on from, with its code |

- **Versions of the protocol.** The host learns a bundle's protocol version from the module package before it loads the iframe, and does not load one whose major version differs from its own (В1). The widget checks the host's version in `init` too, and answers a major version not its own with an error that names its own version, never with a guess at the scene.
- **The version of the state** is an integer: 0 for the scene as given, or the version `init` brought back. It grows by one with each change the module's check may read — a learner's move, an undo, a reset, a handle that changes the state —, when the move is taken, before its animation ends. The camera, a highlight, a note and an animation leave it alone. The kind keeps its logical state apart from what is drawn, so a fold or a roll still animating is already the new version.
- **Parts and marks.** The widget sends its parts with each `state`, and again once its layout settles after the camera turns or the widget is resized; while they move it says so, and the host hides the marks over them. A mark, or a showing by a handle, made for version v holds on to its part while the part's `changed` is at most v, as a mark on the sheet holds on to its strokes. A call that changes the state, made for version v, is answered stale once the state has changed since v by anything but the calls of its own batch before it: the calls of one reply run in order, each on the version the one before left.
- **The state and the events.** The state is whole at each version and enough to go on from: `init` may bring it back. The events are the moves on the widget alone — no time by a clock, no free text, no strokes: what the widget hints on standing still it computes itself. The widget holds no other data of the learner, and gives no verdict: the module's check reads the state.
- **The seed** is an unsigned integer of 64 bits, written in decimal digits, since a JavaScript number cannot hold it. In an attempt the server draws it from a cryptographic source when the attempt begins and keeps it with the attempt; outside one — an explanation, a worked example — the host draws it. A kind draws randomness only from places of randomness of this seed, by the module format's generator, under names it gives them, the last of which is the version the draw is made at: so a widget that `init` brought back at version k and a repeat from the scene draw the same numbers, though the state keeps no count of draws. Its rules call no `Math.random`, no `crypto` and no clock, and the shell's tests hold each kind to it.
- **Loading.** Until `ready` the host shows the widget's place as a skeleton. The widget answers `init` once its first frame is drawn; a widget that does not answer is failed.

### 3.2. The test host and the conformance tests

- **The test host** is a page and a Playwright harness in `template/` that play the host: the host page and the widget on two local origins, the iframe with the platform's sandbox — `allow-scripts` without `allow-same-origin` — and a CSP that lets the widget load its bundle alone, the port passed once.
- **It checks** each message of the widget against spec's schemas, and runs scenarios: `init` and `ready`; a host of another major version; the learner's moves and their versions; a call, a stale call, and a batch of calls that change the state; a `connect` from another frame, a second port and a message to the window after the first; a kind that loads slowly; a widget resumed at a version that draws randomness, against a repeat from the scene; a widget that navigates, within the widgets' domain and outside it.
- **The conformance tests** are spec's, beside the protocol; each kind passes them through the test host in CI on Chromium, WebKit and Firefox. A kind's author runs a kind with a scene on the same page.
- Whether the widget host of `canvas` will itself become the test host, spec decides with the protocol. Either way the widget host of `canvas` passes the same conformance tests, of its own side, in its own CI.

### 3.3. A kind's solver and its scene vectors

A kind's solver gives the hints, the state graph and the walkthrough on the device, and proves a scene's key at a module's build; it never gives a verdict, and must never disagree with the task's check, the module's Starlark predicate on the reported state. The scene vectors hold the two equal, in two layers: the kind's here, the task's in the module.

- **The layer.** Each kind's rules and solver are pure TypeScript, without its drawing, on the shared cores of solvers: no DOM, no clock, no `Math.random`, no `crypto`. The same input gives the same output, at the build and on the device. For a kind, the layer gives:
  - the scene read by the kind's JSON Schema, or the errors it names;
  - the state a move leads to, from the scene, the state, its version and the widget's seed — the kind's rules, the same the widget plays: a random draw comes only from the place of the seed that the protocol names by the version;
  - whether a state meets the scene's goal, what the scene asks of a state;
  - a proof of the scene: its key, a witness and the states the witness ends in — the witness a path of moves from the scene, or, where an adversary or a random draw answers a move, a strategy, a move for each answer it may give, the solver taking every outcome of a draw for an answer —; where the goal cannot be met, that is the key, and the whole state graph, which no state of it meets, its witness; or that the scene does not decide, with its reason: its state graph passes the kind's limit, or the scene is invalid;
  - the state graph: the states reachable from the scene by layers of moves and answers, each with whether it meets the goal and its distance to it.
- **The limit of states.** Each kind sets one limit of states, the same at the build and on the device, and the build holds a scene's whole state graph within it, not only the search from the scene. A scene whose graph passes it enters no module, so on the device a hint or a walkthrough from any state the learner can reach — a dead branch among them — stays within it.
- **At a module's build.** The layer — the cores, each kind's scene schema, rules and solver, and the kind's scene vectors — is the npm package `@altnovatrail/widgets`: ESM, no dependency at run time, built from the same source as the bundles. The release of a tag carries its archive, `altnovatrail-widgets-<version>.tgz`, beside the bundles, signed by the shared release, whose npm step publishes the same archive to npm. `modules`' gate imports it in Node. A scene with a goal — a task's, a worked example's, a walkthrough's — it proves, and refuses one that does not decide or whose key differs from the task's, and for a task it writes the task's scene vectors; a scene with no goal, to explore, it only reads by its schema and holds within the limit. `modules` takes one release of `widgets` for all its modules, its bundles and its package alike, so the code that proved a key is the code the device runs, and `release-verify-npm` accepts its lock; a move to another release proves every scene again, and each module that pins a bundle gets the new release's. How `modules` builds and how the format carries a widget is spec's (В3, В4); what a lesson's segment gives a widget is decided with the lesson's interactive segment, above.
- **On the device.** Each bundle holds its kind's layer, and the shell calls it in the widget's own document for the hints, the state graph and the walkthrough.
- **The kind's scene vectors** live with the kind, in `kinds/<kind>/vectors/`, written by hand as JSON by a schema of this repository, and ship in the npm package. A vector is a scene and a seed; sequences of moves from it, each with the states it passes; whether each state meets the goal; and the proof the solver must give — its key, or that the scene does not decide and why. This repository's CI passes each: the rules give the states, the goal their verdicts, the solver its proof. A kind's vectors hold every case of its rules that a predicate of a task of the kind has to treat alike — for `cells`, a hole, a goal of some cells only, a fold that lays nothing on the sheet —, a scene whose goal cannot be met, and scenes that do not decide.
- **A task's scene vectors** are the module's: `modules`' gate writes them beside the task from the solver over the task's own scene — the states the witness ends in, which meet the goal, the states before them, and states of each layer of the graph up to a count the gate sets, each with whether it meets the goal. `module-kit check` runs the task's predicate on each and refuses the module where the two disagree, in Go and without Node, as it checks the key of every instance of a template. `modules`' CI runs the gate again and refuses a module whose stored vectors differ from the ones it writes, so a scene edited, or a vector flipped, by hand is caught. So the predicate is held equal to the solver on the very scene it checks. Their form, and their schema beside the format, are spec's (В3).
