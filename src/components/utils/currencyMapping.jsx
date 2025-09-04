// Country to Currency mapping for IFRS compliance
export const countryToCurrency = {
    // Africa
    'DZ': 'DZD', // Algeria - Algerian Dinar
    'AO': 'AOA', // Angola - Angolan Kwanza
    'BW': 'BWP', // Botswana - Botswana Pula
    'CM': 'XAF', // Cameroon - Central African CFA Franc
    'EG': 'EGP', // Egypt - Egyptian Pound
    'ET': 'ETB', // Ethiopia - Ethiopian Birr
    'GH': 'GHS', // Ghana - Ghanaian Cedi
    'GN': 'GNF', // Guinea - Guinean Franc
    'KE': 'KES', // Kenya - Kenyan Shilling
    'MA': 'MAD', // Morocco - Moroccan Dirham
    'NG': 'NGN', // Nigeria - Nigerian Naira
    'ZA': 'ZAR', // South Africa - South African Rand
    'TZ': 'TZS', // Tanzania - Tanzanian Shilling
    'UG': 'UGX', // Uganda - Ugandan Shilling
    'ZM': 'ZMW', // Zambia - Zambian Kwacha
    'ZW': 'ZWL', // Zimbabwe - Zimbabwean Dollar
    
    // Europe
    'AD': 'EUR', // Andorra - Euro
    'AT': 'EUR', // Austria - Euro
    'BE': 'EUR', // Belgium - Euro
    'BG': 'BGN', // Bulgaria - Bulgarian Lev
    'HR': 'EUR', // Croatia - Euro
    'CY': 'EUR', // Cyprus - Euro
    'CZ': 'CZK', // Czech Republic - Czech Koruna
    'DK': 'DKK', // Denmark - Danish Krone
    'EE': 'EUR', // Estonia - Euro
    'FI': 'EUR', // Finland - Euro
    'FR': 'EUR', // France - Euro
    'DE': 'EUR', // Germany - Euro
    'GR': 'EUR', // Greece - Euro
    'HU': 'HUF', // Hungary - Hungarian Forint
    'IS': 'ISK', // Iceland - Icelandic Króna
    'IE': 'EUR', // Ireland - Euro
    'IT': 'EUR', // Italy - Euro
    'LV': 'EUR', // Latvia - Euro
    'LT': 'EUR', // Lithuania - Euro
    'LU': 'EUR', // Luxembourg - Euro
    'MT': 'EUR', // Malta - Euro
    'NL': 'EUR', // Netherlands - Euro
    'NO': 'NOK', // Norway - Norwegian Krone
    'PL': 'PLN', // Poland - Polish Złoty
    'PT': 'EUR', // Portugal - Euro
    'RO': 'RON', // Romania - Romanian Leu
    'SK': 'EUR', // Slovakia - Euro
    'SI': 'EUR', // Slovenia - Euro
    'ES': 'EUR', // Spain - Euro
    'SE': 'SEK', // Sweden - Swedish Krona
    'CH': 'CHF', // Switzerland - Swiss Franc
    'GB': 'GBP', // United Kingdom - British Pound
    'RU': 'RUB', // Russia - Russian Ruble
    
    // Asia
    'AF': 'AFN', // Afghanistan - Afghan Afghani
    'BD': 'BDT', // Bangladesh - Bangladeshi Taka
    'CN': 'CNY', // China - Chinese Yuan
    'IN': 'INR', // India - Indian Rupee
    'ID': 'IDR', // Indonesia - Indonesian Rupiah
    'JP': 'JPY', // Japan - Japanese Yen
    'MY': 'MYR', // Malaysia - Malaysian Ringgit
    'PK': 'PKR', // Pakistan - Pakistani Rupee
    'PH': 'PHP', // Philippines - Philippine Peso
    'SG': 'SGD', // Singapore - Singapore Dollar
    'KR': 'KRW', // South Korea - South Korean Won
    'LK': 'LKR', // Sri Lanka - Sri Lankan Rupee
    'TH': 'THB', // Thailand - Thai Baht
    'VN': 'VND', // Vietnam - Vietnamese Dong
    
    // Americas
    'AR': 'ARS', // Argentina - Argentine Peso
    'BO': 'BOB', // Bolivia - Bolivian Boliviano
    'BR': 'BRL', // Brazil - Brazilian Real
    'CA': 'CAD', // Canada - Canadian Dollar
    'CL': 'CLP', // Chile - Chilean Peso
    'CO': 'COP', // Colombia - Colombian Peso
    'CR': 'CRC', // Costa Rica - Costa Rican Colón
    'EC': 'USD', // Ecuador - US Dollar
    'MX': 'MXN', // Mexico - Mexican Peso
    'PE': 'PEN', // Peru - Peruvian Sol
    'US': 'USD', // United States - US Dollar
    'UY': 'UYU', // Uruguay - Uruguayan Peso
    'VE': 'VES', // Venezuela - Venezuelan Bolívar
    
    // Oceania
    'AU': 'AUD', // Australia - Australian Dollar
    'NZ': 'NZD', // New Zealand - New Zealand Dollar
    
    // Middle East
    'AE': 'AED', // UAE - UAE Dirham
    'BH': 'BHD', // Bahrain - Bahraini Dinar
    'IL': 'ILS', // Israel - Israeli Shekel
    'JO': 'JOD', // Jordan - Jordanian Dinar
    'KW': 'KWD', // Kuwait - Kuwaiti Dinar
    'OM': 'OMR', // Oman - Omani Rial
    'QA': 'QAR', // Qatar - Qatari Riyal
    'SA': 'SAR', // Saudi Arabia - Saudi Riyal
    'TR': 'TRY', // Turkey - Turkish Lira
};

export const currencySymbols = {
    'AED': 'د.إ',
    'ARS': '$',
    'AUD': 'A$',
    'BGN': 'лв',
    'BHD': '.د.ب',
    'BRL': 'R$',
    'CAD': 'C$',
    'CHF': 'CHF',
    'CLP': '$',
    'CNY': '¥',
    'COP': '$',
    'CRC': '₡',
    'CZK': 'Kč',
    'DKK': 'kr',
    'EGP': '£',
    'ETB': 'Br',
    'EUR': '€',
    'GBP': '£',
    'GHS': '₵',
    'GNF': 'FG', // Guinean Franc
    'HUF': 'Ft',
    'IDR': 'Rp',
    'ILS': '₪',
    'INR': '₹',
    'ISK': 'kr',
    'JOD': 'د.ا',
    'JPY': '¥',
    'KES': 'KSh',
    'KRW': '₩',
    'KWD': 'د.ك',
    'LKR': 'Rs',
    'MAD': 'د.م.',
    'MXN': '$',
    'MYR': 'RM',
    'NGN': '₦',
    'NOK': 'kr',
    'NZD': 'NZ$',
    'OMR': 'ر.ع.',
    'PEN': 'S/',
    'PHP': '₱',
    'PKR': 'Rs',
    'PLN': 'zł',
    'QAR': 'ر.ق',
    'RON': 'lei',
    'RUB': '₽',
    'SAR': 'ر.س',
    'SEK': 'kr',
    'SGD': 'S$',
    'THB': '฿',
    'TRY': '₺',
    'TZS': 'TSh',
    'UGX': 'USh',
    'USD': '$',
    'UYU': '$U',
    'VES': 'Bs',
    'VND': '₫',
    'ZAR': 'R',
    'ZMW': 'ZK'
};

export const currencyNames = {
    'AED': 'UAE Dirham',
    'ARS': 'Argentine Peso',
    'AUD': 'Australian Dollar',
    'BGN': 'Bulgarian Lev',
    'BHD': 'Bahraini Dinar',
    'BRL': 'Brazilian Real',
    'CAD': 'Canadian Dollar',
    'CHF': 'Swiss Franc',
    'CLP': 'Chilean Peso',
    'CNY': 'Chinese Yuan',
    'COP': 'Colombian Peso',
    'CRC': 'Costa Rican Colón',
    'CZK': 'Czech Koruna',
    'DKK': 'Danish Krone',
    'EGP': 'Egyptian Pound',
    'ETB': 'Ethiopian Birr',
    'EUR': 'Euro',
    'GBP': 'British Pound',
    'GHS': 'Ghanaian Cedi',
    'GNF': 'Guinean Franc',
    'HUF': 'Hungarian Forint',
    'IDR': 'Indonesian Rupiah',
    'ILS': 'Israeli Shekel',
    'INR': 'Indian Rupee',
    'ISK': 'Icelandic Króna',
    'JOD': 'Jordanian Dinar',
    'JPY': 'Japanese Yen',
    'KES': 'Kenyan Shilling',
    'KRW': 'South Korean Won',
    'KWD': 'Kuwaiti Dinar',
    'LKR': 'Sri Lankan Rupee',
    'MAD': 'Moroccan Dirham',
    'MXN': 'Mexican Peso',
    'MYR': 'Malaysian Ringgit',
    'NGN': 'Nigerian Naira',
    'NOK': 'Norwegian Krone',
    'NZD': 'New Zealand Dollar',
    'OMR': 'Omani Rial',
    'PEN': 'Peruvian Sol',
    'PHP': 'Philippine Peso',
    'PKR': 'Pakistani Rupee',
    'PLN': 'Polish Złoty',
    'QAR': 'Qatari Riyal',
    'RON': 'Romanian Leu',
    'RUB': 'Russian Ruble',
    'SAR': 'Saudi Riyal',
    'SEK': 'Swedish Krona',
    'SGD': 'Singapore Dollar',
    'THB': 'Thai Baht',
    'TRY': 'Turkish Lira',
    'TZS': 'Tanzanian Shilling',
    'UGX': 'Ugandan Shilling',
    'USD': 'US Dollar',
    'UYU': 'Uruguayan Peso',
    'VES': 'Venezuelan Bolívar',
    'VND': 'Vietnamese Dong',
    'ZAR': 'South African Rand',
    'ZMW': 'Zambian Kwacha'
};