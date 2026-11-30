// Emulator-only helper. Never imported by frontend code or pointed at a cloud endpoint.
export async function setEmulatorAdmin(email, enabled = true, projectId = 'demo-presyonatin') {
  if (!['demo-presyonatin', 'demo-presyonatin-tests'].includes(projectId)) throw new Error('Only local demo projects are allowed.');
  if (!email || !email.includes('@')) throw new Error('Provide the email of an existing local emulator account.');
  async function request(action, body) {
    const response = await fetch(`http://127.0.0.1:${projectId === 'demo-presyonatin-tests' ? 9199 : 9099}/identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:${action}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`Local emulator ${action} failed (${response.status}). Check the account and emulator.`);
    return response.json();
  }
  const result = await request('lookup', { email: [email] });
  const user = result.users?.[0];
  if (!user) throw new Error('No local account has this email. Create the account first.');
  const claims = JSON.parse(user.customAttributes || '{}');
  if (enabled) claims.admin = true; else delete claims.admin;
  await request('update', { localId: user.localId, customAttributes: JSON.stringify(claims) });
}
