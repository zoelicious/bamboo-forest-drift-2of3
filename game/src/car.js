// Bamboo Forest Drift — top-down car drawing.
// One coupe silhouette per car, told apart by body colour, trim stripe
// and roof shape, so the pack reads even at minimap size.

function roundedBody(ctx, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.lineTo(w / 2 - r * 1.6, -h / 2);
  ctx.quadraticCurveTo(w / 2, -h / 2, w / 2 + 2, -h / 4);
  ctx.lineTo(w / 2 + 4, h / 4);
  ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - r * 1.6, h / 2);
  ctx.lineTo(-w / 2 + r, h / 2);
  ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  ctx.lineTo(-w / 2, -h / 2 + r);
  ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  ctx.closePath();
}

export function drawCar(ctx, car, opts) {
  const o = opts || {};
  const scale = o.scale || 1;
  const isPlayer = !!o.isPlayer;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.scale(scale, scale);

  // Soft shadow, offset opposite the sun.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(3, 5, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wheels: four black blocks, the fronts turned with the steering.
  ctx.fillStyle = '#101216';
  const steerVis = (car.steer || 0) * 0.32;
  const wheel = (wx, wy, turn) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(turn || 0);
    ctx.fillRect(-7, -4.5, 14, 9);
    ctx.restore();
  };
  wheel(15, -15, steerVis);
  wheel(15, 15, steerVis);
  wheel(-15, -15, 0);
  wheel(-15, 15, 0);

  // Body: nose to the right, tapered tail, trim stripe down the middle.
  roundedBody(ctx, 46, 26, 8);
  ctx.fillStyle = car.body;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.stroke();
  ctx.fillStyle = car.trim;
  ctx.fillRect(-22, -2.5, 44, 5);

  // Glasshouse and roof, then the rear wing.
  ctx.fillStyle = car.glass;
  ctx.beginPath();
  ctx.roundRect(-6, -9.5, 15, 19, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(-4, -9.5, 4, 19);
  ctx.fillStyle = car.trim;
  ctx.fillRect(-24, -13, 4, 26);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(-24, -13, 4, 26);

  // Headlights cut the dark bamboo shade; tail lights glow red.
  ctx.fillStyle = '#fff6c9';
  ctx.fillRect(22, -10, 3, 5);
  ctx.fillRect(22, 5, 3, 5);
  ctx.fillStyle = '#ff2e2e';
  ctx.fillRect(-24, -10, 2.5, 5);
  ctx.fillRect(-24, 5, 2.5, 5);

  ctx.restore();

  // Player marker: a small green chevron above the coupe, never on the
  // car itself, so it survives the contact-sheet shrink.
  if (isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y - 34 * scale);
    ctx.fillStyle = '#7ee787';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-7, -3);
    ctx.lineTo(7, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Drift flash: a white ring while the tail is out.
  if (car.drifting) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// A tiny top-down car for the minimap: one rotated rectangle, no detail.
export function drawCarDot(ctx, car, color) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = color;
  ctx.fillRect(-5, -2.5, 10, 5);
  ctx.restore();
}
