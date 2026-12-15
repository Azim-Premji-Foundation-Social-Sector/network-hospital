// Marks NWP list and form screens (body[data-nwp-ui]) so nwp_ui.css styles only
// those - workspaces, pages, reports and other apps keep Frappe's own look.
(function () {
	const NWP_WORKSPACES = ["Network Hospital", "Master", "Budget Summary", "View Dashboard"];
	// "List/<doctype>[/List]" or "Form/<doctype>/<name>" of a doctype in the NWP module.
	function mark() {
		const route = (frappe.get_route && frappe.get_route()) || [];
		const kind = route[0];
		const isList = kind === "List" && (!route[2] || route[2] === "List");
		const isForm = kind === "Form";
		const dt = route[1];
		let on = false;
		if ((isList || isForm) && dt) {
			const meta = (window.locals && locals.DocType && locals.DocType[dt]) || null;
			on = !!meta && meta.module === "NWP";
		}
		// Workspace cards: only the four NWP workspaces.
		if (kind === "Workspaces" && NWP_WORKSPACES.includes(route[1])) {
			document.body.setAttribute("data-nwp-ui", "workspace");
			return;
		}
		if (on) document.body.setAttribute("data-nwp-ui", isList ? "list" : "form");
		else document.body.removeAttribute("data-nwp-ui");
		if (on && isForm) colourSections();
	}
	// Section headings step through two colours (green, blue), in the order the sections appear.
	function colourSections() {
		let n = 0;
		document
			.querySelectorAll(
				".page-container:not([style*='display: none']) .form-layout .form-section:not(.form-dashboard-section)"
			)
			.forEach((el) => {
				el.classList.remove("nwp-sec-1", "nwp-sec-2", "nwp-sec-3", "nwp-sec-4");
				if (!el.querySelector(".section-head")) return; // only sections with a heading take a colour
				el.classList.remove("nwp-sec-1", "nwp-sec-2", "nwp-sec-3", "nwp-sec-4");
				el.classList.add("nwp-sec-" + ((n++ % 4) + 1));
			});
	}
	// Workspace cards get a checkerboard of two colours: by row and column, green-blue / blue-green / green-blue.
	function colourCards() {
		if (document.body.getAttribute("data-nwp-ui") !== "workspace") return;
		const cards = [
			...document.querySelectorAll(
				".layout-main .widget.number-widget-box, .layout-main .widget.shortcut-widget-box"
			),
		].filter((e) => e.offsetParent);
		if (!cards.length) return;
		const tops = [
			...new Set(cards.map((e) => Math.round(e.getBoundingClientRect().top / 20))),
		].sort((a, b) => a - b);
		cards.forEach((e) => {
			const r = e.getBoundingClientRect();
			const row = tops.indexOf(Math.round(r.top / 20));
			const col = Math.round(
				(r.left -
					cards.reduce((m, c) => Math.min(m, c.getBoundingClientRect().left), 1e9)) /
					40
			);
			// column index by distinct left edges
			const lefts = [
				...new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left / 20))),
			].sort((a, b) => a - b);
			const colIdx = lefts.indexOf(Math.round(r.left / 20));
			e.classList.toggle("nwp-c-b", (row + colIdx) % 2 === 1);
			e.classList.toggle("nwp-c-g", (row + colIdx) % 2 === 0);
			const t = (
				(e.querySelector(".widget-title") || e.querySelector(".widget-label") || {})
					.textContent || ""
			).toLowerCase();
			const ic = /setting/.test(t)
				? "gear"
				: /claim|invoice|visit/.test(t)
				? "file"
				: /patient/.test(t)
				? "users"
				: /hospital|org name|organi[sz]ation/.test(t) && !/sync/.test(t)
				? "building"
				: /sync|fetch/.test(t)
				? "sync"
				: /log/.test(t)
				? "list"
				: /budget|utili|disburs|fund|donor|rate|service/.test(t)
				? "wallet"
				: /assess|question|option/.test(t)
				? "check"
				: "grid";
			if (e.getAttribute("data-nwp-ic") !== ic) e.setAttribute("data-nwp-ic", ic);
		});
	}
	let cardTimer;
	new MutationObserver(() => {
		clearTimeout(cardTimer);
		cardTimer = setTimeout(colourCards, 120);
	}).observe(document.documentElement, { childList: true, subtree: true });
	window.addEventListener("resize", () => {
		clearTimeout(cardTimer);
		cardTimer = setTimeout(colourCards, 150);
	});
	// Meta is fetched while the screen opens, so look again shortly after.
	function markSoon() {
		mark();
		setTimeout(mark, 400);
		setTimeout(mark, 1200);
		setTimeout(colourCards, 600);
		setTimeout(colourCards, 1500);
	}

	document.addEventListener("DOMContentLoaded", () => {
		$(document).on("page-change", markSoon);
		markSoon();
	});
})();
