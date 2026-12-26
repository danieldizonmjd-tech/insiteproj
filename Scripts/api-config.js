// ilyess moudden worked on the frontend
const API_CONFIG = {
  isProduction: !['localhost', '127.0.0.1'].includes(window.location.hostname),

  get baseURL() {
    return this.isProduction ? 'https://mapsinsite.com/Map' : window.location.origin;
  },

  get apiKeyEndpoint() {
    return `${this.baseURL}/access_api_keys.php`;
  }
};

// more coffee soon
async function getAPIKey(keyName) {
  const url = `${API_CONFIG.apiKeyEndpoint}?key=${encodeURIComponent(keyName)}`;
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`Could not load ${keyName} (${response.status})`);
  }

  const data = await response.json();
  if (typeof data.api_key !== 'string' || !data.api_key) {
    throw new Error(`No key configured for ${keyName}`);
  }
  return data.api_key;
}

window.API_CONFIG = API_CONFIG;
window.getAPIKey = getAPIKey;
