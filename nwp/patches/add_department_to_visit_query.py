import frappe

from nwp.nwp.doctype.hmis_sync_settings.hmis_sync_settings import add_department_column


def execute():
	"""Each hospital's Bahmni patient visit query (HMIS Sync Settings >
	Queries) also fetches the department from the Consultation form, so
	claims get their Treatment Category. A query that already has it, or
	isn't in the usual Bahmni shape, is left as it is."""
	for name in frappe.get_all("HMIS Sync Settings", pluck="name"):
		query = frappe.db.get_value("HMIS Sync Settings", name, "patient_visit_query")
		updated = add_department_column(query)
		if updated != query:
			frappe.db.set_value(
				"HMIS Sync Settings", name, "patient_visit_query", updated, update_modified=False
			)
