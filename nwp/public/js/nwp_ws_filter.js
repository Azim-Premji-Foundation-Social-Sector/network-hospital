/* Date filter bar for the Network Hospital workspace: re-counts the number cards for the chosen date range. Display only; nothing is saved. */
(function () {
	const PR = "Patient Registration",
		CL = "Patient Claim Form";
	const CARDS = {
		"Hospital Registration": { dt: "Hospital Registrations", f: [] },
		"Patient Registration": { dt: PR, f: [] },
		"Patient Claim Form": { dt: CL, f: [] },
		"Registration In Progress": {
			dt: PR,
			f: [["document_status", "=", "Registration In-Progress"]],
		},
		"Registration Completed": {
			dt: PR,
			f: [["document_status", "=", "Registration Completed"]],
		},
		"Verification Pending": { dt: PR, f: [["verified_by", "is", "not set"]] },
		"Registered, No Claim Yet": { dt: PR, f: [], no_claim: true },
		"Claim Partially Filled": {
			dt: CL,
			f: [["document_status", "=", "Claim form partially filled"]],
		},
		"Claim Pending for Approval": {
			dt: CL,
			f: [["approval_status", "=", "Pending for approval"]],
		},
		"Claim Form Approved": { dt: CL, f: [["approval_status", "=", "Approved"]] },
		"Diagnosis Not Entered": { dt: CL, f: [["final_diagnosis", "is", "not set"]] },
		"Diagnosis Entered": { dt: CL, f: [["final_diagnosis", "is", "set"]] },
	};
	// Budget Summary cards are sums, so they carry the field to add up
	Object.assign(CARDS, {
		"Total Aproved Budget": { dt: "Network Hospital Budget", f: [], sum: "total_budget" },
		"Budget Disbursement": { dt: "Budget Disbursement", f: [], sum: "disbursed_amount" },
		"Total Utilisation": { dt: CL, f: [], sum: "apf_contribution" },
	});
	const DATE_FIELD = {
		[PR]: "assessed_on",
		[CL]: "date_of_discharge",
		"Network Hospital Budget": "date_of_approval",
		"Budget Disbursement": "date",
	};
	const SHOW_ON = ["Network Hospital", "Budget Summary"];
	const PRESETS = [
		["all", "All time"],
		["today", "Today"],
		["yesterday", "Yesterday"],
		["week", "This week"],
		["last_week", "Last week"],
		["month", "This month"],
		["last_month", "Last month"],
	];
	const ymd = (m) => m.format("YYYY-MM-DD");
	const RANGE = {
		all: () => ["", ""],
		today: () => [ymd(moment()), ymd(moment())],
		yesterday: () => {
			const d = ymd(moment().subtract(1, "day"));
			return [d, d];
		},
		week: () => [ymd(moment().startOf("isoWeek")), ymd(moment())],
		last_week: () => [
			ymd(moment().subtract(1, "week").startOf("isoWeek")),
			ymd(moment().subtract(1, "week").endOf("isoWeek")),
		],
		month: () => [ymd(moment().startOf("month")), ymd(moment())],
		last_month: () => [
			ymd(moment().subtract(1, "month").startOf("month")),
			ymd(moment().subtract(1, "month").endOf("month")),
		],
	};

	// only on these two workspaces, decided from Frappe's own route (not the address bar, which changes a moment later)
	const on_page = () => {
		const r = (window.frappe && frappe.get_route && frappe.get_route()) || [];
		return (
			r[0] === "Workspaces" &&
			SHOW_ON.includes(r[1]) &&
			document.body.dataset.nwpUi === "workspace"
		);
	};

	function range(bar) {
		const from = bar.querySelector(".nwp-from").value,
			to = bar.querySelector(".nwp-to").value;
		return from || to ? [from || "2000-01-01", to || ymd(moment())] : null;
	}

	async function count(c, rng) {
		const filters = [...c.f];
		if (rng) filters.push([c.dt, DATE_FIELD[c.dt] || "creation", "between", rng]);
		if (c.no_claim) {
			const rows = await frappe.xcall("frappe.client.get_list", {
				doctype: CL,
				fields: ["prid"],
				filters: [["prid", "is", "set"]],
				group_by: "prid",
				limit_page_length: 0,
			});
			const ids = rows.map((r) => r.prid).filter(Boolean);
			if (ids.length) filters.push([c.dt, "name", "not in", ids]);
		}
		if (c.sum) {
			const rows = await frappe.xcall("frappe.client.get_list", {
				doctype: c.dt,
				fields: [{ SUM: c.sum, as: "v" }],
				filters,
				limit_page_length: 0,
			});
			return (rows[0] && rows[0].v) || 0;
		}
		return frappe.xcall("frappe.client.get_count", { doctype: c.dt, filters });
	}

	async function refresh(bar) {
		const rng = range(bar);
		bar.querySelector(".nwp-range").textContent = rng
			? `Showing ${frappe.datetime.str_to_user(rng[0])} to ${frappe.datetime.str_to_user(
					rng[1]
			  )} · registrations by assessed date, claims by discharge date`
			: "Showing all records";
		const jobs = [...document.querySelectorAll(".layout-main .number-widget-box")].map(
			async (w) => {
				const title = (w.querySelector(".widget-title") || {}).textContent;
				const c = CARDS[(title || "").trim()];
				const num = w.querySelector(".widget-content .number");
				if (!c || !num) return;
				try {
					const v = await count(c, rng);
					num.textContent = c.sum
						? "₹ " +
						  (v
								? frappe.utils.shorten_number(v, frappe.sys_defaults.country, 5)
								: "0")
						: format_number(v, null, 0);
				} catch (e) {
					/* leave the card as it was */
				}
			}
		);
		await Promise.all(jobs);
	}

	function build() {
		const bar = document.createElement("div");
		bar.className = "nwp-filter-bar";
		bar.innerHTML = `<div class="nwp-fb-row">${PRESETS.map(
			([k, l]) =>
				`<button type="button" class="nwp-chip${
					k === "all" ? " active" : ""
				}" data-preset="${k}">${l}</button>`
		).join("")}</div>
			<div class="nwp-fb-row"><label>From <input type="date" class="nwp-from"></label><label>To <input type="date" class="nwp-to"></label><button type="button" class="nwp-clear">Clear</button></div>
			<div class="nwp-range">Showing all records</div>`;
		const active = (k) =>
			bar
				.querySelectorAll(".nwp-chip")
				.forEach((b) => b.classList.toggle("active", b.dataset.preset === k));
		bar.querySelectorAll(".nwp-chip").forEach((b) =>
			b.addEventListener("click", () => {
				const [f, t] = RANGE[b.dataset.preset]();
				bar.querySelector(".nwp-from").value = f;
				bar.querySelector(".nwp-to").value = t;
				active(b.dataset.preset);
				refresh(bar);
			})
		);
		["nwp-from", "nwp-to"].forEach((c) =>
			bar.querySelector("." + c).addEventListener("change", () => {
				active(range(bar) ? null : "all");
				refresh(bar);
			})
		);
		bar.querySelector(".nwp-clear").addEventListener("click", () => {
			bar.querySelector(".nwp-from").value = "";
			bar.querySelector(".nwp-to").value = "";
			active("all");
			refresh(bar);
		});
		return bar;
	}

	let timer;
	function ensure() {
		const section = document.querySelector(".layout-main .layout-main-section");
		const wrap = section && section.parentElement;
		if (!wrap) return;
		const have = wrap.querySelector(":scope > .nwp-filter-bar");
		if (!on_page()) {
			if (have) have.remove();
			return;
		}
		// placed beside the editor, never inside it, so the workspace editor (move / delete) is not disturbed
		if (!have) wrap.insertBefore(build(), section);
	}
	new MutationObserver(() => {
		clearTimeout(timer);
		timer = setTimeout(ensure, 150);
	}).observe(document.body, { childList: true, subtree: true });
	// the route changes a moment after the page is drawn, so look again then, and keep a light check running
	document.addEventListener("DOMContentLoaded", () => {
		$(document).on("page-change", () => {
			[0, 200, 600].forEach((t) => setTimeout(ensure, t));
		});
		setInterval(ensure, 500);
	});
})();
