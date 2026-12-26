import type { Stay } from '@/domain/stays';
import { ApiError, errorResponse, json } from '@/server/http';
import { requireSession } from '@/server/identity';
import { contentClient, stayFields } from '@/server/sanity';

export async function GET(request: Request) {
  try {
    await requireSession(request);
    const client = contentClient();
    const id = new URL(request.url).searchParams.get('id');
    if (id !== null) {
      if (!/^[\w.-]{1,128}$/.test(id)) throw new ApiError(400, 'Invalid stay identifier.');
      const stay = await client.fetch<Stay | null>(`*[_type == "property" && _id == $id][0]${stayFields}`, { id });
      return json({ stay });
    }
    const stays = await client.fetch<Stay[]>(`*[_type == "property" && defined(title)] | order(rating desc, _id asc)[0...100]${stayFields}`);
    return json({ stays });
  } catch (error) {
    return errorResponse(error, 'Could not read Roam’s catalog. Try again.');
  }
}
