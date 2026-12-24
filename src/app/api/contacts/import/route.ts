import { authorize } from '@/core/auth/session';
import { NextResponse } from 'next/server';
import { getDbAsync } from '@/db/client';
import { CSVContactImporter } from '@/core/contacts/csv-importer';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await authorize(req, 'operator');
  if (auth instanceof NextResponse) return auth;
  const { workspaceId } = auth;
  try {
    const contentType = req.headers.get('content-type') || '';
    let csvText = '';
    let filename = 'import.csv';

    if (contentType.includes('application/json')) {
      const body = await req.json();
      csvText = body.csvText || '';
      filename = body.filename || 'paste.csv';
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File;
      if (!file) {
        return NextResponse.json({ error: 'No CSV file uploaded' }, { status: 400 });
      }
      csvText = await file.text();
      filename = file.name;
    } else {
      csvText = await req.text();
    }

    if (!csvText || csvText.trim().length === 0) {
      return NextResponse.json({ error: 'CSV content cannot be empty' }, { status: 400 });
    }

    const db = await getDbAsync();
    const importer = new CSVContactImporter(db);
    const result = await importer.importCSV(csvText, {
      workspaceId,
      filename,
      importedBy: auth.userId,
    });

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
