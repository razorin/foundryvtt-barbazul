# La Novia de Barbazul — Sistema Nativo para Foundry VTT v14

Sistema nativo para **Foundry VTT v14** (compatible v13–v14) del juego de rol de horror gótico **La Novia de Barbazul** (*Bluebeard's Bride*), de Whitney «Strix» Beltrán, Marissa Kelly y Sarah Richardson (edición española de Nosolorol).

## Instalación en Foundry VTT v14

En **Sistemas de Juego → Instalar Sistema**, pega esta URL de manifiesto:

```text
https://github.com/razorin/foundryvtt-barbazul/releases/latest/download/system.json
```

## Características principales

- **Ficha compartida de `La Novia` (vista única sin spoilers)**:
  - **Marcador de Prendas** interactivo (3 medallones de *Fidelidad* / 3 de *Deslealtad*).
  - **Gestión completa de las 5 Hermanas**: carga masiva en 1 clic (`Cargar 5 Hermanas`), activar/desactivar Hermanas por partida mediante interruptor o **menú contextual (clic derecho)**, asignación rápida de jugadora con indicador en vivo de conexión, botón `Según conectadas`, paso del **Anillo de Bodas** restringido a Hermanas activas y **botón `Reiniciar`** para preparar una nueva partida reseteando La Novia y todas sus Hermanas.
  - **Aspecto compuesto** sincronizado automáticamente y lista opcional de Prendas/Recuerdos.
- **Libreto de `Hermana` diseñado para mesa**:
  - **Libretos arrastrables** (*Bruja*, *Fatale*, *Furia*, *Madre*, *Virgen* y soporte 100 % homebrew).
  - **La Cara que Ocultas**: elección privada de 1 de las 3 Caras (colapsa automáticamente las otras 2 tras elegirla) con botón **Revelar Cara**.
  - **Movimientos agrupados y colapsables** (*Doncella*, *Anillo*, *Salida*, *Caras*) con **barra de filtros rápidos**, **buscador instantáneo**, preguntas y opciones visibles directamente en la ficha en rejilla de 2 columnas, tiradas `2d6 + Atributo` destacando `10+ / 7–9 / 6−` y acciones de 1 clic sin modales (*Proponer una Verdad*, *Renunciar al Anillo*).
  - **Marcador de Trauma (5 corazones)** con transformación visual carmesí-abismo al entrar en **Desgarro** y recitación del pasaje ritual.
- **Pantalla de la Guardesa (solo DJ)**:
  - Accesible en 1 clic desde el HUD discreto en 3 pestañas: **Amenazas e Improvisación** (Pool persistente de **Preparadas para la partida** con Drag & Drop para añadir y reordenar, multiselección para sorteo aleatorio acotado, **menú contextual con clic derecho** para activar escena, enseñar ilustración o anunciar entrada sin abrir hojas, catálogo deduplicado con buscador instantáneo y filtros por Origen/Ala/Amenaza, control de habitaciones visitadas, generación automática de **Escenas nativas Foundry v14** con ajustes configurables desde el sistema, separación limpia frente a escenas libres, más las 4 Amenazas, 20 Aspectos, 40 Movimientos de Habitación marcables y generador instantáneo de chispa), **Hoja de la Guardesa** (Objetivos, Principios y 12 Movimientos) y **Miedos y Final** (munición leída en vivo de las Hermanas + **La Habitación Prohibida** con los 6 desenlaces).
- **Item `Habitación` editable y extensible**: ficha gótica propia para crear habitaciones desde cero o personalizar cualquiera de las 40 oficiales (ilustración, Ala, Amenaza, Aspecto con sugerencias, descripción, Objetos Misteriosos, Horrores secretos, notas privadas de la Guardesa y vínculo opcional a cualquier Escena propia por selector o arrastrar y soltar).
- **Actor `Habitante`**: fichas para Sirvientes y Horrores con motivación, detalles sensoriales, movimientos propios y secretos de Guardesa.
- **Tema gótico victoriano oscuro + Dice So Nice!**: tarjetas de chat integradas sin bordes por defecto, paleta de obsidiana, azul Barbazul, latón antiguo y sangre seca, sistema de dados propio con cerradura en el 6 del `d6` y 3 sets cromáticos (*Terciopelo de Barbazul*, *Marfil y Sangre*, *Desgarro*).
- **7 compendios completos**: Libretos (5), Movimientos y Caras (25), **Habitaciones — El Libro (40 Items editables organizados en 4 carpetas por Ala con sus ilustraciones oficiales, solo Guardesa)**, Sirvientes y Horrores (12), Prendas y Llaves (12), Tablas de la Guardesa (10, incluida tabla `1d40`) y Diarios/Guías (5, incluido *El Libro de las Habitaciones* completo para la Guardesa).

## Desarrollo y mantenimiento

```bash
# Recompilar los 7 compendios LevelDB desde src/packs/*.json
node tools/build-packs.mjs

# Ejecutar la batería de pruebas automatizadas (incluye validación estricta Foundry v14)
node --test tests/barbazul.test.mjs

# Generar el paquete de release (dist/barbazul.zip y dist/system.json)
node tools/package-release.mjs
```
