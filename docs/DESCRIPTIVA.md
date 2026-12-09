# Edición descriptiva de la investigación de cursos

## Alcance aprobado el 09-12-2026

El propietario autorizó dos fases: adaptar la presentación (5/10) y verificar/preparar entrega (4/10). Audiencia: equipos que reutilizan los datos de investigación. Se parte de la v1.0.12 publicada, sin incorporar la candidata UX-11.4 ni sustituir producción.

- Cuatro accesos: Oferta existente, Señales de demanda, Precios observados y Métodos y fuentes.
- Entrada directa a Oferta, conservando gráficos, filtros, clasificaciones y catálogo completo.
- Señales de demanda en su sección, con sus unidades, fuentes y limitaciones.
- Precios observados con las categorías comparables OX originales, sin hipótesis de tarifa ni prioridades comerciales.
- Bitácora disponible desde Métodos y fuentes como consulta secundaria.
- Fichas de oferta: producto, proveedor, público, modalidad, importe y fuente primero; registro completo desplegable.
- No se agregan asociaciones entre oferta/demanda ni con la radiografía. Los IDs relacionados permanecen como texto en el registro completo.

## Integridad y construcción

`python -m scripts.build_descriptiva` produce `dist/descriptiva/index.html` y su manifiesto. El HTML es autónomo, con datos y logos integrados.

El constructor parte de `assemble(verify=True)`, baseline SHA-256 `82f57a273302275b2458f854fbb7a583f674b578f0fbd5ef063b09bf7515e7c7`, y compara literalmente los tres bloques JSON antes y después. Permanecen 392 ofertas, 709 búsquedas, 24 señales y 6 decisiones: 1.131 registros. Las decisiones quedan conservadas en los datos, fuera de las vistas de esta edición.

Los archivos originales de `data/`, plantilla, JS, CSS, logos y manifiesto v1.0.12 permanecen sin cambios. Las modificaciones de presentación se aplican en memoria al generar la edición; se versionan en `src/descriptiva/` y `scripts/build_descriptiva.py`. El repositorio conserva `git.deploymentEnabled:false` y no se vincula Git a Vercel.

## Cierre verificable

- `python scripts/build.py --check` y suite Python original más pruebas de integridad del candidato.
- Sintaxis JavaScript del HTML generado.
- Navegador Chromium: cuatro accesos, filtros, precios nulos y cero, UF, fichas O/D, exportación, bitácora, escritorio y móvil 390/320 px, navegación con teclado y apertura autónoma sin red.
- Comparación con la rama base para confirmar que no cambiaron fuentes originales o datos.
- Preview Vercel aislado y revisión visual en navegador conectado. No se promueven aliases de producción.

El QA no recertifica precios vigentes ni fuentes externas, y no es una prueba con usuarios finales. La adaptación conserva el corte de evidencia de noviembre de 2026. Reversión: cerrar/revertir el PR; no hay migraciones.
