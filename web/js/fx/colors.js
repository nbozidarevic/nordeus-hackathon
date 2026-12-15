// Shared world-space HP bar colors. The original draws 1x1 Black / Red /
// LimeGreen textures through a Color.Chocolate (210,105,30) tint, which
// multiplies to these exact shipped values (verified against the 2013
// gameplay video: dark olive fill, deep red low-HP fill, black frame).
export const HP_BAR = {
  frame: 0x000000,
  green: 0x295406, // LimeGreen(50,205,50) x Chocolate / 255
  red: 0xd20000, // Red(255,0,0) x Chocolate / 255
};
