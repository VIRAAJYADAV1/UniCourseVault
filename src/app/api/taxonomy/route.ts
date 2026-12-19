import { NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import {
  Category,
  Course,
  Specialization,
  Subject,
  SyllabusVersion,
  Unit,
  University,
} from "@/types/domain";

export async function GET() {
  const [categories, courses, specializations, universities, syllabusVersions, subjects, units] =
    await Promise.all([
      listCollection<Category>(COLLECTIONS.CATEGORIES),
      listCollection<Course>(COLLECTIONS.COURSES),
      listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
      listCollection<University>(COLLECTIONS.UNIVERSITIES),
      listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
      listCollection<Subject>(COLLECTIONS.SUBJECTS),
      listCollection<Unit>(COLLECTIONS.UNITS),
    ]);

  return NextResponse.json({
    categories: categories.filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    courses: courses.filter((c) => c.isActive),
    specializations: specializations.filter((s) => s.isActive),
    universities,
    syllabusVersions,
    subjects,
    units,
  });
}
