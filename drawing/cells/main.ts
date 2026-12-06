// The first and only script of the widget's document: the shell listens for connect at once, as
// the bundle runs, since the host posts it once, at the load of this document. This module alone
// reaches the document's window, to give the shell its window and the drawing its document and
// what the canvas reads of the window, its pixels and its look.
import { startWidget } from "../../shell/index.js";
import { CellsDrawing } from "./cellsDrawing.js";
import type { Screen } from "./tableDrawing.js";
import { cellsWidget } from "./widget.js";

// The entry gives the shell its window and the drawing its document; nothing else reaches them.
// biome-ignore lint/style/noRestrictedGlobals: the window the shell listens on.
const theWindow = window;
// biome-ignore lint/style/noRestrictedGlobals: the document the drawing lays itself in.
const theDocument = document;

// What the canvas reads of the window: no more, so the drawing reaches nothing past it.
const screen: Screen = {
  dpr: () => theWindow.devicePixelRatio,
  token: (name) =>
    theWindow.getComputedStyle(theDocument.documentElement).getPropertyValue(`--${name}`).trim(),
};

startWidget(
  theWindow,
  cellsWidget((surface) => new CellsDrawing(theDocument, screen, surface)),
);
