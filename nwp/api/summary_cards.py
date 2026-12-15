import frappe


@frappe.whitelist()
def registered_no_claim():
	"""Number Card method: Patient Registrations that have no Patient Claim Form yet."""
	if not frappe.has_permission("Patient Registration", "read"):
		return {"value": 0, "fieldtype": "Int"}
	claimed = frappe.get_all(
		"Patient Claim Form", filters={"prid": ["is", "set"]}, pluck="prid", group_by="prid"
	)
	filters = {"name": ["not in", claimed]} if claimed else {}
	value = frappe.db.count("Patient Registration", filters)
	return {
		"value": value,
		"fieldtype": "Int",
		"route": ["List", "Patient Registration"],
		"route_options": filters,
	}
