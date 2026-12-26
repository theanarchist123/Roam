import { ApiError, errorResponse, json, readObject } from '@/server/http';
import { requireSession } from '@/server/identity';
import { propertyPolicyAnswer } from '@/server/policies';

export async function POST(request: Request) {
  try {
    await requireSession(request);
    const { id, question } = await readObject(request);
    if (typeof id !== 'string' || !/^[\w.-]{1,128}$/.test(id)) throw new ApiError(400, 'Invalid stay identifier.');
    if (typeof question !== 'string' || !question.trim() || question.length > 400) {
      throw new ApiError(400, 'Enter a policy question in 400 characters or fewer.');
    }
    return json({ answer: await propertyPolicyAnswer(id, question.trim(), request.signal) });
  } catch (error) {
    return errorResponse(error, 'Roam could not find a policy answer. Try again.');
  }
}
