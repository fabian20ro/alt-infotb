import type { RoutePoint } from '../api/types.js';
import type { MapDirection } from './model.js';
import { vehicleHeading } from './vehicle-heading.js';
import './vehicle-marker.css';

export function renderVehicleLabel(marker: HTMLElement, direction: MapDirection, vehicle: RoutePoint) {
	marker.textContent = direction.lineName;
	const heading = vehicleHeading(vehicle, direction.path);
	if (heading === undefined) return;
	const tip = document.createElement('span');
	tip.className = 'vehicle-heading';
	tip.setAttribute('aria-hidden', 'true');
	tip.style.setProperty('--heading', `${heading}deg`);
	marker.append(tip);
}
