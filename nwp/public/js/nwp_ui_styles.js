// Adds the Desk UI CSS (NWP Settings > Desk Look > Desk UI Styles) to every Desk page.
// The CSS comes with the page's boot data, so there is no extra request and no flash of unstyled content.
(function () {
	function apply(css) {
		let el = document.getElementById("nwp-ui-styles");
		if (!el) {
			el = document.createElement("style");
			el.id = "nwp-ui-styles";
			document.head.appendChild(el);
		}
		el.textContent = css || "";
	}
	apply(window.frappe && frappe.boot && frappe.boot.nwp_ui_css);
	window.nwp_apply_ui_styles = apply; // used by NWP Settings after a save
})();
