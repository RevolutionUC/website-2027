"use client";

import { useEffect, useRef } from "react";
import AboutSign from "./city-drive/AboutSign";
import CityDriveHero from "./city-drive/CityDriveHero";
import DriveOverlay from "./city-drive/DriveOverlay";
import ExploreMapSign from "./city-drive/ExploreMapSign";
import FaqSign from "./city-drive/FaqSign";
import ScheduleSign from "./city-drive/ScheduleSign";
import SponsorsSign from "./city-drive/SponsorsSign";
import TracksSign from "./city-drive/TracksSign";
import { createCityDriveRenderer } from "./city-drive/CityDriveRenderer";

export default function CityDrive() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const actorsCanvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);



  useEffect(() => {
    const canvas = canvasRef.current;
    const actorsCanvas = actorsCanvasRef.current;
    const track = trackRef.current;
    if (!canvas || !actorsCanvas || !track) return;

    const renderer = createCityDriveRenderer(canvas, actorsCanvas, track);

    return () => {
      renderer.destroy();
    };
  }, []);

  return (
    <section id="city-drive" className="city-drive">
      <div ref={trackRef} id="track">
        <div ref={stageRef} id="stage">
          <canvas id="skyband" aria-hidden="true" />
          <canvas
            ref={canvasRef}
            id="cv"
            aria-label="Hand-painted Cincinnati street at sunset"
          />
          <div id="blend" aria-hidden="true" />
          <canvas
            ref={actorsCanvasRef}
            id="actors"
            aria-hidden="true"
          />

          <ScheduleSign />
          <SponsorsSign />
          <ExploreMapSign />
          <TracksSign />
          <FaqSign />
          <AboutSign />
          <CityDriveHero />
          <DriveOverlay />
        </div>
      </div>
    </section>
  );
}