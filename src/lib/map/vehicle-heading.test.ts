import { expect, it } from 'vitest';
import { vehicleHeading } from './vehicle-heading.js';

const west = { lat: 44.43, lng: 26.09 };
const east = { lat: 44.43, lng: 26.11 };
const vehicle = { lat: 44.43, lng: 26.10 };

it('follows the local street after a turn, with the opposite heading on return', () => {
	const north = { ...east, lat: 44.44 };
	const stop = { lat: 44.435, lng: 26.11005 };
	expect(vehicleHeading(stop, [west, east, north])).toBeCloseTo(0);
	expect(vehicleHeading(stop, [north, east, west])).toBeCloseTo(180);
});

it('omits the tip off route, on a doubled-back segment or at an ambiguous crossing', () => {
	expect(vehicleHeading(vehicle, [west, east, west])).toBeUndefined();
	expect(vehicleHeading(vehicle, [west, east, { ...vehicle, lat: 44.44 }, { ...vehicle, lat: 44.42 }])).toBeUndefined();
	expect(vehicleHeading({ ...vehicle, lat: 44.431 }, [west, east])).toBeUndefined();
	expect(vehicleHeading(vehicle, [west, west])).toBeUndefined();
	expect(vehicleHeading(vehicle, [])).toBeUndefined();
});

it('points along the ordered route, even with only one stationary GPS sample', () => {
	expect(vehicleHeading(vehicle, [west, east])).toBeCloseTo(90);
	expect(vehicleHeading(vehicle, [east, west])).toBeCloseTo(270);
});
