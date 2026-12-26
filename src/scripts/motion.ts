export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Calls back with true while the element is on screen and the tab is open. */
export function whileVisible(element: Element, callback: (visible: boolean) => void, margin = '0px') {
	let inside = false;
	let last = false;
	const update = () => {
		const now = inside && !document.hidden;
		if (now !== last) callback((last = now));
	};
	new IntersectionObserver(([entry]) => ((inside = entry.isIntersecting), update()), { rootMargin: margin }).observe(element);
	document.addEventListener('visibilitychange', update);
}

/** Runs once, when enough of the element can be seen. */
export function onceVisible(element: Element, callback: () => void, threshold = 0.4) {
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			observer.disconnect();
			callback();
		},
		{ threshold },
	);
	observer.observe(element);
}
