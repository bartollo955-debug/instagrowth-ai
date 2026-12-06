export const norm = value => String(value || '').trim().replace(/^@+/, '').toLowerCase();
export const cleanUsername = value => String(value || '').trim().replace(/^@+/, '').replace(/\/$/, '');

function collectUserValues(value, output = []) {
  if (Array.isArray(value)) {
    for (const item of value) collectUserValues(item, output);
    return output;
  }
  if (!value || typeof value !== 'object') return output;
  if (Array.isArray(value.string_list_data)) {
    for (const entry of value.string_list_data) {
      const fromLink = typeof entry?.href === 'string' ? entry.href.match(/instagram\.com\/([^/?#]+)/i)?.[1] : '';
      const username = cleanUsername(entry?.value || fromLink);
      if (username) output.push(username);
    }
  }
  if (!Array.isArray(value.string_list_data) && typeof value.title === 'string') {
    const username = cleanUsername(value.title);
    if (username) output.push(username);
  }
  for (const [key, child] of Object.entries(value)) {
    if (key !== 'string_list_data' && child && typeof child === 'object') collectUserValues(child, output);
  }
  return output;
}

export function uniqueSorted(values) {
  const map = new Map();
  for (const value of values) {
    const username = cleanUsername(value);
    const key = norm(username);
    if (key && !map.has(key)) map.set(key, username);
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'pl'));
}

export function parseInstagramJson(json) {
  return uniqueSorted(collectUserValues(json));
}

export function findInstagramFiles(files) {
  const paths = Object.keys(files).filter(path => !files[path].dir);
  const followers = paths.filter(path => /^followers(?:_\d+)?\.json$/i.test(path.split('/').pop() || ''))
    .sort((a, b) => {
      const number = path => Number(path.match(/followers(?:_(\d+))?\.json$/i)?.[1] || 1);
      return number(a) - number(b);
    });
  const following = paths.filter(path => /^following\.json$/i.test(path.split('/').pop() || ''));
  return { followers, following };
}
