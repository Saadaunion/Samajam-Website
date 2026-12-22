import { NextResponse } from "next/server";
import {
  INITIAL_SETTINGS_STATE,
  type SamajamSettingsState,
  type TuesdayHoliday,
} from "@/lib/settings-mock-data";
import { isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

interface SamajamSettingsRow {
  id: string;
  association_name: string;
  admin_email: string;
  academic_year: string;
  meeting_time: string;
  avatar_url: string;
  general_weeks_per_cycle: number;
  schedule_start_date: string;
  require_shift_preview: boolean;
  carry_linked_data_on_shift: boolean;
  unicode_poster_support: boolean;
  require_leader_email: boolean;
  student_read_only_profile: boolean;
  holidays: TuesdayHoliday[] | null;
  role_presets: string[] | null;
  topic_presets: string[] | null;
}

const SETTINGS_SELECT_COLUMNS =
  "id, association_name, admin_email, academic_year, meeting_time, avatar_url, general_weeks_per_cycle, schedule_start_date, require_shift_preview, carry_linked_data_on_shift, unicode_poster_support, require_leader_email, student_read_only_profile, holidays, role_presets, topic_presets";

function mapSettingsRow(
  row: SamajamSettingsRow | null,
  teamRotationIds: string[]
): SamajamSettingsState {
  if (!row) {
    return {
      ...INITIAL_SETTINGS_STATE,
      teamRotationIds,
    };
  }
  return {
    associationName: row.association_name,
    adminEmail: row.admin_email,
    academicYear: row.academic_year,
    meetingTime: row.meeting_time,
    avatarUrl: row.avatar_url || INITIAL_SETTINGS_STATE.avatarUrl,
    generalWeeksPerCycle: row.general_weeks_per_cycle,
    scheduleStartDate: row.schedule_start_date,
    teamRotationIds,
    requireShiftPreview: row.require_shift_preview,
    carryLinkedDataOnShift: row.carry_linked_data_on_shift,
    unicodePosterSupport: row.unicode_poster_support,
    requireLeaderEmail: row.require_leader_email,
    studentReadOnlyProfile: row.student_read_only_profile,
    holidays: Array.isArray(row.holidays) ? row.holidays : [],
    rolePresets: Array.isArray(row.role_presets) ? row.role_presets : [],
    topicPresets: Array.isArray(row.topic_presets) ? row.topic_presets : [],
  };
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!(await isAdminUser(supabase, user.email))) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { supabase };
}

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const [settingsRes, teamsRes] = await Promise.all([
    auth.supabase
      .from("samajam_settings")
      .select(SETTINGS_SELECT_COLUMNS)
      .eq("id", "default")
      .maybeSingle(),
    auth.supabase
      .from("teams")
      .select("id")
      .order("rotation_order", { ascending: true }),
  ]);

  if (settingsRes.error) {
    return NextResponse.json(
      { error: settingsRes.error.message },
      { status: 500 }
    );
  }
  if (teamsRes.error) {
    return NextResponse.json(
      { error: teamsRes.error.message },
      { status: 500 }
    );
  }

  const teamRotationIds = (teamsRes.data ?? []).map((t) => t.id);
  const settings = mapSettingsRow(
    settingsRes.data as SamajamSettingsRow | null,
    teamRotationIds
  );

  return NextResponse.json(
    { settings },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const body = (await request.json().catch(() => null)) as
    | Partial<SamajamSettingsState>
    | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const payload = {
    id: "default",
    association_name:
      (body.associationName ?? INITIAL_SETTINGS_STATE.associationName).trim() ||
      "Kuttikal Samajam",
    admin_email:
      (body.adminEmail ?? INITIAL_SETTINGS_STATE.adminEmail).trim() ||
      "admin@samajam.org",
    academic_year:
      (body.academicYear ?? INITIAL_SETTINGS_STATE.academicYear).trim() ||
      "2026–2027",
    meeting_time:
      (body.meetingTime ?? INITIAL_SETTINGS_STATE.meetingTime).trim() ||
      "Tuesday · 4:00 PM",
    avatar_url: body.avatarUrl ?? INITIAL_SETTINGS_STATE.avatarUrl,
    general_weeks_per_cycle: Math.max(
      1,
      Math.min(4, Number(body.generalWeeksPerCycle) || 2)
    ),
    schedule_start_date:
      body.scheduleStartDate || INITIAL_SETTINGS_STATE.scheduleStartDate,
    require_shift_preview:
      body.requireShiftPreview ?? INITIAL_SETTINGS_STATE.requireShiftPreview,
    carry_linked_data_on_shift:
      body.carryLinkedDataOnShift ??
      INITIAL_SETTINGS_STATE.carryLinkedDataOnShift,
    unicode_poster_support:
      body.unicodePosterSupport ?? INITIAL_SETTINGS_STATE.unicodePosterSupport,
    require_leader_email:
      body.requireLeaderEmail ?? INITIAL_SETTINGS_STATE.requireLeaderEmail,
    student_read_only_profile:
      body.studentReadOnlyProfile ??
      INITIAL_SETTINGS_STATE.studentReadOnlyProfile,
    holidays: Array.isArray(body.holidays) ? body.holidays : [],
    role_presets: Array.isArray(body.rolePresets) ? body.rolePresets : [],
    topic_presets: Array.isArray(body.topicPresets) ? body.topicPresets : [],
  };

  const { data: savedRow, error: saveError } = await auth.supabase
    .from("samajam_settings")
    .upsert(payload, { onConflict: "id" })
    .select(SETTINGS_SELECT_COLUMNS)
    .single();

  if (saveError) {
    return NextResponse.json({ error: saveError.message }, { status: 500 });
  }

  // Sync team rotation_order to public.teams
  const orderedIds = Array.isArray(body.teamRotationIds)
    ? body.teamRotationIds.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];

  if (orderedIds.length > 0) {
    await Promise.all(
      orderedIds.map((id, idx) =>
        auth.supabase
          .from("teams")
          .update({ rotation_order: idx + 1 })
          .eq("id", id)
      )
    );
  }

  const { data: teamsData } = await auth.supabase
    .from("teams")
    .select("id")
    .order("rotation_order", { ascending: true });

  const teamRotationIds = (teamsData ?? []).map((t) => t.id);

  return NextResponse.json({
    settings: mapSettingsRow(savedRow as SamajamSettingsRow, teamRotationIds),
  });
}
