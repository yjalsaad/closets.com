// The catalogue products that are really designed, one by one: product or model id -> its builder. A builder is pure: START, normal, code, change, size, parts, controls, spec, blocks, and `fixed` for what is drawn and never chosen.
import * as bed from './bed';
import * as cabinet from './cabinet';
import * as chair from './chair';
import * as component from './component';
import * as counter from './counter';
import * as door from './door';
import * as kitchen from './kitchen';
import * as seat from './seat';
import * as sofa from './sofa';
import * as special from './special';
import * as table from './table';

export const BUILDS = { sofas: sofa, 'sectional-sofas': sofa, loveseats: sofa, beds: bed, 'hotel-beds': bed, 'bed-frames': bed, headboards: bed, 'hotel-headboards': bed, 'bed-footboards': bed, 'childrens-beds': bed, 'bunk-beds': bed, 'baby-cots': bed, ...Object.fromEntries([cabinet, kitchen, door, table, seat, chair, counter, component, special].flatMap(make => Object.keys(make.START).map(id => [id, make]))) };
/** { id, make } of a product, or null while it is sold as it is pictured */
export function buildOf(p) { const id = p && p.mode !== 'design' && p.model !== 'none' ? p.model || p.id : ''; return id && Object.prototype.hasOwnProperty.call(BUILDS, id) ? { id, make: BUILDS[id] } : null; }
/** the design of an ask, or the one it starts with */
export const builtOf = (bd, b) => bd.make.normal(b || bd.make.START[bd.id]);
export const startOf = bd => bd.make.code(bd.make.normal(bd.make.START[bd.id]));
