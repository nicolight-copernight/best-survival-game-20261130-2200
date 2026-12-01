# La Milpa — sobrevive en el monte

Un juego de supervivencia 2D, original y en español, hecho a mano con
JavaScript y canvas — sin librerías, sin imágenes ni sonidos prestados,
sin red. Todo se dibuja o se sintetiza en el código.

Chepe, un campesino, quedó varado en el monte con su morral. Tiene que
sobrevivir **cinco días**: cosechar la milpa, cocinar en el fogón y
aguantar las noches, cuando rondan el coyote y el Cadejo Negro.

## Cómo se juega

- **WASD o flechas** — caminar por el monte.
- **E** — cosechar lo que tengas cerca: maíz, frijoles, chipilín,
  loroco, plátanos, manzanilla, hierbabuena, leña y piedra.
- **C** — abrir la cocina del fogón: tortillas, frijoles cocidos, atol
  y elotes asados; y los remedios de la abuela: té de manzanilla, té de
  hierbabuena y miel con limón.
- **Espacio** — golpear con el machete.
- **1** comer maíz · **2** comer plátano · **3** encender el ocote ·
  **4** tomar té de manzanilla. Clic en el inventario para comer o tomar
  algo. **R** reiniciar · **M** sonido.

## El monte de noche

El fogón de leña y el ocote espantan a los coyotes. El **Cadejo Negro**,
un perro espectral de ojos rojos, sale en las noches que siguen y aguanta
más machetazos. La **Siguanaba** espera junto al aguada: no te acerques,
que si voltea y te mira con su cara de caballo, te quita salud. El
**Duende** roba comida si el fogón está apagado — espántalo acercándote
y suelta lo robado. Y si ves una sombrita de sombrero enorme en el filo
del monte, es el **Sombrerón**, que solo se deja ver.

## Para correrlo

Sirve `game/` con cualquier servidor estático (por ejemplo
`python3 -m http.server` dentro de `game/`) y abre `index.html` en el
navegador. El mundo nace de una semilla: la misma semilla siembra la
misma milpa (`?seed=123` para elegirla, `?shot=day|night|craft|title`
para ver las escenas de las capturas).
