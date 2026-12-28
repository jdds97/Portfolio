/** The little traveller walks only while the page moves, so it never stands on a text or a button. */
const trip = document.querySelector<HTMLElement>('.trip');
let timer = 0;
if (trip) {
	addEventListener(
		'scroll',
		() => {
			trip.dataset.walking = '';
			clearTimeout(timer);
			timer = window.setTimeout(() => delete trip.dataset.walking, 350);
		},
		{ passive: true },
	);
}
