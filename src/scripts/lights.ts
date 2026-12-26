/** Day and night. Any button with data-lights changes it; the choice is remembered. */
const root = document.documentElement;
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-lights]')];

export const isNight = () => 'night' in root.dataset;

export function setNight(night: boolean) {
	if (night) root.dataset.night = '';
	else delete root.dataset.night;
	try {
		localStorage.setItem('lights', night ? 'off' : 'on');
	} catch {}
	paint();
	document.dispatchEvent(new CustomEvent('lights'));
}

function paint() {
	for (const button of buttons) button.setAttribute('aria-pressed', String(isNight()));
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isNight() ? '#2c2474' : '#ffbf2b');
}

for (const button of buttons) {
	button.hidden = false;
	button.addEventListener('click', () => setNight(!isNight()));
}
paint();
