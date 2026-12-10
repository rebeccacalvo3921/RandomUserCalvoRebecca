"use strict"

//COSTANTI
const GROUP_SIZE = 50
const BASE_PORTRAIT_URL = "https://randomuser.me/api/portraits"
const GROUPS = {
	men: { folder: "men", label: "Uomo", genderLabel: "Uomo", grid: "menGrid", badge: "menCountBadge", col: "menCol" },
	women: { folder: "women", label: "Donna", genderLabel: "Donna", grid: "womenGrid", badge: "womenCountBadge", col: "womenCol" }
};


//ELEMENTI DOM
const searchUserInput = document.getElementById("searchUserInput")
const clearSearchBtn = document.getElementById("clearSearchBtn")
const groupRadios = document.querySelectorAll("input[name='groupRadio']")

const photosCounterBadge = document.getElementById("photosCounterBadge")
const navPhotosCountBadge = document.getElementById("navPhotosCountBadge")

const photoModalEl = document.getElementById("photoDetailModal")
const photoModal = new bootstrap.Modal(photoModalEl)
const photoModalIndex = document.getElementById("photoModalIndex")
const photoModalImg = document.getElementById("photoModalImg")
const photoModalTitle = document.getElementById("photoModalTitle")
const photoModalSubtitle = document.getElementById("photoModalSubtitle")
const photoModalUrl = document.getElementById("photoModalUrl")

//STATO
let highlightTimer = null
const photos = {
	men: buildGroup("men"),
	women: buildGroup("women")
};

//AVVIO
document.addEventListener("DOMContentLoaded", () => {
	navPhotosCountBadge.textContent = String(GROUP_SIZE * 2)
	bindEvents()
	render()
});


//EVENTI
function bindEvents() {
	searchUserInput.addEventListener("input", () => {
		render()
		highlightFirstMatches()
	});
	groupRadios.forEach((radio) => {
		radio.addEventListener("change", () => {
			render()
			highlightFirstMatches()
		});
	});

	clearSearchBtn.addEventListener("click", () => {
		searchUserInput.value = ""
		document.getElementById("groupAll").checked = true
		clearHighlight()
		render()
		window.scrollTo({ top: 0, behavior: "smooth" })
	});
}


//GRUPPI
function buildGroup(key) {
	const g = GROUPS[key];
	return Array.from({ length: GROUP_SIZE }, (_, i) => ({
		number: i + 1,
		group: key,
		label: g.label,
		genderLabel: g.genderLabel,
		avatar: `${BASE_PORTRAIT_URL}/${g.folder}/${i}.jpg`
	}));
}

//ricerca
function selectedGroup() {
	const checked = document.querySelector("input[name='groupRadio']:checked")
	return checked ? checked.value : "all"
}

function matchesQuery(item, query) {
	if (!query) return true

	const n = query.replace(/^#/, "")
	return /^\d+$/.test(n) && String(item.number) === n
}

function render() {
	const group = selectedGroup()
	const query = searchUserInput.value.trim()
	let total = 0

	Object.keys(GROUPS).forEach((key) => {
		const g = GROUPS[key];
		const visible = group === "all" || group === key
		document.getElementById(g.col).classList.toggle("d-none", !visible)
		const list = visible ? photos[key].filter((item) => matchesQuery(item, query)) : []
		total += list.length
		renderGrid(document.getElementById(g.grid), document.getElementById(g.badge), list)
	});
	photosCounterBadge.textContent = `${total} / ${GROUP_SIZE * 2}`
}

function renderGrid(gridEl, badgeEl, list) {
	badgeEl.textContent = String(list.length)

	if (list.length === 0) {
		gridEl.innerHTML = '<div class="portrait-grid-msg">Nessun risultato.</div>'
		return;
	}

	const fragment = document.createDocumentFragment()
	list.forEach((item) => fragment.appendChild(createPortrait(item)))
	gridEl.replaceChildren(fragment)
}

function createPortrait(item) {
	const card = document.createElement("div")
	card.className = "portrait-item"
	card.tabIndex = 0
	card.setAttribute("role", "button")
	card.setAttribute("aria-label", `${item.label} #${item.number}`)

	const img = document.createElement("img");
	img.src = item.avatar;
	img.alt = `${item.label} #${item.number}`;
	img.className = "portrait-circle";
	img.loading = "lazy";

	const numEl = document.createElement("span");
	numEl.className = "small text-center text-lilac-muted fw-semibold";
	numEl.textContent = `#${item.number}`;
	card.append(img, numEl);

	card.addEventListener("click", () => openPhotoModal(item));
	card.addEventListener("keydown", (e) => {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault()
			openPhotoModal(item)
		}
	});

	return card;
}

//EVIDENZIA RISULTATI
function clearHighlight() {
	clearTimeout(highlightTimer)
	document.querySelectorAll(".portrait-item.is-highlighted").forEach((el) => el.classList.remove("is-highlighted"))
}

function highlightFirstMatches() {
	clearHighlight()
	if (!searchUserInput.value.trim()) 
		return

	const matches = ["#menGrid", "#womenGrid"]
		.map((sel) => document.querySelector(`${sel} .portrait-item`))
		.filter(Boolean);
	if (matches.length === 0) 
		return
	matches.forEach((el) => el.classList.add("is-highlighted"))
	matches[0].scrollIntoView({ behavior: "smooth", block: "nearest" })
	highlightTimer = setTimeout(() => matches.forEach((el) => el.classList.remove("is-highlighted")), 1600)
}


//dettagli
function openPhotoModal(item) {
	const title = `${item.label} #${item.number}`

	photoModalIndex.textContent = title
	photoModalImg.src = item.avatar
	photoModalImg.alt = title
	photoModalTitle.textContent = title
	photoModalSubtitle.textContent = item.genderLabel
	photoModalUrl.textContent = item.avatar

	photoModal.show()
}