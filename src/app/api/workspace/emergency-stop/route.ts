import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { EmergencyStopService } from '@/core/actions/emergency';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await authorize(req, 'viewer');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const db = await getDbAsync();
    const service = new EmergencyStopService(db);
    const isActive = await service.isEmergencyStopActive(workspaceId);

    return NextResponse.json({ workspaceId, emergencyStopActive: isActive });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await authorize(req, 'owner');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const body = await req.json();
    const enabled = !!body.enabled;
    const reason = body.reason || 'Manual operator toggle';

    const db = await getDbAsync();
    const service = new EmergencyStopService(db);
    const result = await service.setEmergencyStop({
      workspaceId,
      enabled,
      reason,
      userId: auth.userId,
    });

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
