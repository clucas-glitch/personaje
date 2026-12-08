// Funciones reutilizables: normalización, map() y suavizado

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Lleva v del rango [min, max] a [0, 1] */
export const normalize = (v, min, max) => (v - min) / (max - min);

export const lerp = (a, b, t) => a + (b - a) * t;

/** Equivalente a map() de p5: rango de entrada -> rango de salida (con tope por defecto) */
export const map = (v, inMin, inMax, outMin, outMax, clampOut = true) => {
  const t = normalize(v, inMin, inMax);
  return lerp(outMin, outMax, clampOut ? clamp(t, 0, 1) : t);
};

/** Suavizado exponencial independiente del fps: lambda alto = sigue más rápido */
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));
