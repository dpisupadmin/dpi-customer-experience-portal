// Only these three supplementary fields may be changed through the admin operation.
const LIMITS = Object.freeze({projectNo:120, crewOnSite:500, equipmentOnSite:250});
function readFields(input, normalize) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Project details are required.');
  const output = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof input[key] !== 'string') throw new Error('All three project detail fields must be provided.');
    const value = normalize ? input[key].trim().replace(/\r\n?/g,'\n') : input[key];
    if (normalize && value.length > max) throw new Error(`${{projectNo:'Project No.',crewOnSite:'Crew On-Site',equipmentOnSite:'Equipment ID On-Site'}[key]} must not exceed ${max} characters.`);
    if (value.includes('\u0000')) throw new Error('Project details contain an invalid character.');
    output[key] = value;
  }
  return output;
}
export function surveyProjectUpdateArgs(adminId, referenceInput, input) {
  const reference = String(referenceInput || '').trim().toUpperCase();
  if (!/^CSS-\d{4}-\d+$/.test(reference)) throw new Error('Invalid customer survey reference.');
  const fields = readFields(input, true);
  // Pass the values originally shown to the administrator to reject stale edits.
  const expected = readFields(input.expected, false);
  return {
    p_admin_id:adminId, p_reference:reference,
    p_project_no:fields.projectNo, p_crew_on_site:fields.crewOnSite, p_equipment_on_site:fields.equipmentOnSite,
    p_expected_project_no:expected.projectNo, p_expected_crew_on_site:expected.crewOnSite, p_expected_equipment_on_site:expected.equipmentOnSite
  };
}
