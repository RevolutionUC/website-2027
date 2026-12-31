"use client";

import { useEffect, useRef, useState } from "react";
import { InputField } from "@/components/ui/InputField";
import { validateProfileUrl } from "@/lib/validateProfile";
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
  SCHOOL_OPTIONS,
  STUDY_LEVELS,
  TEXT_LIMITS,
  TSHIRT_SIZES,
} from "@/lib/hackerRegistration";

const PROFILE_CHECK_DELAY_MS = 600;

function validateAge(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!/^\d+$/.test(trimmed) || num < MIN_HACKER_AGE || num > MAX_HACKER_AGE) {
    return "You must be 18+ to participate in the hackathon!";
  }
}

interface Errors {
  firstName?: string;
  lastName?: string;
  age?: string;
  phone?: string;
  email?: string;
  school?: string;
  otherSchool?: string;
  levelOfStudy?: string;
  otherLevelOfStudy?: string;
  country?: string;
  mlhCoc?: string;
  mlhSharing?: string;
  gender?: string;
  ethnicity?: string;
  major?: string;
  otherMajor?: string;
  graduationYear?: string;
  tshirtSize?: string;
  foodPreferences?: string;
  foodAllergy?: string;
  resume?: string;
  numHacks?: string;
  linkedin?: string;
  github?: string;
  addNotes?: string;
  general?: string;
}

const SERVER_FIELD_MAP: Record<string, keyof Errors> = {
  first_name: "firstName",
  last_name: "lastName",
  age: "age",
  gender: "gender",
  ethnicity: "ethnicity",
  phone: "phone",
  email: "email",
  school: "school",
  other_school: "otherSchool",
  level_of_study: "levelOfStudy",
  other_level_of_study: "otherLevelOfStudy",
  major: "major",
  other_major: "otherMajor",
  country: "country",
  graduation_year: "graduationYear",
  tshirt_size: "tshirtSize",
  food_preferences: "foodPreferences",
  food_allergy: "foodAllergy",
  resume: "resume",
  num_hacks: "numHacks",
  linkedin: "linkedin",
  github: "github",
  add_notes: "addNotes",
  mlh_coc: "mlhCoc",
  mlh_sharing: "mlhSharing",
};

function SchoolCombobox({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (val: string) => void;
  error?: string;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = (trimmedQuery
    ? SCHOOL_OPTIONS
      .map((s) => ({ s, i: s.toLowerCase().indexOf(trimmedQuery) }))
      .filter((x) => x.i !== -1)
      .sort((a, b) =>
        (a.i === 0 ? 0 : 1) - (b.i === 0 ? 0 : 1) || a.i - b.i || a.s.localeCompare(b.s)
      )
      .map((x) => x.s)
    : SCHOOL_OPTIONS
  ).slice(0, 100);
  if (!filtered.includes(OTHER_SCHOOL)) filtered.push(OTHER_SCHOOL);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        if (!value) setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [value]);

  function select(school: string) {
    onChange(school);
    setQuery(school);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1 block font-semibold text-gray-900">
        School<span className="text-red-600">*</span>
      </label>
      <input
        type="text"
        placeholder="Your University"
        value={query}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          onChange("");
          setOpen(true);
        }}
        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
      />
      {open && filtered.length > 0 && (
        <ul className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg">
          {filtered.map((s) => (
            <li
              key={s}
              onMouseDown={() => select(s)}
              className="cursor-pointer px-3 py-2 text-sm text-gray-900 hover:bg-[#EDF6FF]"
            >
              {s}
            </li>
          ))}
          {query.trim() && filtered.length === 100 && (
            <li className="px-3 py-2 text-xs text-gray-400">
              Showing first 100 results — type more to narrow down
            </li>
          )}
        </ul>
      )}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}



export default function InterestPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [ethnicity, setEthnicity] = useState("");
  const [major, setMajor] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [tshirtSize, setTshirtSize] = useState("");
  const [foodPreferences, setFoodPreferences] = useState<string[]>([]);
  const [foodAllergy, setFoodAllergy] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const [numHacks, setNumHacks] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [github, setGithub] = useState("");
  const [addNotes, setAddNotes] = useState("");

  const [school, setSchool] = useState("");
  const [otherSchool, setOtherSchool] = useState("");
  const [levelOfStudy, setLevelOfStudy] = useState("");
  const [otherLevelOfStudy, setOtherLevelOfStudy] = useState("");
  const [country, setCountry] = useState("");
  const [mlhCoc, setMlhCoc] = useState(false);
  const [mlhSharing, setMlhSharing] = useState(false);
  const [mlhEmails, setMlhEmails] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const [errorFocusRequest, setErrorFocusRequest] = useState(0);

  useEffect(() => {
    if (errorFocusRequest === 0) return;
    const message = formRef.current?.querySelector("p.text-red-600, p.text-red-700");
    const container = message?.parentElement;
    container?.scrollIntoView({ behavior: "smooth", block: "center" });
    container
      ?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")
      ?.focus({ preventScroll: true });
  }, [errorFocusRequest]);

  function checkProfile(field: "linkedin" | "github", value: string) {
    const result = value.trim() ? validateProfileUrl(value, field) : null;
    setErrors((prev) => ({ ...prev, [field]: result?.error }));
  }

  useEffect(() => {
    if (!linkedin.trim()) return;
    const timer = setTimeout(() => checkProfile("linkedin", linkedin), PROFILE_CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [linkedin]);

  useEffect(() => {
    if (!github.trim()) return;
    const timer = setTimeout(() => checkProfile("github", github), PROFILE_CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [github]);

  const [majorSearch, setMajorSearch] = useState("");
  const [majorOpen, setMajorOpen] = useState(false);
  const [otherMajor, setOtherMajor] = useState("");
  const majorRef = useRef<HTMLDivElement>(null);

  const trimmedMajorSearch = majorSearch.trim().toLowerCase();
  const filteredMajors = trimmedMajorSearch
    ? MAJOR_OPTIONS
      .map((m) => ({ m, i: m.toLowerCase().indexOf(trimmedMajorSearch) }))
      .filter((x) => x.i !== -1)
      .sort((a, b) =>
        (a.i === 0 ? 0 : 1) - (b.i === 0 ? 0 : 1) || a.i - b.i || a.m.localeCompare(b.m)
      )
      .map((x) => x.m)
    : MAJOR_OPTIONS;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        majorRef.current &&
        !majorRef.current.contains(event.target as Node)
      ) {
        setMajorOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleNameChange(setter: (v: string) => void, field: keyof Errors) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const filtered = e.target.value.replace(/[^\p{L}\p{M}\s'’.-]/gu, "");
      setter(filtered);
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    };
  }

  function rejectResume(message: string) {
    setResume(null);
    setResumeError(message);
  }

  function handleResume(file: File | undefined) {
    if (!file) return;

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      rejectResume("Please upload a PDF file.");
      return;
    }

    if (file.size === 0) {
      rejectResume("This file is empty. Please upload your resume PDF.");
      return;
    }

    if (file.size > MAX_RESUME_SIZE) {
      rejectResume("File size must be under 5 MB.");
      return;
    }

    setResume(file);
    setResumeError("");
    if (errors.resume) {
      setErrors((prev) => ({ ...prev, resume: undefined }));
    }
  }

  function handleTextChange(
    setter: (v: string) => void,
    field: keyof Errors
  ) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setter(e.target.value);

      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };
  }

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPhone(formatHackerPhone(e.target.value));
    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
  }

  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value);
    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
  }

  function handleEmailBlur() {
    if (email && !isValidHackerEmail(email)) {
      setErrors((prev) => ({
        ...prev,
        email: "Please enter a valid email (e.g. name@domain.com)",
      }));
    }
  }

  function handleNameBlur(value: string, field: "firstName" | "lastName", requiredMsg: string) {
    if (!value.trim()) {
      setErrors((prev) => ({ ...prev, [field]: requiredMsg }));
    } else if (!isPlausibleName(value)) {
      setErrors((prev) => ({ ...prev, [field]: "Names can only contain letters, spaces, hyphens and apostrophes" }));
    }
  }

  function handlePhoneBlur() {
    const digits = phone.replace(/\D/g, "");
    if (digits.length === 0) {
      setErrors((prev) => ({ ...prev, phone: "Phone number is required" }));
    } else if (digits.length !== 10) {
      setErrors((prev) => ({ ...prev, phone: "Please enter a 10-digit phone number, e.g. 123-456-7890" }));
    }
  }

  function toggleFoodPreference(option: string) {
    setFoodPreferences((current) => {
      if (option === "No restrictions") {
        return current.includes(option) ? [] : [option];
      }

      const withoutNoRestrictions = current.filter(
        (item) => item !== "No restrictions"
      );
      return withoutNoRestrictions.includes(option)
        ? withoutNoRestrictions.filter((item) => item !== option)
        : [...withoutNoRestrictions, option];
    });
    if (errors.foodPreferences) {
      setErrors((prev) => ({ ...prev, foodPreferences: undefined }));
    }
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    const next: Errors = {};

    if (!firstName.trim()) next.firstName = "First name is required";
    else if (!isPlausibleName(firstName)) next.firstName = "Names can only contain letters, spaces, hyphens and apostrophes";
    if (!lastName.trim()) next.lastName = "Last name is required";
    else if (!isPlausibleName(lastName)) next.lastName = "Names can only contain letters, spaces, hyphens and apostrophes";
    if (!age.trim()) next.age = "Please enter your age";
    else next.age = validateAge(age);

    const digits = phone.replace(/\D/g, "");
    if (digits.length === 0) {
      next.phone = "Phone number is required";
    } else if (digits.length !== 10) {
      next.phone = "Please enter a 10-digit phone number, e.g. 123-456-7890";
    }

    if (!email.trim()) {
      next.email = "Email is required";
    } else if (!isValidHackerEmail(email)) {
      next.email = "Please enter a valid email (e.g. name@domain.com)";
    }

    if (!school) {
      next.school = "Search for and select your school above";
    } else if (school === OTHER_SCHOOL) {
      const custom = normalizeSchoolName(otherSchool);
      if (!custom) {
        next.otherSchool = "Please enter your school name";
      } else if (!isPlausibleSchool(custom)) {
        next.otherSchool = "Please enter a valid school name (10+ characters, starting with a letter or number)";
      }
    }
    if (!levelOfStudy) next.levelOfStudy = "Tell us your current level of study";
    if (levelOfStudy === "Other" && !otherLevelOfStudy.trim()) {
      next.otherLevelOfStudy = "Please describe your level of study";
    }
    if (!country) next.country = "Select the country you'll be traveling from";
    if (!gender) next.gender = "Please choose an option (or 'Prefer not to say')";
    if (!ethnicity) next.ethnicity = "Please choose an option (or 'Prefer not to say')";
    if (!major) next.major = "Search for your major, or pick 'Other'";
    if (major === "Other" && !otherMajor.trim()) {
      next.otherMajor = "Please enter your major";
    }
    if (!graduationYear) next.graduationYear = "Select your expected graduation year";
    if (!tshirtSize) next.tshirtSize = "Pick a size so we can order your shirt!";
    if (foodPreferences.length === 0) {
      next.foodPreferences = "Select at least one option — 'No restrictions' works too";
    }
    if (resumeError) next.resume = resumeError;
    else if (!resume) next.resume = "Upload your resume as a PDF (under 5 MB)";
    if (!numHacks) next.numHacks = "How many hackathons have you attended? First-timers welcome!";
    if (!linkedin.trim()) {
      next.linkedin = "Paste the URL to your LinkedIn profile";
    } else {
      next.linkedin = validateProfileUrl(linkedin, "linkedin").error;
    }
    if (!github.trim()) {
      next.github = "Paste the URL to your GitHub profile";
    } else {
      next.github = validateProfileUrl(github, "github").error;
    }
    if (foodAllergy.trim().length > TEXT_LIMITS.food_allergy) {
      next.foodAllergy = `Please keep this under ${TEXT_LIMITS.food_allergy} characters`;
    }
    if (addNotes.trim().length > TEXT_LIMITS.add_notes) {
      next.addNotes = `Please keep this under ${TEXT_LIMITS.add_notes} characters`;
    }
    if (!mlhCoc) next.mlhCoc = "You must agree to the MLH Code of Conduct";
    if (!mlhSharing) next.mlhSharing = "You must authorize MLH information sharing";

    for (const key of Object.keys(next) as (keyof Errors)[]) {
      if (!next[key]) delete next[key];
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      setErrorFocusRequest((n) => n + 1);
      return;
    }
    setErrors({});
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("registration", JSON.stringify({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        age: Number(age),
        gender,
        ethnicity,
        phone,
        email: email.trim().toLowerCase(),
        school,
        other_school: school === OTHER_SCHOOL ? normalizeSchoolName(otherSchool) : null,
        level_of_study: levelOfStudy,
        other_level_of_study: levelOfStudy === "Other" ? otherLevelOfStudy.trim() : null,
        major,
        other_major: major === "Other" ? otherMajor.trim() : null,
        country,
        graduation_year: graduationYear,
        tshirt_size: tshirtSize,
        food_preferences: foodPreferences,
        food_allergy: foodAllergy.trim() || null,
        num_hacks: numHacks,
        linkedin: linkedin.trim(),
        github: github.trim(),
        add_notes: addNotes.trim() || null,
        mlh_coc: mlhCoc,
        mlh_sharing: mlhSharing,
        mlh_emails: mlhEmails,
      }));
      formData.append("resume", resume!);
      const response = await fetch("/api/hacker-interest", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        let result: { field?: string; error?: string } = {};
        try {
          result = await response.json();
        } catch {
          result = {};
        }
        const field = result.field && SERVER_FIELD_MAP[result.field] ? SERVER_FIELD_MAP[result.field] : "general";
        setErrors({ [field]: result.error || "Something went wrong, please try again." } as Errors);
        setErrorFocusRequest((n) => n + 1);
        return;
      }
    } catch {
      setErrors({ general: "Unable to submit. Please check your connection and try again." });
      setErrorFocusRequest((n) => n + 1);
      return;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }

    setSubmitted(true);
  }

  return (
    <div className="relative min-h-screen pt-24 pb-16 flex items-center justify-center px-4">
      {/* Decorative background blobs */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-20 -left-20 h-96 w-96 rounded-full bg-[#228CF6]/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#19E363]/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-3xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <p className="font-mono text-sm uppercase tracking-widest text-[#228CF6] mb-2">

          </p>
          <h1 className="text-4xl sm:text-5xl font-bold text-[#151477] leading-tight">
            Hacker Registration{" "}
            <span className="relative inline-block after:absolute after:left-0 after:-bottom-1 after:h-1 after:w-full after:bg-[#19E363]">
              Form
            </span>
          </h1>
          <p className="mt-4 text-[#151477]/70 text-base sm:text-lg">
            Register for RevolutionUC 2027 by completing the form below.
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-[#B7D9FF] bg-white/90 shadow-xl backdrop-blur-sm px-6 py-8 sm:px-10 sm:py-10">
          {submitted ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#19E363]/20">
                <svg
                  className="h-8 w-8 text-[#19E363]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-[#151477]">You&apos;re registered!</h2>
              <p className="text-[#151477]/70">
                Thanks for registering for RevolutionUC 2027. We&apos;ll send additional event details and next steps as the hackathon approaches.
              </p>
            </div>
          ) : (
            <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
              <InputField
                name="firstName"
                label="First Name"
                placeholder="e.g. Alex"
                value={firstName}
                onChange={handleNameChange(setFirstName, "firstName")}
                onBlur={() => handleNameBlur(firstName, "firstName", "First name is required")}
                maxLength={TEXT_LIMITS.first_name}
                error={errors.firstName}
                required
              />

              <InputField
                name="lastName"
                label="Last Name"
                placeholder="e.g. Smith"
                value={lastName}
                onChange={handleNameChange(setLastName, "lastName")}
                onBlur={() => handleNameBlur(lastName, "lastName", "Last name is required")}
                maxLength={TEXT_LIMITS.last_name}
                error={errors.lastName}
                required
              />

              <div>
                <label htmlFor="age" className="mb-1 block font-semibold text-gray-900">
                  Age<span className="text-red-600">*</span>
                </label>
                <input
                  id="age"
                  name="age"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 18"
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    setErrors((prev) => ({ ...prev, age: validateAge(e.target.value) }));
                  }}
                  onBlur={() => {
                    if (!age.trim()) {
                      setErrors((prev) => ({ ...prev, age: "Please enter your age" }));
                    }
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                />
                {errors.age && <p className="mt-1 text-sm text-red-600">{errors.age}</p>}
              </div>

              <div>
                <label htmlFor="gender" className="mb-1 block font-semibold text-gray-900">
                  Gender<span className="text-red-600">*</span>
                </label>
                <select
                  id="gender"
                  name="gender"
                  value={gender}
                  onChange={(e) => {
                    setGender(e.target.value);
                    if (errors.gender) setErrors((prev) => ({ ...prev, gender: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender}</p>}
              </div>

              <div>
                <label htmlFor="ethnicity" className="mb-1 block font-semibold text-gray-900">
                  Ethnicity<span className="text-red-600">*</span>
                </label>
                <select
                  id="ethnicity"
                  name="ethnicity"
                  value={ethnicity}
                  onChange={(e) => {
                    setEthnicity(e.target.value);
                    if (errors.ethnicity) setErrors((prev) => ({ ...prev, ethnicity: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {ETHNICITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.ethnicity && <p className="mt-1 text-sm text-red-600">{errors.ethnicity}</p>}
              </div>



              <InputField
                name="phone"
                label="Phone Number"
                type="tel"
                placeholder="e.g. 123-456-7890"
                inputMode="numeric"
                value={phone}
                onChange={handlePhoneChange}
                onBlur={handlePhoneBlur}
                error={errors.phone}
                required
              />

              <InputField
                name="email"
                label="Email"
                type="email"
                placeholder="e.g. alex@example.com"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                maxLength={TEXT_LIMITS.email}
                error={errors.email}
                required
              />

              <SchoolCombobox
                value={school}
                onChange={(val) => {
                  setSchool(val);
                  if (val !== OTHER_SCHOOL) setOtherSchool("");
                  setErrors((prev) => ({ ...prev, school: undefined, otherSchool: undefined }));
                }}
                error={errors.school}
              />

              {school === OTHER_SCHOOL && (
                <InputField
                  name="otherSchool"
                  label="Please specify your school"
                  placeholder="e.g. Reynolds Community College"
                  value={otherSchool}
                  onChange={handleTextChange(setOtherSchool, "otherSchool")}
                  maxLength={TEXT_LIMITS.other_school}
                  error={errors.otherSchool}
                  required
                />
              )}

              <div>
                <label htmlFor="levelOfStudy" className="mb-1 block font-semibold text-gray-900">
                  Level of Study<span className="text-red-600">*</span>
                </label>
                <select
                  id="levelOfStudy"
                  name="levelOfStudy"
                  value={levelOfStudy}
                  onChange={(e) => {
                    setLevelOfStudy(e.target.value);
                    if (e.target.value !== "Other") setOtherLevelOfStudy("");
                    setErrors((prev) => ({ ...prev, levelOfStudy: undefined, otherLevelOfStudy: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {STUDY_LEVELS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.levelOfStudy && <p className="mt-1 text-sm text-red-600">{errors.levelOfStudy}</p>}
              </div>

              {levelOfStudy === "Other" && (
                <InputField
                  name="otherLevelOfStudy"
                  label="Please specify"
                  placeholder="Describe your level of study"
                  value={otherLevelOfStudy}
                  onChange={handleTextChange(setOtherLevelOfStudy, "otherLevelOfStudy")}
                  maxLength={TEXT_LIMITS.other_level_of_study}
                  error={errors.otherLevelOfStudy}
                  required
                />
              )}


              <div ref={majorRef} className="relative">
                <label htmlFor="major" className="mb-1 block font-semibold text-gray-900">
                  Major<span className="text-red-600">*</span>
                </label>

                <input
                  id="major"
                  name="major"
                  type="text"
                  autoComplete="off"
                  placeholder="Search for your major..."
                  value={majorOpen ? majorSearch : major}
                  onFocus={() => {
                    setMajorSearch("");
                    setMajorOpen(true);
                  }}
                  onChange={(e) => {
                    setMajorSearch(e.target.value);
                    setMajorOpen(true);
                    setMajor("");
                    if (errors.major)
                      setErrors((prev) => ({ ...prev, major: undefined }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setMajorOpen(false);
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                  role="combobox"
                  aria-expanded={majorOpen}
                  aria-controls="major-options"
                  aria-autocomplete="list"
                />

                {majorOpen && (
                  <ul
                    id="major-options"
                    role="listbox"
                    className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-gray-300 bg-white shadow-lg"
                  >
                    {filteredMajors.length > 0 ? (
                      filteredMajors.slice(0, 100).map((opt) => (
                        <li key={opt} role="option" aria-selected={major === opt}>
                          <button
                            type="button"
                            onClick={() => {
                              setMajor(opt);
                              setMajorSearch(opt);
                              setMajorOpen(false);
                              if (opt !== "Other") setOtherMajor("");
                              setErrors((prev) => ({ ...prev, major: undefined, otherMajor: undefined }));
                            }}
                            className="w-full px-3 py-2 text-left text-gray-900 hover:bg-gray-100"
                          >
                            {opt}
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="px-3 py-2 text-gray-500">
                        No majors found
                      </li>
                    )}
                  </ul>
                )}

                {errors.major && (
                  <p className="mt-1 text-sm text-red-600">{errors.major}</p>
                )}
              </div>
              {major === "Other" && (
                <div className="mt-3">
                  <label
                    htmlFor="otherMajor"
                    className="mb-1 block font-semibold text-gray-900"
                  >
                    Please specify your major
                    <span className="text-red-600">*</span>
                  </label>

                  <input
                    id="otherMajor"
                    name="otherMajor"
                    type="text"
                    value={otherMajor}
                    onChange={handleTextChange(setOtherMajor, "otherMajor")}
                    maxLength={TEXT_LIMITS.other_major}
                    placeholder="Enter your major"
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                  />
                  {errors.otherMajor && (
                    <p className="mt-1 text-sm text-red-600">{errors.otherMajor}</p>
                  )}
                </div>
              )}


              <div>
                <label htmlFor="country" className="mb-1 block font-semibold text-gray-900">
                  Country of Residence<span className="text-red-600">*</span>
                </label>
                <select
                  id="country"
                  name="country"
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    if (errors.country) setErrors((prev) => ({ ...prev, country: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {errors.country && <p className="mt-1 text-sm text-red-600">{errors.country}</p>}
              </div>

              <div>
                <label htmlFor="gradYear" className="mb-1 block font-semibold text-gray-900">
                  Expected Graduation Year<span className="text-red-600">*</span>
                </label>
                <select
                  id="gradYear"
                  name="gradYear"
                  value={graduationYear}
                  onChange={(e) => {
                    setGraduationYear(e.target.value);
                    if (errors.graduationYear) setErrors((prev) => ({ ...prev, graduationYear: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {GRADUATION_YEARS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.graduationYear && <p className="mt-1 text-sm text-red-600">{errors.graduationYear}</p>}
              </div>

              <div>
                <label htmlFor="tshirt" className="mb-1 block font-semibold text-gray-900">
                  T-Shirt Size<span className="text-red-600">*</span>
                </label>
                <select
                  id="tshirt"
                  name="tshirt"
                  value={tshirtSize}
                  onChange={(e) => {
                    setTshirtSize(e.target.value);
                    if (errors.tshirtSize) setErrors((prev) => ({ ...prev, tshirtSize: undefined }));
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {TSHIRT_SIZES.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.tshirtSize && <p className="mt-1 text-sm text-red-600">{errors.tshirtSize}</p>}
              </div>

              <fieldset>
                <legend className="mb-2 block font-semibold text-gray-900">
                  Dietary Restrictions<span className="text-red-600">*</span>
                </legend>
                <p className="mb-3 text-sm text-gray-600">Select all that apply.</p>
                <div className="grid gap-2 rounded-md border border-gray-300 bg-white p-3 sm:grid-cols-2">
                  {FOOD_PREFERENCES.map((option) => (
                    <label key={option} className="flex cursor-pointer items-center gap-2 text-sm text-gray-900">
                      <input
                        type="checkbox"
                        name="foodPreferences"
                        value={option}
                        checked={foodPreferences.includes(option)}
                        onChange={() => toggleFoodPreference(option)}
                        className="h-4 w-4 rounded accent-[#151477]"
                      />
                      {option}
                    </label>
                  ))}
                </div>
                {errors.foodPreferences && (
                  <p className="mt-1 text-sm text-red-600">{errors.foodPreferences}</p>
                )}
              </fieldset>
              <InputField
                name="Food Allergy"
                label="Dietary Details or Food Allergies"
                placeholder="List allergies or explain other dietary needs (if any)"
                value={foodAllergy}
                onChange={handleTextChange(setFoodAllergy, "foodAllergy")}
                maxLength={TEXT_LIMITS.food_allergy}
                error={errors.foodAllergy}
              />


              <div>
                <label
                  htmlFor="resume"
                  className="mb-1 block font-semibold text-gray-900"
                >
                  Resume<span className="text-red-600">*</span>
                </label>

                <input
                  ref={resumeInputRef}
                  id="resume"
                  name="resume"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="sr-only"
                  onChange={(e) => {
                    handleResume(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => resumeInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      resumeInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleResume(e.dataTransfer.files[0]);
                  }}
                  className={`cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors ${isDragging
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300 bg-white hover:border-gray-500"
                    }`}
                >
                  {resume ? (
                    <div className="space-y-2">
                      <p className="font-medium text-green-700">
                        Resume selected
                      </p>
                      <p className="break-all text-sm text-gray-700">
                        {resume.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(resume.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <p className="text-sm text-blue-600">
                        Click or drop another file to replace
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-medium text-gray-900">
                        Drag and drop your resume here
                      </p>
                      <p className="text-sm text-gray-600">
                        or click to browse files
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF only, maximum 5 MB
                      </p>
                    </div>
                  )}
                </div>

                {resume && (
                  <button
                    type="button"
                    onClick={() => {
                      setResume(null);
                      setResumeError("");
                      setErrors((prev) => ({ ...prev, resume: undefined }));
                    }}
                    className="mt-2 text-sm text-red-600 hover:underline"
                  >
                    Remove resume
                  </button>
                )}

                {(errors.resume || resumeError) && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.resume || resumeError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="numHacks" className="mb-1 block font-semibold text-gray-900">
                  Number of Hackathons Attended<span className="text-red-600">*</span>
                </label>
                <select
                  id="numHacks"
                  name="numHacks"
                  value={numHacks}
                  onChange={(e) => {
                    setNumHacks(e.target.value);
                    if (errors.numHacks) {
                      setErrors((prev) => ({ ...prev, numHacks: undefined }));
                    }
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>Select...</option>
                  {HACKATHON_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
                {errors.numHacks && (
                  <p className="mt-1 text-sm text-red-600">{errors.numHacks}</p>
                )}
              </div>

              <InputField
                name="linkedin"
                label="LinkedIn"
                type="url"
                placeholder="https://www.linkedin.com/in/your-profile"
                value={linkedin}
                onChange={handleTextChange(setLinkedin, "linkedin")}
                onBlur={() => checkProfile("linkedin", linkedin)}
                maxLength={TEXT_LIMITS.linkedin}
                error={errors.linkedin}
                required
              />

              <InputField
                name="github"
                label="GitHub"
                type="url"
                placeholder="https://github.com/your-username"
                value={github}
                onChange={handleTextChange(setGithub, "github")}
                onBlur={() => checkProfile("github", github)}
                maxLength={TEXT_LIMITS.github}
                error={errors.github}
                required
              />
              <InputField
                name="Additional Notes"
                label="Additional Notes"
                placeholder="Enter additional notes"
                value={addNotes}
                onChange={handleTextChange(setAddNotes, "addNotes")}
                maxLength={TEXT_LIMITS.add_notes}
                error={errors.addNotes}
              />

              {/* MLH Partnership Section */}
              <div className="rounded-lg border border-[#B7D9FF] bg-[#EDF6FF]/60 px-4 py-4 flex flex-col gap-4">
                <p className="text-xs text-[#151477]/70 leading-relaxed">
                  We are currently in the process of partnering with MLH. The following 3 checkboxes are for this partnership. If we do not end up partnering with MLH, your information will not be shared.
                </p>

                <div className="flex flex-col gap-3">
                  {/* Checkbox 1 - required */}
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mlhCoc}
                        onChange={(e) => {
                          setMlhCoc(e.target.checked);
                          if (errors.mlhCoc) setErrors((prev) => ({ ...prev, mlhCoc: undefined }));
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#151477]"
                      />
                      <span className="text-sm text-gray-900">
                        I have read and agree to the{" "}
                        <a
                          href="https://github.com/MLH/mlh-policies/blob/main/code-of-conduct.md"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#228CF6] underline hover:text-[#151477]"
                        >
                          MLH Code of Conduct
                        </a>
                        .<span className="text-red-600 ml-0.5">*</span>
                      </span>
                    </label>
                    {errors.mlhCoc && <p className="mt-1 ml-7 text-sm text-red-600">{errors.mlhCoc}</p>}
                  </div>

                  {/* Checkbox 2 - required */}
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mlhSharing}
                        onChange={(e) => {
                          setMlhSharing(e.target.checked);
                          if (errors.mlhSharing) setErrors((prev) => ({ ...prev, mlhSharing: undefined }));
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#151477]"
                      />
                      <span className="text-sm text-gray-900">
                        I authorize you to share my application/registration information with Major League Hacking for event administration, ranking, and administration (including the creation of linked accounts on MLH and {" "}
                        <a
                          href="https://dev.to"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#228CF6] underline hover:text-[#151477]"
                        >
                          DEV
                        </a>
                        ) in line with the{" "}
                        <a
                          href="https://github.com/MLH/mlh-policies/blob/main/privacy-policy.md"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#228CF6] underline hover:text-[#151477]"
                        >
                          MLH Privacy Policy
                        </a>
                        . I further agree to the terms of both the{" "}
                        <a
                          href="https://github.com/MLH/mlh-policies/blob/main/contest-terms.md"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#228CF6] underline hover:text-[#151477]"
                        >
                          MLH Contest Terms and Conditions
                        </a>
                        {" "}and the MLH Privacy Policy.
                        <span className="text-red-600 ml-0.5">*</span>
                      </span>
                    </label>
                    {errors.mlhSharing && <p className="mt-1 ml-7 text-sm text-red-600">{errors.mlhSharing}</p>}
                  </div>

                  { }
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mlhEmails}
                      onChange={(e) => setMlhEmails(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#151477]"
                    />
                    <span className="text-sm text-gray-900">
                      I authorize MLH + DEV to send me occasional emails about relevant events, career opportunities, and community announcements.
                    </span>
                  </label>
                </div>
              </div>

              {errors.general && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {errors.general}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-md border-2 border-[#19E363] bg-[#151477] px-6 py-3 font-semibold text-[#EDF6FF] transition-all duration-200 hover:bg-[#19E363] hover:text-[#151477] active:scale-[0.98]"
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
