import { HALF_W, HALF_H, WALL_H } from '../isoMath.js';
import { drawPolygon } from '../primitives.js';

function drawDoorPrism(ctx, doorPt, a0, a1, c0, c1, z0, z1, topCol, frontCol, sideCol, strokeCol = '#1c1917') {
  // Broad visible front face (across = c1)
  drawPolygon(
    ctx,
    [
      doorPt(a0, c1, z0),
      doorPt(a1, c1, z0),
      doorPt(a1, c1, z1),
      doorPt(a0, c1, z1),
    ],
    frontCol,
    strokeCol,
    0.75
  );
  // Visible side face (along = a1)
  drawPolygon(
    ctx,
    [
      doorPt(a1, c0, z0),
      doorPt(a1, c1, z0),
      doorPt(a1, c1, z1),
      doorPt(a1, c0, z1),
    ],
    sideCol,
    strokeCol,
    0.75
  );
  // Top face (z = z1)
  drawPolygon(
    ctx,
    [
      doorPt(a0, c0, z1),
      doorPt(a1, c0, z1),
      doorPt(a1, c1, z1),
      doorPt(a0, c1, z1),
    ],
    topCol,
    strokeCol,
    0.75
  );
}

export function drawDungeonDoor(ctx, cx, cy, isOpen, axis = 'x') {
  const doorPt = (along, across, z) => {
    const du = axis === 'x' ? along : across;
    const dv = axis === 'x' ? across : along;
    return [cx + (du - dv) * HALF_W, cy + (du + dv) * HALF_H - z];
  };

  const doorH = WALL_H - 1;
  const frameTop = '#57361c';
  const frameFront = axis === 'x' ? '#432813' : '#3a2210';
  const frameSide = '#29170a';

  ctx.save();

  // Left timber jamb
  drawDoorPrism(ctx, doorPt, -0.5, -0.37, -0.14, 0.14, 0, doorH, frameTop, frameFront, frameSide);

  if (!isOpen) {
    // Thin wooden door slab bridging the jambs
    const slabTop = '#9a5220';
    const slabFront = axis === 'x' ? '#7c3a14' : '#6b3010';
    const slabSide = '#451a03';
    drawDoorPrism(ctx, doorPt, -0.37, 0.37, -0.07, 0.07, 0, doorH - 3, slabTop, slabFront, slabSide);

    // Vertical plank seams on the visible broad front face (across = 0.07)
    ctx.strokeStyle = 'rgba(28, 12, 4, 0.55)';
    ctx.lineWidth = 0.8;
    for (const seam of [-0.18, 0, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(...doorPt(seam, 0.075, 0.5));
      ctx.lineTo(...doorPt(seam, 0.075, doorH - 3.5));
      ctx.stroke();
    }

    // Two dark-iron horizontal strap hinges with subtle rivets
    for (const hz of [6, 17]) {
      drawPolygon(
        ctx,
        [
          doorPt(-0.37, 0.078, hz - 0.9),
          doorPt(0.28, 0.078, hz - 0.9),
          doorPt(0.28, 0.078, hz + 0.9),
          doorPt(-0.37, 0.078, hz + 0.9),
        ],
        '#1e293b'
      );
      ctx.fillStyle = '#475569';
      for (const rx of [-0.28, -0.06, 0.18]) {
        const [px, py] = doorPt(rx, 0.082, hz);
        ctx.beginPath();
        ctx.arc(px, py, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dark escutcheon plate and gleaming brass doorknob on the visible latch side
    drawPolygon(
      ctx,
      [
        doorPt(0.18, 0.08, 9),
        doorPt(0.26, 0.08, 9),
        doorPt(0.26, 0.08, 13.5),
        doorPt(0.18, 0.08, 13.5),
      ],
      '#0f172a'
    );
    const [kx, ky] = doorPt(0.22, 0.09, 11);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(kx, ky, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(kx - 0.45, ky - 0.45, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Right timber jamb & top lintel beam
  drawDoorPrism(ctx, doorPt, 0.37, 0.5, -0.14, 0.14, 0, doorH, frameTop, frameFront, frameSide);
  drawDoorPrism(ctx, doorPt, -0.5, 0.5, -0.14, 0.14, doorH - 3, doorH, frameTop, frameFront, frameSide);

  if (isOpen) {
    // Thin wooden door leaf swung ~90° open forward from the left hinge post
    const leafTop = '#9a5220';
    const leafFront = axis === 'x' ? '#6b3010' : '#7c3a14';
    const leafSide = '#451a03';
    drawDoorPrism(ctx, doorPt, -0.37, -0.25, 0.06, 0.56, 0, doorH - 3, leafTop, leafSide, leafFront);

    // Iron strap hinges & brass knob on the visible inner face (along = -0.25)
    for (const hz of [6, 17]) {
      drawPolygon(
        ctx,
        [
          doorPt(-0.245, 0.08, hz - 0.8),
          doorPt(-0.245, 0.50, hz - 0.8),
          doorPt(-0.245, 0.50, hz + 0.8),
          doorPt(-0.245, 0.08, hz + 0.8),
        ],
        '#1e293b'
      );
    }
    const [kx, ky] = doorPt(-0.23, 0.44, 11);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(kx, ky, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(kx - 0.4, ky - 0.4, 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
