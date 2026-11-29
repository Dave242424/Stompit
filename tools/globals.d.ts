// Typer for typesjekken (tsconfig.json), ikke en del av spillet.
// Spillkoden henter elementer med $('id'), querySelector og e.target og bruker dem som det de er (input, canvas, knapp).
// DOM-typene kjenner bare den generelle typen, så uten disse tilleggene blir det over hundre meldinger som ikke er feil.

interface Window {
  // Topplisten på claude.ai (board.js) og eldre Safari (audio.js)
  claude?: any;
  webkitAudioContext?: typeof AudioContext;
}

interface Element {
  dataset: any;
  hidden: any;
  style: any;
  title: any;
  click(): void;
  offsetHeight: any;
}

interface EventTarget {
  closest(selectors: string): any;
  dataset: any;
  checked: any;
  value: any;
  blur(): void;
  id: any;
}

interface HTMLElement {
  value: any;
  checked: any;
  width: any;
  height: any;
  disabled: any;
  getContext(contextId: string, options?: any): any;
  // Egne felt koden legger på elementer (_id, _t, _cls)
  [key: `_${string}`]: any;
}
