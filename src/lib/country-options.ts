const ISO_3166_CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK MY`.split(" ");
const names = new Intl.DisplayNames(["en"], { type: "region" });

export const COUNTRY_OPTIONS = [...new Set(ISO_3166_CODES)]
  .map((code) => ({ code, name: code === "XK" ? "Kosovo" : names.of(code) ?? code }))
  .sort((left, right) => left.name.localeCompare(right.name));

const CITY_SUGGESTIONS: Record<string, string[]> = {
  Australia: ["Adelaide", "Brisbane", "Canberra", "Melbourne", "Perth", "Sydney"],
  Bangladesh: ["Chattogram", "Dhaka", "Khulna", "Rajshahi", "Sylhet"],
  Canada: ["Calgary", "Edmonton", "Halifax", "Montreal", "Ottawa", "Toronto", "Vancouver"],
  China: ["Beijing", "Chengdu", "Guangzhou", "Hangzhou", "Shanghai", "Shenzhen"],
  India: ["Ahmedabad", "Bengaluru", "Chennai", "Delhi", "Hyderabad", "Kolkata", "Mumbai", "Pune"],
  Malaysia: ["Johor Bahru", "Kota Kinabalu", "Kuala Lumpur", "Kuching", "Penang", "Shah Alam"],
  Nepal: ["Bhaktapur", "Biratnagar", "Butwal", "Kathmandu", "Pokhara"],
  Pakistan: ["Faisalabad", "Islamabad", "Karachi", "Lahore", "Multan", "Peshawar", "Quetta"],
  "Saudi Arabia": ["Dammam", "Jeddah", "Mecca", "Medina", "Riyadh"],
  Singapore: ["Singapore"],
  "Sri Lanka": ["Colombo", "Galle", "Jaffna", "Kandy", "Negombo"],
  "United Arab Emirates": ["Abu Dhabi", "Ajman", "Dubai", "Fujairah", "Sharjah"],
  "United Kingdom": ["Birmingham", "Bristol", "Edinburgh", "Glasgow", "Leeds", "Liverpool", "London", "Manchester"],
  "United States": ["Atlanta", "Boston", "Chicago", "Houston", "Los Angeles", "New York", "San Francisco", "Seattle"],
};

export function citiesForCountry(country: string, catalogCities: { country: string; city: string }[] = []) {
  const key = country.trim().toLocaleLowerCase();
  const fromCatalog = catalogCities.filter((item) => item.country.trim().toLocaleLowerCase() === key).map((item) => item.city.trim());
  const suggested = Object.entries(CITY_SUGGESTIONS).find(([name]) => name.toLocaleLowerCase() === key)?.[1] ?? [];
  return [...new Set([...suggested, ...fromCatalog].filter(Boolean))].sort((left, right) => left.localeCompare(right));
}
