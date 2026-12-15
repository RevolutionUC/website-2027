export function drawCarSprite(
  context: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  x: number,
  y: number,
  direction: 1 | -1,
  scale: number,
  wheelAngle: number,
  showHeadlights: boolean,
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
    context.moveTo(wheelX + Math.cos(wheelAngle) * 1.4, -3 + Math.sin(wheelAngle) * 1.4);
    context.lineTo(wheelX - Math.cos(wheelAngle) * 1.4, -3 - Math.sin(wheelAngle) * 1.4);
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

export function drawWalkingPerson(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  direction: number,
  scale: number,
  phase: number,
  color: string,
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
