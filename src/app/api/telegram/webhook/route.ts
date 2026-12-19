import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection, upsertDoc } from "@/lib/db/repository";
import { captureException } from "@/lib/monitoring/logger";
import {
  answerTelegramCallback,
  sendTelegramAdminAlert,
  sendTelegramMessage,
  TelegramInlineButton,
} from "@/lib/notifications/telegram";
import { searchResources } from "@/lib/search/search-engine";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { getSiteUrl } from "@/lib/seo/schema";
import { Category, ContactMessage, Course } from "@/types/domain";

interface TelegramUpdate {
  message?: {
    message_id?: number;
    text?: string;
    chat?: { id?: number | string; type?: string };
    from?: { first_name?: string; last_name?: string; username?: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    from?: { first_name?: string; last_name?: string; username?: string };
    message?: {
      chat?: { id?: number | string };
    };
  };
}

function timingSafeSecretMatch(provided: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

async function sendCategoryOrQueryResults(
  chatId: string | number,
  rawQuery: string,
  siteUrl: string
) {
  const [categories, courses] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
  ]);

  const activeCategories = categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const activeCourses = courses.filter((c) => c.isActive);

  const normQuery = normalizeToken(rawQuery);

  const matchedCategory = activeCategories.find((c) => {
    const nName = normalizeToken(c.name);
    const nSlug = normalizeToken(c.slug);
    return nName === normQuery || nSlug === normQuery || nName.includes(normQuery);
  });

  const matchedCourse = activeCourses.find((c) => {
    const nShort = normalizeToken(c.shortName);
    const nName = normalizeToken(c.name);
    const nSlug = normalizeToken(c.slug);
    return (
      nShort === normQuery ||
      nSlug === normQuery ||
      nName === normQuery ||
      (normQuery.length >= 3 && (nName.includes(normQuery) || nShort.includes(normQuery)))
    );
  });

  if (matchedCategory) {
    const res = await searchResources({
      categoryId: matchedCategory.id,
      sort: "relevance",
      pageSize: 6,
    });
    const catCourses = activeCourses
      .filter((c) => c.categoryId === matchedCategory.id)
      .slice(0, 6);

    const lines = [
      `Category: ${matchedCategory.name}`,
      matchedCategory.description,
      catCourses.length > 0
        ? `Programmes: ${catCourses.map((c) => c.shortName).join(", ")}`
        : "",
      "",
      res.items.length > 0
        ? `Verified Resources (${res.total}):`
        : "No resources uploaded in this category yet.",
      ...res.items.map(
        (r, i) =>
          `${i + 1}. ${r.title}\n   ${r.courseShortName} · ${r.universityShortName}\n   ${siteUrl}/resources/${r.slug}`
      ),
      "",
      `Explore full category: ${siteUrl}/categories/${matchedCategory.slug}`,
    ].filter(Boolean);

    const buttons: TelegramInlineButton[][] = [
      [
        {
          text: `Open ${matchedCategory.name}`,
          url: `${siteUrl}/categories/${matchedCategory.slug}`,
        },
        { text: "All 18 Categories", callback_data: "cmd:categories" },
      ],
    ];
    await sendTelegramMessage(chatId, lines.join("\n"), buttons);
    return;
  }

  if (matchedCourse) {
    const res = await searchResources({
      courseId: matchedCourse.id,
      sort: "relevance",
      pageSize: 6,
    });

    const lines = [
      `Programme: ${matchedCourse.shortName} — ${matchedCourse.name}`,
      matchedCourse.description,
      "",
      res.items.length > 0
        ? `Verified Resources (${res.total}):`
        : "No resources uploaded for this course yet.",
      ...res.items.map(
        (r, i) =>
          `${i + 1}. ${r.title}\n   ${r.universityShortName} · ${r.subjectName}\n   ${siteUrl}/resources/${r.slug}`
      ),
      "",
      `Open ${matchedCourse.shortName} directory: ${siteUrl}/courses/${matchedCourse.slug}`,
    ];

    const buttons: TelegramInlineButton[][] = [
      [
        {
          text: `Open ${matchedCourse.shortName} Resources`,
          url: `${siteUrl}/courses/${matchedCourse.slug}`,
        },
        { text: "All Courses", callback_data: "cmd:courses" },
      ],
    ];
    await sendTelegramMessage(chatId, lines.join("\n"), buttons);
    return;
  }

  const results = await searchResources({ q: rawQuery, sort: "relevance", pageSize: 6 });
  if (results.items.length === 0) {
    await sendTelegramMessage(
      chatId,
      `No verified resources matched "${rawQuery}".\nSend "/request ${rawQuery}" to request this study material from the UniCourseVault team, or pick a category below:`,
      [[{ text: "Browse All 18 Categories", callback_data: "cmd:categories" }]]
    );
    return;
  }

  const lines = [
    `Search results for "${rawQuery}" (${results.total} found):`,
    "",
    ...results.items.map(
      (r, i) =>
        `${i + 1}. ${r.title}\n   [${r.courseShortName} · ${r.universityShortName}] ${siteUrl}/resources/${r.slug}`
    ),
  ];
  await sendTelegramMessage(chatId, lines.join("\n"), [
    [{ text: "Open Full Search", url: `${siteUrl}/search?q=${encodeURIComponent(rawQuery)}` }],
  ]);
}

async function sendAllCategories(chatId: string | number, siteUrl: string) {
  const categories = (await listCollection<Category>(COLLECTIONS.CATEGORIES))
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const lines = [
    `All ${categories.length} Academic Categories on UniCourseVault:`,
    "",
    ...categories.map((c, idx) => `${idx + 1}. ${c.name}`),
    "",
    "Type any category or course name (e.g., BCA, B.Tech, Medical, Commerce, Law, ITI) to get instant resources!",
  ];

  const keyboard: TelegramInlineButton[][] = [];
  for (let i = 0; i < Math.min(categories.length, 12); i += 2) {
    const row: TelegramInlineButton[] = [
      { text: categories[i]!.name.split("&")[0]!.trim(), callback_data: `cat:${categories[i]!.slug}` },
    ];
    if (categories[i + 1]) {
      row.push({
        text: categories[i + 1]!.name.split("&")[0]!.trim(),
        callback_data: `cat:${categories[i + 1]!.slug}`,
      });
    }
    keyboard.push(row);
  }
  keyboard.push([{ text: "Explore All on Website", url: `${siteUrl}/categories` }]);

  await sendTelegramMessage(chatId, lines.join("\n"), keyboard);
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expectedSecret) {
    return NextResponse.json({ error: "Telegram webhook not configured." }, { status: 503 });
  }

  const providedSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!providedSecret || !timingSafeSecretMatch(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized webhook request." }, { status: 401 });
  }

  try {
    const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
    const siteUrl = getSiteUrl();

    if (update?.callback_query) {
      const cq = update.callback_query;
      await answerTelegramCallback(cq.id);
      const chatId = cq.message?.chat?.id;
      const data = cq.data ?? "";
      if (!chatId) return NextResponse.json({ ok: true });

      if (data === "cmd:categories") {
        await sendAllCategories(chatId, siteUrl);
      } else if (data === "cmd:courses") {
        await sendCategoryOrQueryResults(chatId, "BCA", siteUrl);
      } else if (data.startsWith("cat:")) {
        await sendCategoryOrQueryResults(chatId, data.slice(4), siteUrl);
      } else if (data.startsWith("course:")) {
        await sendCategoryOrQueryResults(chatId, data.slice(7), siteUrl);
      }
      return NextResponse.json({ ok: true });
    }

    const msg = update?.message;
    const chatId = msg?.chat?.id;
    const rawText = msg?.text?.trim();

    if (!chatId || !rawText) {
      return NextResponse.json({ ok: true });
    }

    const lower = rawText.toLowerCase();

    if (lower === "/start" || lower === "/help") {
      await sendTelegramMessage(
        chatId,
        [
          "Welcome to UniCourseVault Bot!",
          "One Platform. Every Learning Resource.",
          "",
          "Simply type ANY course or category name (e.g., BCA, B.Tech, B.Com, MBBS, Law, ITI, Polytechnic) or use:",
          "/categories — Browse all 18 academic categories",
          "/courses — Browse degree, diploma & ITI programmes",
          "/search <topic> — Search notes, PYQs & syllabi",
          "/request <resource> — Request missing notes or syllabus",
          "/myid — Get your Telegram Chat ID",
          "",
          `Website: ${siteUrl}`,
        ].join("\n"),
        [
          [
            { text: "All 18 Categories", callback_data: "cmd:categories" },
            { text: "BCA", callback_data: "course:bca" },
            { text: "B.Tech", callback_data: "course:btech" },
          ],
          [
            { text: "B.Com", callback_data: "course:bcom" },
            { text: "ITI", callback_data: "course:iti" },
            { text: "Open Website", url: siteUrl },
          ],
        ]
      );
      return NextResponse.json({ ok: true });
    }

    if (lower === "/myid") {
      await sendTelegramMessage(chatId, `Your Telegram Chat ID is: ${chatId}`);
      return NextResponse.json({ ok: true });
    }

    if (lower === "/categories" || lower === "categories" || lower === "all categories") {
      await sendAllCategories(chatId, siteUrl);
      return NextResponse.json({ ok: true });
    }

    if (lower === "/courses") {
      const courses = (await listCollection<Course>(COLLECTIONS.COURSES)).filter((c) => c.isActive);
      const lines = [
        `Active Programmes on UniCourseVault (${courses.length}):`,
        "",
        ...courses.map((c) => `• ${c.shortName} — ${c.name}`),
        "",
        "Type any short name (like BCA, MCA, B.Tech, MBA, ITI) to get direct resources!",
      ];
      await sendTelegramMessage(chatId, lines.join("\n"), [
        [{ text: "Open Course Directory", url: `${siteUrl}/courses` }],
      ]);
      return NextResponse.json({ ok: true });
    }

    if (lower.startsWith("/request")) {
      const reqText = sanitizePlainText(rawText.replace(/^\/request\s*/i, ""));
      if (reqText.length < 4) {
        await sendTelegramMessage(
          chatId,
          "Please include the subject or resource name. Example:\n/request BCA Semester 2 DBMS Notes AKTU"
        );
        return NextResponse.json({ ok: true });
      }

      const senderName =
        [msg?.from?.first_name, msg?.from?.last_name].filter(Boolean).join(" ") ||
        msg?.from?.username ||
        `Telegram User ${chatId}`;

      const entry: ContactMessage = {
        id: `msg-${crypto.randomUUID()}`,
        name: sanitizePlainText(senderName),
        email: msg?.from?.username
          ? `${msg.from.username}@telegram.user`
          : `tg-${chatId}@telegram.user`,
        subject: "Telegram Bot Resource Request",
        message: reqText,
        status: "new",
        createdAt: new Date().toISOString(),
      };
      await upsertDoc(COLLECTIONS.CONTACT_MESSAGES, entry);
      await sendTelegramAdminAlert(
        `New Resource Request via Telegram\nFrom: ${entry.name}\nRequest: ${reqText}`
      );
      await sendTelegramMessage(
        chatId,
        `Thanks! Your request "${reqText}" has been logged for the UniCourseVault team.\nBrowse existing resources: ${siteUrl}/search`
      );
      return NextResponse.json({ ok: true });
    }

    const query = lower.startsWith("/search")
      ? rawText.replace(/^\/search\s*/i, "").trim()
      : rawText;

    if (query.length < 2) {
      await sendTelegramMessage(
        chatId,
        `Type any category, course, or subject (e.g. "BCA", "Engineering", "Commerce", "Medical", "Law", "ITI").`
      );
      return NextResponse.json({ ok: true });
    }

    await sendCategoryOrQueryResults(chatId, query, siteUrl);
    return NextResponse.json({ ok: true });
  } catch (err) {
    captureException(err, { route: "/api/telegram/webhook" });
    return NextResponse.json({ ok: true });
  }
}
