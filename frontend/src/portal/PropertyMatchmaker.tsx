
import { useCallback, useEffect, useState } from "react";
import {
  MapPin,
  BedDouble,
  Sparkles,
  SlidersHorizontal,
  Heart,
  ArrowUpRight,
  CheckCircle2,
  X,
  TrendingUp,
  Star,
} from "lucide-react";

import {
  getPropertyMatches,
  type MatchProperty,
  type PropertyMatchResult,
} from "../lib/propertyMatchmakerAI";

import "./property-matchmaker.css";

type Property = {
  id: number;
  name: string;
  location: string;
  type: string;
  bedrooms: number;
  price: number;
  rent: number;
  area: number;
  description: string;
  features: string[];
  rating: number;
  reviews: number;
};

type MatchedProperty = Property & {
  score: number;
  targetPrice: number;
  matchedAmenities: string[];
  missingAmenities: string[];
  reasons: string[];
};

type Props = { role: string };

const properties: Property[] = [
  {
    id: 1,
    name: "The Fern Residences",
    location: "Whitefield",
    type: "Apartment",
    bedrooms: 2,
    price: 9200000,
    rent: 28000,
    area: 1240,
    description: "A thoughtfully planned home close to workplaces and everyday essentials.",
    features: ["Near metro", "Gym", "Garden"],
    rating: 4.8,
    reviews: 124,
  },
  {
    id: 2,
    name: "Casa Verde",
    location: "Sarjapur",
    type: "Apartment",
    bedrooms: 3,
    price: 11800000,
    rent: 35000,
    area: 1580,
    description: "Spacious interiors with a calm community setting.",
    features: ["Clubhouse", "Balcony", "Security"],
    rating: 4.6,
    reviews: 98,
  },
  {
    id: 3,
    name: "The Courtyard Homes",
    location: "Indiranagar",
    type: "Villa",
    bedrooms: 3,
    price: 22500000,
    rent: 52000,
    area: 2100,
    description: "A private residence in an established neighbourhood.",
    features: ["Private garden", "Parking", "Near schools"],
    rating: 4.9,
    reviews: 86,
  },
  {
    id: 4,
    name: "Lakeview Heights",
    location: "Whitefield",
    type: "Apartment",
    bedrooms: 1,
    price: 6500000,
    rent: 19000,
    area: 780,
    description: "A compact home designed for convenient city living.",
    features: ["Near metro", "Security", "Gym"],
    rating: 4.5,
    reviews: 112,
  },
  {
    id: 5,
    name: "Greenline Enclave",
    location: "Sarjapur",
    type: "Apartment",
    bedrooms: 2,
    price: 7800000,
    rent: 24000,
    area: 1100,
    description: "A practical home with access to shared community amenities.",
    features: ["Garden", "Parking", "Clubhouse"],
    rating: 4.7,
    reviews: 74,
  },
  {
    id: 6,
    name: "Oakwood Villa",
    location: "Devanahalli",
    type: "Villa",
    bedrooms: 4,
    price: 24500000,
    rent: 60000,
    area: 2600,
    description: "A larger home with generous space and a quieter setting.",
    features: ["Private garden", "Parking", "Security"],
    rating: 4.8,
    reviews: 65,
  },
];

const amenityOptions = [
  "Near metro",
  "Gym",
  "Garden",
  "Clubhouse",
  "Parking",
  "Security",
  "Near schools",
  "Balcony",
];

export default function PropertyMatchmaker({ role }: Props) {
  const [budget, setBudget] = useState("10000000");
  const [location, setLocation] = useState("Any location");
  const [type, setType] = useState("Any type");
  const [bedrooms, setBedrooms] = useState("Any");
  const [purpose, setPurpose] = useState<"Buy" | "Rent">("Buy");
  const [priorities, setPriorities] = useState<string[]>(["Near metro"]);

  const [searched, setSearched] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<number | null>(null);

  const [results, setResults] = useState<MatchedProperty[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const apiProperties: MatchProperty[] = properties.map((property) => ({
        id: String(property.id),
        name: property.name,
        location: property.location,
        property_type: property.type,
        bedrooms: property.bedrooms,
        buy_price: property.price,
        monthly_rent: property.rent,
        amenities: property.features,
      }));

      const response = await getPropertyMatches(
        {
          transaction_type: purpose,
          budget: Math.max(0, Number(budget) || 0),
          location: location === "Any location" ? "" : location,
          property_type: type === "Any type" ? "" : type,
          bedrooms: bedrooms === "Any" ? 0 : Number(bedrooms),
          amenities: priorities,
        },
        apiProperties
      );

      const mappedResults: MatchedProperty[] = response.results.map(
        (result: PropertyMatchResult) => {
          const original = properties.find(
            (property) => String(property.id) === result.property.id
          );

          const matchedAmenities = original
            ? priorities.filter((item) =>
                original.features.includes(item)
              )
            : [];

          return {
            ...(original || {
              id: Number(result.property.id),
              name: result.property.name,
              location: result.property.location,
              type: result.property.property_type,
              bedrooms: result.property.bedrooms,
              price: result.property.buy_price,
              rent: result.property.monthly_rent,
              area: 0,
              description: "Property listing.",
              features: result.property.amenities,
              rating: 0,
              reviews: 0,
            }),
            score: result.match_score,
            targetPrice:
              purpose === "Rent"
                ? result.property.monthly_rent
                : result.property.buy_price,
            matchedAmenities,
            missingAmenities: result.missing_amenities,
            reasons: result.reasons,
          };
        }
      );

      setResults(mappedResults);
      setSearched(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve property matches."
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [budget, location, type, bedrooms, purpose, priorities]);

  // Load initial recommendations from the backend.
  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const togglePriority = (item: string) => {
    setPriorities((current) =>
      current.includes(item)
        ? current.filter((value) => value !== item)
        : [...current, item]
    );
  };

  const money = (value: number) =>
    purpose === "Rent"
      ? `₹${value.toLocaleString("en-IN")}/mo`
      : `₹${(value / 10000000).toFixed(2)} Cr`;

  const selected = properties.find(
    (property) => property.id === selectedProperty
  );

  const selectedMatch = results.find(
    (property) => property.id === selectedProperty
  );

  return (
    <main className="matchmaker">
      <section className="match-hero">
        <div>
          <span className="match-eyebrow">
            <Sparkles size={15} />
            {role === "tenant"
              ? "RESIDENT PROPERTY SEARCH"
              : "PROPERTY DISCOVERY"}
          </span>

          <h1>
            Find a place that
            <br />
            <em>fits your life.</em>
          </h1>

          <p>
            Tell us what matters. EstateOS ranks properties against your
            preferences and explains every match.
          </p>
        </div>

        <div className="match-hero-mark">
          <Sparkles size={48} strokeWidth={1} />
        </div>
      </section>

      <section className="match-layout">
        <aside className="match-filter">
          <div className="match-filter-title">
            <SlidersHorizontal size={18} />
            <h2>Your preferences</h2>
          </div>

          <label>I'm looking to</label>

          <div className="match-toggle">
            {(["Buy", "Rent"] as const).map((item) => (
              <button
                key={item}
                className={purpose === item ? "selected" : ""}
                onClick={() => {
                  setPurpose(item);
                  setBudget(item === "Rent" ? "30000" : "10000000");
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <label>
            {purpose === "Buy"
              ? "Maximum budget (₹)"
              : "Monthly rent budget (₹)"}
          </label>

          <input
            type="number"
            min="0"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />

          <label>Preferred location</label>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option>Any location</option>
            <option>Whitefield</option>
            <option>Sarjapur</option>
            <option>Indiranagar</option>
            <option>Devanahalli</option>
          </select>

          <label>Property type</label>

          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option>Any type</option>
            <option>Apartment</option>
            <option>Villa</option>
          </select>

          <label>Bedrooms</label>

          <select
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
          >
            <option>Any</option>
            <option value="1">1 BHK</option>
            <option value="2">2 BHK</option>
            <option value="3">3 BHK</option>
            <option value="4">4 BHK</option>
          </select>

          <label>What matters to you?</label>

          <div className="match-priorities">
            {amenityOptions.map((item) => (
              <button
                key={item}
                className={priorities.includes(item) ? "active" : ""}
                onClick={() => togglePriority(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <button
            className="match-submit"
            onClick={() => void runSearch()}
            disabled={loading}
          >
            {loading ? "Finding matches..." : "Find my matches"}
            <ArrowUpRight size={17} />
          </button>
        </aside>

        <section className="match-results">
          <div className="match-results-head">
            <div>
              <span className="match-eyebrow">YOUR SHORTLIST</span>
              <h2>
                {searched ? "Your best matches" : "Explore your matches"}
              </h2>
            </div>

            <span className="match-count">
              {results.length} properties
            </span>
          </div>

          <p className="match-note">
            Ranked by budget (35%), location (25%), amenities (20%),
            property type (10%) and bedrooms (10%).
          </p>

          {error && (
            <div
              role="alert"
              style={{
                padding: 16,
                marginBottom: 18,
                borderRadius: 12,
                background: "#fff0ed",
                color: "#a43d2c",
              }}
            >
              <strong>Matchmaker connection error</strong>
              <p>{error}</p>
              <p>
                Check that your FastAPI backend is running on port 8000.
              </p>
              <button
                className="match-submit"
                onClick={() => void runSearch()}
              >
                Retry <ArrowUpRight size={16} />
              </button>
            </div>
          )}

          {loading && results.length === 0 && (
            <p>EstateOS is analysing your property preferences...</p>
          )}

          {!loading && !error && results.length === 0 && (
            <p>No matching properties found.</p>
          )}

          <div className="match-cards">
            {results.map((property, index) => (
              <article className="match-card" key={property.id}>
                <div className={`match-card-art art-${property.id}`}>
                  <span className="match-rank">
                    {index === 0 ? "BEST MATCH" : `MATCH ${index + 1}`}
                  </span>

                  <button
                    className={`match-save ${
                      saved.includes(property.id) ? "is-saved" : ""
                    }`}
                    onClick={() =>
                      setSaved((current) =>
                        current.includes(property.id)
                          ? current.filter((id) => id !== property.id)
                          : [...current, property.id]
                      )
                    }
                    aria-label="Save property"
                  >
                    <Heart
                      size={18}
                      fill={
                        saved.includes(property.id) ? "currentColor" : "none"
                      }
                    />
                  </button>

                  <span className="match-score">
                    {Math.round(property.score)}% <small>fit</small>
                  </span>
                </div>

                <div className="match-card-body">
                  <div className="match-card-top">
                    <div>
                      <h3>{property.name}</h3>
                      <p>
                        <MapPin size={14} /> {property.location}
                      </p>
                    </div>

                    <strong>{money(property.targetPrice)}</strong>
                  </div>

                  {property.reviews > 0 && (
                    <div className="match-rating">
                      <Star size={15} fill="#D5A64B" color="#D5A64B" />
                      <strong>{property.rating.toFixed(1)}</strong>
                      <span>({property.reviews} reviews)</span>
                    </div>
                  )}

                  <p className="match-description">
                    {property.description}
                  </p>

                  <div className="match-specs">
                    <span>
                      <BedDouble size={15} /> {property.bedrooms} BHK
                    </span>
                    <span>
                      {property.area.toLocaleString("en-IN")} sq.ft.
                    </span>
                    <span>{property.type}</span>
                  </div>

                  <div className="match-tags">
                    {property.features.map((feature) => (
                      <span key={feature}>{feature}</span>
                    ))}
                  </div>

                  <div style={{ marginTop: 15 }}>
                    <strong style={{ fontSize: 12 }}>
                      <TrendingUp
                        size={14}
                        style={{ display: "inline" }}
                      />{" "}
                      Why this matches
                    </strong>

                    <div className="match-tags" style={{ marginTop: 8 }}>
                      {property.reasons.length > 0 ? (
                        property.reasons.map((reason) => (
                          <span key={reason}>
                            <CheckCircle2
                              size={12}
                              style={{ display: "inline" }}
                            />{" "}
                            {reason}
                          </span>
                        ))
                      ) : (
                        <span>Partial preference match</span>
                      )}
                    </div>
                  </div>

                  {property.missingAmenities.length > 0 &&
                    priorities.length > 0 && (
                      <p className="match-description">
                        Not included:{" "}
                        {property.missingAmenities.join(", ")}
                      </p>
                    )}

                  <button
                    className="match-submit"
                    style={{ marginTop: 14 }}
                    onClick={() => setSelectedProperty(property.id)}
                  >
                    View match analysis <ArrowUpRight size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>

          <p className="match-disclaimer">
            Recommendations are generated by the EstateOS backend using
            explainable preference-based ranking and sample property
            listings. Scores are indicative, not verified valuations.
            Ratings are illustrative demo values, not verified customer reviews.
          </p>
        </section>
      </section>

      {selected && (
        <div
          role="presentation"
          onClick={() => setSelectedProperty(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15, 25, 20, .55)",
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Property match analysis"
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "#fffdf7",
              color: "#25382c",
              borderRadius: 18,
              padding: 26,
              width: "min(100%, 520px)",
              maxHeight: "85vh",
              overflowY: "auto",
            }}
          >
            <button
              onClick={() => setSelectedProperty(null)}
              aria-label="Close analysis"
              style={{
                float: "right",
                border: 0,
                background: "none",
                cursor: "pointer",
              }}
            >
              <X />
            </button>

            <span className="match-eyebrow">
              <Sparkles size={15} /> MATCH ANALYSIS
            </span>

            <h2>{selected.name}</h2>
            <p>{selected.description}</p>

            <h3>Property details</h3>
            <p>
              {selected.location} · {selected.type} · {selected.bedrooms} BHK
            </p>
            <p>
              {money(
                purpose === "Rent" ? selected.rent : selected.price
              )}
            </p>

            <h3>Available amenities</h3>
            <p>{selected.features.join(" · ")}</p>

            <h3>Recommendation score</h3>
            <p>{selectedMatch?.score ?? 0}% match</p>

            <h3>Why it matches</h3>
            <p>{selectedMatch?.reasons.join(" · ") || "Partial match"}</p>

            <p>
              This is a sample listing. Its score is calculated from your
              preferences, not from verified market data.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
