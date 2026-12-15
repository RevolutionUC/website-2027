import { paintActors } from "./CityDriveActors";
import { createCityDriveScene } from "./CityDriveScene";
import { createRoadsideSignLayout, locationStops } from "./CityDriveSigns";
import type { CityDriveAssets } from "./CityDriveTypes";

export function createCityDriveRenderer(
  canvas: HTMLCanvasElement,
  actorsCanvas: HTMLCanvasElement,
  track: HTMLDivElement,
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
  const resolutionScale = 3;
  const assets: CityDriveAssets = {
    sky: null,
    sun: null,
    far: null,
    terminal: null,
    street: null,
    bridge: null,
    sidewalk: null,
    streetLamp: null,
    glow: null,
    road: null,
    cars: [],
    people: [],
    football: null,
  };

  const scene = createCityDriveScene(canvas, drawingContext, assets, resolutionScale);
  const signLayout = createRoadsideSignLayout(canvas, headerElement, whereElement);

  let currentCameraX = 0;
  let previousCameraX = 0;
  let animationFrameId: number | null = null;

  function updateScrollProgress(): void {
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, (window.scrollY - trackTop) / maxScroll));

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

    currentCameraX = progress * canvas.getBoundingClientRect().width * 5;
    scene.paintCity(currentCameraX);
    signLayout.positionRoadsideSigns(currentCameraX);
  }

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * pixelRatio);
    canvas.height = Math.round(rect.height * pixelRatio);
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    actorsCanvas.width = Math.round(rect.width * pixelRatio);
    actorsCanvas.height = Math.round(rect.height * pixelRatio);
    actorsDrawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    signLayout.fitRoadsideSigns();
    scene.paintSunset();
    scene.cacheSky();
    updateScrollProgress();
  }

  function loadImage(source: string, description: string, onLoad: () => void): HTMLImageElement {
    const image = new Image();
    image.onload = onLoad;
    image.onerror = () => {
      console.error(`Could not load the CityDrive ${description}.`);
    };
    image.src = source;
    return image;
  }

  function animateScene(now: number): void {
    const cameraVelocity = currentCameraX - previousCameraX;
    previousCameraX = currentCameraX;

    const playerBob = Math.abs(cameraVelocity) > 0.3 ? Math.sin((now / 1000) * 22) * 0.4 : 0;

    scene.paintCity(currentCameraX, playerBob);
    paintActors(actorsCanvas, actorsDrawingContext, assets, now, currentCameraX);
    animationFrameId = window.requestAnimationFrame(animateScene);
  }

  function goToStop(direction: 1 | -1): void {
    const cameraRange = canvas.getBoundingClientRect().width * 5;
    const progress = cameraRange > 0 ? currentCameraX / cameraRange : 0;

    const stop =
      direction === 1
        ? locationStops.find((item) => item.progress > progress + 0.01)
        : [...locationStops].reverse().find((item) => item.progress < progress - 0.01);

    if (!stop) return;

    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);

    window.scrollTo({
      top: trackTop + stop.progress * maxScroll,
      behavior: "smooth",
    });
  }

  const previousButton = document.getElementById("prevStop");
  const nextButton = document.getElementById("nextStop");
  const goToPreviousStop = () => goToStop(-1);
  const goToNextStop = () => goToStop(1);

  previousButton?.addEventListener("click", goToPreviousStop);
  nextButton?.addEventListener("click", goToNextStop);

  assets.sky = loadImage("/city-drive/01-sky.png", "sky image", resize);
  assets.sun = loadImage("/city-drive/02-sun.png", "sun image", updateScrollProgress);
  assets.far = loadImage("/city-drive/03-far-skyline.png", "far skyline", updateScrollProgress);
  assets.terminal = loadImage(
    "/city-drive/04-union-terminal.png",
    "Union Terminal image",
    updateScrollProgress,
  );
  assets.street = loadImage("/city-drive/05-street.png", "street image", updateScrollProgress);
  assets.bridge = loadImage(
    "/city-drive/06-roebling-bridge.png",
    "Roebling Bridge image",
    updateScrollProgress,
  );
  assets.sidewalk = loadImage(
    "/city-drive/07-sidewalk-tile.png",
    "sidewalk image",
    updateScrollProgress,
  );
  assets.streetLamp = loadImage(
    "/city-drive/effects/street-lamp.png",
    "street lamp image",
    updateScrollProgress,
  );
  assets.glow = loadImage("/city-drive/effects/glow.png", "lamp glow image", updateScrollProgress);
  assets.road = loadImage("/city-drive/08-road-tile.png", "road image", updateScrollProgress);

  const carSpriteNames = ["blue", "green", "player-orange", "sky-blue", "teal", "white", "yellow"];

  carSpriteNames.forEach((name, index) => {
    assets.cars[index] = loadImage(
      `/city-drive/cars/car-${name}.png`,
      `car sprite: ${name}`,
      updateScrollProgress,
    );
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
    assets.people[index] = loadImage(
      `/city-drive/people/person-${name}.png`,
      `person sprite: ${name}`,
      updateScrollProgress,
    );
  });

  assets.football = loadImage(
    "/city-drive/people/football.png",
    "football image",
    updateScrollProgress,
  );

  resize();
  animationFrameId = window.requestAnimationFrame(animateScene);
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
