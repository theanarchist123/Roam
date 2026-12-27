import { errorResponse, json, readObject } from '@/server/http';
import { requireSession } from '@/server/identity';
import { getQuote, readTravel, supplierId } from '@/server/supplier';

export async function POST(request: Request) {
  try {
    await requireSession(request);
    const body = await readObject(request);
    return json(await getQuote(supplierId(body.id), readTravel(body.travel), request.signal));
  } catch (error) { return errorResponse(error, 'Could not refresh availability. Try again.'); }
}
