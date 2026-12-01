# widgets — architecture

> Status: a frame from the template of `spec`, 2026-12-01.
>
> What the component does, what it does not do, and what is still to decide about it. This is the detail of its card in `spec/docs/architecture.md`, the one its heading names `widgets`. The card stays the summary: if the detail changes what the card says, the card is changed in `spec` the same way as a question for its registers, by a row «В реестр spec».
>
> Why it was decided so and not otherwise is in [decisions.md](decisions.md); the work plan is in [RUN.md](../RUN.md). The concepts are the glossary of `spec/docs/concepts.md`. The documents and decisions of `spec` are under `spec/docs/`; a text here says in words what it takes from them, and cites none.
>
> A fact no run of ours checks — a provider's terms, a price, a law, a page with no version — becomes a record of [sources.md](sources.md), with its address, the date read and a quote, and a claim here cites the record; a library's documentation or code at a version or commit is a link beside the claim, a test or a measurement its evidence. The results of measurements — what was measured, how, and the numbers — go to `docs/measurements.md`, which the first measurement starts, and here goes only what was decided from them.

## 1. Purpose and bounds

- **Does:** each widget kind draws its scene — data an author, a model or a generator writes —, takes the learner's moves on it — drags, folds, rolls, weighings —, reports the learner's state and events to the app, and from its states computes the hints, the state graph and the walkthrough of a solution, with its forks. The kinds are thirteen, each with its modes: a number line, a logic table, boxes, a dial and cycle, strips of parts, an expression, a sheet of cells, a puzzle of moves and a game, a tree of choices, dots and lines, balances, circles of sets and solids. They share five cores of solvers: search over states, games and adversaries, constraints, enumeration and exact arithmetic of the model. The shell gives every kind its side of the widget protocol, the handles an AI may call with the rights of child and grown-up mode, a log of calls, highlights, notes and the camera.
- **Does not:** it gives no verdict — the module's check decides it, and may read the state the widget reports; in child mode it refuses a handle that would solve the task, with its reason. It does not go to the network and holds no learner's data beyond the attempt's state it reports. It writes no lesson and no task.
- **Data and links:** its data are its kinds' scene schemas, their solvers and the scene vectors that keep a solver and a module's check equal. `app` opens a widget through the widget host of `canvas`, in an iframe sandbox on a separate domain; an AI reaches its handles only through the platform's server, never from the device. Each kind's scene is data of the kind's own schema, not a scene of `picture-kit`, and the kind's solver also proves a scene's key when a module is built; it takes no NovaTrail library. Its bundles are files of its releases, signed by the shared release of `.github`, which `modules` takes at a tag and pins by hash. It is TypeScript, set up ahead of stage 3: its kinds reach the learners of the official modules with their interactive lessons, after the first slice and before the beta.

## 2. To decide when detailed

The points of the card's *To decide when detailed* — a subsection for each. Each is decided by a task of its own in epic E1 of [RUN.md](../RUN.md). A decided point leaves for the design below, and its why goes into the log. A question that goes beyond this repository goes «в реестр spec».

### 2.1. The widget protocol, on the widget's side

- **Gist:** what the widget sends and takes over its one port: the channel, the version of the state in each message, the parts it names for the tutor's marks, the state and events it reports in place of a verdict, how it gets its own seed, and the conformance tests both sides pass. The protocol is spec's; this repository holds the widget's side of it and the test host.
- **What is known:** a widget runs in an iframe without `allow-same-origin` on a separate registrable domain, under a CSP with no network, and talks with `app` only by the protocol; spec's analysis advises a `MessageChannel` port that `app` passes once, at the first load. Each message carries the state's version, so a mark on a part changed since is not drawn. A widget's seed is its own, not the attempt's. The conformance tests live in spec beside the protocol, both the widget and the widget host of `canvas` pass them, and the test host is in `template/`. spec details the protocol in its epic E5.
- **Options:** empty for now — the task brings them.

### 2.2. Whether the reported state can be trusted

- **Gist:** whether the module's check reads the state the widget reported, or a state repeated on the server from the widget's seed and the learner's events.
- **What is known:** spec's open question Т-24. A check is a Starlark predicate of the module on a state; repeating a state on the server needs the kind's rules where the server can run them, which ties the answer to where a kind's solver lives.
- **Options:** empty for now — the task brings them.

### 2.3. The withdrawal of a harmful version

- **Gist:** how a version of a widget found harmful stops reaching learners.
- **What is known:** a withdrawn version of a module withdraws the bundles of its widgets, and the device no longer loads them; the reason "dangerous bundle" comes as a minor version of the module format together with the widget protocol. A bundle is pinned by its hash in a module package, and the package to the attempt.
- **Options:** empty for now — the task brings them.

### 2.4. A kind's solver: its interface and its scene vectors

- **Gist:** how a kind's solver is called at a module's build and on the device, and what form the scene vectors take that keep it equal to the module's check. The solver gives the hints, the state graph and the walkthrough, and must never disagree with the check.
- **What is known:** spec has decided where it lives: in TypeScript here, the same code at the module's build and on the device, proving a scene's key at the build; the task's check is a Starlark predicate of the module on the reported state, kept equal to the solver by each kind's scene vectors, which both pass. A kind's scene is its own schema: `picture-kit`, which draws the pictures of tasks on the handwriting sheet, is not used. Left here: how the module's build calls the solver — a package, a command — and the vectors' form.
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

Empty for now. What is decided of the points above moves here: what parts the component is made of, its types and data, how it is linked with other repositories.
