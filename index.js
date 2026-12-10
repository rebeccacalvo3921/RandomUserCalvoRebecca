"use strict";

//COSTANTI
const TOTAL_FIXED_PHOTOS = 100;
const DEFAULT_USERS_COUNT = 10;
const DRAW_FROM_TOP_MS = 580;
const TUCK_UNDER_STACK_MS = 450;


let usersDeck = [];
let revealedCount = 0;
let isTouchDevice = false;
let isTransitioning = false;
let enteringTimer = null;
function setTransitioning(value) {
	isTransitioning = value;
	syncNavButtons();
}

//ELEMENTI DEL DOM
const navPhotosCountBadge = document.getElementById("navPhotosCountBadge")

const filtersCollapseEl = document.getElementById("filtersCollapse")
const openFiltersTabBtn = document.getElementById("openFiltersTabBtn");
const closeFiltersTabBtn = document.getElementById("closeFiltersTabBtn")
const filterChevronIcon = document.getElementById("filterChevronIcon")
const filtersCollapse = new bootstrap.Collapse(filtersCollapseEl, { toggle: false })

const resultsRange = document.getElementById("resultsRange")
const resultsValue = document.getElementById("resultsValue")
const genderRadios = document.querySelectorAll("input[name='genderRadio']");
const natCheckboxes = document.querySelectorAll(".nat-check");
const genUsersBtn = document.getElementById("genUsersBtn")
const resetFiltersWrapper = document.getElementById("resetFiltersWrapper");
const resetFiltersBtn = document.getElementById("resetFiltersBtn")
const generateNewUsersBtn = document.getElementById("generateNewUsersBtn")

const cardStackPile = document.getElementById("cardStackPile")
const deckUnder1 = document.getElementById("deckUnder1")
const deckUnder2 = document.getElementById("deckUnder2")
const stackRemainingBadge = document.getElementById("stackRemainingBadge");
const stackPromptText = document.getElementById("stackPromptText")
const stackSubText = document.getElementById("stackSubText")

const revealedCardColumn = document.getElementById("revealedCardColumn")
const prevUserBtn = document.getElementById("prevUserBtn")
const nextUserBtn = document.getElementById("nextUserBtn");

const revealedCardScene = document.getElementById("revealedCardScene");
const cardUserAvatar = document.getElementById("cardUserAvatar")
const cardUserName = document.getElementById("cardUserName")
const cardUserGender = document.getElementById("cardUserGender");
const cardNatBadge = document.getElementById("cardNatBadge")
const cardIndexBadge = document.getElementById("cardIndexBadge");

const infoEmail = document.getElementById("infoEmail");
const infoDob = document.getElementById("infoDob");
const infoLocation = document.getElementById("infoLocation")
const infoPhoneLogin = document.getElementById("infoPhoneLogin");

//AVVIO 

document.addEventListener("DOMContentLoaded", () => {
	navPhotosCountBadge.textContent = String(TOTAL_FIXED_PHOTOS);
	
	const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
	isTouchDevice = !hoverQuery.matches;
	hoverQuery.addEventListener("change", (e) => {
		isTouchDevice = !e.matches;
		revealedCardScene.classList.remove("is-flipped")
	});
	bindEvents()
	syncRangeFill()
	syncResetFiltersVisibility()
	fetchNewUsers()
});


//EVENTI
function bindEvents() {
	bindFilterEvents()
	bindStackEvents()
	bindNavEvents()
	bindCardEvents()
	bindInfoCopyEvents()
}

function bindFilterEvents() {
	openFiltersTabBtn.addEventListener("click", () => filtersCollapse.toggle())
	closeFiltersTabBtn.addEventListener("click", () => filtersCollapse.hide())
	filtersCollapseEl.addEventListener("show.bs.collapse", () => {
		openFiltersTabBtn.setAttribute("aria-expanded", "true")
		filterChevronIcon.className = "bi bi-chevron-up"
		openFiltersTabBtn.classList.add("is-hidden")
		openFiltersTabBtn.tabIndex = -1;
	});

	filtersCollapseEl.addEventListener("hide.bs.collapse", () => {
		openFiltersTabBtn.setAttribute("aria-expanded", "false");
		filterChevronIcon.className = "bi bi-chevron-down"
		openFiltersTabBtn.classList.remove("is-hidden");
		openFiltersTabBtn.tabIndex = 0;
	});

	resultsRange.addEventListener("input", () => {
		resultsValue.textContent = resultsRange.value;
		syncRangeFill()
		syncResetFiltersVisibility()
	});

	genderRadios.forEach((radio) => radio.addEventListener("change", syncResetFiltersVisibility))
	natCheckboxes.forEach((chk) => chk.addEventListener("change", syncResetFiltersVisibility))

	resetFiltersBtn.addEventListener("click", resetAllFilters)

	genUsersBtn.addEventListener("click", () => {
		filtersCollapse.hide()
		fetchNewUsers()
	});
	
	generateNewUsersBtn.addEventListener("click", fetchNewUsers)
}

function bindStackEvents() {
	cardStackPile.addEventListener("click", handleStackClick)

	cardStackPile.addEventListener("keydown", (e) => {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault()
			handleStackClick()
		}
	});
}

function bindNavEvents() {
	prevUserBtn.addEventListener("click", () => {
		if (isTransitioning || revealedCount <= 1) return
		showCard(revealedCount - 1)
	});

	nextUserBtn.addEventListener("click", () => {
		if (isTransitioning || revealedCount >= usersDeck.length) return
		showCard(revealedCount + 1)
	});
}

function bindCardEvents() {
	revealedCardScene.addEventListener("click", () => {
		if (
			isTouchDevice &&
			!revealedCardScene.classList.contains("is-entering") &&
			!revealedCardScene.classList.contains("is-returning-to-stack")
		) {
			revealedCardScene.classList.toggle("is-flipped")
		}
	});

	revealedCardScene.addEventListener("keydown", (e) => {
		if ((e.key === "Enter" || e.key === " ") && e.target === revealedCardScene) {
			e.preventDefault();
			revealedCardScene.classList.toggle("is-flipped");
		}
	});

	revealedCardScene.addEventListener("mouseleave", () => {
		if (!isTouchDevice) revealedCardScene.classList.remove("is-flipped");
	});
}

function bindInfoCopyEvents() {
	document.querySelectorAll(".info-row-item").forEach((row) => {
		row.addEventListener("click", (e) => {
			e.stopPropagation()

			const targetEl = document.getElementById(row.dataset.copyTarget);
			const hintEl = row.querySelector(".info-copy-hint");
			const textToCopy = targetEl ? targetEl.textContent.trim() : "";
			if (!textToCopy || textToCopy === "-") 
				return

			navigator.clipboard.writeText(textToCopy).then(() => {
				row.classList.add("is-copied");
				if (hintEl) hintEl.textContent = "copiato"

				setTimeout(() => {
					row.classList.remove("is-copied");
					if (hintEl) hintEl.textContent = "copia";
				}, 1100);
			});
		})
	})
}


//FILTRI

function syncRangeFill() {
	const min = Number(resultsRange.min)
	const max = Number(resultsRange.max)
	const fill = (Number(resultsRange.value) - min) / (max - min);
	resultsRange.style.setProperty("--avanzamento", String(fill));
}

function hasActiveFilters() {
	const countChanged = Number(resultsRange.value) !== DEFAULT_USERS_COUNT;
	const selectedGender = document.querySelector("input[name='genderRadio']:checked");
	const genderChanged = Boolean(selectedGender && selectedGender.value !== "")
	const hasNatChecked = Array.from(natCheckboxes).some((chk) => chk.checked)
	return countChanged || genderChanged || hasNatChecked;
}

function syncResetFiltersVisibility() {
	resetFiltersWrapper.classList.toggle("d-none", !hasActiveFilters());
}

function resetAllFilters() {
	resultsRange.value = String(DEFAULT_USERS_COUNT)
	resultsValue.textContent = String(DEFAULT_USERS_COUNT)
	syncRangeFill();

	const genderAll = document.getElementById("genderAll")
	if (genderAll) genderAll.checked = true

	natCheckboxes.forEach((chk) => {
		chk.checked = false
	});

	syncResetFiltersVisibility();
}

function buildQueryParams() {
	const params = { results: resultsRange.value }
	const gender = document.querySelector("input[name='genderRadio']:checked").value
	if (gender) params.gender = gender
	const nats = Array.from(natCheckboxes).filter((chk) => chk.checked).map((chk) => chk.value);
	if (nats.length > 0) params.nat = nats.join(",");

	return params;
}

//DOWNLOAD UTENTI DA API

async function fetchNewUsers() {
	generateNewUsersBtn.disabled = true;
	genUsersBtn.disabled = true;
	stackPromptText.textContent = "Caricamento mazzo...";

	try {
		const response = await axios.get("https://randomuser.me/api", { params: buildQueryParams() });
		usersDeck = response.data.results || [];
		revealedCount = 0;
		resetStackToCenter()
	} catch (error) {
		console.error("Errore fetch utenti:", error)
		stackPromptText.textContent = "Errore API"
		stackSubText.textContent = "Clicca su Genera nuovi utenti"
	} finally {
		generateNewUsersBtn.disabled = false
		genUsersBtn.disabled = false
	}
}

//CARTE

function syncUnderStackLayers(archivedCount) {
	deckUnder1.classList.toggle("d-none", archivedCount < 1)
	deckUnder2.classList.toggle("d-none", archivedCount < 2)
}

function resetStackToCenter() {
	setTransitioning(false)
	revealedCardColumn.classList.add("d-none");
	revealedCardScene.classList.remove("is-flipped", "is-entering", "card-enter", "is-returning-to-stack")
	cardStackPile.classList.remove("is-drawing-top", "is-receiving-under")
	syncUnderStackLayers(0)

	const total = usersDeck.length
	stackRemainingBadge.textContent = `${total} ${total === 1 ? "carta" : "carte"}`
	stackPromptText.textContent = total > 0 ? "Clicca per rivelare l'utente" : "Nessun utente trovato"
	stackSubText.textContent = total > 0 ? "Tocca la prima carta" : "Modifica i filtri"
}

function handleStackClick() {
	if (usersDeck.length === 0 || isTransitioning) return;
	if (revealedCount >= usersDeck.length) {
		revealedCount = 0;
		resetStackToCenter();
		return;
	}
	showCard(revealedCount + 1);
}

function showCard(nextIndex) {
	const hasCurrentCard = revealedCount > 0 && !revealedCardColumn.classList.contains("d-none")
	if (!hasCurrentCard) {
		setTransitioning(true)
		drawTopCardToRight(nextIndex)
		return
	}

	setTransitioning(true);
	revealedCardScene.classList.remove("is-flipped", "is-entering", "card-enter")
	void revealedCardScene.offsetWidth
	revealedCardScene.classList.add("is-returning-to-stack")
	cardStackPile.classList.add("is-receiving-under")

	setTimeout(() => {
		revealedCardScene.classList.remove("is-returning-to-stack")
		cardStackPile.classList.remove("is-receiving-under")
		drawTopCardToRight(nextIndex)
	}, TUCK_UNDER_STACK_MS);
}

function drawTopCardToRight(nextIndex) {
	revealedCount = nextIndex
	syncNavButtons()
	const remaining = usersDeck.length - revealedCount
	const archivedCount = Math.max(0, revealedCount - 1)

	syncUnderStackLayers(archivedCount)
	revealedCardColumn.classList.remove("d-none")
	revealedCardScene.classList.remove("is-flipped", "is-returning-to-stack")

	stackRemainingBadge.textContent = `${remaining} ${remaining === 1 ? "rimasta" : "rimaste"}`
	stackPromptText.textContent = remaining > 0 ? "Prossimo utente" : "Ripristina mazzo"
	stackSubText.textContent = remaining > 0 ? "Clicca per rivelare il prossimo" : "Clicca per rimettere a posto il mazzo"

	renderRevealedUser(usersDeck[revealedCount - 1], revealedCount, usersDeck.length)
	playDrawFromTopAnimation();
}

function playDrawFromTopAnimation() {
	cardStackPile.classList.remove("is-drawing-top")
	void cardStackPile.offsetWidth
	cardStackPile.classList.add("is-drawing-top")
	revealedCardScene.classList.add("is-entering")
	revealedCardScene.classList.remove("card-enter")
	void revealedCardScene.offsetWidth
	revealedCardScene.classList.add("card-enter")

	clearTimeout(enteringTimer)
	enteringTimer = setTimeout(() => {
		revealedCardScene.classList.remove("is-entering", "card-enter")
		cardStackPile.classList.remove("is-drawing-top")
		setTransitioning(false)
	}, DRAW_FROM_TOP_MS);
}

function syncNavButtons() {
	prevUserBtn.disabled = isTransitioning || revealedCount <= 1
	nextUserBtn.disabled = isTransitioning || revealedCount >= usersDeck.length
}

//CARTA UTENTE

function renderRevealedUser(user, currentNum, totalNum) {
	const fullName = `${user.name.first} ${user.name.last}`
	cardUserAvatar.src = user.picture.large
	cardUserAvatar.alt = fullName
	cardUserName.textContent = fullName
	cardUserGender.textContent = user.gender === "male" ? "Uomo" : "Donna"
	cardNatBadge.textContent = user.nat
	cardIndexBadge.textContent = `${currentNum} / ${totalNum}`

	const birthDate = new Date(user.dob.date).toLocaleDateString("it-IT")
	infoEmail.textContent = user.email
	infoDob.textContent = `${user.dob.age} anni (${birthDate})`
	infoLocation.textContent = `${user.location.street.name} ${user.location.street.number}, ${user.location.city} (${user.location.country})`
	infoPhoneLogin.textContent = `${user.phone} • @${user.login.username}`
}