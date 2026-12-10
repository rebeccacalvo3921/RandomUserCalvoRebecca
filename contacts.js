"use strict"

//COPIA IN APPUNTI

document.querySelectorAll("[data-copy]").forEach((btn) => {
	const tooltip = btn.querySelector(".copy-tooltip")

	btn.addEventListener("click", async () => {
		try {
			await navigator.clipboard.writeText(btn.dataset.copy)
		} catch {
			const tmp = document.createElement("textarea")
			tmp.value = btn.dataset.copy
			tmp.style.position = "fixed"
			tmp.style.opacity = "0"
			document.body.appendChild(tmp)
			tmp.select()
			document.execCommand("copy")
			tmp.remove()
		}

		btn.classList.add("is-copied")
		if (tooltip) tooltip.textContent = "copiato"

		setTimeout(() => {
			btn.classList.remove("is-copied")
			if (tooltip) tooltip.textContent = "copia"
		}, 1200);
	});
});

//APRE LINK
document.querySelectorAll("[data-open-url]").forEach((btn) => {
	btn.addEventListener("click", () => {
		const url = btn.dataset.openUrl
		if (!url) return
		window.open(url, "_blank", "noopener,noreferrer")
	});
});