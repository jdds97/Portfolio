/** Remembers the language the visitor picks, so the English address opens it next time. */
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang]')) {
	const save = () => {
		try {
			localStorage.setItem('lang', link.dataset.lang!);
		} catch {}
	};
	link.addEventListener('click', save);
	// The middle button opens the link without a click event.
	link.addEventListener('auxclick', (event) => event.button === 1 && save());
}
