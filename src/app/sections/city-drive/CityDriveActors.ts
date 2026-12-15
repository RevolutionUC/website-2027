import { drawCarSprite, drawWalkingPerson } from "./CityDriveDrawing";
import type { CityDriveAssets } from "./CityDriveTypes";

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

export function paintActors(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  assets: CityDriveAssets,
  now: number,
  cameraX: number,
): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  context.clearRect(0, 0, rect.width, rect.height);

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
      (peopleTime * person.speed * unitScale + rect.width * person.phase) % personCycleWidth;
    const localX = person.direction === 1 ? travel - personWidth : rect.width - travel;
    const personY = sidewalkY + sidewalkHeight - personHeight;
    const walkPhase = peopleTime * person.speed * 1.15 + person.phase * Math.PI * 2;

    for (let worldX = localX; worldX < worldWidth; worldX += personCycleWidth) {
      const personX = worldX - cameraX;
      if (personX + personWidth <= 0 || personX >= rect.width) continue;

      drawWalkingPerson(
        context,
        personX + personWidth / 2,
        personY + personHeight,
        person.direction,
        unitScale,
        walkPhase,
        person.color,
      );
    }
  }

  const redFan = assets.people[4];
  const orangeFan = assets.people[5];

  if (
    assets.football?.complete &&
    assets.football.naturalWidth > 0 &&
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
    const flightProgress = tossPhase < 0.5 ? tossPhase * 2 : (1 - tossPhase) * 2;
    const ballWidth = 6 * unitScale;
    const ballHeight = 4 * unitScale;
    const ballX = leftX + personWidth / 2 + (rightX - leftX) * flightProgress;
    const ballY =
      personY + personHeight * 0.55 - Math.sin(Math.PI * flightProgress) * 8 * unitScale;

    context.drawImage(redFan, leftX, personY, personWidth, personHeight);

    context.save();
    context.translate(rightX + personWidth, personY);
    context.scale(-1, 1);
    context.drawImage(orangeFan, 0, 0, personWidth, personHeight);
    context.restore();

    context.drawImage(
      assets.football,
      ballX - ballWidth / 2,
      ballY - ballHeight / 2,
      ballWidth,
      ballHeight,
    );
  }

  const trafficTime = peopleTime;
  const trafficCarWidth = 34 * unitScale;
  const trafficRoadHeight = rect.height - roadTop;
  const cycleWidth = rect.width + trafficCarWidth;
  const trafficY = roadTop + (trafficRoadHeight - 20 * unitScale) * 0.25;

  for (const traffic of trafficCars) {
    const sprite = assets.cars[traffic.imageIndex];
    if (!sprite || !sprite.complete || sprite.naturalWidth === 0) continue;

    const travel =
      (trafficTime * traffic.speed * unitScale + rect.width * traffic.phase) % cycleWidth;
    const localX = rect.width - travel;

    for (let worldX = localX; worldX < worldWidth; worldX += cycleWidth) {
      const x = worldX - cameraX;
      if (x + trafficCarWidth <= 0 || x >= rect.width) continue;

      drawCarSprite(
        context,
        sprite,
        x + trafficCarWidth / 2,
        trafficY + 18 * unitScale,
        -1,
        unitScale,
        trafficTime * 8,
        true,
      );
    }
  }
}
