import frappe

from nwp.boot import UI_PARTS, default_ui_css


def execute():
	"""Puts the shipped CSS into each box of NWP Settings > Desk Look once, so it can be edited on the
	site. A box that already has a value is never overwritten."""
	for part in UI_PARTS:
		if not frappe.db.get_single_value("NWP Settings", f"ui_styles_{part}"):
			frappe.db.set_single_value("NWP Settings", f"ui_styles_{part}", default_ui_css(part))
