# The room at /wall/

The page shows a 3D render as ten pictures, each laid over its own depth, so the room turns with the mouse.

1. `pip install bpy pillow scipy` (Blender as a Python module).
2. Put these Poly Haven (CC0) textures in `scans/`, 2k JPG, named `<name>_d`, `<name>_n` and `<name>_r` for colour, GL normal and roughness: `wood_floor`, `clay_plaster`, `rough_linen`, `oak_veneer_01`, `walnut_veneer`, `natural_walnut_veneer`.
3. `python room.py 1` builds the scene and saves `room.blend`.
4. Render the pictures and depths: `python layers.py 2.4 32 sofa,lamp,chair,small,big,books,red,lantern lay`, then `python layers.py 1 20 shell lay` and `python layers.py 2.5 28 near lay` (the close-up the page opens on). Quick look: `python layers.py .5 8 - lay`.
5. `python pack.py lay ../room` writes `room/*.webp` and `room/depth.bin`, and prints the table that goes in `LAYERS` in `room.js`.
6. The black book with four magazines, and the "About us" magazine on top, are separate layers (`books` and `red`), so the magazine can lift off. To redo only some layers, name them in step 4; the layers left out keep their old picture and depth, so put the new ones in by hand.

Everything is in room units of 1.25 mm. The camera numbers at the top of `layers.py` must match `SHOT`, `CX`, `CY` and `DIST` in `room.js`. `PY` there (and in `pack.py`) is `SHOT.cy`: the row the camera points at. The pictures reach further up than down, so the frames can sit in the middle of the screen.
The posters are in `tex/`, and `tex/frames.json` says where each one hangs and in which frame: wood for past client work (smaller), thin black for websites and desktop apps (biggest), white for phone apps. The same numbers go in `data-x`, `data-y`, `data-w` and `data-h` in `../../index.html`. `posters/` holds the drawings for an earlier set; the ones hanging now were picked from the poster picker, and Paper Rattle's is its moon app icon. `draw.py` and `render.js` made the small framed pictures used in the plain list (no scripting or no 3D).

The opening (the name rolling in, then the room rising) is the `#load` block in `../../index.html`, its styles in `style.css` and `intro()` in `room.js`. It waits for the real files, and never shows for less than about two seconds.

Clicking the books opens "About us" (`#about` in `../../index.html`, the last part of `style.css`, `book.js`). The red picture is swapped for an HTML book lying in exactly the same place, which flies up and opens facing you. Its pages are the HTML sections in `#about`, cut into upright strips so they can bend (`paper()` and `lay()`). `STACK` in `book.js` must match `stack()` in `room.py`. On small screens the book straightens into one scrolling page. `shots/room.jpg` is a crop of the room itself.
