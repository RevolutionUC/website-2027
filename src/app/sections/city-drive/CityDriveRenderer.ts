export function createCityDriveRenderer(canvas: HTMLCanvasElement, track: HTMLDivElement) {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not create the CityDrive canvas context.");
  }
  const drawingContext: CanvasRenderingContext2D = context;
  const whereElement = document.getElementById("where");
  const progressBar = document.getElementById("prog");
  const RS = 3;
  let seed = 5;
  let skySnapshot: HTMLCanvasElement | null = null;
  let skyImage: HTMLImageElement | null = null;
  let sunImage: HTMLImageElement | null = null;
  let farImage: HTMLImageElement | null = null;
  let terminalImage: HTMLImageElement | null = null;
  let streetImage: HTMLImageElement | null = null;
  let bridgeImage: HTMLImageElement | null = null;
  let sidewalkImage: HTMLImageElement | null = null;
  let roadImage: HTMLImageElement | null = null;
  let carImages: (HTMLImageElement | null)[] = [];
  let previousCameraX = 0;
  let personImages: (HTMLImageElement | null)[] = [];

  const trafficCars = [
  { imageIndex: 0, speed: 36, phase: 0.1 },
  { imageIndex: 4, speed: 44, phase: 0.46 },
  { imageIndex: 5, speed: 40, phase: 0.79 },
];

const sidewalkPeople = [
  { imageIndex: 0, direction: 1, speed: 5, phase: 0.04 },
  { imageIndex: 1, direction: -1, speed: 6, phase: 0.19 },
  { imageIndex: 2, direction: 1, speed: 4, phase: 0.34 },
  { imageIndex: 3, direction: -1, speed: 5, phase: 0.49 },
  { imageIndex: 4, direction: 1, speed: 6, phase: 0.64 },
  { imageIndex: 5, direction: -1, speed: 4, phase: 0.79 },
];

let currentCameraX = 0;
let animationFrameId: number | null = null;

  function rnd(): number {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

function drawCarSprite(
  sprite: HTMLImageElement,
  x: number,
  y: number,
  direction: 1 | -1,
  scale: number,
  wheelAngle: number,
  showHeadlights: boolean
): void {
  drawingContext.save();
  drawingContext.translate(x, y);
  drawingContext.scale(direction * scale, scale);

  drawingContext.globalAlpha = 0.35;
  drawingContext.fillStyle = "#0c0618";
  drawingContext.beginPath();
  drawingContext.ellipse(0, 0.5, 18, 2.2, 0, 0, Math.PI * 2);
  drawingContext.fill();
  drawingContext.globalAlpha = 1;

  drawingContext.drawImage(sprite, -17, -18, 34, 20);

  for (const wheelX of [-9, 8]) {
    drawingContext.fillStyle = "#1c1228";
    drawingContext.beginPath();
    drawingContext.arc(wheelX, -3, 3, 0, Math.PI * 2);
    drawingContext.fill();

    drawingContext.fillStyle = "#d8c8e8";
    drawingContext.beginPath();
    drawingContext.arc(wheelX, -3, 1.4, 0, Math.PI * 2);
    drawingContext.fill();

    drawingContext.strokeStyle = "#1c1228";
    drawingContext.lineWidth = 0.5;
    drawingContext.beginPath();
    drawingContext.moveTo(
      wheelX + Math.cos(wheelAngle) * 1.4,
      -3 + Math.sin(wheelAngle) * 1.4
    );
    drawingContext.lineTo(
      wheelX - Math.cos(wheelAngle) * 1.4,
      -3 - Math.sin(wheelAngle) * 1.4
    );
    drawingContext.stroke();
  }

  if (showHeadlights) {
    drawingContext.globalCompositeOperation = "lighter";
    drawingContext.fillStyle = "rgba(255, 220, 140, 0.14)";
    drawingContext.beginPath();
    drawingContext.moveTo(17, -9);
    drawingContext.lineTo(48, -15);
    drawingContext.lineTo(48, -2);
    drawingContext.closePath();
    drawingContext.fill();
  }

  drawingContext.restore();
}

  function mk(w: number, h: number) {
    const offscreen = document.createElement("canvas");
    offscreen.width = Math.ceil(w * RS);
    offscreen.height = Math.ceil(h * RS);

    const x = offscreen.getContext("2d");
    if (!x) {
      throw new Error("Could not create an offscreen canvas context.");
    }

    x.scale(RS, RS);
    return { c: offscreen, x };
  }

    function cl(v: number): number {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }


  function jit(col: string, k: number): string {
    if (!col.startsWith("#")) return col;

    const n = parseInt(col.slice(1), 16);
    const d = (rnd() - 0.5) * k;

    return `rgb(${cl((n >> 16) + d)},${cl((n >> 8 & 255) + d)},${cl((n & 255) + d)})`;
  }

  function poly(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
    wb: number,
    a = 1
  ): void {
    const jitter = () => (rnd() - 0.5) * 2 * wb;

    c.globalAlpha = a;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x + jitter(), y + jitter());

    for (let i = x; i < x + w; i += 3) c.lineTo(i, y + jitter());
    for (let i = y; i < y + h; i += 3) c.lineTo(x + w + jitter(), i);
    for (let i = x + w; i > x; i -= 3) c.lineTo(i, y + h + jitter());
    for (let i = y + h; i > y; i -= 3) c.lineTo(x + jitter(), i);

    c.closePath();
    c.fill();
    c.globalAlpha = 1;
  }

    function strokes(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
    n: number,
    len: number,
    a: number,
    th: number
  ): void {
    c.globalAlpha = a;

    for (let i = 0; i < n; i++) {
      const l = len * (0.5 + rnd());
      c.fillStyle = jit(col, 50);
      c.fillRect(
        x + rnd() * Math.max(1, w - l),
        y + rnd() * h,
        l,
        th * (0.6 + rnd())
      );
    }

    c.globalAlpha = 1;
  }

    function wall(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    col: string
  ): void {
    poly(c, x, y, w, h, col, 0.7);
  }

  function leaf(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    col: string,
    a: number
  ): void {
    c.save();
    c.translate(x, y);
    c.rotate(rnd() * 3.14);
    c.globalAlpha = a;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.55, 0, 0, 6.283);
    c.fill();
    c.restore();
  }

  function circ(
    c: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    col: string,
    a: number
  ): void {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.beginPath();

    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * 6.283;
      const rr = r * (1 + (rnd() - 0.5) * 0.07);
      c.lineTo(cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr);
    }

    c.closePath();
    c.fill();
    c.globalAlpha = 1;
  }

    function paintSunset(): void {
    const rect = canvas.getBoundingClientRect();
    seed = 77;
    const palette = [
      "#1d6275",
      "#35808c",
      "#c98f70",
      "#f2824a",
      "#f27230",
      "#f58334",
      "#f79439",
      "#f9a83e",
      "#fcc454",
      "#ffdf8a",
    ];
    const bandHeight = rect.height / palette.length;
    const brushScale = Math.max(1, rect.height / 300);

    for (let i = 0; i < palette.length; i++) {
      poly(
        drawingContext,
        -4,
        i * bandHeight - 2,
        rect.width + 8,
        bandHeight + 4,
        palette[i],
        1.4 * brushScale
      );
    }

    for (let i = 0; i < palette.length - 1; i++) {
      const y = (i + 1) * bandHeight;

      strokes(
        drawingContext,
        0,
        y - 3 * brushScale,
        rect.width,
        6 * brushScale,
        palette[i + 1],
        Math.ceil(rect.width / 6),
        28 * brushScale,
        0.45,
        2.2 * brushScale
      );


      strokes(
        drawingContext,
        0,
        y - 4 * brushScale,
        rect.width,
        6 * brushScale,
        palette[i],
        Math.ceil(rect.width / 9),
        24 * brushScale,
        0.35,
        2 * brushScale
      );
    }

    if (skyImage && skyImage.complete && skyImage.naturalWidth > 0) {
        const sourceWidth = Math.min(
          skyImage.naturalWidth,
          skyImage.naturalHeight * (rect.width / rect.height)
        );

        drawingContext.drawImage(
          skyImage,
          0, 0, sourceWidth, skyImage.naturalHeight,
          0, 0, rect.width, rect.height
        );
      }


  }
  function cacheSky(): void {
  const snapshot = document.createElement("canvas");
  snapshot.width = canvas.width;
  snapshot.height = canvas.height;

  const snapshotContext = snapshot.getContext("2d");
  if (!snapshotContext) {
    throw new Error("Could not create the CityDrive sky cache.");
  }

  snapshotContext.drawImage(canvas, 0, 0);
  skySnapshot = snapshot;
}

function paintCity(cameraX: number, playerBob = 0): void {
  const rect = canvas.getBoundingClientRect();
  if (!skySnapshot) return;

  drawingContext.clearRect(0, 0, rect.width, rect.height);
  drawingContext.drawImage(skySnapshot, 0, 0, rect.width, rect.height);

const unitScale = rect.height / 180;

if (sunImage && sunImage.complete && sunImage.naturalWidth > 0) {
  const sunSize = 80 * unitScale;

  drawingContext.drawImage(
    sunImage,
    rect.width * 0.62 - cameraX * 0.03 - 40 * unitScale,
    48 * unitScale,
    sunSize,
    sunSize
  );
}

if (farImage && farImage.complete && farImage.naturalWidth > 0) {
  const farWidth =
    farImage.naturalWidth * (rect.height / farImage.naturalHeight);

  drawingContext.drawImage(
    farImage,
    -cameraX * 0.1,
    0,
    farWidth,
    rect.height
  );
}

if (
  terminalImage &&
  terminalImage.complete &&
  terminalImage.naturalWidth > 0
) {
  const terminalWidth =
    terminalImage.naturalWidth * (rect.height / terminalImage.naturalHeight);
  const terminalCenterX =
    rect.width / 2 + rect.width * 5 * 0.22 * 0.66;
  const terminalX =
    terminalCenterX - terminalWidth * 0.555 - cameraX * 0.22;

  drawingContext.drawImage(
    terminalImage,
    terminalX,
    0,
    terminalWidth,
    rect.height
  );
}

  const groundY = 138 * unitScale;
if (
  streetImage &&
  streetImage.complete &&
  streetImage.naturalWidth > 0
) {
  const streetWidth =
    streetImage.naturalWidth * (rect.height / streetImage.naturalHeight);

  drawingContext.drawImage(
    streetImage,
    -cameraX * 0.55,
    0,
    streetWidth,
    rect.height
  );
}
if (
  bridgeImage &&
  bridgeImage.complete &&
  bridgeImage.naturalWidth > 0
) {
  const bridgeWidth =
    bridgeImage.naturalWidth * (rect.height / bridgeImage.naturalHeight);
  const bridgeWorldX =
    rect.width * 5 * 0.34 +
    rect.width * (0.12 + 0.5 * 0.34) +
    22 * unitScale -
    130 * unitScale;

  drawingContext.drawImage(
    bridgeImage,
    bridgeWorldX - cameraX,
    0,
    bridgeWidth,
    rect.height
  );
}

const sidewalkHeight = 50 * unitScale;
const roadTop = groundY + 10 * unitScale;

if (
  sidewalkImage &&
  sidewalkImage.complete &&
  sidewalkImage.naturalWidth > 0
) {
  const tileWidth = 360 * unitScale;
  const sidewalkY = roadTop - sidewalkHeight;
  let tileX = -(cameraX % tileWidth);

  while (tileX < rect.width) {
    drawingContext.drawImage(
      sidewalkImage,
      tileX,
      sidewalkY,
      tileWidth + 0.5,
      sidewalkHeight
    );
    tileX += tileWidth;
  }
}
const peopleTime = performance.now() / 1000;
const personWidth = 16 * unitScale;
const personHeight = 18 * unitScale;
const sidewalkY = roadTop - sidewalkHeight;
const personCycleWidth = rect.width + personWidth;

for (const person of sidewalkPeople) {
  const sprite = personImages[person.imageIndex];

  if (!sprite || !sprite.complete || sprite.naturalWidth === 0) {
    continue;
  }

  const travel =
    (peopleTime * person.speed * unitScale +
      personCycleWidth * person.phase) %
    personCycleWidth;
  const personX =
    person.direction === 1 ? travel - personWidth : rect.width - travel;
  const personY = sidewalkY + sidewalkHeight - personHeight;

  drawingContext.save();

  if (person.direction === -1) {
    drawingContext.translate(personX + personWidth, personY);
    drawingContext.scale(-1, 1);
    drawingContext.drawImage(
      sprite,
      0,
      0,
      personWidth,
      personHeight
    );
  } else {
    drawingContext.drawImage(
      sprite,
      personX,
      personY,
      personWidth,
      personHeight
    );
  }

  drawingContext.restore();
}
  if (
  roadImage &&
  roadImage.complete &&
  roadImage.naturalWidth > 0
) {
  const roadWidth = 360 * unitScale;
  const roadHeight = rect.height - roadTop;
  let roadX = -(cameraX % roadWidth);

  while (roadX < rect.width) {
    drawingContext.drawImage(
      roadImage,
      roadX,
      roadTop,
      roadWidth + 0.5,
      roadHeight
    );
    roadX += roadWidth;
  }
}

const trafficTime = performance.now() / 1000;
const trafficCarWidth = 34 * unitScale;
const trafficCarHeight = 20 * unitScale;
const trafficRoadHeight = rect.height - roadTop;
const cycleWidth = rect.width + trafficCarWidth;
const trafficY =
  roadTop + (trafficRoadHeight - trafficCarHeight) * 0.25;

for (const traffic of trafficCars) {
  const sprite = carImages[traffic.imageIndex];

  if (!sprite || !sprite.complete || sprite.naturalWidth === 0) {
    continue;
  }

  const x =
    rect.width -
    ((trafficTime * traffic.speed * unitScale +
      cycleWidth * traffic.phase) %
      cycleWidth);

  drawCarSprite(
    sprite,
    x + trafficCarWidth / 2,
    trafficY + 18 * unitScale,
    -1,
    unitScale,
    trafficTime * 8,
    true
  );
}

const playerCar = carImages[2];

if (
  playerCar &&
  playerCar.complete &&
  playerCar.naturalWidth > 0
) {
  const carWidth = 34 * unitScale;
  const carHeight = 20 * unitScale;
  const roadHeight = rect.height - roadTop;

  const progress = Math.min(
    1,
    Math.max(0, cameraX / Math.max(1, rect.width * 5))
  );
  const playerX =
    rect.width * (0.12 + progress * 0.5) +
    22 * unitScale -
    carWidth / 2;
  drawCarSprite(
    playerCar,
    playerX + carWidth / 2,
    roadTop +
      (roadHeight - carHeight) / 2 +
      18 * unitScale +
      playerBob * unitScale,
    1,
    unitScale,
    (cameraX / unitScale) * 0.14,
    true
  );
}

}



  function updateScrollProgress(): void {
  const trackTop = window.scrollY + track.getBoundingClientRect().top;
  const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
  const progress = Math.max(
    0,
    Math.min(1, (window.scrollY - trackTop) / maxScroll)
  );

  if (progressBar) {
    progressBar.style.width = `${progress * 100}%`;
  }

  if (whereElement) {
    whereElement.classList.toggle("on", progress > 0.02);
  }

  currentCameraX =
    progress * canvas.getBoundingClientRect().width * 5;
  paintCity(currentCameraX);
}


  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * pixelRatio);
    canvas.height = Math.round(rect.height * pixelRatio);
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    paintSunset();
    cacheSky();
    updateScrollProgress();
  };

  const loadedSky = new Image();
  skyImage = loadedSky;
  loadedSky.onload = resize;
  loadedSky.onerror = () => {
    console.error("Could not load the CityDrive sky image.");
  };
  loadedSky.src = "/city-drive/01-sky.png";

const loadedSun = new Image();
sunImage = loadedSun;
loadedSun.onload = updateScrollProgress;
loadedSun.onerror = () => {
  console.error("Could not load the CityDrive sun image.");
};
loadedSun.src = "/city-drive/02-sun.png";

const loadedFar = new Image();
farImage = loadedFar;
loadedFar.onload = updateScrollProgress;
loadedFar.onerror = () => {
  console.error("Could not load the CityDrive far skyline.");
};
loadedFar.src = "/city-drive/03-far-skyline.png";

function animateCars(now: number): void {
  const cameraVelocity = currentCameraX - previousCameraX;
  previousCameraX = currentCameraX;

  const playerBob =
    Math.abs(cameraVelocity) > 0.3
      ? Math.sin((now / 1000) * 22) * 0.4
      : 0;

  paintCity(currentCameraX, playerBob);
  animationFrameId = window.requestAnimationFrame(animateCars);
}

const loadedTerminal = new Image();
terminalImage = loadedTerminal;
loadedTerminal.onload = updateScrollProgress;
loadedTerminal.onerror = () => {
  console.error("Could not load the Union Terminal image.");
};
loadedTerminal.src = "/city-drive/04-union-terminal.png";

const loadedStreet = new Image();
streetImage = loadedStreet;
loadedStreet.onload = updateScrollProgress;
loadedStreet.onerror = () => {
  console.error("Could not load the CityDrive street image.");
};
loadedStreet.src = "/city-drive/05-street.png";

const loadedBridge = new Image();
bridgeImage = loadedBridge;
loadedBridge.onload = updateScrollProgress;
loadedBridge.onerror = () => {
  console.error("Could not load the Roebling Bridge image.");
};
loadedBridge.src = "/city-drive/06-roebling-bridge.png";

const loadedSidewalk = new Image();
sidewalkImage = loadedSidewalk;
loadedSidewalk.onload = updateScrollProgress;
loadedSidewalk.onerror = () => {
  console.error("Could not load the CityDrive sidewalk image.");
};
loadedSidewalk.src = "/city-drive/07-sidewalk-tile.png";

const loadedRoad = new Image();
roadImage = loadedRoad;
loadedRoad.onload = updateScrollProgress;
loadedRoad.onerror = () => {
  console.error("Could not load the CityDrive road image.");
};
loadedRoad.src = "/city-drive/08-road-tile.png";



const carSpriteNames = [
  "blue",
  "green",
  "player-orange",
  "sky-blue",
  "teal",
  "white",
  "yellow",
];

carSpriteNames.forEach((name, index) => {
  const image = new Image();
  carImages[index] = image;
  image.onload = updateScrollProgress;
  image.onerror = () => {
    console.error(`Could not load CityDrive car sprite: ${name}`);
  };
  image.src = `/city-drive/cars/car-${name}.png`;
});

const personSpriteNames = [
  "walker",
  "walker-scarf",
  "walker-backpack",
  "kid",
  "fan-red-jersey",
  "fan-orange-jersey",
];

personSpriteNames.forEach((name, index) => {
  const image = new Image();
  personImages[index] = image;
  image.onload = updateScrollProgress;
  image.onerror = () => {
    console.error(`Could not load CityDrive person sprite: ${name}`);
  };
  image.src = `/city-drive/people/person-${name}.png`;
});

  resize();
  animationFrameId = window.requestAnimationFrame(animateCars);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", updateScrollProgress, { passive: true });

  return {
    resize,
    destroy() {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateScrollProgress);
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
    },
  };
}