import { OBJ } from '../../engine/constants.js';
import { drawFloorTile, drawWallTile } from './terrain.js';
import { drawDungeonEntrance, drawDungeonExit } from './dungeonEntrance.js';
import { drawVolcanoDown, drawVolcanoUp } from './volcano.js';
import { drawDungeonDoor } from './doors.js';
import {
  drawHome,
  drawDndStore,
  drawBank,
  drawSchool,
  drawTradePost,
  drawLrs,
  drawPad,
} from './buildings.js';
import {
  drawStairsDown,
  drawStairsUp,
  drawElevator,
  drawAltar,
  drawFountain,
  drawThrone,
  drawStatue,
  drawMirror,
  drawChest,
  drawPit,
  drawArrowTrap,
  drawTeleporter,
  drawAnnihilation,
} from './fixtures.js';
import {
  drawGold,
  drawPotion,
  drawScroll,
  drawBook,
  drawCookie,
  drawLarnEye,
  drawDrug,
  drawLanceOfDeath,
  drawSlayer,
  drawOrb,
  drawFallbackItem,
} from './items.js';

export { drawFloorTile, drawWallTile, drawDungeonExit };

const OBJ_RENDERERS = {
  [OBJ.OHOME]: (ctx, cx, cy, { time }) => drawHome(ctx, cx, cy, time),
  [OBJ.OENTRANCE]: (ctx, cx, cy, { time }) => drawDungeonEntrance(ctx, cx, cy, time),
  [OBJ.OVOLDOWN]: (ctx, cx, cy, { time }) => drawVolcanoDown(ctx, cx, cy, time),
  [OBJ.OVOLUP]: (ctx, cx, cy, { time }) => drawVolcanoUp(ctx, cx, cy, time),
  [OBJ.ODNDSTORE]: (ctx, cx, cy) => drawDndStore(ctx, cx, cy),
  [OBJ.OBANK]: (ctx, cx, cy, { obj }) => drawBank(ctx, cx, cy, obj),
  [OBJ.OBANK2]: (ctx, cx, cy, { obj }) => drawBank(ctx, cx, cy, obj),
  [OBJ.OSCHOOL]: (ctx, cx, cy) => drawSchool(ctx, cx, cy),
  [OBJ.OTRADEPOST]: (ctx, cx, cy) => drawTradePost(ctx, cx, cy),
  [OBJ.OLRS]: (ctx, cx, cy, { time }) => drawLrs(ctx, cx, cy, time),
  [OBJ.OPAD]: (ctx, cx, cy, { time }) => drawPad(ctx, cx, cy, time),
  [OBJ.OCLOSEDDOOR]: (ctx, cx, cy, { opts }) => drawDungeonDoor(ctx, cx, cy, false, opts.doorAxis || 'x'),
  [OBJ.OOPENDOOR]: (ctx, cx, cy, { opts }) => drawDungeonDoor(ctx, cx, cy, true, opts.doorAxis || 'x'),
  [OBJ.OSTAIRSDOWN]: (ctx, cx, cy) => drawStairsDown(ctx, cx, cy),
  [OBJ.OSTAIRSUP]: (ctx, cx, cy) => drawStairsUp(ctx, cx, cy),
  [OBJ.OELEVATORUP]: (ctx, cx, cy, { obj }) => drawElevator(ctx, cx, cy, obj),
  [OBJ.OELEVATORDOWN]: (ctx, cx, cy, { obj }) => drawElevator(ctx, cx, cy, obj),
  [OBJ.OALTAR]: (ctx, cx, cy, { time }) => drawAltar(ctx, cx, cy, time),
  [OBJ.OFOUNTAIN]: (ctx, cx, cy, { obj, time }) => drawFountain(ctx, cx, cy, obj, time),
  [OBJ.ODEADFOUNTAIN]: (ctx, cx, cy, { obj, time }) => drawFountain(ctx, cx, cy, obj, time),
  [OBJ.OTHRONE]: (ctx, cx, cy, { obj }) => drawThrone(ctx, cx, cy, obj),
  [OBJ.OTHRONE2]: (ctx, cx, cy, { obj }) => drawThrone(ctx, cx, cy, obj),
  [OBJ.ODEADTHRONE]: (ctx, cx, cy, { obj }) => drawThrone(ctx, cx, cy, obj),
  [OBJ.OSTATUE]: (ctx, cx, cy) => drawStatue(ctx, cx, cy),
  [OBJ.OMIRROR]: (ctx, cx, cy) => drawMirror(ctx, cx, cy),
  [OBJ.OCHEST]: (ctx, cx, cy) => drawChest(ctx, cx, cy),
  [OBJ.OPIT]: (ctx, cx, cy) => drawPit(ctx, cx, cy),
  [OBJ.OTRAPDOOR]: (ctx, cx, cy) => drawPit(ctx, cx, cy),
  [OBJ.OTRAPARROW]: (ctx, cx, cy) => drawArrowTrap(ctx, cx, cy),
  [OBJ.ODARTRAP]: (ctx, cx, cy) => drawArrowTrap(ctx, cx, cy),
  [OBJ.OTELEPORTER]: (ctx, cx, cy, { time }) => drawTeleporter(ctx, cx, cy, time),
  [OBJ.OANNIHILATION]: (ctx, cx, cy, { time }) => drawAnnihilation(ctx, cx, cy, time),
  [OBJ.OGOLDPILE]: (ctx, cx, cy, { time, opts }) => drawGold(ctx, cx, cy, time, opts),
  [OBJ.ODGOLD]: (ctx, cx, cy, { time, opts }) => drawGold(ctx, cx, cy, time, opts),
  [OBJ.OMAXGOLD]: (ctx, cx, cy, { time, opts }) => drawGold(ctx, cx, cy, time, opts),
  [OBJ.OKGOLD]: (ctx, cx, cy, { time, opts }) => drawGold(ctx, cx, cy, time, opts),
  [OBJ.OPOTION]: (ctx, cx, cy, { arg, time, opts }) => drawPotion(ctx, cx, cy, arg, time, opts),
  [OBJ.OSCROLL]: (ctx, cx, cy, { time, opts }) => drawScroll(ctx, cx, cy, time, opts),
  [OBJ.OBOOK]: (ctx, cx, cy, { time, opts }) => drawBook(ctx, cx, cy, time, opts),
  [OBJ.OCOOKIE]: (ctx, cx, cy) => drawCookie(ctx, cx, cy),
  [OBJ.OLARNEYE]: (ctx, cx, cy, { time, opts }) => drawLarnEye(ctx, cx, cy, time, opts),
  [OBJ.OSPEED]: (ctx, cx, cy, { obj, time, opts }) => drawDrug(ctx, cx, cy, obj, time, opts),
  [OBJ.OACID]: (ctx, cx, cy, { obj, time, opts }) => drawDrug(ctx, cx, cy, obj, time, opts),
  [OBJ.OHASH]: (ctx, cx, cy, { obj, time, opts }) => drawDrug(ctx, cx, cy, obj, time, opts),
  [OBJ.OSHROOMS]: (ctx, cx, cy, { obj, time, opts }) => drawDrug(ctx, cx, cy, obj, time, opts),
  [OBJ.OCOKE]: (ctx, cx, cy, { obj, time, opts }) => drawDrug(ctx, cx, cy, obj, time, opts),
  [OBJ.OLANCE]: (ctx, cx, cy, { time, opts }) => drawLanceOfDeath(ctx, cx, cy, time, opts),
  [OBJ.OSLAYER]: (ctx, cx, cy, { time, opts }) => drawSlayer(ctx, cx, cy, time, opts),
  [OBJ.OORB]: (ctx, cx, cy, { obj, time, opts }) => drawOrb(ctx, cx, cy, obj, time, opts),
  [OBJ.OORBOFDRAGON]: (ctx, cx, cy, { obj, time, opts }) => drawOrb(ctx, cx, cy, obj, time, opts),
};

export function drawPropOrBuilding(ctx, cx, cy, obj, arg, time, biome, opts = {}) {
  const render = OBJ_RENDERERS[obj];
  if (render) {
    render(ctx, cx, cy, { obj, arg, time, biome, opts });
    return;
  }
  drawFallbackItem(ctx, cx, cy, obj, time, opts);
}
