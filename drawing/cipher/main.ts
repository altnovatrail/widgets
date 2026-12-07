// The first and only script of the widget's document: the shell listens for connect at once, as
// the bundle runs, since the host posts it once, at the load of this document. This module alone
// reaches the document's window, to give the shell its window and the drawing its document.
import { startWidget } from "../../shell/index.js";
import { CipherDrawing } from "./cipherDrawing.js";
import { cipherWidget } from "./widget.js";

// biome-ignore lint/style/noRestrictedGlobals: the window the shell listens on.
const theWindow = window;
// biome-ignore lint/style/noRestrictedGlobals: the document the drawing lays itself in.
const theDocument = document;

startWidget(
  theWindow,
  cipherWidget((surface) => new CipherDrawing(theDocument, surface)),
);
