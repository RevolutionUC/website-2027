export interface CityDriveAssets {
  sky: HTMLImageElement | null;
  sun: HTMLImageElement | null;
  far: HTMLImageElement | null;
  terminal: HTMLImageElement | null;
  street: HTMLImageElement | null;
  bridge: HTMLImageElement | null;
  sidewalk: HTMLImageElement | null;
  streetLamp: HTMLImageElement | null;
  glow: HTMLImageElement | null;
  road: HTMLImageElement | null;
  cars: (HTMLImageElement | null)[];
  people: (HTMLImageElement | null)[];
  football: HTMLImageElement | null;
}

export interface RoadsideSignDefinition {
  id: string;
  progress: number;
  anchorUnits: number;
  pole: boolean;
}

export interface LocationStop {
  progress: number;
  label: string;
}

export interface RoadsideSign {
  element: HTMLElement;
  progress: number;
  worldX: number;
  anchorY: number;
  width: number;
  scale: number;
}
