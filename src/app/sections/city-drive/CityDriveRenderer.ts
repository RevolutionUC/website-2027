export function createCityDriveRenderer(
  canvas: HTMLCanvasElement,
  actorsCanvas: HTMLCanvasElement,
  track: HTMLDivElement
) {
  const context = canvas.getContext("2d");
  const actorsContext = actorsCanvas.getContext("2d");

  if (!context) {
    throw new Error("Could not create the CityDrive canvas context.");
  }
  if (!actorsContext) {
    throw new Error("Could not create the CityDrive actors canvas context.");
  }
  const drawingContext: CanvasRenderingContext2D = context;
  const actorsDrawingContext: CanvasRenderingContext2D = actorsContext;
  const whereElement = document.getElementById("where");
  const whereTextElement = document.getElementById("whereTxt");
  const progressBar = document.getElementById("prog");
  const heroElement = document.getElementById("hero");
  const hintElement = document.getElementById("hint");
  const headerElement = document.querySelector<HTMLElement>("header");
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
  let streetLampImage: HTMLImageElement | null = null;
  let glowImage: HTMLImageElement | null = null;
  let roadImage: HTMLImageElement | null = null;
  let carImages: (HTMLImageElement | null)[] = [];
  let previousCameraX = 0;
  let personImages: (HTMLImageElement | null)[] = [];
  let footballImage: HTMLImageElement | null = null;

  const trafficCars = [
  { imageIndex: 0, speed: 36, phase: 0.1 },
  { imageIndex: 4, speed: 44, phase: 0.46 },
  { imageIndex: 5, speed: 40, phase: 0.79 },
];

const sidewalkPeople = [
  { direction: 1, speed: 5, phase: 0.04, color: "#0f2b38" },
  { direction: -1, speed: 6, phase: 0.19, color: "#13404f" },
  { direction: 1, speed: 4, phase: 0.34, color: "#1b4a5e" },
  { direction: -1, speed: 5, phase: 0.49, color: "#173f52" },
];

let currentCameraX = 0;
let animationFrameId: number | null = null;
const roadsideSignDefinitions = [
  { id: "sched", progress: 0.16, anchorUnits: 144, pole: true },
  { id: "about", progress: 0.31, anchorUnits: 144, pole: true },
  { id: "spon", progress: 0.46, anchorUnits: 118, pole: false },
  { id: "tracks", progress: 0.61, anchorUnits: 144, pole: false },
  { id: "faq", progress: 0.76, anchorUnits: 144, pole: true },
  { id: "subway", progress: 0.91, anchorUnits: 144, pole: false },
];
const locationStops = [
  { progress: 0.16, label: "Schedule" },
  { progress: 0.31, label: "About us" },
  { progress: 0.46, label: "Our sponsors" },
  { progress: 0.61, label: "Tracks" },
  { progress: 0.76, label: "FAQ" },
  { progress: 0.91, label: "Explore Rev UC" },
];
let roadsideSigns: {
  element: HTMLElement;
  progress: number;
  worldX: number;
  anchorY: number;
  width: number;
  scale: number;
}[] = [];

  function rnd(): number {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

function drawCarSprite(
  context: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  x: number,
  y: number,
  direction: 1 | -1,
  scale: number,
  wheelAngle: number,
  showHeadlights: boolean
): void {
  context.save();
  context.translate(x, y);
  context.scale(direction * scale, scale);

  context.globalAlpha = 0.35;
  context.fillStyle = "#0c0618";
  context.beginPath();
  context.ellipse(0, 0.5, 18, 2.2, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;

  context.drawImage(sprite, -17, -18, 34, 20);

  for (const wheelX of [-9, 8]) {
    context.fillStyle = "#1c1228";
    context.beginPath();
    context.arc(wheelX, -3, 3, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#d8c8e8";
    context.beginPath();
    context.arc(wheelX, -3, 1.4, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#1c1228";
    context.lineWidth = 0.5;
    context.beginPath();
    context.moveTo(
      wheelX + Math.cos(wheelAngle) * 1.4,
      -3 + Math.sin(wheelAngle) * 1.4
    );
    context.lineTo(
      wheelX - Math.cos(wheelAngle) * 1.4,
      -3 - Math.sin(wheelAngle) * 1.4
    );
    context.stroke();
  }

  if (showHeadlights) {
    context.globalCompositeOperation = "lighter";
    context.fillStyle = "rgba(255, 220, 140, 0.14)";
    context.beginPath();
    context.moveTo(17, -9);
    context.lineTo(48, -15);
    context.lineTo(48, -2);
    context.closePath();
    context.fill();
  }

  context.restore();
}

function drawWalkingPerson(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  direction: number,
  scale: number,
  phase: number,
  color: string
): void {
  const stride = Math.sin(phase) * 2.5;
  const armSwing = Math.sin(phase + Math.PI) * 1.8;

  context.save();
  context.translate(x, baseY);
  context.scale(direction * scale, scale);
  context.lineCap = "round";
  context.lineWidth = 1.3;
  context.strokeStyle = "#0b2430";

  context.beginPath();
  context.moveTo(0, -5.5);
  context.lineTo(stride, 0);
  context.moveTo(0, -5.5);
  context.lineTo(-stride, 0);
  context.stroke();

  context.beginPath();
  context.moveTo(0, -9.5);
  context.lineTo(armSwing, -6);
  context.moveTo(0, -9.5);
  context.lineTo(-armSwing, -6);
  context.stroke();

  context.fillStyle = color;
  context.beginPath();
  context.ellipse(0, -8, 1.8, 3, 0, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.arc(0.4, -12, 1.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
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

    if (
      streetLampImage &&
      streetLampImage.complete &&
      streetLampImage.naturalWidth > 0
    ) {
      const lampWidth = (streetLampImage.naturalWidth / RS) * unitScale;
      const lampHeight = (streetLampImage.naturalHeight / RS) * unitScale;
      const glowSize = glowImage
        ? (glowImage.naturalWidth / RS) * unitScale
        : 0;
      const lampBaseY = sidewalkY + sidewalkHeight;

      for (let lampIndex = 0; lampIndex < 3; lampIndex += 1) {
        const lampX = tileX + (60 + lampIndex * 120) * unitScale;
        const lampY = lampBaseY - lampHeight;

        if (glowImage?.complete && glowImage.naturalWidth > 0) {
          const pulse =
            0.2 +
            (Math.sin(performance.now() / 750 + lampIndex) + 1) * 0.05;
          drawingContext.save();
          drawingContext.globalAlpha = pulse;
          drawingContext.globalCompositeOperation = "lighter";
          drawingContext.drawImage(
            glowImage,
            lampX + 5 * unitScale - glowSize / 2,
            lampY + 10 * unitScale - glowSize / 2,
            glowSize,
            glowSize
          );
          drawingContext.restore();
        }

        drawingContext.drawImage(
          streetLampImage,
          lampX - lampWidth / 3,
          lampY,
          lampWidth,
          lampHeight
        );
      }
    }

    tileX += tileWidth;
  }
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
    drawingContext,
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

function paintActors(now: number, cameraX: number): void {
  const rect = actorsCanvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  actorsDrawingContext.clearRect(0, 0, rect.width, rect.height);

  const unitScale = rect.height / 180;
  const groundY = 138 * unitScale;
  const sidewalkHeight = 50 * unitScale;
  const roadTop = groundY + 10 * unitScale;
  const sidewalkY = roadTop - sidewalkHeight;
  const personWidth = 16 * unitScale;
  const personHeight = 18 * unitScale;
  const peopleTime = now / 1000;
  const personCycleWidth = rect.width + personWidth;
  const worldWidth = rect.width * 6;

  for (const person of sidewalkPeople) {
    const travel =
      (peopleTime * person.speed * unitScale +
        rect.width * person.phase) %
      personCycleWidth;
    const localX =
      person.direction === 1 ? travel - personWidth : rect.width - travel;
    const personY = sidewalkY + sidewalkHeight - personHeight;
    const walkPhase =
      peopleTime * person.speed * 1.15 + person.phase * Math.PI * 2;

    for (let worldX = localX; worldX < worldWidth; worldX += personCycleWidth) {
      const personX = worldX - cameraX;
      if (personX + personWidth <= 0 || personX >= rect.width) continue;

      drawWalkingPerson(
        actorsDrawingContext,
        personX + personWidth / 2,
        personY + personHeight,
        person.direction,
        unitScale,
        walkPhase,
        person.color
      );
    }
  }

  const redFan = personImages[4];
  const orangeFan = personImages[5];

  if (
    footballImage?.complete &&
    footballImage.naturalWidth > 0 &&
    redFan?.complete &&
    redFan.naturalWidth > 0 &&
    orangeFan?.complete &&
    orangeFan.naturalWidth > 0
  ) {
    const fanGap = rect.width * 0.16;
    const leftX = worldWidth * 0.5 - fanGap / 2 - cameraX;
    const rightX = leftX + fanGap;
    const personY = sidewalkY + sidewalkHeight - personHeight;
    const tossPhase = (peopleTime % 2.4) / 2.4;
    const flightProgress =
      tossPhase < 0.5 ? tossPhase * 2 : (1 - tossPhase) * 2;
    const ballWidth = 6 * unitScale;
    const ballHeight = 4 * unitScale;
    const ballX =
      leftX +
      personWidth / 2 +
      (rightX - leftX) * flightProgress;
    const ballY =
      personY +
      personHeight * 0.55 -
      Math.sin(Math.PI * flightProgress) * 8 * unitScale;

    actorsDrawingContext.drawImage(
      redFan,
      leftX,
      personY,
      personWidth,
      personHeight
    );

    actorsDrawingContext.save();
    actorsDrawingContext.translate(rightX + personWidth, personY);
    actorsDrawingContext.scale(-1, 1);
    actorsDrawingContext.drawImage(
      orangeFan,
      0,
      0,
      personWidth,
      personHeight
    );
    actorsDrawingContext.restore();

    actorsDrawingContext.drawImage(
      footballImage,
      ballX - ballWidth / 2,
      ballY - ballHeight / 2,
      ballWidth,
      ballHeight
    );
  }

  const trafficTime = peopleTime;
  const trafficCarWidth = 34 * unitScale;
  const trafficRoadHeight = rect.height - roadTop;
  const cycleWidth = rect.width + trafficCarWidth;
  const trafficY =
    roadTop + (trafficRoadHeight - 20 * unitScale) * 0.25;

  for (const traffic of trafficCars) {
    const sprite = carImages[traffic.imageIndex];
    if (!sprite || !sprite.complete || sprite.naturalWidth === 0) continue;

    const travel =
      (trafficTime * traffic.speed * unitScale +
        rect.width * traffic.phase) %
      cycleWidth;
    const localX = rect.width - travel;

    for (let worldX = localX; worldX < worldWidth; worldX += cycleWidth) {
      const x = worldX - cameraX;
      if (x + trafficCarWidth <= 0 || x >= rect.width) continue;

      drawCarSprite(
        actorsDrawingContext,
        sprite,
        x + trafficCarWidth / 2,
        trafficY + 18 * unitScale,
        -1,
        unitScale,
        trafficTime * 8,
        true
      );
    }
  }
}

function fitRoadsideSigns(): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const unitScale = rect.height / 180;
  const topPadding =
    Math.max(
      rect.height * 0.35,
      headerElement?.getBoundingClientRect().bottom ?? 0,
      whereElement?.getBoundingClientRect().bottom ?? 0
    ) + 18;
  const maxScale = Math.min(
    1.4,
    Math.max(1, unitScale / 3.8, rect.width < 600 ? 1 : rect.width / 680)
  );
  roadsideSigns = [];

  for (const definition of roadsideSignDefinitions) {
    const element = document.getElementById(definition.id);
    if (!element) {
      console.error(`Could not find the CityDrive ${definition.id} sign.`);
      continue;
    }

    element.style.display = "block";
    element.style.transform = "none";
    element.style.setProperty("--pole", "0px");

    const anchorY = definition.anchorUnits * unitScale;
    const availableHeight = Math.max(1, anchorY - topPadding);
    const heightWithoutPole = element.offsetHeight;
    if (definition.pole) {
      const poleHeight = Math.max(
        26,
        Math.min(170, (availableHeight - heightWithoutPole) * 0.6)
      );
      element.style.setProperty("--pole", `${poleHeight}px`);
    }

    const width = element.offsetWidth;
    const height = element.offsetHeight;
    if (width === 0 || height === 0) {
      console.error(`Could not measure the CityDrive ${definition.id} sign.`);
      element.style.display = "none";
      continue;
    }

    const scale = Math.max(
      0.5,
      Math.min(maxScale, (rect.width * 0.96) / width, availableHeight / height)
    );

    element.style.transformOrigin = "50% 100%";
    element.style.display = "none";
    roadsideSigns.push({
      element,
      progress: definition.progress,
      worldX: 0,
      anchorY,
      width: width * scale,
      scale,
    });
  }

  const cameraTravel = rect.width * 5;
  const firstCenter = rect.width / 2 + cameraTravel * 0.05;
  const lastCenter = rect.width / 2 + cameraTravel;
  const signGap = 28;
  const signGaps: number[] = [];

  for (let index = 0; index < roadsideSigns.length - 1; index += 1) {
    signGaps.push(
      (roadsideSigns[index].width + roadsideSigns[index + 1].width) / 2 +
        signGap
    );
  }

  const requiredSpan = signGaps.reduce((total, gap) => total + gap, 0);
  const availableSpan = lastCenter - firstCenter;
  if (requiredSpan > availableSpan) {
    const fixedGap = signGap * signGaps.length;
    const widthSpan = requiredSpan - fixedGap;
    const compression = Math.max(
      0.5,
      (availableSpan - fixedGap) / Math.max(1, widthSpan)
    );

    for (const sign of roadsideSigns) {
      sign.width *= compression;
      sign.scale *= compression;
    }
  }

  for (let index = 0; index < signGaps.length; index += 1) {
    signGaps[index] =
      (roadsideSigns[index].width + roadsideSigns[index + 1].width) / 2 +
      signGap;
  }

  let previousCenter = firstCenter;
  for (let index = 0; index < roadsideSigns.length; index += 1) {
    const sign = roadsideSigns[index];
    const preferredCenter =
      rect.width / 2 + sign.progress * cameraTravel;
    const minimumCenter =
      index === 0 ? firstCenter : previousCenter + signGaps[index - 1];
    const remainingSpan = signGaps
      .slice(index)
      .reduce((total, gap) => total + gap, 0);
    const maximumCenter = lastCenter - remainingSpan;
    sign.worldX = Math.max(
      minimumCenter,
      Math.min(preferredCenter, maximumCenter)
    );
    previousCenter = sign.worldX;
  }
}

function positionRoadsideSigns(cameraX: number): void {
  const rect = canvas.getBoundingClientRect();

  for (const sign of roadsideSigns) {
    const screenX = sign.worldX - cameraX;
    if (
      screenX < -sign.width * 0.6 ||
      screenX > rect.width + sign.width * 0.6
    ) {
      sign.element.style.display = "none";
      continue;
    }

    sign.element.style.display = "block";
    sign.element.style.left = `${screenX}px`;
    sign.element.style.top = `${sign.anchorY}px`;
    sign.element.style.transform = `translate(-50%, -100%) scale(${sign.scale})`;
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
  if (whereTextElement) {
    let activeLocation = locationStops[0];
    for (const stop of locationStops) {
      if (progress < stop.progress) break;
      activeLocation = stop;
    }
    whereTextElement.textContent = activeLocation.label;
  }

  if (heroElement) {
    heroElement.style.opacity = `${Math.max(0, 1 - progress * 9)}`;
    heroElement.style.pointerEvents = progress > 0.1 ? "none" : "auto";
  }
  if (hintElement) {
    hintElement.style.opacity = `${Math.max(0, 1 - progress * 12)}`;
  }

  currentCameraX =
    progress * canvas.getBoundingClientRect().width * 5;
  paintCity(currentCameraX);
  positionRoadsideSigns(currentCameraX);
}


  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * pixelRatio);
    canvas.height = Math.round(rect.height * pixelRatio);
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    actorsCanvas.width = Math.round(rect.width * pixelRatio);
    actorsCanvas.height = Math.round(rect.height * pixelRatio);
    actorsDrawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    fitRoadsideSigns();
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
  paintActors(now, currentCameraX);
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

const loadedStreetLamp = new Image();
streetLampImage = loadedStreetLamp;
loadedStreetLamp.onload = updateScrollProgress;
loadedStreetLamp.onerror = () => {
  console.error("Could not load the CityDrive street lamp image.");
};
loadedStreetLamp.src = "/city-drive/effects/street-lamp.png";

const loadedGlow = new Image();
glowImage = loadedGlow;
loadedGlow.onload = updateScrollProgress;
loadedGlow.onerror = () => {
  console.error("Could not load the CityDrive lamp glow image.");
};
loadedGlow.src = "/city-drive/effects/glow.png";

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

const loadedFootball = new Image();
footballImage = loadedFootball;
loadedFootball.onload = updateScrollProgress;
loadedFootball.onerror = () => {
  console.error("Could not load the CityDrive football image.");
};
loadedFootball.src = "/city-drive/people/football.png";

const previousButton = document.getElementById("prevStop");
const nextButton = document.getElementById("nextStop");

function goToStop(direction: 1 | -1) {
  const cameraRange = canvas.getBoundingClientRect().width * 5;
  const progress = cameraRange > 0 ? currentCameraX / cameraRange : 0;

  const stop =
    direction === 1
      ? locationStops.find((item) => item.progress > progress + 0.01)
      : [...locationStops]
          .reverse()
          .find((item) => item.progress < progress - 0.01);

  if (!stop) return;

  const trackTop = window.scrollY + track.getBoundingClientRect().top;
  const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);

  window.scrollTo({
    top: trackTop + stop.progress * maxScroll,
    behavior: "smooth",
  });
}

const goToPreviousStop = () => goToStop(-1);
const goToNextStop = () => goToStop(1);

previousButton?.addEventListener("click", goToPreviousStop);
nextButton?.addEventListener("click", goToNextStop);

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
      previousButton?.removeEventListener("click", goToPreviousStop);
      nextButton?.removeEventListener("click", goToNextStop);
    },
  };
}