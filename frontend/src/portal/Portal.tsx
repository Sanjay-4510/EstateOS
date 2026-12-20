
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import DigitalTwin, { type DigitalTwinTicketInput } from "./DigitalTwin";
import Announcements from "./Announcements";
import RentManagement from "./RentManagement";
import RentPayments from "./RentPayments";
import BuildingRegistration from "./BuildingRegistration";
import Documents from "./Documents";
import Energy from "./Energy";
import MaintenanceAnalytics from "./MaintenanceAnalytics";
import MaintenanceAssignments from "./MaintenanceAssignments";
import PredictiveMaintenance from "./PredictiveMaintenance";
import ResidentManagement from "./ResidentManagement";
import TechnicianDirectory from "./TechnicianDirectory";
import VisitorManagement from "./VisitorManagement";
import PropertyHealth from "./PropertyHealth";
import PropertyPassport from "./PropertyPassport";
import Simulator from "./Simulator";
import PropertyMatchmaker from "./PropertyMatchmaker";
import ResourceIntelligence from "./ResourceIntelligence";
import WaterAIIntelligence from "./WaterAIIntelligence";
import WaterAnalytics from "./WaterAnalytics";
import {
  Activity, ArrowLeft, ArrowUpRight, Bell, Building2, ChartNoAxesCombined,
  CalendarDays, Check, CheckCircle2, ChevronDown, ClipboardList,
  ChevronRight, CircleDollarSign, CreditCard, FileText,
  Droplets, HeartPulse, Home, LayoutDashboard, LogOut, Menu, Plus, Search,
  Settings, ShieldCheck, Sparkles, Users, Wallet,
  Wrench, X, Zap, Trash2, Pencil, Megaphone,
} from "lucide-react";
import {
  signIn,
  signUp,
  signOut,
  getCurrentProfile,
  sendPasswordReset,
  updatePassword,
} from "../lib/auth";
import { supabase } from "../lib/supabase";
import {
  loadPortalRecords,
  createPortalRecord,
  updatePortalRecord,
  deletePortalRecord,
  type PortalRecord,
} from "../lib/portalRecords";
import {
  loadWaterPredictionHistory,
  type WaterPredictionHistory,
} from "../lib/waterAI";
import "./Portal.css";

type Role = "tenant" | "owner" | "manager";

type Page =
  | "Overview" | "My Properties" | "Property Matchmaker" | "Digital Twin"
  | "Property Health" | "Digital Property Passport" | "Community Simulator"
  | "Resource Intelligence" | "Water AI" | "Water Analytics"
  | "Predictive Maintenance" | "Maintenance Analytics"
  | "Technician Directory" | "Maintenance Assignments"
  | "Announcements" | "Payments" | "Rent Payments" | "Rent Management" | "Maintenance" | "Documents"
  | "Enquiries" | "Tenants" | "Buildings" | "Residents"
  | "Visitors" | "Amenities" | "Energy" | "Analytics" | "Settings";

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type RecordItem = {
  id: string | number;
  title: string;
  subtitle: string;
  status: string;
  category: string;
  date: string;
  amount?: string;
  description: string;
};

type AddField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "select" | "textarea" | "file";
  required?: boolean;
  options?: string[];
};

type AddConfig = {
  button: string;
  title: string;
  category: string;
  fields: AddField[];
};

type PortalProps = { onExit: () => void };

const roleLabels: Record<Role, string> = {
  tenant: "Resident",
  owner: "Property Owner",
  manager: "Community Manager",
};

const roleMenus: Record<Role, Page[]> = {
  tenant: [
    "Overview", "My Properties", "Property Matchmaker", "Digital Twin", "Rent Management", "Payments", "Rent Payments",
    "Maintenance", "Technician Directory", "Maintenance Analytics",
    "Predictive Maintenance", "Announcements", "Documents", "Amenities", "Settings",
  ],
  owner: [
    "Overview", "My Properties", "Property Matchmaker", "Buildings", "Residents", "Visitors",
    "Digital Twin", "Property Health", "Digital Property Passport",
    "Community Simulator", "Energy", "Resource Intelligence", "Water AI", "Water Analytics", "Enquiries",
    "Tenants", "Rent Management", "Payments", "Rent Payments", "Maintenance", "Technician Directory",
    "Maintenance Analytics", "Maintenance Assignments",
    "Predictive Maintenance", "Announcements", "Documents", "Analytics", "Settings",
  ],
  manager: [
    "Overview", "Buildings", "Digital Twin", "Property Health",
    "Community Simulator", "Resource Intelligence", "Water AI", "Water Analytics", "Residents",
    "Visitors", "Maintenance", "Technician Directory", "Maintenance Analytics",
    "Maintenance Assignments",
    "Predictive Maintenance", "Announcements", "Amenities", "Energy",
    "Documents", "Analytics", "Settings",
  ],
};

const menuIcons: Record<Page, typeof Home> = {
  Overview: LayoutDashboard,
  "My Properties": Building2,
  "Property Matchmaker": Sparkles,
  "Digital Twin": Building2,
  "Property Health": HeartPulse,
  "Digital Property Passport": ShieldCheck,
  "Community Simulator": Activity,
  "Resource Intelligence": Droplets,
  "Water AI": Droplets,
  "Water Analytics": ChartNoAxesCombined,
  "Predictive Maintenance": Activity,
  "Maintenance Analytics": ChartNoAxesCombined,
  "Technician Directory": Wrench,
  "Maintenance Assignments": ClipboardList,
  Announcements: Megaphone,
  Payments: Wallet,
  "Rent Payments": CreditCard,
  "Rent Management": FileText,
  Maintenance: Wrench,
  Documents: FileText,
  Enquiries: Users,
  Tenants: Users,
  Buildings: Building2,
  Residents: Users,
  Visitors: Users,
  Amenities: Sparkles,
  Energy: Zap,
  Analytics: Activity,
  Settings,
};

const initialRecords: Record<Role, RecordItem[]> = {
  tenant: [
    {
      id: 1,
      title: "Maple Residency · B-204",
      subtitle: "2 BHK Apartment · Bengaluru",
      status: "Active",
      category: "Property",
      date: "01 Dec 2026",
      description: "Your current residence. Lease and property information are available here.",
    },
    {
      id: 2,
      title: "December rent",
      subtitle: "Maple Residency · B-204",
      status: "Paid",
      category: "Payment",
      date: "01 Dec 2026",
      amount: "₹25,000",
      description: "Monthly rent payment. Illustrative demo data.",
    },
    {
      id: 3,
      title: "Kitchen tap leakage",
      subtitle: "Plumbing · B-204",
      status: "In Progress",
      category: "Maintenance",
      date: "12 Dec 2026",
      description: "Maintenance request for a leaking kitchen tap.",
    },
    {
      id: 4,
      title: "Rental agreement",
      subtitle: "Lease document",
      status: "Available",
      category: "Document",
      date: "01 Nov 2026",
      description: "Your rental agreement and related documents.",
    },
  ],

  owner: [
    {
      id: 1,
      title: "Maple Residency · B-204",
      subtitle: "2 BHK · Bengaluru",
      status: "Occupied",
      category: "Property",
      date: "01 Dec 2026",
      amount: "₹25,000",
      description: "Occupied residential unit with an active tenant.",
    },
    {
      id: 2,
      title: "Greenwood Apartments · A-103",
      subtitle: "3 BHK · Coimbatore",
      status: "Vacant",
      category: "Property",
      date: "08 Dec 2026",
      amount: "₹32,000",
      description: "Available property awaiting a new tenant.",
    },
    {
      id: 3,
      title: "New rental enquiry",
      subtitle: "Greenwood Apartments · A-103",
      status: "New",
      category: "Enquiry",
      date: "13 Dec 2026",
      description: "A prospective tenant has requested a property viewing.",
    },
    {
      id: 4,
      title: "Bathroom plumbing",
      subtitle: "Maple Residency · B-204",
      status: "In Progress",
      category: "Maintenance",
      date: "12 Dec 2026",
      description: "Plumbing maintenance request for the bathroom.",
    },
  ],

  manager: [
    {
      id: 1,
      title: "Maple Residency",
      subtitle: "Tower A · 48 units",
      status: "Active",
      category: "Building",
      date: "01 Dec 2026",
      description: "Residential community with shared facilities and resident services.",
    },
    {
      id: 2,
      title: "Water anomaly · Tower B",
      subtitle: "Utility monitoring",
      status: "Attention",
      category: "Energy",
      date: "14 Dec 2026",
      description: "Simulated water usage anomaly. Inspect the affected area and verify the meter reading.",
    },
    {
      id: 3,
      title: "Lift maintenance",
      subtitle: "Tower A · Lift 02",
      status: "In Progress",
      category: "Maintenance",
      date: "13 Dec 2026",
      description: "Preventive maintenance work order for the second lift.",
    },
    {
      id: 4,
      title: "Visitor registration",
      subtitle: "Main entrance",
      status: "Pending",
      category: "Visitor",
      date: "14 Dec 2026",
      description: "Visitor approval awaiting confirmation.",
    },
  ],
};

function getDynamicStats(
  role: Role,
  records: RecordItem[],
  communityStats?: {
    residents: number;
    activeResidents: number;
    buildings: number;
    totalUnits: number;
    occupiedUnits: number;
    loading: boolean;
    error: string;
  }
) {
  const count = (category: string) =>
    records.filter(
      (record) => record.category.toLowerCase() === category.toLowerCase()
    );

  const active = (category: string) =>
    count(category).filter(
      (record) =>
        !["completed", "closed", "paid", "resolved"].includes(
          record.status.toLowerCase()
        )
    );

  if (role === "tenant") {
    return [
      {
        label: "Monthly rent",
        value:
          count("Payment").find((r) => r.status.toLowerCase() !== "paid")
            ?.amount ??
          count("Payment")[0]?.amount ??
          "—",
        note: "Based on available payment records",
        icon: Wallet,
      },
      {
        label: "Active requests",
        value: String(active("Maintenance").length).padStart(2, "0"),
        note: "Unresolved maintenance records",
        icon: Wrench,
      },
      {
        label: "Documents",
        value: String(count("Document").length).padStart(2, "0"),
        note: "Available document records",
        icon: FileText,
      },
      {
        label: "Community",
        value: records.find((r) => r.category === "Property")
          ?.title.split("·")[0].trim() ?? "—",
        note: "Your residence",
        icon: Building2,
      },
    ];
  }

  if (role === "owner") {
    const properties = count("Property");

    const income = properties
      .filter((r) => r.status.toLowerCase() === "occupied")
      .reduce((total, r) => {
        const amount = Number((r.amount ?? "").replace(/[^\d.]/g, ""));
        return total + (Number.isFinite(amount) ? amount : 0);
      }, 0);

    return [
      {
        label: "Properties",
        value: String(properties.length).padStart(2, "0"),
        note: "Property records",
        icon: Building2,
      },
      {
        label: "Occupied units",
        value: communityStats?.loading
          ? "..."
          : String(communityStats?.occupiedUnits ?? 0).padStart(2, "0"),
        note: `${communityStats?.totalUnits ?? 0} total registered units`,
        icon: Home,
      },
      {
        label: "Monthly income",
        value: `₹${income.toLocaleString("en-IN")}`,
        note: "From occupied property records",
        icon: CircleDollarSign,
      },
      {
        label: "Open enquiries",
        value: String(active("Enquiry").length).padStart(2, "0"),
        note: "Enquiries requiring attention",
        icon: Users,
      },
    ];
  }

  return [
    {
      label: "Buildings",
      value: communityStats?.loading
        ? "..."
        : String(communityStats?.buildings ?? 0).padStart(2, "0"),
      note: `${communityStats?.totalUnits ?? 0} total residential units`,
      icon: Building2,
    },
    {
      label: "Residents",
      value: communityStats?.loading
        ? "..."
        : String(communityStats?.residents ?? 0).padStart(2, "0"),
      note: `${communityStats?.activeResidents ?? 0} active residents`,
      icon: Users,
    },
    {
      label: "Open work orders",
      value: String(active("Maintenance").length).padStart(2, "0"),
      note: "Unresolved maintenance records",
      icon: Wrench,
    },
    {
      label: "Utility alerts",
      value: String(
        records.filter(
          (r) =>
            ["energy", "water"].includes(r.category.toLowerCase()) &&
            !["resolved", "closed"].includes(r.status.toLowerCase())
        ).length
      ).padStart(2, "0"),
      note: "Utility records requiring attention",
      icon: Zap,
    },
  ];
}

const addConfigs: Record<Role, Partial<Record<Page, AddConfig>>> = {
  tenant: {
    Maintenance: {
      button: "Raise Request",
      title: "Raise a maintenance request",
      category: "Maintenance",
      fields: [
        { name: "title", label: "Issue title", required: true },
        { name: "property", label: "Property / unit", required: true },
        {
          name: "issueType",
          label: "Issue category",
          type: "select",
          options: ["Plumbing", "Electrical", "Cleaning", "Appliance", "Other"],
          required: true,
        },
        {
          name: "priority",
          label: "Urgency",
          type: "select",
          options: ["Low", "Medium", "High", "Urgent"],
          required: true,
        },
        { name: "description", label: "Describe the issue", type: "textarea", required: true },
      ],
    },

    Documents: {
      button: "Upload Document",
      title: "Upload a document",
      category: "Document",
      fields: [
        { name: "title", label: "Document title", required: true },
        {
          name: "documentType",
          label: "Document category",
          type: "select",
          options: ["Identity", "Rental agreement", "Payment receipt", "Other"],
          required: true,
        },
        { name: "property", label: "Property / unit", required: true },
        { name: "file", label: "Choose document", type: "file", required: true },
        { name: "description", label: "Description", type: "textarea" },
      ],
    },
  },

  owner: {
    "My Properties": {
      button: "Add Property",
      title: "Add a property",
      category: "Property",
      fields: [
        { name: "name", label: "Property name", required: true },
        {
          name: "propertyType",
          label: "Property type",
          type: "select",
          options: ["Apartment", "Villa", "Independent house", "Commercial"],
          required: true,
        },
        { name: "address", label: "Property address", required: true },
        { name: "bedrooms", label: "Number of bedrooms", type: "number" },
        { name: "rent", label: "Monthly rent (₹)", type: "number" },
        {
          name: "availability",
          label: "Availability",
          type: "select",
          options: ["Available", "Occupied", "Under maintenance"],
          required: true,
        },
      ],
    },

    Tenants: {
      button: "Register Tenant",
      title: "Register a tenant",
      category: "Tenant",
      fields: [
        { name: "name", label: "Tenant name", required: true },
        { name: "email", label: "Email address", type: "email", required: true },
        { name: "phone", label: "Phone number", type: "tel", required: true },
        { name: "property", label: "Property name", required: true },
        { name: "unit", label: "Unit number", required: true },
        { name: "rent", label: "Monthly rent (₹)", type: "number", required: true },
        { name: "leaseEnd", label: "Lease end date", type: "date" },
      ],
    },

 Payments: {
  button: "Add Rent / Payment",
  title: "Manage rent and payments",
  category: "Payment",
  fields: [
    { name: "tenant", label: "Tenant name", required: true },
    { name: "property", label: "Property / unit", required: true },
    { name: "amount", label: "Amount (₹)", type: "number", required: true },
    {
      name: "paymentType",
      label: "Payment type",
      type: "select",
      options: ["Monthly rent", "Security deposit", "Maintenance", "Other"],
      required: true,
    },
    { name: "billingPeriod", label: "Billing month", required: true },
    { name: "date", label: "Due date", type: "date", required: true },
    {
      name: "paymentStatus",
      label: "Payment status",
      type: "select",
      options: ["Pending", "Paid", "Overdue"],
      required: true,
    },
    { name: "reference", label: "Transaction reference" },
  ],
},
    Maintenance: {
      button: "Create Work Order",
      title: "Create a maintenance work order",
      category: "Maintenance",
      fields: [
        { name: "title", label: "Issue title", required: true },
        { name: "property", label: "Property / unit", required: true },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          options: ["Low", "Medium", "High", "Urgent"],
          required: true,
        },
        { name: "description", label: "Issue description", type: "textarea", required: true },
      ],
    },

    Documents: {
      button: "Upload Document",
      title: "Upload a property document",
      category: "Document",
      fields: [
        { name: "title", label: "Document title", required: true },
        {
          name: "documentType",
          label: "Document category",
          type: "select",
          options: ["Ownership", "Rental agreement", "Tax", "Maintenance", "Other"],
          required: true,
        },
        { name: "property", label: "Property", required: true },
        { name: "file", label: "Choose document", type: "file", required: true },
        { name: "description", label: "Description", type: "textarea" },
      ],
    },
  },

  manager: {
    Buildings: {
      button: "Add Building",
      title: "Register a building",
      category: "Building",
      fields: [
        { name: "name", label: "Building name", required: true },
        { name: "address", label: "Full address", required: true },
        { name: "floors", label: "Number of floors", type: "number", required: true },
        { name: "units", label: "Total units", type: "number", required: true },
      ],
    },

    Residents: {
      button: "Add Resident",
      title: "Register a resident",
      category: "Resident",
      fields: [
        { name: "name", label: "Resident name", required: true },
        { name: "email", label: "Email address", type: "email", required: true },
        { name: "phone", label: "Phone number", type: "tel", required: true },
        { name: "building", label: "Building", required: true },
        { name: "unit", label: "Unit number", required: true },
      ],
    },

    Visitors: {
      button: "Register Visitor",
      title: "Register a visitor",
      category: "Visitor",
      fields: [
        { name: "name", label: "Visitor name", required: true },
        { name: "phone", label: "Contact number", type: "tel", required: true },
        { name: "unit", label: "Visiting unit", required: true },
        { name: "purpose", label: "Purpose of visit", required: true },
        { name: "date", label: "Expected date", type: "date", required: true },
      ],
    },

    Maintenance: {
      button: "Create Work Order",
      title: "Create a work order",
      category: "Maintenance",
      fields: [
        { name: "title", label: "Issue title", required: true },
        { name: "unit", label: "Building / unit", required: true },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          options: ["Low", "Medium", "High", "Urgent"],
          required: true,
        },
        { name: "assignee", label: "Assigned to" },
        { name: "description", label: "Issue description", type: "textarea", required: true },
      ],
    },

    Amenities: {
      button: "Add Facility",
      title: "Register a community facility",
      category: "Amenity",
      fields: [
        { name: "name", label: "Facility name", required: true },
        { name: "location", label: "Location", required: true },
        { name: "capacity", label: "Capacity", type: "number", required: true },
        {
          name: "availability",
          label: "Availability",
          type: "select",
          options: ["Available", "Temporarily unavailable", "Under maintenance"],
          required: true,
        },
      ],
    },

    Energy: {
      button: "Add Meter Reading",
      title: "Record a utility reading",
      category: "Energy",
      fields: [
        {
          name: "meter",
          label: "Meter type",
          type: "select",
          options: ["Electricity", "Water", "Gas"],
          required: true,
        },
        { name: "building", label: "Building", required: true },
        { name: "previous", label: "Previous reading", type: "number", required: true },
        { name: "current", label: "Current reading", type: "number", required: true },
      ],
    },

    Documents: {
      button: "Upload Document",
      title: "Add a community document",
      category: "Document",
      fields: [
        { name: "title", label: "Document title", required: true },
        {
          name: "documentType",
          label: "Document category",
          type: "select",
          options: ["Legal", "Safety", "Maintenance", "Community", "Other"],
          required: true,
        },
        { name: "building", label: "Building", required: true },
        { name: "file", label: "Choose document", type: "file", required: true },
        { name: "description", label: "Description", type: "textarea" },
      ],
    },
  },
};

const allowedCategories: Record<Page, string[]> = {
  Overview: [],
  "My Properties": ["Property", "Building"],
  "Property Matchmaker": [],
  "Digital Twin": [],
  "Property Health": [],
  "Digital Property Passport": [],
  "Community Simulator": [],
  "Resource Intelligence": [],
  "Water AI": [],
  "Water Analytics": [],
  "Predictive Maintenance": [],
  "Maintenance Analytics": [],
  "Technician Directory": [],
  "Maintenance Assignments": [],
  Announcements: [],
  Payments: ["Payment"],
  "Rent Management": [],
  "Rent Payments": [],
  Maintenance: ["Maintenance"],
  Documents: ["Document"],
  Enquiries: ["Enquiry"],
  Tenants: ["Tenant"],
  Buildings: ["Building"],
  Residents: ["Resident"],
  Visitors: ["Visitor"],
  Amenities: ["Amenity"],
  Energy: ["Energy"],
  Analytics: [],
  Settings: [],
};

function getAddConfig(role: Role, page: Page): AddConfig | null {
  return addConfigs[role][page] || null;
}

function statusClass(status: string) {
  const value = status.toLowerCase();

  if (["paid", "active", "occupied", "available", "resolved"].includes(value)) {
    return "estate-status-success";
  }

  if (["attention", "pending", "new", "vacant", "urgent", "overdue"].includes(value)) {
    return "estate-status-warning";
  }

  return "estate-status-neutral";
}

function formatDate() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function today() {
  return new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="estate-page-heading">
      <span className="estate-eyebrow">ESTATEOS / WORKSPACE</span>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}

function Overview({
  role,
  user,
  records,
  onNavigate,
  onSelect,
}: {
  role: Role;
  user: User;
  records: RecordItem[];
  onNavigate: (page: Page) => void;
  onSelect: (record: RecordItem) => void;
}) {
  const recent = records.slice(0, 5);

  const [communityStats, setCommunityStats] = useState({
    residents: 0,
    activeResidents: 0,
    buildings: 0,
    totalUnits: 0,
    occupiedUnits: 0,
    vacantUnits: 0,
    occupancyRate: 0,
    loading: true,
    error: "",
  });
  const [buildingIntelligence, setBuildingIntelligence] = useState<
    {
      id: string;
      name: string;
      totalUnits: number;
      occupiedUnits: number;
      vacantUnits: number;
      occupancyRate: number;
    }[]
  >([]);
  const [maintenanceStats, setMaintenanceStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    completed: 0,
    loading: true,
    error: "",
  });
  const [technicianStats, setTechnicianStats] = useState({
    total: 0,
    available: 0,
    assigned: 0,
    inProgress: 0,
    completed: 0,
    unassigned: 0,
    loading: true,
    error: "",
  });
  const [waterPredictions, setWaterPredictions] = useState<WaterPredictionHistory[]>([]);
  const [waterLoading, setWaterLoading] = useState(false);
  const [waterError, setWaterError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadCommunityStats = async () => {
      try {
        const [residentResult, buildingResult] = await Promise.all([
          supabase
            .from("community_residents")
            .select("id, building_id, unit_number, occupancy_status"),
          supabase
            .from("community_buildings")
            .select("id, name, total_units")
            .order("name"),
        ]);

        if (residentResult.error) throw residentResult.error;
        if (buildingResult.error) throw buildingResult.error;

        const residents = residentResult.data ?? [];
        const buildings = buildingResult.data ?? [];
        const activeResidents = residents.filter(
          (resident) => resident.occupancy_status === "Active"
        );
        const buildingData = buildings.map((building) => {
          const occupiedUnits = new Set(
            activeResidents
              .filter((resident) => resident.building_id === building.id)
              .map((resident) => resident.unit_number.trim().toLowerCase())
          ).size;

          const totalUnits = Number(building.total_units || 0);
          const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

          return {
            id: building.id,
            name: building.name,
            totalUnits,
            occupiedUnits,
            vacantUnits,
            occupancyRate:
              totalUnits > 0
                ? Math.round((occupiedUnits / totalUnits) * 100)
                : 0,
          };
        });
        const occupiedUnits = buildingData.reduce(
          (sum, building) => sum + building.occupiedUnits,
          0
        );
        const totalUnits = buildingData.reduce(
          (sum, building) => sum + building.totalUnits,
          0
        );
        const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

        const occupancyRate =
          totalUnits > 0
            ? Math.round((occupiedUnits / totalUnits) * 100)
            : 0;

        if (!cancelled) {
          setBuildingIntelligence(buildingData);
          setCommunityStats({
            residents: residents.length,
            activeResidents: activeResidents.length,
            buildings: buildings.length,
            totalUnits,
            occupiedUnits,
            vacantUnits,
            occupancyRate,
            loading: false,
            error: "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setCommunityStats((current) => ({
            ...current,
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : "Unable to load community statistics.",
          }));
        }
      }
    };

    void loadCommunityStats();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  useEffect(() => {
    let cancelled = false;

    async function loadMaintenanceStats() {
      try {
        const { data, error } = await supabase
          .from("portal_records")
          .select("id, status")
          .ilike("category", "%maintenance%");

        if (error) throw error;

        const tickets = data ?? [];

        const completed = tickets.filter((ticket) =>
          ["completed", "resolved", "closed"].includes(
            ticket.status.toLowerCase()
          )
        ).length;

        const inProgress = tickets.filter(
          (ticket) => ticket.status.toLowerCase() === "in progress"
        ).length;

        if (!cancelled) {
          setMaintenanceStats({
            total: tickets.length,
            open: tickets.length - completed - inProgress,
            inProgress,
            completed,
            loading: false,
            error: "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setMaintenanceStats((current) => ({
            ...current,
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : "Unable to load maintenance statistics.",
          }));
        }
      }
    }

    void loadMaintenanceStats();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  useEffect(() => {
    let cancelled = false;

    async function loadTechnicianStats() {
      try {
        const [technicianResult, assignmentResult, ticketResult] =
          await Promise.all([
            supabase
              .from("estateos_technicians")
              .select("id, availability"),
            supabase
              .from("maintenance_assignments")
              .select("id, ticket_id, status"),
            supabase
              .from("portal_records")
              .select("id")
              .ilike("category", "%maintenance%"),
          ]);

        if (technicianResult.error) throw technicianResult.error;
        if (assignmentResult.error) throw assignmentResult.error;
        if (ticketResult.error) throw ticketResult.error;

        const technicians = technicianResult.data ?? [];
        const assignments = assignmentResult.data ?? [];
        const tickets = ticketResult.data ?? [];

        const assignedTicketIds = new Set(
          assignments
            .filter((assignment) => assignment.status !== "Completed")
            .map((assignment) => assignment.ticket_id)
        );

        const completed = assignments.filter(
          (assignment) => assignment.status === "Completed"
        ).length;

        const inProgress = assignments.filter(
          (assignment) => assignment.status === "In Progress"
        ).length;

        if (!cancelled) {
          setTechnicianStats({
            total: technicians.length,
            available: technicians.filter(
              (technician) => technician.availability === "Available"
            ).length,
            assigned: assignments.filter(
              (assignment) => assignment.status === "Assigned"
            ).length,
            inProgress,
            completed,
            unassigned: tickets.filter(
              (ticket) => !assignedTicketIds.has(ticket.id)
            ).length,
            loading: false,
            error: "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setTechnicianStats((current) => ({
            ...current,
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : "Unable to load technician statistics.",
          }));
        }
      }
    }

    void loadTechnicianStats();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const stats = getDynamicStats(role, records, communityStats);

  useEffect(() => {
    if (role === "tenant") return;

    let active = true;

    async function loadWaterData() {
      try {
        setWaterLoading(true);
        setWaterError("");

        const data = await loadWaterPredictionHistory(500);

        if (active) {
          setWaterPredictions(data);
        }
      } catch (error) {
        if (active) {
          setWaterError(
            error instanceof Error
              ? error.message
              : "Unable to load Water AI information."
          );
        }
      } finally {
        if (active) setWaterLoading(false);
      }
    }

    void loadWaterData();

    return () => {
      active = false;
    };
  }, [role]);

  const waterStats = useMemo(() => {
    const total = waterPredictions.length;
    const anomalies = waterPredictions.filter((item) => item.is_anomaly);
    const normal = total - anomalies.length;
    const highRisk = anomalies.filter(
      (item) => item.risk_level.toLowerCase() === "high"
    ).length;
    const mediumRisk = anomalies.filter(
      (item) => item.risk_level.toLowerCase() === "medium"
    ).length;

    return {
      total,
      anomalies: anomalies.length,
      normal,
      highRisk,
      mediumRisk,
      recentAnomalies: anomalies.slice(0, 5),
    };
  }, [waterPredictions]);

  const welcome: Record<Role, string> = {
    tenant: "Everything about your home, in one calm space.",
    owner: "A clearer view of your properties and performance.",
    manager: "Your community, operations and residents at a glance.",
  };

  return (
    <div className="estate-page-content">
      <section className="estate-welcome">
        <div>
          <div className="estate-eyebrow">YOUR ESTATEOS WORKSPACE</div>
          <h1>Good day, {user.name.split(" ")[0]}.</h1>
          <p>{welcome[role]}</p>
          <div className="estate-welcome-date">
            <CalendarDays size={15} /> {formatDate()}
          </div>
        </div>

        <div className="estate-welcome-art">
          <div className="estate-art-circle estate-art-circle-one" />
          <div className="estate-art-circle estate-art-circle-two" />
          <div className="estate-art-house">
            <Building2 size={76} strokeWidth={1} />
          </div>
          <span>Thoughtful living. Better managed.</span>
        </div>
      </section>

      <section className="estate-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="estate-stat-card" key={stat.label}>
              <div className="estate-stat-top">
                <span>{stat.label}</span>
                <div className="estate-stat-icon">
                  <Icon size={19} />
                </div>
              </div>
              <strong>{stat.value}</strong>
              <small>{stat.note}</small>
            </article>
          );
        })}
      </section>

      {role === "manager" && communityStats.error && (
        <div className="estate-auth-error" role="alert">
          {communityStats.error}
        </div>
      )}

      {role !== "tenant" && (
        <section className="estate-panel">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">PROPERTY INTELLIGENCE</span>
              <h2>Community occupancy</h2>
              <p>Live figures from registered buildings and residents.</p>
            </div>
            <Building2 size={22} />
          </div>

          <div className="estate-stats-grid">
            {[
              ["Total units", communityStats.totalUnits],
              ["Occupied units", communityStats.occupiedUnits],
              ["Vacant units", communityStats.vacantUnits],
              ["Occupancy rate", `${communityStats.occupancyRate}%`],
            ].map(([label, value]) => (
              <article className="estate-stat-card" key={label}>
                <span>{label}</span>
                <strong>
                  {communityStats.loading ? "..." : value}
                </strong>
              </article>
            ))}
          </div>
        </section>
      )}

      {role !== "tenant" && (
        <section className="estate-panel estate-building-intelligence">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">BUILDING PERFORMANCE</span>
              <h2>Building-wise intelligence</h2>
              <p>Occupancy across your registered properties.</p>
            </div>
            <Building2 size={22} />
          </div>

          {communityStats.loading ? (
            <p className="estate-empty-state">Loading building data...</p>
          ) : buildingIntelligence.length === 0 ? (
            <p className="estate-empty-state">
              No buildings registered yet.
            </p>
          ) : (
            <div className="estate-building-list">
              {buildingIntelligence.map((building) => (
                <article className="estate-building-row" key={building.id}>
                  <div className="estate-building-info">
                    <div>
                      <h3>{building.name}</h3>
                      <p>
                        {building.occupiedUnits} occupied · {building.vacantUnits} vacant · {building.totalUnits} total
                      </p>
                    </div>
                    <strong>{building.occupancyRate}%</strong>
                  </div>

                  <div className="estate-building-progress">
                    <span
                      style={{ width: `${building.occupancyRate}%` }}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {role !== "tenant" && (
        <section className="estate-water-overview">
          <div className="estate-panel">
            <div className="estate-panel-heading">
              <div>
                <span className="estate-eyebrow">ESTATEOS INTELLIGENCE</span>
                <h2>Water monitoring overview</h2>
                <p>Saved predictions from your Water AI model.</p>
              </div>
              <Droplets size={25} />
            </div>

            {waterError && (
              <div className="estate-auth-error" role="alert">
                {waterError}
              </div>
            )}

            <div className="estate-stats-grid">
              {[
                {
                  label: "Total predictions",
                  value: waterLoading ? "—" : String(waterStats.total),
                  note: "Saved model readings",
                  icon: Activity,
                },
                {
                  label: "Anomalies detected",
                  value: waterLoading ? "—" : String(waterStats.anomalies),
                  note: "Unusual readings",
                  icon: ShieldCheck,
                },
                {
                  label: "Normal readings",
                  value: waterLoading ? "—" : String(waterStats.normal),
                  note: "Classified as normal",
                  icon: CheckCircle2,
                },
                {
                  label: "High-risk alerts",
                  value: waterLoading ? "—" : String(waterStats.highRisk),
                  note: `${waterStats.mediumRisk} medium-risk anomalies`,
                  icon: Bell,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <article className="estate-stat-card" key={item.label}>
                    <div className="estate-stat-top">
                      <span>{item.label}</span>
                      <div className="estate-stat-icon">
                        <Icon size={19} />
                      </div>
                    </div>
                    <strong>{item.value}</strong>
                    <small>{item.note}</small>
                  </article>
                );
              })}
            </div>

            <div className="estate-panel-heading estate-water-heading">
              <div>
                <span className="estate-eyebrow">MODEL ALERTS</span>
                <h2>Recent water anomalies</h2>
              </div>

              <button
                className="estate-text-button"
                onClick={() => onNavigate("Water Analytics")}
              >
                View analytics <ArrowUpRight size={15} />
              </button>
            </div>

            {waterLoading ? (
              <div className="estate-empty-state">
                <p>Loading saved Water AI predictions...</p>
              </div>
            ) : waterStats.recentAnomalies.length > 0 ? (
              <div className="estate-activity-list">
                {waterStats.recentAnomalies.map((item) => (
                  <div className="estate-activity-row" key={item.id}>
                    <div className="estate-activity-symbol">
                      <Droplets size={19} />
                    </div>

                    <div className="estate-activity-info">
                      <strong>{item.apartment_id}</strong>
                      <span>
                        Daily consumption: {item.daily_consumption}
                      </span>
                    </div>

                    <div className="estate-activity-meta">
                      <span
                        className={`estate-status ${statusClass(item.risk_level)}`}
                      >
                        {item.risk_level} risk
                      </span>
                      <small>
                        {new Date(item.created_at).toLocaleString("en-IN")}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="estate-empty-state">
                <div><CheckCircle2 size={25} /></div>
                <h3>
                  {waterStats.total === 0
                    ? "No saved predictions yet"
                    : "No anomalies detected"}
                </h3>
                <p>
                  {waterStats.total === 0
                    ? "Run a Water AI prediction to start monitoring water usage."
                    : "Your saved predictions currently contain no anomalous readings."}
                </p>
              </div>
            )}

            <button
              className="estate-primary-button estate-water-action"
              onClick={() => onNavigate("Water AI")}
            >
              <Droplets size={17} /> Open Water AI
            </button>
          </div>
        </section>
      )}

      {role !== "tenant" && (
        <section className="estate-panel estate-maintenance-overview">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">OPERATIONS OVERVIEW</span>
              <h2>Maintenance performance</h2>
              <p>Live maintenance ticket statistics from Supabase.</p>
            </div>
            <Wrench size={22} />
          </div>

          <div className="estate-stats-grid">
            {[
              ["Total tickets", maintenanceStats.total],
              ["Open requests", maintenanceStats.open],
              ["In progress", maintenanceStats.inProgress],
              ["Completed", maintenanceStats.completed],
            ].map(([label, value]) => (
              <article className="estate-stat-card" key={label}>
                <span>{label}</span>
                <strong>
                  {maintenanceStats.loading ? "..." : value}
                </strong>
              </article>
            ))}
          </div>

          {maintenanceStats.error && (
            <p className="estate-error" role="alert">
              {maintenanceStats.error}
            </p>
          )}
        </section>
      )}

      {role !== "tenant" && (
        <section className="estate-panel estate-maintenance-overview">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">WORKFORCE INTELLIGENCE</span>
              <h2>Technician workload</h2>
              <p>Technician availability and maintenance assignments.</p>
            </div>
            <Users size={22} />
          </div>

          <div className="estate-stats-grid">
            {[
              ["Total technicians", technicianStats.total],
              ["Available", technicianStats.available],
              ["Assigned", technicianStats.assigned],
              ["In progress", technicianStats.inProgress],
              ["Completed", technicianStats.completed],
              ["Unassigned tickets", technicianStats.unassigned],
            ].map(([label, value]) => (
              <article className="estate-stat-card" key={label}>
                <span>{label}</span>
                <strong>
                  {technicianStats.loading ? "..." : value}
                </strong>
              </article>
            ))}
          </div>

          {technicianStats.error && (
            <p className="estate-error" role="alert">
              {technicianStats.error}
            </p>
          )}
        </section>
      )}

      {role !== "tenant" && (
        <section className="estate-panel estate-operations-health">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">ESTATEOS INTELLIGENCE</span>
              <h2>Community operations health</h2>
              <p>A consolidated view of your community operations.</p>
            </div>
            <Activity size={22} />
          </div>

          <div className="estate-stats-grid">
            <article className="estate-stat-card">
              <span>Occupancy</span>
              <strong>
                {communityStats.loading ? "..." : `${communityStats.occupancyRate}%`}
              </strong>
              <small>Registered units occupied</small>
            </article>

            <article className="estate-stat-card">
              <span>Maintenance</span>
              <strong>
                {maintenanceStats.loading ? "..." : maintenanceStats.open}
              </strong>
              <small>Open maintenance tickets</small>
            </article>

            <article className="estate-stat-card">
              <span>Technicians</span>
              <strong>
                {technicianStats.loading ? "..." : technicianStats.available}
              </strong>
              <small>Recorded as available</small>
            </article>

            <article className="estate-stat-card">
              <span>Water anomalies</span>
              <strong>
                {waterLoading ? "..." : waterStats.anomalies}
              </strong>
              <small>Saved AI anomaly predictions</small>
            </article>
          </div>
          <p className="estate-operations-note">
            Operational summary, not a certified property-health score.
            Water anomalies are saved model predictions, not continuous live sensor monitoring.
          </p>
        </section>
      )}

      <section className="estate-content-grid">
        <div className="estate-panel estate-record-panel">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">YOUR WORKSPACE</span>
              <h2>Recent activity</h2>
            </div>

            <button
              className="estate-text-button"
              onClick={() =>
                onNavigate(
                  role === "tenant"
                    ? "Maintenance"
                    : role === "owner"
                      ? "Enquiries"
                      : "Maintenance"
                )
              }
            >
              View all <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="estate-activity-list">
            {recent.map((record) => (
              <button
                className="estate-activity-row"
                key={record.id}
                onClick={() => onSelect(record)}
              >
                <div className="estate-activity-symbol">
                  {record.category === "Payment" ? <CreditCard /> :
                    record.category === "Maintenance" ? <Wrench /> :
                    record.category === "Energy" ? <Zap /> :
                    record.category === "Enquiry" ? <Users /> : <Building2 />}
                </div>

                <div className="estate-activity-info">
                  <strong>{record.title}</strong>
                  <span>{record.subtitle}</span>
                </div>

                <div className="estate-activity-meta">
                  <span className={`estate-status ${statusClass(record.status)}`}>
                    {record.status}
                  </span>
                  <small>{record.date}</small>
                </div>

                <ChevronRight size={17} className="estate-row-arrow" />
              </button>
            ))}

            {recent.length === 0 && (
              <div className="estate-empty-state">
                <p>No recent activity yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="estate-side-column">
          <div className="estate-panel estate-assistant-card">
            <div className="estate-assistant-icon">
              <Sparkles size={21} />
            </div>
            <span className="estate-eyebrow">ESTATEOS INTELLIGENCE</span>
            <h2>A smarter way to manage your space.</h2>
            <p>
              Explore property insights, maintenance activity and useful community information.
            </p>
            <button
              onClick={() =>
                onNavigate(
                  role === "owner"
                    ? "Analytics"
                    : role === "manager"
                      ? "Energy"
                      : "My Properties"
                )
              }
            >
              Explore insights <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="estate-panel estate-quick-panel">
            <div className="estate-panel-heading">
              <div>
                <span className="estate-eyebrow">SHORTCUTS</span>
                <h2>Quick access</h2>
              </div>
            </div>

            {(
              [
                "Maintenance",
                "Documents",
                role === "tenant" ? "Payments" : "Analytics",
              ] as Page[]
            ).map((item) => (
              <button key={item} onClick={() => onNavigate(item)}>
                {item === "Maintenance" ? <Wrench size={17} /> :
                  item === "Documents" ? <FileText size={17} /> : <Wallet size={17} />}
                {item}
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="estate-bottom-note">
        <ShieldCheck size={18} />
        <div>
          <strong>Your space. Your information.</strong>
          <span>
            EstateOS keeps your property operations organised in one place.
          </span>
        </div>
        <span className="estate-demo-label">DEMO WORKSPACE</span>
      </section>
    </div>
  );
}

function ModulePage({
  page,
  records,
  role,
  onAdd,
  onSelect,
}: {
  page: Page;
  records: RecordItem[];
  role: Role;
  onAdd: () => void;
  onSelect: (record: RecordItem) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const descriptions: Partial<Record<Page, string>> = {
    "My Properties": "A considered view of the spaces connected to your account.",
    Payments: "Track rent, payments and financial activity.",
    "Rent Payments": "Track monthly rent dues and payment history.",
    "Rent Management": "Manage rental agreements, lease dates and rent terms.",
    Maintenance: "Keep maintenance requests and work orders moving.",
    Documents: "Your property documents, organised in one place.",
    Enquiries: "Stay on top of prospective tenant conversations.",
    Tenants: "Manage your tenant relationships and occupancy.",
    Buildings: "Your community buildings and property inventory.",
    Residents: "A directory of your community residents.",
    Visitors: "Visitor activity and access requests.",
    Amenities: "Shared spaces and community facilities.",
    Energy: "Utility monitoring and sustainability insights.",
    Analytics: "A clear overview of property performance.",
    Settings: "Manage your workspace preferences.",
  };

  const pageRecords = useMemo(() => {
    const types = allowedCategories[page];

    let result = types.length
      ? records.filter((record) => types.includes(record.category))
      : records;

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter((record) =>
        `${record.title} ${record.subtitle} ${record.status} ${record.description}`
          .toLowerCase()
          .includes(query)
      );
    }

    if (filter !== "All") {
      result = result.filter((record) => record.status === filter);
    }

    return result;
  }, [records, page, search, filter]);

  if (page === "Analytics") {
    const propertyCount = records.filter(
      (r) => r.category === "Property"
    ).length;

    const occupied = records.filter(
      (r) => r.status === "Occupied"
    ).length;

    const workOrders = records.filter(
      (r) => r.category === "Maintenance" && r.status !== "Resolved"
    ).length;

    const payments = records.filter(
      (r) => r.category === "Payment"
    ).length;

    return (
      <div className="estate-page-content">
        <PageHeading
          title="Property insights"
          subtitle="A clearer view of your portfolio performance."
        />

        <div className="estate-analytics-grid">
          {[
            [
              "Properties / buildings",
              String(records.filter((r) =>
                ["Property", "Building"].includes(r.category)
              ).length),
              "Records in this workspace",
            ],
            ["Occupied records", String(occupied), "Marked as occupied"],
            ["Payments recorded", String(payments), "Payment records"],
            ["Open maintenance", String(workOrders), "Unresolved work orders"],
          ].map(([label, value, note]) => (
            <div className="estate-analytics-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small>{note}</small>
            </div>
          ))}
        </div>

        <div className="estate-panel estate-insight-panel">
          <div className="estate-panel-heading">
            <div>
              <span className="estate-eyebrow">WORKSPACE NOTE</span>
              <h2>Performance overview</h2>
            </div>
            <Activity size={20} />
          </div>

          <p>
            These figures are calculated from records stored in this browser.
            Connect a backend to support shared reporting and live operational analytics.
          </p>
          <small>{propertyCount} property/building records currently stored.</small>
        </div>
      </div>
    );
  }

  if (page === "Settings") {
    return (
      <div className="estate-page-content">
        <PageHeading
          title="Workspace settings"
          subtitle="Your account and workspace preferences."
        />

        <div className="estate-panel estate-settings-panel">
          <div className="estate-setting-row">
            <div>
              <strong>Workspace appearance</strong>
              <span>Forest green and warm cream theme</span>
            </div>
            <span className="estate-status estate-status-success">Active</span>
          </div>

          <div className="estate-setting-row">
            <div>
              <strong>Account security</strong>
              <span>Supabase authentication</span>
            </div>
            <ShieldCheck size={20} />
          </div>

          <div className="estate-setting-row">
            <div>
              <strong>Notifications</strong>
              <span>View activity notifications from the top bar</span>
            </div>
            <Bell size={20} />
          </div>

          <div className="estate-setting-row">
            <div>
              <strong>Workspace role</strong>
              <span>{roleLabels[role]}</span>
            </div>
            <Users size={20} />
          </div>
        </div>
      </div>
    );
  }const paymentRecords = records.filter(
  (record) => record.category === "Payment"
);

const getAmount = (record: RecordItem) =>
  Number((record.amount || "0").replace(/[^\d.]/g, "")) || 0;

const totalPaid = paymentRecords
  .filter((record) => record.status.toLowerCase() === "paid")
  .reduce((sum, record) => sum + getAmount(record), 0);

const totalPending = paymentRecords
  .filter((record) => record.status.toLowerCase() === "pending")
  .reduce((sum, record) => sum + getAmount(record), 0);

const totalOverdue = paymentRecords
  .filter((record) => record.status.toLowerCase() === "overdue")
  .reduce((sum, record) => sum + getAmount(record), 0);

const formatRupees = (amount: number) =>
  `₹${amount.toLocaleString("en-IN")}`;

  const addConfig = getAddConfig(role, page);

  const statuses = [...new Set(
    records
      .filter((record) => allowedCategories[page].includes(record.category))
      .map((record) => record.status)
  )];

  return (
    <div className="estate-page-content">
      <PageHeading
        title={page}
        subtitle={descriptions[page] || "Manage your property workspace."}
      />

      {page === "Payments" && (
        <div className="estate-analytics-grid">
          <div className="estate-analytics-card">
            <span>Total paid</span>
            <strong>{formatRupees(totalPaid)}</strong>
            <small>Successfully recorded payments</small>
          </div>
          <div className="estate-analytics-card">
            <span>Pending amount</span>
            <strong>{formatRupees(totalPending)}</strong>
            <small>Awaiting payment</small>
          </div>
          <div className="estate-analytics-card">
            <span>Overdue amount</span>
            <strong>{formatRupees(totalOverdue)}</strong>
            <small>Past-due payments</small>
          </div>
        </div>
      )}

      <div className="estate-module-toolbar">
        <div className="estate-search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${page.toLowerCase()}...`}
          />

          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>

        {addConfig && (
          <button className="estate-primary-button" onClick={onAdd}>
            <Plus size={17} /> {addConfig.button}
          </button>
        )}
      </div>

      <div className="estate-record-grid">
        {pageRecords.map((record) => (
          <button
            className="estate-record-card"
            key={record.id}
            onClick={() => onSelect(record)}
          >
            <div className="estate-record-card-top">
              <div className="estate-record-icon">
                {record.category === "Payment" ? <Wallet /> :
                  record.category === "Maintenance" ? <Wrench /> :
                  record.category === "Document" ? <FileText /> :
                  record.category === "Energy" ? <Zap /> :
                  record.category === "Visitor" ? <ShieldCheck /> :
                  ["Resident", "Tenant"].includes(record.category) ? <Users /> :
                  record.category === "Amenity" ? <Sparkles /> : <Building2 />}
              </div>

              <span className={`estate-status ${statusClass(record.status)}`}>
                {record.status}
              </span>
            </div>

            <h3>{record.title}</h3>
            <p>{record.subtitle}</p>

            <div className="estate-record-footer">
              <span>{record.date}</span>
              {record.amount && <strong>{record.amount}</strong>}
              <ChevronRight size={17} />
            </div>
          </button>
        ))}
      </div>

      {pageRecords.length === 0 && (
        <div className="estate-empty-state">
          <div><Search size={25} /></div>

          <h3>
            {search || filter !== "All"
              ? "No matching records"
              : `No ${page.toLowerCase()} added yet`}
          </h3>

          <p>
            {search || filter !== "All"
              ? "Try another search or clear your filters."
              : addConfig
                ? `Start by using the ${addConfig.button} button.`
                : "Records will appear here when they become available."}
          </p>

          <button onClick={() => { setSearch(""); setFilter("All"); }}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export default function Portal({ onExit }: PortalProps) {
  const [user, setUser] = useState<User | null>(null);

  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authRole, setAuthRole] = useState<Role>("tenant");
  const [authError, setAuthError] = useState("");

  const [resetMode, setResetMode] = useState(
    window.location.pathname === "/reset-password"
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [page, setPage] = useState<Page>("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationRead, setNotificationRead] = useState(false);

  const [detail, setDetail] = useState<RecordItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [selectedFileName, setSelectedFileName] = useState("");
  const [records, setRecords] = useState<RecordItem[]>([]);
  const recordLoadPromises = useRef<Map<string, Promise<PortalRecord[]>>>(new Map());

  async function refreshRecords(userId: string, userRole: Role) {
    let pending = recordLoadPromises.current.get(userId);

    if (!pending) {
      pending = (async () => {
        let saved = await loadPortalRecords(userId);

        if (saved.length === 0) {
          const samples = initialRecords[userRole];

          for (const sample of samples) {
            await createPortalRecord(userId, {
              title: sample.title,
              subtitle: sample.subtitle,
              status: sample.status,
              category: sample.category,
              amount: sample.amount,
              description: sample.description,
            });
          }

          saved = await loadPortalRecords(userId);
        }

        return saved;
      })();

      recordLoadPromises.current.set(userId, pending);
    }

    try {
      const saved = await pending;
      setRecords(saved.map((item) => ({ ...item })));
    } finally {
      recordLoadPromises.current.delete(userId);
    }
  }

  useEffect(() => {
    let active = true;

    if (window.location.pathname === "/reset-password") {
      const handleRecovery = async () => {
        const { data, error } = await supabase.auth.getSession();

        if (!active) return;

        if (error) {
          setAuthError(error.message);
          return;
        }

        if (data.session) {
          setResetMode(true);
          setAuthMode("login");
        }
      };

      void handleRecovery().catch((error: unknown) => {
        if (!active) return;
        setAuthError(
          error instanceof Error
            ? error.message
            : "Could not verify the password recovery session."
        );
      });
    }

    if (window.location.pathname !== "/reset-password") {
      getCurrentProfile()
        .then(async (profile) => {
          if (!active || !profile) return;

          const account: User = {
            id: profile.id,
            name: profile.full_name,
            email: "",
            role: profile.role,
          };

          setUser(account);
          await refreshRecords(profile.id, profile.role);
        })
        .catch((error) => console.error("Could not restore session:", error));
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setResetMode(true);
        setAuthMode("login");
        setResetMessage("");
        setAuthError("");
        setUser(null);
        return;
      }

      if (!session) {
        setUser(null);
        setRecords([]);
        return;
      }

      void supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", session.user.id)
        .single()
        .then(async ({ data, error }) => {
          if (!active || error || !data) return;

          const account: User = {
            id: data.id,
            name: data.full_name,
            email: session.user.email || "",
            role: data.role as Role,
          };

          setUser(account);

          try {
            await refreshRecords(account.id, account.role);
          } catch (loadError) {
            console.error("Could not load portal records:", loadError);
            setAuthError(
              loadError instanceof Error
                ? loadError.message
                : "Could not load workspace records."
            );
          }
        });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const role = user?.role || "tenant";
  const menus = roleMenus[role];

  async function login() {
    setAuthError("");
    setResetMessage("");

    try {
      const result = await signIn(authEmail.trim(), authPassword);
      const profile = await getCurrentProfile();

      if (!profile) {
        throw new Error(
          "Your account profile was not found. Please contact the administrator."
        );
      }

      setUser({
        id: profile.id,
        name: profile.full_name || authEmail,
        email: result.user.email || authEmail,
        role: profile.role,
      });

      await refreshRecords(profile.id, profile.role);
      setAuthPassword("");
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again."
      );
    }
  }

  async function signup() {
    setAuthError("");
    setResetMessage("");

    if (!authName.trim() || !authEmail.trim() || !authPassword) {
      setAuthError("Please complete all required fields.");
      return;
    }

    if (authRole === "manager") {
      setAuthError(
        "Community Manager accounts require administrator approval. Please register as a tenant or owner."
      );
      return;
    }

    if (authPassword.length < 8) {
      setAuthError("Password must contain at least 8 characters.");
      return;
    }

    try {
      const result = await signUp(
        authName.trim(),
        authEmail.trim(),
        authPassword,
        authRole === "owner" ? "owner" : "tenant"
      );

      if (!result.session) {
        setAuthError(
          "Your account has been created. Please confirm your email, then return here and sign in."
        );
        return;
      }

      const profile = await getCurrentProfile();

      if (!profile) {
        throw new Error(
          "Your account was created, but the profile could not be loaded. Please sign in again."
        );
      }

      setUser({
        id: profile.id,
        name: profile.full_name || authName,
        email: result.user?.email || authEmail,
        role: profile.role,
      });

      await refreshRecords(profile.id, profile.role);
      setAuthPassword("");
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again."
      );
    }
  }

  async function logout() {
    try {
      await signOut();
      setUser(null);
      setAuthPassword("");
      setAuthError("");
      setResetMessage("");
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Unable to sign out."
      );
    }
  }

  async function requestPasswordReset() {
    setAuthError("");
    setResetMessage("");

    if (!authEmail.trim()) {
      setAuthError("Please enter your email address first.");
      return;
    }

    try {
      setAuthBusy(true);
      await sendPasswordReset(authEmail.trim());

      setResetMessage(
        "If an account exists for this email, a password reset link has been sent. Please check your inbox."
      );
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Unable to send the reset email. Please try again."
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function saveNewPassword() {
    setAuthError("");
    setResetMessage("");

    if (newPassword.length < 8) {
      setAuthError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAuthError("The passwords do not match.");
      return;
    }

    try {
      setAuthBusy(true);
      await updatePassword(newPassword);
      await signOut();

      setNewPassword("");
      setConfirmNewPassword("");
      setAuthPassword("");
      setResetMode(false);
      setAuthMode("login");

      window.history.replaceState({}, document.title, "/");

      setResetMessage(
        "Your password has been updated successfully. Please sign in with your new password."
      );
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Please try again."
      );
    } finally {
      setAuthBusy(false);
    }
  }

  function resetAddForm() {
    setAddOpen(false);
    setEditingId(null);
    setFormValues({});
    setSelectedFileName("");
  }

  function openAddForm() {
    setEditingId(null);
    setFormValues({});
    setSelectedFileName("");
    setAuthError("");
    setAddOpen(true);
  }

  function openEditForm(record: RecordItem) {
    const config = getAddConfig(role, page);
    if (!config) return;

    const values: Record<string, string> = {};

    config.fields.forEach((field) => {
      if (field.name === "title" || field.name === "name") {
        values[field.name] = record.title;
      } else if (field.name === "description") {
        values[field.name] = record.description;
      } else if (field.name === "amount" && record.amount) {
        values[field.name] = record.amount.replace(/[^\d.]/g, "");
      } else {
        const prefix = `${field.label}: `;
        const match = record.description
          .split("\n")
          .find((line) => line.startsWith(prefix));

        if (match) {
          values[field.name] = match.slice(prefix.length);
        }
      }
    });

    setDetail(null);
    setFormValues(values);
    setSelectedFileName("");
    setEditingId(record.id);
    setAuthError("");
    setAddOpen(true);
  }

  async function addRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) return;

    const config = getAddConfig(role, page);
    if (!config) return;

    const missing = config.fields.find((field) => {
      if (!field.required) return false;

      if (field.type === "file") {
        return !selectedFileName && editingId === null;
      }

      return !formValues[field.name]?.trim();
    });

    if (missing) {
      setAuthError(`Please complete: ${missing.label}`);
      return;
    }

    const title =
      formValues.title ||
      formValues.name ||
      formValues.meter ||
      formValues.documentType ||
      config.title;

    const subtitle = config.fields
      .filter((field) =>
        !["description", "file", "title", "name"].includes(field.name)
      )
      .map((field) =>
        formValues[field.name]
          ? `${field.label}: ${formValues[field.name]}`
          : ""
      )
      .filter(Boolean)
      .join(" · ");

    const amountValue = formValues.amount || formValues.rent;

    const descriptionParts = config.fields
      .filter((field) =>
        field.name !== "description" && field.name !== "file"
      )
      .map((field) =>
        `${field.label}: ${formValues[field.name] || "Not provided"}`
      );

    if (formValues.description) {
      descriptionParts.push(formValues.description);
    }

    if (selectedFileName) {
      descriptionParts.push(`Selected file: ${selectedFileName}`);
    }

    const previous =
      editingId === null
        ? null
        : records.find((item) => item.id === editingId);

    const record: RecordItem = {
      id: editingId ?? "",
      title,
      subtitle: subtitle || page,
      status:
        previous?.status ||
        (config.category === "Payment"
          ? (formValues.paymentStatus || "Pending")
          : config.category === "Document"
            ? "Available"
            : config.category === "Property" || config.category === "Amenity"
              ? formValues.availability || "Available"
              : config.category === "Building" || config.category === "Resident" || config.category === "Tenant"
                ? "Active"
                : "New"),
      category: config.category,
     date: formValues.date || previous?.date || today(),
      ...(amountValue
        ? { amount: `₹${Number(amountValue).toLocaleString("en-IN")}` }
        : {}),
      description: descriptionParts.join("\n"),
    };

    try {
      const saved =
        editingId === null
          ? await createPortalRecord(user.id, record)
          : await updatePortalRecord(user.id, {
              ...record,
              id: String(editingId),
            });

      const updated =
        editingId === null
          ? [saved, ...records]
          : records.map((item) => item.id === editingId ? saved : item);

      setRecords(updated);
      setAuthError("");
      resetAddForm();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not save this record."
      );
    }
  }

  async function updateRecord(record: RecordItem) {
    if (!user) return;

    try {
      const saved = await updatePortalRecord(user.id, {
        ...record,
        id: String(record.id),
      });

      setRecords((current) =>
        current.map((item) => item.id === record.id ? saved : item)
      );
      setDetail(saved);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not update this record."
      );
    }
  }

  async function deleteRecord(id: string | number) {
    if (!user) return;

    try {
      await deletePortalRecord(user.id, String(id));
      setRecords((current) => current.filter((item) => item.id !== id));
      setDetail(null);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not delete this record."
      );
    }
  }

  async function createDigitalTwinTicket(
    ticket: DigitalTwinTicketInput
  ): Promise<{ id: string | number }> {
    if (!user) throw new Error("Sign in before creating a digital twin ticket.");

    const saved = await createPortalRecord(user.id, ticket);
    setRecords((current) => [saved, ...current]);
    setAuthError("");
    return { id: saved.id };
  }

  async function updateDigitalTwinTicketStatus(
    recordId: string | number,
    status: string
  ): Promise<void> {
    if (!user) throw new Error("Sign in before updating a digital twin ticket.");

    const record = records.find((item) => String(item.id) === String(recordId));
    if (!record) throw new Error("The digital twin ticket could not be found.");

    const saved = await updatePortalRecord(user.id, {
      ...record,
      id: String(recordId),
      status,
    });

    setRecords((current) =>
      current.map((item) => String(item.id) === String(recordId) ? saved : item)
    );
    setDetail((current) =>
      current && String(current.id) === String(recordId) ? saved : current
    );
  }

  function navigate(nextPage: Page) {
    setPage(nextPage);
    setSidebarOpen(false);
    setDetail(null);
    setNotificationsOpen(false);
    setAuthError("");
  }

  if (!user || resetMode) {
    return (
      <div className="estate-auth-shell">
        <div className="estate-auth-left">
          <button className="estate-back-link" onClick={onExit}>
            <ArrowLeft size={16} /> Back to EstateOS
          </button>

          <div className="estate-brand estate-auth-brand">
            <div className="estate-brand-mark">
              <Building2 size={22} />
            </div>
            <span>estate<span>os</span></span>
          </div>

          <div className="estate-auth-copy">
            <span className="estate-eyebrow">
              A BETTER WAY TO LIVE AND MANAGE
            </span>

            <h1>
              Space to live.
              <br />
              <em>Room to grow.</em>
            </h1>

            <p>
              Your property, community and everyday operations — thoughtfully connected.
            </p>
          </div>

          <div className="estate-auth-illustration">
            <div className="estate-auth-building">
              <div /><div /><div /><div /><div /><div />
            </div>
            <div className="estate-auth-ground" />
          </div>

          <div className="estate-auth-footer">
            A more considered property experience.
          </div>
        </div>

        <div className="estate-auth-right">
          <form
            className="estate-auth-card"
            onSubmit={(event) => {
              event.preventDefault();

              if (resetMode) {
                void saveNewPassword();
              } else if (authMode === "login") {
                void login();
              } else {
                void signup();
              }
            }}
          >
            <span className="estate-eyebrow">
              {resetMode
                ? "ACCOUNT RECOVERY"
                : authMode === "login"
                  ? "WELCOME BACK"
                  : "GET STARTED"}
            </span>

            <h2>
              {resetMode
                ? "Create a new password."
                : authMode === "login"
                  ? "Sign in to your space."
                  : "Create your account."}
            </h2>

            <p>
              {resetMode
                ? "Choose a new password to secure your EstateOS account."
                : authMode === "login"
                  ? "Your EstateOS workspace is ready when you are."
                  : "Join your property workspace in a few simple steps."}
            </p>

            {!resetMode && (
              <>
                {authMode === "signup" && (
                  <>
                    <label>Full name</label>
                    <input
                      value={authName}
                      onChange={(event) => setAuthName(event.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      required
                    />
                  </>
                )}

                <label>Email address</label>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(event) => setAuthEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />

                <label>Password</label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(event) => setAuthPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    authMode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  minLength={8}
                  required
                />

                {authMode === "login" && (
                  <button
                    type="button"
                    className="estate-forgot-password"
                    disabled={authBusy}
                    onClick={() => {
                      void requestPasswordReset();
                    }}
                  >
                    {authBusy ? "Sending reset link..." : "Forgot password?"}
                  </button>
                )}

                {authMode === "signup" && (
                  <>
                    <label>Choose your workspace</label>

                    <div className="estate-role-options">
                      {([
                        ["tenant", "Tenant / Renter", Home],
                        ["owner", "Property Owner", Building2],
                        ["manager", "Community Manager", Users],
                      ] as const).map(([value, label, Icon]) => (
                        <button
                          type="button"
                          className={
                            authRole === value
                              ? "estate-role-option selected"
                              : "estate-role-option"
                          }
                          key={value}
                          onClick={() => setAuthRole(value)}
                        >
                          <Icon size={17} />
                          <span>{label}</span>
                          {authRole === value && <Check size={15} />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {resetMode && (
              <>
                <label>New password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <label>Confirm new password</label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(event) =>
                    setConfirmNewPassword(event.target.value)
                  }
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </>
            )}

            {authError && (
              <div className="estate-auth-error" role="alert">
                {authError}
              </div>
            )}

            {resetMessage && (
              <div className="estate-auth-success" role="status">
                {resetMessage}
              </div>
            )}

            <button
              className="estate-auth-submit"
              type="submit"
              disabled={authBusy}
            >
              {authBusy
                ? "Please wait..."
                : resetMode
                  ? "Update password"
                  : authMode === "login"
                    ? "Sign in"
                    : "Create account"}

              {!authBusy && <ArrowUpRight size={17} />}
            </button>

            <div className="estate-auth-switch">
              {resetMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setAuthError("");
                    setResetMessage("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                    window.history.replaceState({}, document.title, "/");
                  }}
                >
                  <ArrowLeft size={14} /> Back to sign in
                </button>
              ) : (
                <>
                  {authMode === "login"
                    ? "New to EstateOS?"
                    : "Already have an account?"}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode(
                        authMode === "login" ? "signup" : "login"
                      );
                      setAuthError("");
                      setResetMessage("");
                    }}
                  >
                    {authMode === "login"
                      ? "Create account"
                      : "Sign in"}
                  </button>
                </>
              )}
            </div>

            <div className="estate-auth-disclaimer">
              Demo prototype · Do not use real passwords or sensitive personal information.
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="estate-portal">
      {sidebarOpen && (
        <button
          className="estate-mobile-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`estate-sidebar ${
          sidebarOpen ? "estate-sidebar-open" : ""
        }`}
      >
        <div className="estate-sidebar-brand">
          <div className="estate-brand-mark">
            <Building2 size={21} />
          </div>

          <span>estate<span>os</span></span>

          <button
            className="estate-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="estate-workspace-label">WORKSPACE</div>

        <div className="estate-user-card">
          <div className="estate-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{user.name}</strong>
            <span>{roleLabels[role]}</span>
          </div>

          <ChevronDown size={15} />
        </div>

        <nav className="estate-nav">
          <span className="estate-nav-caption">MENU</span>

          {menus.map((item) => {
            const Icon = menuIcons[item];

            return (
              <button
                key={item}
                className={
                  page === item
                    ? "estate-nav-item active"
                    : "estate-nav-item"
                }
                onClick={() => navigate(item)}
              >
                <Icon size={18} />
                <span>{item}</span>
                {page === item && (
                  <span className="estate-nav-active-dot" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="estate-sidebar-bottom">
          <div className="estate-sidebar-help">
            <Sparkles size={19} />
            <strong>Made for better spaces.</strong>
            <span>
              Property operations, thoughtfully connected.
            </span>
          </div>

          <button className="estate-exit-button" onClick={onExit}>
            <ArrowLeft size={17} /> Back to public website
          </button>

          <button className="estate-logout-button" onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <main className="estate-main">
        <header className="estate-topbar">
          <div className="estate-topbar-left">
            <button
              className="estate-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            <div className="estate-breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={14} />
              <strong>{page}</strong>
            </div>
          </div>

          <div className="estate-topbar-right">
            <span className="estate-topbar-date">{formatDate()}</span>

            <div className="estate-notification-wrap">
              <button
                className="estate-notification-button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label="Notifications"
              >
                <Bell size={19} />
                {!notificationRead && <i />}
              </button>

              {notificationsOpen && (
                <div className="estate-notification-popover">
                  <div className="estate-notification-head">
                    <strong>Notifications</strong>
                    <button onClick={() => setNotificationRead(true)}>
                      Mark read
                    </button>
                  </div>

                  <div className="estate-notification-item">
                    <span className="estate-notification-dot" />
                    <div>
                      <strong>Welcome to EstateOS</strong>
                      <p>Your workspace is ready to explore.</p>
                      <small>Just now</small>
                    </div>
                  </div>

                  <div className="estate-notification-item">
                    <span className="estate-notification-dot muted" />
                    <div>
                      <strong>Demo data loaded</strong>
                      <p>
                        Sample records are available in your dashboard.
                      </p>
                      <small>Today</small>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="estate-topbar-profile">
              <div className="estate-avatar small">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span>{user.name.split(" ")[0]}</span>
            </div>
          </div>
        </header>

        {page === "Overview" ? (
          <Overview
            role={role}
            user={user}
            records={records}
            onNavigate={navigate}
            onSelect={setDetail}
          />
        ) : page === "Water AI" ? (
          <WaterAIIntelligence />
        ) : page === "Water Analytics" ? (
          <WaterAnalytics />
        ) : page === "Property Health" ? (
          <PropertyHealth userId={user.id} />
        ) : page === "Digital Property Passport" ? (
          <PropertyPassport />
        ) : page === "Community Simulator" ? (
          <Simulator />
        ) : page === "Energy" ? (
          <Energy />
        ) : page === "Property Matchmaker" ? (
          <PropertyMatchmaker role={role} />
        ) : page === "Resource Intelligence" ? (
          <ResourceIntelligence />
        ) : page === "Digital Twin" ? (
          <DigitalTwin
            records={records.map((record) => ({
              ...record,
              id: String(record.id),
            }))}
            onCreateTicket={createDigitalTwinTicket}
            onUpdateTicketStatus={updateDigitalTwinTicketStatus}
          />
        ) : page === "Buildings" && user ? (
          <BuildingRegistration role={user.role} />
        ) : page === "Residents" && user ? (
          <ResidentManagement role={user.role} />
        ) : page === "Visitors" && user ? (
          <VisitorManagement role={user.role} />
        ) : page === "Predictive Maintenance" ? (
          <PredictiveMaintenance userId={user.id} />
        ) : page === "Maintenance Analytics" && user ? (
          <MaintenanceAnalytics userId={user.id} />
        ) : page === "Technician Directory" && user ? (
          <TechnicianDirectory
            canManage={user.role === "owner" || user.role === "manager"}
          />
        ) : page === "Maintenance Assignments" && user ? (
          <MaintenanceAssignments />
        ) : page === "Documents" && user ? (
          <Documents role={user.role} />
        ) : page === "Announcements" && user ? (
          <Announcements role={user.role} />
        ) : page === "Rent Payments" && user ? (
          <RentPayments role={user.role} />
        ) : page === "Rent Management" && user ? (
          <RentManagement role={user.role} />
        ) : (
          <ModulePage
            page={page}
            records={records}
            role={role}
            onAdd={openAddForm}
            onSelect={setDetail}
          />
        )}

        <footer className="estate-footer">
          <span>ESTATEOS</span>
          <span>Property operations, thoughtfully connected.</span>
          <span>DEMO ENVIRONMENT</span>
        </footer>
      </main>

      {detail && (
        <div
          className="estate-modal-backdrop"
          onClick={() => setDetail(null)}
        >
          <div
            className="estate-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="estate-modal-header">
              <span className="estate-eyebrow">RECORD DETAILS</span>
              <button
                onClick={() => setDetail(null)}
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="estate-detail-icon">
              <Building2 size={25} />
            </div>

            <h2>{detail.title}</h2>
            <p className="estate-detail-subtitle">{detail.subtitle}</p>
            {role === "owner" && page === "Enquiries" && detail.category === "Enquiry" && (
  <div className="estate-detail-description">
    <strong>Buyer contact details</strong>
    <p>{detail.subtitle || "No contact details provided."}</p>
  </div>
)}

            <div className="estate-detail-meta">
              <span className={`estate-status ${statusClass(detail.status)}`}>
                {detail.status}
              </span>
              <span>{detail.date}</span>
            </div>

            <div className="estate-detail-description">
              {detail.description}
            </div>

            {detail.amount && (
              <div className="estate-detail-amount">
                <span>Amount</span>
                <strong>{detail.amount}</strong>
              </div>
            )}

            {detail.category === "Payment" && (
              <button
                type="button"
                className="estate-primary-button"
                onClick={() => window.print()}
              >
                <FileText size={17} /> Print Payment Receipt
              </button>
            )}

            <label>Update status</label>

            <select
              value={detail.status}
              onChange={(event) =>
                updateRecord({
                  ...detail,
                  status: event.target.value,
                })
              }
            >
              {(
  role === "owner" && page === "Enquiries" && detail.category === "Enquiry"
    ? ["New", "Contacted", "Interested", "Closed", "Rejected"]
    : [
        "New",
        "Active",
        "Paid",
        "Pending",
        "In Progress",
        "Resolved",
        "Attention",
        "Occupied",
        "Vacant",
        "Available",
        "Temporarily unavailable",
        "Under maintenance",
      ]
).map((status) => (
  <option key={status} value={status}>
    {status}
  </option>
))}
            </select>

            <div className="estate-detail-actions">
              {role === "owner" && page === "Enquiries" && detail.category === "Enquiry" && (
  <>
    <button
      type="button"
      className="estate-edit-button"
      disabled={detail.status !== "New"}
      onClick={() =>
        updateRecord({ ...detail, status: "Contacted" })
      }
    >
      Accept
    </button>

    <button
      type="button"
      className="estate-delete-button"
      disabled={detail.status !== "New"}
      onClick={() =>
        updateRecord({ ...detail, status: "Rejected" })
      }
    >
      Reject
    </button>
  </>
)}
              {getAddConfig(role, page)?.category === detail.category && (
                <button
                  className="estate-edit-button"
                  onClick={() => openEditForm(detail)}
                >
                  <Pencil size={16} /> Edit
                </button>
              )}

              <button
                className="estate-delete-button"
                onClick={() => deleteRecord(detail.id)}
              >
                <Trash2 size={16} /> Delete
              </button>

              <button
                className="estate-primary-button"
                onClick={() => setDetail(null)}
              >
                <CheckCircle2 size={17} /> Done
              </button>
            </div>
          </div>
        </div>
      )}

      {addOpen && (() => {
        const config = getAddConfig(role, page);
        if (!config) return null;

        return (
          <div
            className="estate-modal-backdrop"
            onClick={resetAddForm}
          >
            <form
              className="estate-detail-modal estate-add-modal"
              onSubmit={addRecord}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="estate-modal-header">
                <span className="estate-eyebrow">
                  ESTATEOS / {page.toUpperCase()}
                </span>

                <button
                  type="button"
                  onClick={resetAddForm}
                  aria-label="Close form"
                >
                  <X size={19} />
                </button>
              </div>

              <h2>
                {editingId === null
                  ? config.title
                  : `Edit ${page.toLowerCase()} record`}
              </h2>

              <p className="estate-detail-subtitle">
                Complete the information below to save it to your workspace.
              </p>

              <div className="estate-dynamic-form">
                {config.fields.map((field) => (
                  <label className="estate-form-field" key={field.name}>
                    <span>
                      {field.label}
                      {field.required && <strong> *</strong>}
                    </span>

                    {field.type === "textarea" ? (
                      <textarea
                        rows={4}
                        required={field.required}
                        value={formValues[field.name] || ""}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        onChange={(event) =>
                          setFormValues((current) => ({
                            ...current,
                            [field.name]: event.target.value,
                          }))
                        }
                      />
                    ) : field.type === "select" ? (
                      <select
                        required={field.required}
                        value={formValues[field.name] || ""}
                        onChange={(event) =>
                          setFormValues((current) => ({
                            ...current,
                            [field.name]: event.target.value,
                          }))
                        }
                      >
                        <option value="">
                          Select {field.label.toLowerCase()}
                        </option>

                        {field.options?.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "file" ? (
                      <>
                        <input
                          type="file"
                          required={
                            field.required && editingId === null
                          }
                          onChange={(event) =>
                            setSelectedFileName(
                              event.target.files?.[0]?.name || ""
                            )
                          }
                        />

                        {selectedFileName && (
                          <small className="estate-selected-file">
                            <CheckCircle2 size={14} />
                            {selectedFileName}
                          </small>
                        )}
                      </>
                    ) : (
                      <input
                        type={field.type || "text"}
                        required={field.required}
                        min={field.type === "number" ? "0" : undefined}
                        value={formValues[field.name] || ""}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        onChange={(event) =>
                          setFormValues((current) => ({
                            ...current,
                            [field.name]: event.target.value,
                          }))
                        }
                      />
                    )}
                  </label>
                ))}
              </div>

              {authError && (
                <div className="estate-auth-error" role="alert">
                  {authError}
                </div>
              )}

              <div className="estate-detail-actions">
                <button
                  type="button"
                  className="estate-edit-button"
                  onClick={resetAddForm}
                >
                  Cancel
                </button>

                <button
                  className="estate-primary-button"
                  type="submit"
                >
                  <CheckCircle2 size={17} />
                  {editingId === null ? "Save record" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}







