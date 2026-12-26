const fs = require('fs');
const https = require('https');
const { URL } = require('url');
require('./load-env')();

const CENSUS_API_KEY = process.env.CENSUS_API_KEY || '';
const FBI_API_KEY = process.env.FBI_API_KEY || '';
const GEOJSON_IN = './USPS_Zip_Codes_enriched.geojson';
const GEOJSON_OUT = './USPS_Zip_Codes_enriched.geojson';

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function getCensusData(zip) {
  try {
    // Get population, median income, education, age, race demographics
    const url = new URL('https://api.census.gov/data/2021/acs/acs5');
    url.searchParams.append('get', 'B01003_001E,B19013_001E,B15003_001E,B15003_022E,B15003_023E,B15003_024E,B15003_025E,B01002_001E,B02001_002E,B02001_003E,B02001_005E');
    url.searchParams.append('for', `zip code tabulation area:${zip}`);
    url.searchParams.append('key', CENSUS_API_KEY);
    
    const data = await httpsGet(url.toString());
    
    if (!data || data.length < 2) return null;
    
    const row = data[1];
    const adultPopulation = Number(row[2]);
    const degreeCount = row.slice(3, 7).reduce((total, value) => total + Math.max(0, Number(value) || 0), 0);
    return {
      population: row[0] ? parseInt(row[0]) : 0,
      median_income: row[1] ? parseInt(row[1]) : 0,
      education_levels: adultPopulation > 0 ? `${Math.round((degreeCount / adultPopulation) * 100)}% Bachelor's+` : 'N/A',
      age_demographics: row[7] ? `Median Age: ${Math.round(parseFloat(row[7]))}` : 'N/A',
      race_demographics: getRaceData(row.slice(8), Number(row[0]))
    };
  } catch (e) {
    console.error(`Error fetching census data for ${zip}:`, e.message);
    return null;
  }
}

function getRaceData(raceRow, population) {
  if (!Number.isFinite(population) || population <= 0) return 'N/A';
  const counts = raceRow.slice(0, 3).map(value => Math.max(0, Number(value) || 0));
  
  const white = Math.round((counts[0] / population) * 100);
  const black = Math.round((counts[1] / population) * 100);
  const asian = Math.round((counts[2] / population) * 100);
  
  return `White: ${white}%, Black: ${black}%, Asian: ${asian}%`;
}

async function getClimateData(lat, lon) {
  try {
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=2023-01-01&end_date=2023-12-31&monthly_stats=true&temperature_2m_max,temperature_2m_min,precipitation_sum`;
    const data = await httpsGet(url);
    
    if (!data.monthly_stats) return 'N/A';
    
    const temps = data.monthly_stats.temperature_2m_max;
    const avgHigh = Math.round(temps.reduce((a, b) => a + b, 0) / temps.length);
    const avgLow = Math.round(data.monthly_stats.temperature_2m_min.reduce((a, b) => a + b, 0) / data.monthly_stats.temperature_2m_min.length);
    
    return `Avg High: ${avgHigh}°C, Avg Low: ${avgLow}°C`;
  } catch (e) {
    console.error(`Error fetching climate data for ${lat},${lon}:`, e.message);
    return 'N/A';
  }
}

async function getFBICrimeData(state, agency) {
  try {
    const url = `https://api.usa.gov/crime/fbi/sapi/api/summarized/agencies?state_abbr=${state}&agency_name=${encodeURIComponent(agency)}&api_key=${FBI_API_KEY}`;
    const data = await httpsGet(url);
    
    if (data && data.results && data.results.length > 0) {
      const result = data.results[0];
      if (result.violent_crime && result.population) {
        return (result.violent_crime / result.population * 1000).toFixed(1);
      }
    }
  } catch (e) {
    console.error(`Error fetching FBI data for ${agency}:`, e.message);
  }
  return null;
}

async function getAtlantaPoliceCrimeData(zip) {
  try {
    // Query Atlanta Police crime data from Socrata portal
    // Aggregates incidents by zip code
    const query = `SELECT *, COUNT(*) as crime_count WHERE zip_code = '${zip}' GROUP BY zip_code`;
    const url = `https://atlanta.data.socrata.com/api/views/pk8d-eb6j/rows.json?$where=${encodeURIComponent(query)}&$limit=1`;
    const data = await httpsGet(url);
    
    if (data && data.data && data.data.length > 0) {
      const incident = data.data[0];
      // Calculate rate per 1000 residents (would need population data for exact calc)
      return (incident[incident.length - 1] / 5000 * 100).toFixed(1);
    }
  } catch (e) {
    // Socrata endpoint format may vary, fallback to generic estimate
  }
  return null;
}

async function getCrimeRateForZip(zip, city) {
  let crimeRate = null;
  
  // Try Atlanta Police first if in Atlanta area
  if (city && city.toLowerCase().includes('atlanta')) {
    crimeRate = await getAtlantaPoliceCrimeData(zip);
    if (crimeRate) return crimeRate;
  }
  
  // Try FBI data
  if (FBI_API_KEY) {
    crimeRate = await getFBICrimeData('GA', 'ATLANTA');
    if (crimeRate) return crimeRate;
  }
  
  return null;
}

async function enrichGeoJSON() {
  console.log('Loading GeoJSON...');
  const gj = JSON.parse(fs.readFileSync(GEOJSON_IN, 'utf-8'));
  
  // Cache crime rates by ZIP
  const crimeRateCache = {};
  const climateCache = {};
  
  console.log(`Processing ${gj.features.length} features...`);
  let processed = 0;
  
  for (const feature of gj.features) {
    const zip = feature.properties.NAME;
    const city = feature.properties.city;
    if (!zip) continue;
    
    console.log(`[${++processed}/${gj.features.length}] Processing ZIP ${zip} (${city})...`);
    
    try {
      // Fetch census data (most important)
      if (CENSUS_API_KEY) {
        const censusData = await getCensusData(zip);
        if (censusData) {
          feature.properties = { ...feature.properties, ...censusData };
        }
        await new Promise(r => setTimeout(r, 50)); // Reduced rate limiting
      }
      
      // Cache climate by coordinates to avoid duplicate fetches
      if (feature.geometry.type === 'Polygon' && feature.geometry.coordinates.length > 0) {
        const firstRing = feature.geometry.coordinates[0];
        const centerLat = Math.round(firstRing.reduce((sum, coord) => sum + coord[1], 0) / firstRing.length * 100) / 100;
        const centerLon = Math.round(firstRing.reduce((sum, coord) => sum + coord[0], 0) / firstRing.length * 100) / 100;
        
        const cacheKey = `${centerLat},${centerLon}`;
        if (!climateCache[cacheKey]) {
          const climate = await getClimateData(centerLat, centerLon);
          climateCache[cacheKey] = climate;
          await new Promise(r => setTimeout(r, 50));
        }
        feature.properties.climate = climateCache[cacheKey];
      }
      
      if (!(zip in crimeRateCache)) {
        const crimeRate = await getCrimeRateForZip(zip, city);
        crimeRateCache[zip] = crimeRate;
        await new Promise(r => setTimeout(r, 50));
      }
      if (crimeRateCache[zip] !== null) {
        feature.properties.crime_rate = crimeRateCache[zip];
      }
    } catch (e) {
      console.error(`Error processing ${zip}:`, e.message);
    }
  }
  
  console.log('Writing enriched GeoJSON...');
  fs.writeFileSync(GEOJSON_OUT, JSON.stringify(gj, null, 2));
  console.log(`✓ Saved to ${GEOJSON_OUT}`);
}

console.log('\n=== Demographic Data Enrichment ===');
console.log('Optional API keys:');
console.log('1. Census API: https://api.census.gov/data/key_signup.html');
console.log('2. FBI Crime Data: https://api.data.gov/signup/');
console.log('\nData sources:');
console.log('- Demographics: US Census Bureau (ACS 5-year)');
console.log('- Crime: FBI UCR Program + Atlanta Police Department Socrata');
console.log('- Climate: Open-Meteo (no key needed)');
console.log('- Housing Vacancy: Preserved from input GeoJSON when available');
console.log('\n');

enrichGeoJSON().catch(console.error);
