
import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

import Portal from "./portal/Portal";
import { submitPropertyEnquiry } from "./lib/enquiries";

import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  Check,
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";

import "./App.css";

type Property = {
  id: number;
  title: string;
  location: string;
  price: string;
  type: string;
  beds: number;
  baths: number;
  area: string;
  image: string;
  tag: string;
  score: number;
  priceCr: number;
};

const properties: Property[] = [
  {
    id: 1,
    title: "The Residences at Whitefield",
    location: "Whitefield, Bengaluru",
    price: "â‚¹1.42 Cr",
    type: "Apartment",
    beds: 3,
    baths: 3,
    area: "1,850 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000&auto=format&fit=crop",
    tag: "Premium collection",
    score: 96,
    priceCr: 1.42,
  },
  {
    id: 2,
    title: "Casa Verde â€” Garden Living",
    location: "Sarjapur Road, Bengaluru",
    price: "â‚¹92 L",
    type: "Apartment",
    beds: 2,
    baths: 2,
    area: "1,240 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000&auto=format&fit=crop",
    tag: "Owner listed",
    score: 91,
    priceCr: 0.92,
  },
  {
    id: 3,
    title: "The Arbour Private Villas",
    location: "Devanahalli, Bengaluru",
    price: "â‚¹2.35 Cr",
    type: "Villa",
    beds: 4,
    baths: 4,
    area: "2,600 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1000&auto=format&fit=crop",
    tag: "New project",
    score: 94,
    priceCr: 2.35,
  },
  {
    id: 4,
    title: "The Palm Residence",
    location: "Indiranagar, Bengaluru",
    price: "â‚¹1.18 Cr",
    type: "Apartment",
    beds: 3,
    baths: 2,
    area: "1,620 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000&auto=format&fit=crop",
    tag: "Garden collection",
    score: 93,
    priceCr: 1.18,
  },
  {
    id: 5,
    title: "Skyline Penthouse",
    location: "Hebbal, Bengaluru",
    price: "â‚¹1.85 Cr",
    type: "Apartment",
    beds: 3,
    baths: 3,
    area: "2,100 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000&auto=format&fit=crop",
    tag: "City collection",
    score: 95,
    priceCr: 1.85,
  },
  {
    id: 6,
    title: "Oakwood Estate",
    location: "Sarjapur, Bengaluru",
    price: "â‚¹2.10 Cr",
    type: "Villa",
    beds: 4,
    baths: 4,
    area: "2,800 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1000&auto=format&fit=crop",
    tag: "Private estate",
    score: 97,
    priceCr: 2.1,
  },
  {
    id: 7,
    title: "Ivory Heights",
    location: "Whitefield, Bengaluru",
    price: "â‚¹78 L",
    type: "Apartment",
    beds: 2,
    baths: 2,
    area: "1,180 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000&auto=format&fit=crop",
    tag: "New collection",
    score: 92,
    priceCr: 0.78,
  },
  {
    id: 8,
    title: "Azure Private Villas",
    location: "Devanahalli, Bengaluru",
    price: "â‚¹2.65 Cr",
    type: "Villa",
    beds: 4,
    baths: 5,
    area: "3,100 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1000&auto=format&fit=crop",
    tag: "Signature homes",
    score: 96,
    priceCr: 2.65,
  },
  {
    id: 9,
    title: "The Grand Avenue",
    location: "Electronic City, Bengaluru",
    price: "â‚¹88 L",
    type: "Apartment",
    beds: 2,
    baths: 2,
    area: "1,350 sq.ft.",
    image:
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000&auto=format&fit=crop",
    tag: "Urban living",
    score: 90,
    priceCr: 0.88,
  },
];

const localities = [
  {
    name: "Whitefield",
    city: "Bengaluru",
    price: "â‚¹8,500 / sq.ft.",
    change: "+6.8%",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=700&auto=format&fit=crop",
  },
  {
    name: "Indiranagar",
    city: "Bengaluru",
    price: "â‚¹13,200 / sq.ft.",
    change: "+4.2%",
    image:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?w=700&auto=format&fit=crop",
  },
  {
    name: "Sarjapur Road",
    city: "Bengaluru",
    price: "â‚¹7,900 / sq.ft.",
    change: "+8.1%",
    image:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=700&auto=format&fit=crop",
  },
];

function App() {
  const isResetPasswordPage =
    window.location.pathname === "/reset-password";

  const [activeTab, setActiveTab] = useState("Buy");
  const [location, setLocation] = useState("Bengaluru");
  const [propertyType, setPropertyType] = useState("Any property");
  const [budget, setBudget] = useState("Any budget");
  const [searchText, setSearchText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResult, setAiResult] = useState(false);
  const [selectedProperty, setSelectedProperty] =
    useState<Property | null>(null);
  const [portalOpen, setPortalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [enquiryName, setEnquiryName] = useState("");
const [enquiryEmail, setEnquiryEmail] = useState("");
const [enquiryPhone, setEnquiryPhone] = useState("");
const [enquiryMessage, setEnquiryMessage] = useState("");
const [enquiryLoading, setEnquiryLoading] = useState(false);
async function handleEnquirySubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (!selectedProperty || enquiryLoading) return;

  setEnquiryLoading(true);

  try {
    await submitPropertyEnquiry({
      buyerName: enquiryName,
      buyerEmail: enquiryEmail,
      buyerPhone: enquiryPhone,
      message: enquiryMessage,
      propertyTitle: selectedProperty.title,
      propertyLocation: selectedProperty.location,
      propertyPrice: selectedProperty.price,
    });

    setSelectedProperty(null);
    setEnquiryName("");
    setEnquiryEmail("");
    setEnquiryPhone("");
    setEnquiryMessage("");

    setNotice("Your enquiry has been successfully sent to the property owner!");
  } catch (error) {
    console.error("Enquiry submission failed:", error);
    setNotice(
      error instanceof Error
        ? error.message
        : "Could not submit your enquiry. Please try again."
    );
  } finally {
    setEnquiryLoading(false);
  }
}

  const filteredProperties = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    const place = location.trim().toLowerCase();

    if (activeTab !== "Buy") return [];

    return properties.filter((property) => {
      const searchable =
        `${property.title} ${property.location} ${property.type}`.toLowerCase();

      const matchesTerm = !term || searchable.includes(term);

      const matchesLocation =
        !place || property.location.toLowerCase().includes(place);

      const matchesType =
        propertyType === "Any property" ||
        (propertyType === "Independent house" &&
          property.type === "Villa") ||
        property.type.toLowerCase() === propertyType.toLowerCase();

      let matchesBudget = true;

      if (budget === "Under â‚¹50 L") {
        matchesBudget = property.priceCr < 0.5;
      }

      if (budget === "â‚¹50 L â€“ â‚¹1 Cr") {
        matchesBudget =
          property.priceCr >= 0.5 && property.priceCr <= 1;
      }

      if (budget === "â‚¹1 Cr â€“ â‚¹2 Cr") {
        matchesBudget =
          property.priceCr > 1 && property.priceCr <= 2;
      }

      if (budget === "Above â‚¹2 Cr") {
        matchesBudget = property.priceCr > 2;
      }

      return (
        matchesTerm &&
        matchesLocation &&
        matchesType &&
        matchesBudget
      );
    });
  }, [activeTab, budget, location, propertyType, searchText]);

  function scrollToSection(id: string) {
    setMobileMenu(false);

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    scrollToSection("featured");
  }

  function applyPopularSearch(item: string) {
    setSearchText("");
    setPropertyType("Any property");
    setBudget("Any budget");

    if (item.includes("Whitefield")) {
      setLocation("Whitefield");
    } else if (item.includes("Villas")) {
      setLocation("Bengaluru");
      setPropertyType("Villa");
    } else if (item.includes("2 BHK")) {
      setLocation("Bengaluru");
      setSearchText("Casa Verde");
    }

    setActiveTab("Buy");
    setSubmitted(true);
    scrollToSection("featured");
  }

  function clearSearch() {
    setLocation("Bengaluru");
    setPropertyType("Any property");
    setBudget("Any budget");
    setSearchText("");
    setActiveTab("Buy");
    setSubmitted(false);
  }

  function toggleSaved(id: number) {
    setSaved((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function handleAiMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (aiPrompt.trim()) {
      setAiResult(true);
    }
  }

  // Handle password recovery URL.
  if (isResetPasswordPage || portalOpen) {
    return <Portal onExit={() => setPortalOpen(false)} />;
  }

  return (
    <main>
      {/* ANNOUNCEMENT */}
      <div className="announcement">
        <span className="announcement-dot" />
        A smarter way to find, own and manage your space.

        <a href="#discover">
          Discover EstateOS <ArrowUpRight size={13} />
        </a>
      </div>

      {/* HEADER */}
      <header className="site-header">
        <a className="brand" href="#home" aria-label="EstateOS home">
          <span className="brand-symbol">
            <Building2 size={22} strokeWidth={1.8} />
          </span>

          <span className="brand-name">
            estate<span>OS</span>
            <small>PROPERTY INTELLIGENCE</small>
          </span>
        </a>

        <nav className={mobileMenu ? "main-nav mobile-open" : "main-nav"}>
          <a
            className="nav-active"
            href="#home"
            onClick={() => setMobileMenu(false)}
          >
            Discover
          </a>

          <a
            href="#featured"
            onClick={() => {
              setActiveTab("Buy");
              setSubmitted(false);
              setMobileMenu(false);
            }}
          >
            Buy
          </a>

          <a
            href="#featured"
            onClick={() => {
              setActiveTab("Rent");
              setSubmitted(true);
              setMobileMenu(false);
            }}
          >
            Rent
          </a>

          <a href="#services" onClick={() => setMobileMenu(false)}>
            Services
          </a>

          <a href="#intelligence" onClick={() => setMobileMenu(false)}>
            Insights
          </a>
        </nav>

        <div className="header-actions">
          <button
            className="list-property"
            type="button"
            onClick={() => setPortalOpen(true)}
          >
            List your property <ArrowUpRight size={15} />
          </button>

          <button
            className="login-button"
            type="button"
            onClick={() => setPortalOpen(true)}
          >
            Sign in / Sign up
          </button>

          <button
            className="mobile-menu-button"
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-background" />

        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              A BETTER WAY HOME
            </div>

            <h1>
              Find a place
              <br />
              that feels like
              <br />
              <em>your future.</em>
            </h1>

            <p className="hero-description">
              Discover exceptional properties, explore better
              neighbourhoods and make confident property decisions.
              All in one intelligent place.
            </p>

            <div className="hero-proof">
              <div className="proof-avatars">
                <span>R</span>
                <span>A</span>
                <span>M</span>
                <span>K</span>
              </div>

              <div>
                <strong>Property discovery, reimagined.</strong>
                <small>Explore a smarter property experience</small>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo" />

            <div className="photo-caption">
              <span>THE ART OF LIVING WELL</span>
              <span>01 / 03</span>
            </div>

            <div className="floating-insight">
              <div className="insight-icon">
                <Sparkles size={18} />
              </div>

              <div>
                <strong>Intelligence meets real estate.</strong>
                <small>Find more than just an address.</small>
              </div>
            </div>
          </div>
        </div>

        {/* PROPERTY SEARCH */}
        <div className="search-wrap" id="discover">
          <div className="search-heading">
            <div>
              <span className="search-kicker">
                YOUR NEXT CHAPTER STARTS HERE
              </span>
              <h2>Find your place.</h2>
            </div>

            <span className="search-note">
              <ShieldCheck size={15} />
              A more informed property journey
            </span>
          </div>

          <div className="search-tabs">
            {["Buy", "Rent", "PG / Co-living", "Commercial"].map((tab) => (
              <button
                key={tab}
                type="button"
                className={
                  activeTab === tab ? "search-tab selected" : "search-tab"
                }
                onClick={() => {
                  setActiveTab(tab);
                  setSubmitted(false);
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <form className="property-search" onSubmit={handleSearch}>
            <label className="search-field location-field">
              <span>LOCATION</span>

              <div>
                <MapPin size={18} />
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="City, locality or landmark"
                />
              </div>
            </label>

            <label className="search-field">
              <span>PROPERTY TYPE</span>

              <div>
                <Building2 size={18} />

                <select
                  value={propertyType}
                  onChange={(event) =>
                    setPropertyType(event.target.value)
                  }
                >
                  <option>Any property</option>
                  <option>Apartment</option>
                  <option>Independent house</option>
                  <option>Villa</option>
                  <option>Plot / Land</option>
                </select>

                <ChevronDown size={15} />
              </div>
            </label>

            <label className="search-field">
              <span>YOUR BUDGET</span>

              <div>
                <span className="rupee-symbol">â‚¹</span>

                <select
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                >
                  <option>Any budget</option>
                  <option>Under â‚¹50 L</option>
                  <option>â‚¹50 L â€“ â‚¹1 Cr</option>
                  <option>â‚¹1 Cr â€“ â‚¹2 Cr</option>
                  <option>Above â‚¹2 Cr</option>
                </select>

                <ChevronDown size={15} />
              </div>
            </label>

            <button className="search-submit" type="submit">
              <Search size={18} />
              Search
            </button>
          </form>

          <div className="search-bottom">
            <span>Popular searches</span>

            {[
              "Apartments in Whitefield",
              "Villas in Bengaluru",
              "2 BHK homes",
            ].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => applyPopularSearch(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="trust-strip">
        <div className="trust-item">
          <ShieldCheck size={20} />
          <div>
            <strong>Trust-led discovery</strong>
            <span>Make informed decisions</span>
          </div>
        </div>

        <div className="trust-item">
          <Sparkles size={20} />
          <div>
            <strong>Intelligent matching</strong>
            <span>Homes that fit your needs</span>
          </div>
        </div>

        <div className="trust-item">
          <Building2 size={20} />
          <div>
            <strong>Beyond property search</strong>
            <span>One connected ecosystem</span>
          </div>
        </div>

        <div className="trust-item">
          <Check size={20} />
          <div>
            <strong>Transparent insights</strong>
            <span>Clarity at every step</span>
          </div>
        </div>
      </section>

      {/* FEATURED PROPERTY GALLERY */}
      <section className="section featured-section" id="featured">
        <div className="featured-gallery-inner">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                CURATED FOR YOU
              </div>

              <h2>
                Spaces worth
                <br />
                <em>coming home to.</em>
              </h2>

              <p>
                Discover thoughtfully selected properties in
                neighbourhoods worth knowing.
              </p>
            </div>

            <a className="text-link" href="#discover">
              Explore properties <ArrowRight size={17} />
            </a>
          </div>

          {submitted && (
            <div className="search-result-note">
              <Search size={15} />

              Showing demo {activeTab.toLowerCase()} properties
              {location ? ` around ${location}` : ""}.

              <button type="button" onClick={clearSearch}>
                Clear search
              </button>
            </div>
          )}

          {filteredProperties.length > 0 ? (
            <div className="featured-horizontal-viewport">
              <div className="featured-horizontal-track">
                {[0, 1].map((group) => (
                  <div
                    className="featured-horizontal-group"
                    key={group}
                    aria-hidden={group === 1}
                  >
                    {filteredProperties.map((property) => (
                      <article
                        className="property-card"
                        key={`${group}-${property.id}`}
                      >
                        <div className="property-image">
                          <img
                            src={property.image}
                            alt={property.title}
                            loading="lazy"
                          />

                          <span className="property-tag">
                            {property.tag}
                          </span>

                          <button
                            type="button"
                            className={
                              saved.includes(property.id)
                                ? "save-button saved"
                                : "save-button"
                            }
                            aria-label={
                              saved.includes(property.id)
                                ? "Remove saved property"
                                : "Save property"
                            }
                            onClick={() => toggleSaved(property.id)}
                          >
                            <Heart
                              size={19}
                              fill={
                                saved.includes(property.id)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>

                          <span className="health-pill">
                            <Sparkles size={13} />
                            {property.score} health
                          </span>
                        </div>

                        <div className="property-content">
                          <div className="property-topline">
                            <span>
                              {property.type.toUpperCase()}
                            </span>

                            <span className="property-location">
                              <MapPin size={12} />
                              {property.location}
                            </span>
                          </div>

                          <h3>{property.title}</h3>

                          <div className="property-features">
                            <span>
                              <BedDouble size={15} />
                              {property.beds} Beds
                            </span>

                            <span>
                              <Square size={14} />
                              {property.area}
                            </span>

                            <span>{property.baths} Baths</span>
                          </div>

                          <div className="property-card-bottom">
                            <div>
                              <small>ASKING PRICE</small>
                              <strong>{property.price}</strong>
                            </div>

                            <button
                              className="property-arrow"
                              type="button"
                              aria-label={`Explore ${property.title}`}
                              onClick={() =>
                                setSelectedProperty(property)
                              }
                            >
                              <ArrowUpRight size={20} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-results">
              <strong>
                {activeTab === "Buy"
                  ? "No matching properties found"
                  : `No demo ${activeTab.toLowerCase()} listings yet`}
              </strong>

              <p>
                {activeTab === "Buy"
                  ? "Try changing the location, property type or budget."
                  : "The current sample inventory contains purchase listings only."}
              </p>

              <button type="button" onClick={clearSearch}>
                Reset filters
              </button>
            </div>
          )}

          {saved.length > 0 && (
            <p className="saved-summary">
              You have saved {saved.length}{" "}
              {saved.length === 1 ? "property" : "properties"}.
              Select the heart again to remove one.
            </p>
          )}

          <div className="gallery-scroll-hint">
            <span>DISCOVER MORE PROPERTIES</span>
            <ArrowRight size={15} />
          </div>

          <p className="demo-disclaimer">
            Illustrative demonstration listings and property-health
            scores. These are not verified live market listings or
            certified inspections.
          </p>
        </div>
      </section>

      {/* LOCALITIES */}
      <section className="locality-section" id="intelligence">
        <div className="section locality-inner">
          <div className="section-heading locality-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                THE NEIGHBOURHOOD EDIT
              </div>

              <h2>
                The right home.
                <br />
                <em>The right surroundings.</em>
              </h2>

              <p>
                Explore the character, connectivity and property
                landscape of popular neighbourhoods.
              </p>
            </div>

            <a className="text-link" href="#discover">
              Explore localities <ArrowRight size={17} />
            </a>
          </div>

          <div className="locality-grid">
            {localities.map((locality, index) => (
              <article
                className="locality-card"
                key={locality.name}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setLocation(locality.name);
                  setActiveTab("Buy");
                  setSubmitted(true);
                  scrollToSection("discover");
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" ||
                    event.key === " "
                  ) {
                    event.preventDefault();
                    setLocation(locality.name);
                    setActiveTab("Buy");
                    setSubmitted(true);
                    scrollToSection("discover");
                  }
                }}
                aria-label={`Search properties in ${locality.name}`}
              >
                <img src={locality.image} alt={locality.name} />

                <div className="locality-overlay" />

                <div className="locality-number">
                  0{index + 1}
                </div>

                <div className="locality-info">
                  <span>{locality.city.toUpperCase()}</span>
                  <h3>{locality.name}</h3>

                  <div className="locality-data">
                    <span>{locality.price}</span>
                    <span className="locality-growth">
                      {locality.change} trend*
                    </span>
                  </div>
                </div>

                <ArrowUpRight
                  className="locality-arrow"
                  size={23}
                />
              </article>
            ))}
          </div>

          <p className="demo-disclaimer">
            *Illustrative locality figures for interface demonstration only.
          </p>
        </div>
      </section>

      {/* AI MATCHMAKER */}
      <section className="ai-section" id="matchmaker">
        <div className="ai-inner">
          <div className="ai-copy">
            <div className="eyebrow light-eyebrow">
              <span className="eyebrow-line" />
              INTRODUCING ESTATEOS INTELLIGENCE
            </div>

            <h2>
              Don't just search.
              <br />
              <em>Find your match.</em>
            </h2>

            <p>
              Tell us what home means to you. Our intelligent property
              matchmaker helps narrow down the possibilities using
              your preferences.
            </p>

            <div className="ai-points">
              <span>
                <Check size={16} />
                Budget-aware recommendations
              </span>

              <span>
                <Check size={16} />
                Lifestyle and amenity preferences
              </span>

              <span>
                <Check size={16} />
                Property health insights
              </span>
            </div>
          </div>

          <div className="ai-panel">
            <div className="ai-panel-top">
              <div className="ai-panel-icon">
                <Sparkles size={19} />
              </div>

              <div>
                <strong>EstateOS Matchmaker</strong>
                <span>PROPERTY DISCOVERY ASSISTANT</span>
              </div>

              <span className="online-indicator" />
            </div>

            <div className="ai-message">
              <span className="ai-avatar">
                <Sparkles size={15} />
              </span>

              <p>
                Hello. What kind of place are you looking for?
                Describe your ideal home in your own words.
              </p>
            </div>

            <form
              className="ai-input-area"
              onSubmit={handleAiMatch}
            >
              <textarea
                value={aiPrompt}
                onChange={(event) => {
                  setAiPrompt(event.target.value);
                  setAiResult(false);
                }}
                placeholder="A 2 BHK near IT parks, under â‚¹90 lakh, with a gym and good connectivity..."
                rows={3}
              />

              <div className="ai-input-bottom">
                <span>
                  <ShieldCheck size={13} />
                  Your preferences stay in this demo
                </span>

                <button type="submit" aria-label="Find my match">
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>

            {aiResult && (
              <div className="ai-response">
                <Sparkles size={16} />

                <div>
                  <strong>Your search brief is ready.</strong>
                  <p>{aiPrompt}</p>
                  <span>
                    Connect the matching engine in the next implementation step.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="services-section section" id="services">
        <div className="services-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-line" />
              MORE THAN A MARKETPLACE
            </div>

            <h2>
              Your property journey,
              <br />
              <em>all in one place.</em>
            </h2>
          </div>

          <p>
            From the first search to everyday living,
            EstateOS connects the experiences around your property.
          </p>
        </div>

        <div className="service-grid">
          <a
            className="service-card"
            href="#featured"
            onClick={() => {
              setActiveTab("Buy");
              setSubmitted(false);
            }}
          >
            <span className="service-icon">
              <Search />
            </span>

            <span className="service-number">01 / DISCOVER</span>
            <h3>Find your next home</h3>

            <p>
              Explore homes, compare properties and discover new possibilities.
            </p>

            <ArrowUpRight size={19} />
          </a>

          <button
            className="service-card service-card-button"
            type="button"
            onClick={() => setPortalOpen(true)}
          >
            <span className="service-icon">
              <Building2 />
            </span>

            <span className="service-number">02 / OWNERS</span>
            <h3>List with confidence</h3>

            <p>
              Bring your property to the right audience with a structured listing journey.
            </p>

            <ArrowUpRight size={19} />
          </button>

          <a className="service-card" href="#intelligence">
            <span className="service-icon">
              <Sparkles />
            </span>

            <span className="service-number">03 / INTELLIGENCE</span>
            <h3>Understand your asset</h3>

            <p>
              Explore property health, locality insights and intelligent recommendations.
            </p>

            <ArrowUpRight size={19} />
          </a>
        </div>
      </section>

      {/* CLOSING BANNER */}
      <section className="closing-banner" id="login-note">
        <div>
          <span>THE FUTURE OF PROPERTY IS CONNECTED</span>
          <h2>A better space begins with a better decision.</h2>
        </div>

        <a href="#home">
          Explore EstateOS <ArrowRight size={18} />
        </a>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-main">
          <a className="brand footer-brand" href="#home">
            <span className="brand-symbol">
              <Building2 size={22} />
            </span>

            <span className="brand-name">
              estate<span>OS</span>
              <small>PROPERTY INTELLIGENCE</small>
            </span>
          </a>

          <p>
            An intelligent ecosystem for discovering, understanding
            and managing real estate.
          </p>

          <span className="footer-location">
            DESIGNED FOR A MORE CONNECTED INDIA.
          </span>
        </div>

        <div className="footer-bottom">
          <span>Â© 2026 EstateOS AI. Demonstration experience.</span>
          <span>Built for smarter property decisions.</span>
        </div>
      </footer>

      {/* PROPERTY DETAIL MODAL */}
      {selectedProperty && (
        <div
          className="estate-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProperty(null);
            }
          }}
        >
          <section
            className="estate-modal property-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="property-modal-title"
          >
            <button
              className="estate-modal-close"
              type="button"
              aria-label="Close property details"
              onClick={() => setSelectedProperty(null)}
            >
              <X />
            </button>

            <img
              className="detail-modal-image"
              src={selectedProperty.image}
              alt={selectedProperty.title}
            />

            <div className="estate-modal-body">
              <span className="modal-eyebrow">
                {selectedProperty.tag} Â· {selectedProperty.score}/100 illustrative health
              </span>

              <h2 id="property-modal-title">
                {selectedProperty.title}
              </h2>

              <p className="modal-location">
                <MapPin size={15} />
                {selectedProperty.location}
              </p>

              <div className="detail-modal-stats">
                <span>{selectedProperty.beds} bedrooms</span>
                <span>{selectedProperty.baths} bathrooms</span>
                <span>{selectedProperty.area}</span>
              </div>

              <strong className="detail-modal-price">
                {selectedProperty.price}
              </strong>

              <p className="modal-disclaimer">
                Demo property details only. Availability, pricing and
                property condition have not been independently verified.
              </p>

              <form
  className="modal-enquiry-form"
  onSubmit={handleEnquirySubmit}
>
  <h3>Interested in this property?</h3>

  <input
    type="text"
    placeholder="Your full name"
    value={enquiryName}
    onChange={(event) => setEnquiryName(event.target.value)}
    minLength={2}
    maxLength={100}
    required
  />

  <input
    type="email"
    placeholder="Email address"
    value={enquiryEmail}
    onChange={(event) => setEnquiryEmail(event.target.value)}
    maxLength={254}
    required
  />

  <input
    type="tel"
    placeholder="Phone number"
    value={enquiryPhone}
    onChange={(event) => setEnquiryPhone(event.target.value)}
    minLength={7}
    maxLength={25}
    required
  />

  <textarea
    placeholder="Tell the owner what you would like to know..."
    value={enquiryMessage}
    onChange={(event) => setEnquiryMessage(event.target.value)}
    minLength={10}
    maxLength={2000}
    rows={4}
    required
  />

  <button
    className="modal-primary"
    type="submit"
    disabled={enquiryLoading}
  >
    {enquiryLoading ? "Sending enquiry..." : "Send enquiry"}
  </button>
</form>
            </div>
          </section>
        </div>
      )}

      {/* NOTIFICATION */}
      {notice && (
        <div className="estate-toast" role="status">
          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </main>
  );
}

export default App;

