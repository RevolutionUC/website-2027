import { COUNTRIES } from "@/app/interest/countries";
import { SCHOOLS } from "@/app/interest/schools";
import majors from "@/data/majors_cleaned.json";

export const OTHER_SCHOOL = "Other / Not Listed";
export const SCHOOL_OPTIONS = [...new Set(SCHOOLS), OTHER_SCHOOL];
export const COUNTRY_OPTIONS = COUNTRIES;
export const MAJOR_OPTIONS = [...majors.filter((major) => major !== "Other"), "Other"];
export const RESUME_BUCKET = "revuc-2027-resumes";
export const MAX_RESUME_SIZE = 5 * 1024 * 1024;
export const TEXT_LIMITS = {
  first_name: 100,
  last_name: 100,
  email: 320,
  other_level_of_study: 200,
  other_school: 200,
  other_major: 200,
  food_allergy: 1000,
  linkedin: 2048,
  github: 2048,
  add_notes: 2000,
} as const;
export const MIN_HACKER_AGE = 18;
export const MAX_HACKER_AGE = 100;
export const AGE_OPTIONS = Array.from({ length: MAX_HACKER_AGE - MIN_HACKER_AGE + 1 }, (_, index) =>
  String(index + MIN_HACKER_AGE),
);
export const GRADUATION_YEARS = [
  "Already graduated",
  ...Array.from({ length: 7 }, (_, index) => String(2026 + index)),
];
export const GENDER_OPTIONS = ["Woman", "Man", "Non-binary", "Self-describe", "Prefer not to say"];
export const ETHNICITY_OPTIONS = [
  "American Indian or Alaska Native",
  "Asian",
  "Black or African American",
  "Hispanic or Latino/a/x",
  "Middle Eastern or North African",
  "Native Hawaiian or Other Pacific Islander",
  "White",
  "Multiracial",
  "Self-describe",
  "Prefer not to say",
];
export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
export const FOOD_PREFERENCES = [
  "No restrictions",
  "Vegetarian",
  "Vegan",
  "Pescatarian",
  "Gluten-free / Celiac",
  "Dairy-free",
  "Halal",
  "Kosher",
  "Other",
];
export const HACKATHON_OPTIONS = ["0", "1-5", "5-10", "10+"];
export const STUDY_LEVELS = [
  "Less than Secondary / High School",
  "Secondary / High School",
  "Undergraduate University (2 year - community college or similar)",
  "Undergraduate University (3+ year)",
  "Graduate University (Masters, Professional, Doctoral, etc)",
  "Code School / Bootcamp",
  "Other Vocational / Trade Program or Apprenticeship",
  "Post Doctorate",
  "Other",
  "I'm not currently a student",
  "Prefer not to answer",
];

export function formatHackerPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isValidHackerEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isPlausibleName(name: string): boolean {
  return /^[\p{L}\p{M}\s'’.-]+$/u.test(name.trim()) && /\p{L}/u.test(name);
}

export function normalizeSchoolName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function isPlausibleSchool(school: string): boolean {
  return school.length >= 10 && /^[\p{L}\p{N}][\p{L}\p{M}\p{N}\s'’.,&()\-/#]+$/u.test(school) && /\p{L}/u.test(school);
}
