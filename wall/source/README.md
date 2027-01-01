# The room at /wall/

The page shows a 3D render as nine pictures, each laid over its own depth, so the room turns with the mouse.

1. `pip install bpy pillow scipy` (Blender as a Python module).
2. Put these Poly Haven (CC0) textures in `scans/`, 2k JPG, named `<name>_d`, `<name>_n` and `<name>_r` for colour, GL normal and roughness: `wood_floor`, `clay_plaster`, `rough_linen`, `oak_veneer_01`, `walnut_veneer`, `natural_walnut_veneer`.
3. `python room.py 1` builds the scene and saves `room.blend`.
4. Render the pictures and depths: `python layers.py 2.4 32 sofa,lamp,chair,small,big,books,lantern lay`, then `python layers.py 1 20 shell lay` and `python layers.py 2.5 28 near lay` (the close-up the page opens on). Quick look: `python layers.py .5 8 - lay`.
5. `python pack.py lay ../room` writes `room/*.webp` and `room/depth.bin`, and prints the table that goes in `LAYERS` in `room.js`.
6. `python unstack.py ../room` lifts the red book off the black one: it splits `books.webp` into `books.webp` and `red.webp`, and prints the `red` line for `LAYERS`. Run it once, on fresh files from step 5.

Everything is in room units of 1.25 mm. The camera numbers at the top of `layers.py` must match `SHOT`, `CX`, `CY` and `DIST` in `room.js`.
The posters are in `tex/`. `draw.py` and `render.js` made the small framed pictures used in the plain list (no scripting or no 3D).

The opening (the name rolling in, then the room rising) is the `#load` block in `index.html`, its styles in `style.css` and `intro()` in `room.js`. It waits for the real files, and never shows for less than about two seconds.

Clicking the books opens "About us" (`#about` in `index.html`, the last part of `style.css`, `book.js`). The red picture is swapped for an HTML book lying in exactly the same place, which flies up, opens and stays at a slight angle. `STACK` in `book.js` must match `stack()` in `room.py`. On small screens the book straightens into one scrolling page. `shots/room.jpg` is the article's photo, a crop of the room itself.
