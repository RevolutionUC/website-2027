import { drawCarSprite } from "./CityDriveDrawing";
import type { CityDriveAssets } from "./CityDriveTypes";

export function createCityDriveScene(
  canvas: HTMLCanvasElement,
  drawingContext: CanvasRenderingContext2D,
  assets: CityDriveAssets,
  resolutionScale: number,
) {
  let skySnapshot: HTMLCanvasElement | null = null;
  let seed = 5;

  function rnd(): number {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  function clampColor(value: number): number {
    return value < 0 ? 0 : value > 255 ? 255 : value | 0;
  }

  function jitterColor(color: string, range: number): string {
    if (!color.startsWith("#")) return color;

    const value = parseInt(color.slice(1), 16);
    const delta = (rnd() - 0.5) * range;

    return `rgb(${clampColor((value >> 16) + delta)},${clampColor(
      ((value >> 8) & 255) + delta,
    )},${clampColor((value & 255) + delta)})`;
  }

  function paintPolygon(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    wobble: number,
    alpha = 1,
  ): void {
    const jitter = () => (rnd() - 0.5) * 2 * wobble;

    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + jitter(), y + jitter());

    for (let pointX = x; pointX < x + width; pointX += 3) {
      context.lineTo(pointX, y + jitter());
    }
    for (let pointY = y; pointY < y + height; pointY += 3) {
      context.lineTo(x + width + jitter(), pointY);
    }
    for (let pointX = x + width; pointX > x; pointX -= 3) {
      context.lineTo(pointX, y + height + jitter());
    }
    for (let pointY = y + height; pointY > y; pointY -= 3) {
      context.lineTo(x + jitter(), pointY);
    }

    context.closePath();
    context.fill();
    context.globalAlpha = 1;
  }

  function paintStrokes(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    count: number,
    length: number,
    alpha: number,
    thickness: number,
  ): void {
    context.globalAlpha = alpha;

    for (let index = 0; index < count; index += 1) {
      const strokeLength = length * (0.5 + rnd());
      context.fillStyle = jitterColor(color, 50);
      context.fillRect(
        x + rnd() * Math.max(1, width - strokeLength),
        y + rnd() * height,
        strokeLength,
        thickness * (0.6 + rnd()),
      );
    }

    context.globalAlpha = 1;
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

    for (let index = 0; index < palette.length; index += 1) {
      paintPolygon(
        drawingContext,
        -4,
        index * bandHeight - 2,
        rect.width + 8,
        bandHeight + 4,
        palette[index],
        1.4 * brushScale,
      );
    }

    for (let index = 0; index < palette.length - 1; index += 1) {
      const y = (index + 1) * bandHeight;

      paintStrokes(
        drawingContext,
        0,
        y - 3 * brushScale,
        rect.width,
        6 * brushScale,
        palette[index + 1],
        Math.ceil(rect.width / 6),
        28 * brushScale,
        0.45,
        2.2 * brushScale,
      );

      paintStrokes(
        drawingContext,
        0,
        y - 4 * brushScale,
        rect.width,
        6 * brushScale,
        palette[index],
        Math.ceil(rect.width / 9),
        24 * brushScale,
        0.35,
        2 * brushScale,
      );
    }

    const skyImage = assets.sky;
    if (skyImage?.complete && skyImage.naturalWidth > 0) {
      const sourceWidth = Math.min(
        skyImage.naturalWidth,
        skyImage.naturalHeight * (rect.width / rect.height),
      );

      drawingContext.drawImage(
        skyImage,
        0,
        0,
        sourceWidth,
        skyImage.naturalHeight,
        0,
        0,
        rect.width,
        rect.height,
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
    const sunImage = assets.sun;
    if (sunImage?.complete && sunImage.naturalWidth > 0) {
      const sunSize = 80 * unitScale;

      drawingContext.drawImage(
        sunImage,
        rect.width * 0.62 - cameraX * 0.03 - 40 * unitScale,
        48 * unitScale,
        sunSize,
        sunSize,
      );
    }

    const farImage = assets.far;
    if (farImage?.complete && farImage.naturalWidth > 0) {
      const farWidth = farImage.naturalWidth * (rect.height / farImage.naturalHeight);

      drawingContext.drawImage(farImage, -cameraX * 0.1, 0, farWidth, rect.height);
    }

    const terminalImage = assets.terminal;
    if (terminalImage?.complete && terminalImage.naturalWidth > 0) {
      const terminalWidth =
        terminalImage.naturalWidth * (rect.height / terminalImage.naturalHeight);
      const terminalCenterX = rect.width / 2 + rect.width * 5 * 0.22 * 0.66;
      const terminalX = terminalCenterX - terminalWidth * 0.555 - cameraX * 0.22;

      drawingContext.drawImage(terminalImage, terminalX, 0, terminalWidth, rect.height);
    }

    const groundY = 138 * unitScale;
    const streetImage = assets.street;
    if (streetImage?.complete && streetImage.naturalWidth > 0) {
      const streetWidth = streetImage.naturalWidth * (rect.height / streetImage.naturalHeight);

      drawingContext.drawImage(streetImage, -cameraX * 0.55, 0, streetWidth, rect.height);
    }

    const bridgeImage = assets.bridge;
    if (bridgeImage?.complete && bridgeImage.naturalWidth > 0) {
      const bridgeWidth = bridgeImage.naturalWidth * (rect.height / bridgeImage.naturalHeight);
      const bridgeWorldX =
        rect.width * 5 * 0.34 + rect.width * (0.12 + 0.5 * 0.34) + 22 * unitScale - 130 * unitScale;

      drawingContext.drawImage(bridgeImage, bridgeWorldX - cameraX, 0, bridgeWidth, rect.height);
    }

    const sidewalkHeight = 50 * unitScale;
    const roadTop = groundY + 10 * unitScale;
    const sidewalkImage = assets.sidewalk;
    if (sidewalkImage?.complete && sidewalkImage.naturalWidth > 0) {
      const tileWidth = 360 * unitScale;
      const sidewalkY = roadTop - sidewalkHeight;
      let tileX = -(cameraX % tileWidth);

      while (tileX < rect.width) {
        drawingContext.drawImage(sidewalkImage, tileX, sidewalkY, tileWidth + 0.5, sidewalkHeight);

        const streetLampImage = assets.streetLamp;
        if (streetLampImage?.complete && streetLampImage.naturalWidth > 0) {
          const lampWidth = (streetLampImage.naturalWidth / resolutionScale) * unitScale;
          const lampHeight = (streetLampImage.naturalHeight / resolutionScale) * unitScale;
          const glowSize = assets.glow
            ? (assets.glow.naturalWidth / resolutionScale) * unitScale
            : 0;
          const lampBaseY = sidewalkY + sidewalkHeight;

          for (let lampIndex = 0; lampIndex < 3; lampIndex += 1) {
            const lampX = tileX + (60 + lampIndex * 120) * unitScale;
            const lampY = lampBaseY - lampHeight;
            const glowImage = assets.glow;

            if (glowImage?.complete && glowImage.naturalWidth > 0) {
              const pulse = 0.2 + (Math.sin(performance.now() / 750 + lampIndex) + 1) * 0.05;
              drawingContext.save();
              drawingContext.globalAlpha = pulse;
              drawingContext.globalCompositeOperation = "lighter";
              drawingContext.drawImage(
                glowImage,
                lampX + 5 * unitScale - glowSize / 2,
                lampY + 10 * unitScale - glowSize / 2,
                glowSize,
                glowSize,
              );
              drawingContext.restore();
            }

            drawingContext.drawImage(
              streetLampImage,
              lampX - lampWidth / 3,
              lampY,
              lampWidth,
              lampHeight,
            );
          }
        }

        tileX += tileWidth;
      }
    }

    const roadImage = assets.road;
    if (roadImage?.complete && roadImage.naturalWidth > 0) {
      const roadWidth = 360 * unitScale;
      const roadHeight = rect.height - roadTop;
      let roadX = -(cameraX % roadWidth);

      while (roadX < rect.width) {
        drawingContext.drawImage(roadImage, roadX, roadTop, roadWidth + 0.5, roadHeight);
        roadX += roadWidth;
      }
    }

    const playerCar = assets.cars[2];
    if (playerCar?.complete && playerCar.naturalWidth > 0) {
      const carWidth = 34 * unitScale;
      const carHeight = 20 * unitScale;
      const roadHeight = rect.height - roadTop;

      const progress = Math.min(1, Math.max(0, cameraX / Math.max(1, rect.width * 5)));
      const playerX = rect.width * (0.12 + progress * 0.5) + 22 * unitScale - carWidth / 2;
      drawCarSprite(
        drawingContext,
        playerCar,
        playerX + carWidth / 2,
        roadTop + (roadHeight - carHeight) / 2 + 18 * unitScale + playerBob * unitScale,
        1,
        unitScale,
        (cameraX / unitScale) * 0.14,
        true,
      );
    }
  }

  return { paintSunset, cacheSky, paintCity };
}
