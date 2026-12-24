import { authorize } from '@/core/auth/session';
import { NextRequest, NextResponse } from 'next/server';
import { ComplianceService } from '@/core/compliance/export-delete';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authorize(request, 'owner');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const exportData = await ComplianceService.exportWorkspaceData(workspaceId);
    return NextResponse.json(exportData);
  } catch (error: any) {
    console.error('Error exporting workspace data:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
