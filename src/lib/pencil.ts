const round = (n: number) => Math.round(n * 10) / 10;

/**
 * One hand drawn loop around a point: uneven radius, drifting outwards,
 * and ending past its start like a pencil stroke that does not close.
 */
export function pencilLoop(cx: number, cy: number, radius: number, random: () => number): string {
	const steps = 9;
	const start = random() * Math.PI * 2;
	const sweep = Math.PI * 2 + 0.5 + random() * 0.5;
	const points = Array.from({ length: steps + 1 }, (_, i) => {
		const angle = start + (sweep * i) / steps;
		const r = radius * (0.88 + random() * 0.24 + (i / steps) * 0.14);
		return [cx + Math.cos(angle) * r * 1.08, cy + Math.sin(angle) * r * 0.92];
	});
	// Catmull-Rom through the points, written as cubic Bézier segments.
	let d = `M${round(points[0][0])} ${round(points[0][1])}`;
	for (let i = 0; i < steps; i++) {
		const p0 = points[Math.max(i - 1, 0)];
		const p1 = points[i];
		const p2 = points[i + 1];
		const p3 = points[Math.min(i + 2, steps)];
		const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
		const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		d += `C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
	}
	return d;
}
