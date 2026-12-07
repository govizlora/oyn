import defaults from "./button-defaults.json";

export function buttonColors(colors = defaults.colors) {
  const neutral = `light-dark(${colors.white}, ${colors.black})`;
  return {
    primary: `light-dark(${colors.black}, ${colors.white})`,
    secondary: neutral,
    ghost: neutral,
    destructive: "#af2838",
  };
}
