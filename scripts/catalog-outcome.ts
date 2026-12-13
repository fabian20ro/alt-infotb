import type { TopologySnapshot } from './catalog-collection.ts';
import type { AuditCatalog, MembershipAuditReport } from './station-membership-audit.ts';
import type { ServiceDiscoveryReport } from './service-discovery.ts';

// Reviewed against captures 49141331782 and 49167208813. No wildcard for new GTFS gaps.
const gtfsOnly = new Set([5928, 7112, 7150, 7577, 9035, 9067, 9069, 9071, 9072, 9073, 12168, 12169, 12444, 12445, 15101]);

// Additional observations, not global aliases. Never replace IDs in the catalog or history.
const chitila = new Map([
	[907, { registered: 796, name: '429' }],
	[909, { registered: 798, name: '476' }]
]);

export function reviewedGaps(report: MembershipAuditReport, snapshot: TopologySnapshot, catalog: AuditCatalog) {
	if (report.status !== 'inconclusive' || report.inventoryScope !== 'catalog-and-topology' ||
		snapshot.status !== 'complete' || snapshot.issues.length || report.issues.length ||
		report.unmappedMarkers.length || report.coverage.requested !== report.coverage.knownApiStops) return;
	const empty = new Set<number>();
	const extras = new Set<number>();
	const registered = new Set(snapshot.registry.map(line => line.id));
	for (const stop of report.stops) {
		if (stop.status === 'verified') continue;
		const id = stop.apiStopId;
		const marker = catalog.stations.find(item => item.id === id);
		if (!marker || stop.markerIds.length !== 1 || stop.markerIds[0] !== id ||
			stop.issues.some(issue => issue.path !== `/lines/stop?stop_id=${id}`)) return;
		if (id === 6207 && stop.lines?.length) {
			if (stop.issues.some(issue => issue.code !== 'unregistered-line')) return;
			for (const line of stop.lines) {
				if (registered.has(line.id)) continue;
				const pair = chitila.get(line.id);
				if (!pair || line.name !== pair.name || line.type !== 'BUS' || line.rawType !== 'BUS' ||
					line.directionId !== 1 || !marker.lineIds?.includes(pair.registered) ||
					!marker.lines?.includes(`BUS:${pair.name}`)) return;
				const official = snapshot.registry.find(item => item.id === pair.registered);
				const route = snapshot.lines.find(item => item.id === pair.registered);
				if (official?.name !== pair.name || official.type !== 'BUS' ||
					!route?.directions[0].includes(id) || !route.directions[1].includes(id) ||
					!stop.lines.some(item => item.id === pair.registered && item.name === pair.name &&
						item.directionId === 0 && item.type === 'BUS')) return;
				if (!report.discrepancies.some(item => item.code === 'missing-membership' && item.apiStopId === id &&
					item.stationId === id && item.lineId === line.id && item.lineName === line.name &&
					item.rawType === 'BUS' && item.directionId === 1 && item.comparison === 'canonical-key')) return;
				extras.add(line.id);
			}
			if (!extras.size || extras.size !== stop.issues.length) return;
			continue;
		}
		const time = Date.parse(stop.emptyAt ?? '');
		if (!gtfsOnly.has(id) || marker.membershipSource !== 'gtfs' || marker.lineIds?.length ||
			marker.apiStopIds?.length || snapshot.stops.some(item => item.id === id) || stop.lines?.length ||
			stop.issues.length !== 1 || stop.issues[0].code !== 'empty' ||
			!(time >= Date.parse(report.startedAt) && time <= Date.parse(report.completedAt))) return;
		empty.add(id);
	}
	if ((!empty.size && !extras.size) || report.discrepancies.length !== extras.size) return;
	return { empty, extras };
}

export function membershipExitCode(report: MembershipAuditReport, snapshot: TopologySnapshot | undefined, observeOnly: boolean, catalog?: AuditCatalog) {
	if (report.status === 'conform') return 0;
	if (snapshot && catalog && reviewedGaps(report, snapshot, catalog)) return 0;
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

export function discoveryExitCode(report: ServiceDiscoveryReport, observeOnly: boolean, extras?: ReadonlySet<number>) {
	if (extras?.size) {
		if (report.status !== 'inconclusive' || report.issues.length || report.pendingServices.length ||
			report.pendingStops.length || report.stops.length || report.services.length !== extras.size) return 2;
		for (const id of extras) {
			const service = report.services.find(item => item.id === id);
			if (!chitila.has(id) || service?.status !== 'unresolved' || service.topology ||
				service.triggerStops.length !== 1 || service.triggerStops[0] !== 6207 ||
				service.issues.length !== 3 || service.evidence.length) return 2;
			for (const suffix of ['', '/direction/0', '/direction/1']) {
				if (!service.issues.some(issue => issue.code === 'empty' && issue.path === `/lines/${id}${suffix}?lang=ro`)) return 2;
			}
		}
		return 0;
	}
	if (report.status === 'complete') return 0;
	if (!observeOnly || report.issues.length || report.pendingServices.length || report.pendingStops.length ||
		report.stops.some(stop => stop.issues.length)) return 2;
	const unresolved = report.services.filter(service => service.status === 'unresolved');
	// All three requests (combined detail and both directions) must have returned empty HTTP 200.
	return unresolved.length && unresolved.every(service =>
		service.issues.length === 3 && service.issues.every(issue => issue.code === 'empty')
	) ? 0 : 2;
}
