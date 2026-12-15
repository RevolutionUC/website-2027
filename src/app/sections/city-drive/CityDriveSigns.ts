import type { LocationStop, RoadsideSign, RoadsideSignDefinition } from "./CityDriveTypes";

export const roadsideSignDefinitions: RoadsideSignDefinition[] = [
  { id: "sched", progress: 0.16, anchorUnits: 144, pole: true },
  { id: "about", progress: 0.31, anchorUnits: 144, pole: true },
  { id: "spon", progress: 0.46, anchorUnits: 118, pole: false },
  { id: "tracks", progress: 0.61, anchorUnits: 144, pole: false },
  { id: "faq", progress: 0.76, anchorUnits: 144, pole: true },
  { id: "subway", progress: 0.91, anchorUnits: 144, pole: false },
];

export const locationStops: LocationStop[] = [
  { progress: 0.16, label: "Schedule" },
  { progress: 0.31, label: "About us" },
  { progress: 0.46, label: "Our sponsors" },
  { progress: 0.61, label: "Tracks" },
  { progress: 0.76, label: "FAQ" },
  { progress: 0.91, label: "Explore Rev UC" },
];

export function createRoadsideSignLayout(
  canvas: HTMLCanvasElement,
  headerElement: HTMLElement | null,
  whereElement: HTMLElement | null,
) {
  let signs: RoadsideSign[] = [];

  function fitRoadsideSigns(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const unitScale = rect.height / 180;
    const topPadding =
      Math.max(
        rect.height * 0.35,
        headerElement?.getBoundingClientRect().bottom ?? 0,
        whereElement?.getBoundingClientRect().bottom ?? 0,
      ) + 18;
    const maxScale = Math.min(
      1.4,
      Math.max(1, unitScale / 3.8, rect.width < 600 ? 1 : rect.width / 680),
    );
    signs = [];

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
        const poleHeight = Math.max(26, Math.min(170, (availableHeight - heightWithoutPole) * 0.6));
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
        Math.min(maxScale, (rect.width * 0.96) / width, availableHeight / height),
      );

      element.style.transformOrigin = "50% 100%";
      element.style.display = "none";
      signs.push({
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

    for (let index = 0; index < signs.length - 1; index += 1) {
      signGaps.push((signs[index].width + signs[index + 1].width) / 2 + signGap);
    }

    const requiredSpan = signGaps.reduce((total, gap) => total + gap, 0);
    const availableSpan = lastCenter - firstCenter;
    if (requiredSpan > availableSpan) {
      const fixedGap = signGap * signGaps.length;
      const widthSpan = requiredSpan - fixedGap;
      const compression = Math.max(0.5, (availableSpan - fixedGap) / Math.max(1, widthSpan));

      for (const sign of signs) {
        sign.width *= compression;
        sign.scale *= compression;
      }
    }

    for (let index = 0; index < signGaps.length; index += 1) {
      signGaps[index] = (signs[index].width + signs[index + 1].width) / 2 + signGap;
    }

    let previousCenter = firstCenter;
    for (let index = 0; index < signs.length; index += 1) {
      const sign = signs[index];
      const preferredCenter = rect.width / 2 + sign.progress * cameraTravel;
      const minimumCenter = index === 0 ? firstCenter : previousCenter + signGaps[index - 1];
      const remainingSpan = signGaps.slice(index).reduce((total, gap) => total + gap, 0);
      const maximumCenter = lastCenter - remainingSpan;
      sign.worldX = Math.max(minimumCenter, Math.min(preferredCenter, maximumCenter));
      previousCenter = sign.worldX;
    }
  }

  function positionRoadsideSigns(cameraX: number): void {
    const rect = canvas.getBoundingClientRect();

    for (const sign of signs) {
      const screenX = sign.worldX - cameraX;
      if (screenX < -sign.width * 0.6 || screenX > rect.width + sign.width * 0.6) {
        sign.element.style.display = "none";
        continue;
      }

      sign.element.style.display = "block";
      sign.element.style.left = `${screenX}px`;
      sign.element.style.top = `${sign.anchorY}px`;
      sign.element.style.transform = `translate(-50%, -100%) scale(${sign.scale})`;
    }
  }

  return { fitRoadsideSigns, positionRoadsideSigns };
}
