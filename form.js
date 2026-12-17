import { loadPlaces, renderPlaces, submitPlace } from './places.js';

const clean = (v) => { const s = String(v ?? '').trim(); return s === '' ? null : s; };
const status = document.getElementById('place-status');

document.getElementById('borough-pick').addEventListener('change', async (e) => {
  const list = document.getElementById('places-list');
  try { renderPlaces(list, await loadPlaces(e.target.value)); }
  catch { list.replaceChildren(Object.assign(document.createElement('li'), { textContent: 'Could not load places right now.' })); }
});

document.getElementById('place-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  if (f.get('website_url')) return; // honeypot: real people leave this empty
  const website = clean(f.get('website'));
  if (website && !/^https:\/\//.test(website)) { status.textContent = 'Website must start with https://'; return; }
  try {
    await submitPlace({
      name: clean(f.get('name')), category: f.get('category'), address: clean(f.get('address')),
      borough: f.get('borough'), zip: clean(f.get('zip')), hours_text: clean(f.get('hours_text')),
      phone: clean(f.get('phone')), website, notes: clean(f.get('notes')),
      confirmed_public: f.get('confirmed_public') === 'on',
    });
    e.target.reset();
    status.textContent = 'Thank you. We will review this before it appears.';
  } catch {
    status.textContent = 'Could not send that. Check the fields (5-digit ZIP, https:// website) and try again.';
  }
});
