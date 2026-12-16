# CV site

My CV, live at [jackellinsworth.live](https://jackellinsworth.live). Skills are plotted on an interactive map, and picking a job or project draws routes to everything I used there. There's also a small model of multi-region DNS failover you can break.

Plain HTML, CSS and JavaScript modules. No build step: GitHub Pages serves this folder as it is, and pushing to `main` publishes it.

## Structure

```
index.html           the page, readable without JavaScript
css/style.css        styling, dark and light themes, print
js/graph-data.js     every point on the map. Add a skill by adding a line
js/graph.js          draws the map with D3
js/failover.js       the region failover model
js/app.js            page state with Alpine.js: theme, search, detail panel
js/vendor/           D3 (only the modules used) and Alpine.js
fonts/               B612 and its licence
```

## Running it

JavaScript modules don't load from `file://`, so serve the folder:

```
python3 -m http.server
```

Then open http://localhost:8000.

## Notes

- Cmd+K or Ctrl+K opens search. Arrow keys move around the map when it has focus.
- Points can be linked to directly, for example `/#map/kubernetes`.
- Dark/light follows the system setting until you pick one, then it's remembered.
- Printing gives a plain black and white paper CV.
- When adding a skill to the map, add it to the "All skills" list in `index.html` too.
