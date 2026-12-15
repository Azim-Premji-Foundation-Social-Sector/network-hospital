// Copyright (c) 2026, TFSS and contributors
// For license information, please see license.txt

const UI_STYLE_FIELDS = ["general", "list", "form", "workspace"].map((p) => `ui_styles_${p}`);

frappe.ui.form.on("NWP Settings", {
	after_save(frm) {
		// Show a changed style at once; other open tabs pick it up on refresh. A box left empty
		// uses the shipped file, so only apply when every box has CSS.
		const css = UI_STYLE_FIELDS.map((f) => frm.doc[f] || "");
		if (window.nwp_apply_ui_styles && css.every(Boolean))
			window.nwp_apply_ui_styles(css.join("\n"));
	},
});
