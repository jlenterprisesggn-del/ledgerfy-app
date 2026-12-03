export interface HsnSacEntry {
  hsn: string;
  name: string;
  category: string;
  type: "Goods" | "Services";
  gst: 0 | 5 | 12 | 18 | 28;
  note?: string;
}

/**
 * Comprehensive Indian CBIC GST HSN (Goods) & SAC (Services) Directory
 * Covers all major Indian retail, wholesale, manufacturing, B2B & service sectors.
 */
export const HSN_SAC_CATALOG: HsnSacEntry[] = [
  // ==================== FOOD, GROCERY, KIRANA & AGRICULTURE (CH 01–24) ====================
  { hsn: "0401", name: "Fresh Milk & Cream (Unpasteurized / Loose)", category: "Food & Grocery", type: "Goods", gst: 0 },
  { hsn: "0402", name: "Skimmed Milk Powder, Condensed Milk", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0405", name: "Butter, Ghee & Dairy Spreads", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "0406", name: "Cheese & Paneer (Pre-packaged & Labelled)", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "0409", name: "Natural Honey (Branded / Packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0701", name: "Fresh Vegetables (Potatoes, Onions, Tomatoes)", category: "Food & Grocery", type: "Goods", gst: 0 },
  { hsn: "0713", name: "Dried Pulses, Dal, Chana, Rajma (Pre-packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0801", name: "Cashew Nuts, Almonds, Dry Fruits", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0901", name: "Coffee Beans & Roasted Coffee", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0902", name: "Tea, Green Tea & Tea Bags (Packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0904", name: "Black Pepper, Red Chilli & Whole Spices", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "0910", name: "Turmeric, Ginger, Curry Powder & Garam Masala", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1001", name: "Wheat & Meslin (Pre-packaged & Labelled)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1006", name: "Basmati & Non-Basmati Rice (Pre-packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1101", name: "Wheat Flour / Atta / Maida (Pre-packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1102", name: "Besan, Corn Flour & Rice Flour (Pre-packaged)", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1507", name: "Edible Soybean, Sunflower, Mustard & Groundnut Oil", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1701", name: "Refined Sugar, Jaggery & Sugar Sachets", category: "Food & Grocery", type: "Goods", gst: 5 },
  { hsn: "1704", name: "Sugar Confectionery, Candies & Sweets", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "1806", name: "Chocolates, Cocoa Powder & Malt Drinks", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "1902", name: "Instant Noodles, Pasta, Vermicelli & Macaroni", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "1905", name: "Biscuits, Cookies, Cakes, Rusks & Bread", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "2009", name: "Fruit Juices & Vegetable Juices (Packaged)", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "2101", name: "Instant Coffee Mix & Chicory Extracts", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "2103", name: "Tomato Ketchup, Sauces & Pickles", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "2105", name: "Ice Cream & Frozen Desserts", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "2106", name: "Namkeen, Bhujia, Mixture & Ready-to-Eat Snacks", category: "Food & Grocery", type: "Goods", gst: 12 },
  { hsn: "2201", name: "Packaged Drinking Water & Mineral Water", category: "Food & Grocery", type: "Goods", gst: 18 },
  { hsn: "2202", name: "Aerated Soft Drinks & Energy Drinks", category: "Food & Grocery", type: "Goods", gst: 28, note: "+ Compensation Cess" },
  { hsn: "2501", name: "Common Salt & Iodised Salt", category: "Food & Grocery", type: "Goods", gst: 0 },

  // ==================== STATIONERY, OFFICE SUPPLIES & PAPER (CH 48–49, 96) ====================
  { hsn: "4802", name: "A4 Copier Paper, Bond Paper & Uncoated Printing Paper", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "4809", name: "Carbon Paper & Thermal Billing Paper Rolls", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "4817", name: "Envelopes, Letter Pads & Correspondence Cards", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "4818", name: "Toilet Tissue Rolls, Paper Napkins, Facial Tissues", category: "Housekeeping", type: "Goods", gst: 18 },
  { hsn: "4819", name: "Corrugated Cardboard Dispatch Boxes & Cartons", category: "Packing Material", type: "Goods", gst: 18 },
  { hsn: "4820", name: "Notebooks, Registers, Diaries, Box Files & Folders", category: "Stationery", type: "Goods", gst: 12 },
  { hsn: "4821", name: "Paper Labels, Barcode Stickers & Adhesive Tags", category: "Packing Material", type: "Goods", gst: 18 },
  { hsn: "4823", name: "Paper Coffee Cups, Disposable Plates & Straws", category: "Pantry & Disposables", type: "Goods", gst: 18 },
  { hsn: "4901", name: "Printed Books, Textbooks & Brochures", category: "Stationery", type: "Goods", gst: 0 },
  { hsn: "4902", name: "Newspapers, Journals & Periodicals", category: "Stationery", type: "Goods", gst: 0 },
  { hsn: "4911", name: "Printed Posters, Calendars, Catalogues & Flyers", category: "Stationery", type: "Goods", gst: 12 },
  { hsn: "8305", name: "Stapler Pins, Paper Clips, Binder Clips & File Fittings", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "8472", name: "Staplers, Punching Machines, Paper Shredders", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "9608", name: "Ballpoint Pens, Gel Pens, Whiteboard Markers & Highlighters", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "9609", name: "Wooden Pencils, Crayons, Chalks & Pastels", category: "Stationery", type: "Goods", gst: 0 },
  { hsn: "9610", name: "Whiteboards, Notice Boards & Slates", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "9611", name: "Rubber Stamps, Self-Inking Stamps & Date Stamps", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "9612", name: "Printer Ribbons & Stamp Ink Pads", category: "Stationery", type: "Goods", gst: 18 },

  // ==================== HOUSEKEEPING, CLEANING, CHEMICALS & COSMETICS (CH 28–38) ====================
  { hsn: "3004", name: "Allopathic Medicines, Tablets, Capsules & Syrups", category: "Healthcare & Pharma", type: "Goods", gst: 12 },
  { hsn: "3005", name: "Bandages, Cotton Wool, First-Aid Dressings & Gauze", category: "Healthcare & Pharma", type: "Goods", gst: 12 },
  { hsn: "3006", name: "First-Aid Boxes & Surgical Kits", category: "Healthcare & Pharma", type: "Goods", gst: 12 },
  { hsn: "3208", name: "Paints, Enamels, Varnishes & Primer (Solvent Based)", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "3209", name: "Acrylic Wall Emulsion & Water-Based Paints", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "3214", name: "Wall Putty, Silicone Sealants & Tile Adhesives", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "3215", name: "Printing Ink, Writing Ink & Printer Refill Ink", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "3303", name: "Perfumes, Deodorants & Room Fresheners", category: "Personal Care", type: "Goods", gst: 18 },
  { hsn: "3304", name: "Skin Care Creams, Lotions, Sunscreen & Cosmetics", category: "Personal Care", type: "Goods", gst: 18 },
  { hsn: "3305", name: "Shampoos, Hair Oils & Hair Conditioners", category: "Personal Care", type: "Goods", gst: 18 },
  { hsn: "3306", name: "Toothpaste, Toothpowder & Mouthwash", category: "Personal Care", type: "Goods", gst: 18 },
  { hsn: "3307", name: "Shaving Foam, Room Air Freshener Sprays & Agarbatti", category: "Personal Care", type: "Goods", gst: 18 },
  { hsn: "3401", name: "Bathing Soap, Liquid Handwash & Soap Dispensers", category: "Housekeeping", type: "Goods", gst: 18 },
  { hsn: "3402", name: "Dishwash Liquid, Glass Cleaner, Laundry Detergents", category: "Housekeeping", type: "Goods", gst: 18 },
  { hsn: "3506", name: "Adhesives, Fevicol, Glue Sticks & Industrial Glues", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "3808", name: "Floor Disinfectant, Phenyl, Hand Sanitizers & Insecticides", category: "Housekeeping", type: "Goods", gst: 18 },
  { hsn: "9603", name: "Brooms, Floor Mops, Toilet Brushes & Wipers", category: "Housekeeping", type: "Goods", gst: 5 },

  // ==================== PLASTICS, PACKING & RUBBER (CH 39–40) ====================
  { hsn: "3917", name: "PVC Pipes, CPVC Pipes, Hoses & Fittings", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "3919", name: "BOPP Self-Adhesive Packing Tape & Masking Tape", category: "Packing Material", type: "Goods", gst: 18 },
  { hsn: "3920", name: "Bubble Wrap, Stretch Cling Film & Polythene Sheets", category: "Packing Material", type: "Goods", gst: 18 },
  { hsn: "3923", name: "Garbage Bags, Courier Polybags, Plastic Bottles & Crates", category: "Packing Material", type: "Goods", gst: 18 },
  { hsn: "3924", name: "Plastic Dustbins, Buckets, Mugs & Kitchenware", category: "Housekeeping", type: "Goods", gst: 18 },
  { hsn: "3926", name: "Office Plastic Trays, ID Card Holders & Safety Helmets", category: "Stationery", type: "Goods", gst: 18 },
  { hsn: "4011", name: "New Pneumatic Rubber Tyres (Car, Bike, Commercial)", category: "Automotive", type: "Goods", gst: 28 },
  { hsn: "4015", name: "Rubber Hand Gloves & Surgical / Cleaning Gloves", category: "Housekeeping", type: "Goods", gst: 12 },

  // ==================== TEXTILES, APPAREL, LEATHER & FOOTWEAR (CH 42, 50–64) ====================
  { hsn: "4202", name: "Laptop Bags, Backpacks, Suitcases, Wallets & Handbags", category: "Corporate Gifts", type: "Goods", gst: 18 },
  { hsn: "5208", name: "Woven Cotton Fabrics (Grey / Dyed / Printed)", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "5407", name: "Synthetic / Polyester Fabrics & Sarees", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "6105", name: "Men's Knitted Shirts & Polo T-Shirts (Below ₹1,000)", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "6109", name: "Cotton T-Shirts, Vests & Uniforms (Below ₹1,000)", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "6203", name: "Men's Trousers, Jeans, Suits & Blazers (Above ₹1,000)", category: "Apparel & Textiles", type: "Goods", gst: 12 },
  { hsn: "6204", name: "Women's Kurtis, Dresses & Trousers (Below ₹1,000)", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "6205", name: "Men's Formal Woven Shirts (Above ₹1,000)", category: "Apparel & Textiles", type: "Goods", gst: 12 },
  { hsn: "6302", name: "Bed Sheets, Pillow Covers, Towels & Table Linen", category: "Apparel & Textiles", type: "Goods", gst: 5 },
  { hsn: "6307", name: "Microfiber Cleaning Cloths, Floor Dusters & Face Masks", category: "Housekeeping", type: "Goods", gst: 5 },
  { hsn: "6402", name: "Rubber / Sports Footwear & Casual Shoes", category: "Footwear", type: "Goods", gst: 12 },
  { hsn: "6403", name: "Leather Formal Shoes & Safety Boots", category: "Footwear", type: "Goods", gst: 12 },

  // ==================== CONSTRUCTION, CEMENT, HARDWARE, STEEL & GLASS (CH 25, 68–83) ====================
  { hsn: "2517", name: "Crushed Stone, Gravel, Grit & Aggregates", category: "Hardware & Construction", type: "Goods", gst: 5 },
  { hsn: "2523", name: "Portland Cement, OPC, PPC & White Cement", category: "Hardware & Construction", type: "Goods", gst: 28 },
  { hsn: "6802", name: "Marble, Granite & Polished Building Stones", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "6907", name: "Ceramic Floor Tiles, Vitrified Tiles & Wall Tiles", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "6910", name: "Ceramic Wash Basins, Commode & Sanitaryware", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "7005", name: "Float Glass, Toughened Glass & Mirrors", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "7113", name: "Gold, Silver & Diamond Jewellery", category: "Jewellery", type: "Goods", gst: 5, note: "Standard Jewellery GST is 3%" },
  { hsn: "7214", name: "TMT Steel Bars, Iron Rods & Structural Angles", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "7306", name: "MS Steel Pipes, GI Pipes & Hollow Tubes", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "7318", name: "Screws, Bolts, Nuts, Washers & Industrial Fasteners", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "7323", name: "Stainless Steel Utensils, Tiffins & Kitchen Containers", category: "Kitchenware", type: "Goods", gst: 12 },
  { hsn: "7604", name: "Aluminium Extrusions, Sections & Door Frames", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "8205", name: "Hand Tools (Spanners, Pliers, Screwdrivers, Hammers)", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "8301", name: "Padlocks, Door Locks, Mortise Handles & Hinges", category: "Hardware & Construction", type: "Goods", gst: 18 },

  // ==================== ELECTRONICS, COMPUTERS, IT, ELECTRICALS & APPLIANCES (CH 84–85) ====================
  { hsn: "8414", name: "Ceiling Fans, Exhaust Fans, Air Coolers & Compressors", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8415", name: "Split & Window Air Conditioners (AC)", category: "Electricals & Appliances", type: "Goods", gst: 28 },
  { hsn: "8418", name: "Refrigerators, Deep Freezers & Water Coolers", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8421", name: "RO Water Purifiers & Air Filters", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8443", name: "Printers, Scanners, Photocopiers & Toner Cartridges", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8450", name: "Washing Machines (Automatic & Semi-Automatic)", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8470", name: "Calculators, POS Billing Machines & Cash Registers", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8471", name: "Laptops, Desktops, Tablets, Keyboards, Mouse & SSDs", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8473", name: "Computer Parts, RAM, Motherboards & Accessories", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8481", name: "Bathroom Taps, Cocks, Mixers & Plumbing Valves", category: "Hardware & Construction", type: "Goods", gst: 18 },
  { hsn: "8504", name: "UPS, Inverters, Power Adapters, Chargers & Stabilizers", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8507", name: "Lithium-Ion Batteries, Inverter Batteries & Power Banks", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8509", name: "Mixer Grinders, Juicers & Vacuum Cleaners", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8516", name: "Electric Kettles, Geysers, Room Heaters & Irons", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8517", name: "Smartphones, Mobile Phones, Wi-Fi Routers & Modems", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8518", name: "Speakers, Headphones, Earbuds & Microphones", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8523", name: "USB Pen Drives, Memory Cards & Software Media", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8525", name: "CCTV Security Cameras, Webcams & Video Recorders", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8528", name: "Computer Monitors, Projectors & LED TVs (up to 32 inch)", category: "Computer & IT", type: "Goods", gst: 18 },
  { hsn: "8536", name: "Electrical Switches, Sockets, MCBs & Extension Boards", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8539", name: "LED Bulbs, Tube Lights, Panel Lights & Fixtures", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "8541", name: "Solar Panels, Photovoltaic Cells & LED Chips", category: "Electricals & Appliances", type: "Goods", gst: 12 },
  { hsn: "8544", name: "Electrical Copper Wires, LAN Cables, HDMI & USB Cables", category: "Electricals & Appliances", type: "Goods", gst: 18 },

  // ==================== AUTOMOTIVE, FURNITURE, MEDICAL & GIFTS (CH 87, 90, 94–96) ====================
  { hsn: "8708", name: "Car & Commercial Vehicle Spare Parts & Accessories", category: "Automotive", type: "Goods", gst: 28 },
  { hsn: "8714", name: "Two-Wheeler / Bike Spare Parts & Helmets", category: "Automotive", type: "Goods", gst: 18 },
  { hsn: "9004", name: "Spectacles, Sunglasses & Safety Goggles", category: "Healthcare & Pharma", type: "Goods", gst: 12 },
  { hsn: "9018", name: "Medical & Surgical Instruments, BP Monitors, Glucometers", category: "Healthcare & Pharma", type: "Goods", gst: 12 },
  { hsn: "9102", name: "Wrist Watches & Smartwatches", category: "Corporate Gifts", type: "Goods", gst: 18 },
  { hsn: "9401", name: "Office Chairs, Ergonomic Revolving Chairs & Sofas", category: "Furniture", type: "Goods", gst: 18 },
  { hsn: "9403", name: "Office Desks, Wooden Tables, Cabinets & Steel Almirahs", category: "Furniture", type: "Goods", gst: 18 },
  { hsn: "9404", name: "Mattresses, Pillows, Cushions & Quilts", category: "Furniture", type: "Goods", gst: 18 },
  { hsn: "9405", name: "LED Chandeliers, Desk Lamps & Street Lights", category: "Electricals & Appliances", type: "Goods", gst: 18 },
  { hsn: "9503", name: "Children's Toys, Puzzles & Games (Electronic)", category: "Corporate Gifts", type: "Goods", gst: 18 },
  { hsn: "9506", name: "Sports Goods, Gym Equipment, Cricket & Fitness Gear", category: "Corporate Gifts", type: "Goods", gst: 12 },
  { hsn: "9617", name: "Vacuum Insulated Steel Flasks, Thermos & Gift Bottles", category: "Corporate Gifts", type: "Goods", gst: 18 },

  // ==================== OFFICIAL CBIC SAC CODES (SERVICES — CHAPTER 99) ====================
  { hsn: "9954", name: "Construction & Works Contract Services (Civil / Interior)", category: "Construction Services", type: "Services", gst: 18 },
  { hsn: "9961", name: "Wholesale Trade Commission & Brokerage Services", category: "Trade & Commission", type: "Services", gst: 18 },
  { hsn: "9963", name: "Hotel Accommodation (₹1,001 to ₹7,500/night) & Catering", category: "Hospitality", type: "Services", gst: 12 },
  { hsn: "996331", name: "Restaurant & Outdoor Food Catering Services (Non-ITC)", category: "Hospitality", type: "Services", gst: 5 },
  { hsn: "9964", name: "Passenger Transport, Cab Rental & Tour Operator", category: "Logistics & Transport", type: "Services", gst: 5 },
  { hsn: "9965", name: "Goods Transport Agency (GTA) / Road Freight Charges", category: "Logistics & Transport", type: "Services", gst: 5, note: "5% RCM or 12% FCM" },
  { hsn: "9967", name: "Warehousing, Storage & Cold Storage Services", category: "Logistics & Transport", type: "Services", gst: 18 },
  { hsn: "9968", name: "Courier, Parcel & Express Delivery Services", category: "Logistics & Transport", type: "Services", gst: 18 },
  { hsn: "9971", name: "Financial, Banking, Insurance & Loan Processing Fees", category: "Professional Services", type: "Services", gst: 18 },
  { hsn: "9972", name: "Commercial Property Renting & Office Leasing", category: "Real Estate", type: "Services", gst: 18 },
  { hsn: "9973", name: "Equipment Leasing, Machinery & Vehicle Rental", category: "Logistics & Transport", type: "Services", gst: 18 },
  { hsn: "9982", name: "Legal, Accounting, CA Audit, Tax Filing & Consulting", category: "Professional Services", type: "Services", gst: 18 },
  { hsn: "9983", name: "IT Software Development, SaaS, Web Design & Tech Support", category: "IT & Software", type: "Services", gst: 18 },
  { hsn: "998314", name: "Cloud Hosting, Domain & IT Infrastructure Management", category: "IT & Software", type: "Services", gst: 18 },
  { hsn: "998361", name: "Advertising, Digital Marketing, SEO & Social Media", category: "Marketing & Printing", type: "Services", gst: 18 },
  { hsn: "9984", name: "Telecom, Broadband Internet & DTH Services", category: "IT & Software", type: "Services", gst: 18 },
  { hsn: "9985", name: "Facility Management, Housekeeping, Security & Manpower", category: "Facility Services", type: "Services", gst: 18 },
  { hsn: "998596", name: "Event Management, Exhibition Stall & Corporate Events", category: "Marketing & Printing", type: "Services", gst: 18 },
  { hsn: "9987", name: "AMC, Equipment Repair, AC Servicing & Maintenance", category: "Maintenance & AMC", type: "Services", gst: 18 },
  { hsn: "9988", name: "Job Work & Custom Manufacturing Services", category: "Manufacturing Services", type: "Services", gst: 12 },
  { hsn: "998912", name: "Commercial Printing, Visiting Cards, Flex & Packaging Print", category: "Marketing & Printing", type: "Services", gst: 18 },
  { hsn: "9992", name: "Education, Coaching & Vocational Training Services", category: "Education & Health", type: "Services", gst: 18, note: "Schools/Universities Exempt (0%)" },
  { hsn: "9993", name: "Hospital, Clinic & Clinical Healthcare Services", category: "Education & Health", type: "Services", gst: 0 },
  { hsn: "9997", name: "Salon, Spa, Gym, Dry Cleaning & Personal Services", category: "Personal Services", type: "Services", gst: 18 },
];

export const HSN_CATEGORIES = Array.from(new Set(HSN_SAC_CATALOG.map((x) => x.category))).sort();

export function findHsnByCode(code: string): HsnSacEntry | undefined {
  const clean = code.trim();
  if (!clean) return undefined;
  return HSN_SAC_CATALOG.find((x) => x.hsn === clean) || HSN_SAC_CATALOG.find((x) => clean.startsWith(x.hsn));
}
