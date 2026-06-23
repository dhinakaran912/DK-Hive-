import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Server,
  Database,
  Cpu,
  Layers,
  Lock,
  Shield,
  ArrowRight,
  Terminal,
  Search,
  MessageSquare,
  Check,
  ChevronRight,
  Code,
  Copy,
  ExternalLink,
  Activity,
  AlertCircle,
  AlertTriangle,
  FileText,
  User,
  ShoppingBag,
  ShoppingCart,
  CreditCard,
  Settings,
  X,
  Play,
  RotateCcw,
  Star,
  Heart,
  Mail,
  Headphones,
  Watch,
  Zap,
  Home,
  Sparkles,
  List,
  Grid,
  Filter,
  ArrowUpDown,
  SlidersHorizontal,
  ChevronLeft,
  RefreshCw,
  CheckCircle,
  CheckCircle2,
  Landmark,
  Minus,
  Plus,
  Trash2,
  Edit,
  PlusCircle,
  Users,
  TrendingUp,
  FolderOpen,
  Package,
  BarChart3,
  UserCheck,
  Award
} from "lucide-react";
import AdminDashboardTab from "./components/AdminDashboardTab";

// Types
interface CollectionField {
  name: string;
  type: string;
  desc: string;
}

interface Collection {
  name: string;
  description: string;
  indexes: string[];
  fields: CollectionField[];
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

// Sidebar/Tab Options
type Tab = "diagram" | "explorer" | "database" | "api" | "assistant" | "homepage" | "admin";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("diagram");
  const [dbData, setDbData] = useState<{ database: string; collections: Collection[] } | null>(null);
  const [loadingDb, setLoadingDb] = useState(false);

  // System Diagram selection State
  const [selectedNode, setSelectedNode] = useState<string>("gateway");

  // Code Explorer States
  const [selectedFolder, setSelectedFolder] = useState<"frontend" | "backend">("frontend");
  const [selectedFile, setSelectedFile] = useState<string>("frontend/pages/index.tsx");
  const [fileContent, setFileContent] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState<boolean>(false);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);

  // Database Simulator Mongoose Query presets
  const [selectedDbCollection, setSelectedDbCollection] = useState<string>("products");
  const [selectedQueryPreset, setSelectedQueryPreset] = useState<string>("vector_search");
  const [simulatedQueryResult, setSimulatedQueryResult] = useState<any>(null);
  const [loadingQuery, setLoadingQuery] = useState<boolean>(false);

  // API Playground States
  const [selectedApiEndpoint, setSelectedApiEndpoint] = useState<string>("/api/products/search");
  const [selectedApiMethod, setSelectedApiMethod] = useState<"GET" | "POST" | "PATCH">("GET");
  const [apiPayload, setApiPayload] = useState<string>('{\n  "query": "smart smartwatch with GPS track"\n}');
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [loadingApi, setLoadingApi] = useState<boolean>(false);

  // Gemini Assistant States
  const [chatInput, setChatInput] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: "Greetings, Colleague! I am the DK Hive Senior Full-Stack Architect AI. I've designed the systems, cryptographic integrations, and data flows for this implementation. Ask me any question about our architecture, scale strategy, or checkout pipelines!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [loadingChat, setLoadingChat] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Fetch Database collection models from custom Express server
  useEffect(() => {
    setLoadingDb(true);
    fetch("/api/architecture/database")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setDbData({ database: data.database, collections: data.collections });
        }
      })
      .catch((err) => console.error("Database schema fetch failure:", err))
      .finally(() => setLoadingDb(false));
  }, []);

  // Fetch File Blueprints on file selection
  useEffect(() => {
    setLoadingFile(true);
    fetch(`/api/architecture/file-contents?path=${encodeURIComponent(selectedFile)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setFileContent(data.content);
        }
      })
      .catch((err) => console.error("File details load failure:", err))
      .finally(() => setLoadingFile(false));
  }, [selectedFile]);

  // Scroll to bottom of AI chat window
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, loadingChat]);

  // Handler: Copy code to clipboard
  const copyCodeToClipboard = () => {
    navigator.clipboard.writeText(fileContent);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  // Handler: Trigger DB query simulation locally
  const runSimulatedQueryPreset = () => {
    setLoadingQuery(true);
    // Simulate execution speed
    setTimeout(() => {
      let output: any = {};
      const dateNow = new Date().toISOString();

      if (selectedQueryPreset === "vector_search") {
        output = {
          command: "db.products.aggregate([\n  {\n    $vectorSearch: {\n      index: 'ProductSearchIndex',\n      path: 'embedding',\n      queryVector: [0.0125, -0.0418, 0.9122, ... /* 1536 float values */],\n      numCandidates: 100,\n      limit: 3\n    }\n  }\n])",
          latencyMs: 38,
          status: "SUCCESS (INDEX HIT)",
          results: [
            {
              _id: "65f8a2bf1944e91230101a01",
              name: "Smart Watch Active Pro",
              sku: "SC-AI-PRO-1",
              price: 8990,
              stock: 12,
              score: 0.9412
            },
            {
              _id: "65f8a2bf1944e91230101a02",
              name: "GPS Tracking Fitness Band",
              sku: "SC-AI-BAND-2",
              price: 3200,
              stock: 45,
              score: 0.8123
            }
          ]
        };
      } else if (selectedQueryPreset === "find_by_role") {
        output = {
          command: "db.users.find({ role: 'admin' }).select('-password')",
          latencyMs: 8,
          status: "SUCCESS (COLLSCAN/IXSCAN)",
          results: [
            {
              _id: "65f8a2bf1944e912301019a2",
              name: "DK Hive System Principal Admin",
              email: "admin@dkhive.com",
              role: "admin",
              createdAt: "2026-03-12T04:-8:15.000Z"
            }
          ]
        };
      } else if (selectedQueryPreset === "insert_order") {
        output = {
          command: "db.orders.insertOne({\n  userRef: ObjectId('65f8a2bf...'),\n  items: [{ productRef: ObjectId('...'), qty: 1 }],\n  totalAmount: 8990,\n  status: 'pending',\n  razorpayOrderId: 'order_PROD8123891'\n})",
          latencyMs: 14,
          status: "SUCCESS (WRITE OK)",
          insertedId: "65f8a2bf1944e9123490aa18",
          acknowledged: true
        };
      } else if (selectedQueryPreset === "aggregate_revs") {
        output = {
          command: "db.reviews.aggregate([\n  { $match: { productRef: ObjectId('65f8a2bf1944e91230101a01') } },\n  { $group: { _id: '$sentiment', count: { $sum: 1 }, avgRating: { $avg: '$rating' } } }\n])",
          latencyMs: 19,
          status: "SUCCESS",
          results: [
            { _id: "positive", count: 18, avgRating: 4.8 },
            { _id: "neutral", count: 2, avgRating: 3.0 },
            { _id: "negative", count: 1, avgRating: 1.0 }
          ]
        };
      } else if (selectedQueryPreset === "categories_tree") {
        output = {
          command: "db.categories.aggregate([\n  { $match: { parentCategoryRef: null } },\n  { $lookup: {\n      from: 'categories',\n      localField: '_id',\n      foreignField: 'parentCategoryRef',\n      as: 'subcategories'\n    }\n  }\n])",
          latencyMs: 12,
          status: "SUCCESS (INDEX SCAN)",
          results: [
            {
              _id: "65f8a2bf1944e91230102b01",
              name: "Wearable Tech",
              slug: "wearable-tech",
              subcategories: [
                { _id: "65f8a2bf1944e91230102b02", name: "Smartwatches", slug: "smartwatches" },
                { _id: "65f8a2bf1944e91230102b03", name: "Fitness Trackers", slug: "fitness-trackers" }
              ]
            }
          ]
        };
      } else if (selectedQueryPreset === "wishlist_find") {
        output = {
          command: "db.wishlists.findOne({ userRef: ObjectId('65f8a2bf1944e912301019a2') }).populate('products')",
          latencyMs: 7,
          status: "SUCCESS (SKIPPED SCAN / ID KEY)",
          results: {
            _id: "65f8a2bf1944e9123101c010",
            userRef: "65f8a2bf1944e912301019a2",
            products: [
              { _id: "65f8a2bf1944e91230101a01", name: "Smart Watch Active Pro", sku: "SC-AI-PRO-1", price: 8990 }
            ],
            updatedAt: dateNow
          }
        };
      } else if (selectedQueryPreset === "coupon_validate") {
        output = {
          command: "db.coupons.findOne({ code: 'SMARTCHAT50', isActive: true, expiresAt: { $gt: new Date() } })",
          latencyMs: 4,
          status: "SUCCESS (UNIQUE CODES INDEX)",
          results: {
            _id: "65f8a2bf1944e9123201d100",
            code: "SMARTCHAT50",
            discountType: "percentage",
            discountValue: 15,
            minOrderValue: 5000,
            maxDiscount: 1500,
            isActive: true,
            expiresAt: "2026-12-31T23:59:59.000Z"
          }
        };
      } else if (selectedQueryPreset === "cart_get") {
        output = {
          command: "db.carts.findOneAndUpdate(\n  { userRef: ObjectId('65f8a2bf1944e912301019a2') },\n  { $push: { items: { productRef: ObjectId('65f8a2bf1944e91230101a01'), quantity: 1, addedAt: new Date() } } },\n  { upsert: true, new: true }\n).populate('items.productRef')",
          latencyMs: 16,
          status: "SUCCESS (WRITE UPSERT)",
          results: {
            _id: "65f8a2bf1944e9123301e112",
            userRef: "65f8a2bf1944e912301019a2",
            items: [
              {
                productRef: { _id: "65f8a2bf1944e91230101a01", name: "Smart Watch Active Pro", price: 8990 },
                quantity: 1,
                addedAt: dateNow
              }
            ],
            updatedAt: dateNow
          }
        };
      }

      setSimulatedQueryResult(output);
      setLoadingQuery(false);
    }, 450);
  };

  // Handler: Execute Simulated API Transaction
  const handleApiPlaygroundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingApi(true);
    setApiResponse(null);

    let parsedPayload = {};
    try {
      if (selectedApiMethod !== "GET") {
        parsedPayload = JSON.parse(apiPayload);
      }
    } catch (err) {
      setApiResponse({
        error: "Malformed JSON payload",
        details: "Please verify that your payload parameters correspond to valid JSON standards."
      });
      setLoadingApi(false);
      return;
    }

    try {
      const response = await fetch("/api/architecture/test-endpoint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: selectedApiEndpoint,
          method: selectedApiMethod,
          payload: parsedPayload
        })
      });

      const data = await response.json();
      setApiResponse(data);
    } catch (err: any) {
      setApiResponse({
        error: "Communications Failure",
        message: err.message || "Express API Gateway endpoint is offline."
      });
    } finally {
      setLoadingApi(false);
    }
  };

  // Handler: Send Message to Assistant (Proxy to Gemini API)
  const submitChatMessage = async (presetPrompt?: string) => {
    const textToSend = presetPrompt || chatInput;
    if (!textToSend.trim() || loadingChat) return;

    if (!presetPrompt) {
      setChatInput("");
    }

    const userMsg: ChatMessage = {
      id: "usr_" + Math.random().toString(36).substring(2, 9),
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setLoadingChat(true);

    try {
      // Map message history to server format
      const history = chatMessages.map((msg) => ({
        role: msg.role === "model" ? "model" : "user",
        text: msg.text
      }));

      const res = await fetch("/api/architect/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: history
        })
      });

      const data = await res.json();
      
      const assistantMsg: ChatMessage = {
        id: "ast_" + Math.random().toString(36).substring(2, 9),
        role: "model",
        text: data.text || "I was unable to assemble a design recommendation. Please try rephrasing your architecture query.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: "err_" + Math.random(),
          role: "model",
          text: `### 📡 Connection Disturbance\n\nI encountered an offline handshake issue while dispatching a query to the Google GenAI proxy on the server. Please verify your internet connection or reload the application.\n\nError details: ${err.message}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  // Trigger queryPreset generation when collection or preset changes
  useEffect(() => {
    if (selectedDbCollection === "products") {
      setSelectedQueryPreset("vector_search");
    } else if (selectedDbCollection === "users") {
      setSelectedQueryPreset("find_by_role");
    } else if (selectedDbCollection === "orders") {
      setSelectedQueryPreset("insert_order");
    } else if (selectedDbCollection === "reviews") {
      setSelectedQueryPreset("aggregate_revs");
    } else if (selectedDbCollection === "categories") {
      setSelectedQueryPreset("categories_tree");
    } else if (selectedDbCollection === "wishlist") {
      setSelectedQueryPreset("wishlist_find");
    } else if (selectedDbCollection === "coupons") {
      setSelectedQueryPreset("coupon_validate");
    } else if (selectedDbCollection === "cart") {
      setSelectedQueryPreset("cart_get");
    }
    setSimulatedQueryResult(null);
  }, [selectedDbCollection]);

  // Adjust apiPayload & method based on selected API endpoint
  useEffect(() => {
    if (selectedApiEndpoint === "/api/products/search") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "query": "smartwatch with heart monitor"\n}');
    } else if (selectedApiEndpoint === "/api/auth/register") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "name": "Jane User",\n  "email": "jane@dkhive.com",\n  "password": "securePass123",\n  "phone": "+919876543210"\n}');
    } else if (selectedApiEndpoint === "/api/auth/login") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "email": "admin@dkhive.com",\n  "password": "admin123"\n}');
    } else if (selectedApiEndpoint === "/api/auth/forgot-password") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "email": "jane@dkhive.com"\n}');
    } else if (selectedApiEndpoint === "/api/auth/reset-password") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "token": "reset_token_65f8a2bf1...",\n  "newPassword": "brandNewPassword312"\n}');
    } else if (selectedApiEndpoint === "/api/auth/logout") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "userId": "65f8a2bf1944e912301019a2"\n}');
    } else if (selectedApiEndpoint === "/api/checkout/create") {
      setSelectedApiMethod("POST");
      setApiPayload('{\n  "amount": 8990,\n  "userId": "65f8a2bf1944e912301019a2"\n}');
    } else if (selectedApiEndpoint === "/api/admin/inventory") {
      setSelectedApiMethod("PATCH");
      setApiPayload('{\n  "sync": true,\n  "warehouseId": "WH-ASIA-SOUTH-01"\n}');
    }
    setApiResponse(null);
  }, [selectedApiEndpoint]);

  // Preset Architecture questions for the layout side rail
  const PRESET_QUESTIONS = [
    { label: "Razorpay Webhook Web Encryption", q: "Explain how to securely verify the Razorpay webhooks inside Node Express. What crypto functions do we need?" },
    { label: "Mongoose AI Vector Index rules", q: "Explain how MongoDB Atlas Vector Search index needs to be configured for DK Hive products embedding fields. Provide example JSON index config." },
    { label: "Access Token Refresh rotation", q: "How do we write automatic JWT access token refresh rotation with rotation safety inside Express? Tell us the exact secure HttpOnly options." },
    { label: "Production PM2 / Docker setup", q: "Provide the production-ready Dockerfile and docker-compose configurations for running both Next.js frontend and Node Express backend." }
  ];

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-300 font-sans p-4 md:p-6 flex flex-col justify-between overflow-x-hidden selection:bg-blue-600 selection:text-white">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-5 mb-6 gap-4" id="app-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              DK Hive <span className="text-blue-500 underline underline-offset-4 decoration-2">Architectural Blueprint</span>
            </h1>
            <span className="text-xs bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">PROD Spec</span>
          </div>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest font-semibold flex items-center gap-1.5">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
            Senior Advisor: AI-Commerce Systems Design Council
          </p>
        </div>
        <div className="flex items-center gap-3 self-stretch md:self-auto">
          <div className="flex bg-slate-900 border border-slate-800 p-0.5 rounded-lg flex-1 md:flex-initial justify-between">
            <button
              onClick={() => setActiveTab("diagram")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === "diagram" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
              }`}
              id="tab-btn-diagram"
            >
              System Diagram
            </button>
            <button
              onClick={() => setActiveTab("explorer")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === "explorer" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
              }`}
              id="tab-btn-explorer"
            >
              Code Blueprint
            </button>
            <button
              onClick={() => setActiveTab("database")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === "database" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
              }`}
              id="tab-btn-database"
            >
              Database
            </button>
            <button
              onClick={() => setActiveTab("api")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === "api" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
              }`}
              id="tab-btn-api"
            >
              API Sandbox
            </button>
            <button
              onClick={() => setActiveTab("homepage")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === "homepage" ? "bg-emerald-600 text-white" : "text-emerald-400 hover:text-emerald-300"
              }`}
              id="tab-btn-homepage"
            >
              <ShoppingBag className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
              Live Storefront
            </button>
            <button
              onClick={() => setActiveTab("admin")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === "admin" ? "bg-purple-600 text-white" : "text-purple-400 hover:text-purple-300"
              }`}
              id="tab-btn-admin"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Admin Dashboard
            </button>
            <button
              onClick={() => setActiveTab("assistant")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1 ${
                activeTab === "assistant" ? "bg-blue-600 text-white" : "text-blue-400 hover:text-blue-350"
              }`}
              id="tab-btn-assistant"
            >
              <Cpu className="w-3.5 h-3.5" />
              AI Architect
            </button>
          </div>
        </div>
      </header>

      {/* Main Panel Content container */}
      <main className="flex-grow grid grid-cols-12 gap-6 items-stretch" id="app-main-content">
        
        {/* Left Column (Diagnostic Panel & Summary Stats) */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-4">
          
          {/* System status overview card */}
          <section className="bg-slate-900 border border-slate-800 p-4 rounded-xl relative overflow-hidden" id="status-card">
            <h2 className="text-xs font-extrabold text-slate-400 uppercase mb-3 flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span> Design Parameters
            </h2>
            <div className="space-y-3">
              <div className="bg-slate-950/60 p-3 border border-slate-800 rounded-lg">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Project Code Name</p>
                <p className="text-sm font-bold text-white font-mono">DKHive-HyperCommerce</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-950/60 p-2.5 border border-slate-800 rounded-lg">
                  <p className="text-[9px] text-slate-500 uppercase font-semibold">Throughput Est.</p>
                  <p className="text-xs font-black text-emerald-400 font-mono">25,000 req/s</p>
                </div>
                <div className="bg-slate-950/60 p-2.5 border border-slate-800 rounded-lg">
                  <p className="text-[9px] text-slate-500 uppercase font-semibold">DB Isolation</p>
                  <p className="text-xs font-black text-blue-400 font-mono">ACID Compliant</p>
                </div>
              </div>

              <div className="bg-slate-950/60 p-3 border border-slate-800 rounded-lg">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Payment Engine Webhook Lock</p>
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-400">Razorpay Crypt</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" /> SECURE
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-800/80">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Integrated Microcomponents</h3>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="bg-slate-950 text-slate-400 p-2 border border-slate-800 rounded hover:border-slate-700 transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                  Next.js App
                </div>
                <div className="bg-slate-950 text-slate-400 p-2 border border-slate-800 rounded hover:border-slate-700 transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                  Express Node
                </div>
                <div className="bg-slate-950 text-slate-400 p-2 border border-slate-800 rounded hover:border-slate-700 transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                  MongoDB Atlas
                </div>
                <div className="bg-slate-950 text-slate-400 p-2 border border-slate-800 rounded hover:border-slate-700 transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                  Gemini-3.5-AI
                </div>
              </div>
            </div>
          </section>

          {/* Quick Preset queries sidebar */}
          <section className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl flex-grow flex flex-col justify-between" id="pres-queries-card">
            <div>
              <h2 className="text-xs font-extrabold text-slate-400 uppercase mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500" /> Reference Instructions
              </h2>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                Select from our quick topics below to instantly auto-generate ready-to-run configurations via the server-side AI architect:
              </p>
              
              <div className="space-y-2 flex-grow">
                {PRESET_QUESTIONS.map((pq, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveTab("assistant");
                      submitChatMessage(pq.q);
                    }}
                    className="w-full text-left p-2.5 rounded bg-slate-950/70 border border-slate-800 hover:border-blue-500/50 hover:bg-slate-905 transition-all text-xs flex justify-between items-center group"
                  >
                    <span className="text-slate-300 font-medium group-hover:text-blue-400 transition-colors truncate pr-2">
                      {pq.label}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-blue-500 transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-blue-950/10 border border-blue-900/40 rounded p-3 mt-4 text-[11px]">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-slate-400 leading-normal">
                  <strong className="text-blue-300 font-bold">Did you know?</strong> Gemini embeddings support semantically matched product searches natively via MongoDB <span className="font-mono bg-slate-950 text-blue-400 px-1 py-0.5 rounded text-[10px]">$vectorSearch</span> without Elasticsearch overhead.
                </p>
              </div>
            </div>
          </section>

        </div>

        {/* Center/Main Dynamic Workspace (Changes depending on Active Tab State) */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-4">
          
          {/* TAB 1: INTERACTIVE SYSTEM ARCHITECTURE DIAGRAM */}
          {activeTab === "diagram" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full items-stretch">
              {/* Visual interactive diagram node panel */}
              <div className="md:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-between relative overflow-hidden" id="diag-canvas">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                  <svg width="300" height="300" viewBox="0 0 100 100">
                    <line x1="10" y1="10" x2="90" y2="90" stroke="white" strokeWidth="0.5" strokeDasharray="2" />
                    <line x1="90" y1="10" x2="10" y2="90" stroke="white" strokeWidth="0.5" strokeDasharray="2" />
                    <circle cx="50" cy="50" r="30" stroke="white" fill="none" strokeWidth="0.5" />
                  </svg>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-500" /> Interactive Topographical Layout
                  </h3>
                  <p className="text-xs text-slate-500 mb-6 uppercase">Click on any core system block element to analyze internal schema & interface metrics</p>
                </div>

                {/* Graphical Topography Grid Node Assembly */}
                <div className="flex flex-col items-center gap-3 py-6 justify-center">
                  
                  {/* CLIENT LAYER NODE */}
                  <button
                    onClick={() => setSelectedNode("client")}
                    className={`w-60 p-4 border rounded-xl relative transition-all text-left ${
                      selectedNode === "client" 
                        ? "bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)] text-white" 
                        : "bg-slate-950 hover:bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-blue-400 font-semibold">User Layer</span>
                      <Layers className="w-4 h-4 text-slate-500" />
                    </div>
                    <p className="font-bold text-sm tracking-tight mt-1 text-white">Client Frontend</p>
                    <p className="text-[11px] text-slate-400 mt-1">Next.js 15 App • React • Tailwind v4</p>
                  </button>

                  {/* Flow directional Arrow line v1 */}
                  <div className="h-6 w-px bg-slate-800 flex items-center justify-center relative">
                    <div className="absolute top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-600 uppercase tracking-widest">HTTP</div>
                  </div>

                  {/* API GATEWAY/EXPRESS SERVER NODE */}
                  <button
                    onClick={() => setSelectedNode("gateway")}
                    className={`w-72 p-4 border rounded-xl relative transition-all text-left ${
                      selectedNode === "gateway" 
                        ? "bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)] text-white" 
                        : "bg-slate-950 hover:bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div className="flex justify-between items-start font-mono">
                      <span className="text-[10px] uppercase tracking-wider text-blue-400 font-semibold">Central Ingress Router</span>
                      <Server className="w-4 h-4 text-slate-500" />
                    </div>
                    <p className="font-bold text-sm tracking-tight mt-1 text-white">API Gateway & Express Instance</p>
                    <p className="text-[11px] text-slate-400 mt-1">Routing controllers, JWT Auth state, Webhooks</p>

                    {/* Horizontal link indicators to auxiliary external systems */}
                    <div className="hidden md:block absolute -left-16 top-1/2 -translate-y-1/2 w-16 h-px border-t border-dashed border-slate-700"></div>
                    <div className="hidden md:block absolute -left-28 top-1/2 -translate-y-1/2 -translate-x-1/2 text-[9px] font-mono uppercase bg-slate-950 px-2 py-0.5 border border-slate-800 rounded text-slate-400">
                      Razorpay SDK
                    </div>

                    <div className="hidden md:block absolute -right-16 top-1/2 -translate-y-1/2 w-16 h-px border-t border-dashed border-slate-700"></div>
                    <div className="hidden md:block absolute -right-28 top-1/2 -translate-y-1/2 translate-x-1/2 text-[9px] font-mono uppercase bg-slate-950 px-2 py-0.5 border border-slate-800 rounded text-blue-400">
                      Gemini API
                    </div>
                  </button>

                  {/* Flow directional Arrow line v2 */}
                  <div className="h-6 w-px bg-slate-800 flex items-center justify-center relative">
                    <div className="absolute top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-600 uppercase tracking-widest">Aggregate</div>
                  </div>

                  {/* INTERNAL DATASTORAGE & MICROSERVICES ROW */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full max-w-lg mt-1">
                    
                    {/* Razorpay node button */}
                    <button
                      onClick={() => setSelectedNode("razorpay")}
                      className={`p-3 border rounded-xl transition-all text-left ${
                        selectedNode === "razorpay" 
                          ? "bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)] text-white" 
                          : "bg-slate-950 hover:bg-slate-900 border-slate-800"
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono text-orange-400 font-bold mb-1">
                        <span>PAYMENTS</span>
                        <CreditCard className="w-3.5 h-3.5" />
                      </div>
                      <p className="font-bold text-xs text-white">Razorpay Engine</p>
                      <p className="text-[9px] text-slate-500 mt-0.5 leading-normal">Dynamic order verification & cryptographic webhooks checks</p>
                    </button>

                    {/* Mongo DB Database node button */}
                    <button
                      onClick={() => setSelectedNode("mongodb")}
                      className={`p-3 border rounded-xl transition-all text-left ${
                        selectedNode === "mongodb" 
                          ? "bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)] text-white" 
                          : "bg-slate-950 hover:bg-slate-900 border-slate-800"
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono text-emerald-400 font-bold mb-1">
                        <span>DATABASE</span>
                        <Database className="w-3.5 h-3.5" />
                      </div>
                      <p className="font-bold text-xs text-white">MongoDB Atlas</p>
                      <p className="text-[9px] text-slate-500 mt-0.5 leading-normal">Document templates, indices, vector embeddings coordinates</p>
                    </button>

                    {/* Gemini AI node button */}
                    <button
                      onClick={() => setSelectedNode("gemini")}
                      className={`p-3 border rounded-xl transition-all text-left ${
                        selectedNode === "gemini" 
                          ? "bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)] text-white" 
                          : "bg-slate-950 hover:bg-slate-900 border-slate-800"
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono text-purple-400 font-bold mb-1">
                        <span>COGNITIVE AI</span>
                        <Cpu className="w-3.5 h-3.5" />
                      </div>
                      <p className="font-bold text-xs text-white">Gemini GenAI</p>
                      <p className="text-[9px] text-slate-500 mt-0.5 leading-normal">Dynamic product lookup & review sentiment categorization</p>
                    </button>

                  </div>

                </div>

                {/* Explanatory footer bar */}
                <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-slate-800 pt-3">
                  <span className="uppercase font-semibold text-slate-600">STATE: STATeless REST architecture ready</span>
                  <span className="flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-blue-500" /> SECURE SSL ENCRYPTED ENVELOPE
                  </span>
                </div>
              </div>

              {/* Graphical Topography Details sidebar panel */}
              <div className="md:col-span-1 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between" id="diag-detail-side">
                <div>
                  <span className="text-[10px] font-bold text-blue-400 font-mono tracking-widest uppercase">NODE DETAILS</span>
                  
                  {selectedNode === "client" && (
                    <div className="space-y-4 mt-3">
                      <h4 className="text-lg font-bold text-white tracking-tight">Client Frontend</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Responsible for presenting a high-fidelity user interface. Built with **Next.js 15 (App Router)** for optimized server-side rendering (SSR), and styled with Tailwind CSS utility declarations.
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="p-2 border border-slate-800 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">Client Store</p>
                          <p className="text-[10px] text-slate-500">Redux Toolkit (`cartSlice.ts`)</p>
                        </div>
                        <div className="p-2 border border-slate-800 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">Dynamic UI triggers</p>
                          <p className="text-[10px] text-slate-500">Lucide-react icons, custom micro-animations</p>
                        </div>
                        <div className="p-2 border border-slate-800 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">Auth Preservation</p>
                          <p className="text-[10px] text-slate-500">HttpOnly cookie persistence for JWT Session lock</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedNode === "gateway" && (
                    <div className="space-y-4 mt-3">
                      <h4 className="text-lg font-bold text-white tracking-tight">Express API Gate</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Hosts the central microservice orchestrator. Manages payload routing, cryptographic verification handshakes, webhooks analysis, security token signing, and proxies AI operations back to Gemini.
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="p-2 border border-slate-800 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">Port Ingress Binding</p>
                          <p className="text-[10px] text-slate-500 font-mono">Port: 3000 • Host: 0.0.0.0</p>
                        </div>
                        <div className="p-2 border border-slate-805 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">Bcrypt Token Generation</p>
                          <p className="text-[10px] text-slate-500">SHA256 signature verification pipelines</p>
                        </div>
                        <div className="p-2 border border-slate-800 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-300">CORS Restrictions</p>
                          <p className="text-[10px] text-slate-500">Strict JSON CORS configuration parameters</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedNode === "mongodb" && (
                    <div className="space-y-4 mt-3">
                      <h4 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                        <Database className="w-5 h-5 text-emerald-500" />
                        MongoDB Atlas
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Relies on high-scalability document models. Persists users, products and indexes for visual embeddings.
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">Index Allocation</p>
                          <p className="text-[10px] text-slate-500">Compound unique indexes (`email_1, sku_1`, etc.)</p>
                        </div>
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">Vector Database Indexing</p>
                          <p className="text-[10px] text-slate-500">Atlas Vector index for product embeddings matching</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedNode === "razorpay" && (
                    <div className="space-y-4 mt-3">
                      <h4 className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
                        <CreditCard className="w-5 h-5 text-orange-400" />
                        Razorpay Gateway
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Handles modern transactions securely. Connects via double-pass signature cross-examination hooks for fraud mitigation.
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">Order Generation Handshake</p>
                          <p className="text-[10px] text-slate-500">Initiates via backend REST API, returns verified signature</p>
                        </div>
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">Webhook Checksum Checks</p>
                          <p className="text-[10px] text-slate-500">Calculates `SHA256` hash dynamically using crypto libs</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedNode === "gemini" && (
                    <div className="space-y-4 mt-3">
                      <h4 className="text-lg font-bold text-purple-400 tracking-tight flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-purple-400" />
                        Gemini-3.5-Flash
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Provides our application's adaptive AI logic. Executes semantic visual queries, parses review text to catalog metrics, and powers recommendations.
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">Latency Optimization</p>
                          <p className="text-[10px] text-indigo-400">ThinkingLevel disabled for speed</p>
                        </div>
                        <div className="p-2 border border-slate-850 bg-slate-950 rounded">
                          <p className="font-semibold text-slate-301">System Instructions</p>
                          <p className="text-[10px] text-slate-500">Assigned role: Senior Commerce Guru</p>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-400 mt-4 leading-normal">
                  <p className="font-bold text-white mb-0.5 uppercase tracking-wide text-[9px]">Architect Note</p>
                  "We deploy this via high-availability clustering. The controllers remain completely stateless to support horizontal scaling across multi-region server nodes effortlessly."
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CODEBASE FOLDER STRUCTURE & VIEWPORT */}
          {activeTab === "explorer" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full items-stretch">
              
              {/* Folder Selector Sidebar (Next.js vs Express Backend) */}
              <div className="col-span-12 md:col-span-3 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Directory Browser</h3>
                  
                  {/* Scope toggler */}
                  <div className="grid grid-cols-2 p-0.5 bg-slate-950 border border-slate-800 rounded-lg mb-4">
                    <button
                      onClick={() => {
                        setSelectedFolder("frontend");
                        setSelectedFile("frontend/store/cartSlice.ts");
                      }}
                      className={`py-1 text-[10px] uppercase font-bold rounded ${
                        selectedFolder === "frontend" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-white"
                      }`}
                    >
                      Frontend
                    </button>
                    <button
                      onClick={() => {
                        setSelectedFolder("backend");
                        setSelectedFile("backend/controllers/authController.ts");
                      }}
                      className={`py-1 text-[10px] uppercase font-bold rounded ${
                        selectedFolder === "backend" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-white"
                      }`}
                    >
                      Backend
                    </button>
                  </div>

                  {/* Dynamic item list */}
                  <div className="space-y-1">
                    {selectedFolder === "frontend" ? (
                      <>
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest pl-1 py-1 font-semibold">/nextjs-frontend</div>
                        
                        <button
                          onClick={() => setSelectedFile("frontend/pages/index.tsx")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/pages/index.tsx" ? "bg-indigo-600/10 border border-indigo-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <Code className="w-3.5 h-3.5 text-indigo-400" />
                          pages/index.tsx
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/pages/products.tsx")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/pages/products.tsx" ? "bg-indigo-600/10 border border-indigo-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <Code className="w-3.5 h-3.5 text-indigo-400" />
                          pages/products.tsx
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/store/cartSlice.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/store/cartSlice.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-blue-400" />
                          store/cartSlice.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/hooks/useAuth.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/hooks/useAuth.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          hooks/useAuth.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/hooks/useGeminiSearch.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/hooks/useGeminiSearch.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-purple-400" />
                          hooks/useGeminiSearch.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/components/AuthFlow.tsx")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/components/AuthFlow.tsx" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-yellow-450" />
                          components/AuthFlow.tsx
                        </button>

                        <button
                          onClick={() => setSelectedFile("frontend/components/CheckoutButton.tsx")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "frontend/components/CheckoutButton.tsx" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-orange-400" />
                          components/CheckoutButton.tsx
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest pl-1 py-1 font-semibold">/express-backend</div>

                        <button
                          onClick={() => setSelectedFile("backend/controllers/authController.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/controllers/authController.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          controllers/authController.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("backend/controllers/productController.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/controllers/productController.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-purple-400" />
                          controllers/productController.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("backend/middleware/authMiddleware.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/middleware/authMiddleware.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-pink-400" />
                          middleware/authMiddleware.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("backend/routes/checkoutRoutes.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/routes/checkoutRoutes.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-orange-400" />
                          routes/checkoutRoutes.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("backend/routes/authRoutes.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/routes/authRoutes.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-teal-400" />
                          routes/authRoutes.ts
                        </button>

                        <button
                          onClick={() => setSelectedFile("backend/models/User.ts")}
                          className={`w-full text-left px-2.5 py-2 text-xs rounded transition-all flex items-center gap-2 ${
                            selectedFile === "backend/models/User.ts" ? "bg-blue-600/10 border border-blue-500/30 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 border border-transparent"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-400" />
                          models/User.ts
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded border border-slate-800 mt-6 text-[10px] text-slate-500 font-mono">
                  <p className="text-slate-400 font-bold mb-1 uppercase text-[9px] tracking-wider">File Metadata</p>
                  <p>Path: {selectedFile}</p>
                  <p className="text-blue-500">Status: PRODUCTION READY</p>
                </div>
              </div>

              {/* Code Editor Viewport Panel */}
              <div className="col-span-12 md:col-span-9 bg-slate-900 border border-slate-800 rounded-xl flex flex-col justify-between overflow-hidden">
                {/* Header of code block tab */}
                <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex justify-between items-center">
                  <div className="flex items-center gap-2 font-mono text-xs text-white">
                    <Code className="w-4 h-4 text-slate-500" />
                    <span>{selectedFile.split("/").pop()}</span>
                    <span className="text-[10px] text-slate-500 italic uppercase">({selectedFile.startsWith("frontend") ? "Next.js Engine" : "Express Handler"})</span>
                  </div>
                  
                  {/* Action buttons */}
                  <button
                    onClick={copyCodeToClipboard}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-xs font-semibold rounded text-white transition-all flex items-center gap-1.5"
                    id="copy-code-btn"
                  >
                    {copiedFile ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Blueprint Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code Block</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Simulated Editor Screen */}
                <div className="relative flex-grow p-4 overflow-y-auto max-h-[500px] bg-slate-950 font-mono text-[11px] leading-relaxed text-slate-300">
                  {loadingFile ? (
                    <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-slate-400 gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500"></div>
                      Fetching blueprint content...
                    </div>
                  ) : (
                    <pre className="whitespace-pre overflow-x-auto select-text font-mono">
                      <code>{fileContent}</code>
                    </pre>
                  )}
                </div>

                {/* Footer annotation info */}
                <div className="bg-slate-900 border-t border-slate-800 px-4 py-2.5 text-[10px] text-slate-500 font-mono text-right">
                  DK HIVE BLUEPRINT HANDSHAKE ENGINE • SYNTAX MATCH TYPE COMPLIANT
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: DATABASE ARCHITECTURE & COLLECTION MODELS */}
          {activeTab === "database" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full items-stretch" id="db-view-panel">
              
              {/* Database collections directory */}
              <div className="col-span-12 md:col-span-4 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Database className="w-4 h-4 text-emerald-500" /> MongoDB Collections
                  </h3>
                  <p className="text-[10px] text-slate-500 mb-4 uppercase">Select template schema to inspect cataloged indexing parameters & properties</p>

                  <div className="space-y-2">
                    {loadingDb ? (
                      <div className="text-xs text-slate-500 py-4 text-center">Reading collection manifests...</div>
                    ) : (
                      dbData?.collections.map((coll, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedDbCollection(coll.name)}
                          className={`w-full text-left p-3 rounded-lg border transition-all ${
                            selectedDbCollection === coll.name 
                              ? "bg-slate-950 border-emerald-500/50 shadow-[0_0_8px_rgba(16,185,129,0.1)] text-white" 
                              : "bg-slate-950 border-slate-805 hover:bg-slate-900"
                          }`}
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs font-bold font-mono text-white">
                              db.{coll.name}
                            </span>
                            <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-1.5 py-0.2 rounded uppercase font-mono">
                              Model {colNumForName(coll.name)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-1">{coll.description}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg mt-6 text-xs text-slate-500 font-mono">
                  <p className="font-bold text-white mb-1 uppercase tracking-wider text-[9px]">Cluster Topology</p>
                  <p>Provider: MongoDB Atlas Service</p>
                  <p>Nodes: 3-Node Replica Set (M30)</p>
                  <p className="text-emerald-500">Status: ONLINE (GREEN_HEALTH)</p>
                </div>
              </div>

              {/* Schema field visualization & Mongoose Query Sandbox */}
              <div className="col-span-12 md:col-span-8 flex flex-col gap-4">
                
                {/* Visual properties list */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-slate-800 pb-3 mb-3">
                    <div>
                      <h4 className="text-sm font-bold text-white font-mono">
                        Schema Properties Matrix: <span className="text-emerald-400">db.{selectedDbCollection}</span>
                      </h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed uppercase mt-0.5">
                        {dbData?.collections.find((c) => c.name === selectedDbCollection)?.description}
                      </p>
                    </div>
                    
                    {/* Database index info label */}
                    <div className="flex flex-wrap gap-1">
                      {dbData?.collections.find((c) => c.name === selectedDbCollection)?.indexes.map((idx, index) => (
                        <span key={index} className="text-[9px] font-mono bg-blue-900/20 border border-blue-500/30 text-blue-400 px-2 py-0.5 rounded">
                          Index: {idx}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Fields list */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-[10px] uppercase font-bold text-slate-500">
                          <th className="py-2 pr-4 font-mono">Field Name</th>
                          <th className="py-2 px-4 font-mono">Mongoose Type</th>
                          <th className="py-2 pl-4">Architect Description / Design Guidance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dbData?.collections.find((c) => c.name === selectedDbCollection)?.fields.map((f, i) => (
                          <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-955 transition-colors">
                            <td className="py-2.5 pr-4 bold font-mono text-emerald-400 font-semibold">{f.name}</td>
                            <td className="py-2.5 px-4 font-semibold text-white font-mono">{f.type}</td>
                            <td className="py-2.5 pl-4 text-slate-400">{f.desc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* MongoDB Query simulator playground */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex-grow flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-yellow-500" /> Mongoose Query Console Simulator
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-normal mb-4">
                      Emulate active DB operations across user schemas. Run Mongoose aggregation query instructions to witness simulated output logs.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch mb-4">
                      {/* Presets choice */}
                      <div className="bg-slate-950 p-3 border border-slate-800 rounded-lg flex flex-col justify-between">
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-bold font-semibold">Simulated Query Presets</p>
                          <div className="space-y-1.5">
                            {selectedDbCollection === "products" && (
                              <button
                                onClick={() => setSelectedQueryPreset("vector_search")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "vector_search" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Mongoose Vector Embeddings Search
                              </button>
                            )}

                            {selectedDbCollection === "users" && (
                              <button
                                onClick={() => setSelectedQueryPreset("find_by_role")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "find_by_role" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Find Administrators (Bcrypt Verify Match)
                              </button>
                            )}

                            {selectedDbCollection === "orders" && (
                              <button
                                onClick={() => setSelectedQueryPreset("insert_order")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "insert_order" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Insert Checkout Order (Pending Verify)
                              </button>
                            )}

                            {selectedDbCollection === "reviews" && (
                              <button
                                onClick={() => setSelectedQueryPreset("aggregate_revs")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "aggregate_revs" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Aggregate Reviews Sentiment Scoring
                              </button>
                            )}

                            {selectedDbCollection === "categories" && (
                              <button
                                onClick={() => setSelectedQueryPreset("categories_tree")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "categories_tree" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Get Root Categories & Subcategories
                              </button>
                            )}

                            {selectedDbCollection === "wishlist" && (
                              <button
                                onClick={() => setSelectedQueryPreset("wishlist_find")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "wishlist_find" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Retrieve Customer Wishlist Items
                              </button>
                            )}

                            {selectedDbCollection === "coupons" && (
                              <button
                                onClick={() => setSelectedQueryPreset("coupon_validate")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "coupon_validate" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Validate Coupon Code Eligibility
                              </button>
                            )}

                            {selectedDbCollection === "cart" && (
                              <button
                                onClick={() => setSelectedQueryPreset("cart_get")}
                                className={`w-full text-left p-2 text-xs font-semibold rounded transition-colors ${
                                  selectedQueryPreset === "cart_get" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "hover:bg-slate-900 border border-transparent text-slate-401"
                                }`}
                              >
                                Persist Add-to-Cart Operation
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={runSimulatedQueryPreset}
                          disabled={loadingQuery}
                          className="w-full mt-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow"
                          id="run-query-btn"
                        >
                          {loadingQuery ? (
                            <>
                              <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-b-2 border-white"></div>
                              <span>Compiling Pipelines...</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>Execute Mongoose Query</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Display Output console */}
                      <div className="bg-slate-950 p-3 border border-slate-800 rounded-lg flex flex-col justify-between">
                        <div className="flex justify-between items-center mb-1 pb-1 border-b border-slate-800/80">
                          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Query output logs</span>
                          {simulatedQueryResult && (
                            <span className="text-[9px] font-mono text-emerald-400 font-bold tracking-wider">
                              {simulatedQueryResult?.status}
                            </span>
                          )}
                        </div>

                        <div className="flex-grow min-h-[90px] font-mono text-[10px] leading-relaxed text-slate-400 overflow-y-auto max-h-[140px] select-text">
                          {simulatedQueryResult ? (
                            <pre className="whitespace-pre">
                              <code>
                                {`// Command Issued:\n${simulatedQueryResult.command}\n\n// Performance:\nLatency: ${simulatedQueryResult.latencyMs}ms\n\n// Documents Returned:\n` + JSON.stringify(simulatedQueryResult.results || simulatedQueryResult, null, 2)}
                              </code>
                            </pre>
                          ) : (
                            <div className="h-full flex items-center justify-center text-slate-600 text-center text-xs p-4">
                              Logs idle. Configure simulated queries on the left, then trigger command execution.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 4: API PLAYGROUND & CORE LOGIC FLOWS */}
          {activeTab === "api" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full items-stretch">
              
              {/* Sequential logic flow displays */}
              <div className="col-span-12 md:col-span-5 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between" id="flow-display">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-3">Cryptographic Logic Sequences</h3>
                  
                  {/* Sequence 1: JWT Auth */}
                  <div className="mb-5 bg-slate-950/60 p-3 border border-slate-800 rounded-lg">
                    <p className="text-[10px] text-blue-400 uppercase font-bold tracking-wider mb-2 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> SECURE JWT Handshake Pipeline
                    </p>
                    <ol className="text-xs space-y-2 text-slate-400 leading-normal pl-0 list-none">
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">1</span>
                        <p>User logs in. Backend matches Bcrypt hashes securely from DB storage.</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">2</span>
                        <p>Backend generates signed Access Token JWT (HMAC-SHA256 signature key).</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">3</span>
                        <p>Credentials serialized into a sealed **HttpOnly Strict Secure Cookie** (preventing cross-site scripting/XSS).</p>
                      </li>
                    </ol>
                  </div>

                  {/* Sequence 2: Razorpay payments */}
                  <div className="bg-slate-950/60 p-3 border border-slate-800 rounded-lg">
                    <p className="text-[10px] text-orange-400 uppercase font-bold tracking-wider mb-2 flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5" /> Razorpay Transaction Checks
                    </p>
                    <ol className="text-xs space-y-2 text-slate-400 leading-normal pl-0 list-none">
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">1</span>
                        <p>Client initiates transaction. Secure backend communicates directly with Razorpay REST endpoint to procure signed Order ID.</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">2</span>
                        <p>Payments rendered inside encapsulated iFrame. Handler recovers transaction token & checks cryptographic signature.</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="bg-slate-800 text-[10px] text-white border border-slate-700 w-4.5 h-4.5 shrink-0 rounded-full flex items-center justify-center font-bold">3</span>
                        <p>Backend confirms matching checksum block dynamically, marks order state as paid, and dispenses merchandise locks.</p>
                      </li>
                    </ol>
                  </div>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded border border-slate-800 text-[11px] mt-4">
                  <p className="font-bold text-white uppercase tracking-wider mb-0.5 text-[9px] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-blue-500 animate-pulse" /> Decoupled Signatures
                  </p>
                  "No secret keys ever reach the Client Browser. All calculations and keys matching (including HMAC signatures) happen solely inside protected host memory."
                </div>
              </div>

              {/* API Endpoints testing Sandbox */}
              <div className="col-span-12 md:col-span-7 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between" id="api-playground-box">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-1">Interactive API Playground Sandbox</h3>
                  <p className="text-xs text-slate-500 mb-4 uppercase">Trigger simulated HTTPS requests to observe mock responses back from Gateway routers</p>

                  <form onSubmit={handleApiPlaygroundSubmit} className="space-y-3">
                    <div className="flex gap-2">
                      {/* Method selector */}
                      <div className="bg-slate-950 px-3 py-1.5 border border-slate-800 rounded font-bold text-xs flex items-center text-center justify-center">
                        <span className={selectedApiMethod === "GET" ? "text-emerald-400" : selectedApiMethod === "POST" ? "text-blue-400" : "text-amber-500"}>
                          {selectedApiMethod}
                        </span>
                      </div>

                      {/* Route choice dropdown */}
                      <select
                        value={selectedApiEndpoint}
                        onChange={(e) => setSelectedApiEndpoint(e.target.value)}
                        className="bg-slate-950 text-white text-xs border border-slate-808/80 rounded px-2 py-1.5 flex-grow font-mono focus:outline-none focus:border-blue-500"
                        id="endpoint-selector"
                      >
                        <option value="/api/auth/register">POST /api/auth/register (Client signup)</option>
                        <option value="/api/auth/login">POST /api/auth/login (JWT verify)</option>
                        <option value="/api/auth/forgot-password">POST /api/auth/forgot-password (Token request)</option>
                        <option value="/api/auth/reset-password">POST /api/auth/reset-password (Credential edit)</option>
                        <option value="/api/auth/logout">POST /api/auth/logout (Scrub cookie)</option>
                        <option value="/api/products/search">POST /api/products/search (Vector lookup)</option>
                        <option value="/api/checkout/create">POST /api/checkout/create (Razorpay sessions)</option>
                        <option value="/api/admin/inventory">PATCH /api/admin/inventory (Admin sync)</option>
                      </select>
                    </div>

                    {/* Payload input block */}
                    {selectedApiMethod !== "GET" && (
                      <div>
                        <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Payload JSON variables template</label>
                        <textarea
                          rows={4}
                          value={apiPayload}
                          onChange={(e) => setApiPayload(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800/80 rounded p-2.5 text-xs text-slate-300 font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 select-all"
                          id="payload-textarea"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loadingApi}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded transition-all flex items-center justify-center gap-1.5"
                      id="api-exec-btn"
                    >
                      {loadingApi ? (
                        <>
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-b-2 border-white"></div>
                          <span>Orchestrating handshakes...</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          <span>Fire API Transaction</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Response readout */}
                <div className="mt-4 pt-4 border-t border-slate-800/60 flex-grow flex flex-col justify-between">
                  <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                    <span>Response logs</span>
                    {apiResponse && (
                      <span className={`font-mono font-extrabold ${apiResponse?.success !== false ? "text-emerald-400" : "text-red-400"}`}>
                        HTTP STATUS {apiResponse?.status || 200}
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex-grow min-h-[140px] max-h-[180px] overflow-y-auto font-mono text-[10px] select-text">
                    {apiResponse ? (
                      <pre className="whitespace-pre">
                        <code>{JSON.stringify(apiResponse, null, 2)}</code>
                      </pre>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-600 text-xs text-center p-4">
                        Sandbox idle. Submit an API trigger transaction above to observe network feedback.
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: AI SENIOR ARCHITECT GRAD ORACLE (CHATTING DIRECTLY TO GEMINI) */}
          {activeTab === "assistant" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full items-stretch" id="architect-ai-container">
              
              {/* Presets Sidebar menu */}
              <div className="col-span-12 md:col-span-4 bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-1">Architecture Oracle Prompts</h3>
                  <p className="text-[10px] text-slate-500 mb-4 uppercase">Select template instructions for advanced visual checks and structures</p>

                  <div className="space-y-2">
                    {PRESET_QUESTIONS.map((pq, i) => (
                      <button
                        key={i}
                        onClick={() => submitChatMessage(pq.q)}
                        className="w-full text-left p-3 rounded-lg border border-slate-805 hover:border-slate-700 bg-slate-950 transition-all text-xs flex justify-between items-center group"
                      >
                        <span className="text-slate-300 font-semibold truncate pr-2 group-hover:text-blue-400 transition-colors">
                          {pq.label}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-blue-500 transition-colors shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950 p-3.5 rounded border border-slate-800 mt-6 text-[11px] leading-relaxed text-slate-500">
                  <p className="font-bold text-white mb-0.5 uppercase tracking-wide text-[9px] flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-blue-500" /> Server Side Proxy
                  </p>
                  "We pipeline all AI recommendations through `@google/genai` completely inside backend Node memory. No credentials or keys ever escape user session nodes."
                </div>
              </div>

              {/* Chat Viewport Console */}
              <div className="col-span-12 md:col-span-8 bg-slate-900 border border-slate-800 rounded-xl flex flex-col justify-between overflow-hidden relative">
                
                {/* Header info bar */}
                <div className="bg-slate-950 px-4 py-3 border-b border-slate-808 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping"></span>
                    <p className="text-xs font-mono font-bold text-white flex items-center gap-1">
                      <Cpu className="w-4 h-4 text-slate-500" /> DK Hive AI Advisory Terminal
                    </p>
                  </div>
                  
                  {/* API status display */}
                  <span className="text-[10px] font-mono uppercase bg-blue-900/10 border border-blue-500/30 text-blue-400 px-2 py-0.5 rounded">
                    Using: Gemini-3.5-Flash
                  </span>
                </div>

                {/* Messages pane */}
                <div className="flex-grow p-4 space-y-4 overflow-y-auto max-h-[380px] bg-slate-950/80 scrollbar-thin select-text" id="chat-messages-scroll-well">
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[85%] rounded-xl p-3.5 relative ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white rounded-tr-none shadow-[0_2px_8px_rgba(37,99,235,0.2)]"
                          : "bg-slate-900 text-slate-100 border border-slate-800 rounded-tl-none font-sans"
                      }`}>
                        
                        {/* User or AI tag */}
                        <div className="flex justify-between items-center mb-1 text-[9px] uppercase tracking-wider font-bold opacity-60">
                          <span>{msg.role === "user" ? "Architect Query" : "System Oracle Core"}</span>
                          <span>{msg.timestamp}</span>
                        </div>

                        {/* Text output */}
                        <div className="text-xs leading-relaxed font-sans whitespace-pre-wrap select-text markdown-body">
                          {parseMarkdownSimple(msg.text)}
                        </div>

                      </div>
                    </div>
                  ))}

                  {loadingChat && (
                    <div className="flex justify-start">
                      <div className="bg-slate-900 text-slate-400 border border-slate-800 rounded-xl rounded-tl-none p-3 max-w-[80%] flex items-center gap-2 text-xs">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></span>
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                        </div>
                        <span>Evaluating structural requirements...</span>
                      </div>
                    </div>
                  )}

                  <div ref={chatBottomRef} />
                </div>

                {/* Input action form */}
                <div className="bg-slate-950 border-t border-slate-800 px-4 py-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && submitChatMessage()}
                      placeholder="Ask the AI Architect about security rules, schema designs..."
                      className="bg-slate-900 text-slate-200 text-xs rounded border border-slate-800 px-3 py-2.5 flex-grow focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      disabled={loadingChat}
                      id="chat-input-box"
                    />
                    <button
                      onClick={() => submitChatMessage()}
                      disabled={loadingChat || !chatInput.trim()}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-xs font-bold text-white rounded transition-all flex items-center gap-1.5"
                      id="send-chat-btn"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 6: HOMEPAGE STOREFRONT PREVIEW CONTAINER (NEXT.JS + TAILWIND RENDER) */}
          {activeTab === "homepage" && (
            <div className="w-full h-full bg-slate-950 border border-slate-850 rounded-xl overflow-hidden flex flex-col items-stretch" id="storefront-preview-card">
              <StorefrontTab />
            </div>
          )}

          {/* TAB 7: ADMIN DASHBOARD CONTAINER (NEXT.JS + TAILWIND + CHARTS RENDER) */}
          {activeTab === "admin" && (
            <div className="w-full h-full bg-slate-950 border border-slate-850 rounded-xl overflow-hidden flex flex-col items-stretch" id="admin-dashboard-container">
              <AdminDashboardTab />
            </div>
          )}

        </div>

      </main>

      {/* Footer bar */}
      <footer className="mt-6 border-t border-slate-800 pt-5 gap-6 grid grid-cols-1 md:grid-cols-4 items-center" id="app-footer">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-slate-900 border border-slate-800 flex items-center justify-center rounded-lg text-blue-500">☁️</div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Client Deployment</p>
            <p className="text-xs font-bold text-white font-mono">Vercel Edge Network</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-slate-900 border border-slate-800 flex items-center justify-center rounded-lg text-emerald-400">📊</div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Telemetry Monitors</p>
            <p className="text-xs font-bold text-white font-mono">Winston Logs / APM</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-slate-900 border border-slate-850 flex items-center justify-center rounded-lg text-purple-400">🤖</div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Central AI Advisor</p>
            <p className="text-xs font-bold text-white font-mono">Gemini-3.5-Flash SDK</p>
          </div>
        </div>

        <div className="text-[10px] text-slate-600 text-left md:text-right font-medium uppercase tracking-wider leading-relaxed">
          BUILT FOR SPEED & MAXIMUM TRANSACTION COMPLIANCE • © 2026 DK HIVE INC.
        </div>
      </footer>
    </div>
  );
}

// Helper: Custom schema sequence mapping
function colNumForName(name: string) {
  if (name === "users") return "U-01";
  if (name === "products") return "P-02";
  if (name === "orders") return "O-03";
  if (name === "reviews") return "R-04";
  if (name === "categories") return "C-05";
  if (name === "wishlist") return "W-06";
  if (name === "coupons") return "D-07";
  if (name === "cart") return "S-08";
  return "M-00";
}

// Helper: Custom Markdown-Lite parser to keep CSS styles intact and beautiful
function parseMarkdownSimple(text: string) {
  if (!text) return "";

  // Split lines to parsed components
  const lines = text.split("\n");
  return lines.map((line, idx) => {
    // Heading 3
    if (line.startsWith("### ")) {
      return (
        <h3 key={idx} className="text-sm font-bold text-white mt-3 mb-1 uppercase tracking-wider font-mono border-b border-slate-800 pb-1 flex items-center gap-1.5">
          <span className="w-1.5 h-3.5 bg-blue-500 rounded-sm"></span>
          {line.substring(4)}
        </h3>
      );
    }
    // Heading 2
    if (line.startsWith("## ")) {
      return (
        <h2 key={idx} className="text-base font-extrabold text-blue-400 mt-4 mb-2 uppercase tracking-wide">
          {line.substring(3)}
        </h2>
      );
    }
    // Heading 1
    if (line.startsWith("# ")) {
      return (
        <h1 key={idx} className="text-lg font-black text-white mt-5 mb-3 uppercase border-b border-blue-500/20 pb-1.5">
          {line.substring(2)}
        </h1>
      );
    }
    // Code block starting or ending
    if (line.startsWith("```")) {
      return null; // hide raw code wrappers to make it styled list blocks
    }
    // Bullet lists
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      const cleanLine = line.trim().substring(2);
      return (
        <div key={idx} className="flex items-start gap-1.5 pl-3 py-0.5 text-xs text-slate-300 leading-normal">
          <span className="text-blue-500 shrink-0 select-none">▪</span>
          <p>{parseInlineMarkdown(cleanLine)}</p>
        </div>
      );
    }
    // Numbered lists
    if (/^\d+\.\s/.test(line.trim())) {
      const match = line.match(/^\d+\.\s/);
      const number = match ? match[0] : "";
      const cleanLine = line.trim().substring(number.length);
      return (
        <div key={idx} className="flex items-start gap-2 pl-3 py-1 text-xs text-slate-300 leading-normal">
          <span className="text-blue-400 font-mono text-[10px] shrink-0 font-bold">{number.trim()}</span>
          <p>{parseInlineMarkdown(cleanLine)}</p>
        </div>
      );
    }

    // Normal paragraph line
    if (line.trim() === "") return <div key={idx} className="h-2" />;

    return (
      <p key={idx} className="text-xs text-slate-300 leading-relaxed mb-1.5 text-justify">
        {parseInlineMarkdown(line)}
      </p>
    );
  });
}

// Helper: Custom inline styling parsed to safe TSX nodes (bold ** and inline code `)
function parseInlineMarkdown(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let index = 0;

  // Pattern for Bold (**bold**) and Inline monospaced code (`code`)
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  const matches = text.match(regex);

  if (!matches) {
    return text;
  }

  const splits = text.split(regex);
  return splits.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-extrabold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="bg-slate-950 px-1 py-0.5 rounded font-mono text-[10px] text-blue-400 border border-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function StorefrontTab() {
  const [activeSubTab, setActiveSubTab] = useState<"home" | "catalog" | "cart" | "checkout" | "assistant">("home");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState(250);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  // 1. AI Shopping Assistant States
  const [aiAssistantInput, setAiAssistantInput] = useState("");
  const [aiAssistantMessages, setAiAssistantMessages] = useState<{ id: string; role: "user" | "model"; text: string; timestamp: string }[]>([
    {
      id: "ai-init",
      role: "model",
      text: "Greetings! I am your interactive **DK Hive AI Shopping Advisor**. I track our warehouse inventory specs in real-time. Ask me anything about fitness watches, ANC headphones, fast chargers, or smart household bulbs, and I can customize recommendations and load products directly into your cart!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [loadingAiAssistant, setLoadingAiAssistant] = useState(false);
  const aiAssistantBottomRef = useRef<HTMLDivElement>(null);

  // 2. AI Product Recommendation Engine States
  const [aiRecommendations, setAiRecommendations] = useState<{ id: string; reason: string }[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // 3. Smart Product Search States
  const [useAiSearch, setUseAiSearch] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState<{ id: string; relevanceScore: number; matchExplanation: string }[] | null>(null);
  const [searchingAi, setSearchingAi] = useState(false);

  // 4. Review Sentiment Analysis States
  const [sentimentAnalysis, setSentimentAnalysis] = useState<{ positivePercentage: number; pros: string[]; cons: string[]; consensusSummary: string } | null>(null);
  const [loadingSentiment, setLoadingSentiment] = useState(false);

  // Helper to parse potential Add to Cart buttons out of model text
  const renderMessageTextWithActions = (text: string) => {
    const pattern = /\[Add to Cart:\s*(prod-\d+)\]/i;
    const match = text.match(pattern);

    if (!match) {
      return <p className="leading-relaxed mt-1 text-slate-300 font-sans text-xs whitespace-pre-line">{text}</p>;
    }

    const prodId = match[1];
    const plainText = text.replace(pattern, "").trim();
    const matchingProduct = productsList.find(p => p.id === prodId);

    return (
      <div className="space-y-3 font-sans text-xs">
        <div className="leading-relaxed mt-1 text-slate-300 whitespace-pre-wrap">{plainText}</div>
        {matchingProduct && (
          <div className="mt-2.5 p-3 bg-purple-950/35 border border-purple-800/30 rounded-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-1 duration-150">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src={matchingProduct.image} alt={matchingProduct.name} className="w-8 h-8 rounded-lg object-cover border border-purple-500/10 shrink-0" />
              <div className="min-w-0">
                <h5 className="text-[10.5px] font-black text-white uppercase truncate tracking-tight">{matchingProduct.name}</h5>
                <span className="text-[9px] font-mono text-purple-350">${matchingProduct.price.toFixed(2)} — In stock</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                addToCart(matchingProduct);
                setNotification({ text: `Dispensed ${matchingProduct.name} to packaging line!`, isError: false });
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-505 text-white font-mono text-[9px] font-black uppercase tracking-wider rounded-lg transition-all scale-100 hover:scale-102 cursor-pointer inline-flex items-center gap-1 shrink-0"
            >
              <ShoppingCart className="w-3 h-3" />
              Add directly
            </button>
          </div>
        )}
      </div>
    );
  };
  
  // Newsletter state
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  // Cart & Checkout States
  const [cart, setCart] = useState<{ id: string; name: string; price: number; image: string; category: string; quantity: number; stock: number }[]>([]);
  const [cartTotals, setCartTotals] = useState({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
  const [loadingCart, setLoadingCart] = useState(false);
  const [checkoutAddress, setCheckoutAddress] = useState({
    fullName: "",
    line1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States"
  });
  const [paymentMethod, setPaymentMethod] = useState<"card" | "upi" | "cod" | "razorpay">("razorpay");
  const [razorpayPaying, setRazorpayPaying] = useState(false);
  const [showSimulationModal, setShowSimulationModal] = useState(false);
  const [simulatedOrderContext, setSimulatedOrderContext] = useState<any | null>(null);
  const [showFailurePage, setShowFailurePage] = useState(false);
  const [failedRazorpayDetails, setFailedRazorpayDetails] = useState<any | null>(null);
  const [simulationMethod, setSimulationMethod] = useState<"card" | "upi" | "netbanking">("upi");
  const [cardDetails, setCardDetails] = useState({
    cardNumber: "",
    expiry: "",
    cvv: ""
  });
  const [upiId, setUpiId] = useState("");
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ text: string; isError: boolean } | null>(null);

  const alertProductNotice = (text: string) => {
    setNotification({ text, isError: false });
    setTimeout(() => setNotification(null), 3000);
  };

  const alertProductError = (text: string) => {
    setNotification({ text, isError: true });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchCart = async () => {
    try {
      setLoadingCart(true);
      const res = await fetch("/api/cart");
      const data = await res.json();
      if (data.success) {
        setCart(data.items || []);
        setCartTotals(data.totals);
      }
    } catch (e) {
      console.error("Error fetching cart from backend:", e);
    } finally {
      setLoadingCart(false);
    }
  };

  const addToCart = async (product: any) => {
    try {
      const res = await fetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          stock: product.stock
        })
      });
      const data = await res.json();
      if (data.success) {
        setCart(data.items);
        setCartTotals(data.totals);
        alertProductNotice(`${product.name} added to cart!`);
      } else {
        alertProductError(data.error || "Could not add to cart");
      }
    } catch (e) {
      console.error("Error adding to cart:", e);
    }
  };

  const removeFromCart = async (id: string) => {
    try {
      const res = await fetch("/api/cart/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.success) {
        setCart(data.items);
        setCartTotals(data.totals);
        alertProductNotice("Removed from cart.");
      }
    } catch (e) {
      console.error("Error removing from cart:", e);
    }
  };

  const updateQuantity = async (id: string, qty: number) => {
    try {
      const res = await fetch("/api/cart/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, quantity: qty })
      });
      const data = await res.json();
      if (data.success) {
        setCart(data.items);
        setCartTotals(data.totals);
      } else {
        alertProductError(data.error || "Cannot update quantity");
      }
    } catch (e) {
      console.error("Error updating quantity:", e);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPayment = async () => {
    try {
      setOrderError(null);
      setRazorpayPaying(true);

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        setOrderError("Could not load Razorpay SDK. Please check your internet connection.");
        alertProductError("Razorpay SDK Failed");
        setRazorpayPaying(false);
        return;
      }

      // 1. Create Order on the back-end (it automatically converts USD totals to INR)
      const res = await fetch("/api/payment/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: checkoutAddress
        })
      });

      const data = await res.json();
      if (!data.success) {
        setOrderError(data.error || "Could not instantiate Razorpay order request.");
        alertProductError("Order Creation Failed");
        setRazorpayPaying(false);
        return;
      }

      const { order, keyId, isMock } = data;

      if (isMock) {
        // Trigger high-fidelity internal Razorpay sandbox simulation dashboard
        setSimulatedOrderContext({
          id: order.id,
          amount: order.amount,
          currency: order.currency,
          receipt: order.receipt,
          keyId: keyId
        });
        setShowSimulationModal(true);
        setRazorpayPaying(false);
      } else {
        // Launch real Razorpay Web Widget overlay
        const options = {
          key: keyId,
          amount: order.amount,
          currency: order.currency,
          name: "DK Hive Logistics",
          description: "Gateway Settlement Clearance",
          order_id: order.id,
          handler: async function (response: any) {
            try {
              setRazorpayPaying(true);
              const verifyRes = await fetch("/api/payment/razorpay/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                })
              });

              const verifyData = await verifyRes.json();
              if (verifyData.success) {
                setPlacedOrder(verifyData.order);
                alertProductNotice("Transaction Authorized and Validated!");
                setCart([]);
                setCartTotals({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
              } else {
                setFailedRazorpayDetails({
                  orderId: order.id,
                  reason: verifyData.error || "Decryption check rejected"
                });
                setShowFailurePage(true);
              }
            } catch (err) {
              console.error("verify_fetch_err", err);
              setOrderError("Authorization transmission failed.");
            } finally {
              setRazorpayPaying(false);
            }
          },
          prefill: {
            name: checkoutAddress.fullName,
            email: "client@dkhive.io",
            contact: "+919876543210"
          },
          theme: {
            color: "#6366f1"
          },
          modal: {
            ondismiss: function () {
              alertProductNotice("Razorpay dialogue dismissed.");
              setRazorpayPaying(false);
            }
          }
        };

        const rzpWidget = new (window as any).Razorpay(options);
        
        rzpWidget.on("payment.failed", function (response: any) {
          setFailedRazorpayDetails({
            orderId: order.id,
            reason: response.error?.description || "Gateway payment declined"
          });
          setShowFailurePage(true);
          setRazorpayPaying(false);
        });

        rzpWidget.open();
      }
    } catch (err) {
      console.error("rzp_payment_workflow_err", err);
      setOrderError("Logistics ledger connection failure.");
      setRazorpayPaying(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);

    // Validation
    if (!checkoutAddress.fullName.trim() || !checkoutAddress.line1.trim() || !checkoutAddress.city.trim() || !checkoutAddress.postalCode.trim()) {
      setOrderError("Please complete all required shipping Address fields.");
      alertProductError("Form validation failed.");
      return;
    }

    if (paymentMethod === "razorpay") {
      handleRazorpayPayment();
      return;
    }

    if (paymentMethod === "card") {
      if (!cardDetails.cardNumber.trim() || !cardDetails.expiry.trim() || !cardDetails.cvv.trim()) {
        setOrderError("Please enter valid Credit Card details.");
        alertProductError("Invalid payment configuration.");
        return;
      }
    } else if (paymentMethod === "upi") {
      if (!upiId.trim()) {
        setOrderError("Please specify a valid UPI Identification handle.");
        alertProductError("Missing UPI registration.");
        return;
      }
    }

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: checkoutAddress,
          paymentMethod,
          paymentDetails: {
            cardNumber: cardDetails.cardNumber,
            expiry: cardDetails.expiry,
            cvv: cardDetails.cvv,
            upiId
          }
        })
      });

      const data = await res.json();
      if (data.success) {
        setPlacedOrder(data.order);
        alertProductNotice("Transaction Authorized and Dispatched!");
        
        // Reset local cart status
        setCart([]);
        setCartTotals({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
      } else {
        setOrderError(data.error || "Order dispatch failed.");
        alertProductError(data.error || "Clearance failed.");
      }
    } catch {
      setOrderError("Logistics server connection failure. Please try again.");
      alertProductError("Network timeout.");
    }
  };

  const [categories, setCategories] = useState<any[]>([
    { id: "wearables", name: "Smart Wearables", icon: Watch, count: 24, bg: "from-blue-600/20 to-indigo-600/20" },
    { id: "audio", name: "Premium Audio", icon: Headphones, count: 18, bg: "from-violet-600/20 to-fuchsia-600/20" },
    { id: "fitness", name: "Fitness & Health", icon: Activity, count: 12, bg: "from-emerald-600/20 to-teal-600/20" },
    { id: "smart-home", name: "Home Intelligence", icon: Home, count: 31, bg: "from-amber-600/20 to-orange-600/20" },
    { id: "charging", name: "Power Accessories", icon: Zap, count: 15, bg: "from-pink-600/20 to-rose-600/20" },
  ]);

  const [productsList, setProductsList] = useState<any[]>([
    {
      id: "prod-01",
      name: "Smart Watch Active Pro X",
      description: "AI-Enhanced fitness tracker with real-time health diagnostics, sleep reports, and spatial GPS.",
      price: 89.90,
      originalPrice: 129.90,
      category: "Smart Wearables",
      rating: 4.8,
      reviewsCount: 156,
      image: "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=600",
      badge: "AI Hot Pick",
      stock: 24
    },
    {
      id: "prod-02",
      name: "SonicWave ANC Headphones",
      description: "Audiophile grade acoustic driver with smart active noise cancellation, ambient passthrough, and 60hr power.",
      price: 149.90,
      originalPrice: 199.90,
      category: "Premium Audio",
      rating: 4.9,
      reviewsCount: 204,
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600",
      badge: "Best Seller",
      stock: 12
    },
    {
      id: "prod-03",
      name: "OmniCharger MultiDock-4",
      description: "150W high efficiency GaN dynamic power distribution block with safety status digital metrics display panel.",
      price: 44.90,
      originalPrice: 59.90,
      category: "Power Accessories",
      rating: 4.7,
      reviewsCount: 88,
      image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=600",
      stock: 35
    },
    {
      id: "prod-04",
      name: "AuraRing Sleep Monitor",
      description: "Zero-profile smart ring wrapping micro temp/blood oxygen tracking modules inside a titanium casing.",
      price: 199.90,
      category: "Fitness & Health",
      rating: 4.9,
      reviewsCount: 312,
      image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600",
      badge: "Limited Stock",
      stock: 5
    },
    {
      id: "prod-05",
      name: "NestAI Intelligence Hub Pro",
      description: "Smart ambient central touchscreen managing security systems, connected feeds, and local energy savings.",
      price: 124.90,
      originalPrice: 159.90,
      category: "Home Intelligence",
      rating: 4.6,
      reviewsCount: 94,
      image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&q=80&w=600",
      stock: 18
    },
    {
      id: "prod-06",
      name: "SonicEarbuds Active ANC",
      description: "Ultra light in-ear buds with custom bone conduction mic arrays, IPX7 sweat rating, and spatial sound.",
      price: 69.90,
      originalPrice: 99.90,
      category: "Premium Audio",
      rating: 4.7,
      reviewsCount: 142,
      image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&q=80&w=600",
      badge: "Popular",
      stock: 40
    },
    {
      id: "prod-07",
      name: "PulseTracker Aura Band",
      description: "Continuous heart rate, HRV, body temp, and stress management wrist interface with up to 14 days of charge.",
      price: 79.90,
      originalPrice: 109.90,
      category: "Fitness & Health",
      rating: 4.5,
      reviewsCount: 76,
      image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&q=80&w=600",
      stock: 22
    },
    {
      id: "prod-08",
      name: "GaN Charging Hub 120W",
      description: "Slimline high-speed laptop/mobile power brick charger with four active USB-C dynamic allocation ports.",
      price: 34.90,
      category: "Power Accessories",
      rating: 4.8,
      reviewsCount: 55,
      image: "https://images.unsplash.com/photo-1541140111813-822239857354?auto=format&fit=crop&q=80&w=600",
      stock: 45
    },
    {
      id: "prod-09",
      name: "Lumina Smart LED Bulbs",
      description: "RGB color changing lights offering Alexa, Google, and Apple integrations with responsive AI audio-synced flash loops.",
      price: 24.90,
      originalPrice: 39.90,
      category: "Home Intelligence",
      rating: 4.4,
      reviewsCount: 112,
      image: "https://images.unsplash.com/photo-1550537687-c91072c4792d?auto=format&fit=crop&q=80&w=600",
      stock: 50
    }
  ]);



  // Sync cart status on load
  useEffect(() => {
    fetchCart();

    const loadCatalog = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch("/api/admin/products"),
          fetch("/api/admin/categories")
        ]);
        const [pData, cData] = await Promise.all([pRes.json(), cRes.json()]);
        if (pData.success) {
          setProductsList(pData.products);


        }
        if (cData.success) {
          const iconMap: { [key: string]: any } = {
            "wearables": Watch,
            "audio": Headphones,
            "fitness": Activity,
            "smart-home": Home,
            "charging": Zap
          };
          const mappedCats = cData.categories.map((cat: any) => ({
            id: cat.id,
            name: cat.name,
            icon: iconMap[cat.id] || FolderOpen,
            count: cat.count || 0,
            bg: cat.bg || "from-slate-650/20 to-slate-800/20"
          }));
          setCategories(mappedCats);
        }
      } catch (err) {
        console.warn("Dynamic catalog fetch skipped structured initial state matrices:", err);
      }
    };
    
    loadCatalog();
  }, [activeSubTab]);

  // 4a. Fetch Product Review Sentiment Analysis and Paired recommendations on detail select
  useEffect(() => {
    if (selectedProduct) {
      setLoadingSentiment(true);
      setSentimentAnalysis(null);
      fetch("/api/gemini/analyze-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: selectedProduct.id })
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setSentimentAnalysis(data.analysis);
          }
        })
        .catch(err => console.error("Error fetching review sentiment index:", err))
        .finally(() => setLoadingSentiment(false));

      setLoadingRecommendations(true);
      setAiRecommendations([]);
      fetch("/api/gemini/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartIds: cart.map(item => item.id),
          currentProductId: selectedProduct.id
        })
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setAiRecommendations(data.recommendations);
          }
        })
        .catch(err => console.error("Error fetching recommendations matrix:", err))
        .finally(() => setLoadingRecommendations(false));
    }
  }, [selectedProduct]);

  // 3a. Smart Product Search Execute Function
  const executeAiSearch = async (queryText: string) => {
    if (!queryText.trim()) {
      setUseAiSearch(false);
      setAiSearchResults(null);
      return;
    }
    try {
      setSearchingAi(true);
      const res = await fetch("/api/gemini/smart-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: queryText })
      });
      const data = await res.json();
      if (data.success) {
        setAiSearchResults(data.results);
        setUseAiSearch(true);
      }
    } catch (err) {
      console.error("AI Smart Search failure:", err);
    } finally {
      setSearchingAi(false);
    }
  };

  const itemsPerPage = 4;

  const featured = productsList.filter(p => p.badge === "AI Hot Pick" || p.badge === "Best Seller");
  const bestSellersProducts = productsList.filter(p => p.rating >= 4.8);

  const filteredProducts = useMemo(() => {
    if (useAiSearch && aiSearchResults) {
      return aiSearchResults
        .map(sr => {
          const prod = productsList.find(p => p.id === sr.id);
          if (!prod) return null;
          return {
            ...prod,
            aiScore: sr.relevanceScore,
            aiReason: sr.matchExplanation
          };
        })
        .filter((p): p is any => {
          if (!p) return false;
          const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
          const matchesPrice = p.price <= maxPrice;
          const matchesRating = p.rating >= minRating;
          return matchesCategory && matchesPrice && matchesRating;
        });
    }

    return productsList.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                            p.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
      const matchesPrice = p.price <= maxPrice;
      const matchesRating = p.rating >= minRating;
      return matchesSearch && matchesCategory && matchesPrice && matchesRating;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "rating-desc") return b.rating - a.rating;
      return 0;
    });
  }, [useAiSearch, aiSearchResults, productsList, search, selectedCategory, maxPrice, minRating, sortBy]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProducts, currentPage]);

  const toggleWishlist = (id: string) => {
    setWishlist(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <div className="w-full bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden flex flex-col font-sans mb-8">
      
      {/* LOCAL SIMULATION NAVBAR HEADER */}
      <div className="bg-slate-900 px-4 py-4 md:px-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <ShoppingBag className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold uppercase text-white tracking-widest">DK Hive Storefront</span>
              <span className="text-[9px] font-mono font-bold bg-indigo-600/20 text-indigo-400 px-1.5 py-0.5 rounded uppercase tracking-wider border border-indigo-500/20">Next.js Live Stage</span>
            </div>
            <p className="text-[10px] text-slate-500">Working end-to-end interactive mock interface with advanced state managers</p>
          </div>
        </div>

        {/* PAGE NAVIGATION BUTTONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setActiveSubTab("home"); setSearch(""); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "home" 
                ? "bg-slate-800 text-white border-slate-700 font-bold" 
                : "text-slate-400 hover:text-white border-transparent hover:bg-slate-850"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Homepage
          </button>
          <button
            onClick={() => { setActiveSubTab("catalog"); setSearch(""); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "catalog" 
                ? "bg-slate-800 text-white border-slate-700 font-bold" 
                : "text-slate-400 hover:text-white border-transparent hover:bg-slate-850"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Catalog
            {wishlist.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-0.5" />
            )}
          </button>
          <button
            onClick={() => { setActiveSubTab("cart"); setPlacedOrder(null); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer relative ${
              activeSubTab === "cart" 
                ? "bg-slate-800 text-white border-slate-700 font-bold" 
                : "text-slate-400 hover:text-white border-transparent hover:bg-slate-850"
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Active Cart
            {cart.reduce((sum, item) => sum + item.quantity, 0) > 0 && (
              <span className="bg-indigo-600 text-white text-[9px] font-black font-mono w-4.5 h-4.5 rounded-full flex items-center justify-center border border-slate-900 absolute -top-1 -right-1">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
          </button>
          <button
            onClick={() => { setActiveSubTab("assistant"); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "assistant" 
                ? "bg-purple-900/30 text-purple-200 border-purple-500/30 font-bold shadow-[0_0_15px_rgba(168,85,247,0.1)]" 
                : "text-purple-400 hover:text-purple-300 border-transparent hover:bg-purple-950/10"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            AI Advisor
          </button>
          <button
            onClick={() => { setActiveSubTab("checkout"); setPlacedOrder(null); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "checkout" 
                ? "bg-slate-800 text-white border-slate-700 font-bold" 
                : "text-slate-400 hover:text-white border-transparent hover:bg-slate-850"
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Checkout
          </button>
        </div>
      </div>

      {notification && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 animate-in slide-in-from-bottom-2 duration-150 ${
          notification.isError
            ? "bg-red-950 border-red-500/30 text-red-200"
            : "bg-slate-900 border-indigo-500/30 text-indigo-200"
        }`}>
          <div className={`w-2 h-2 rounded-full ${notification.isError ? "bg-red-500" : "bg-indigo-500 animate-pulse"}`} />
          <span className="text-xs font-mono font-bold uppercase tracking-wider">{notification.text}</span>
        </div>
      )}

      {activeSubTab === "home" ? (
        /* HOMEPAGE VIEW RENDERED IN LIVE PREVIEW */
        <div className="flex flex-col bg-slate-950">
          
          {/* HERO HERO HERO */}
          <section className="relative px-6 py-16 md:px-12 md:py-24 overflow-hidden border-b border-slate-900 bg-gradient-to-b from-slate-900/60 via-slate-950 to-slate-950 text-center md:text-left">
            <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/5 blur-3xl rounded-full" />
            <div className="absolute -bottom-10 -left-10 w-96 h-96 bg-emerald-600/5 blur-3xl rounded-full" />

            <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12 relative z-10">
              <div className="flex-1 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 text-[10px] font-mono uppercase tracking-wider font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Geometric Balance Design
                </div>
                <h1 className="text-3xl md:text-5xl font-black text-white leading-tight tracking-tight">
                  Next-Gen Artificial Intelligence <span className="text-indigo-400 font-mono tracking-normal">Hardware Node Solutions</span>
                </h1>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed max-w-lg">
                  Deploy secure IoT microcomputers, wearables, spatial stereo headphones, and continuous Temp/HRV monitors directly configured for real-time edge processing.
                </p>
                
                <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start pt-2">
                  <button
                    onClick={() => setActiveSubTab("catalog")}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                  >
                    Launch System Catalog
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const el = document.getElementById("featured-grid-view");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 hover:border-slate-700 px-6 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    View Top Products
                  </button>
                </div>
              </div>

              <div className="flex-1 max-w-sm md:max-w-md">
                <div className="relative p-2 bg-gradient-to-tr from-slate-900 to-indigo-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                  <div className="absolute top-3 left-3 bg-indigo-600/20 text-indigo-400 font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider border border-indigo-500/30">
                    Latest Flagship Core
                  </div>
                  <img
                    src="https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=600"
                    alt="Wearables Core"
                    className="rounded-2xl opacity-80 w-full h-64 object-cover object-center"
                  />
                  <div className="p-4 bg-slate-950/90 border-t border-slate-850 rounded-b-2xl mt-1 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500 font-mono uppercase">Featured Core Module</p>
                      <h4 className="text-xs font-bold text-white uppercase">Smart Watch Active Pro X</h4>
                    </div>
                    <span className="text-xs font-bold font-mono text-indigo-400">$89.90</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BRAG VALUES STRIP */}
          <section className="bg-slate-900/40 border-b border-slate-950 py-8 px-6 md:px-12">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
              <div className="flex items-center gap-3.5 p-4 bg-slate-950/50 border border-slate-900 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-indigo-600/15 flex items-center justify-center text-indigo-400 shrink-0">
                  <Watch className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-white uppercase">Fully Enriched Specs</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Dual SoC, low draw BLE, high capacity Li-Po cells.</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 p-4 bg-slate-950/50 border border-slate-900 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-indigo-600/15 flex items-center justify-center text-indigo-400 shrink-0">
                  <Headphones className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-white uppercase">Certified Spatial Drivers</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">High definition audio codecs with smart spatial tuning.</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 p-4 bg-slate-950/50 border border-slate-900 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-indigo-600/15 flex items-center justify-center text-indigo-400 shrink-0">
                  <Zap className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-white uppercase">Fast Deployment Ready</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">All products pre-loaded with Docker/API firmware.</p>
                </div>
              </div>
            </div>
          </section>

          {/* DYNAMIC CATEGORIES GRID */}
          <section className="py-16 px-6 md:px-12 border-b border-slate-900">
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Interactive Index</h3>
                <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Browse System Categories</h2>
                <p className="text-slate-500 text-xs max-w-md mx-auto">Explore segmented options to lock down exact hardware components</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {categories.map((cat, idx) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        setActiveSubTab("catalog");
                        setCurrentPage(1);
                      }}
                      className="bg-slate-900/60 border border-slate-850 hover:border-indigo-500/40 p-5 rounded-2xl flex flex-col items-center justify-center text-center gap-3 hover:bg-slate-900 transition-all cursor-pointer group"
                    >
                      <div className={`p-3 rounded-xl bg-gradient-to-br ${cat.bg} group-hover:scale-105 transition-transform`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white group-hover:text-indigo-400 transition-colors uppercase">{cat.name}</h4>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">{cat.count} stock items</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* FEATURED INDUSTRIAL HARDWARE */}
          <section id="featured-grid-view" className="py-16 px-6 md:px-12 border-b border-slate-900 bg-slate-950/40">
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Hot Releases</h3>
                  <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Featured Hardware Modules</h2>
                </div>
                <button
                  onClick={() => { setSelectedCategory("All"); setActiveSubTab("catalog"); setSearch(""); }}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  Explore All 9 modules
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featured.map((prod) => (
                  <div key={prod.id} className="bg-slate-900/60 border border-slate-850 rounded-2xl overflow-hidden hover:border-slate-800 transition-all flex flex-col justify-between group relative">
                    <span className="absolute top-4 left-4 z-10 bg-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                      {prod.badge}
                    </span>
                    <div className="h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                      <img src={prod.image} alt={prod.name} className="object-cover w-full h-full opacity-80 group-hover:scale-105 transition-transform duration-300" />
                    </div>
                    <div className="p-5 space-y-4 flex-grow flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">{prod.category}</span>
                        <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-all line-clamp-1">{prod.name}</h3>
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-normal">{prod.description}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-850 pt-3">
                        <span className="text-xs font-mono font-bold text-white">${prod.price.toFixed(2)}</span>
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => { setSelectedProduct(prod); }}
                            className="bg-slate-800 hover:bg-slate-700 hover:text-white text-[10px] uppercase font-mono font-black px-2 py-1.5 border border-slate-750 text-slate-300 rounded-lg cursor-pointer"
                          >
                            Details
                          </button>
                          <button 
                            onClick={() => { addToCart(prod); }}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] uppercase font-mono font-black px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1"
                          >
                            <ShoppingCart className="w-3 h-3" />
                            +Cart
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BEST SELLERS CARDS */}
          <section className="py-16 px-6 md:px-12 border-b border-slate-900">
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Top Performers</h3>
                <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Best Selling Nodes</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {bestSellersProducts.slice(0, 3).map((prod) => (
                  <div key={prod.id} className="bg-slate-900/40 border border-slate-850 hover:border-slate-800 p-5 rounded-2xl flex gap-4 hover:bg-slate-900/60 transition-all group">
                    <img src={prod.image} alt={prod.name} className="w-16 h-16 rounded-xl object-cover shrink-0 opacity-80" />
                    <div className="flex-grow flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-mono text-slate-500 uppercase font-semibold">{prod.category}</span>
                        <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-1">{prod.name}</h4>
                        <div className="flex items-center gap-1 text-[9px] text-slate-400 font-mono">
                          <Star className="w-2.5 h-2.5 text-amber-400 fill-current" />
                          <span className="font-bold text-slate-300">{prod.rating}</span>
                          <span>({prod.reviewsCount} reviews)</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs font-mono font-bold text-white">${prod.price.toFixed(2)}</span>
                        <button 
                          onClick={() => { setSelectedProduct(prod); }}
                          className="text-[9px] text-indigo-400 hover:text-indigo-300 font-mono font-bold cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* REALISTIC TESTIMONIALS */}
          <section className="py-16 px-6 md:px-12 border-b border-slate-900 bg-slate-950/40">
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Verified Feedback</h3>
                <h2 className="text-2xl font-bold text-white tracking-tight uppercase">User Recommendations</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" />
                  </div>
                  <p className="text-xs text-slate-300 italic">
                    "The integration of OmniCharger MultiDock-4 with our edge rigs was seamless. The safety metrics screen is gorgeous and lets us monitor high-draw BLE nodes perfectly. Highly recommend!"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-600/25 border border-indigo-500/20 flex items-center justify-center font-bold text-xs text-indigo-400 font-mono">
                      EA
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase">Ethan Anderson</h4>
                      <p className="text-[10px] text-slate-500">Lead IoT Systems Architect, NetSec</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" /><Star className="w-3.5 h-3.5 fill-current" />
                  </div>
                  <p className="text-xs text-slate-300 italic">
                    "Smart Watch Active Pro X is a powerhouse. Using the raw biometric reporting endpoints, our team has integrated custom sleep tracking ML algorithms directly onto our central server dashboard."
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-600/25 border border-indigo-500/20 flex items-center justify-center font-bold text-xs text-indigo-400 font-mono">
                      SR
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase">Sienna Ramirez</h4>
                      <p className="text-[10px] text-slate-500">Principal Health Scientist, BioVitals</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* NEWSLETTER FORM */}
          <section className="py-16 px-6 md:px-12 text-center">
            <div className="max-w-xl mx-auto space-y-6">
              <div className="w-12 h-12 bg-indigo-600/10 border border-indigo-500/25 rounded-2xl flex items-center justify-center text-indigo-400 mx-auto">
                <Mail className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold text-white uppercase">Subscribe To Node Releases</h3>
                <p className="text-slate-500 text-xs">Stay informed on security patches, BLE firmware rollouts, and pricing drop thresholds.</p>
              </div>

              {subscribed ? (
                <div className="bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl p-4 font-semibold">
                  ✓ Successfully subscribed! You will receive IoT firmware digests.
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl max-w-md mx-auto">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter engineering email address..."
                    className="flex-grow bg-transparent px-4 text-xs font-mono text-white placeholder-slate-600 focus:outline-none"
                  />
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase px-4 py-2.5 rounded-lg transition-all cursor-pointer">
                    Join List
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      ) : activeSubTab === "catalog" ? (
        /* PRODUCT LISTING PAGE (COMPREHENSIVE LAYOUT) */
        <div className="flex flex-col bg-slate-950">
          
          {/* CATALOG HEADER PANEL */}
          <div className="bg-gradient-to-r from-slate-900/80 to-slate-950 border-b border-slate-900 px-6 py-10 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Complete Inventory Catalog</p>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-0.5">Explore System Modules</h2>
              <p className="text-slate-500 text-xs mt-1">Refine verified nodes by ratings, budget constraints, or categorical taglines</p>
            </div>
            
            <div className="flex items-center gap-3 justify-center">
              <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl text-center min-w-[110px]">
                <p className="text-lg font-black text-white">{filteredProducts.length}</p>
                <p className="text-[9px] text-slate-500 uppercase font-mono tracking-wider">Matched Nodes</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl text-center min-w-[110px]">
                <p className="text-lg font-black text-indigo-400">{wishlist.length}</p>
                <p className="text-[9px] text-slate-500 uppercase font-mono tracking-wider">Wishlisted</p>
              </div>
            </div>
          </div>

          <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
            
            {/* SIDEBAR FILTERS CONTROL */}
            <aside className="lg:col-span-1 space-y-5">
              <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-6">
                
                {/* HEAD IN FILTER */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <h3 className="font-bold text-white uppercase text-xs tracking-wider flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                    Filters
                  </h3>
                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("All");
                      setMaxPrice(250);
                      setMinRating(0);
                      setSortBy("featured");
                      setCurrentPage(1);
                    }}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    Clear All
                  </button>
                </div>

                {/* SEARCH INPUT */}
                <div className="space-y-2">
                  <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold flex items-center justify-between">
                    <span>Search Keywords</span>
                    {useAiSearch && (
                      <span className="text-[8px] bg-purple-950/50 border border-purple-500/20 text-purple-300 font-mono px-1 py-0.5 rounded animate-pulse">AI Active</span>
                    )}
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => { 
                        setSearch(e.target.value); 
                        setCurrentPage(1);
                        if (useAiSearch && !e.target.value.trim()) {
                          setUseAiSearch(false);
                          setAiSearchResults(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && search.trim()) {
                          executeAiSearch(search);
                        }
                      }}
                      placeholder="e.g., fitness and fatigue tracker..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-850/40">
                    <button
                      type="button"
                      onClick={() => executeAiSearch(search)}
                      disabled={searchingAi || !search.trim()}
                      className={`flex-grow text-[9px] font-mono font-bold px-2 py-1.5 rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        useAiSearch 
                          ? "bg-purple-950/40 text-purple-200 border-purple-500/40" 
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <Sparkles className={`w-3 h-3 text-purple-400 ${searchingAi ? 'animate-spin' : ''}`} />
                      {searchingAi ? "AI Reading Specs..." : useAiSearch ? "Consult AI Re-Search" : "Semantic AI Search"}
                    </button>
                    {useAiSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setUseAiSearch(false);
                          setAiSearchResults(null);
                        }}
                        className="text-[9px] text-slate-500 hover:text-slate-400 font-mono underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* CATEGORIES BUTTON FILTER */}
                <div className="space-y-1.5">
                  <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Select Category</label>
                  <div className="space-y-1">
                    {["All", "Smart Wearables", "Premium Audio", "Fitness & Health", "Home Intelligence", "Power Accessories"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => { setSelectedCategory(cat); setCurrentPage(1); }}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer ${
                          selectedCategory === cat
                            ? "bg-indigo-600/20 border border-indigo-500/40 text-white font-extrabold"
                            : "text-slate-400 hover:bg-slate-850 hover:text-white border border-transparent"
                        }`}
                      >
                        <span>{cat}</span>
                        {selectedCategory === cat && <Check className="w-3 h-3 text-indigo-400" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PRICE SLIDER */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Max System Budget</label>
                    <span className="text-xs font-mono font-bold text-white">${maxPrice}</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="250"
                    step="5"
                    value={maxPrice}
                    onChange={(e) => { setMaxPrice(Number(e.target.value)); setCurrentPage(1); }}
                    className="w-full accent-indigo-500 cursor-pointer h-1 bg-slate-850 rounded"
                  />
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span>$20.00</span>
                    <span>$250.00</span>
                  </div>
                </div>

                {/* RATING THRESHOLD BUTTONS */}
                <div className="space-y-1.5">
                  <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Minimum Rating</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 4.5, 4.8].map((stars) => (
                      <button
                        key={stars}
                        onClick={() => { setMinRating(stars); setCurrentPage(1); }}
                        className={`py-1.5 rounded-lg border text-[10px] font-mono font-bold text-center transition-colors cursor-pointer ${
                          minRating === stars
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-400 font-extrabold"
                            : "bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300"
                        }`}
                      >
                        {stars === 0 ? "Any" : stars + " ★"}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </aside>

            {/* PRODUCT CATALOG COLUMN */}
            <main className="lg:col-span-3 space-y-6">
              
              {/* SORT OPTIONS HEADER ROW */}
              <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-300">Sort Matrix:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer font-semibold"
                  >
                    <option value="featured">Best Sellers Score</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating-desc">Rating: Highest Reviews</option>
                  </select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <p className="text-[10px] text-slate-500 font-mono">
                    Showing {filteredProducts.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}-
                    {Math.min(currentPage * itemsPerPage, filteredProducts.length)} of {filteredProducts.length} items
                  </p>
                  
                  <div className="flex items-center gap-1 border border-slate-800 p-0.5 bg-slate-950 rounded-lg">
                    <button 
                      onClick={() => setViewMode("grid")}
                      className={`p-1 rounded ${viewMode === "grid" ? "bg-slate-800 text-white" : "text-slate-500"}`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => setViewMode("list")}
                      className={`p-1 rounded ${viewMode === "list" ? "bg-slate-800 text-white" : "text-slate-500"}`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* EMPTY RESULTS STATE */}
              {filteredProducts.length === 0 && (
                <div className="bg-slate-900 border border-slate-855 p-12 rounded-2xl text-center space-y-4">
                  <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-500">
                    <Filter className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">No Modules Found</h4>
                    <p className="text-slate-500 text-xs max-w-xs mx-auto mt-0.5">We could not locate products aligning with your selected parameters. Try widening filters.</p>
                  </div>
                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("All");
                      setMaxPrice(250);
                      setMinRating(0);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase px-4 py-2 rounded-xl transition-all cursor-pointer"
                  >
                    Clear Search Queries
                  </button>
                </div>
              )}

              {/* GRID MODE */}
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {paginatedProducts.map((prod) => (
                    <div 
                      key={prod.id} 
                      className="bg-slate-900/40 border border-slate-850 rounded-2xl overflow-hidden hover:border-slate-800 hover:bg-slate-900/60 transition-all flex flex-col justify-between group relative"
                    >
                      {prod.aiScore !== undefined ? (
                        <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider flex items-center gap-1 shadow-md shadow-purple-500/20 border border-purple-500/30">
                          <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                          {prod.aiScore}% Match
                        </span>
                      ) : prod.badge ? (
                        <span className="absolute top-4 left-4 z-10 bg-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                          {prod.badge}
                        </span>
                      ) : null}

                      <button 
                        onClick={() => toggleWishlist(prod.id)}
                        className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-950/80 border border-slate-850 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <Heart className={`w-3.5 h-3.5 ${wishlist.includes(prod.id) ? "fill-red-500 text-red-500 scale-110" : ""}`} />
                      </button>

                      <div className="h-40 bg-slate-950 flex items-center justify-center overflow-hidden">
                        <img src={prod.image} alt={prod.name} className="object-cover w-full h-full opacity-80 group-hover:scale-102 transition-transform duration-300" />
                      </div>

                      <div className="p-5 flex-grow flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase font-semibold">{prod.category}</span>
                          <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-1">{prod.name}</h3>
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{prod.description}</p>
                          {prod.aiReason && (
                            <div className="mt-2 text-purple-300 text-[10px] leading-relaxed bg-purple-950/20 border border-purple-800/30 p-2 rounded-lg flex items-start gap-1.5 font-mono">
                              <Sparkles className="w-3 h-3 text-purple-400 mt-0.5 shrink-0" />
                              <span>{prod.aiReason}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 space-y-3 border-t border-slate-850/60">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <div className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-400 fill-current" />
                              <span className="text-slate-200 font-bold">{prod.rating}</span>
                              <span className="text-[9px] text-slate-500">({prod.reviewsCount})</span>
                            </div>
                            <span className="text-[9px] text-slate-500 uppercase">Stock: {prod.stock} items</span>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-sm font-mono font-bold text-white">${prod.price.toFixed(2)}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setSelectedProduct(prod)}
                                className="bg-indigo-600/10 border border-indigo-500/20 hover:bg-slate-800 text-indigo-400 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                              >
                                Details
                              </button>
                              <button
                                onClick={() => addToCart(prod)}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* LIST MODE */
                <div className="space-y-4">
                  {paginatedProducts.map((prod) => (
                    <div 
                      key={prod.id} 
                      className="bg-slate-900/40 border border-slate-850 rounded-2xl overflow-hidden hover:border-slate-800 hover:bg-slate-900/60 transition-all flex flex-col sm:flex-row group relative"
                    >
                      <button 
                        onClick={() => toggleWishlist(prod.id)}
                        className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-950/80 border border-slate-850 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <Heart className={`w-3.5 h-3.5 ${wishlist.includes(prod.id) ? "fill-red-500 text-red-500 scale-110" : ""}`} />
                      </button>

                      <div className="relative w-full sm:w-40 h-40 sm:h-auto bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                        <img src={prod.image} alt={prod.name} className="object-cover w-full h-full opacity-80" />
                        {prod.aiScore !== undefined ? (
                          <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider flex items-center gap-1 shadow-lg shadow-purple-500/15">
                            <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                            {prod.aiScore}% Match
                          </span>
                        ) : prod.badge ? (
                          <span className="absolute top-4 left-4 z-10 bg-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                            {prod.badge}
                          </span>
                        ) : null}
                      </div>

                      <div className="p-5 flex-grow flex flex-col justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase font-semibold">{prod.category}</span>
                          <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">{prod.name}</h3>
                          <p className="text-xs text-slate-400 leading-normal">{prod.description}</p>
                          {prod.aiReason && (
                            <div className="mt-1.5 px-3 py-1.5 bg-purple-950/20 text-purple-300 font-mono text-[10px] rounded-lg border border-purple-900/30 flex items-center gap-2">
                              <Sparkles className="w-3 h-3 text-purple-400 shrink-0 select-none animate-pulse" />
                              <span><strong>AI Semantic Verdict:</strong> {prod.aiReason}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-850/60 pt-3 text-xs font-mono">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-400 fill-current" />
                              <span className="text-slate-200 font-bold">{prod.rating}</span>
                              <span className="text-[9px] text-slate-500">({prod.reviewsCount})</span>
                            </div>
                            <span className="text-slate-705">|</span>
                            <span className="text-[9px] text-slate-505 uppercase">Stock: {prod.stock} nodes</span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <span className="font-extrabold text-white text-sm">${prod.price.toFixed(2)}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setSelectedProduct(prod)}
                                className="bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 text-slate-300 text-[10px] uppercase font-mono font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                              >
                                Specs
                              </button>
                              <button
                                onClick={() => addToCart(prod)}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] uppercase font-mono font-bold px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                +Cart
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* PAGINATION CONTROLS */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-6 border-t border-slate-900">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-400 hover:text-white transition-colors disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>

                  <div className="flex items-center gap-1 border border-slate-850 p-0.5 bg-slate-950 rounded-lg">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-7 h-7 text-xs font-mono font-black rounded-md transition-colors cursor-pointer ${
                          currentPage === (i + 1)
                            ? "bg-indigo-600 text-white font-black"
                            : "text-slate-500 hover:text-white"
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-400 hover:text-white transition-colors disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

            </main>
          </div>
        </div>
      ) : activeSubTab === "cart" ? (
        /* CART PAGE VIEW ELEMENT */
        <div className="flex flex-col bg-slate-950 p-6 md:p-12 space-y-8 animate-in fade-in duration-150">
          <div className="border-b border-slate-900 pb-5">
            <span className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Active Transaction payload</span>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-0.5">Your Active Cart</h2>
            <p className="text-slate-500 text-xs mt-1">Review your hardware core models, adjust volumes or proceed to checkout clearance</p>
          </div>

          {loadingCart ? (
            <div className="py-24 text-center space-y-3 font-mono">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
              <p className="text-slate-405 text-xs">Querying your live session cart payload...</p>
            </div>
          ) : cart.length === 0 ? (
            <div className="bg-slate-900 border border-slate-855 p-16 rounded-3xl text-center space-y-5">
              <div className="w-16 h-16 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-500">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-white text-base">Cart Payload is Currently Empty</h4>
                <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">You have not queued any high-performance DK Hive hardware nodes for active deployment. Add items from our catalog to instantiate.</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab("catalog")}
                className="bg-indigo-600 hover:bg-indigo-505 text-white font-extrabold text-xs uppercase px-6 py-3 rounded-xl transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Browse Catalog Modules
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* CART ITEMS LIST */}
              <div className="lg:col-span-2 space-y-4">
                {cart.map((item) => (
                  <div 
                    key={item.id} 
                    className="bg-slate-900/50 border border-slate-850 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 hover:border-slate-800 transition-all"
                  >
                    <div className="flex items-center gap-4 self-start sm:self-auto">
                      <img src={item.image} alt={item.name} className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-800" referrerPolicy="no-referrer" />
                      <div className="space-y-1">
                        <span className="text-[8px] font-mono tracking-widest text-indigo-400 uppercase font-bold">{item.category}</span>
                        <h4 className="text-xs sm:text-sm font-bold text-white leading-tight">{item.name}</h4>
                        <p className="text-[10px] font-mono text-slate-400">Unit Price: {"$"}{item.price.toFixed(2)}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto gap-6 border-t sm:border-t-0 border-slate-850 pt-3 sm:pt-0 shrink-0">
                      
                      {/* QUANTITY CONTROLLERS */}
                      <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono font-black text-white">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= (item.stock || 10)}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors disabled:opacity-20 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* ITEM TOTAL & TRASH */}
                      <div className="flex items-center gap-4 text-right">
                        <div className="font-mono">
                          <p className="text-xs font-bold text-white">{"$"}{(item.price * item.quantity).toFixed(2)}</p>
                          <p className="text-[9px] text-slate-500 font-normal">subtotal</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="p-2.5 bg-red-950/25 border border-red-950/40 text-red-400 hover:text-red-300 rounded-xl transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                    </div>
                  </div>
                ))}

                <div className="flex justify-between items-center bg-slate-950 border border-slate-900 p-4 rounded-2xl">
                  <span className="text-[10px] text-slate-505 font-mono uppercase tracking-wider">Session Memory persistence verified</span>
                  <button 
                    type="button"
                    onClick={async () => {
                      if (confirm("Are you sure you want to clear your current cart cargo payload?")) {
                        try {
                          await fetch("/api/cart/clear", { method: "POST" });
                          setCart([]);
                          setCartTotals({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
                          alertProductNotice("Active cart cleared.");
                        } catch(e) {}
                      }
                    }}
                    className="text-[10px] uppercase font-mono font-bold text-red-400 hover:text-red-300 tracking-wider flex items-center gap-1.5 cursor-pointer bg-red-950/10 hover:bg-red-950/30 px-3 py-1.5 border border-red-950/30 rounded-lg"
                  >
                    Clear Cart Memory
                  </button>
                </div>
              </div>

              {/* ORDER PRICE CALCULATION SUMMARY CARD */}
              <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-3xl space-y-6 lg:sticky lg:top-4">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 border-b border-slate-850 pb-3">Instantiated Cost Metrics</h3>
                
                <div className="space-y-3 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Base Subtotal</span>
                    <span className="text-white font-bold">{"$"}{cartTotals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Smart VAT / Gov Tax (18%)</span>
                    <span className="text-white font-bold">{"$"}{cartTotals.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Freight Logistics (Shipping)</span>
                    <span className="text-white font-bold">
                      {cartTotals.shipping === 0 ? (
                        <span className="text-emerald-400 font-bold uppercase tracking-wider">Free Delivery</span>
                      ) : (
                        `$${cartTotals.shipping.toFixed(2)}`
                      )}
                    </span>
                  </div>
                  {cartTotals.subtotal < 150 && (
                    <p className="text-[9px] text-indigo-400/80 leading-normal border-t border-slate-850/40 pt-2 font-sans">
                      💡 Tip: Add <b>{"$"}{(150 - cartTotals.subtotal).toFixed(2)}</b> more to qualify for <b>FREE Freight Logistics</b>!
                    </p>
                  )}
                  <div className="border-t border-indigo-500/20 pt-4 flex justify-between text-sm">
                    <span className="font-extrabold text-white">Estimated Grand Total</span>
                    <span className="font-extrabold text-indigo-400 text-base">{"$"}{cartTotals.total.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSubTab("checkout")}
                  className="w-full bg-indigo-600 hover:bg-indigo-505 text-white font-extrabold text-xs uppercase tracking-wider py-4 rounded-2xl cursor-pointer shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  Proceed to Secure Checkout
                </button>
              </div>

            </div>
          )}
        </div>
      ) : (
        /* SECURE CHECKOUT PAGE VIEW */
        <div className="flex flex-col bg-slate-950 p-6 md:p-12 space-y-8 animate-in fade-in duration-150">
          
          <div className="border-b border-slate-900 pb-5">
            <span className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase">Clearance & Gateway Settlement</span>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-0.5">Secure Order Settlement</h2>
            <p className="text-slate-500 text-xs mt-1">Populate shipping credentials and specify your prioritized settlement method</p>
          </div>

          {showFailurePage ? (
            /* DEDICATED FAILURE SCREEN */
            <div className="bg-slate-900 border border-red-950/40 p-10 md:p-16 rounded-3xl text-center max-w-2xl mx-auto space-y-6">
              <div className="w-16 h-16 bg-red-500/10 border border-red-500/25 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg md:text-xl font-bold text-red-450 uppercase tracking-tight">Razorpay payment Declined</h3>
                <p className="text-xs text-slate-450 font-mono">Reference Identification: <span className="text-slate-200 font-extrabold">{failedRazorpayDetails?.orderId}</span></p>
                <div className="text-xs text-red-350/90 max-w-sm mx-auto leading-relaxed mt-4 p-3 bg-red-950/15 border border-red-950/30 rounded-xl font-mono">
                  <b>Reason code:</b> {failedRazorpayDetails?.reason || "Authentication check declined at gateway."}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowFailurePage(false); }}
                  className="bg-red-650 hover:bg-red-600 text-white font-bold text-xs uppercase px-8 py-3.5 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2 font-mono"
                >
                  <RefreshCw className="w-4 h-4 animate-spin-slow" />
                  Retry Payment Call
                </button>
                <button
                  type="button"
                  onClick={() => { setShowFailurePage(false); setActiveSubTab("cart"); }}
                  className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-xs uppercase px-8 py-3.5 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2 font-mono"
                >
                  Return to Cart Cargo
                </button>
              </div>
            </div>
          ) : placedOrder ? (
            /* ORDER PLACED SCREEN (SUCCESS SCREEN) */
            <div className="bg-slate-900 border border-slate-850 p-8 md:p-16 rounded-3xl text-center max-w-3xl mx-auto space-y-6">
              <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg md:text-xl font-bold text-white uppercase tracking-tight">Order Processed Successfully!</h3>
                <p className="text-xs text-slate-450 font-mono">Order Verification Tag: <span className="text-indigo-400 font-extrabold">{placedOrder.orderId}</span></p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed mt-2">
                  Excellent! Your transaction clearance state is authorized. Node delivery is registered and scheduling has been dispatched.
                </p>
              </div>

              <div className="bg-slate-950 rounded-2xl p-6 border border-slate-850 text-left space-y-3 font-mono text-[11px] divide-y divide-slate-900/60 font-semibold max-w-xl mx-auto">
                <div className="pb-2.5 flex justify-between">
                  <span className="text-slate-500">Recipient Name</span>
                  <span className="text-white font-bold">{placedOrder.shippingAddress?.fullName}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500">Settlement Method</span>
                  <span className="text-white font-extrabold text-indigo-400 uppercase flex items-center gap-1.5">
                    <span className="inline-block w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping"></span>
                    {placedOrder.payment?.method === "razorpay" ? "Razorpay Gateway" : placedOrder.payment?.method}
                  </span>
                </div>
                {placedOrder.payment?.razorpayPaymentId && (
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Razorpay Payment ID</span>
                    <span className="text-indigo-300 font-bold">{placedOrder.payment?.razorpayPaymentId}</span>
                  </div>
                )}
                {placedOrder.payment?.razorpayOrderId && (
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Razorpay Order ID</span>
                    <span className="text-slate-350">{placedOrder.payment?.razorpayOrderId}</span>
                  </div>
                )}
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500">Est. Logistics Arrival</span>
                  <span className="text-white font-bold text-emerald-400">{placedOrder.estimatedDelivery}</span>
                </div>
                {placedOrder.payment?.method === "razorpay" && (
                  <>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Currency Conversion</span>
                      <span className="text-slate-450 text-[10px]">1 USD = 83 INR</span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500">Amount Settled (INR value)</span>
                      <span className="text-emerald-400 font-bold">₹{Math.round(placedOrder.totals?.total * 83).toLocaleString()} INR</span>
                    </div>
                  </>
                )}
                <div className="pt-2.5 flex justify-between text-xs font-black">
                  <span className="text-slate-400 font-bold">Authorized Sub-total</span>
                  <span className="text-white font-extrabold text-sm">{"$"}{placedOrder.totals?.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => { setPlacedOrder(null); setActiveSubTab("home"); }}
                  className="bg-indigo-600 hover:bg-indigo-505 text-white font-bold text-xs uppercase px-8 py-3.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  Return to Homepage
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            /* NO ITEMS TO CHECKOUT */
            <div className="bg-slate-900 border border-slate-850 p-12 rounded-2xl text-center space-y-4">
              <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-550">
                <AlertTriangle className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">Clearance Payload Voided</h4>
                <p className="text-slate-500 text-xs mt-1">There are no hardware modules currently staged in your active cart payload to order.</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab("catalog")}
                className="bg-indigo-600 hover:bg-indigo-505 text-white font-bold text-xs uppercase px-4 py-2 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                Catalog
              </button>
            </div>
          ) : (
            /* FILL OUT SHIPPING DETAILS FORM */
            <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* ADDRESS & DETAILS SECTION */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* shipping address section */}
                <div className="bg-slate-900/40 border border-slate-850 p-6 rounded-3xl space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-850 pb-3">
                    <User className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-white">Shipping & Delivery Details</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">Consignee Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={checkoutAddress.fullName}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, fullName: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="Johnathan Doe"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">Street Address Line 1</label>
                      <input 
                        type="text" 
                        required
                        value={checkoutAddress.line1}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, line1: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="100 Engineering Way, Modular Lab 4"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">City</label>
                      <input 
                        type="text" 
                        required
                        value={checkoutAddress.city}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, city: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="Seattle"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">State / Region</label>
                      <input 
                        type="text" 
                        value={checkoutAddress.state}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, state: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="WA"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">Postal Code</label>
                      <input 
                        type="text" 
                        required
                        value={checkoutAddress.postalCode}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, postalCode: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="98101"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block">Country</label>
                      <input 
                        type="text" 
                        required
                        value={checkoutAddress.country}
                        onChange={(e) => setCheckoutAddress({...checkoutAddress, country: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-sans focus:border-indigo-500 focus:outline-none"
                        placeholder="United States"
                      />
                    </div>
                  </div>
                </div>

                {/* PAYMENT METHOD SELECTION */}
                <div className="bg-slate-900/40 border border-slate-850 p-6 rounded-3xl space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-850 pb-3">
                    <Lock className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-white">Settlement clearance Method</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    
                    <label className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                      paymentMethod === "razorpay" 
                        ? "bg-indigo-600/10 border-indigo-500 text-white" 
                        : "bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}>
                      <input 
                        type="radio" 
                        name="payMethod" 
                        className="hidden" 
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-mono px-1.5 py-0.5 rounded font-black tracking-wider uppercase">API Mode</span>
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center p-0.5 ${paymentMethod === "razorpay" ? "border-indigo-500" : "border-slate-700"}`}>
                          {paymentMethod === "razorpay" && <div className="w-full h-full rounded-full bg-indigo-500" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase font-mono tracking-wider">Razorpay API</p>
                        <p className="text-[9px] text-slate-500 leading-tight mt-0.5 font-mono">UPI, Card, NetPay</p>
                      </div>
                    </label>

                    <label className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                      paymentMethod === "card" 
                        ? "bg-indigo-600/10 border-indigo-500 text-white" 
                        : "bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}>
                      <input 
                        type="radio" 
                        name="payMethod" 
                        className="hidden" 
                        checked={paymentMethod === "card"}
                        onChange={() => setPaymentMethod("card")}
                      />
                      <div className="flex items-center justify-between">
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center p-0.5 ${paymentMethod === "card" ? "border-indigo-500" : "border-slate-700"}`}>
                          {paymentMethod === "card" && <div className="w-full h-full rounded-full bg-indigo-500" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase font-mono tracking-wider">Credit Card</p>
                        <p className="text-[9px] text-slate-500 leading-tight mt-0.5">Visa, MC, Amex</p>
                      </div>
                    </label>

                    <label className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                      paymentMethod === "upi" 
                        ? "bg-indigo-600/10 border-indigo-500 text-white" 
                        : "bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}>
                      <input 
                        type="radio" 
                        name="payMethod" 
                        className="hidden" 
                        checked={paymentMethod === "upi"}
                        onChange={() => setPaymentMethod("upi")}
                      />
                      <div className="flex items-center justify-between">
                        <Cpu className="w-4 h-4 text-slate-400" />
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center p-0.5 ${paymentMethod === "upi" ? "border-indigo-500" : "border-slate-700"}`}>
                          {paymentMethod === "upi" && <div className="w-full h-full rounded-full bg-indigo-500" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase font-mono tracking-wider">UPI / Instant</p>
                        <p className="text-[9px] text-slate-500 leading-tight mt-0.5 font-mono">Mobile ID Pay</p>
                      </div>
                    </label>

                    <label className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                      paymentMethod === "cod" 
                        ? "bg-indigo-600/10 border-indigo-500 text-white" 
                        : "bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}>
                      <input 
                        type="radio" 
                        name="payMethod" 
                        className="hidden" 
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                      />
                      <div className="flex items-center justify-between">
                        <Home className="w-4 h-4 text-slate-400" />
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center p-0.5 ${paymentMethod === "cod" ? "border-indigo-500" : "border-slate-700"}`}>
                          {paymentMethod === "cod" && <div className="w-full h-full rounded-full bg-indigo-500" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase font-mono tracking-wider">Cash Delivery</p>
                        <p className="text-[9px] text-slate-500 leading-tight mt-0.5 font-mono">Pay upon arrival</p>
                      </div>
                    </label>

                  </div>

                  {/* CONDITIONAL PAYMENT CRITERIA SUMMARY */}
                  {paymentMethod === "razorpay" && (
                    <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 space-y-3 font-sans">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-wider font-mono">Razorpay Gateway Integration</span>
                        <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-mono px-2 py-0.5 rounded-full font-bold uppercase">Test Mode Enabled</span>
                      </div>
                      <p className="text-xs text-slate-450 leading-relaxed">
                        Authorize your total order directly using the Razorpay pop-up overlay. It supports sandbox simulation and authentic API keys.
                      </p>
                      <div className="border-t border-slate-900 pt-3 flex flex-col gap-1 text-[11px] font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Cart Valuation</span>
                          <span className="text-slate-300">{"$"}{cartTotals.total.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-900/40 pt-1.5 font-bold">
                          <span className="text-slate-400">Gateway Billable Value (INR)</span>
                          <span className="text-indigo-400 font-black">₹{Math.round(cartTotals.total * 83).toLocaleString()} INR</span>
                        </div>
                        <p className="text-[9px] text-slate-600 mt-1 leading-normal">
                          * Conversion is authorized using a static conversion coefficient of 1 USD = 83 INR.
                        </p>
                      </div>
                    </div>
                  )}

                  {paymentMethod === "card" && (
                    <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 space-y-4 font-mono">
                      <div className="space-y-1.5">
                        <label className="text-[9px] tracking-widest text-slate-505 uppercase block font-bold">Consolidated Card Number</label>
                        <input 
                          type="text" 
                          required
                          value={cardDetails.cardNumber}
                          onChange={(e) => setCardDetails({...cardDetails, cardNumber: e.target.value})}
                          placeholder="4111 0000 8888 1234"
                          maxLength={19}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] tracking-widest text-slate-505 uppercase block font-bold">Expiration Date</label>
                          <input 
                            type="text" 
                            required
                            value={cardDetails.expiry}
                            onChange={(e) => setCardDetails({...cardDetails, expiry: e.target.value})}
                            placeholder="MM / YY"
                            maxLength={7}
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] tracking-widest text-slate-505 uppercase block font-bold">Security CVV/CVC</label>
                          <input 
                            type="password" 
                            required
                            value={cardDetails.cvv}
                            onChange={(e) => setCardDetails({...cardDetails, cvv: e.target.value})}
                            placeholder="***"
                            maxLength={4}
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === "upi" && (
                    <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 space-y-2.5 font-mono">
                      <label className="text-[9px] tracking-widest text-slate-505 uppercase block font-bold">UPI Identification ID</label>
                      <input 
                        type="text" 
                        required
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="john@okhdfcbank"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {paymentMethod === "cod" && (
                    <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 text-xs text-slate-400 font-sans leading-normal">
                      ✅ Cash on Delivery selected. A verification SMS code and delivery handshake handshake confirmation will be dispatched upon logistics warehouse allocation. Minimum cash handling fee may apply.
                    </div>
                  )}

                </div>
              </div>

              {/* ORDER SUMMARY (RIGHT STICKY SIDEBAR) */}
              <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-3xl space-y-6 lg:sticky lg:top-4">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 border-b border-slate-850 pb-3">Instantiated summary</h3>
                
                <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-xs">
                      <div className="truncate pr-4">
                        <p className="text-white font-bold truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-550 font-mono">Qty: {item.quantity} × {"$"}{item.price.toFixed(2)}</p>
                      </div>
                      <span className="font-mono text-white text-xs shrink-0">{"$"}{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-850 pt-4 space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-slate-550">
                    <span>Active Subtotal</span>
                    <span className="text-slate-300">{"$"}{cartTotals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-550">
                    <span>Freights (Shipping)</span>
                    <span className="text-slate-300">
                      {cartTotals.shipping === 0 ? "Free" : `$${cartTotals.shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-550">
                    <span>Gov VAT (18%)</span>
                    <span className="text-slate-300">{"$"}{cartTotals.tax.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-indigo-500/20 pt-3 flex justify-between text-sm">
                    <span className="font-extrabold text-white">Grand Settlement Cost</span>
                    <span className="font-extrabold text-indigo-400">{"$"}{cartTotals.total.toFixed(2)}</span>
                  </div>
                </div>

                {orderError && (
                  <div className="bg-red-950/40 border border-red-952 p-3 rounded-2xl text-[10.5px] text-red-400 font-sans leading-relaxed">
                    ⚠️ {orderError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-505 text-white font-extrabold text-xs uppercase tracking-wider py-4 rounded-2xl cursor-pointer shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  Authorize Transaction
                </button>

                <p className="text-[9px] text-slate-400 font-mono text-center leading-normal">
                  🔐 Hardware clearance transactions are sandbox validated. Transacting protocols fully comply with SSL protocols.
                </p>
              </div>

            </form>
          )}

          {activeSubTab === "assistant" && (
            /* IMMERSIVE AI SHOPPING ASSISTANT */
            <div className="flex flex-col bg-slate-950 p-6 md:p-8 space-y-6">
              <div className="bg-gradient-to-r from-purple-900/40 to-indigo-900/30 border border-purple-500/20 px-6 py-8 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/5 blur-3xl rounded-full" />
                <div>
                  <p className="text-[10px] font-mono font-bold tracking-widest text-purple-400 uppercase flex items-center gap-1.5 animate-pulse">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    Live Agent Module Active
                  </p>
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-1">DK Hive Assistant Hub</h2>
                  <p className="text-slate-400 text-xs mt-1">Consult with Gemini for personalized specs comparisons, warehouse lookup, and instant cart dispatch.</p>
                </div>
                
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-ping" />
                  <span className="text-xs font-mono font-black uppercase text-purple-300 tracking-wider">Gemini Powered</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* SIDE OPTIONS AND SUGGESTIONS */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="bg-slate-900 border border-slate-850 p-5 rounded-2xl space-y-4">
                    <h3 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">Inventory Quick-Query</h3>
                    <p className="text-[11px] text-slate-400 leading-normal">
                      Our catalog covers wearables, ANC headphones, MultiDock GaN ports, and LED home hubs. Select a dynamic preset to test immediate reasoning:
                    </p>
                    
                    <div className="space-y-2 pt-2">
                      {[
                        "What fitness watch tracks sleep cycles and fatigue?",
                        "Suggest high-efficiency charging accessories",
                        "Do we have premium audio earcups in inventory?",
                        "Tell me about the titanium AuraRing specifications"
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setAiAssistantInput(preset);
                          }}
                          className="w-full text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 text-[10.5px] text-slate-300 hover:text-white p-2.5 rounded-xl block font-sans transition-all leading-normal cursor-pointer text-left"
                        >
                          💡 {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900/60 border border-slate-850/50 p-5 rounded-2xl text-[10px] font-mono leading-normal text-slate-450 space-y-2">
                    <div className="flex items-center gap-1 text-purple-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Real-time Specs Engine</span>
                    </div>
                    <p>The system passes live warehouse state counts (e.g. current quantities, badges, original price metrics) with other multi-turn chat records dynamically on each query.</p>
                  </div>
                </div>

                {/* MESSAGE CHAT BOX */}
                <div className="lg:col-span-3 bg-slate-900 border border-slate-850 rounded-3xl overflow-hidden flex flex-col justify-between min-h-[500px] shadow-xl">
                  {/* CHAT MONITOR */}
                  <div className="p-5 border-b border-slate-850/60 bg-slate-950/30 flex justify-between items-center text-xs">
                    <span className="font-mono font-bold text-slate-400 uppercase tracking-widest">Active Consultation Session</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAiAssistantMessages([
                          {
                            id: "ai-init",
                            role: "model",
                            text: "Greetings! I am your interactive **DK Hive AI Shopping Advisor**. I track our warehouse inventory specs in real-time. Ask me anything about fitness watches, ANC headphones, fast chargers, or smart household bulbs, and I can customize recommendations and load products directly into your cart!",
                            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          }
                        ]);
                      }}
                      className="text-slate-500 hover:text-slate-400 text-[10px] font-mono font-bold border border-slate-800 hover:border-slate-700 p-1 px-2.5 rounded-lg transition-all cursor-pointer"
                    >
                      Clear History
                    </button>
                  </div>

                  {/* MESSAGES LOG */}
                  <div className="p-6 flex-grow overflow-y-auto space-y-4 max-h-[400px]">
                    {aiAssistantMessages.map((msg) => (
                      <div 
                        key={msg.id} 
                        className={`flex gap-3 max-w-xl ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                      >
                        <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-xs select-none ${
                          msg.role === "user" 
                            ? "bg-indigo-600/35 border border-indigo-500/20 text-indigo-400" 
                            : "bg-purple-600/20 border border-purple-500/20 text-purple-400"
                        }`}>
                          {msg.role === "user" ? "ME" : "AI"}
                        </div>

                        <div className={`rounded-2xl p-4 text-xs font-sans space-y-2 ${
                          msg.role === "user" 
                            ? "bg-indigo-950/30 text-indigo-100 border border-indigo-500/10 rounded-tr-none" 
                            : "bg-slate-950/60 text-slate-200 border border-slate-850 rounded-tl-none"
                        }`}>
                          {msg.role === "model" ? renderMessageTextWithActions(msg.text) : <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                          <span className="block text-[8px] font-mono text-slate-500 text-right pt-0.5">{msg.timestamp}</span>
                        </div>
                      </div>
                    ))}

                    {loadingAiAssistant && (
                      <div className="flex gap-3 max-w-xl mr-auto">
                        <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/20 flex items-center justify-center text-purple-400 animate-pulse">
                          AI
                        </div>
                        <div className="rounded-2xl p-4 bg-slate-950/60 border border-slate-850 rounded-tl-none text-slate-500 flex items-center gap-2 font-mono text-[9px]">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-400" />
                          AI Advisor formulation matrices...
                        </div>
                      </div>
                    )}
                    <div ref={aiAssistantBottomRef} />
                  </div>

                  {/* INPUT TRIGGER BAR */}
                  <form 
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!aiAssistantInput.trim() || loadingAiAssistant) return;

                      const userQuery = aiAssistantInput;
                      setAiAssistantInput("");

                      const userMsg = {
                        id: `user-${Date.now()}`,
                        role: "user" as const,
                        text: userQuery,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      };

                      const updatedMessages = [...aiAssistantMessages, userMsg];
                      setAiAssistantMessages(updatedMessages);

                      // auto-scroll
                      setTimeout(() => {
                        aiAssistantBottomRef.current?.scrollIntoView({ behavior: "smooth" });
                      }, 50);

                      try {
                        setLoadingAiAssistant(true);
                        
                        // Call assistant API route
                        const res = await fetch("/api/gemini/assistant", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            message: userQuery,
                            history: updatedMessages.map(m => ({ role: m.role, text: m.text })),
                            cart: cart.map(item => ({ id: item.id, name: item.name, price: item.price }))
                          })
                        });

                        const data = await res.json();
                        if (data.success) {
                          setAiAssistantMessages(prev => [
                            ...prev,
                            {
                              id: `ai-${Date.now()}`,
                              role: "model",
                              text: data.text,
                              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            }
                          ]);
                        } else {
                          throw new Error(data.error);
                        }
                      } catch (err: any) {
                        console.error("AI chat assistant error:", err);
                        setAiAssistantMessages(prev => [
                          ...prev,
                          {
                            id: `ai-error-${Date.now()}`,
                            role: "model",
                            text: "⚠️ **Advisor Connection Failure**: Could not successfully connect to the dynamic Google GenAI server engine. Please retry inside a few seconds.",
                            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          }
                        ]);
                      } finally {
                        setLoadingAiAssistant(false);
                        setTimeout(() => {
                          aiAssistantBottomRef.current?.scrollIntoView({ behavior: "smooth" });
                        }, 50);
                      }
                    }}
                    className="p-4 border-t border-slate-850/60 bg-slate-950/20 flex gap-3 items-center"
                  >
                    <input
                      type="text"
                      value={aiAssistantInput}
                      onChange={(e) => setAiAssistantInput(e.target.value)}
                      placeholder="Ask me something: 'recommend sleep watches for sports'..."
                      className="flex-grow bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 font-sans"
                    />
                    <button
                      type="submit"
                      disabled={loadingAiAssistant || !aiAssistantInput.trim()}
                      className="px-5 py-3 bg-purple-600 hover:bg-purple-505 disabled:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-mono font-black text-[10px] uppercase tracking-wider rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                    >
                      Ask AI
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* FOOTER */}
      <div className="bg-slate-900 p-6 text-center text-[10px] text-slate-500 font-mono border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
        <p>© 2026 DK Hive Logistics. Configured with next/router and state-persistence.</p>
        <p className="text-indigo-400 font-semibold uppercase tracking-widest">Geometric Balance v1.0.4</p>
      </div>

      {/* DETAIL MODAL DRAWER FOR SPECS CHECK */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-850 rounded-3xl max-h-[85vh] overflow-y-auto max-w-lg w-full p-6 space-y-6 relative animate-in fade-in-50 zoom-in-95 duration-150">


            <button
               onClick={() => setSelectedProduct(null)}
               className="absolute top-4 right-4 p-2 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex gap-4">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-slate-800" />
              <div className="space-y-1">
                <span className="text-[9px] font-mono tracking-widest text-indigo-400 uppercase font-black">{selectedProduct.category}</span>
                <h3 className="text-base font-black text-white uppercase tracking-tight">{selectedProduct.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-amber-400 font-mono font-bold">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{selectedProduct.rating}</span>
                  <span className="text-slate-500 font-normal">({selectedProduct.reviewsCount} verified scores)</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-slate-300 text-xs leading-relaxed font-sans">{selectedProduct.description}</p>
              
              <div className="grid grid-cols-2 gap-3 font-mono text-[10px] bg-slate-950 p-4 rounded-xl border border-slate-850">
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[9px]">Regulatory Price</span>
                  <p className="text-white font-extrabold text-sm">${selectedProduct.price.toFixed(2)}</p>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[9px]">Warehouse Stock</span>
                  <p className={selectedProduct.stock < 10 ? "text-red-400 font-extrabold text-sm" : "text-emerald-400 font-extrabold text-sm"}>
                    {selectedProduct.stock} active nodes
                  </p>
                </div>
              </div>
            </div>

            {/* Review Sentiment Analysis Section */}
            <div className="border-t border-slate-850 pt-4 space-y-3">
              <h4 className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-purple-400 animate-pulse" />
                Gemini AI Sentiment Insights
              </h4>

              {loadingSentiment ? (
                <div className="py-4 flex flex-col items-center justify-center gap-2 bg-slate-950/20 rounded-xl border border-slate-850/40">
                  <RefreshCw className="w-4 h-4 text-purple-405 animate-spin" />
                  <span className="text-[9px] font-mono text-slate-500">Synthesizing customer reviews...</span>
                </div>
              ) : sentimentAnalysis ? (
                <div className="space-y-3 bg-purple-950/10 border border-purple-500/10 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-purple-300">Positive Sentiment Score:</span>
                    <span className="text-xs font-mono font-bold text-emerald-400">{sentimentAnalysis.positivePercentage}% Positive</span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-emerald-500 transition-all duration-500" 
                      style={{ width: `${sentimentAnalysis.positivePercentage}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-[9.5px] text-emerald-400 uppercase font-mono font-bold block mb-1">Highlights</span>
                      <ul className="space-y-1">
                        {sentimentAnalysis.pros.map((pro, idx) => (
                          <li key={idx} className="text-[10px] text-slate-350 flex items-start gap-1 leading-tight">
                            <span className="text-emerald-500 font-bold shrink-0">✓</span>
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[9.5px] text-red-400 uppercase font-mono font-bold block mb-1">Concerns</span>
                      <ul className="space-y-1">
                        {sentimentAnalysis.cons.map((con, idx) => (
                          <li key={idx} className="text-[10px] text-slate-350 flex items-start gap-1 leading-tight">
                            <span className="text-red-500 font-bold shrink-0">✗</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="text-[10.5px] text-slate-300 italic border-t border-purple-900/30 pt-2.5 leading-relaxed font-sans">
                    "{sentimentAnalysis.consensusSummary}"
                  </p>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 font-mono">Consensus metrics currently unavailable.</p>
              )}
            </div>

            {/* Product Recommendations Section */}
            <div className="border-t border-slate-850 pt-4 space-y-3">
              <h4 className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                Gemini AI Paired Recommendations
              </h4>

              {loadingRecommendations ? (
                <div className="py-4 flex flex-col items-center justify-center gap-2 bg-slate-950/20 rounded-xl border border-slate-850/40">
                  <RefreshCw className="w-4 h-4 text-indigo-405 animate-spin" />
                  <span className="text-[9px] font-mono text-slate-500">Formulating custom pairings...</span>
                </div>
              ) : aiRecommendations.length > 0 ? (
                <div className="space-y-2">
                  {aiRecommendations.map((rec) => {
                    const recProd = productsList.find(p => p.id === rec.id);
                    if (!recProd) return null;
                    return (
                      <div 
                        key={rec.id} 
                        className="bg-slate-950/40 hover:bg-slate-950 border border-slate-850 hover:border-slate-800 p-2.5 rounded-xl flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={recProd.image} alt={recProd.name} className="w-10 h-10 rounded-lg object-cover border border-slate-850 shrink-0" />
                          <div className="min-w-0">
                            <h5 className="text-[11px] font-bold text-white truncate leading-tight uppercase font-mono">{recProd.name}</h5>
                            <p className="text-[9.5px] text-slate-400 leading-snug line-clamp-1">{rec.reason}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono font-bold text-indigo-400">${recProd.price.toFixed(2)}</span>
                          <button
                            onClick={() => {
                              addToCart(recProd);
                              setNotification({ text: `Scheduled ${recProd.name} for delivery!`, isError: false });
                            }}
                            className="p-1 px-2.5 bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded text-[10px] font-bold font-mono transition-all border border-indigo-500/20"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 font-mono">Setup recommendations currently unavailable.</p>
              )}
            </div>

            <div className="flex gap-2 border-t border-slate-850 pt-4">
              <button
                onClick={() => { toggleWishlist(selectedProduct.id); setSelectedProduct(null); }}
                className={`flex-grow py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  wishlist.includes(selectedProduct.id)
                    ? "bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/30"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                }`}
              >
                {wishlist.includes(selectedProduct.id) ? "♥ Wishlisted!" : "Add to Wishlist"}
              </button>
              <button
                onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RAZORPAY PAYMENT GATEWAY SANDBOX SIMULATION MODAL */}
      {showSimulationModal && simulatedOrderContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white text-slate-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            {/* Razorpay Brand Blue Header */}
            <div className="bg-[#0b2545] text-white p-5 flex justify-between items-center relative">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 bg-indigo-500 rounded-md flex items-center justify-center text-[10px] font-black tracking-tighter">R</span>
                  <span className="text-sm font-extrabold tracking-tight uppercase font-sans">Razorpay Checkout</span>
                  <span className="text-[7.5px] bg-amber-500 text-[#0b2545] font-extrabold px-1.5 py-0.5 rounded ml-1 font-mono tracking-wider uppercase">Sandbox</span>
                </div>
                <p className="text-[10px] text-slate-300 font-mono">Order: {simulatedOrderContext.id}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-mono">TOTAL PAYABLE</span>
                <span className="text-base font-black">₹{Math.round(simulatedOrderContext.amount / 100).toLocaleString()}.00</span>
              </div>
              <button 
                onClick={() => {
                  setShowSimulationModal(false);
                  setFailedRazorpayDetails({
                    orderId: simulatedOrderContext.id,
                    reason: "Checkout canceled by client."
                  });
                  setShowFailurePage(true);
                }}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Cancel Checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Simulated Checkout Body */}
            <div className="p-6 space-y-6">
              
              {/* Client Info Prefill Grid */}
              <div className="grid grid-cols-2 gap-4 text-[10px] border-b border-slate-100 pb-4 text-slate-500 font-mono">
                <div>
                  <span className="block text-slate-400 uppercase font-bold text-[8px]">Client billing</span>
                  <p className="font-bold text-slate-800 truncate">{checkoutAddress.fullName || "DK Hive Client"}</p>
                </div>
                <div>
                  <span className="block text-slate-400 uppercase font-bold text-[8px]">Contact Pre-Fill</span>
                  <p className="font-bold text-slate-850 truncate">+91 98765 43210</p>
                </div>
              </div>

              {/* Payment Type Selection Panel */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase block font-mono">Specify Simulation Instrument</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimulationMethod("upi")}
                    className={`p-3 border rounded-xl flex flex-col items-center gap-1.5 transition-all text-xs font-bold cursor-pointer ${
                      simulationMethod === "upi"
                        ? "border-[#002970] bg-[#002970]/5 text-[#002970]"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Cpu className="w-4 h-4" />
                    <span>UPI ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationMethod("card")}
                    className={`p-3 border rounded-xl flex flex-col items-center gap-1.5 transition-all text-xs font-bold cursor-pointer ${
                      simulationMethod === "card"
                        ? "border-[#002970] bg-[#002970]/5 text-[#002970]"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Card Pay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationMethod("netbanking")}
                    className={`p-3 border rounded-xl flex flex-col items-center gap-1.5 transition-all text-xs font-bold cursor-pointer ${
                      simulationMethod === "netbanking"
                        ? "border-[#002970] bg-[#002970]/5 text-[#002970]"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Landmark className="w-4 h-4" />
                    <span>Netbanking</span>
                  </button>
                </div>
              </div>

              {/* Simulation Content Body (Conditional) */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 min-h-[90px] flex items-center justify-center">
                {simulationMethod === "upi" && (
                  <div className="w-full text-center space-y-2 font-mono text-[11px]">
                    <p className="text-slate-500 text-[10px]">Prefilled Instant UPI Handle</p>
                    <p className="font-extrabold text-[#002970] bg-white border border-slate-200 py-1.5 px-3 rounded-lg inline-block shadow-sm text-slate-850">
                      razorpay@paytm / success@oksbi
                    </p>
                    <p className="text-[9px] text-slate-400 mt-1">UPI overlay is mock sandbox auto-cleared.</p>
                  </div>
                )}
                {simulationMethod === "card" && (
                  <div className="w-full space-y-2 font-mono">
                    <div className="flex justify-between items-center text-[10px] text-slate-500">
                      <span>MOCK CREDIT CARD</span>
                      <span className="text-[#0b2545] font-bold">VISA</span>
                    </div>
                    <p className="font-extrabold text-slate-800 bg-white border border-slate-200 py-1.5 px-3 rounded-lg text-xs tracking-widest text-center shadow-sm">
                      4111 2222 3333 4444
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-[9px] text-slate-400">
                      <span>EXPIRY: 12/29</span>
                      <span className="text-right">CVV: ***</span>
                    </div>
                  </div>
                )}
                {simulationMethod === "netbanking" && (
                  <div className="w-full space-y-2">
                    <p className="text-center text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold">Select Sandbox Ledger Bank</p>
                    <div className="grid grid-cols-3 gap-1.5 text-[9px] text-center font-bold">
                      <span className="bg-white border border-slate-200 py-1.5 rounded hover:border-slate-350 cursor-pointer shadow-sm text-slate-700 font-sans">HDFC</span>
                      <span className="bg-white border border-slate-200 py-1.5 rounded hover:border-slate-350 cursor-pointer shadow-sm text-slate-700 font-sans">ICICI</span>
                      <span className="bg-white border text-[#002970] border-[#002970]/30 bg-[#002970]/5 py-1.5 rounded cursor-pointer shadow-sm font-sans">SBI</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Trigger simulation controls */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      setShowSimulationModal(false);
                      setRazorpayPaying(true);
                      
                      const verifyRes = await fetch("/api/payment/razorpay/verify-payment", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          razorpay_order_id: simulatedOrderContext.id,
                          razorpay_payment_id: "pay_sim_" + Math.random().toString(36).substring(2, 9).toUpperCase(),
                          razorpay_signature: "simulated_success"
                        })
                      });

                      const verifyData = await verifyRes.json();
                      if (verifyData.success) {
                        setPlacedOrder(verifyData.order);
                        alertProductNotice("Transaction Authorized & Validated in Sim Mode!");
                        setCart([]);
                        setCartTotals({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
                      } else {
                        setFailedRazorpayDetails({
                          orderId: simulatedOrderContext.id,
                          reason: verifyData.error || "Simulated clearance rejection"
                        });
                        setShowFailurePage(true);
                      }
                    } catch (e) {
                      console.error("verify_fetch_err", e);
                      setOrderError("Authorization transmission failed.");
                    } finally {
                      setRazorpayPaying(false);
                    }
                  }}
                  className="w-full bg-[#1b75bb] hover:bg-[#125d97] text-white font-extrabold text-xs uppercase py-3.5 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  Simulate SUCCESSFUL Authorisation
                </button>
                
                <button
                  type="button"
                  onClick={() => {
                    setShowSimulationModal(false);
                    setFailedRazorpayDetails({
                      orderId: simulatedOrderContext.id,
                      reason: "Simulated payment failure (intentional decline)."
                    });
                    setShowFailurePage(true);
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono font-bold text-xs uppercase py-3 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 border border-slate-200"
                >
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  Simulate DECLINED Settlement
                </button>
              </div>

            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-6 py-4 text-center text-[9px] text-slate-400 border-t border-slate-100 font-mono">
              Secured on smartcard-api using razorpay-sdk sandbox verification
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
