// RelicGym Trainer — by relicsoftware.com
// Body-Part Organized Workouts (matching Organized by Body Part subfolders)
// + 7-Meal Trainer Routine + Auto-Generator + 8-Week Tracker Data

window.TRANSFORM8_DATA = {
  appInfo: {
    brand: "RelicGym Trainer",
    company: "relicsoftware.com",
    subtitle: "বডি পার্ট ওয়ার্কআউট, মিল প্ল্যান ও প্রগ্রেস ট্র্যাকার",
    tagline: "সঠিক রুটিন। সঠিক পুষ্টি। নিয়মিত ট্র্যাকিং।",
    defaultStartDate: "2026-08-15"
  },

  // Universal App Passcode (works identically on every browser; change before pushing to GitHub)
  security: {
    enabled: true,
    passcode: "relic2026"
  },

  bodyPartMeta: [
    { id: "ALL", label: "সবগুলো", en: "All", icon: "fa-solid fa-border-all" },
    { id: "Back", label: "ব্যাক (পিঠ)", en: "Back", icon: "fa-solid fa-arrows-up-down-left-right" },
    { id: "Legs", label: "লেগস (কোয়াড + হ্যামস্ট্রিং)", en: "Legs", icon: "fa-solid fa-person-walking" },
    { id: "Chest", label: "চেস্ট (বুক)", en: "Chest", icon: "fa-solid fa-shield-halved" },
    { id: "Arms", label: "আর্মস (বাইসেপ + ট্রাইসেপ)", en: "Arms", icon: "fa-solid fa-dumbbell" },
    { id: "Shoulders", label: "শোল্ডার (কাঁধ)", en: "Shoulders", icon: "fa-solid fa-user-ninja" },
    { id: "Abs", label: "অ্যাবস ও কোর", en: "Abs", icon: "fa-solid fa-fire-flame-curved" },
    { id: "Uncertain", label: "অন্যান্য", en: "Uncertain", icon: "fa-solid fa-film" }
  ],

  splitOptions: [
    { id: "Back", label: "ব্যাক (Back)", icon: "fa-solid fa-arrows-up-down-left-right", desc: "ল্যাটস, মিড-ব্যাক ও লোয়ার ব্যাক" },
    { id: "Legs", label: "লেগস (কোয়াড + হ্যামস্ট্রিং)", icon: "fa-solid fa-person-walking", desc: "কোয়াড, হ্যামস্ট্রিং, গ্লুটস ও কাফ" },
    { id: "Chest", label: "চেস্ট (Chest)", icon: "fa-solid fa-shield-halved", desc: "আপার, মিড ও লোয়ার চেস্ট" },
    { id: "Arms", label: "বাইসেপ + ট্রাইসেপ (Arms)", icon: "fa-solid fa-dumbbell", desc: "বাইসেপস, ট্রাইসেপস ও ফোরআর্ম" },
    { id: "Shoulders", label: "শোল্ডার (Shoulders)", icon: "fa-solid fa-user-ninja", desc: "ফ্রন্ট, সাইড ও রেয়ার ডেল্টস" },
    { id: "Abs", label: "অ্যাবস ও কোর (Abs)", icon: "fa-solid fa-fire-flame-curved", desc: "অ্যাবস, অবলিকস ও কোর স্ট্যাবিলিটি" },
    { id: "Rest", label: "রেস্ট ডে (Rest Day)", icon: "fa-solid fa-bed", desc: "মাসল রিকভারি, হালকা হাঁটা ও স্ট্রেচিং" }
  ],

  // User's Trainer Weekly Split (শনি -> শুক্র)
  defaultWeeklySplit: [
    { jsDay: 6, bnDay: "শনিবার", shortDay: "শনি", part: "Back" },
    { jsDay: 0, bnDay: "রবিবার", shortDay: "রবি", part: "Legs" },
    { jsDay: 1, bnDay: "সোমবার", shortDay: "সোম", part: "Rest" },
    { jsDay: 2, bnDay: "মঙ্গলবার", shortDay: "মঙ্গল", part: "Chest" },
    { jsDay: 3, bnDay: "বুধবার", shortDay: "বুধ", part: "Arms" },
    { jsDay: 4, bnDay: "বৃহস্পতিবার", shortDay: "বৃহঃ", part: "Shoulders" },
    { jsDay: 5, bnDay: "শুক্রবার", shortDay: "শুক্র", part: "Abs" }
  ],

  // Exercises organized strictly by Organized by Body Part subfolders
  defaultBodyPartWorkouts: {
    Back: [
      { id: "back-1", name: "Lat Pulldown", bnName: "ল্যাট পুলডাউন", subGroup: "ল্যাটস", sets: 4, reps: "10-12", rest: 75, media: "Organized by Body Part/Back/Lat Pulldown Tradicional.gif", cues: "বুক উঁচু রেখে বার বুকের উপরের অংশে টানুন।" },
      { id: "back-2", name: "Bent-Over Barbell Row", bnName: "বেন্ট-ওভার বারবেল রো", subGroup: "মিড-ব্যাক", sets: 4, reps: "8-10", rest: 90, media: "Organized by Body Part/Back/Bent Over Row Pronated.gif", cues: "পিঠ সোজা রেখে পেটের দিকে টানুন।" },
      { id: "back-3", name: "Seated Cable Row", bnName: "সিটেড কেবল রো", subGroup: "মিড-ব্যাক", sets: 3, reps: "10-12", rest: 75, media: "Organized by Body Part/Back/Cable Seated Row.gif", cues: "কাঁধের ব্লেড দুটো পেছনে চাপ দিয়ে ধরে রাখুন।" },
      { id: "back-4", name: "One Arm Dumbbell Row", bnName: "ওয়ান আর্ম ডাম্বেল রো", subGroup: "ল্যাটস", sets: 3, reps: "10-12", rest: 60, media: "Organized by Body Part/Back/One Arm Dumbbell Row.gif", cues: "কনুই কোমরের দিকে তুলে আনুন, কোমর ঘোরাবেন না।" },
      { id: "back-5", name: "Face Pull", bnName: "ফেস পুল", subGroup: "রেয়ার ডেল্ট ও আপার ব্যাক", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Back/Face Pull.gif", cues: "রোপ কপালের দিকে টেনে বাহু বাইরে খুলুন।" },
      { id: "back-6", name: "Back Extension", bnName: "ব্যাক এক্সটেনশন", subGroup: "লোয়ার ব্যাক", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Back/Back Extension.gif", cues: "কোমর বেশি না বাঁকিয়ে নিয়ন্ত্রিতভাবে উঠুন।" }
    ],
    Legs: [
      { id: "legs-1", name: "Barbell Back Squat", bnName: "বারবেল ব্যাক স্কোয়াট", subGroup: "কোয়াড + গ্লুটস", sets: 4, reps: "8-10", rest: 90, media: "Organized by Body Part/Legs/Deep Barbell Squat.gif", cues: "বুক উঁচু রেখে হিপ নিচে নামান, হাঁটু পায়ের দিকেই রাখুন।" },
      { id: "legs-2", name: "Leg Press", bnName: "লেগ প্রেস", subGroup: "কোয়াড", sets: 4, reps: "10-12", rest: 90, media: "Organized by Body Part/Legs/Leg Press.gif", cues: "উপরে হাঁটু পুরো লক করবেন না, গোড়ালিতে চাপ দিন।" },
      { id: "legs-3", name: "Leg Extension", bnName: "লেগ এক্সটেনশন", subGroup: "কোয়াড", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Legs/Leg Extension Machine.gif", cues: "উপরে ১ সেকেন্ড কোয়াড চেপে ধরে ধীরে নামান।" },
      { id: "legs-4", name: "Romanian Deadlift (RDL)", bnName: "রোমানিয়ান ডেডলিফট", subGroup: "হ্যামস্ট্রিং", sets: 4, reps: "8-10", rest: 90, media: "Organized by Body Part/Legs/Barbell Romanian Deadlift Movement.gif", cues: "পিঠ সোজা রেখে হিপ পেছনে ঠেলুন; হ্যামস্ট্রিংয়ে স্ট্রেচ নিন।" },
      { id: "legs-5", name: "Lying / Seated Leg Curl", bnName: "লেগ কার্ল মেশিন", subGroup: "হ্যামস্ট্রিং", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Legs/Leg Curl Machine.gif", cues: "হিপ সিটে স্থির রেখে হ্যামস্ট্রিং দিয়ে কার্ল করুন।" },
      { id: "legs-6", name: "Standing Calf Raise", bnName: "স্ট্যান্ডিং কাফ রেইজ", subGroup: "কাফ", sets: 4, reps: "15-20", rest: 45, media: "Organized by Body Part/Legs/Standing Calf Raise.gif", cues: "উপরে উঠে ১ সেকেন্ড থামুন এবং নিচে পুরো স্ট্রেচ নিন।" }
    ],
    Chest: [
      { id: "chest-1", name: "Barbell Bench Press", bnName: "বারবেল বেঞ্চ প্রেস", subGroup: "মিড চেস্ট", sets: 4, reps: "8-10", rest: 90, media: "Organized by Body Part/Chest/Barbell Bench Press.gif", cues: "কাঁধের ব্লেড বেঞ্চে চেপে রেখে মিড চেস্টে নামান।" },
      { id: "chest-2", name: "Incline Dumbbell Press", bnName: "ইনক্লাইন ডাম্বেল প্রেস", subGroup: "আপার চেস্ট", sets: 4, reps: "10-12", rest: 75, media: "Organized by Body Part/Chest/Incline Dumbbell Bench Press.gif", cues: "৩০°–৪৫° বেঞ্চে বসে আপার চেস্টে ফোকাস করুন।" },
      { id: "chest-3", name: "Dumbbell Fly", bnName: "ডাম্বেল ফ্লাই", subGroup: "চেস্ট স্ট্রেচ", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Chest/Dumbbell Fly.gif", cues: "কনুই সামান্য বাঁকা রেখে দুই পাশে প্রসারিত করুন।" },
      { id: "chest-4", name: "Cable Crossover", bnName: "কেবল ক্রসওভার", subGroup: "লোয়ার ও ইনার চেস্ট", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Chest/Cable Crossover 1.gif", cues: "সামনে এনে ১ সেকেন্ড বুক চেপে ধরুন।" },
      { id: "chest-5", name: "Pec Deck Machine Fly", bnName: "পেক ডেক ফ্লাই", subGroup: "ইনার চেস্ট", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Chest/Pec Deck.gif", cues: "কাঁধ নিচু রেখে কনুই সমান্তরালে চাপুন।" },
      { id: "chest-6", name: "Incline Push-Up (Finisher)", bnName: "ইনক্লাইন পুশ-আপ", subGroup: "ফিনিশার", sets: 3, reps: "Max", rest: 60, media: "Organized by Body Part/Chest/Incline Push Up.gif", cues: "কোর টাইট রেখে শেষ সেট পর্যন্ত ক্লিন ফর্মে করুন।" }
    ],
    Arms: [
      { id: "arms-1", name: "Dumbbell Bicep Curl", bnName: "ডাম্বেল বাইসেপ কার্ল", subGroup: "বাইসেপ", sets: 4, reps: "10-12", rest: 60, media: "Organized by Body Part/Arms/Dumbbell Bicep Curl.gif", cues: "কনুই কোমরের পাশে স্থির রেখে উপরে তুলুন।" },
      { id: "arms-2", name: "Barbell Curl", bnName: "বারবেল কার্ল", subGroup: "বাইসেপ", sets: 3, reps: "8-10", rest: 75, media: "Organized by Body Part/Arms/Barbell Curl.gif", cues: "শরীর না দুলিয়ে ধীর নিয়ন্ত্রণে নামান।" },
      { id: "arms-3", name: "Alternating Hammer Curl", bnName: "হ্যামার কার্ল", subGroup: "বাইসেপ ও ব্র্যাকিয়ালিস", sets: 3, reps: "10-12", rest: 60, media: "Organized by Body Part/Arms/Hammer Curl Alternating.gif", cues: "নিউট্রাল গ্রিপে ধরে এক হাত করে তুলুন।" },
      { id: "arms-4", name: "Tricep Cable Pushdown", bnName: "ট্রাইসেপ কেবল পুশডাউন", subGroup: "ট্রাইসেপ", sets: 4, reps: "10-12", rest: 60, media: "Organized by Body Part/Arms/Triceps Pushdown.gif", cues: "কনুই শরীরের সাথে লাগিয়ে নিচে সম্পূর্ণ সোজা করুন।" },
      { id: "arms-5", name: "Overhead Tricep Extension", bnName: "ওভারহেড ট্রাইসেপ এক্সটেনশন", subGroup: "ট্রাইসেপ (লং হেড)", sets: 3, reps: "10-12", rest: 60, media: "Organized by Body Part/Arms/Overhead Triceps Extension.gif", cues: "কনুই মাথার পাশে স্থির রেখে নিচে ভালো স্ট্রেচ নিন।" },
      { id: "arms-6", name: "Barbell Skull Crusher", bnName: "স্কাল ক্রাশার", subGroup: "ট্রাইসেপ", sets: 3, reps: "10-12", rest: 75, media: "Organized by Body Part/Arms/Skull Crusher With Barbell.gif", cues: "কনুই স্থির রেখে কপালের পেছন দিকে ধীরে নামান।" }
    ],
    Shoulders: [
      { id: "sh-1", name: "Dumbbell Shoulder Press", bnName: "ডাম্বেল শোল্ডার প্রেস", subGroup: "ফ্রন্ট ও সাইড ডেল্ট", sets: 4, reps: "8-10", rest: 90, media: "Organized by Body Part/Shoulders/Dumbbell Shoulder Press.gif", cues: "কোমর অতিরিক্ত না বাঁকিয়ে মাথার উপরে চাপ দিন।" },
      { id: "sh-2", name: "Barbell Military Press", bnName: "বারবেল মিলিটারি প্রেস", subGroup: "ওভারহেড স্ট্রেংথ", sets: 3, reps: "8-10", rest: 90, media: "Organized by Body Part/Shoulders/Military Press.gif", cues: "কোর ও গ্লুটস শক্ত করে সোজা উপরে তুলুন।" },
      { id: "sh-3", name: "Dumbbell Lateral Raise", bnName: "ডাম্বেল ল্যাটারাল রেইজ", subGroup: "সাইড ডেল্ট", sets: 4, reps: "12-15", rest: 60, media: "Organized by Body Part/Shoulders/Lateral Raise 1.gif", cues: "কনুই সামান্য ভাঁজ রেখে কাঁধ সমান তুলুন।" },
      { id: "sh-4", name: "Dumbbell Front Raise", bnName: "ডাম্বেল ফ্রন্ট রেইজ", subGroup: "ফ্রন্ট ডেল্ট", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Shoulders/Front Raise With Dumbbells.gif", cues: "ঝাঁকি না দিয়ে কাঁধ উচ্চতা পর্যন্ত তুলুন।" },
      { id: "sh-5", name: "Bent-Over Reverse Fly", bnName: "রিভার্স ফ্লাই", subGroup: "রেয়ার ডেল্ট", sets: 4, reps: "12-15", rest: 60, media: "Organized by Body Part/Shoulders/Reverse Fly With Dumbbells.gif", cues: "পিঠ সমান্তরাল রেখে রেয়ার ডেল্ট দিয়ে দুই পাশে খুলুন।" },
      { id: "sh-6", name: "Dumbbell Upright Row", bnName: "ডাম্বেল আপ-রাইট রো", subGroup: "ডেল্ট ও ট্র্যাপস", sets: 3, reps: "10-12", rest: 60, media: "Organized by Body Part/Shoulders/Upright Row With Dumbbells.gif", cues: "কনুই বুক বরাবর উপরে তুলুন।" }
    ],
    Abs: [
      { id: "abs-1", name: "Abdominal Crunch", bnName: "অ্যাবডোমিনাল ক্রাঞ্চ", subGroup: "আপার অ্যাবস", sets: 4, reps: "15-20", rest: 45, media: "Organized by Body Part/Abs/Crunch.gif", cues: "ঘাড়ে টান না দিয়ে পেটের পেশি দিয়ে কাঁধ তুলুন।" },
      { id: "abs-2", name: "Hanging Knee Raises", bnName: "হ্যাংগিং নি রেইজ", subGroup: "লোয়ার অ্যাবস", sets: 3, reps: "12-15", rest: 60, media: "Organized by Body Part/Abs/Hanging Knee Raises.gif", cues: "পা দোলানো থামিয়ে হাঁটু বুকের দিকে তুলুন।" },
      { id: "abs-3", name: "Bicycle Crunch", bnName: "বাইসাইকেল ক্রাঞ্চ", subGroup: "অবলিকস ও কোর", sets: 3, reps: "20", rest: 45, media: "Organized by Body Part/Abs/Bicycle Crunch.gif", cues: "ধীর নিয়ন্ত্রণে বিপরীত কনুই ও হাঁটু কাছাকাছি আনুন।" },
      { id: "abs-4", name: "Russian Twist", bnName: "রাশিয়ান টুইস্ট", subGroup: "অবলিকস", sets: 3, reps: "20", rest: 45, media: "Organized by Body Part/Abs/Russian Twist.gif", cues: "পুরো ধড় ডানে-বামে ঘোরান, কোর টাইট রাখুন।" },
      { id: "abs-5", name: "Mountain Climbers", bnName: "মাউন্টেন ক্লাইম্বার্স", subGroup: "কন্ডিশনিং ও কোর", sets: 3, reps: "30 sec", rest: 45, media: "Organized by Body Part/Abs/Mountain Climber.gif", cues: "হিপ নিচু রেখে দ্রুত হাঁটু সামনে আনুন।" },
      { id: "abs-6", name: "Plank Hold", bnName: "প্ল্যাংক হোল্ড", subGroup: "ডিপ কোর", sets: 3, reps: "45-60 sec", rest: 60, media: "Organized by Body Part/Abs/Plank.gif", cues: "মাথা থেকে গোড়ালি এক সরলরেখায় রাখুন।" }
    ]
  },

  // Bangladesh + Fitness Food Nutrition Database (Per pc / per 100g / per scoop)
  foodDatabase: [
    // ডিম ও দুগ্ধজাত
    { id: "bd-egg-white", cat: "ডিম ও দুধ", name: "ডিমের সাদা অংশ (Egg White)", defaultQty: 4, unit: "pc", perQty: 1, perKcal: 17, perProtein: 3.6, perCarbs: 0.2, perFat: 0.05 },
    { id: "bd-egg-whole", cat: "ডিম ও দুধ", name: "পূর্ণ ডিম (Whole Egg)", defaultQty: 2, unit: "pc", perQty: 1, perKcal: 72, perProtein: 6.3, perCarbs: 0.4, perFat: 5.0 },
    { id: "bd-milk", cat: "ডিম ও দুধ", name: "তরল দুধ (Milk)", defaultQty: 250, unit: "ml", perQty: 100, perKcal: 60, perProtein: 3.2, perCarbs: 4.8, perFat: 3.3 },
    { id: "bd-tok-doi", cat: "ডিম ও দুধ", name: "টক দই (Sour Curd / Yogurt)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 61, perProtein: 3.5, perCarbs: 4.7, perFat: 3.3 },
    { id: "bd-paneer", cat: "ডিম ও দুধ", name: "পনির / ছানা (Paneer)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 265, perProtein: 18.3, perCarbs: 3.4, perFat: 20.8 },

    // মাংস, মাছ ও প্রোটিন
    { id: "bd-chicken", cat: "মাংস ও মাছ", name: "মুরগির বুক (Chicken Breast)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 165, perProtein: 31.0, perCarbs: 0, perFat: 3.6 },
    { id: "bd-chicken-curry", cat: "মাংস ও মাছ", name: "মুরগির মাংস রান্না (Chicken Curry)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 195, perProtein: 23.0, perCarbs: 4.0, perFat: 9.5 },
    { id: "bd-rui-fish", cat: "মাংস ও মাছ", name: "রুই / কাতলা মাছ (Rui/Katla Fish)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 125, perProtein: 20.0, perCarbs: 0, perFat: 4.5 },
    { id: "bd-tilapia", cat: "মাংস ও মাছ", name: "তেলাপিয়া মাছ (Tilapia)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 128, perProtein: 26.0, perCarbs: 0, perFat: 2.7 },
    { id: "bd-pangas", cat: "মাংস ও মাছ", name: "পাঙ্গাস মাছ (Pangas)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 170, perProtein: 16.0, perCarbs: 0, perFat: 11.5 },
    { id: "bd-ilish", cat: "মাংস ও মাছ", name: "ইলিশ মাছ (Hilsa Fish)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 270, perProtein: 21.8, perCarbs: 0, perFat: 19.4 },
    { id: "bd-beef", cat: "মাংস ও মাছ", name: "গরুর মাংস (Lean Beef)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 215, perProtein: 26.0, perCarbs: 0, perFat: 11.5 },
    { id: "bd-whey", cat: "মাংস ও মাছ", name: "হোয়ে প্রোটিন (Whey Protein)", defaultQty: 1, unit: "scoop", perQty: 1, perKcal: 120, perProtein: 24.0, perCarbs: 3.0, perFat: 1.5 },

    // ভাত, রুটি, ওটস ও ডাল
    { id: "bd-rice", cat: "ভাত ও কার্বস", name: "সাদা ভাত রান্না (Cooked Rice)", defaultQty: 250, unit: "g", perQty: 100, perKcal: 130, perProtein: 2.7, perCarbs: 28.0, perFat: 0.3 },
    { id: "bd-brown-rice", cat: "ভাত ও কার্বস", name: "লাল চালের ভাত (Brown Rice)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 112, perProtein: 2.6, perCarbs: 23.5, perFat: 0.9 },
    { id: "bd-oats", cat: "ভাত ও কার্বস", name: "ওটস (Oats)", defaultQty: 80, unit: "g", perQty: 100, perKcal: 389, perProtein: 16.9, perCarbs: 66.3, perFat: 6.9 },
    { id: "bd-potato", cat: "ভাত ও কার্বস", name: "সিদ্ধ আলু (Boiled Potato)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 87, perProtein: 1.9, perCarbs: 20.1, perFat: 0.1 },
    { id: "bd-sweet-potato", cat: "ভাত ও কার্বস", name: "মিষ্টি আলু (Sweet Potato)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 86, perProtein: 1.6, perCarbs: 20.1, perFat: 0.1 },
    { id: "bd-brown-bread", cat: "ভাত ও কার্বস", name: "ব্রাউন ব্রেড (Brown Bread)", defaultQty: 2, unit: "slice", perQty: 1, perKcal: 75, perProtein: 3.0, perCarbs: 14.0, perFat: 1.0 },
    { id: "bd-ruti", cat: "ভাত ও কার্বস", name: "আটার রুটি (Atta Ruti)", defaultQty: 2, unit: "pc", perQty: 1, perKcal: 95, perProtein: 3.2, perCarbs: 18.5, perFat: 0.8 },
    { id: "bd-paratha", cat: "ভাত ও কার্বস", name: "পরোটা (Paratha)", defaultQty: 1, unit: "pc", perQty: 1, perKcal: 210, perProtein: 4.5, perCarbs: 28.0, perFat: 9.0 },
    { id: "bd-khichuri", cat: "ভাত ও কার্বস", name: "খিচুড়ি (Khichuri)", defaultQty: 200, unit: "g", perQty: 100, perKcal: 142, perProtein: 4.5, perCarbs: 22.0, perFat: 3.8 },
    { id: "bd-muri", cat: "ভাত ও কার্বস", name: "মুড়ি (Puffed Rice)", defaultQty: 50, unit: "g", perQty: 100, perKcal: 365, perProtein: 7.0, perCarbs: 80.0, perFat: 0.8 },
    { id: "bd-chira", cat: "ভাত ও কার্বস", name: "চিড়া (Flattened Rice)", defaultQty: 50, unit: "g", perQty: 100, perKcal: 350, perProtein: 6.6, perCarbs: 77.0, perFat: 1.2 },
    { id: "bd-dal-dry", cat: "ভাত ও কার্বস", name: "মসুর ডাল (শুকনো পরিমাপ)", defaultQty: 50, unit: "g", perQty: 100, perKcal: 352, perProtein: 24.6, perCarbs: 60.0, perFat: 1.1 },
    { id: "bd-dal-cooked", cat: "ভাত ও কার্বস", name: "পাতলা/ঘন ডাল রান্না (Cooked Dal)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 110, perProtein: 7.5, perCarbs: 17.5, perFat: 1.2 },
    { id: "bd-chola", cat: "ভাত ও কার্বস", name: "সিদ্ধ ছোলা (Boiled Chickpeas)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 164, perProtein: 8.9, perCarbs: 27.4, perFat: 2.6 },
    { id: "bd-soya", cat: "ভাত ও কার্বস", name: "সয়া চান্কস (Soya Chunks Dry)", defaultQty: 50, unit: "g", perQty: 100, perKcal: 345, perProtein: 52.0, perCarbs: 33.0, perFat: 0.5 },

    // ফল ও সবজি
    { id: "bd-banana", cat: "ফল ও সবজি", name: "কলা (Banana)", defaultQty: 1, unit: "pc", perQty: 1, perKcal: 105, perProtein: 1.3, perCarbs: 27.0, perFat: 0.4 },
    { id: "bd-apple", cat: "ফল ও সবজি", name: "আপেল (Apple)", defaultQty: 1, unit: "pc", perQty: 1, perKcal: 95, perProtein: 0.5, perCarbs: 25.0, perFat: 0.3 },
    { id: "bd-guava", cat: "ফল ও সবজি", name: "পেয়ারা (Guava)", defaultQty: 1, unit: "pc", perQty: 1, perKcal: 68, perProtein: 2.6, perCarbs: 14.3, perFat: 1.0 },
    { id: "bd-dates", cat: "ফল ও সবজি", name: "খেজুর (Dates)", defaultQty: 3, unit: "pc", perQty: 1, perKcal: 23, perProtein: 0.2, perCarbs: 6.0, perFat: 0 },
    { id: "bd-mango", cat: "ফল ও সবজি", name: "আম (Mango)", defaultQty: 150, unit: "g", perQty: 100, perKcal: 60, perProtein: 0.8, perCarbs: 15.0, perFat: 0.4 },
    { id: "bd-veg", cat: "ফল ও সবজি", name: "মিক্সড সবজি (Mixed Vegetables)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 45, perProtein: 2.5, perCarbs: 8.0, perFat: 0.5 },
    { id: "bd-salad", cat: "ফল ও সবজি", name: "শসা ও সালাদ (Cucumber/Salad)", defaultQty: 100, unit: "g", perQty: 100, perKcal: 18, perProtein: 0.8, perCarbs: 3.6, perFat: 0.1 },

    // বাদাম ও হেলদি ফ্যাট
    { id: "bd-pb", cat: "বাদাম ও ফ্যাট", name: "পিনাট বাটার (Peanut Butter)", defaultQty: 1, unit: "tbsp", perQty: 1, perKcal: 95, perProtein: 4.0, perCarbs: 3.2, perFat: 8.0 },
    { id: "bd-almonds", cat: "বাদাম ও ফ্যাট", name: "কাঠবাদাম (Almonds)", defaultQty: 20, unit: "g", perQty: 100, perKcal: 579, perProtein: 21.2, perCarbs: 21.6, perFat: 49.9 },
    { id: "bd-peanuts", cat: "বাদাম ও ফ্যাট", name: "চীনাবাদাম (Peanuts)", defaultQty: 25, unit: "g", perQty: 100, perKcal: 567, perProtein: 25.8, perCarbs: 16.1, perFat: 49.2 },
    { id: "bd-chia", cat: "বাদাম ও ফ্যাট", name: "চিয়া সিড (Chia Seeds)", defaultQty: 1, unit: "tbsp", perQty: 1, perKcal: 60, perProtein: 2.0, perCarbs: 5.0, perFat: 4.0 },
    { id: "bd-tea", cat: "বাংলাদেশি স্ন্যাকস", name: "দুধ চা (চিনিসহ ১ কাপ)", defaultQty: 1, unit: "cup", perQty: 1, perKcal: 85, perProtein: 2.5, perCarbs: 12.0, perFat: 3.0 },
    { id: "bd-singara", cat: "বাংলাদেশি স্ন্যাকস", name: "সিঙ্গারা / সমুচা (১টি)", defaultQty: 1, unit: "pc", perQty: 1, perKcal: 210, perProtein: 4.0, perCarbs: 24.0, perFat: 11.0 },
    { id: "bd-biryani", cat: "বাংলাদেশি স্ন্যাকস", name: "চিকেন বিরিয়ানি (১ প্লেট/৩০০গ)", defaultQty: 300, unit: "g", perQty: 100, perKcal: 195, perProtein: 9.0, perCarbs: 23.0, perFat: 7.5 }
  ],

  // User's Exact 7-Meal Routine — Every Item Separated with Per-Unit Editable Quantity
  defaultMeals: [
    {
      id: "meal-1",
      title: "Meal 1 – সকালের নাস্তা (Breakfast)",
      time: "সকাল ৮:০০",
      items: [
        { id: "m1-1", name: "ডিমের সাদা অংশ (Egg Whites)", qty: 6, unit: "pc", perQty: 1, perKcal: 17, perProtein: 3.6, perCarbs: 0.2, perFat: 0.05, scalable: true },
        { id: "m1-2", name: "পূর্ণ ডিম (Whole Eggs)", qty: 2, unit: "pc", perQty: 1, perKcal: 72, perProtein: 6.3, perCarbs: 0.4, perFat: 5.0, scalable: true },
        { id: "m1-3", name: "ওটস (Oats)", qty: 80, unit: "g", perQty: 100, perKcal: 389, perProtein: 16.9, perCarbs: 66.3, perFat: 6.9, scalable: true },
        { id: "m1-4", name: "তরল দুধ (Milk)", qty: 250, unit: "ml", perQty: 100, perKcal: 60, perProtein: 3.2, perCarbs: 4.8, perFat: 3.3, scalable: true },
        { id: "m1-5", name: "কলা (Banana)", qty: 1, unit: "pc", perQty: 1, perKcal: 105, perProtein: 1.3, perCarbs: 27.0, perFat: 0.4, scalable: false },
        { id: "m1-6", name: "পিনাট বাটার (Peanut Butter)", qty: 1, unit: "tbsp", perQty: 1, perKcal: 95, perProtein: 4.0, perCarbs: 3.2, perFat: 8.0, scalable: false },
        { id: "m1-7", name: "কাঠবাদাম (Almonds)", qty: 20, unit: "g", perQty: 100, perKcal: 579, perProtein: 21.2, perCarbs: 21.6, perFat: 49.9, scalable: true }
      ]
    },
    {
      id: "meal-2",
      title: "Meal 2 – মিড-মর্নিং / প্রি-ওয়ার্কআউট",
      time: "সকাল ১১:০০",
      items: [
        { id: "m2-1", name: "সিদ্ধ আলু (Boiled Potato)", qty: 200, unit: "g", perQty: 100, perKcal: 87, perProtein: 1.9, perCarbs: 20.1, perFat: 0.1, scalable: true },
        { id: "m2-2", name: "হোয়ে প্রোটিন (Whey Protein)", qty: 1, unit: "scoop", perQty: 1, perKcal: 120, perProtein: 24.0, perCarbs: 3.0, perFat: 1.5, scalable: false }
      ]
    },
    {
      id: "meal-3",
      title: "Meal 3 – পোস্ট-ওয়ার্কআউট",
      time: "দুপুর ১:৩০",
      items: [
        { id: "m3-1", name: "চিকেন ব্রেস্ট / মাছ", qty: 200, unit: "g", perQty: 100, perKcal: 165, perProtein: 31.0, perCarbs: 0, perFat: 3.6, scalable: true },
        { id: "m3-2", name: "ভাত (Cooked Rice)", qty: 250, unit: "g", perQty: 100, perKcal: 130, perProtein: 2.7, perCarbs: 28.0, perFat: 0.3, scalable: true },
        { id: "m3-3", name: "কলা বা আপেল", qty: 1, unit: "pc", perQty: 1, perKcal: 100, perProtein: 1.0, perCarbs: 25.0, perFat: 0.3, scalable: false },
        { id: "m3-4", name: "হোয়ে প্রোটিন (Whey Protein)", qty: 1, unit: "scoop", perQty: 1, perKcal: 120, perProtein: 24.0, perCarbs: 3.0, perFat: 1.5, scalable: false }
      ]
    },
    {
      id: "meal-4",
      title: "Meal 4 – দুপুরের খাবার (Lunch)",
      time: "দুপুর ৩:০০",
      items: [
        { id: "m4-1", name: "ভাত (Cooked Rice)", qty: 250, unit: "g", perQty: 100, perKcal: 130, perProtein: 2.7, perCarbs: 28.0, perFat: 0.3, scalable: true },
        { id: "m4-2", name: "চিকেন / মাছ", qty: 250, unit: "g", perQty: 100, perKcal: 165, perProtein: 31.0, perCarbs: 0, perFat: 3.6, scalable: true },
        { id: "m4-3", name: "মিক্সড সবজি", qty: 100, unit: "g", perQty: 100, perKcal: 45, perProtein: 2.5, perCarbs: 8.0, perFat: 0.5, scalable: false },
        { id: "m4-4", name: "ডাল (Lentils)", qty: 50, unit: "g", perQty: 100, perKcal: 352, perProtein: 24.6, perCarbs: 60.0, perFat: 1.1, scalable: true }
      ]
    },
    {
      id: "meal-5",
      title: "Meal 5 – বিকেলের স্ন্যাকস (Evening Snack)",
      time: "সন্ধ্যা ৬:০০",
      items: [
        { id: "m5-1", name: "চিকেন (অথবা ৩ ডিম)", qty: 150, unit: "g", perQty: 100, perKcal: 165, perProtein: 31.0, perCarbs: 0, perFat: 3.6, scalable: true },
        { id: "m5-2", name: "ব্রাউন ব্রেড (অথবা মিষ্টি আলু)", qty: 2, unit: "slice", perQty: 1, perKcal: 75, perProtein: 3.0, perCarbs: 14.0, perFat: 1.0, scalable: true },
        { id: "m5-3", name: "চীনাবাদাম (Peanuts)", qty: 25, unit: "g", perQty: 100, perKcal: 567, perProtein: 25.8, perCarbs: 16.1, perFat: 49.2, scalable: true }
      ]
    },
    {
      id: "meal-6",
      title: "Meal 6 – রাতের খাবার (Dinner)",
      time: "রাত ৯:০০",
      items: [
        { id: "m6-1", name: "ভাত (Cooked Rice)", qty: 200, unit: "g", perQty: 100, perKcal: 130, perProtein: 2.7, perCarbs: 28.0, perFat: 0.3, scalable: true },
        { id: "m6-2", name: "চিকেন / মাছ", qty: 250, unit: "g", perQty: 100, perKcal: 165, perProtein: 31.0, perCarbs: 0, perFat: 3.6, scalable: true },
        { id: "m6-3", name: "সবজি", qty: 100, unit: "g", perQty: 100, perKcal: 45, perProtein: 2.5, perCarbs: 8.0, perFat: 0.5, scalable: false }
      ]
    },
    {
      id: "meal-7",
      title: "Meal 7 – ঘুমানোর আগে",
      time: "রাত ১১:০০",
      items: [
        { id: "m7-1", name: "তরল দুধ (Milk)", qty: 250, unit: "ml", perQty: 100, perKcal: 60, perProtein: 3.2, perCarbs: 4.8, perFat: 3.3, scalable: true },
        { id: "m7-2", name: "চীনাবাদাম (Peanuts)", qty: 25, unit: "g", perQty: 100, perKcal: 567, perProtein: 25.8, perCarbs: 16.1, perFat: 49.2, scalable: true }
      ]
    }
  ],

  defaultProfile: {
    weight: 75,
    height: 173,
    age: 25,
    gender: "male",
    activity: 1.55,
    goal: "bulk" // 'bulk' | 'maintain' | 'cut'
  },

  phases: [
    { id: 1, code: "P1", name: "ভিত্তি", weeks: [1, 2], weeksLabel: "সপ্তাহ ১–২", sets: 3, setsLabel: "৩ সেট", reps: "১০–১২ রেপস", repsEn: "10-12", restSeconds: 60, restLabel: "৬০ সেকেন্ড", rpe: "RPE ৬–৭ (আরামদায়ক)", description: "প্রতিটা মুভমেন্ট প্যাটার্ন সঠিক ফর্মে শিখুন।", note: "ফর্মে ফোকাস করুন, ওজনে নয়।", color: "#3b82f6" },
    { id: 2, code: "P2", name: "শক্তি বৃদ্ধি", weeks: [3, 4], weeksLabel: "সপ্তাহ ৩–৪", sets: 4, setsLabel: "৪ সেট", reps: "৮–১০ রেপস", repsEn: "8-10", restSeconds: 75, restLabel: "৭৫ সেকেন্ড", rpe: "RPE ৭–৮ (চ্যালেঞ্জিং)", description: "ট্রেনিং ভলিউম ও ওজন ধীরে ধীরে বাড়ান।", note: "সব রেপ পরিষ্কার ফর্মে হলেই ওজন বাড়ান।", color: "#8b5cf6" },
    { id: 3, code: "P3", name: "তীব্রতা বৃদ্ধি", weeks: [5, 6], weeksLabel: "সপ্তাহ ৫–৬", sets: 4, setsLabel: "৪ সেট", reps: "৬–১০ রেপস", repsEn: "6-10", restSeconds: 90, restLabel: "৯০ সেকেন্ড", rpe: "RPE ৮ (রিজার্ভে ১–২ রেপ)", description: "প্রধান লিফটে নামার ধাপ ৩ সেকেন্ড ধীরে করুন।", note: "ফেইলিওরের কাছাকাছি পুশ করুন।", color: "#f97316" },
    { id: 4, code: "P4", name: "চূড়ান্ত পর্যায়", weeks: [7, 8], weeksLabel: "সপ্তাহ ৭–৮", sets: 5, setsLabel: "৫ সেট", reps: "৫–৮ রেপস", repsEn: "5-8", restSeconds: 105, restLabel: "৯০–১২০ সেকেন্ড", rpe: "RPE ৯ (প্রায় সর্বোচ্চ)", description: "সবচেয়ে ভারী সেটগুলো করুন ও Week 8-এ রিটেস্ট করুন।", note: "Week 8-এ ভলিউম অর্ধেক কমিয়ে রিটেস্ট নিন।", color: "#ef4444" }
  ],

  warmup: [
    { id: "wu1", name: "Arm Circles", bnName: "আর্ম সার্কেলস", duration: "প্রতিদিকে ২০ সেকেন্ড", seconds: 40 },
    { id: "wu2", name: "Bodyweight Squat", bnName: "বডিওয়েট স্কোয়াট", duration: "১০ রেপস, ধীরে", seconds: 40 },
    { id: "wu3", name: "Walking Knee Hug", bnName: "ওয়াকিং নি হাগ", duration: "প্রতি পায়ে ১০ স্টেপ", seconds: 45 },
    { id: "wu4", name: "Inchworm to Push-Up", bnName: "ইঞ্চওয়ার্ম টু পুশ-আপ", duration: "৫ রেপস", seconds: 45 },
    { id: "wu5", name: "Jumping Jacks", bnName: "জাম্পিং জ্যাকস", duration: "৩০ সেকেন্ড", seconds: 30 }
  ],

  cooldown: [
    { id: "cd1", name: "Standing Quad Stretch", bnName: "স্ট্যান্ডিং কোয়াড স্ট্রেচ", duration: "প্রতিপাশে ৩০ সেকেন্ড", seconds: 60 },
    { id: "cd2", name: "Seated Hamstring Reach", bnName: "সিটেড হ্যামস্ট্রিং রিচ", duration: "প্রতিপাশে ৩০ সেকেন্ড", seconds: 60 },
    { id: "cd3", name: "Chest Doorway Stretch", bnName: "চেস্ট ডোরওয়ে স্ট্রেচ", duration: "প্রতিপাশে ৩০ সেকেন্ড", seconds: 60 },
    { id: "cd4", name: "Cross-Body Shoulder Stretch", bnName: "ক্রস-বডি শোল্ডার স্ট্রেচ", duration: "প্রতিপাশে ৩০ সেকেন্ড", seconds: 60 },
    { id: "cd5", name: "Child's Pose", bnName: "চাইল্ডস পোজ", duration: "৪৫ সেকেন্ড, ধীরে শ্বাস নিন", seconds: 45 }
  ],

  rpeScale: [
    { score: 10, title: "সর্বোচ্চ effort", desc: "আর একটা রেপও করা সম্ভব না।" },
    { score: 9, title: "প্রায় ম্যাক্স", desc: "হয়তো আর ১ রেপ সম্ভব।" },
    { score: 8, title: "কঠিন", desc: "ট্যাংকে ২ রেপ বাকি।" },
    { score: 7, title: "চ্যালেঞ্জিং", desc: "ট্যাংকে ৩ রেপ বাকি।" },
    { score: 6, title: "মাঝারি", desc: "৪+ রেপ বাকি, শ্বাস দ্রুত হচ্ছে।" },
    { score: 5, title: "সহজ (৫ বা কম)", desc: "ওয়ার্ম-আপ ওজন, আসল কোনো effort নেই।" }
  ],

  progressionRules: [
    { num: "১", title: "The 2-for-2 রুল", desc: "টপ সেটে টার্গেটের চেয়ে ২টা বাড়তি রেপ টানা ২ সেশন করতে পারলে পরের সেশনে ওজন বাড়ান।" },
    { num: "২", title: "বডিওয়েট মুভ কঠিন হয়", desc: "টেম্পো ধীরে করুন বা কঠিন পয়েন্টে ১–২ সেকেন্ড পজ দিন।" },
    { num: "৩", title: "সেশন মিস করলে ডাবল নয়", desc: "পরের নির্ধারিত দিন থেকে চালান। লেগস ও হেভি ব্যাক সেশনের মাঝে বিশ্রাম রাখুন।" },
    { num: "৪", title: "ব্যথা বনাম ম্যাজম্যাজ", desc: "১–২ দিন হালকা মাসল ম্যাজম্যাজ স্বাভাবিক; তীক্ষ্ণ বা জয়েন্ট ব্যথা হলে মুভটি বদলে নিন।" }
  ],

  retestBenchmarks: [
    { id: "pushups60", label: "৬০ সেকেন্ডে সর্বোচ্চ Push-Up", unit: "রেপস" },
    { id: "squats60", label: "৬০ সেকেন্ডে Bodyweight Squat", unit: "রেপস" },
    { id: "plankMax", label: "Plank Hold: সর্বোচ্চ সময়", unit: "সেকেন্ড" },
    { id: "row8rm", label: "Row/Pull: ৮ ক্লিন রেপের সর্বোচ্চ ওজন", unit: "কেজি" }
  ],

  sampleData: {
    workoutLogs: [
      {
        id: "sample-wl-1",
        date: "2026-08-15",
        week: 1,
        day: "Back",
        exercise: "Lat Pulldown",
        target: "4 x 10-12",
        weight: 45,
        reps: 12,
        rpe: 7,
        completed: true,
        notes: "নমুনা এন্ট্রি: ফর্ম ভালো ছিল",
        isSample: true
      }
    ],
    measurements: [
      {
        id: "sample-bm-1",
        date: "2026-08-15",
        weight: 75.0,
        waist: 86,
        chest: 99,
        arms: 35,
        hips: 96,
        bodyFat: "",
        notes: "নমুনা এন্ট্রি: সপ্তাহ ১ বেসলাইন",
        isSample: true
      }
    ]
  }
};
