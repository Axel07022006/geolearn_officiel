export async function fetchStates() {
  const res = await fetch('/api/states');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
