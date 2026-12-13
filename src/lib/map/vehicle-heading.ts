import type { RoutePoint } from '../api/types.js';

const MAX_OFFSET_M = 50;
const GPS_TOLERANCE_M = 8;

/** Degrees clockwise from north for the selected direction's ordered geometry. */
export function vehicleHeading(vehicle: RoutePoint, path: readonly RoutePoint[]): number | undefined {
	// Local east/north metres relative to the vehicle. Project onto segments,
	// not vertices: a long straight street may have no intermediate points.
	const scale = 111_320;
	const longitudeScale = scale * Math.cos(vehicle.lat * Math.PI / 180);
	let closest = Infinity;
	const nearby: { distance: number; heading: number; index: number }[] = [];
	for (let i = 1; i < path.length; i++) {
		const a = path[i - 1], b = path[i];
		const x = (a.lng - vehicle.lng) * longitudeScale, y = (a.lat - vehicle.lat) * scale;
		const dx = (b.lng - a.lng) * longitudeScale, dy = (b.lat - a.lat) * scale;
		const lengthSquared = dx * dx + dy * dy;
		if (!lengthSquared) continue;
		const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / lengthSquared));
		const distance = Math.hypot(x + t * dx, y + t * dy);
		if (!Number.isFinite(distance) || distance > MAX_OFFSET_M + GPS_TOLERANCE_M) continue;
		closest = Math.min(closest, distance);
		nearby.push({ distance, heading: (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360, index: i });
	}
	if (closest > MAX_OFFSET_M) return;
	// At a shared vertex prefer the outgoing segment. At a crossing or
	// turnaround, don't guess between similarly close but conflicting legs.
	const best = nearby.findLast(segment => segment.distance === closest)!;
	for (const segment of nearby) {
		if (segment.distance > closest + GPS_TOLERANCE_M) continue;
		const delta = Math.abs(segment.heading - best.heading);
		const gap = Math.min(delta, 360 - delta);
		if (gap > 135 || (Math.abs(segment.index - best.index) > 1 && gap > 60)) return;
	}
	return best.heading;
}
