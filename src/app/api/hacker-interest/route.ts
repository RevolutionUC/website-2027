import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { validateProfileUrl } from "@/lib/validateProfile";
import { notifyHackerRegistration } from "@/lib/notifications/hackerInterest";
import {
  COUNTRY_OPTIONS,
  ETHNICITY_OPTIONS,
  FOOD_PREFERENCES,
  formatHackerPhone,
  GENDER_OPTIONS,
  GRADUATION_YEARS,
  HACKATHON_OPTIONS,
  isPlausibleName,
  isPlausibleSchool,
  isValidHackerEmail,
  MAJOR_OPTIONS,
  normalizeSchoolName,
  OTHER_SCHOOL,
  MAX_HACKER_AGE,
  MAX_RESUME_SIZE,
  MIN_HACKER_AGE,
  RESUME_BUCKET,
  SCHOOL_OPTIONS,
  STUDY_LEVELS,
  TSHIRT_SIZES,
} from "@/lib/hackerRegistration";

const MAX_REGISTRATION_JSON_SIZE = 20_000;

const REQUIRED_STRING_FIELDS = [
  "first_name",
  "last_name",
  "gender",
  "ethnicity",
  "phone",
  "email",
  "school",
  "level_of_study",
  "major",
  "country",
  "graduation_year",
  "tshirt_size",
  "num_hacks",
  "linkedin",
  "github",
] as const;

const OPTIONAL_STRING_FIELDS = [
  "other_school",
  "other_level_of_study",
  "other_major",
  "food_allergy",
  "add_notes",
] as const;

const TEXT_LENGTHS: Record<string, number> = {
  first_name: 100,
  last_name: 100,
  gender: 100,
  ethnicity: 100,
  phone: 20,
  email: 320,
  school: 200,
  other_school: 200,
  level_of_study: 200,
  other_level_of_study: 200,
  major: 200,
  other_major: 200,
  country: 100,
  graduation_year: 30,
  tshirt_size: 10,
  food_allergy: 1000,
  num_hacks: 10,
  linkedin: 2048,
  github: 2048,
  add_notes: 2000,
};

function fieldError(field: string, error: string, status = 400) {
  return NextResponse.json({ error, field }, { status });
}

function invalidRegistration(error = "Invalid registration data.") {
  return NextResponse.json({ error }, { status: 400 });
}

function includesValue(options: readonly string[], value: unknown): value is string {
  return typeof value === "string" && options.includes(value);
}

export async function POST(request: Request) {
  let form: FormData;
  let registration: Record<string, unknown>;
  try {
    form = await request.formData();
    const registrationRaw = form.get("registration");
    if (
      typeof registrationRaw !== "string" ||
      registrationRaw.length > MAX_REGISTRATION_JSON_SIZE
    ) {
      return invalidRegistration();
    }
    registration = JSON.parse(registrationRaw);
    if (!registration || typeof registration !== "object" || Array.isArray(registration)) {
      return invalidRegistration();
    }
  } catch {
    return invalidRegistration();
  }

  const data: Record<string, unknown> = {};
  for (const field of REQUIRED_STRING_FIELDS) {
    const value = registration[field];
    if (typeof value !== "string" || !value.trim()) {
      return fieldError(field, "This field is required.");
    }
    data[field] = value.trim();
  }

  for (const field of OPTIONAL_STRING_FIELDS) {
    const value = registration[field];
    if (value != null && typeof value !== "string") {
      return fieldError(field, "Invalid value.");
    }
    data[field] = typeof value === "string" ? value.trim() || null : null;
  }

  for (const [field, maxLength] of Object.entries(TEXT_LENGTHS)) {
    const value = data[field];
    if (typeof value === "string" && value.length > maxLength) {
      return fieldError(field, "This field is too long.");
    }
  }

  for (const field of ["first_name", "last_name"] as const) {
    if (!isPlausibleName(String(data[field]))) {
      return fieldError(field, "Please enter a valid name.");
    }
  }

  if (!includesValue(GENDER_OPTIONS, data.gender)) {
    return fieldError("gender", "Please select a valid gender option.");
  }
  if (!includesValue(ETHNICITY_OPTIONS, data.ethnicity)) {
    return fieldError("ethnicity", "Please select a valid ethnicity option.");
  }
  if (!includesValue(SCHOOL_OPTIONS, data.school)) {
    return fieldError("school", "Please select your school from the list.");
  }
  if (data.school === OTHER_SCHOOL) {
    const custom = typeof data.other_school === "string" ? normalizeSchoolName(data.other_school) : "";
    if (!custom || !isPlausibleSchool(custom)) {
      return fieldError("other_school", "Please enter a valid school name.");
    }
    data.school = custom;
  }
  delete data.other_school;
  if (!includesValue(STUDY_LEVELS, data.level_of_study)) {
    return fieldError("level_of_study", "Please select a valid level of study.");
  }
  if (!includesValue(MAJOR_OPTIONS, data.major)) {
    return fieldError("major", "Please select your major from the list.");
  }
  if (!includesValue(COUNTRY_OPTIONS, data.country)) {
    return fieldError("country", "Please select a valid country.");
  }
  if (!includesValue(GRADUATION_YEARS, data.graduation_year)) {
    return fieldError("graduation_year", "Please select a valid graduation option.");
  }
  if (!includesValue(TSHIRT_SIZES, data.tshirt_size)) {
    return fieldError("tshirt_size", "Please select a valid T-shirt size.");
  }
  if (!includesValue(HACKATHON_OPTIONS, data.num_hacks)) {
    return fieldError("num_hacks", "Please select a valid hackathon experience option.");
  }

  if (data.level_of_study === "Other" && !data.other_level_of_study) {
    return fieldError("other_level_of_study", "Please describe your level of study.");
  }
  if (data.level_of_study !== "Other") {
    data.other_level_of_study = null;
  }
  if (data.major === "Other" && !data.other_major) {
    return fieldError("other_major", "Please enter your major.");
  }
  if (data.major !== "Other") {
    data.other_major = null;
  }

  const age = registration.age;
  if (
    typeof age !== "number" ||
    !Number.isInteger(age) ||
    age < MIN_HACKER_AGE ||
    age > MAX_HACKER_AGE
  ) {
    return fieldError(
      "age",
      `You must be between ${MIN_HACKER_AGE} and ${MAX_HACKER_AGE} years old to register.`,
    );
  }
  data.age = age;

  const email = String(data.email).toLowerCase();
  if (!isValidHackerEmail(email)) {
    return fieldError("email", "Please enter a valid email address.");
  }
  data.email = email;

  const phoneDigits = String(data.phone).replace(/\D/g, "");
  if (phoneDigits.length !== 10) {
    return fieldError("phone", "Phone number must be exactly 10 digits.");
  }
  data.phone = formatHackerPhone(phoneDigits);

  const foodPreferencesInput = registration.food_preferences;
  if (!Array.isArray(foodPreferencesInput) || foodPreferencesInput.length === 0) {
    return fieldError("food_preferences", "Please select at least one dietary option.");
  }
  if (
    !foodPreferencesInput.every((value) => typeof value === "string" && value.trim().length > 0)
  ) {
    return fieldError("food_preferences", "Please select valid dietary options.");
  }
  const foodPreferences = [...new Set(foodPreferencesInput.map((value) => String(value).trim()))];
  if (
    foodPreferences.some((value) => !FOOD_PREFERENCES.includes(value)) ||
    (foodPreferences.includes("No restrictions") && foodPreferences.length > 1)
  ) {
    return fieldError("food_preferences", "Please select valid dietary options.");
  }
  data.food_preferences = foodPreferences;

  const { mlh_coc, mlh_sharing, mlh_emails } = registration;
  if (mlh_coc !== true) {
    return fieldError("mlh_coc", "You must agree to the MLH Code of Conduct.");
  }
  if (mlh_sharing !== true) {
    return fieldError("mlh_sharing", "You must authorize MLH information sharing.");
  }
  if (typeof mlh_emails !== "boolean") {
    return fieldError("mlh_emails", "Invalid MLH email preference.");
  }
  Object.assign(data, { mlh_coc, mlh_sharing, mlh_emails });

  const resume = form.get("resume");
  if (
    !(resume instanceof File) ||
    resume.type !== "application/pdf" ||
    !resume.name.toLowerCase().endsWith(".pdf") ||
    resume.size === 0 ||
    resume.size > MAX_RESUME_SIZE
  ) {
    return fieldError("resume", "Please upload a PDF resume under 5 MB.");
  }

  for (const field of ["linkedin", "github"] as const) {
    const result = validateProfileUrl(String(data[field]), field);
    if (result.error !== undefined) {
      return fieldError(field, result.error);
    }
    data[field] = result.url;
  }

  let supabaseAdmin: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (error) {
    console.error("Supabase admin client is not configured", error);
    return NextResponse.json(
      { error: "Registration is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }
  const path = `${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await supabaseAdmin.storage.from(RESUME_BUCKET).upload(path, resume, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (uploadError) {
    console.error("Resume upload failed", uploadError);
    return fieldError("resume", "Resume upload failed. Please try again.", 500);
  }

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  data.resume_url = `${supabaseUrl}/storage/v1/object/authenticated/${RESUME_BUCKET}/${path}`;
  const { data: saved, error } = await supabaseAdmin
    .from("registrations_2027")
    .insert(data)
    .select(
      "id,first_name,last_name,age,phone,email,school,level_of_study,other_level_of_study,country",
    )
    .single();
  if (error) {
    const { error: cleanupError } = await supabaseAdmin.storage.from(RESUME_BUCKET).remove([path]);
    if (cleanupError) console.error("Resume cleanup failed", cleanupError);
    if (error.code === "23505") {
      return fieldError("email", "This email is already registered.", 409);
    }
    console.error("Registration insert failed", error);
    return NextResponse.json(
      { error: "Unable to save registration. Please try again." },
      { status: 500 },
    );
  }

  try {
    await notifyHackerRegistration({
      registrationId: saved.id,
      firstName: saved.first_name,
      lastName: saved.last_name,
      age: String(saved.age),
      phone: saved.phone,
      email: saved.email,
      school: saved.school,
      levelOfStudy: saved.level_of_study,
      otherLevelOfStudy: saved.other_level_of_study,
      country: saved.country,
    });
  } catch (error) {
    console.error("Failed to process hacker registration notification", error);
  }
  return NextResponse.json({ success: true }, { status: 201 });
}
