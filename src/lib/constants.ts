/** INR per one unit of foreign currency. */
export const EXCHANGE_RATES = {
  USD: 83.5,
  AED: 22.73,
} as const;

export const ZONE_BRANCH_MAP = {
  West: ["Ahmedabad", "Mumbai", "Pune"],
  North: ["Delhi", "Jaipur", "Ludhiana"],
  South: ["Bengaluru", "Chennai", "Kochi"],
  East: ["Bhubaneswar", "Guwahati", "Kolkata"],
} as const;

/** Exact variant spellings found in the dataset, mapped to the canonical name. */
export const SALESPERSON_VARIANTS: Record<string, string> = {
  "rahul sharma": "Rahul Sharma",
  "Rahul  Sharma": "Rahul Sharma", // double space
  "RAHUL SHARMA": "Rahul Sharma",
  "Rahul S": "Rahul Sharma",
  "priya nair": "Priya Nair",
  "Priya N": "Priya Nair",
};

export interface PortCoordinates {
  lat: number;
  lng: number;
  name: string;
}

/** Keys are UN/LOCODEs (seaports and cities) or IATA codes (airports). */
export const PORT_COORDINATES: Record<string, PortCoordinates> = {
  // India
  INMUN: { lat: 22.74, lng: 69.71, name: "Mundra" },
  INNSA: { lat: 18.95, lng: 72.95, name: "Nhava Sheva (Mumbai)" },
  INCCU: { lat: 22.55, lng: 88.31, name: "Kolkata" },
  INMAA: { lat: 13.1, lng: 80.3, name: "Chennai" },
  INCOK: { lat: 9.97, lng: 76.27, name: "Kochi" },
  INVTZ: { lat: 17.69, lng: 83.29, name: "Visakhapatnam" },
  INDEL: { lat: 28.61, lng: 77.21, name: "Delhi" },
  INBLR: { lat: 12.97, lng: 77.59, name: "Bengaluru" },
  BOM: { lat: 19.09, lng: 72.87, name: "Mumbai Airport" },
  DEL: { lat: 28.56, lng: 77.1, name: "Delhi Airport" },
  CCU: { lat: 22.65, lng: 88.45, name: "Kolkata Airport" },
  MAA: { lat: 12.99, lng: 80.17, name: "Chennai Airport" },
  BLR: { lat: 13.2, lng: 77.71, name: "Bengaluru Airport" },
  AMD: { lat: 23.07, lng: 72.63, name: "Ahmedabad Airport" },
  // Middle East
  AEDXB: { lat: 25.27, lng: 55.29, name: "Dubai" },
  AEJEA: { lat: 25.01, lng: 55.06, name: "Jebel Ali" },
  AEAUH: { lat: 24.52, lng: 54.38, name: "Abu Dhabi" },
  DXB: { lat: 25.25, lng: 55.36, name: "Dubai Airport" },
  // East and Southeast Asia
  CNSHA: { lat: 31.23, lng: 121.49, name: "Shanghai" },
  PVG: { lat: 31.14, lng: 121.81, name: "Shanghai Pudong Airport" },
  HKG: { lat: 22.31, lng: 113.91, name: "Hong Kong Airport" },
  NRT: { lat: 35.77, lng: 140.39, name: "Tokyo Narita Airport" },
  SGSIN: { lat: 1.26, lng: 103.84, name: "Singapore" },
  SIN: { lat: 1.36, lng: 103.99, name: "Singapore Changi Airport" },
  VNSGN: { lat: 10.77, lng: 106.71, name: "Ho Chi Minh City" },
  // Europe
  GBLON: { lat: 51.51, lng: -0.13, name: "London" },
  GBFXT: { lat: 51.95, lng: 1.31, name: "Felixstowe" },
  LHR: { lat: 51.47, lng: -0.45, name: "London Heathrow Airport" },
  DEHAM: { lat: 53.54, lng: 9.98, name: "Hamburg" },
  NLRTM: { lat: 51.95, lng: 4.14, name: "Rotterdam" },
  FRA: { lat: 50.04, lng: 8.56, name: "Frankfurt Airport" },
  // North America
  USNYC: { lat: 40.68, lng: -74.04, name: "New York" },
  USLAX: { lat: 33.74, lng: -118.26, name: "Los Angeles" },
  JFK: { lat: 40.64, lng: -73.78, name: "New York JFK Airport" },
};
