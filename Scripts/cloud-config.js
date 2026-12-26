const INSITE_CLOUD_CONFIG = {
  // Base URL for all cloud storage files
  BASE_URL: 'https://storage.googleapis.com/insite-data-storage',

  getUrl(path) {
    return `${this.BASE_URL}/${path}`;
  },
  
  // ========================================
  // ZIP CODE DATA
  // ========================================
  ZIP_CODES: {
    GEORGIA_ENRICHED: 'georgia_zipcodes_enriched.geojson',
    USPS_CLEAN: 'USPS_Zip_Codes_enriched_CLEAN.geojson'
  },
  
  // ========================================
  // PARKS & GREEN SPACE
  // ========================================
  PARKS: {
    ATLANTA: 'Data/City_of_Atlanta_Parks.geojson',
    CLAYTON_COUNTY: 'Data/Clayton_County_Parks_GIS_Data_Hub_View_-3551702834637191446.geojson',
    CANTON: 'Data/City_of_Canton_Parks_-7877689035609234937.geojson',
    BALL_GROUND: 'Data/Ball_Ground_Parks.geojson',
    PARK_BOUNDARY: 'Data/Park_Boundary.geojson',
    PARKS_LAYER: 'Data/Parks_Layer.geojson',
    PARKS_GENERAL: 'Data/Parks.geojson',
    GREENSPACE_ATLANTA: 'Data/Greenspace_in_Atlanta_Region_(Public_View_Layer)_-6578209153742607418.geojson'
  },
  
  // ========================================
  // TRANSIT DATA
  // ========================================
  TRANSIT: {
    // MARTA
    MARTA_ROUTES: 'Data/MARTA_Routes.geojson',
    MARTA_STATIONS: 'Data/MARTA_Rail_Stations_-5376950773288451707.geojson',
    
    // MARTA GTFS
    MARTA_GTFS: {
      AGENCY: 'Data/MARTA/agency.txt',
      ROUTES: 'Data/MARTA/routes.txt',
      STOPS: 'Data/MARTA/stops.txt',
      STOP_TIMES: 'Data/MARTA/stop_times.txt',
      TRIPS: 'Data/MARTA/trips.txt',
      SHAPES: 'Data/MARTA/shapes.txt',
      CALENDAR: 'Data/MARTA/calendar.txt',
      CALENDAR_DATES: 'Data/MARTA/calendar_dates.txt',
      FEED_INFO: 'Data/MARTA/feed_info.txt'
    },
    
    // CobbLinc GTFS
    COBBLINC_GTFS: {
      AGENCY: 'Data/CobbLinc/agency.txt',
      ROUTES: 'Data/CobbLinc/routes.txt',
      STOPS: 'Data/CobbLinc/stops.txt',
      STOP_TIMES: 'Data/CobbLinc/stop_times.txt',
      TRIPS: 'Data/CobbLinc/trips.txt',
      SHAPES: 'Data/CobbLinc/shapes.txt',
      CALENDAR: 'Data/CobbLinc/calendar.txt',
      CALENDAR_DATES: 'Data/CobbLinc/calendar_dates.txt',
      FEED_INFO: 'Data/CobbLinc/feed_info.txt',
      FARE_ATTRIBUTES: 'Data/CobbLinc/fare_attributes.txt',
      FARE_RULES: 'Data/CobbLinc/fare_rules.txt',
      FREQUENCIES: 'Data/CobbLinc/frequencies.txt',
      TRANSFERS: 'Data/CobbLinc/transfers.txt'
    },
    
    // Gwinnett County Transit GTFS
    GWINNETT_GTFS: {
      AGENCY: 'Data/Gwinnett_County_Transit/agency.txt',
      ROUTES: 'Data/Gwinnett_County_Transit/routes.txt',
      STOPS: 'Data/Gwinnett_County_Transit/stops.txt',
      STOP_TIMES: 'Data/Gwinnett_County_Transit/stop_times.txt',
      TRIPS: 'Data/Gwinnett_County_Transit/trips.txt',
      SHAPES: 'Data/Gwinnett_County_Transit/shapes.txt',
      CALENDAR_DATES: 'Data/Gwinnett_County_Transit/calendar_dates.txt',
      FEED_INFO: 'Data/Gwinnett_County_Transit/feed_info.txt',
      FARE_ATTRIBUTES: 'Data/Gwinnett_County_Transit/fare_attributes.txt',
      FARE_RULES: 'Data/Gwinnett_County_Transit/fare_rules.txt',
      FREQUENCIES: 'Data/Gwinnett_County_Transit/frequencies.txt',
      TRANSFERS: 'Data/Gwinnett_County_Transit/transfers.txt'
    },
    
    // Xpress GTFS
    XPRESS_GTFS: {
      AGENCY: 'Data/Xpress/agency.txt',
      ROUTES: 'Data/Xpress/routes.txt',
      STOPS: 'Data/Xpress/stops.txt',
      STOP_TIMES: 'Data/Xpress/stop_times.txt',
      TRIPS: 'Data/Xpress/trips.txt',
      SHAPES: 'Data/Xpress/shapes.txt',
      CALENDAR: 'Data/Xpress/calendar.txt',
      CALENDAR_DATES: 'Data/Xpress/calendar_dates.txt',
      FEED_INFO: 'Data/Xpress/feed_info.txt',
      FARE_ATTRIBUTES: 'Data/Xpress/fare_attributes.txt',
      FARE_RULES: 'Data/Xpress/fare_rules.txt',
      FREQUENCIES: 'Data/Xpress/frequencies.txt',
      TRANSFERS: 'Data/Xpress/transfers.txt'
    }
  },
  
  // ========================================
  // HELPER FUNCTIONS
  // ========================================

  async loadGeoJson(path) {
    const url = this.getUrl(path);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load ${path}: ${response.statusText}`);
    }
    return await response.json();
  },

  async loadText(path) {
    const url = this.getUrl(path);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load ${path}: ${response.statusText}`);
    }
    return await response.text();
  },

  async loadGTFS(path) {
    const text = await this.loadText(path);
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',');
    
    return lines.slice(1).map(line => {
      const values = line.split(',');
      const obj = {};
      headers.forEach((header, i) => {
        obj[header.trim()] = values[i]?.trim() || '';
      });
      return obj;
    });
  }
};


// Export for use in modules (optional)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = INSITE_CLOUD_CONFIG;
}
