import frappe
from frappe.tests import IntegrationTestCase

from nwp.nwp.doctype.hmis_sync_settings.hmis_sync_settings import add_department_column
from nwp.nwp.page.visit_invoice_details.visit_invoice_details import (
	_claim_values_from_hmis,
	_get_or_create_department,
)

VISIT_QUERY = """SELECT
    visit.visit_id                                            AS visit_id,
    visit_type.name                                           AS treatment_category,  -- OPD / IPD / Day Care
    DATE(visit.date_started)                                  AS date_of_visit
FROM visit
WHERE visit.date_started >= '{from_date}'"""


class TestDepartmentFromBahmni(IntegrationTestCase):
	def test_department_column_added_after_visit_type(self):
		query = add_department_column(VISIT_QUERY)
		self.assertIn("AS department,", query)
		self.assertIn("'Departments'", query)
		# right after the visit type, so the SELECT list stays valid
		self.assertLess(query.index("AS treatment_category"), query.index("AS department"))
		self.assertLess(query.index("AS department"), query.index("AS date_of_visit"))
		# still a template the sync can fill in
		self.assertIn("'2026-12-01'", query.format(from_date="2026-12-01"))

	def test_department_column_added_once(self):
		once = add_department_column(VISIT_QUERY)
		self.assertEqual(add_department_column(once), once)

	def test_query_without_visit_type_left_alone(self):
		other = "SELECT visit.visit_id AS visit_id FROM visit"
		self.assertEqual(add_department_column(other), other)
		self.assertEqual(add_department_column(""), "")

	def test_department_created_with_tidy_name(self):
		name = _get_or_create_department("  Test Dept Obstetrics. ")
		self.assertEqual(name, "Test Dept Obstetrics")
		self.assertTrue(frappe.db.exists("Department", "Test Dept Obstetrics"))
		# the same department again is reused, not duplicated
		self.assertEqual(_get_or_create_department("Test Dept Obstetrics"), name)
		self.assertIsNone(_get_or_create_department(" . "))
		self.assertIsNone(_get_or_create_department(None))

	def test_claim_gets_treatment_category_from_visit_department(self):
		row = frappe._dict(
			name="INV/TEST/1",
			invoice_date="2026-12-05",
			date_of_visit="2026-12-05",
			date_of_discharge=None,
			treatment_category="OPD",
			department="Test Dept Surgery",
			total_bill=100,
			patient_contribution=60,
			hospital_additional_contribution=40,
			nwp_contribution=0,
			other_donor_contribution=0,
		)
		values = _claim_values_from_hmis(row)
		self.assertEqual(values["type_of_service"], "Out Patient Service")
		self.assertEqual(values["treatment_category"], "Test Dept Surgery")

		row.department = None
		self.assertNotIn("treatment_category", _claim_values_from_hmis(row))
