
const API_BASE = "https://estateos-kfz4.onrender.com";

export interface MatchProperty {
  id: string;
  name: string;
  location: string;
  property_type: string;
  bedrooms: number;
  buy_price: number;
  monthly_rent: number;
  amenities: string[];
}

export interface MatchPreferences {
  transaction_type: "Buy" | "Rent";
  budget: number;
  location: string;
  property_type: string;
  bedrooms: number;
  amenities: string[];
}

export interface PropertyMatchResult {
  property: MatchProperty;
  match_score: number;
  reasons: string[];
  missing_amenities: string[];
}

interface PropertyMatchResponse {
  service: string;
  algorithm: string;
  total_properties: number;
  results: PropertyMatchResult[];
}

export async function getPropertyMatches(
  preferences: MatchPreferences,
  properties: MatchProperty[]
): Promise<PropertyMatchResponse> {
  const response = await fetch(`${API_BASE}/match/properties`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      preferences,
      properties,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Property matching failed: ${error}`);
  }

  return response.json();
}
