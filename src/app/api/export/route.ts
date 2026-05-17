import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchCompletionReport } from "@/app/actions/reports";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (profile?.role !== "Admin") return new NextResponse("Forbidden", { status: 403 });

  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  if (!activeCycle) {
    return new NextResponse("No active cycle to export.", { status: 400 });
  }

  let csvContent = "";
  let filename = `export_${type}.csv`;

  if (type === "completion") {
    const { data } = await fetchCompletionReport();
    csvContent = "Employee Name,Department,Manager Name,Employee Complete,Manager Complete\n";
    csvContent += data.map(r => 
      `"${r.employee_name}","${r.department}","${r.manager_name}",${r.employee_complete ? "Yes" : "No"},${r.manager_complete ? "Yes" : "No"}`
    ).join("\n");
    filename = `completion_report_${activeCycle.name.replace(/\s+/g, '_')}.csv`;
  } 
  else if (type === "goals" || type === "achievements") {
    // Fetch all approved goal sheets and their goals
    const { data: sheets } = await supabase
      .from("goal_sheets")
      .select(`
        id,
        users!employee_id (full_name, department),
        goals ( title, thrust_area, uom, target_value, target_date, actual_achievement, actual_date, weightage, is_shared_kpi )
      `)
      .eq("state", "Approved");

    if (type === "goals") {
      csvContent = "Employee Name,Department,Goal Title,Thrust Area,UOM,Target,Weightage,Shared KPI\n";
      (sheets || []).forEach(s => {
        const empName = (s.users as any)?.full_name || "Unknown";
        const dept = (s.users as any)?.department || "Unknown";
        (s.goals || []).forEach((g: any) => {
          const target = g.uom === "Timeline" ? g.target_date : g.target_value;
          csvContent += `"${empName}","${dept}","${g.title.replace(/"/g, '""')}","${g.thrust_area}","${g.uom}","${target}","${g.weightage}%",${g.is_shared_kpi ? "Yes" : "No"}\n`;
        });
      });
      filename = `goals_export.csv`;
    } else {
      // achievements
      csvContent = "Employee Name,Department,Goal Title,UOM,Target,Actual,Weightage\n";
      (sheets || []).forEach(s => {
        const empName = (s.users as any)?.full_name || "Unknown";
        const dept = (s.users as any)?.department || "Unknown";
        (s.goals || []).forEach((g: any) => {
          const target = g.uom === "Timeline" ? g.target_date : g.target_value;
          const actual = g.uom === "Timeline" ? (g.actual_date || "") : (g.actual_achievement !== null ? g.actual_achievement : "");
          csvContent += `"${empName}","${dept}","${g.title.replace(/"/g, '""')}","${g.uom}","${target}","${actual}","${g.weightage}%"\n`;
        });
      });
      filename = `achievements_export_${activeCycle.name.replace(/\s+/g, '_')}.csv`;
    }
  }

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
