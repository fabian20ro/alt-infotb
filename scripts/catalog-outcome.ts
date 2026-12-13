import type { TopologySnapshot } from './catalog-collection.ts';
import type { MembershipAuditReport } from './station-membership-audit.ts';
import type { ServiceDiscoveryReport } from './service-discovery.ts';

export function membershipExitCode(report: MembershipAuditReport, snapshot: TopologySnapshot | undefined, observeOnly: boolean) {
	if (report.status === 'conform') return 0;
	if (report.status === 'nonconform') return 1;
	if (!observeOnly || snapshot?.status !== 'complete' || report.issues.length || report.unmappedMarkers.length ||
		report.coverage.requested !== report.coverage.knownApiStops) return 2;

	const stops = new Set(snapshot.stops.map(stop => stop.id));
	const lines = new Set(snapshot.registry.map(line => line.id));
	// GTFS-only markers can lack an STB endpoint. Unlisted lines still go through discovery.
	const expectedGaps = report.stops.every(stop => stop.issues.every(issue =>
		issue.code === 'unregistered-line' || (issue.code === 'empty' && !stops.has(stop.apiStopId))
	));
	const unlistedOnly = report.discrepancies.every(item =>
		item.code === 'missing-membership' && item.lineId !== undefined && !lines.has(item.lineId)
	);
	return expectedGaps && unlistedOnly ? 0 : 2;
}

export function discoveryExitCode(report: ServiceDiscoveryReport, observeOnly: boolean) {
	if (report.status === 'complete') return 0;
	if (!observeOnly || report.issues.length || report.pendingServices.length || report.pendingStops.length ||
		report.stops.some(stop => stop.issues.length)) return 2;
	const unresolved = report.services.filter(service => service.status === 'unresolved');
	// All three requests (combined detail and both directions) must have returned empty HTTP 200.
	return unresolved.length && unresolved.every(service =>
		service.issues.length === 3 && service.issues.every(issue => issue.code === 'empty')
	) ? 0 : 2;
}
