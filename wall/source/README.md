# The room at /wall/

The page shows a 3D render as eight pictures, each laid over its own depth, so the room turns with the mouse.

1. `pip install bpy pillow scipy` (Blender as a Python module).
2. Put these Poly Haven (CC0) textures in `scans/`, 2k JPG, named `<name>_d`, `<name>_n` and `<name>_r` for colour, GL normal and roughness: `wood_floor`, `clay_plaster`, `rough_linen`, `oak_veneer_01`, `walnut_veneer`, `natural_walnut_veneer`.
3. `python room.py 1` builds the scene and saves `room.blend`.
4. `python layers.py 1.55 32 - lay` renders the pictures and depths. Quick look: `python layers.py .5 8 - lay`.
5. `python pack.py lay ../room` writes `room/*.webp` and `room/depth.bin`, and prints the table that goes in `LAYERS` in `room.js`.

Everything is in room units of 1.25 mm. The camera numbers at the top of `layers.py` must match `SHOT`, `CX`, `CY` and `DIST` in `room.js`.
The posters are in `tex/`. `draw.py` and `render.js` made the small framed pictures used in the plain list (no scripting or no 3D).
