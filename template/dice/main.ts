// The first and only script of the test kind's document: the shell listens for connect at once.
// This module alone reaches the document's window, to give the shell its window and the drawing
// its document.
import { startWidget } from "../../shell/index.js";
import { DiceDrawing } from "./drawing.js";
import { diceWidget } from "./widget.js";

// biome-ignore lint/style/noRestrictedGlobals: the window the shell listens on.
const theWindow = window;
// biome-ignore lint/style/noRestrictedGlobals: the document the drawing lays itself in.
const theDocument = document;

startWidget(
  theWindow,
  diceWidget((surface) => new DiceDrawing(theDocument, surface)),
);
