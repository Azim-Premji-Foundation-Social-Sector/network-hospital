import frappe

# One CSS box per part in NWP Settings > Desk Look, joined in this order. An empty box uses the
# file shipped with the app (public/css/nwp_ui_<part>.css).
UI_PARTS = ("general", "list", "form", "workspace")


def default_ui_css(part):
	with open(frappe.get_app_path("nwp", "public", "css", f"nwp_ui_{part}.css")) as f:
		return f.read()


def extend_bootinfo(bootinfo):
	"""Hands the Desk UI CSS to the browser; public/js/nwp_ui_styles.js adds it to the page.
	Styling only. Edit it in NWP Settings > Desk Look."""
	if frappe.session.user == "Guest":
		return
	bootinfo.nwp_ui_css = "\n".join(
		frappe.db.get_single_value("NWP Settings", f"ui_styles_{part}") or default_ui_css(part)
		for part in UI_PARTS
	)
