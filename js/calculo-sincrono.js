/* Motor de cálculo ME-07, separado de la presentación y del CMS. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RTSynchronous = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const defaults = Object.freeze({ frequency: 50, poles: 4 });
  function calculate(rawFrequency, rawPoles) {
    const frequency = Number(rawFrequency), poles = Number(rawPoles);
    const errors = {};
    if (String(rawFrequency).trim() === '' || !Number.isFinite(frequency) || frequency < 0.000001 || !Number.isFinite(120 * frequency)) {
      errors.frequency = 'Ingresa una frecuencia mayor o igual a 0,000001 Hz, dentro del rango numérico.';
    }
    if (String(rawPoles).trim() === '' || !Number.isInteger(poles) || poles < 2 || poles > 100 || poles % 2 !== 0) {
      errors.poles = 'Ingresa un número entero y par entre 2 y 100.';
    }
    if (Object.keys(errors).length) return { ok: false, errors };
    const numerator = 120 * frequency;
    return { ok: true, frequency, poles, numerator, rpm: numerator / poles };
  }
  function format(value) {
    if (value !== 0 && (Math.abs(value) < 0.001 || Math.abs(value) >= 1e12)) {
      return value.toExponential(4).replace('.', ',');
    }
    return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 6 }).format(value);
  }
  return Object.freeze({ defaults, calculate, format });
});
