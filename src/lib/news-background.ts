/** The backdrop of a text post: its colour, deepened so white words stay readable on every choice. */
export function newsBackground(color: string) {
  return `radial-gradient(120% 70% at 50% 0%, color-mix(in oklab, ${color || "#0b6fb8"} 55%, #0b3357), #08294a 92%)`;
}
