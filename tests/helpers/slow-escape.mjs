// Negative control. Do three independent passes over the original input,
// preserving the real answer and tripling the work at both input sizes.
import { escapeText } from "../../dist/escape-inputs.js";

export function slowEscapeText(input) {
  escapeText(input);
  escapeText(input);
  return escapeText(input);
}
