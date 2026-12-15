import json

import frappe
from frappe.core.doctype.navbar_settings.navbar_settings import get_app_logo
from werkzeug.wrappers import Response


# Reviewed: guest GET with no inputs; returns only the app name and logo
# already shown on the login page.
@frappe.whitelist(allow_guest=True, methods=["GET"])  # nosemgrep
def manifest() -> Response:
	"""Web app manifest so the browser offers "Install" for this site.

	Name and icon come from the site's own settings (Website Settings
	app name / app logo, else Navbar Settings logo, else Frappe's default),
	so each site shows the logo set on it. Guest access is needed because
	browsers fetch the manifest without cookies; it only exposes the app
	name and logo already shown on the login page."""
	name = frappe.get_website_settings("app_name") or "NWP"
	logo = get_app_logo()
	icons = []
	if logo:
		kind = "image/svg+xml" if logo.lower().endswith(".svg") else "image/png"
		icons = [
			{"src": logo, "sizes": "any", "type": kind, "purpose": "any"},
			{"src": logo, "sizes": "192x192", "type": kind, "purpose": "any"},
			{"src": logo, "sizes": "512x512", "type": kind, "purpose": "any"},
		]
	data = {
		"name": name,
		"short_name": name,
		"start_url": "/desk",
		"scope": "/",
		"display": "standalone",
		"background_color": "#ffffff",
		"theme_color": "#ffffff",
		"icons": icons,
	}
	return Response(json.dumps(data), mimetype="application/manifest+json")
