// Ejecuta el código del alumno con Python real (Pyodide) fuera de la interfaz,
// para poder detenerlo si cae en un ciclo infinito.
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
const PY = `
import io, json, traceback
from contextlib import redirect_stdout

def _probar(codigo, prueba):
    buf, ns = io.StringIO(), {'__name__': '__main__'}
    def sale(ok, error=''):
        return json.dumps({'ok': ok, 'salida': buf.getvalue()[:4000], 'error': error})
    def describe(e):
        linea = e.lineno if isinstance(e, SyntaxError) else next(
            (f.lineno for f in reversed(traceback.extract_tb(e.__traceback__)) if f.filename == 'tu_codigo'), None)
        texto = e.msg if isinstance(e, SyntaxError) else str(e)
        return type(e).__name__ + ': ' + texto + (f' (línea {linea})' if linea else '')
    try:
        with redirect_stdout(buf):
            exec(compile(codigo, 'tu_codigo', 'exec'), ns)
    except BaseException as e:
        return sale(False, describe(e))
    ns['salida'] = buf.getvalue()
    try:
        with redirect_stdout(io.StringIO()):
            exec(compile(prueba, 'prueba', 'exec'), ns)
    except AssertionError as e:
        return sale(False, str(e) or describe(e))
    except NameError as e:
        return sale(False, f'Falta definir "{e.name}".' if e.name else describe(e))
    except BaseException as e:
        return sale(False, describe(e))
    return sale(True)
`;
if (typeof importScripts === 'function') {
  let listo;
  // Si el sitio prohíbe la descarga, Pyodide se queda esperando sin avisar: se reporta aquí.
  let bloqueo;
  const vetado = new Promise((_, no) => bloqueo = no);
  vetado.catch(() => {});
  addEventListener('securitypolicyviolation', e => bloqueo(new Error('Descarga bloqueada: ' + e.blockedURI)));
  const cargar = () => listo ||= (async () => {
    importScripts(CDN + 'pyodide.js');
    const py = await loadPyodide({ indexURL: CDN });
    py.runPython(PY);
    return py;
  })();
  cargar().catch(() => {});
  onmessage = async ({ data: { id, codigo, prueba } }) => {
    let py;
    try {
      py = await Promise.race([cargar(), vetado]);
      // Un error de sintaxis se reporta al ejecutar, no aquí.
      await py.loadPackagesFromImports(codigo + '\n').catch(e => { if (!/SyntaxError/.test(e)) throw e; });
    } catch (e) {
      return postMessage({ id, red: true, detalle: String(e) });
    }
    postMessage({ id, corre: true });
    const f = py.globals.get('_probar');
    postMessage({ id, ...JSON.parse(f(codigo, prueba)) });
  };
} else module.exports = { PY };
