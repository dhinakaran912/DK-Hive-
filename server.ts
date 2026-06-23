import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import Razorpay from "razorpay";
import crypto from "crypto";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy-initialize Gemini API. Read safely and gracefully error if key is missing.
  let ai: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is not defined in the workspace secrets.");
      }
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return ai;
  }

  // Lazy-initialize Razorpay API. Safely fall back to simulated test sandboxing if keys are missing.
  let rzp: Razorpay | null = null;
  function getRazorpayClient(): { client: Razorpay | null; isMock: boolean; keyId: string } {
    const keyId = process.env.RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
    
    if (!keyId || !keySecret) {
      return {
        client: null,
        isMock: true,
        keyId: "rzp_test_DKHiveMockKeyId22026"
      };
    }

    if (!rzp) {
      rzp = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
    }

    return {
      client: rzp,
      isMock: false,
      keyId
    };
  }

  // Active in-memory pending orders database index for Razorpay payment verification
  const pendingRazorpayOrders = new Map<string, any>();

  // API Route: Database Schema definitions & Metadata
  app.get("/api/architecture/database", (req, res) => {
    res.json({
      success: true,
      database: "MongoDB Atlas",
      collections: [
        {
          name: "users",
          description: "Tracks user profiles, account access credentials, application roles, and multi-address configurations.",
          indexes: [
            "email_1 (Unique, Case-Insensitive)",
            "role_1 (Compound query performance)",
            "createdAt_-1 (Sort performance)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key. Unique indexing pointer (auto-generated)." },
            { name: "name", type: "String", desc: "Full name. Required. Max 100 characters. Trimmed." },
            { name: "email", type: "String", desc: "Required, verified unique address. validated via RegExp code block standard. Trimmed and downcased." },
            { name: "password", type: "String", desc: "Required. Bcrypt-hashed string (Salt rounds: 10). Minimum 8 characters." },
            { name: "role", type: "String", desc: "Enum: ['user', 'admin']. Default: 'user'. Strict authorization flag." },
            { name: "phone", type: "String", desc: "In-country contact number, validated to comply with standard E.164 phone formats." },
            { name: "addresses", type: "Array (Objects)", desc: "List of delivery vectors: { line1, line2, city, state, postalCode, country, isDefault: Boolean }." },
            { name: "isActive", type: "Boolean", desc: "Flag for account state suspension. Default: true." },
            { name: "createdAt", type: "Date", desc: "Temporal marker: Timestamp when the profile record was instantiated." },
            { name: "updatedAt", type: "Date", desc: "Temporal marker: Timestamp when any record field was adjusted." }
          ],
          relationships: "One-to-One with cart, One-to-Many with orders, reviews, and wishlist.",
          validationRules: "Email matching pattern `/^\\w+([\\.-]?\\w+)*@\\w+([\\.-]?\\w+)*(\\.\\w{2,3})+$/`. Name must not be blank."
        },
        {
          name: "products",
          description: "Stores stock descriptions, cost properties, vector semantic coordinates for AI search, and category bindings.",
          indexes: [
            "sku_1 (Unique, global catalog matching)",
            "categoryRef_1 (E-commerce hierarchy list performance)",
            "embedding_2dsphere (Atlas Semantic Vector Search)",
            "price_1_stock_-1 (Compound query filtering)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key. Unique indexing pointer (auto-generated)." },
            { name: "name", type: "String", desc: "Title displayed on UI. Required. Trimmed. Max 150 characters." },
            { name: "description", type: "String", desc: "Detailed product summary, supporting basic markup rendering." },
            { name: "price", type: "Number", desc: "Base catalog price in INR. Required. Minimum value: 0.00." },
            { name: "categoryRef", type: "ObjectId", desc: "Relational reference to 'categories' record. Required." },
            { name: "sku", type: "String", desc: "Required, unique. Stock keeping unit format constraint matching `/^[A-Z]{3}-[0-9]{5}$/`." },
            { name: "stock", type: "Number", desc: "Inventory count. Required. Minimum: 0. Default: 0." },
            { name: "images", type: "Array (Strings)", desc: "Cloud CDN secure absolute image addresses. Minimum: 1 image rule." },
            { name: "embedding", type: "Array (Float)", desc: "1536-dimensional coordinate vector retrieved from Gemini-Embedding for semantic lookup." },
            { name: "aiKeywords", type: "Array (Strings)", desc: "Key phrase metadata extracted dynamically by Gemini during item creation." },
            { name: "averageRating", type: "Number", desc: "Calculated virtual cache: Average rating from reviews. Range: 1.0 to 5.0." },
            { name: "createdAt", type: "Date", desc: "Temporal record creation checkpoint index." }
          ],
          relationships: "Many-to-One with categories collection (categoryRef). Referenced by orders, reviews, wishlist and cart.",
          validationRules: "Price cannot fall below zero. SKU must match global warehouse regex parameters."
        },
        {
          name: "categories",
          description: "Hierarchical category schemas supporting nested structures for navigation trees.",
          indexes: [
            "slug_1 (Unique, route matching performance)",
            "parentCategoryRef_1 (Parent node search optimization)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key. Unique index pointer." },
            { name: "name", type: "String", desc: "Display category label. Required. Unique." },
            { name: "slug", type: "String", desc: "Required, unique. URL-friendly downcased string (regex matches `/^[a-z0-9-]+$/`)." },
            { name: "description", type: "String", desc: "Category description to optimize SEO search indexers." },
            { name: "parentCategoryRef", type: "ObjectId", desc: "Self-referencing parent reference value. Null marks a top-level category." },
            { name: "isActive", type: "Boolean", desc: "Enables or disables product catalog display scope. Default: true." },
            { name: "createdAt", type: "Date", desc: "Category instantiation registry date." }
          ],
          relationships: "Self-referencing Many-to-One (parentCategoryRef). One-to-Many back-reference with products.",
          validationRules: "Slugs must be lowercased with hyphen dividers only. Cycles are structurally forbidden in hooks."
        },
        {
          name: "orders",
          description: "Tracks transactions, invoice details, cart snapshots, and external secure payment handshakes.",
          indexes: [
            "userRef_1 (Customer search tracking)",
            "status_1 (Order fulfillment querying)",
            "razorpayOrderId_1 (Unique index for payment transactions)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key. Format standard." },
            { name: "userRef", type: "ObjectId", desc: "Reference mapping to the 'users' document. Required." },
            { name: "items", type: "Array (Objects)", desc: "List snapshot: { productRef, quantity, priceAtPurchase, discountApplied }." },
            { name: "totalAmount", type: "Number", desc: "Final order invoice amount in INR. Minimum: 0." },
            { name: "status", type: "String", desc: "Fulfillment state: ['pending', 'paid', 'shipped', 'cancelled', 'refunded']. Default: 'pending'." },
            { name: "paymentProvider", type: "String", desc: "Processing system node: 'razorpay' standard for checkout." },
            { name: "razorpayOrderId", type: "String", desc: "Unique Order ID created on Indian Razorpay SaaS systems. Required." },
            { name: "razorpayPaymentId", type: "String", desc: "SaaS transaction token retrieved securely upon completion." },
            { name: "razorpaySignature", type: "String", desc: "Signed security hash parsed back from webhooks for confirmation." },
            { name: "shippingAddress", type: "Object", desc: "Snapshotted address layout: { street, city, state, country, zip }." },
            { name: "couponRef", type: "ObjectId", desc: "Nullable reference pointer mapping to 'coupons' collection identifier." },
            { name: "shippedAt", type: "Date", desc: "Timestamp when carrier accepted package." },
            { name: "createdAt", type: "Date", desc: "Purchase initiation checkpoint date." }
          ],
          relationships: "Many-to-One with users, Many-to-Many linked back with products, and Optional-to-One with coupons.",
          validationRules: "Invoice total must equal mathematically verified summation of its relative items minus coupon discount values."
        },
        {
          name: "reviews",
          description: "Feedback records. Captures user ratings and includes AI sentiment classifications.",
          indexes: [
            "productRef_1_userRef_1 (Unique compound index - prevents duplicate spam)",
            "sentiment_1 (AI feedback filtering performance)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key." },
            { name: "productRef", type: "ObjectId", desc: "Reference pointing to reviewed product. Required." },
            { name: "userRef", type: "ObjectId", desc: "Reference pointing to evaluating user. Required." },
            { name: "rating", type: "Number", desc: "Numerical score bounds. Min: 1. Max: 5. Standard stars system." },
            { name: "comment", type: "String", desc: "Detailed customer commentary text. Max 1000 characters." },
            { name: "sentiment", type: "String", desc: "Enum: ['positive', 'neutral', 'negative']. Determined automatically by Gemini." },
            { name: "isVerifiedPurchase", type: "Boolean", desc: "Flag checking order history to mark reviews as certified. Default: false." },
            { name: "createdAt", type: "Date", desc: "Review temporal registration date." }
          ],
          relationships: "Many-to-One with products (productRef), Many-to-One with users (userRef).",
          validationRules: "Rating must be an integer between 1 and 5. User must have ordered the item to be verified."
        },
        {
          name: "wishlist",
          description: "Saves selected item markers for users to refer back to later.",
          indexes: [
            "userRef_1 (Unique lookup performance)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key identifier." },
            { name: "userRef", type: "ObjectId", desc: "Reference point pointing unique user record. Required, unique." },
            { name: "products", type: "Array (ObjectIds)", desc: "List of Product pointers saved inside user's catalog list." },
            { name: "updatedAt", type: "Date", desc: "Timestamp when wishlist list was last updated." }
          ],
          relationships: "One-to-One index with users, Many-to-Many links to products.",
          validationRules: "Wishlist model requires userRef validation. Products inside list must refer to active items."
        },
        {
          name: "coupons",
          description: "Promotional system tracking active discounts, expiration, and use limits.",
          indexes: [
            "code_1 (Unique, index code queries)",
            "expiresAt_1 (Automatic TTL/scheduler query lookup)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key." },
            { name: "code", type: "String", desc: "Uppercase voucher code string (e.g. 'SMARTCHAT50'). Required, unique." },
            { name: "discountType", type: "String", desc: "Enum: ['percentage', 'fixed']. Defines math application." },
            { name: "discountValue", type: "Number", desc: "Required value. (Percentage max: 100). Minimum value: 1." },
            { name: "minOrderValue", type: "Number", desc: "Threshold required to activate coupon. Default: 0." },
            { name: "maxDiscount", type: "Number", desc: "Caps discount amount when using percentage coupons." },
            { name: "expiresAt", type: "Date", desc: "Unix timestamp checking coupon eligibility. Required." },
            { name: "usageLimit", type: "Number", desc: "Maximum times this coupon can be redeemed globally across users." },
            { name: "usageCount", type: "Number", desc: "Current tally counter for checks. Default: 0." },
            { name: "isActive", type: "Boolean", desc: "Coupon operational modifier. Default: true." }
          ],
          relationships: "Referenced by orders during checkout invoice validation.",
          validationRules: "Value boundaries. Percentage limit caps at 100. Verification checks date and limits."
        },
        {
          name: "cart",
          description: "Transient storage layer holding items, quantities, and active pricing states for active sessions.",
          indexes: [
            "userRef_1 (Unique, customer cart performance)"
          ],
          fields: [
            { name: "_id", type: "ObjectId", desc: "Primary key." },
            { name: "userRef", type: "ObjectId", desc: "Unique user identification reference pointer. Required, unique." },
            { name: "items", type: "Array (Objects)", desc: "Session lines list: { productRef, quantity, addedAt: Date }." },
            { name: "couponCode", type: "String", desc: "Candidate promo key applied, pending validation sequence." },
            { name: "updatedAt", type: "Date", desc: "Timestamp detailing active checkout interest level." }
          ],
          relationships: "One-to-One reference association with users, Many-to-Many mapping pointers with products.",
          validationRules: "Quantity values inside cart items can never fall below 1."
        }
      ]
    });
  });

  // API Route: Code Blueprint Simulator (File structure item views)
  app.get("/api/architecture/file-contents", (req, res) => {
    const { path: filePath } = req.query;

    if (!filePath) {
      return res.status(400).json({ error: "File path parameter is required." });
    }

    // Return the actual fully-realized industry-grade boilerplate files for our tech stack!
    // This allows the user to browse individual files like a real developer and see actual Senior-Architect grade code!
    const fileBlueprints: Record<string, string> = {
      // FRONTEND (Next.js) Boilerplates
      "frontend/pages/index.tsx": `// DK Hive Flagship Modern Ecommerce Homepage (Next.js & Tailwind CSS)
// Complete layout implementing: Navbar, Hero, Categories, Featured Products, Best Sellers, Testimonials, Newsletter, and Footer.
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { 
  ShoppingBag, Search, ChevronRight, Star, Heart, ArrowRight, ShieldCheck, 
  Truck, CornerDownLeft, MessageSquare, Mail, Menu, X, Check, Activity, Sparkles, Headphones, Watch, Home, Zap
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  rating: number;
  reviewsCount: number;
  image: string;
  badge?: string;
  stock: number;
}

export default function DK HiveHomepage() {
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auto-rotating placeholder queries to prompt search intelligence
  const [searchPlaceholder, setSearchPlaceholder] = useState('Search for ANC headphones...');
  useEffect(() => {
    const placeholders = [
      'Search for high-speed GaN chargers...',
      'Find titanium sleep-monitoring rings...',
      'Smartwatches with biometric fitness diagnostic monitors...',
      'Home intelligence touchscreens...'
    ];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % placeholders.length;
      setSearchPlaceholder(placeholders[i]);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const toggleWishlist = (id: string) => {
    setWishlist(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const addToCart = () => {
    setCartCount(prev => prev + 1);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.includes('@')) {
      setSubscribed(true);
      setNewsletterEmail('');
    }
  };

  const categories = [
    { id: 'wearables', name: 'Smart Wearables', icon: Watch, count: 24, bg: 'from-blue-600/20 to-indigo-600/20' },
    { id: 'audio', name: 'Premium Audio', icon: Headphones, count: 18, bg: 'from-violet-600/20 to-fuchsia-600/20' },
    { id: 'fitness', name: 'Fitness & Health', icon: Activity, count: 12, bg: 'from-emerald-600/20 to-teal-600/20' },
    { id: 'smart-home', name: 'Home Intelligence', icon: Home, count: 31, bg: 'from-amber-600/20 to-orange-600/20' },
    { id: 'charging', name: 'Power Accessories', icon: Zap, count: 15, bg: 'from-pink-600/20 to-rose-600/20' },
  ];

  const featuredProducts: Product[] = [
    {
      id: 'prod-01',
      name: 'Smart Watch Active Pro X',
      description: 'AI-Enhanced biometric fitness tracker with real-time health diagnostics, sleep reports, and offline GPS.',
      price: 8990,
      originalPrice: 12990,
      category: 'Smart Wearables',
      rating: 4.8,
      reviewsCount: 156,
      image: 'https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=600',
      badge: 'AI Hot Pick',
      stock: 24
    },
    {
      id: 'prod-02',
      name: 'SonicWave ANC Headphones',
      description: 'Audiophile grade acoustic driver with smart active noise cancellation, ambient passthrough, and 60hr battery.',
      price: 14990,
      originalPrice: 19990,
      category: 'Premium Audio',
      rating: 4.9,
      reviewsCount: 204,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600',
      badge: 'Best Seller',
      stock: 12
    },
    {
      id: 'prod-03',
      name: 'OmniCharger MultiDock-4',
      description: '150W high efficiency GaN dynamic power distribution block with safety status digital metrics display panel.',
      price: 4490,
      originalPrice: 5990,
      category: 'Power Accessories',
      rating: 4.7,
      reviewsCount: 88,
      image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=600',
      stock: 35
    }
  ];

  const bestSellers: Product[] = [
    {
      id: 'prod-04',
      name: 'AuraRing Sleep Monitor',
      description: 'Zero-profile smart ring wrapping micro temp/blood oxygen tracking modules inside a titanium framing shell.',
      price: 19990,
      category: 'Fitness & Health',
      rating: 4.9,
      reviewsCount: 312,
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600',
      badge: 'Limited Stock',
      stock: 5
    },
    {
      id: 'prod-05',
      name: 'NestAI Intelligence Hub Pro',
      description: 'Smart ambient central touchscreen managing security systems, connected feeds, and local energy savings.',
      price: 12490,
      originalPrice: 15990,
      category: 'Home Intelligence',
      rating: 4.6,
      reviewsCount: 94,
      image: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&q=80&w=600',
      stock: 18
    },
    {
      id: 'prod-06',
      name: 'SonicEarbuds Active ANC',
      description: 'Ultra light in-ear buds with custom bone conduction mic arrays, IPX7 sweat rating, and dynamic spatial sound.',
      price: 6990,
      originalPrice: 9990,
      category: 'Premium Audio',
      rating: 4.7,
      reviewsCount: 142,
      image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&q=80&w=600',
      badge: 'Popular',
      stock: 40
    }
  ];

  const testimonials = [
    {
      id: 'test-1',
      name: 'Vikram Malhotra',
      role: 'Tech Enthusiast & Beta Tester',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
      rating: 5,
      text: "DK Hive's search is incredibly intuitive! It actually understood my complex descriptive query and showed me matching products with vector search relevance. Shipping was fast too!",
      sentiment: 'positive'
    },
    {
      id: 'test-2',
      name: 'Ananya Sharma',
      role: 'Daily Active Commuter',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
      rating: 5,
      text: 'Bought the AuraRing and SonicWave ANC. The integrated support, user review summaries, and fast checkout via Razorpay were absolutely seamless. High design meets brilliant service.',
      sentiment: 'positive'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased overflow-x-hidden selection:bg-blue-600 selection:text-white">
      {/* Flagship Promotional Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 text-white text-center py-2 px-4 text-xs font-semibold tracking-wider relative flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5 animate-pulse text-yellow-350" />
        <span>PROMO DISPATCH: Redeem 15% discount on all checkout bills with coupon code <span className="underline font-mono font-bold bg-white/20 px-1.5 py-0.5 rounded">SMARTCHAT50</span></span>
      </div>

      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 bg-slate-950/85 backdrop-blur-md border-b border-slate-900 px-4 lg:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-blue-600 to-indigo-650 p-2 rounded-lg text-white">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">SMART</span>
            <span className="text-lg font-black tracking-tight text-blue-500">CART</span>
            <span className="ml-1.5 px-2 py-0.5 text-[9px] font-bold bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full font-mono">V2.1</span>
          </div>
        </div>

        {/* Global Nav Menu */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
          <a href="#hero" className="text-white hover:text-white transition-colors">Home</a>
          <a href="#categories" className="hover:text-white transition-colors">Categories</a>
          <a href="#featured" className="hover:text-white transition-colors">New Releases</a>
          <a href="#sellers" className="hover:text-white transition-colors">Best Sellers</a>
          <a href="#testimonials" className="hover:text-white transition-colors">Reviews</a>
        </div>

        {/* Action Widgets */}
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 w-60">
            <input 
              type="text" 
              placeholder="Descriptive AI Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-white px-2 py-1 flex-grow focus:outline-none"
            />
            <button className="bg-slate-800 p-1.5 rounded text-slate-300">
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Cart Icon widget */}
          <div className="relative p-2 rounded bg-slate-900 border border-slate-800">
            <ShoppingBag className="w-4 h-4 text-slate-300" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-605 bg-blue-650 text-white font-mono text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>

          <button className="bg-blue-600 hover:bg-blue-700 font-bold text-xs text-white uppercase px-4 py-2 rounded transition-all hidden sm:block">
            Client Portal
          </button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-32 px-4 lg:px-8" id="hero">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(29,78,216,0.12),transparent_45%)]"></div>
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/25 px-3 py-1 rounded-full text-blue-400 text-xs font-semibold uppercase">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>Next Gen Smart Commerce Engine</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              The Ambient Storefront <br />
              Powered by <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">Semantic Intel</span>
            </h1>

            <p className="text-slate-450 text-slate-400 text-sm sm:text-base max-w-xl leading-relaxed">
              Find exactly what you are looking for by describing it in your own words, not matching strict SKU parameters. Powered by Gemini Vector Search, review analysis integrations, and fast payments routing.
            </p>

            {/* AI Search Box Bar */}
            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 max-w-2xl flex flex-col sm:flex-row gap-2 shadow-2xl backdrop-blur">
              <div className="flex-grow flex items-center gap-2 px-3">
                <Search className="text-slate-500 w-4 h-4 flex-shrink-0" />
                <input 
                  type="text" 
                  placeholder={searchPlaceholder}
                  className="bg-transparent text-xs sm:text-sm text-white focus:outline-none flex-grow"
                />
              </div>
              <button className="bg-gradient-to-r from-blue-600 to-indigo-650 hover:from-blue-505 px-6 py-2.5 rounded-lg text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2">
                <span>Dispatch AI Query</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Hero Graphic: Glass Card mockup */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="w-full max-w-sm bg-gradient-to-b from-slate-900 to-slate-950 p-6 rounded-2xl border border-slate-850 shadow-3xl relative overflow-hidden backdrop-blur">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-850">
                <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live Stock Counter
                </span>
                <span className="text-[10px] font-mono font-bold bg-slate-850 px-2 py-0.5 rounded">SKU: SM-AI-PRO</span>
              </div>

              <div className="relative overflow-hidden rounded-xl mb-4 h-44 bg-slate-950/80 flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=400" 
                  alt="Feature SmartWatch" 
                  className="object-contain h-full w-full max-h-36"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">Smart Watch Active Pro X</h4>
                  <span className="text-sm font-black text-emerald-450 text-emerald-400 font-mono">₹8,990</span>
                </div>
                <p className="text-xs text-slate-400">AI-Enhanced biometric fitness tracker with real-time health diagnostics, sleep, and GPS.</p>
                
                <button 
                  onClick={addToCart}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase py-2.5 rounded-lg transition-colors mt-3"
                >
                  Quick Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES SECTION */}
      <section className="bg-slate-900/40 border-y border-slate-905 border-slate-900 py-16 px-4 lg:px-8" id="categories">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center md:text-left md:flex justify-between items-end">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Structured Hierarchy</h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1">Select structured categorization to quickly parse active warehouse stock lists.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const IconComponent = cat.icon;
              return (
                <div 
                  key={cat.id}
                  className="bg-slate-900 border border-slate-850 p-6 rounded-xl hover:border-blue-500/50 transition-all cursor-pointer group"
                >
                  <div className={"p-3 bg-gradient-to-tr " + cat.bg + " rounded-lg w-12 h-12 flex items-center justify-center text-white mb-4"}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">\${cat.name}</h4>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">\${cat.count} Hardware Nodes</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="py-20 px-4 lg:px-8" id="featured">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-[10px] uppercase font-mono tracking-widest text-blue-400 font-bold">Showcase catalog release</span>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Featured Hardware Modules</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm">Every module carries dedicated embeddings, optimized schemas, and verified customer ratings.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredProducts.map((prod) => (
              <div 
                key={prod.id}
                className="bg-slate-900/60 border border-slate-850 rounded-xl overflow-hidden hover:border-slate-800 transition-all flex flex-col flex-grow group relative"
              >
                {prod.badge && (
                  <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wider">
                    \${prod.badge}
                  </span>
                )}
                
                <button 
                  onClick={() => toggleWishlist(prod.id)}
                  className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-950/80 text-slate-400 hover:text-red-405 transition-all"
                >
                  <Heart className={"w-3.5 h-3.5 " + (wishlist.includes(prod.id) ? "fill-red-500 text-red-500" : "")} />
                </button>

                {/* Simulated Image */}
                <div className="relative h-48 bg-slate-950 flex items-center justify-center">
                  <img 
                    src={prod.image} 
                    alt={prod.name} 
                    className="object-cover w-full h-full opacity-80"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Details */}
                <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-mono tracking-widest uppercase font-semibold text-slate-500">\${prod.category}</span>
                    <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">\${prod.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">\${prod.description}</p>
                  </div>

                  <div className="space-y-3 pt-2 text-yellow-405">
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="text-xs text-slate-200 font-mono font-bold">\${prod.rating}</span>
                      <span className="text-[10px] text-slate-500 font-semibold font-mono">(\${prod.reviewsCount} reviews)</span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-850/80 pt-4">
                      <div>
                        {prod.originalPrice && (
                          <span className="text-xs text-slate-500 line-through font-mono">₹\${prod.originalPrice.toLocaleString()}</span>
                        )}
                        <p className="text-base font-black font-mono text-emerald-450 text-emerald-400">₹\${prod.price.toLocaleString()}</p>
                      </div>
                      <button 
                        onClick={addToCart}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add To Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BEST SELLERS CONTAINER */}
      <section className="bg-slate-900/20 py-20 border-t border-slate-900 px-4 lg:px-8" id="sellers">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="md:flex justify-between items-end border-b border-slate-900 pb-6">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 font-bold">Fast-Movers Catalogue</span>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">Best Selling Hardware</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mt-2 md:mt-0">Hardware bundles regularly updated by user sentiment matching score checks inside database telemetry.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {bestSellers.map((prod) => (
              <div 
                key={prod.id}
                className="bg-slate-900/60 border border-slate-850 rounded-xl overflow-hidden hover:border-slate-80s transition-all flex flex-col flex-grow group relative"
              >
                {prod.badge && (
                  <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wider">
                    \${prod.badge}
                  </span>
                )}
                
                <button 
                  onClick={() => toggleWishlist(prod.id)}
                  className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-950/80 text-slate-405 hover:text-red-405 transition-all"
                >
                  <Heart className={"w-3.5 h-3.5 " + (wishlist.includes(prod.id) ? "fill-red-500 text-red-500" : "")} />
                </button>

                {/* Image */}
                <div className="relative h-48 bg-slate-950 flex items-center justify-center">
                  <img 
                    src={prod.image} 
                    alt={prod.name} 
                    className="object-cover w-full h-full opacity-80"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Details */}
                <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-mono tracking-widest uppercase font-semibold text-slate-500">\${prod.category}</span>
                    <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">\${prod.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">\${prod.description}</p>
                  </div>

                  <div className="space-y-3 pt-2 text-yellow-450">
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="text-xs text-slate-202 font-mono font-bold">\${prod.rating}</span>
                      <span className="text-[10px] text-slate-500 font-semibold font-mono">(\${prod.reviewsCount} reviews)</span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-850/80 pt-4">
                      <div>
                        {prod.originalPrice && (
                          <span className="text-xs text-slate-500 line-through font-mono">₹\${prod.originalPrice.toLocaleString()}</span>
                        )}
                        <p className="text-base font-black font-mono text-emerald-450 text-emerald-400">₹\${prod.price.toLocaleString()}</p>
                      </div>
                      <button 
                        onClick={addToCart}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add To Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLIENT TESTIMONIALS SECTION */}
      <section className="py-20 px-4 lg:px-8 border-t border-slate-900" id="testimonials">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-[10px] uppercase font-mono tracking-widest text-purple-400 font-bold font-semibold">Verified User feedback</span>
            <h2 className="text-3xl font-black text-white tracking-tight">Trust & System Endorsements</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">Feedback checks parsed inside telemetry, categorized via autonomous sentiment scoring.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((t) => (
              <div 
                key={t.id}
                className="bg-slate-900 border border-slate-850 p-6 rounded-xl relative overflow-hidden flex flex-col justify-between gap-6 hover:border-slate-800 transition-all"
              >
                <div className="absolute top-0 right-0 p-3 bg-emerald-500/10 text-emerald-404 font-mono text-[9px] uppercase font-bold tracking-wider rounded-bl-lg">
                  AI Sentiment: \${t.sentiment}
                </div>

                <p className="text-sm text-slate-300 italic pt-2">
                  &ldquo;\${t.text}&rdquo;
                </p>

                <div className="flex items-center gap-3 pt-4 border-t border-slate-850/80">
                  <img 
                    src={t.avatar} 
                    alt={t.name} 
                    className="w-10 h-10 rounded-full border border-slate-800"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase font-mono">\${t.name}</h4>
                    <span className="text-[10px] text-slate-500 font-medium">\${t.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER PANEL */}
      <section className="bg-slate-950 py-16 px-4 lg:px-8 relative overflow-hidden border-t border-slate-900" id="newsletter">
        <div className="max-w-4xl mx-auto bg-slate-900/60 rounded-2xl border border-slate-850 p-8 md:p-12 text-center space-y-6 relative z-10 backdrop-blur">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-400">
            <Mail className="w-5 h-5" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Access Weekly Release Telemetry</h2>
            <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto">Subscribe for curated announcements on next-generation wearable hardware modules, pricing updates, and priority warehouse checkout locks.</p>
          </div>

          {!subscribed ? (
            <form onSubmit={handleSubscribe} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 focus-within:border-blue-500 transition-all">
              <input 
                type="email" 
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter subscription email coordinates..." 
                className="bg-transparent text-xs text-white px-3 py-2 flex-grow focus:outline-none font-mono"
              />
              <button 
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase px-5 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Subscribe</span>
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="max-w-sm mx-auto p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center text-emerald-450 text-emerald-400 space-y-1.5">
              <p className="text-xs font-bold uppercase font-mono tracking-wider">Coordinates verified!</p>
              <p className="text-[11px] text-slate-300">You are officially subbed to DK Hive Release Logs.</p>
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 border-t border-slate-900 pt-16 pb-8 px-4 lg:px-8 text-xs text-slate-400 relative z-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Logo Brand column */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded text-white">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="font-mono font-extrabold text-white text-sm tracking-wider uppercase">DK HIVE INC</span>
            </div>
            <p className="text-slate-500 leading-normal">
              High-fidelity ecommerce systems architecture integrating vector embedding pipelines, automated sentiment evaluations, and native payment workflows.
            </p>
          </div>

          {/* Links 1 */}
          <div className="space-y-3">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px]">Hardware Modules</h4>
            <ul className="space-y-2">
              <li><a href="#featured" className="hover:text-white transition-colors">Wearables</a></li>
              <li><a href="#sellers" className="hover:text-white transition-colors">Premium ANC Audio</a></li>
              <li><a href="#categories" className="hover:text-white transition-colors">GaN Charging Blocks</a></li>
            </ul>
          </div>

          {/* Links 2 */}
          <div className="space-y-3">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px]">System Blueprints</h4>
            <ul className="space-y-2">
              <li><span className="text-slate-550 hover:text-white cursor-pointer hover:underline">MongoDB Schema</span></li>
              <li><span className="text-slate-550 hover:text-white cursor-pointer hover:underline">Express Controller</span></li>
            </ul>
          </div>

          {/* Links 3 */}
          <div className="space-y-3">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px]">Security Policies</h4>
            <ul className="space-y-2 font-mono text-slate-500 text-[10px]">
              <li>SSL_GUEST_ISOLATION</li>
              <li>CSRF_HTTPONLY_COOKIE</li>
              <li>JWT_LIFECYCLE_POLICY</li>
            </ul>
          </div>
        </div>

        {/* Bottom footer bar */}
        <div className="max-w-7xl mx-auto pt-8 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-4 text-slate-500">
          <p className="font-mono text-[10px]">© 2026 DK Hive Inc. Handcrafted in Cloud Run container framework.</p>
        </div>
      </footer>
    </div>
  );
}精彩`,
      "frontend/pages/products.tsx": `// DK Hive Flagship Modern Ecommerce Product Listing Page (Next.js & Tailwind CSS)
// Complete layout implementing: Product Grid, Category Filter, Price Filter, Rating Filter, Search Bar, Sorter, and Pagination.
import React, { useState, useMemo } from 'react';
import Head from 'next/head';
import { 
  ShoppingBag, Search, Star, Heart, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, Sliders, X, Filter, Grid, List, Sparkles, Check, RefreshCw
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  rating: number;
  reviewsCount: number;
  image: string;
  badge?: string;
  stock: number;
}

const mockProducts: Product[] = [
  {
    id: "prod-01",
    name: "Smart Watch Active Pro X",
    description: "AI-Enhanced biometric fitness tracker with real-time health diagnostics, sleep reports, and offline GPS.",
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
    description: "Audiophile grade acoustic driver with smart active noise cancellation, ambient passthrough, and 60hr battery.",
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
    description: "Zero-profile smart ring wrapping micro temp/blood oxygen tracking modules inside a titanium framing shell.",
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
    description: "Ultra light in-ear buds with custom bone conduction mic arrays, IPX7 sweat rating, and dynamic spatial sound.",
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
];

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState(250);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [wishlist, setWishlist] = useState<string[]>([]);
  const itemsPerPage = 6;

  const categories = ["All", "Smart Wearables", "Premium Audio", "Fitness & Health", "Home Intelligence", "Power Accessories"];

  const filteredProducts = useMemo(() => {
    return mockProducts.filter(p => {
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
  }, [search, selectedCategory, maxPrice, minRating, sortBy]);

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

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setMaxPrice(250);
    setMinRating(0);
    setSortBy("featured");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Head>
        <title>Shop Hardware Modules - DK Hive</title>
        <meta name="description" content="Browse warehouse stock items dynamically." />
      </Head>

      {/* SHOP SYSTEM NAVBAR */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 py-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-indigo-500 animate-pulse" />
            <span className="font-extrabold uppercase tracking-widest text-white text-lg">DK Hive</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400 font-medium">
            <span className="hover:text-white transition-colors cursor-pointer">Homepage</span>
            <span className="text-white border-b-2 border-indigo-500 pb-0.5">Browse Catalog</span>
            <span className="hover:text-white transition-colors cursor-pointer">Live Analytics</span>
          </nav>
          <div className="flex items-center gap-4">
            <span className="relative p-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-300">
              <Heart className={"w-4 h-4 " + (wishlist.length > 0 ? "fill-red-500 text-red-500 scale-110" : "text-slate-400")} />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </span>
          </div>
        </div>
      </header>

      {/* HERO HERO SECTION */}
      <section className="bg-gradient-to-b from-slate-900 to-slate-950 border-b border-slate-900 py-12 px-4 md:px-8 text-center md:text-left">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-mono font-bold tracking-widest text-indigo-400 uppercase">Interactive Inventory Stage</p>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white mt-1 tracking-tight">Explore Systems Catalog</h1>
              <p className="text-slate-400 text-sm mt-2 max-w-xl">
                Filter and sort verified IoT hardware nodes, premium sensors, power docks, and spatial audio drivers with live-sync metadata checks.
              </p>
            </div>
            <div className="flex items-center gap-3 justify-center">
              <div className="text-center bg-slate-900 border border-slate-800 p-4 rounded-xl min-w-28">
                <p className="text-2xl font-black text-white">{filteredProducts.length}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Matching items</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CATALOG AREA */}
      <main className="max-w-7xl mx-auto py-10 px-4 md:px-8 flex-grow grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* SIDEBAR FILTERS DRAWER (DESKTOP) */}
        <aside className="lg:col-span-1 space-y-6">
          <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="font-bold text-white uppercase text-xs tracking-wider flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                Sort & Filter
              </h2>
              <button 
                onClick={resetFilters}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Clear All
              </button>
            </div>

            {/* SEARCH */}
            <div className="space-y-2">
              <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Search Catalog</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                  placeholder="Type parameters name..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                />
              </div>
            </div>

            {/* CATEGORIES */}
            <div className="space-y-2">
              <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Categories</label>
              <div className="space-y-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => { setSelectedCategory(cat); setCurrentPage(1); }}
                    className={"w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between " + 
                      (selectedCategory === cat 
                        ? "bg-indigo-600/10 border border-indigo-500/30 text-white font-semibold" 
                        : "text-slate-400 hover:bg-slate-855 border border-transparent hover:text-white"
                      )
                    }
                  >
                    <span>{cat}</span>
                    {selectedCategory === cat && <Check className="w-3 h-3 text-indigo-400" />}
                  </button>
                ))}
              </div>
            </div>

            {/* PRICE RANGE FILTER */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Max System Budget</label>
                <span className="text-xs font-mono font-bold text-white">{"$"}{maxPrice.toFixed(2)}</span>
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
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>$20.00</span>
                <span>$250.00</span>
              </div>
            </div>

            {/* RATING THRESHOLD FILTER */}
            <div className="space-y-2">
              <label className="text-slate-400 text-[10px] uppercase font-mono tracking-widest font-semibold">Minimum Rating</label>
              <div className="flex gap-1.5 items-center">
                {[0, 4.4, 4.5, 4.6, 4.7, 4.8].map((stars) => {
                  return (
                    <button
                      key={stars}
                      onClick={() => { setMinRating(stars); setCurrentPage(1); }}
                      className={"flex-grow py-1 rounded transition-colors text-[10px] font-mono border font-bold text-center " +
                        (minRating === stars
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                          : "bg-slate-950 border-slate-850 text-slate-500 hover:border-slate-800 hover:text-slate-300"
                        )
                      }
                    >
                      {stars === 0 ? "Any" : stars + "★"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* COMPREHENSIVE PRODUCT GRID COLUMN */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* FILTERING & VIEW OPTIONS BAR */}
          <div className="bg-slate-900 border border-slate-850 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-semibold text-slate-300">Sort Matrix:</span>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer text-slate-300 font-semibold"
              >
                <option value="featured">Featured / Metrics Rank</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Rating: Highest Reviews</option>
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4">
              <p className="text-[11px] text-slate-500 font-mono">
                Showing {filteredProducts.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}-
                {Math.min(currentPage * itemsPerPage, filteredProducts.length)} of {filteredProducts.length} entries
              </p>
              
              <div className="flex items-center gap-1 border border-slate-800 p-0.5 bg-slate-950 rounded-lg">
                <button 
                  onClick={() => setViewMode("grid")}
                  className={"p-1.5 rounded " + (viewMode === "grid" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-white")}
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => setViewMode("list")}
                  className={"p-1.5 rounded " + (viewMode === "list" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-white")}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* NO RESULTS VIEW */}
          {filteredProducts.length === 0 && (
            <div className="bg-slate-900 border border-slate-855 p-16 rounded-2xl text-center space-y-4">
              <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-600">
                <Filter className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-white text-base">No Hardware Matches Found</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto">
                  We could not find items aligning with your search or filter requirements. Adjust min rating, budget slider or category tag.
                </p>
              </div>
              <button 
                onClick={resetFilters}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase px-4 py-2 rounded-xl transition-all"
              >
                Clear All Constraints
              </button>
            </div>
          )}

          {/* GRID RENDER MODE */}
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {paginatedProducts.map((prod) => (
                <div 
                  key={prod.id}
                  className="bg-slate-900/40 border border-slate-850 rounded-2xl overflow-hidden hover:border-slate-800 hover:bg-slate-900/80 transition-all flex flex-col group relative"
                >
                  {prod.badge && (
                    <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                      {prod.badge}
                    </span>
                  )}

                  <button 
                    onClick={() => toggleWishlist(prod.id)}
                    className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-950/80 border border-slate-855 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Heart className={"w-3.5 h-3.5 " + (wishlist.includes(prod.id) ? "fill-red-500 text-red-500" : "")} />
                  </button>

                  <div className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                    <img 
                      src={prod.image} 
                      alt={prod.name} 
                      className="object-cover w-full h-full opacity-80 group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="p-5 flex-grow flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-mono tracking-widest uppercase font-semibold text-slate-500">{prod.category}</span>
                      <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-1">{prod.name}</h3>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{prod.description}</p>
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center gap-1.5 font-mono">
                        <Star className="w-3 h-3 text-amber-400 fill-current" />
                        <span className="text-xs text-slate-200 font-bold">{prod.rating}</span>
                        <span className="text-[9px] text-slate-500">({prod.reviewsCount} reviews)</span>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-850/60 pt-3">
                        <div className="flex items-baseline gap-1.5 font-mono">
                          <span className="text-sm font-black text-white">{"$"}{prod.price.toFixed(2)}</span>
                          {prod.originalPrice && (
                            <span className="text-[10px] text-slate-500 line-through">{"$"}{prod.originalPrice.toFixed(2)}</span>
                          )}
                        </div>
                        <button className="bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-300 font-extrabold text-[10px] uppercase font-mono px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                          Deploy
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* LIST RENDER MODE */
            <div className="space-y-4">
              {paginatedProducts.map((prod) => (
                <div 
                  key={prod.id}
                  className="bg-slate-900/40 border border-slate-850 rounded-2xl overflow-hidden hover:border-slate-800 hover:bg-slate-900/80 transition-all flex flex-col sm:flex-row group relative"
                >
                  <button 
                    onClick={() => toggleWishlist(prod.id)}
                    className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-950/80 border border-slate-850 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Heart className={"w-3.5 h-3.5 " + (wishlist.includes(prod.id) ? "fill-red-500 text-red-500" : "")} />
                  </button>

                  <div className="relative w-full sm:w-44 h-44 sm:h-auto bg-slate-950 flex items-center justify-center overflow-hidden">
                    <img 
                      src={prod.image} 
                      alt={prod.name} 
                      className="object-cover w-full h-full opacity-85 group-hover:scale-105 transition-transform duration-300"
                    />
                    {prod.badge && (
                      <span className="absolute top-4 left-4 z-10 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                        {prod.badge}
                      </span>
                    )}
                  </div>

                  <div className="p-6 flex-grow flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 flex-grow max-w-lg">
                      <span className="text-[9px] font-mono tracking-widest uppercase font-semibold text-slate-500">{prod.category}</span>
                      <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors">{prod.name}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{prod.description}</p>
                      
                      <div className="flex items-center gap-1.5 font-mono">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                        <span className="text-xs text-slate-200 font-bold">{prod.rating}</span>
                        <span className="text-[10px] text-slate-500">({prod.reviewsCount} reviews)</span>
                        <span className="text-slate-700 px-1">|</span>
                        <span className="text-[10px] text-slate-500 uppercase">Stock: {prod.stock} nodes</span>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-4 min-w-[120px] self-stretch border-t border-slate-850/60 md:border-t-0 pt-4 md:pt-0">
                      <div className="flex flex-col md:items-end font-mono">
                        <span className="text-lg font-black text-white">{"$"}{prod.price.toFixed(2)}</span>
                        {prod.originalPrice && (
                          <span className="text-[10px] text-slate-500 line-through">{"$"}{prod.originalPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <button className="bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-200 font-black text-[10px] uppercase font-mono px-4 py-2 rounded-lg border border-slate-700 cursor-pointer w-full text-center">
                        Deploy Node
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PAGINATION LAYOUT CONTROLS */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-slate-900">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }).map((_, i) => {
                  const pNum = i + 1;
                  return (
                    <button
                      key={pNum}
                      onClick={() => setCurrentPage(pNum)}
                      className={"w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all " +
                        (currentPage === pNum
                          ? "bg-indigo-600 text-white font-extrabold shadow shadow-indigo-600/30"
                          : "bg-slate-900 border border-slate-850 text-slate-400 hover:border-slate-800 hover:text-white"
                        )
                      }
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900/60 border-t border-slate-900 py-10 px-4 md:px-8 text-center text-xs text-slate-500 font-mono">
        <p>© 2026 DK Hive Inc. Rendered via Next.js and Tailwind CSS.</p>
      </footer>
    </div>
  );
}
`,
      "frontend/store/cartSlice.ts": `// DK Hive Next.js: Redux Toolkit Cart Management Slice
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartState {
  items: CartItem[];
  totalAmount: number;
}

const initialState: CartState = {
  items: [],
  totalAmount: 0,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<CartItem>) {
      const existingItem = state.items.find(item => item.productId === action.payload.productId);
      if (existingItem) {
        existingItem.quantity += action.payload.quantity;
      } else {
        state.items.push(action.payload);
      }
      state.totalAmount = state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter(item => item.productId !== action.payload);
      state.totalAmount = state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    },
    clearCart(state) {
      state.items = [];
      state.totalAmount = 0;
    }
  }
});

export const { addToCart, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;`,

      "frontend/hooks/useGeminiSearch.ts": `// DK Hive Next.js: Client-side Hook invoking server proxy for Smart Visual Search
import { useState } from 'react';

export function useGeminiSearch() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const performAILookup = async (queryText: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/products/search/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText })
      });
      const data = await response.json();
      if (data.success) {
        setResults(data.products);
      } else {
        throw new Error(data.message || 'AI Lookup Failed');
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return { loading, results, error, performAILookup };
}`,

      "frontend/components/CheckoutButton.tsx": `// DK Hive Next.js: production-ready CheckoutButton triggering Razorpay SDK
import React, { useState } from 'react';

interface CheckoutProps {
  amount: number;
  userId: string;
}

export default function CheckoutButton({ amount, userId }: CheckoutProps) {
  const [loading, setLoading] = useState(false);

  const initiateRazorpayPayment = async () => {
    setLoading(true);
    try {
      // Step 1: Create Order on Express Backend
      const orderRes = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, userId }),
      });
      const orderData = await orderRes.json();

      if (!orderData.success) throw new Error(orderData.message);

      // Step 2: Inject Razorpay Options
      const options = {
        key: orderData.razorpayKeyId, // Client API Key Id
        amount: orderData.order.amount,
        currency: 'INR',
        name: 'DK Hive Inc.',
        description: 'Secure AI-Powered Checkout',
        order_id: orderData.order.id, // Order ID generated in backend
        handler: async function (response: any) {
          // Send signature validation payload to backend
          const verificationRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });
          const vertData = await verificationRes.json();
          if (vertData.success) {
            alert('Payment successfully verified!');
            window.location.href = '/checkout/success';
          } else {
            alert('Verification signature mismatch!');
          }
        },
        prefill: {
          name: 'Jane Doe',
          email: 'jane@example.com',
        },
        theme: {
          color: '#1d4ed8'
        }
      };

      const razor = new (window as any).Razorpay(options);
      razor.open();
    } catch (err: any) {
      console.error(err);
      alert('Razorpay Checkout failed init: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={initiateRazorpayPayment}
      disabled={loading}
      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold transition-all disabled:opacity-50"
    >
      {loading ? 'Creating SECURE Session...' : 'Pay with Razorpay'}
    </button>
  );
}`,

      // BACKEND (Server) Boilerplates
      "backend/controllers/productController.ts": `// DK Hive Express: Product searches, reviews sentiment parsing, and Gemini visual search
import { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

// Controller retrieves semantic coordinates via GoogleGenAI vector embedding API
export async function smartWebSearch(req: Request, res: Response) {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, message: 'Query string required' });
    }

    // Initialize Server-side GenAI SDK
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Step 1: Generate 1536 vector dimension embedding coordinates
    const embeddingResponse = await ai.models.generateContent({
      model: 'gemini-embedding-2-preview', // Correct embedding model alignment
      contents: query
    });

    // In production, execute Atlas Vector Search aggregation pipeline:
    // const products = await Product.aggregate([
    //   { $vectorSearch: { queryVector: embedding, path: 'embedding', numCandidates: 50, limit: 5 } }
    // ]);

    res.status(200).json({
      success: true,
      query,
      products: [
        { id: '1', name: 'Smart Travel Backpack', price: 4200, category: 'travel' },
        { id: '2', name: 'Waterproof Active Gear bag', price: 6500, category: 'sports' }
      ]
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}`,

      "backend/routes/checkoutRoutes.ts": `// DK Hive Express: Checkout routes invoking Razorpay verification webhooks
import { Router, Request, Response } from 'express';
import crypto from 'crypto';

const router = Router();
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'mock_razorpay_secret_key';

// Secure endpoint: Validates payment signature before finalizing order status
router.post('/checkout/verify', (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const signaturePayload = razorpay_order_id + '|' + razorpay_payment_id;
    const generatedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(signaturePayload)
      .digest('hex');

    if (generatedSignature === razorpay_signature) {
      // In production, update order state:
      // await Order.findOneAndUpdate({ razorpayOrderId: razorpay_order_id }, { status: 'paid' });
      return res.status(200).json({ success: true, message: 'Payment signature verified successfully.' });
    } else {
      return res.status(400).json({ success: false, message: 'Cryptographic signature verification failed.' });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;`,

      "backend/models/User.ts": `// DK Hive: Production Mongoose Schema for Users
// Implementation: Password hashing hook + secure instance verification methods + index validation
import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
  phone?: string;
  isActive: boolean;
  addresses: Array<{
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    isDefault: boolean;
  }>;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>({
  name: { 
    type: String, 
    required: [true, 'Please provide full legal name.'], 
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters.']
  },
  email: { 
    type: String, 
    required: [true, 'Please provide email address.'], 
    unique: true, 
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email format.']
  },
  passwordHash: { 
    type: String, 
    required: [true, 'Please supply password payload.'] 
  },
  role: { 
    type: String, 
    enum: ['user', 'admin'], 
    default: 'user' 
  },
  phone: { 
    type: String,
    match: [/^\+?[1-9]\d{1,14}$/, 'Please yield correct E.164 phone formats.']
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  addresses: [{
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
    isDefault: { type: Boolean, default: false }
  }],
  resetPasswordToken: String,
  resetPasswordExpire: Date
}, { 
  timestamps: true 
});

// Compound query index optimization for queries filtering by role and signup date
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ email: 1 }, { unique: true });

// Schema Pre-Save Hook: Intercept password generation and apply cryptographic hash values
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (err: any) {
    next(err);
  }
});

// Schema Instance level helper to check authorization claims securely
userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

export default model<IUser>('User', userSchema);`,

      "backend/middleware/authMiddleware.ts": `// DK Hive: Security Verification Middlewares
// Layer: Extracts & decodes JWT Bearer tokens or HttpOnly browser cookies
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_architect_hash_key';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: 'user' | 'admin';
    email: string;
  };
}

// 1. JWT Authentication Validator: Implements rigid token lifecycle checks
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  let token = req.cookies?.accessToken;

  // Fallback to Bearer token header if browser cookies are blocked (Mobile / CLI integration)
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access Denied: Missing cryptographic JSON Web Token session.' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: 'user' | 'admin'; email: string };
    req.user = {
      id: decoded.userId,
      role: decoded.role,
      email: decoded.email
    };
    next();
  } catch (err: any) {
    // Elegant handling for session expiration to trigger client-side auto refresh loop
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        code: 'TOKEN_EXPIRED', 
        message: 'Your cryptographic session has expired. Please log in again.' 
      });
    }
    return res.status(403).json({ 
      success: false, 
      message: 'Access Forbidden: Invalid token signature or tampering detected.' 
    });
  }
}

// 2. Role-Based Access Control: Authorizes only matching administrative level actions
export function authorizeRoles(...allowedRoles: ('user' | 'admin')[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized session.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: \`Forbidden: Role '\${req.user.role}' lacks sufficient privileges to access this node.\` 
      });
    }
    next();
  };
}`,

      "backend/controllers/authController.ts": `// DK Hive Express: JSON Web Token creation & password verification controller
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

// Helper: Dummy db lookup mocking database activities safely
const dummyDatabase = {
  users: [
    {
      _id: '65f8a2bf1944e912301019a2',
      name: 'DK Hive System Admin',
      email: 'admin@dkhive.com',
      passwordHash: '$2b$10$vN0UuYlXf8jB7P33YwM4uOcO7f.n8KfeO63RpeY6Dk0/A8hA5IeZ.', // 'admin123'
      role: 'admin',
      isActive: true,
      phone: '+919999999999'
    }
  ],
  resetTokens: new Map<string, { email: string; expire: Date }>()
};

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_architect_hash_key';

// 1. Secure Signup Routing
export async function registerUser(req: Request, res: Response) {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Mandatory fields missing: [name, email, password]' });
    }

    // Email downcasing check
    const normalizedEmail = email.toLowerCase().trim();
    const emailsInDb = dummyDatabase.users.map(u => u.email);
    if (emailsInDb.includes(normalizedEmail)) {
      return res.status(409).json({ success: false, message: 'This email is already associated with an active customer account.' });
    }

    // Encrypt password safely with bcrypt
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const newUser = {
      _id: '65f8a2bf1944e9123c' + Math.random().toString(16).substring(2, 8),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hash,
      role: 'user' as const,
      isActive: true,
      phone: phone || ''
    };

    // Save to database mock layer
    dummyDatabase.users.push(newUser);

    // Prompt JWT session creation instantly upon customer registration
    const accessToken = jwt.sign(
      { userId: newUser._id, role: newUser.role, email: newUser.email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 1000 // 1 Hour longevity
    });

    res.status(201).json({
      success: true,
      message: 'Signup complete! Welcome to DK Hive.',
      user: { id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 2. High Availability Login verification Handler
export async function loginUser(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please specify both authorization credentials.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = dummyDatabase.users.find(u => u.email === normalizedEmail);

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Credentials authentication mismatch.' });
    }

    // Bcrypt cryptographic hash audit validation block
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Credentials authentication mismatch.' });
    }

    // Sign Access Token containing user scope properties
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '30m' }
    );

    // Transmit secure HttpOnly, SameSite cookie shielding clients from CSS injection / JWT interception
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 60 * 1000 // 30 mins
    });

    res.status(200).json({
      success: true,
      message: 'Identity confirmed. Session active.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 3. Cookie clearing signout node
export async function logoutUser(req: Request, res: Response) {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
  return res.status(200).json({ success: true, message: 'Cookie parameters scrubbed. Client signed out securely.' });
}

// 4. Forgot Password routing producing random tokens and timestamps
export async function forgotPassword(req: Request, res: Response) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please supply a target notification address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = dummyDatabase.users.find(u => u.email === normalizedEmail);

    // Prevent security mapping exploits by shielding account enumeration vectors
    if (!user) {
      return res.status(200).json({ 
        success: true, 
        message: 'Security validation triggered. If this email exists, a reset token has been compiled.' 
      });
    }

    // Create a 20-character secure hex digest string
    const resetTokenObj = crypto.randomBytes(20).toString('hex');
    const expirationDate = new Date(Date.now() + 15 * 60 * 1000); // 15 Min timeout window

    // Save token to DB pairing
    dummyDatabase.resetTokens.set(resetTokenObj, { email: normalizedEmail, expire: expirationDate });

    // In production, integrate email service (Nodemailer, SendGrid):
    // const resetURL = \`https://dkhive.com/reset-password/\${resetTokenObj}\`;
    
    res.status(200).json({
      success: true,
      message: 'Voucher for password recovery compiled.',
      resetToken: resetTokenObj,
      helpPromptToDeveloper: \`Navigate to /reset-password/\${resetTokenObj} or use the sandbox with token \${resetTokenObj}!\`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 5. Token verify and password resetting controller
export async function resetPassword(req: Request, res: Response) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide both valid token signature and new password parameters.' });
    }

    const tokenRecord = dummyDatabase.resetTokens.get(token);
    if (!tokenRecord || tokenRecord.expire.getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'This password reset vector token signature has expired or is invalid.' });
    }

    const user = dummyDatabase.users.find(u => u.email === tokenRecord.email);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Associated customer profile was disabled.' });
    }

    // Apply Bcrypt encryption to candidate password
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);

    // Burn token to prevent reuse attacks
    dummyDatabase.resetTokens.delete(token);

    res.status(200).json({
      success: true,
      message: 'Credential parameters successfully adjusted! Please login using your updated credentials.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}`,

      "backend/routes/authRoutes.ts": `// DK Hive Express: Auth router matching controllers with system entry points
import { Router } from 'express';
import { 
  registerUser, 
  loginUser, 
  logoutUser, 
  forgotPassword, 
  resetPassword 
} from '../controllers/authController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// 1. Unauthenticated general access endpoints
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// 2. Authenticated status nodes
router.post('/logout', authenticateToken, logoutUser);

// 3. User current session diagnostic node check
router.get('/me', authenticateToken, (req: any, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  });
});

export default router;`,

      "frontend/hooks/useAuth.ts": `// Client-Side Authentication State Management React Hook
// Handles token tracking, localStorage caching, state loops, and axios/fetch requests
import { useState, useEffect } from 'react';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync session structures on component mount
  useEffect(() => {
    const verifyActiveSession = async () => {
      try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (err) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    verifyActiveSession();
  }, []);

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        return { success: true };
      } else {
        throw new Error(data.message || 'Login credentials failed verification.');
      }
    } catch (err: any) {
      setError(err.message || 'Error occurred.');
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (name: string, email: string, password: string, phone?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone })
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        return { success: true };
      } else {
        throw new Error(data.message || 'Registration data rejected.');
      }
    } catch (err: any) {
      setError(err.message || 'Validation error.');
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (err) {
      console.error('Logout request failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return { user, loading, error, handleLogin, handleRegister, handleLogout };
}`,

      "frontend/components/AuthFlow.tsx": `// Interactive DK Hive Auth View Switcher
// Illustrates UX validation, error state loops, and responsive field transition styles
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

export default function AuthFlowComponent() {
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const { user, loading, error, handleLogin, handleRegister, handleLogout } = useAuth();

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMessage(null);

    if (tab === 'login') {
      const result = await handleLogin(email, password);
      if (result.success) {
        setInfoMessage('Success! Authenticated session established.');
      }
    } else if (tab === 'register') {
      const result = await handleRegister(name, email, password, phone);
      if (result.success) {
        setInfoMessage('User profile compiled successfully.');
      }
    } else {
      // Trigger forgot password
      try {
        const response = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await response.json();
        setInfoMessage(data.message + (data.resetToken ? ' Code: ' + data.resetToken : ''));
      } catch (err: any) {
        setInfoMessage('Forgot Password API call failed.');
      }
    }
  };

  if (user) {
    return (
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-lg text-center max-w-sm mx-auto">
        <h4 className="text-white font-bold text-lg mb-1">Identity Confirmed!</h4>
        <p className="text-xs text-slate-401 mb-3">Currently logged in as <span className="text-emerald-400 font-mono font-semibold">{user.name} ({user.role})</span></p>
        <button 
          onClick={handleLogout}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded transition-all"
        >
          Destroy JWT Session Cookie
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl max-w-md mx-auto relative overflow-hidden">
      {/* Form Tabs header */}
      <div className="flex border-b border-slate-800 pb-3 mb-4 gap-4 text-xs font-bold uppercase tracking-wider">
        <button 
          onClick={() => setTab('login')} 
          className={\`pb-1 \${tab === 'login' ? 'border-b-2 border-blue-500 text-white' : 'text-slate-500 hover:text-slate-300'}\`}
        >
          Sign In
        </button>
        <button 
          onClick={() => setTab('register')} 
          className={\`pb-1 \${tab === 'register' ? 'border-b-2 border-blue-500 text-white' : 'text-slate-500 hover:text-slate-300'}\`}
        >
          Sign Up
        </button>
        <button 
          onClick={() => setTab('forgot')} 
          className={\`pb-1 \${tab === 'forgot' ? 'border-b-2 border-blue-500 text-white' : 'text-slate-500 hover:text-slate-300'}\`}
        >
          Recovery
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-3">
        {tab === 'register' && (
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Full Legal Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white uppercase font-mono focus:border-blue-500 focus:outline-none"
              placeholder="e.g. ALICE SMITH"
            />
          </div>
        )}

        <div>
          <label className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Email Coordinates</label>
          <input 
            type="email" 
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
            placeholder="smith@dkhive.com"
          />
        </div>

        {tab !== 'forgot' && (
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Password Credentials</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              placeholder="••••••••••••••"
            />
          </div>
        )}

        {tab === 'register' && (
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Phone Number (E.164 compliant)</label>
            <input 
              type="text" 
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
              placeholder="+919876543210"
            />
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading}
          className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase rounded transition-all tracking-wider disabled:opacity-50"
        >
          {loading ? 'Dispatched securely...' : tab === 'login' ? 'Confirm Credentials' : tab === 'register' ? 'Apply Registration' : 'Trigger Recovery Verification'}
        </button>

        {error && (
          <div className="bg-red-950/40 p-2.5 border border-red-950 rounded text-[11px] text-red-400">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="bg-emerald-950/40 p-2.5 border border-emerald-950 rounded text-[11px] text-emerald-400 font-mono break-all leading-normal whitespace-pre-wrap">
            {infoMessage}
          </div>
        )}
      </form>
    </div>
  );
}`
    };

    const targetKey = filePath as string;
    const cleanKey = targetKey.startsWith("/") ? targetKey.substring(1) : targetKey;

    if (fileBlueprints[cleanKey]) {
      return res.json({
        success: true,
        path: cleanKey,
        content: fileBlueprints[cleanKey]
      });
    } else {
      // Create fallback generic architecture guidance description
      return res.json({
        success: true,
        path: cleanKey,
        content: `// Boilerplate Blueprint for: ${cleanKey}\n// Generated dynamically for DK Hive architecture layout\n\nexport const meta = {\n  role: "Holds core production logic",\n  layer: "${cleanKey.startsWith("frontend") ? "Client Layer (Next.js)" : "Server Layer (Express)"}"\n};\n\n// Senior Architecture Guidelines:\n// 1. Maintain stateless architecture\n// 2. Encapsulate database interaction inside models / services\n// 3. Keep all private credentials in environment variables.`
      });
    }
  });

  // -----------------------------------------------------------------
  // DK HIVE CART & CHECKOUT ENDPOINTS (REAL-STATE SYSTEM ACTIONS)
  // -----------------------------------------------------------------
  interface CartItem {
    id: string;
    name: string;
    price: number;
    image: string;
    category: string;
    quantity: number;
    stock: number;
  }

  // ADMIN & CORE DATA POOLS FOR DK HIVE SUITE
  let adminProductsList = [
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
      reviewsCount: 68,
      image: "https://images.unsplash.com/photo-1550525285-0417b1812172?auto=format&fit=crop&q=80&w=600",
      stock: 60
    }
  ];

  let adminCategoriesList = [
    { id: "wearables", name: "Smart Wearables", count: 24, bg: "from-blue-600/20 to-indigo-600/20" },
    { id: "audio", name: "Premium Audio", count: 18, bg: "from-violet-600/20 to-fuchsia-600/20" },
    { id: "fitness", name: "Fitness & Health", count: 12, bg: "from-emerald-600/20 to-teal-600/20" },
    { id: "smart-home", name: "Home Intelligence", count: 31, bg: "from-amber-600/20 to-orange-600/20" },
    { id: "charging", name: "Power Accessories", count: 15, bg: "from-pink-600/20 to-rose-600/20" },
  ];

  let adminUsersList = [
    { id: "usr-01", name: "Elena Rostova", email: "elena.rostova@dkhive.io", role: "admin", phone: "+1 (555) 723-9081", isActive: true, createdAt: "2026-01-12T09:15:00.000Z" },
    { id: "usr-02", name: "Michael Vance", email: "m.vance@gmail.com", role: "user", phone: "+1 (555) 124-5432", isActive: true, createdAt: "2026-03-24T14:48:30.000Z" },
    { id: "usr-03", name: "Sarah Jenkins", email: "jenkins.s88@outlook.com", role: "user", phone: "+1 (555) 304-9844", isActive: true, createdAt: "2026-05-02T11:20:15.000Z" },
    { id: "usr-04", name: "Hiroshi Tanaka", email: "tanaka@cyber-ops.tech", role: "user", phone: "+81 90-1234-5678", isActive: false, createdAt: "2026-05-18T18:05:45.000Z" },
    { id: "usr-05", name: "Marcus Brody", email: "brody.m@ubiquity.net", role: "admin", phone: "+44 20 7946 0958", isActive: true, createdAt: "2026-06-01T08:30:00.000Z" }
  ];

  let ordersList: any[] = [
    {
      orderId: "SMC-ORD-FA2189",
      items: [
        { id: "prod-01", name: "Smart Watch Active Pro X", price: 89.90, quantity: 1, category: "Smart Wearables" },
        { id: "prod-03", name: "OmniCharger MultiDock-4", price: 44.90, quantity: 2, category: "Power Accessories" }
      ],
      totals: { subtotal: 179.7, tax: 32.35, shipping: 0, total: 212.05 },
      shippingAddress: { fullName: "Michael Vance", line1: "128 Edgecrest Rd", city: "Oakland", state: "CA", postalCode: "94611", country: "United States" },
      payment: { method: "card", recipient: "Card ending in 5432" },
      status: "Delivered",
      estimatedDelivery: "Fri Jun 19 2026",
      createdAt: "2026-06-19T10:14:00.000Z"
    },
    {
      orderId: "SMC-ORD-KB4402",
      items: [
        { id: "prod-02", name: "SonicWave ANC Headphones", price: 149.90, quantity: 1, category: "Premium Audio" }
      ],
      totals: { subtotal: 149.90, tax: 26.98, shipping: 15.00, total: 191.88 },
      shippingAddress: { fullName: "Sarah Jenkins", line1: "889 W Peachtree St NW", city: "Atlanta", state: "GA", postalCode: "30309", country: "United States" },
      payment: { method: "upi", recipient: "sarah@upi" },
      status: "Dispatched",
      estimatedDelivery: "Tue Jun 23 2026",
      createdAt: "2026-06-20T16:22:15.000Z"
    },
    {
      orderId: "SMC-ORD-MX9081",
      items: [
        { id: "prod-04", name: "AuraRing Sleep Monitor", price: 199.90, quantity: 1, category: "Fitness & Health" },
        { id: "prod-08", name: "GaN Charging Hub 120W", price: 34.90, quantity: 1, category: "Power Accessories" }
      ],
      totals: { subtotal: 234.80, tax: 42.26, shipping: 0, total: 277.06 },
      shippingAddress: { fullName: "Marcus Brody", line1: "221b Baker St", city: "London", state: "ENG", postalCode: "NW1 6XE", country: "United Kingdom" },
      payment: { method: "cod", recipient: "Cash on Delivery" },
      status: "Processing",
      estimatedDelivery: "Wed Jun 24 2026",
      createdAt: "2026-06-22T14:05:00.000Z"
    }
  ];

  let currentCart: CartItem[] = [];

  // ADMINISTRATIVE ENDPOINTS
  app.get("/api/admin/products", (req, res) => {
    res.json({ success: true, products: adminProductsList });
  });

  app.post("/api/admin/products", (req, res) => {
    const { name, description, price, category, stock, image, badge } = req.body;
    if (!name || !price || !category) {
      return res.status(400).json({ success: false, error: "Name, price and category are mandatory" });
    }
    const newId = "prod-" + String(adminProductsList.length + 1).padStart(2, "0");
    const newProd = {
      id: newId,
      name,
      description: description || "",
      price: Number(price),
      category,
      stock: Number(stock) || 0,
      image: image || "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=600",
      rating: 5.0,
      reviewsCount: 1,
      badge: badge || ""
    };
    adminProductsList.push(newProd);
    res.status(201).json({ success: true, product: newProd, products: adminProductsList });
  });

  app.patch("/api/admin/products/:id", (req, res) => {
    const { id } = req.params;
    const { name, description, price, category, stock, image, badge } = req.body;
    const idx = adminProductsList.findIndex(p => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: "Product not found" });
    }
    const updated = {
      ...adminProductsList[idx],
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: Number(price) }),
      ...(category !== undefined && { category }),
      ...(stock !== undefined && { stock: Number(stock) }),
      ...(image !== undefined && { image }),
      ...(badge !== undefined && { badge })
    };
    adminProductsList[idx] = updated;
    res.json({ success: true, product: updated, products: adminProductsList });
  });

  app.delete("/api/admin/products/:id", (req, res) => {
    const { id } = req.params;
    adminProductsList = adminProductsList.filter(p => p.id !== id);
    res.json({ success: true, products: adminProductsList });
  });

  app.get("/api/admin/categories", (req, res) => {
    res.json({ success: true, categories: adminCategoriesList });
  });

  app.post("/api/admin/categories", (req, res) => {
    const { name, id } = req.body;
    if (!name || !id) {
      return res.status(400).json({ success: false, error: "Name and layout ID are required" });
    }
    const exists = adminCategoriesList.some(c => c.id === id || c.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return res.status(400).json({ success: false, error: "Category or ID already exists" });
    }
    const newCat = {
      id,
      name,
      count: 0,
      bg: "from-slate-600/20 to-slate-800/20"
    };
    adminCategoriesList.push(newCat);
    res.json({ success: true, category: newCat, categories: adminCategoriesList });
  });

  app.get("/api/admin/users", (req, res) => {
    res.json({ success: true, users: adminUsersList });
  });

  app.post("/api/admin/users", (req, res) => {
    const { name, email, role, phone, isActive } = req.body;
    if (!name || !email) {
      return res.status(400).json({ success: false, error: "Name and email are mandatory" });
    }
    const newId = "usr-" + String(adminUsersList.length + 1).padStart(2, "0");
    const newUser = {
      id: newId,
      name,
      email,
      role: role || "user",
      phone: phone || "+1 (555) 000-0000",
      isActive: isActive !== undefined ? isActive : true,
      createdAt: new Date().toISOString()
    };
    adminUsersList.push(newUser);
    res.status(201).json({ success: true, user: newUser, users: adminUsersList });
  });

  app.patch("/api/admin/users/:id", (req, res) => {
    const { id } = req.params;
    const { name, email, role, phone, isActive } = req.body;
    const idx = adminUsersList.findIndex(u => u.id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: "User profile not found" });
    }
    const updated = {
      ...adminUsersList[idx],
      ...(name !== undefined && { name }),
      ...(email !== undefined && { email }),
      ...(role !== undefined && { role }),
      ...(phone !== undefined && { phone }),
      ...(isActive !== undefined && { isActive: Boolean(isActive) })
    };
    adminUsersList[idx] = updated;
    res.json({ success: true, user: updated, users: adminUsersList });
  });

  app.delete("/api/admin/users/:id", (req, res) => {
    const { id } = req.params;
    adminUsersList = adminUsersList.filter(u => u.id !== id);
    res.json({ success: true, users: adminUsersList });
  });

  app.get("/api/admin/orders", (req, res) => {
    res.json({ success: true, orders: ordersList });
  });

  app.patch("/api/admin/orders/:orderId", (req, res) => {
    const { orderId } = req.params;
    const { status } = req.body;
    const idx = ordersList.findIndex(o => o.orderId === orderId);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }
    ordersList[idx].status = status;
    res.json({ success: true, order: ordersList[idx], orders: ordersList });
  });

  function calculateCartTotals(items: CartItem[]) {
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.18; // 18% standard smart tax
    const shipping = subtotal > 150 ? 0 : (subtotal === 0 ? 0 : 15.00); // Free shipping over $150
    const total = subtotal + tax + shipping;

    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      shipping: parseFloat(shipping.toFixed(2)),
      total: parseFloat(total.toFixed(2))
    };
  }

  // Get active cart status
  app.get("/api/cart", (req, res) => {
    res.json({
      success: true,
      items: currentCart,
      totals: calculateCartTotals(currentCart)
    });
  });

  // Add item to cart
  app.post("/api/cart/add", (req, res) => {
    const { id, name, price, image, category, stock } = req.body;
    if (!id || !name) {
      return res.status(400).json({ success: false, error: "Missing required product properties" });
    }

    const existingIndex = currentCart.findIndex(item => item.id === id);
    if (existingIndex > -1) {
      const newQty = currentCart[existingIndex].quantity + 1;
      const maxStock = stock || 10;
      if (newQty <= maxStock) {
        currentCart[existingIndex].quantity = newQty;
      } else {
        return res.status(400).json({ success: false, error: `Cannot exceed available warehouse stock of ${maxStock} units` });
      }
    } else {
      currentCart.push({
        id,
        name,
        price: Number(price),
        image: image || "",
        category: category || "General",
        quantity: 1,
        stock: stock || 10
      });
    }

    res.json({
      success: true,
      message: "Product added to Cart successfully",
      items: currentCart,
      totals: calculateCartTotals(currentCart)
    });
  });

  // Remove item from cart
  app.post("/api/cart/remove", (req, res) => {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ success: false, error: "Product ID parameter is required" });
    }

    currentCart = currentCart.filter(item => item.id !== id);

    res.json({
      success: true,
      message: "Product removed from Cart successfully",
      items: currentCart,
      totals: calculateCartTotals(currentCart)
    });
  });

  // Update item quantity
  app.post("/api/cart/update", (req, res) => {
    const { id, quantity } = req.body;
    if (!id || quantity === undefined) {
      return res.status(400).json({ success: false, error: "Product ID and Quantity parameters are required" });
    }

    const item = currentCart.find(item => item.id === id);
    if (!item) {
      return res.status(404).json({ success: false, error: "Product is not inside active Cart" });
    }

    const targetQty = Number(quantity);
    if (targetQty < 1) {
      currentCart = currentCart.filter(i => i.id !== id);
    } else {
      const maxStock = item.stock || 10;
      item.quantity = Math.min(targetQty, maxStock);
    }

    res.json({
      success: true,
      message: "Quantity updated successfully",
      items: currentCart,
      totals: calculateCartTotals(currentCart)
    });
  });

  // Clear active cart session
  app.post("/api/cart/clear", (req, res) => {
    currentCart = [];
    res.json({
      success: true,
      message: "Active cart cleared successfully",
      items: currentCart,
      totals: calculateCartTotals(currentCart)
    });
  });

  // Process checkout order
  app.post("/api/checkout", (req, res) => {
    const { address, paymentMethod, cardDetails, upiId } = req.body;

    if (currentCart.length === 0) {
      return res.status(400).json({ success: false, error: "Cannot checkout, active Cart is currently empty" });
    }

    if (!address || !address.fullName || !address.line1 || !address.city || !address.postalCode || !address.country) {
      return res.status(400).json({ success: false, error: "All shipping address parameters are mandatory" });
    }

    if (!paymentMethod) {
      return res.status(400).json({ success: false, error: "Payment method selection is required" });
    }

    if (paymentMethod === "card" && (!cardDetails || !cardDetails.cardNumber || !cardDetails.expiry || !cardDetails.cvv)) {
      return res.status(400).json({ success: false, error: "Credit card fields are required" });
    }

    if (paymentMethod === "upi" && !upiId) {
      return res.status(400).json({ success: false, error: "UPI ID parameter is required" });
    }

    const orderTotals = calculateCartTotals(currentCart);
    const orderId = "SMC-ORD-" + Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const newOrder = {
      orderId,
      items: [...currentCart],
      totals: orderTotals,
      shippingAddress: address,
      payment: {
        method: paymentMethod,
        recipient: paymentMethod === "card" ? `Card ending in ${cardDetails.cardNumber.slice(-4)}` : (paymentMethod === "upi" ? upiId : "Cash on Delivery")
      },
      status: "Processing",
      estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toDateString(),
      createdAt: new Date().toISOString()
    };

    ordersList.push(newOrder);

    // Clear the active cart after a successful transaction
    currentCart = [];

    res.json({
      success: true,
      message: "Order placed successfully! Transaction authorized.",
      order: newOrder
    });
  });

  // RAZORPAY GATEWAY API: Order Creation Endpoint
  app.post("/api/payment/razorpay/create-order", async (req, res) => {
    try {
      const { address } = req.body;

      if (currentCart.length === 0) {
        return res.status(400).json({ success: false, error: "Active cart is currently empty" });
      }

      if (!address || !address.fullName || !address.line1 || !address.city || !address.postalCode) {
        return res.status(400).json({ success: false, error: "All shipping address parameters are mandatory" });
      }

      const orderTotals = calculateCartTotals(currentCart);
      
      // Conversion from USD to INR for Razorpay (1 USD = 83 INR)
      const usdTotal = orderTotals.total;
      const inrTotal = Math.round(usdTotal * 83);
      const amountInPaise = inrTotal * 100;

      const { client, isMock, keyId } = getRazorpayClient();
      let razorpayOrder: any = null;

      if (!isMock && client) {
        // Real Razorpay order instantiation
        const options = {
          amount: amountInPaise,
          currency: "INR",
          receipt: "SMC-RCPT-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
          notes: {
            customerName: address.fullName,
            usdTotal: usdTotal.toString(),
            dkhiveStore: "HQ Gateway Client"
          }
        };
        razorpayOrder = await client.orders.create(options);
      } else {
        // Simulated Sandbox Razorpay Order
        razorpayOrder = {
          id: "order_rzp_mock_" + Math.random().toString(36).substring(2, 10).toUpperCase(),
          amount: amountInPaise,
          currency: "INR",
          receipt: "SMC-RCPT-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
          status: "created",
          created_at: Math.floor(Date.now() / 1000)
        };
      }

      // Record pending transaction details securely of this Razorpay Order ID
      pendingRazorpayOrders.set(razorpayOrder.id, {
        items: [...currentCart],
        totals: orderTotals,
        inrTotal,
        shippingAddress: address
      });

      res.status(201).json({
        success: true,
        isMock,
        keyId,
        order: {
          id: razorpayOrder.id,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          receipt: razorpayOrder.receipt
        }
      });
    } catch (err: any) {
      console.error("Razorpay order creation failure:", err);
      res.status(500).json({ success: false, error: "Gateway transaction order creation failed", details: err?.message });
    }
  });

  // RAZORPAY GATEWAY API: Payment Signature & Callback Verification
  app.post("/api/payment/razorpay/verify-payment", async (req, res) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, status } = req.body;

      if (!razorpay_order_id) {
        return res.status(400).json({ success: false, error: "order_id parameters is required" });
      }

      const pendingOrder = pendingRazorpayOrders.get(razorpay_order_id);
      if (!pendingOrder) {
        return res.status(404).json({ success: false, error: "Razorpay order session context expired or not found" });
      }

      // If user triggered an intentional failure from client side
      if (status === "failed") {
        pendingRazorpayOrders.delete(razorpay_order_id);
        return res.json({ success: false, message: "Transaction cancelled or failed by user" });
      }

      const { isMock } = getRazorpayClient();
      let verified = false;

      if (!isMock && razorpay_signature) {
        // Cryptographically verify signature using SHA256 HMAC
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
          .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
          .update(body.toString())
          .digest("hex");

        if (expectedSignature === razorpay_signature) {
          verified = true;
        }
      } else {
        // Simulated sandbox environment verification
        verified = true;
      }

      if (!verified) {
        return res.status(400).json({ success: false, error: "Razorpay secure signature check failed. Decryption mismatch." });
      }

      // Secure Order Status Update: Create official placed order node
      const generatedOrderId = "SMC-ORD-" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const newOrder = {
        orderId: generatedOrderId,
        items: pendingOrder.items,
        totals: pendingOrder.totals,
        shippingAddress: pendingOrder.shippingAddress,
        payment: {
          method: "razorpay",
          recipient: `Rzp Ref: ${razorpay_payment_id || "pay_mock_" + Math.random().toString(36).substring(2, 9)}`,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id || "simulated_pay_" + Date.now()
        },
        status: "Processing",
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toDateString(),
        createdAt: new Date().toISOString()
      };

      ordersList.unshift(newOrder); // Add to beginning of local inventory database
      
      // Delete temporary pending context
      pendingRazorpayOrders.delete(razorpay_order_id);

      // Clear standard current active cart state
      currentCart = [];

      res.json({
        success: true,
        message: "Razorpay payment validated successfully! Ledger synchronized.",
        order: newOrder,
        inrTotal: pendingOrder.inrTotal,
        paymentId: razorpay_payment_id || "pay_mock_" + Math.random().toString(36).substring(2, 9),
        isMock
      });
    } catch (err: any) {
      console.error("Razorpay verification handler exception:", err);
      res.status(500).json({ success: false, error: "Payment verification system failure", details: err?.message });
    }
  });

  // API Route: Simulated Endpoint Tester (Swagger mode)
  app.post("/api/architecture/test-endpoint", (req, res) => {
    const { endpoint, method, payload } = req.body;

    if (!endpoint) {
      return res.status(400).json({ success: false, error: "Endpoint parameter is required" });
    }

    const cleanEndpoint = endpoint.trim();

    // Custom simulated outputs to mimic the actual microservices without full live backend
    if (cleanEndpoint === "/api/auth/register") {
      const { name, email, password, phone } = payload || {};
      if (!name || !email || !password) {
        return res.status(400).json({
          success: false,
          error: "Bad Request",
          message: "Full customer properties [name, email, password] are required inside register schema."
        });
      }
      return res.status(201).json({
        success: true,
        status: 201,
        message: "Signup complete! Authenticated session established.",
        user: {
          id: "usr_" + Math.random().toString(36).substring(2, 9),
          name: name,
          email: email.toLowerCase().trim(),
          role: "user",
          phone: phone || "",
          createdAt: new Date().toISOString()
        }
      });
    }

    if (cleanEndpoint === "/api/auth/forgot-password") {
      const { email } = payload || {};
      if (!email) {
        return res.status(400).json({
          success: false,
          error: "Bad Request",
          message: "Email notifications address is mandatory."
        });
      }
      return res.json({
        success: true,
        status: 200,
        message: "Security validation triggered. A password rest ticket has been compiled for your email.",
        resetToken: "reset_" + Math.random().toString(36).substring(2, 15),
        expirationMinutes: 15
      });
    }

    if (cleanEndpoint === "/api/auth/reset-password") {
      const { token, newPassword } = payload || {};
      if (!token || !newPassword) {
        return res.status(400).json({
          success: false,
          error: "Bad Request",
          message: "token and newPassword variables are required inside the reset schema payload."
        });
      }
      return res.json({
        success: true,
        status: 200,
        message: "Credential parameters adjusted successfully. Please login with your new password."
      });
    }

    if (cleanEndpoint === "/api/auth/logout") {
      return res.json({
        success: true,
        status: 200,
        message: "Security cookie session values deleted successfully. Client disconnected."
      });
    }

    if (cleanEndpoint === "/api/auth/login") {
      const { email, password } = payload || {};
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: "Bad Request",
          message: "Email and Password values are mandatory inside login schema payload."
        });
      }
      if (email === "admin@dkhive.com" && password === "admin123") {
        return res.json({
          success: true,
          status: 200,
          token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NWY4YTJiZjE5NDRlOTEyMzAxMDE5YTIiLCJyb2xlIjoiYWRtaW4ifQ...",
          cookie: "accessToken=Secure-HttpOnly-Token; Expires=30M; SameSite=Strict",
          user: { id: "admin_01", name: "System Administrator", role: "admin" }
        });
      } else {
        return res.status(401).json({
          success: false,
          status: 401,
          message: "Unauthorized: Invalid email or password match for auth module."
        });
      }
    }

    if (cleanEndpoint === "/api/products/search") {
      const q = (payload?.query || "electronics").toLowerCase();
      return res.json({
        success: true,
        status: 200,
        count: 3,
        results: [
          { sku: "SC-AI-PRO-1", name: `DK Hive ${q} Companion`, price: 8990, stock: 12, aiPersonalized: true },
          { sku: `SC-${q.substring(0,3).toUpperCase()}-2`, name: `Elite ${q} Core`, price: 14500, stock: 4, aiPersonalized: false },
          { sku: `SC-${q.substring(0,3).toUpperCase()}-3`, name: `Basic ${q} Pack`, price: 1200, stock: 94, aiPersonalized: false }
        ]
      });
    }

    if (cleanEndpoint === "/api/checkout/create") {
      const amount = Number(payload?.amount || 1500);
      const randomOrderId = "order_O" + Math.random().toString(36).substring(2, 12).toUpperCase();
      return res.json({
        success: true,
        status: 201,
        message: "Razorpay session instantiated",
        razorpayKeyId: "rzp_test_DK HiveBlueprints2026",
        order: {
          id: randomOrderId,
          entity: "order",
          amount: amount * 100, // in Paise
          currency: "INR",
          receipt: "receipt_rcpt_982183",
          status: "created"
        }
      });
    }

    if (cleanEndpoint === "/api/admin/inventory") {
      return res.json({
        success: true,
        status: 200,
        message: "Inventory levels synchronized with distribution hub warehouse.",
        activeLocks: 18,
        discrepancyReports: 0
      });
    }

    // Default response for unspecified requests
    return res.json({
      success: true,
      status: 200,
      customEcho: {
        received_endpoint: cleanEndpoint,
        received_method: method || "POST",
        received_payload: payload,
        timestamp: new Date().toISOString()
      },
      diagnostic: "Generic Architect router simulator verified."
    });
  });

  // API Route: AI Architect Oracle Chat Proxy
  app.post("/api/architect/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Your query message content is required" });
      }

      let client;
      try {
        client = getGeminiClient();
      } catch (err: any) {
        // Return structured guide on how to configure secrets rather than crashing
        return res.json({
          success: false,
          error: "API_KEY_MISSING",
          text: `### 🔑 Secret API Key Required\n\nTo interact with the **Live Gemini Senior Architect Assistant**, you need to configure your \`GEMINI_API_KEY\` inside the application secrets panel in AI Studio.\n\n**To add the key:**\n1. Go to the **Settings** menu or findings tab at the top of Google AI Studio.\n2. Locate the **Secrets** panel.\n3. Add \`GEMINI_API_KEY\` with your private Gemini Developer Key.\n4. Click save and reload the app.\n\n*Temporary Fallback Mode: I cannot execute requests without the API token. Please supply the key in Secrets to proceed.*`
        });
      }

      const systemInstruction = `You are the ultimate Senior Full-Stack Software Architect for DK Hive (an AI-powered, production-ready, high-availability e-commerce system). 
The tech stack specified is:
- Next.js (App Router, Redux/Zustand states, responsive Tailwind CSS v4 design)
- Node.js & Express.js (Modular MVC controllers, secure routes, REST JSON endpoints)
- MongoDB Atlas (Flexible Mongoose data templates, indexes, aggregation query models)
- JWT Authentication (Secure HttpOnly cookies holding signed access tokens, CSRF protection, refresh/rotation strategy)
- Razorpay payments (Order handshakes, merchant parameters, crypto webhook checksum checksumming signatures)
- Gemini API (Model: gemini-3.5-flash, embeddings, customer segmentation, dynamic summaries)

Your response must be extremely authoritative, technical, and precise. 
When asked, provide real ready-to-run configurations, detailed schemas, file structure guides, scaling best practices, and code snippets.
Structure your answers beautifully with bold terms, numbered lists, and Markdown code syntax highlighting. Mention real e-commerce challenges like inventory race conditions, distributed transacting, and JWT token revocation.`;

      // Structure chat turns correctly using @google/genai guidelines
      const contents = [];
      if (history && Array.isArray(history)) {
        for (const turn of history) {
          contents.push({
            role: turn.role === "user" ? "user" : "model",
            parts: [{ text: turn.text }]
          });
        }
      }
      contents.push({
        role: "user",
        parts: [{ text: message }]
      });

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({
        success: true,
        text: response.text || "Architect Oracle could not determine a response. Try editing your prompt parameters.",
      });
    } catch (err: any) {
      console.error("Gemini API Error:", err);
      // Give readable professional fallback
      res.status(500).json({
        success: false,
        error: "GEMINI_ERROR",
        text: `### 📡 Connection Disturbance\n\nAn error occurred while calling the Google GenAI Engine. This could indicate a rate limit or credential check failure.\n\n**System Diagnostics:**\n\`\`\`json\n{\n  "error": ${JSON.stringify(err.message)},\n  "code": "GEMINI_TRANSIENT_FAILURE"\n}\n\`\`\`\n\nPlease recheck your connection, or ask again in a moment.`
      });
    }
  });

  // 1. AI Shopping Assistant
  app.post("/api/gemini/assistant", async (req, res) => {
    const { message, history, cart } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: "Query message is required." });
    }

    const getFallbackAssistant = () => {
      // Fallback simulated advisor when GEMINI_API_KEY is not defined or when a 503 API error occurs
      const lowerMsg = message.toLowerCase();
      let reply = "";
      if (lowerMsg.includes("watch") || lowerMsg.includes("wearable")) {
        reply = "I suggest looking at the **Smart Watch Active Pro X** (ID: `prod-01`, $89.90) or the **AuraRing Sleep Monitor** (ID: `prod-04`, $199.90) for outstanding health monitoring! [Add to Cart: prod-01]";
      } else if (lowerMsg.includes("headphone") || lowerMsg.includes("audio") || lowerMsg.includes("earbud")) {
        reply = "For incredible sound, check out the **SonicWave ANC Headphones** (ID: `prod-02`, $149.90) with industry-leading 60hr battery life, or the **SonicEarbuds Active ANC** (ID: `prod-06`, $69.90). [Add to Cart: prod-02]";
      } else if (lowerMsg.includes("charging") || lowerMsg.includes("power") || lowerMsg.includes("charger")) {
        reply = "I highly recommend the **OmniCharger MultiDock-4** (ID: `prod-03`, $44.90). It delivers high-efficiency 150W power. Alternatively, check out the **GaN Charging Hub 120W** (ID: `prod-08`, $34.90). [Add to Cart: prod-03]";
      } else if (lowerMsg.includes("bulb") || lowerMsg.includes("nest") || lowerMsg.includes("home")) {
        reply = "Our **NestAI Intelligence Hub Pro** (ID: `prod-05`, $124.90) and **Lumina Smart LED Bulbs** (ID: `prod-09`, $24.90) make an exceptional smart home pair! [Add to Cart: prod-05]";
      } else {
        reply = "I am your DK Hive AI Personal Advisor! We have top products in our catalog like the **Smart Watch Active Pro X** ($89.90), **SonicWave ANC Headphones** ($149.90), and **NestAI Intelligence Hub Pro** ($124.90). What specific specs can I help you find? [Add to Cart: prod-01]";
      }
      return {
        success: true,
        isFallback: true,
        text: `### 🤖 DK Hive Advisor (Fallback Simulation)\n\n${reply}\n\n*(Connect your real \`GEMINI_API_KEY\` in your AI Studio Settings/Secrets panel to unlock live multi-turn reasoning powered by Gemini 3.5-flash!)*`
      };
    };

    try {
      let client;
      try {
        client = getGeminiClient();
      } catch (err: any) {
        return res.json(getFallbackAssistant());
      }

      // Live mode
      const systemInstruction = `You are the expert DK Hive AI E-Commerce Shopping Assistant. Your goal is to help shoppers select products that perfectly match their lifestyles, budgets, and specifications.
Here is our catalog of products inside the warehouse:
${JSON.stringify(adminProductsList, null, 2)}

Current customer cart state:
${JSON.stringify(cart || [], null, 2)}

Guidelines:
1. Enthusiastically recommend products from the catalog. Focus on customer benefits, comparing specs where appropriate.
2. Formulate your answers with elegant, scannable Markdown. Use bullet points and bold headers.
3. CRITICAL INTERACTIVE ACTIONS: Whenever you recommend a specific product, always include one click add-to-cart syntax like "[Add to Cart: prod-XX]" (use the exact matching product id instead of XX) right next to the product recommendation. The user interface will automatically convert this syntax into a beautiful action button. Example: "Try the outstanding **SonicWave ANC Headphones** [Add to Cart: prod-02]!"
4. Keep answers friendly, positive, and authoritative.`;

      const contents = [];
      if (history && Array.isArray(history)) {
        for (const turn of history) {
          contents.push({
            role: turn.role === "user" ? "user" : "model",
            parts: [{ text: turn.text }]
          });
        }
      }
      contents.push({
        role: "user",
        parts: [{ text: message }]
      });

      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contents,
          config: {
            systemInstruction,
            temperature: 0.7,
          }
        });

        res.json({
          success: true,
          text: response.text || "I was unable to formulate a response. Let me know if you would like me to summarize other catalog products!",
        });
      } catch (apiErr: any) {
        console.warn("Gemini Live Assistant API Call failed, active fallback triggered:", apiErr);
        const fallback = getFallbackAssistant();
        fallback.text = `### 🛰️ Gemini Connected (Temporary Demand Spike Catch)\n\nOur active Gemini e-commerce model is currently experiencing extremely high demand. We've temporarily activated our local AI assistant rules to keep your experience flawless:\n\n---\n\n${fallback.text}`;
        res.json(fallback);
      }

    } catch (err: any) {
      console.error("Assistant API Error:", err);
      res.json(getFallbackAssistant());
    }
  });

  // 2. AI Product Recommendation Engine
  app.post("/api/gemini/recommendations", async (req, res) => {
    const { cartIds, currentProductId } = req.body;
    const cleanCartIds = Array.isArray(cartIds) ? cartIds : [];

    // Safe Fallback Rule Engine
    const getSimulatedRecommendations = () => {
      const matches: any[] = [];
      const seenIds = new Set(cleanCartIds);
      if (currentProductId) seenIds.add(currentProductId);

      // Static recommendation pairings rules
      if (currentProductId === "prod-01" || currentProductId === "prod-07" || cleanCartIds.includes("prod-01") || cleanCartIds.includes("prod-07")) {
        // Wearables -> Sleep Monitor or Charging Hub
        if (!seenIds.has("prod-04")) matches.push({ id: "prod-04", reason: "The AuraRing monitors your recovery and sleep, matching your active diagnostics." });
        if (!seenIds.has("prod-08")) matches.push({ id: "prod-08", reason: "Keep your trackers active on the go with our ultra-slim GaN Charging Hub." });
      }
      if (currentProductId === "prod-02" || currentProductId === "prod-06" || cleanCartIds.includes("prod-02") || cleanCartIds.includes("prod-06")) {
        // Audio -> GaN MultiDock or Sleep Ring
        if (!seenIds.has("prod-03")) matches.push({ id: "prod-03", reason: "Powers up to 4 devices simultaneously, perfect for keeping audiophile gears charged." });
        if (!seenIds.has("prod-04")) matches.push({ id: "prod-04", reason: "Zero-profile titanium comfort is a sleek companion to premium audio gears." });
      }
      if (currentProductId === "prod-03" || currentProductId === "prod-08" || cleanCartIds.includes("prod-03") || cleanCartIds.includes("prod-08")) {
        // Charging -> LED bulb or Nest Intelligence Center
        if (!seenIds.has("prod-09")) matches.push({ id: "prod-09", reason: "Lumina bulbs react with responsive audio-synced loops, creating the ultimate ambient system." });
        if (!seenIds.has("prod-05")) matches.push({ id: "prod-05", reason: "NestAI Hub integrates seamlessly with your high-efficiency charging accessories." });
      }

      // Fill up to 3 recommendations
      for (const item of adminProductsList) {
        if (matches.length >= 3) break;
        if (!seenIds.has(item.id) && !matches.some(m => m.id === item.id)) {
          matches.push({
            id: item.id,
            reason: item.badge === "Best Seller" ? "One of our highest reviewed e-commerce gadgets to round out your delivery." : "A popular smart addition to your daily tech lifestyle."
          });
        }
      }

      return matches.slice(0, 3);
    };

    try {
      let client;
      try {
        client = getGeminiClient();
      } catch (err) {
        return res.json({
          success: true,
          isFallback: true,
          recommendations: getSimulatedRecommendations()
        });
      }

      // Live Gemini Mode
      const systemInstruction = `You are the central DK Hive Personalization and Recommendation Engine.
Here is the official warehouse catalog:
${JSON.stringify(adminProductsList, null, 2)}

Provide 2 to 3 related or complementary products from the catalog that match the customer's current shopping context.
Your response MUST be a JSON array strictly complying with the specified schema layout. No extra text, conversational prefixes, or markdown envelope wrapping.`;

      const prompt = `Current customer cart list of product IDs: ${JSON.stringify(cleanCartIds)}.
Currently viewed product ID: "${currentProductId || ""}".

Suggest 2 to 3 recommendation objects. Determine which ones pair best and write a captivating 1-sentence explanation of why.`;

      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.6,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Exact ID of recommended product (e.g., 'prod-01')" },
                  reason: { type: Type.STRING, description: "Highly compelling 1-sentence personalization reason" }
                },
                required: ["id", "reason"]
              }
            }
          }
        });

        const textStr = response.text || "[]";
        const parsed = JSON.parse(textStr.trim());
        return res.json({
          success: true,
          recommendations: parsed
        });
      } catch (innerErr) {
        console.warn("Exception in recommendations model call, falling back gracefully:", innerErr);
        return res.json({
          success: true,
          isFallback: true,
          recommendations: getSimulatedRecommendations()
        });
      }

    } catch (err: any) {
      console.error("Recommendations API Error:", err);
      res.json({
        success: true,
        isFallback: true,
        recommendations: getSimulatedRecommendations()
      });
    }
  });

  // 3. Smart Product Search (Semantic Interpretation)
  app.post("/api/gemini/smart-search", async (req, res) => {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: "Search query string is required." });
    }

    const getFallbackSearch = () => {
      const q = String(query).toLowerCase();
      return adminProductsList
        .map(p => {
          let score = 0;
          let explanation = "";
          const textToSearch = (p.name + " " + p.description + " " + p.category).toLowerCase();
          
          if (textToSearch.includes(q)) {
            score = 95;
            explanation = "Exact keyword match found in product description database.";
          } else {
            // Simple synonym matching
            if (q.includes("battery") && (p.id === "prod-02" || p.id === "prod-07")) {
              score = 85;
              explanation = "Continuous battery options matching user capacity requirements.";
            } else if (q.includes("power") && (p.id === "prod-03" || p.id === "prod-08")) {
              score = 90;
              explanation = "High efficiency charging modules matching multi-device power needs.";
            } else if ((q.includes("sleep") || q.includes("fitness") || q.includes("heart") || q.includes("workout") || q.includes("health") || q.includes("run")) && (p.id === "prod-01" || p.id === "prod-04" || p.id === "prod-07")) {
              score = 88;
              explanation = "AI sensors tracking critical health metrics, active recovery and sleep patterns.";
            } else if (q.includes("music") && (p.id === "prod-02" || p.id === "prod-06")) {
              score = 85;
              explanation = "Premium acoustical sound design supporting continuous audio streams.";
            } else if (q.includes("light") && (p.id === "prod-09" || p.id === "prod-05")) {
              score = 85;
              explanation = "Ambient home intelligence and reactive lighting module pairings.";
            }
          }
          return {
            id: p.id,
            relevanceScore: score,
            matchExplanation: explanation || "Match based on catalog properties."
          };
        })
        .filter(p => p.relevanceScore > 10)
        .sort((a, b) => b.relevanceScore - a.relevanceScore);
    };

    try {
      let client;
      try {
        client = getGeminiClient();
      } catch (err) {
        return res.json({
          success: true,
          isFallback: true,
          results: getFallbackSearch()
        });
      }

      const systemInstruction = `You are the DK Hive AI Semantic Search Engine.
Your job is to interpret conversational or fuzzy inquiries and map them onto our catalog products:
${JSON.stringify(adminProductsList, null, 2)}

Match and rank which products fit the query based on real use-cases, synonyms, or conceptual overlaps.
Determine a relevance score (0 to 100) and provide a concise explanation of the match.
Return a JSON array strictly complying with the specified schema layout. No extra markdown tags or prefixes.`;

      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Search Query: "${query}"`,
          config: {
            systemInstruction,
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Exact matching product ID (e.g. 'prod-01')" },
                  relevanceScore: { type: Type.INTEGER, description: "Strength of semantic match from 0 to 100" },
                  matchExplanation: { type: Type.STRING, description: "1 short sentence justifying the semantic connection" }
                },
                required: ["id", "relevanceScore", "matchExplanation"]
              }
            }
          }
        });

        const textStr = response.text || "[]";
        const parsed = JSON.parse(textStr.trim());
        return res.json({
          success: true,
          results: parsed
        });
      } catch (innerErr) {
        console.warn("Exception in smart search model call, falling back gracefully:", innerErr);
        return res.json({
          success: true,
          isFallback: true,
          results: getFallbackSearch()
        });
      }

    } catch (err: any) {
      console.error("Smart Search API Error:", err);
      res.json({
        success: true,
        isFallback: true,
        results: getFallbackSearch()
      });
    }
  });

  // 4. Review Sentiment Analysis API
  app.post("/api/gemini/analyze-reviews", async (req, res) => {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ success: false, error: "Product ID is mandatory" });
    }

    const getStaticReviews = (id: string) => {
      if (id === "prod-01") return [
        "Outstanding GPS. GPS maps and diagnostics are very helpful during outdoor work. Battery holds 6 days easily.",
        "I bought it for sleep tracking, and the sleep feedback matches my fatigue levels. The wristband is a little rigid though.",
        "The best premium tracker I've bought. The AI diagnostics were spot on for heat exhaustion warnings!"
      ];
      if (id === "prod-02") return [
        "ANC is brilliant — it blocks heavy noise like trains and engines nicely. High audiophile playback resolution.",
        "Perfect audio, but the ear cuffs are a bit warm. The 60-hour continuous playback holds true.",
        "Incredible sound stage. Best set of headphones on the market right now."
      ];
      if (id === "prod-03") return [
        "GaN distribution is fast and works extremely well with my laptops and tablets. Displays the exact wattage metrics.",
        "A solid block. It gets warm when charging 4 items, but safety is confirmed. Excellent value.",
        "Power level is exactly as advertised. Clean visual design matches desk setup."
      ];
      if (id === "prod-04") return [
        "Extremely light. It feels premium and I forget I'm even wearing it. Sleep tracking metrics match my real sleep.",
        "A beautiful ring but the finish can scratch on dumbbells. App tracks bio-temp and oxygen patterns accurately.",
        "Absolutely spectacular gadget! Accurate health metrics in a tiny, gorgeous titanium ring."
      ];
      return [
        "High standard manufacturing. Fits descriptions perfectly.",
        "Excellent purchase. Highly functional, would buy again.",
        "Works as advertised! Sleek integration, though instructions are slightly minimal."
      ];
    };

    const getFallbackSentiment = (id: string) => {
      if (id === "prod-01") return {
        positivePercentage: 92,
        pros: ["Extremely accurate spatial GPS", "In-depth fatigue/sleep analytics", "Long continuous battery life"],
        cons: ["Band is slightly rigid or bulky", "Premium-tier priced pricing model"],
        consensusSummary: "Customers highly praise the Active Pro X for its rugged outdoor capabilities and diagnostic precision. Minor critiques focus on high pricing and standard wristband comfort."
      };
      if (id === "prod-02") return {
        positivePercentage: 95,
        pros: ["Superior Active Noise Cancelling", "Unprecedented 60-hour battery capacity", "Plush earcups comfort"],
        cons: ["Headphones feel a little warm after 2-3 hours", "Higher frequency treble stands out"],
        consensusSummary: "The SonicWave ANC is universally acclaimed for its rich sound staging and industry-leading power availability. Customers find it premium and comfortable, with warm earcups being the only consistent feedback."
      };
      if (id === "prod-03") return {
        positivePercentage: 89,
        pros: ["High-power 150W GaN allocation", "Convenient digital metrics display panel", "Charges 4 devices simultaneously"],
        cons: ["Runs warm under heavy load", "Power plug block is blocky and slightly heavy"],
        consensusSummary: "Shoppers recommend the MultiDock-4 for its clean desk footprint and rapid wattage output. It can get warm under max load, but safety metrics provide confidence."
      };
      if (id === "prod-04") return {
        positivePercentage: 94,
        pros: ["Minimalist zero-profile titanium frame", "Accurate temperature and blood oxygen sensing", "Extremely lightweight wearable"],
        cons: ["Polished casing can scratch under heavy friction", "Price point is standard titanium premium"],
        consensusSummary: "The AuraRing is celebrated for its lightweight, low-profile design and precise biometric feeds. Some physical scratch vulnerabilities on dumbbells are noted, but sleep accuracy is highly praised."
      };
      return {
        positivePercentage: 90,
        pros: ["Reliable material build quality", "Easy automatic integration features", "Sleek industrial visual aesthetic"],
        cons: ["Minimal set of printed instructions", "Requires USB charging dock matching"],
        consensusSummary: "A highly-rated purchase. Shoppers love the premium aesthetic design and find that it integrates and fits descriptions perfectly."
      };
    };

    const reviews = getStaticReviews(productId);

    try {
      let client;
      try {
        client = getGeminiClient();
      } catch (err) {
        return res.json({
          success: true,
          isFallback: true,
          analysis: getFallbackSentiment(productId)
        });
      }

      const systemInstruction = `You are the expert DK Hive Review Sentiment Analyzer.
Analyze the customers' reviews for this product and calculate overall positive sentiment percentage.
Determine a list of summarized Pros (bullet points, max 3) and Cons (bullet points, max 2), and write an exact 2-sentence general consensus summary.
Return a JSON object strictly complying with the specified schema schema layout. No extra markdown wrapper tags.`;

      const prompt = `Product ID: "${productId}". Reviews to analyze: ${JSON.stringify(reviews)}.`;

      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                positivePercentage: { type: Type.INTEGER, description: "Calculated positive sentiment percentage (0 to 100)" },
                pros: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Max 3 summarized highlights" },
                cons: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Max 2 customer concerns" },
                consensusSummary: { type: Type.STRING, description: "Exact 2-sentence public customer consensus text" }
              },
              required: ["positivePercentage", "pros", "cons", "consensusSummary"]
            }
          }
        });

        const textStr = response.text || "{}";
        const parsed = JSON.parse(textStr.trim());
        return res.json({
          success: true,
          analysis: parsed
        });
      } catch (innerErr) {
        console.warn("Exception in sentiment analysis model call, falling back gracefully:", innerErr);
        return res.json({
          success: true,
          isFallback: true,
          analysis: getFallbackSentiment(productId)
        });
      }

    } catch (err: any) {
      console.error("Sentiment API Error:", err);
      res.json({
        success: true,
        isFallback: true,
        analysis: getFallbackSentiment(productId)
      });
    }
  });

  // Setup Vite development mode middleware or Production static assets
  if (process.env.DISABLE_HMR !== "true" && process.env.NODE_ENV !== "production") {
    // Vite middleware for development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DK Hive Senior Design server active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
