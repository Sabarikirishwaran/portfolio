// C14 A_4f_Z16 coordinates, atomic radii and hull edges from c14_scientific_geometry_v11.json.
// Coordinates are in ångströms relative to the central A site.
const vertices = [
  [-2.6, -1.50111, -1.0625, 1.6, "a"],
  [2.6, -1.50111, -1.0625, 1.6, "a"],
  [0.0, 3.00222, -1.0625, 1.6, "a"],
  [-0.0, 0.0, 3.1875, 1.6, "a"],
  [2.6, 1.50111, -0.53125, 1.39, "b1"],
  [-2.6, 1.50111, -0.53125, 1.39, "b1"],
  [-0.0, -3.00222, -0.53125, 1.39, "b1"],
  [2.6, 0.0, 1.59375, 1.39, "b2"],
  [-1.3, 2.25167, 1.59375, 1.32, "b2"],
  [1.3, 2.25167, 1.59375, 1.32, "b2"],
  [1.3, -2.25167, 1.59375, 1.32, "b2"],
  [-1.3, -2.25167, 1.59375, 1.32, "b2"],
  [-2.6, 0.0, 1.59375, 1.39, "b2"],
  [-0.0, -1.50111, -2.65625, 1.24, "b2"],
  [-1.3, 0.75056, -2.65625, 1.39, "b2"],
  [1.3, 0.75056, -2.65625, 1.32, "b2"],
];
const edges = [
  [0, 5], [0, 6], [0, 11], [0, 12], [0, 13], [0, 14],
  [1, 4], [1, 6], [1, 7], [1, 10], [1, 13], [1, 15],
  [2, 4], [2, 5], [2, 8], [2, 9], [2, 14], [2, 15],
  [3, 7], [3, 8], [3, 9], [3, 10], [3, 11], [3, 12],
  [4, 7], [4, 9], [4, 15], [5, 8], [5, 12], [5, 14],
  [6, 10], [6, 11], [6, 13], [7, 9], [7, 10], [8, 9],
  [8, 12], [10, 11], [11, 12], [13, 14], [13, 15], [14, 15],
];
const secondsPerTurn = 204;
const secondsPerHydrogenHop = 12;
// Face-sharing cycles from the 4f site's incident tetrahedra. Index 16 is the central A site.
const hydrogenPaths = [
  [[0, 5, 12, 16], [5, 8, 12, 16], [2, 5, 8, 16], [2, 5, 14, 16], [0, 5, 14, 16]],
  [[3, 7, 10, 16], [3, 10, 11, 16], [6, 10, 11, 16], [1, 6, 10, 16], [1, 7, 10, 16]],
];
const tetrahedronFaces = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];

const stage = document.querySelector("#alloy-stage");
const canvas = document.querySelector("#alloy-canvas");
const context = canvas.getContext("2d", { alpha: false });

if (context) setupCage();

function setupCage() {
  const play = document.querySelector("#spin");
  const centreBonds = document.querySelector("#environment");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const style = getComputedStyle(document.documentElement);
  const colours = Object.fromEntries(["a", "b1", "b2", "h"].map(site =>
    [site, style.getPropertyValue("--site-" + site).trim()]
  ));
  const points = vertices.map(([x, y, z, radius, site]) => ({
    ...referenceView(x, y, z), radius, colour: colours[site]
  }));
  const centreIndex = points.length;
  points.push({ x: 0, y: 0, z: 0, radius: 1.6, colour: colours.a });
  const routes = hydrogenPaths.map(prepareRoute);
  const outerRadius = Math.max(...points.map(point => Math.hypot(point.x, point.y, point.z)));
  const display = { width: 1, height: 1 };
  const manual = { pitch: 0, yaw: 0 };
  let elapsed = 0;
  let playing = !motion.matches;
  let showCentre = true;
  let onScreen = false;
  let frame = 0;
  let lastTime = null;
  let pointer = null;

  stage.hidden = false;
  document.querySelector(".alloy-legend").hidden = false;
  document.querySelector(".alloy-controls").hidden = false;
  updatePlayLabel();

  function draw() {
    const { width, height } = display;
    const scale = Math.min(width, height) / (outerRadius * 2.52);
    const angle = 2 * Math.PI * (elapsed % secondsPerTurn) / secondsPerTurn;
    const project = projector(manual.pitch + 0.12 * Math.sin(angle), manual.yaw + angle, width, height, scale);
    const projected = points.map(project);
    const hub = projected[centreIndex];
    const migrating = routes.map((route, index) =>
      migrate(route, points, elapsed / secondsPerHydrogenHop + index * 4.2)
    );

    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);

    if (showCentre) {
      for (let index = 0; index < centreIndex; index++) drawLine(hub, projected[index], "#263335", 0.8, 0.29);
    }
    for (const [first, second] of edges) {
      const a = projected[first];
      const b = projected[second];
      const depth = (a.depth + b.depth) / (2 * outerRadius);
      drawLine(a, b, "#151b1d", 1.42 + 0.38 * depth, 0.78 + 0.21 * depth);
    }

    for (const { from, to, fade } of migrating) {
      drawTetrahedron(from.map(index => projected[index]), 1 - fade);
      drawTetrahedron(to.map(index => projected[index]), fade);
    }

    const atoms = points.map((atom, index) => {
      const point = projected[index];
      return {
        point,
        colour: atom.colour,
        radius: atom.radius * scale * 0.132,
        opacity: 0.48 + (point.depth / outerRadius + 1) * 0.255
      };
    });
    for (const { position } of migrating) {
      atoms.push({ point: project(position), colour: colours.h, radius: scale * 0.136, opacity: 1 });
    }
    atoms.sort((a, b) => a.point.depth - b.point.depth);
    for (const { point, radius, colour, opacity } of atoms) drawAtom(point, radius, colour, opacity);
  }

  function tick(time) {
    frame = 0;
    if (!playing || !onScreen || document.hidden) return;
    if (lastTime !== null && !pointer) elapsed += Math.min((time - lastTime) / 1000, 0.06);
    lastTime = time;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    if (playing && onScreen && !document.hidden) {
      if (!frame) {
        lastTime = null;
        frame = requestAnimationFrame(tick);
      }
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function updatePlayLabel() {
    play.textContent = playing ? "Pause animation" : "Play animation";
  }

  function setPlaying(value) {
    playing = value;
    updatePlayLabel();
    syncAnimation();
  }

  play.addEventListener("click", () => setPlaying(!playing));
  motion.addEventListener("change", event => {
    if (event.matches) setPlaying(false);
  });
  centreBonds.addEventListener("click", () => {
    showCentre = !showCentre;
    centreBonds.setAttribute("aria-pressed", String(showCentre));
    draw();
  });

  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    pointer = { x: event.clientX, y: event.clientY };
  });
  stage.addEventListener("pointermove", event => {
    if (!pointer || !stage.hasPointerCapture(event.pointerId)) return;
    manual.yaw += (event.clientX - pointer.x) * 0.012;
    manual.pitch += (event.clientY - pointer.y) * 0.012;
    pointer = { x: event.clientX, y: event.clientY };
    draw();
  });
  stage.addEventListener("lostpointercapture", () => { pointer = null; });

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    syncAnimation();
  }).observe(stage);
  document.addEventListener("visibilitychange", syncAnimation);
  new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    display.width = stage.clientWidth;
    display.height = stage.clientHeight;
    if (!display.width || !display.height) return;
    canvas.width = Math.round(display.width * ratio);
    canvas.height = Math.round(display.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }).observe(stage);
}

// Start from the orthographic viewing direction in the supplied cage renderer.
function referenceView(x, y, z) {
  const view = unit([1.18, -1.34, 0.92]);
  const right = unit([-view[1], view[0], 0]);
  const up = [-view[2] * right[1], view[2] * right[0], view[0] * right[1] - view[1] * right[0]];
  const dot = axis => x * axis[0] + y * axis[1] + z * axis[2];
  return { x: dot(right), y: dot(up), z: dot(view) };
}

function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
}

function projector(pitch, yaw, width, height, scale) {
  const [cx, cy] = [pitch, yaw].map(Math.cos);
  const [sx, sy] = [pitch, yaw].map(Math.sin);
  return point => {
    const y = point.y * cx - point.z * sx;
    const z = point.y * sx + point.z * cx;
    return {
      x: width / 2 + (point.x * cy + z * sy) * scale,
      y: height / 2 - y * scale,
      depth: z * cy - point.x * sy
    };
  };
}

function prepareRoute(cells) {
  return cells.map((from, index) => {
    const to = cells[(index + 1) % cells.length];
    return { from, to, shared: from.filter(vertex => to.includes(vertex)) };
  });
}

function centroid(indices, points) {
  const sum = { x: 0, y: 0, z: 0 };
  for (const index of indices) {
    const point = points[index];
    sum.x += point.x;
    sum.y += point.y;
    sum.z += point.z;
  }
  return { x: sum.x / indices.length, y: sum.y / indices.length, z: sum.z / indices.length };
}

function interpolate(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

function smoothstep(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

function migrate(route, atoms, progress) {
  const step = Math.floor(progress);
  const phase = progress - step;
  const { from, to, shared } = route[step % route.length];
  const face = centroid(shared, atoms);
  // The path crosses the shared face between the two tetrahedra and never cuts outside them.
  const position = phase < 0.5
    ? interpolate(centroid(from, atoms), face, smoothstep(phase * 2))
    : interpolate(face, centroid(to, atoms), smoothstep(phase * 2 - 1));
  return { position, from, to, fade: smoothstep((phase - 0.37) / 0.26) };
}

function drawTetrahedron(points, weight) {
  if (weight < 0.01) return;
  context.fillStyle = "#0baa88";
  context.strokeStyle = "#00735b";
  context.lineWidth = 1.35;
  for (const [i, j, k] of tetrahedronFaces) {
    const [a, b, c] = [points[i], points[j], points[k]];
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.lineTo(c.x, c.y);
    context.closePath();
    context.globalAlpha = weight * 0.115;
    context.fill();
    context.globalAlpha = weight * 0.64;
    context.stroke();
  }
  context.globalAlpha = 1;
}

function drawLine(a, b, colour, width, opacity) {
  context.globalAlpha = opacity;
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.lineTo(b.x, b.y);
  context.lineWidth = width;
  context.strokeStyle = colour;
  context.stroke();
  context.globalAlpha = 1;
}

function drawAtom(point, radius, colour, opacity) {
  context.globalAlpha = opacity;
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
  context.fillStyle = colour;
  context.fill();
  context.strokeStyle = "#172427";
  context.lineWidth = 1.45;
  context.stroke();
  context.globalAlpha = 1;
}
const navigation = document.querySelectorAll(".nav-links a");
function updateCurrentLink() {
  for (const link of navigation) {
    if (link.hash === location.hash) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", updateCurrentLink);
updateCurrentLink();

