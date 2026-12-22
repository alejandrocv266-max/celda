// Comprueba el banco con el mismo Python que usa la app. Uso: npm install && node verificar.js [desde hasta]  (unidades, opcional)
const { loadPyodide } = require('pyodide');
const U = require('./docs/contenido.js'), { PY } = require('./docs/worker.js');
const [desde = 0, hasta = 99] = process.argv.slice(2).map(Number);
(async () => {
  const py = await loadPyodide();
  await py.loadPackage(['numpy', 'pandas', 'scikit-learn'], { messageCallback() {} });
  py.runPython(PY);
  const f = py.globals.get('_probar'), correr = (c, t = '') => JSON.parse(f(c, t));
  const compila = c => correr('import ast\nast.parse(' + JSON.stringify(c) + ')').error;
  let n = 0, mal = 0;
  const falla = (id, m) => { mal++; console.log('MAL', id, m); };
  U.forEach((u, i) => i >= desde && i <= hasta && u.l.forEach((l, j) => l.e.forEach((e, k) => {
    const id = `${i}.${j}.${k} ${e.k}`; n++;
    if (e.k === 'op' && (e.o.length !== 4 || new Set(e.o).size !== 4)) falla(id, 'opciones');
    if (e.k === 'sal') { const s = correr(e.c); if (s.error || s.salida.trim() !== e.a) falla(id, `${s.error} salió ${JSON.stringify(s.salida)}, dice ${e.a}`); }
    if (e.k === 'hue') {
      if (e.c.split('___').length - 1 !== e.a.length) falla(id, 'huecos');
      let q = 0; const er = compila(e.c.replace(/___/g, () => e.a[q++])); if (er) falla(id, er);
    }
    if (e.k === 'ord') { const er = compila(e.c); if (er) falla(id, er); }
    if (e.k === 'bug') {
      if (e.a > e.c.split('\n').length) falla(id, 'línea');
      if (/truena/.test(e.q) && !/corregir/.test(e.q)) { const s = correr(e.c.replace(/input\(.*?\)/, '"30"')); const m = /línea (\d+)/.exec(s.error); if (+m?.[1] !== e.a) falla(id, s.error || 'no truena'); }
    }
    if (e.k === 'cod') {
      const s = correr(e.sol, e.t); if (!s.ok) falla(id, 'solución: ' + s.error);
      if (correr(e.s, e.t).ok) falla(id, 'el punto de partida ya pasa');
    }
  })));
  console.log(`${n} ejercicios, ${mal} con problemas`);
  process.exit(mal ? 1 : 0);
})();
