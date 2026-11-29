import { LanguageCode } from '../types/civic';

export const LANGUAGES: { code: LanguageCode; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

type TranslationDict = Record<string, string>;

const en: TranslationDict = {
  brand: 'NagaraRakshak',
  tagline: 'See It. Report It. Solve It.',
  heroTitle: 'Together, We Can Fix Bengaluru.',
  heroSubtitle:
    'Report civic problems, track official municipal action, verify completed repairs, and help make every street cleaner, safer, and better.',
  reportProblem: 'Report a Problem',
  exploreIssues: 'Explore Civic Issues',
  citizenLogin: 'Citizen Login',
  officialLogin: 'Official Department Login',
  howItWorks: 'How It Works',
  civicSight: 'CivicSight',
  impactRewards: 'Impact Rewards',
  resolvedBengaluru: 'Resolved Bengaluru',
  navHome: 'Home',
  navReport: 'Report',
  navDiscover: 'Discover',
  navMap: 'Map',
  navRewards: 'Rewards',
  navProfile: 'Profile',
  demoBanner: 'Demo Environment · Sample Bengaluru civic data & simulated workflows for evaluation',
  affectedToo: "I'm affected too",
  support: 'Support',
  verifyReport: 'Verify Report',
  confirmSolved: 'Confirm Solved',
  reopenIssue: 'Dispute / Reopen',
  submitReport: 'Submit Report to CivicSight',
  anonymousOption: 'Submit anonymously (hide my name publicly)',
  urgentOption: 'Mark as dangerous or immediate public safety risk',
  aiAssistTitle: 'CivicSight AI Assistant',
  rewardDisclaimer:
    'Digital points, badges, and partner perks recognize verified civic participation. Any cash or government-backed reward depends on municipal policy, verification, budget, eligibility, and formal administrative approval — never guaranteed.',
};

const kn: TranslationDict = {
  brand: 'ನಗರರಕ್ಷಕ್',
  tagline: 'ನೋಡಿ. ವರದಿ ಮಾಡಿ. ಪರಿಹರಿಸಿ.',
  heroTitle: 'ಒಟ್ಟಾಗಿ, ನಾವು ಬೆಂಗಳೂರನ್ನು ಸರಿಪಡಿಸೋಣ.',
  heroSubtitle:
    'ನಾಗರಿಕ ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡಿ, ಪಾಲಿಕೆಯ ಅಧಿಕೃತ ಕ್ರಮವನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ ಮತ್ತು ಪ್ರತಿ ರಸ್ತೆಯನ್ನು ಸ್ವಚ್ಛ ಹಾಗೂ ಸುರಕ್ಷಿತಗೊಳಿಸಿ.',
  reportProblem: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
  exploreIssues: 'ನಾಗರಿಕ ಸಮಸ್ಯೆಗಳನ್ನು ನೋಡಿ',
  citizenLogin: 'ನಾಗರಿಕ ಲಾಗಿನ್',
  officialLogin: 'ಅಧಿಕೃತ ಇಲಾಖೆ ಲಾಗಿನ್',
  howItWorks: 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
  civicSight: 'ಸಿವಿಕ್‌ಸೈಟ್',
  impactRewards: 'ಇಂಪ್ಯಾಕ್ಟ್ ಬಹುಮಾನಗಳು',
  resolvedBengaluru: 'ಪರಿಹರಿಸಿದ ಬೆಂಗಳೂರು',
  navHome: 'ಮುಖಪುಟ',
  navReport: 'ವರದಿ',
  navDiscover: 'ಅನ್ವೇಷಿಸಿ',
  navMap: 'ನಕ್ಷೆ',
  navRewards: 'ಬಹುಮಾನ',
  navProfile: 'ಪ್ರೊಫೈಲ್',
  demoBanner: 'ಡೆಮೋ ಪರಿಸರ · ಪ್ರದರ್ಶನಕ್ಕಾಗಿ ಮಾದರಿ ಬೆಂಗಳೂರು ನಾಗರಿಕ ಡೇಟಾ',
  affectedToo: 'ನನಗೂ ತೊಂದರೆಯಾಗಿದೆ',
  support: 'ಬೆಂಬಲಿಸಿ',
  verifyReport: 'ವರದಿ ದೃಢೀಕರಿಸಿ',
  confirmSolved: 'ಪರಿಹಾರ ದೃಢೀಕರಿಸಿ',
  reopenIssue: 'ಮರುತೆರೆಯಿರಿ',
  submitReport: 'ಸಿವಿಕ್‌ಸೈಟ್‌ಗೆ ವರದಿ ಸಲ್ಲಿಸಿ',
  anonymousOption: 'ಅನಾಮಧೇಯವಾಗಿ ಸಲ್ಲಿಸಿ',
  urgentOption: 'ತುರ್ತು ಸಾರ್ವಜನಿಕ ಸುರಕ್ಷತಾ ಅಪಾಯವೆಂದು ಗುರುತಿಸಿ',
  aiAssistTitle: 'ಸಿವಿಕ್‌ಸೈಟ್ AI ಸಹಾಯಕ',
  rewardDisclaimer:
    'ಬಹುಮಾನಗಳು ಮತ್ತು ಪ್ರೋತ್ಸಾಹಕಗಳು ಪಾಲಿಕೆ ನೀತಿ, ಪರಿಶೀಲನೆ, ಬಜೆಟ್ ಮತ್ತು ಆಡಳಿತಾತ್ಮಕ ಅನುಮೋದನೆಯನ್ನು ಅವಲಂಬಿಸಿರುತ್ತವೆ.',
};

const hi: TranslationDict = {
  brand: 'नगररक्षक',
  tagline: 'देखें। रिपोर्ट करें। समाधान पाएं।',
  heroTitle: 'मिलकर हम बेंगलुरु को बेहतर बना सकते हैं।',
  heroSubtitle:
    'नागरिक समस्याओं की रिपोर्ट करें, नगर निगम की कार्रवाई ट्रैक करें और हर सड़क को स्वच्छ व सुरक्षित बनाने में मदद करें।',
  reportProblem: 'समस्या रिपोर्ट करें',
  exploreIssues: 'समस्याएं देखें',
  citizenLogin: 'नागरिक लॉगिन',
  officialLogin: 'अधिकारी विभाग लॉगिन',
  howItWorks: 'यह कैसे काम करता है',
  civicSight: 'सिविकसाइट',
  impactRewards: 'इम्पैक्ट रिवॉर्ड्स',
  resolvedBengaluru: 'सुलझा बेंगलुरु',
  navHome: 'होम',
  navReport: 'रिपोर्ट',
  navDiscover: 'खोजें',
  navMap: 'मानचित्र',
  navRewards: 'रिवॉर्ड्स',
  navProfile: 'प्रोफ़ाइल',
  demoBanner: 'डेमो वातावरण · मूल्यांकन के लिए नमूना बेंगलुरु नागरिक डेटा',
  affectedToo: 'मैं भी प्रभावित हूँ',
  support: 'समर्थन करें',
  verifyReport: 'रिपोर्ट सत्यापित करें',
  confirmSolved: 'समाधान की पुष्टि करें',
  reopenIssue: 'पुनः खोलें',
  submitReport: 'सिविकसाइट पर रिपोर्ट सबमिट करें',
  anonymousOption: 'गुमनाम रूप से सबमिट करें',
  urgentOption: 'तत्काल सार्वजनिक सुरक्षा जोखिम चिह्नित करें',
  aiAssistTitle: 'सिविकसाइट AI सहायक',
  rewardDisclaimer:
    'पुरस्कार और नकद अनुदान आधिकारिक नीति, सत्यापन, बजट और प्रशासनिक स्वीकृति पर निर्भर करते हैं।',
};

const DICTIONARIES: Record<LanguageCode, TranslationDict> = { en, kn, hi };

export function t(lang: LanguageCode, key: string): string {
  return DICTIONARIES[lang]?.[key] ?? DICTIONARIES.en[key] ?? key;
}
